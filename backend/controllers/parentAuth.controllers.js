import crypto from "crypto"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import sendMail, { sendParentSetupEmail } from "../config/Mail.js"
import { cookieOptions, clearCookieOptions } from "../config/cookie.js"
import { genParentAccessToken, genParentRefreshToken, PARENT_ACCESS_COOKIE, PARENT_REFRESH_COOKIE, parentCookieOptions, clearParentCookieOptions } from "../config/parentToken.js"
import ParentAccount from "../models/parentAccount.model.js"
import ParentSetup from "../models/parentSetup.model.js"
import ParentPasswordReset from "../models/parentPasswordReset.model.js"
import User from "../models/user.model.js"
import { isValidEmail, normalizeEmail, validatePassword } from "../utils/validation.js"
import { logParentAction } from "../utils/parentAudit.js"

const BCRYPT_ROUNDS = 10
const SETUP_TTL_MS = 10 * 60 * 1000
const RESET_TTL_MS = 10 * 60 * 1000
const MAX_ATTEMPTS = 5
const GENERIC_SETUP_MSG = "If this email is linked to a child account, a verification code has been sent."
const GENERIC_RESET_MSG = "If a parent account exists for that email, a reset code has been sent."
const GENERIC_CODE_ERROR = "Invalid or expired code."

const DUMMY_HASH = bcrypt.hashSync("not-a-real-parent-password", BCRYPT_ROUNDS)

const maskEmail = (email) => {
  const [local, domain = ""] = String(email || "").split("@")
  if (!local) return ""
  return `${local.slice(0, 1)}***@${domain}`
}

const signSetupToken = (email) => jwt.sign(
  { purpose: "parent_setup", email: normalizeEmail(email) },
  process.env.JWT_SECRET,
  { expiresIn: "15m" }
)

const signResetToken = (record) => jwt.sign(
  { purpose: "parent_password_reset", resetId: String(record._id), parentId: String(record.parentId) },
  process.env.JWT_SECRET,
  { expiresIn: "10m" }
)

const safeParent = (parent, token) => ({
  _id: parent._id,
  name: parent.name,
  email: parent.email,
  role: "PARENT",
  status: parent.status,
  isVerified: parent.isVerified,
  token
})

const setParentCookies = (res, parent) => {
  const access = genParentAccessToken(parent)
  const refresh = genParentRefreshToken(parent)
  res.cookie(PARENT_ACCESS_COOKIE, access, parentCookieOptions())
  res.cookie(PARENT_REFRESH_COOKIE, refresh, parentCookieOptions())
  return access
}

const clearParentCookies = (res) => {
  res.clearCookie(PARENT_ACCESS_COOKIE, clearParentCookieOptions())
  res.clearCookie(PARENT_REFRESH_COOKIE, clearParentCookieOptions())
}

const hasLinkedChild = async (email) => {
  const normalized = normalizeEmail(email)
  return User.exists({ role: "CHILD", parentEmail: normalized })
}

export const requestParentSetup = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email)
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ message: "Enter a valid email address" })
    }

    const linked = await hasLinkedChild(email)
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0")
    const codeHash = await bcrypt.hash(code, BCRYPT_ROUNDS)

    if (linked) {
      const existing = await ParentAccount.findOne({ email }).select("isVerified status")
      // If already verified active account exists, do not reveal; still return generic.
      if (!existing || !existing.isVerified) {
        await ParentSetup.deleteMany({ email, consumedAt: null })
        await ParentSetup.create({
          email,
          codeHash,
          expiresAt: new Date(Date.now() + SETUP_TTL_MS),
          attemptsRemaining: MAX_ATTEMPTS
        })
        try {
          await sendParentSetupEmail(email, code, 10)
        } catch (error) {
          console.error("[parentAuth] setup email failed:", error && error.message)
          return res.status(500).json({ message: "Could not send verification code. Please try again later." })
        }
      }
    }

    return res.status(200).json({ message: GENERIC_SETUP_MSG, maskedEmail: maskEmail(email) })
  } catch (error) {
    console.error("[parentAuth] request setup error:", error && error.message)
    return res.status(500).json({ message: "Could not process the request" })
  }
}

export const verifyParentSetup = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email)
    const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : String(req.body?.otp ?? "")
    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: GENERIC_CODE_ERROR })
    }

    const record = await ParentSetup.findOne({ email, consumedAt: null }).sort({ createdAt: -1 })
    if (!record || record.expiresAt <= new Date()) {
      if (record) await ParentSetup.deleteMany({ email, consumedAt: null })
      return res.status(400).json({ message: GENERIC_CODE_ERROR })
    }
    if (record.attemptsRemaining <= 0) {
      return res.status(429).json({ message: "Too many attempts. Request a new code." })
    }

    const match = await bcrypt.compare(otp, record.codeHash)
    if (!match) {
      record.attemptsRemaining = Math.max(0, record.attemptsRemaining - 1)
      await record.save()
      return res.status(400).json({ message: `${GENERIC_CODE_ERROR} ${record.attemptsRemaining} attempts left.` })
    }

    // Only emails linked to at least one child can be claimed.
    const linked = await hasLinkedChild(email)
    if (!linked) {
      return res.status(400).json({ message: GENERIC_CODE_ERROR })
    }

    record.verifiedAt = new Date()
    await record.save()

    return res.status(200).json({ message: "Email verified", setupToken: signSetupToken(email) })
  } catch (error) {
    console.error("[parentAuth] verify setup error:", error && error.message)
    return res.status(500).json({ message: "Could not verify the code" })
  }
}

export const completeParentSetup = async (req, res) => {
  try {
    const { setupToken, password, name } = req.body || {}
    const passwordError = validatePassword(password)
    if (passwordError) return res.status(400).json({ message: passwordError })
    if (!setupToken) return res.status(400).json({ message: "Verify your email before setting a password" })

    let payload
    try {
      payload = jwt.verify(setupToken, process.env.JWT_SECRET)
    } catch {
      return res.status(400).json({ message: "This setup link has expired. Request a new code." })
    }
    if (payload.purpose !== "parent_setup" || !payload.email) {
      return res.status(400).json({ message: "This setup link is invalid. Request a new code." })
    }

    const email = normalizeEmail(payload.email)
    const linked = await hasLinkedChild(email)
    if (!linked) {
      return res.status(403).json({ message: "This email is not linked to a child account." })
    }

    const record = await ParentSetup.findOne({ email, consumedAt: null, verifiedAt: { $ne: null } }).sort({ createdAt: -1 })
    if (!record || record.expiresAt <= new Date()) {
      return res.status(400).json({ message: "This setup link has expired. Request a new code." })
    }

    const existing = await ParentAccount.findOne({ email }).select("+passwordHash +tokenVersion isVerified status")
    if (existing && existing.isVerified && existing.passwordHash) {
      return res.status(409).json({ message: "Parent account already set up. Please sign in." })
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
    const safeName = typeof name === "string" && name.trim() ? name.trim().slice(0, 60) : email.split("@")[0]

    let parent
    if (existing) {
      existing.name = existing.name || safeName
      existing.passwordHash = passwordHash
      existing.isVerified = true
      existing.status = existing.status || "active"
      existing.tokenVersion = Number(existing.tokenVersion || 0) + 1
      await existing.save()
      parent = existing
    } else {
      parent = await ParentAccount.create({ email, name: safeName, passwordHash, isVerified: true, status: "active" })
    }

    if (parent.status === "suspended") {
      return res.status(403).json({ message: "Parent account is suspended. Contact an administrator." })
    }

    record.consumedAt = new Date()
    await record.save()
    await ParentSetup.deleteMany({ email })

    const token = setParentCookies(res, parent)
    await logParentAction(req, parent._id, "PARENT_ACCOUNT_SETUP", { targetType: "ParentAccount", targetId: parent._id })
    return res.status(201).json(safeParent(parent, token))
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(409).json({ message: "Parent account already exists. Please sign in." })
    }
    console.error("[parentAuth] complete setup error:", error && error.message)
    return res.status(500).json({ message: "Could not create the account" })
  }
}

export const parentSignIn = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email)
    const password = typeof req.body?.password === "string" ? req.body.password : ""
    if (!email || !password) {
      return res.status(400).json({ message: "Invalid credentials" })
    }

    const parent = await ParentAccount.findOne({ email }).select("+passwordHash +tokenVersion status isVerified name email")
    const match = await bcrypt.compare(password, parent?.passwordHash || DUMMY_HASH)
    if (!parent || !parent.passwordHash || !parent.isVerified || !match) {
      return res.status(400).json({ message: "Invalid credentials" })
    }
    if (parent.status === "suspended") {
      return res.status(403).json({ message: "Parent account is suspended. Contact an administrator." })
    }

    parent.lastLoginAt = new Date()
    await parent.save()
    const token = setParentCookies(res, parent)
    await logParentAction(req, parent._id, "PARENT_LOGIN", { targetType: "ParentAccount", targetId: parent._id })
    return res.status(200).json(safeParent(parent, token))
  } catch (error) {
    console.error("[parentAuth] signin error:", error && error.message)
    return res.status(500).json({ message: "Could not sign in" })
  }
}

export const parentSignOut = async (req, res) => {
  try {
    clearParentCookies(res)
    return res.status(200).json({ message: "sign out successfully" })
  } catch {
    return res.status(500).json({ message: "Could not sign out" })
  }
}

export const getCurrentParent = async (req, res) => {
  try {
    const parent = await ParentAccount.findById(req.parentId).select("name email status isVerified createdAt lastLoginAt")
    if (!parent) return res.status(404).json({ message: "Not found" })
    return res.status(200).json({ ...parent.toObject(), role: "PARENT" })
  } catch (error) {
    return res.status(500).json({ message: "Could not load account" })
  }
}

export const sendParentPasswordReset = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email)
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ message: "Enter a valid email address" })
    }
    const parent = await ParentAccount.findOne({ email, isVerified: true }).select("_id email status")
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0")
    const codeHash = await bcrypt.hash(code, BCRYPT_ROUNDS)

    if (parent && parent.status !== "suspended") {
      await ParentPasswordReset.deleteMany({ parentId: parent._id })
      await ParentPasswordReset.create({ parentId: parent._id, codeHash, expiresAt: new Date(Date.now() + RESET_TTL_MS), attemptsRemaining: MAX_ATTEMPTS })
      try {
        await sendMail(email, code, 10)
      } catch (error) {
        console.error("[parentAuth] reset email failed:", error && error.message)
        return res.status(500).json({ message: "Could not send reset code. Please try again later." })
      }
    }

    return res.status(200).json({ message: GENERIC_RESET_MSG, maskedEmail: maskEmail(email) })
  } catch (error) {
    console.error("[parentAuth] reset request error:", error && error.message)
    return res.status(500).json({ message: "Could not process the request" })
  }
}

export const verifyParentPasswordReset = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email)
    const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : String(req.body?.otp ?? "")
    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: GENERIC_CODE_ERROR })
    }
    const parent = await ParentAccount.findOne({ email, isVerified: true }).select("_id")
    if (!parent) return res.status(400).json({ message: GENERIC_CODE_ERROR })

    const record = await ParentPasswordReset.findOne({ parentId: parent._id, consumedAt: null }).sort({ createdAt: -1 })
    if (!record || record.expiresAt <= new Date()) {
      if (record) await ParentPasswordReset.deleteMany({ parentId: parent._id })
      return res.status(400).json({ message: GENERIC_CODE_ERROR })
    }
    if (record.attemptsRemaining <= 0) {
      return res.status(429).json({ message: "Too many attempts. Request a new code." })
    }
    const match = await bcrypt.compare(otp, record.codeHash)
    if (!match) {
      record.attemptsRemaining = Math.max(0, record.attemptsRemaining - 1)
      await record.save()
      return res.status(400).json({ message: `${GENERIC_CODE_ERROR} ${record.attemptsRemaining} attempts left.` })
    }
    record.verifiedAt = new Date()
    await record.save()
    return res.status(200).json({ message: "Code verified", resetToken: signResetToken(record) })
  } catch (error) {
    console.error("[parentAuth] verify reset error:", error && error.message)
    return res.status(500).json({ message: "Could not verify the code" })
  }
}

export const resetParentPassword = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email)
    const { password, resetToken } = req.body || {}
    const passwordError = validatePassword(password)
    if (passwordError) return res.status(400).json({ message: passwordError })
    if (!email || !resetToken) return res.status(400).json({ message: "Verify your reset code before setting a new password" })

    let payload
    try { payload = jwt.verify(resetToken, process.env.JWT_SECRET) } catch {
      return res.status(400).json({ message: "This reset link has expired. Request a new code." })
    }
    if (payload.purpose !== "parent_password_reset" || !payload.resetId || !payload.parentId) {
      return res.status(400).json({ message: "This reset link is invalid. Request a new code." })
    }

    const parent = await ParentAccount.findOne({ email, isVerified: true }).select("_id")
    if (!parent || String(parent._id) !== String(payload.parentId)) {
      return res.status(400).json({ message: "This reset link is invalid. Request a new code." })
    }
    const record = await ParentPasswordReset.findOne({ _id: payload.resetId, parentId: parent._id, consumedAt: null })
    if (!record || !record.verifiedAt || record.expiresAt <= new Date()) {
      return res.status(400).json({ message: "This reset link has expired. Request a new code." })
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
    await ParentAccount.updateOne({ _id: parent._id }, { $set: { passwordHash }, $inc: { tokenVersion: 1 } })
    record.consumedAt = new Date()
    await record.save()
    await ParentPasswordReset.deleteMany({ parentId: parent._id })
    clearParentCookies(res)
    await logParentAction(req, parent._id, "PARENT_PASSWORD_RESET", { targetType: "ParentAccount", targetId: parent._id })
    return res.status(200).json({ message: "password reset successfully" })
  } catch (error) {
    console.error("[parentAuth] reset password error:", error && error.message)
    return res.status(500).json({ message: "Could not reset the password" })
  }
}

// Issue a new access token from a valid parent refresh token.
// Mirrors the adult session pattern: short access token + long HttpOnly refresh cookie.
export const refreshParentSession = async (req, res) => {
  try {
    const authHeader = req.headers.authorization
    const bearerToken = authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null
    const token = req.cookies[PARENT_REFRESH_COOKIE] || bearerToken
    if (!token) return res.status(401).json({ message: "Not authenticated" })

    let payload
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
      return res.status(401).json({ message: "Session expired. Please sign in again." })
    }
    if (payload.role !== "PARENT" || payload.purpose !== "parent_refresh" || !payload.pid) {
      return res.status(403).json({ message: "Access denied" })
    }

    const parent = await ParentAccount.findById(payload.pid).select("name email status isVerified tokenVersion")
    if (!parent || !parent.isVerified) return res.status(401).json({ message: "Not authenticated" })
    if (parent.status === "suspended") {
      return res.status(403).json({ message: "Parent account is suspended. Contact an administrator." })
    }
    if (Number(payload.tv || 0) !== Number(parent.tokenVersion || 0)) {
      return res.status(401).json({ message: "Session expired. Please sign in again." })
    }

    const access = genParentAccessToken(parent)
    res.cookie(PARENT_ACCESS_COOKIE, access, parentCookieOptions())
    return res.status(200).json(safeParent(parent, access))
  } catch (error) {
    console.error("[parentAuth] refresh error:", error && error.message)
    return res.status(500).json({ message: "Could not refresh the session" })
  }
}
