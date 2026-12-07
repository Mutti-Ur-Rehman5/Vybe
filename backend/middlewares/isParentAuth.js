import jwt from "jsonwebtoken"
import ParentAccount from "../models/parentAccount.model.js"

// Auth middleware for Parent Portal only.
// Accepts a parent access token (Bearer or cookie). Rejects missing/invalid/expired tokens,
// suspended accounts, and tokens whose version no longer matches.
const isParentAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    const bearerToken = authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null
    const token = bearerToken || req.cookies.parent_token
    if (!token) {
      return res.status(401).json({ message: "Not authenticated" })
    }

    let payload
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
      return res.status(401).json({ message: "Session expired. Please sign in again." })
    }

    if (payload.role !== "PARENT" || payload.purpose !== "parent_access" || !payload.pid) {
      return res.status(403).json({ message: "Access denied" })
    }

    const parent = await ParentAccount.findById(payload.pid).select("email status isVerified tokenVersion name")
    if (!parent) {
      return res.status(401).json({ message: "Not authenticated" })
    }
    if (parent.status === "suspended") {
      return res.status(403).json({ message: "Parent account is suspended. Contact an administrator." })
    }
    if (!parent.isVerified) {
      return res.status(403).json({ message: "Parent account is not verified." })
    }
    if (Number(payload.tv || 0) !== Number(parent.tokenVersion || 0)) {
      return res.status(401).json({ message: "Session expired. Please sign in again." })
    }

    req.parentId = String(parent._id)
    req.parent = parent
    req.userRole = "PARENT"
    req.userId = String(parent._id)
    return next()
  } catch (error) {
    console.error("[isParentAuth] unexpected error:", error && error.message)
    return res.status(500).json({ message: "Internal server error" })
  }
}

export default isParentAuth
