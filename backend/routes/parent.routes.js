import express from "express"
import rateLimit, { normalizeKeyPart } from "../middlewares/rateLimit.js"
import isParentAuth from "../middlewares/isParentAuth.js"
import {
  requestParentSetup,
  verifyParentSetup,
  completeParentSetup,
  parentSignIn,
  parentSignOut,
  getCurrentParent,
  refreshParentSession,
  sendParentPasswordReset,
  verifyParentPasswordReset,
  resetParentPassword
} from "../controllers/parentAuth.controllers.js"
import {
  getParentChildren,
  getChildProgress,
  getParentPendingOtp,
  approveParentOtp,
  denyParentOtp,
  getChildChatHistory,
  getChildConnections,
  reportChildSafety
} from "../controllers/parent.controllers.js"

const parentRouter = express.Router()

const setupIpLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, bucket: "parent-setup-ip" })
const setupIdLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  bucket: "parent-setup-id",
  keyGenerator: (req) => normalizeKeyPart(req.body?.email)
})
const loginIpLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, bucket: "parent-login-ip" })
const loginIdLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  bucket: "parent-login-id",
  keyGenerator: (req) => normalizeKeyPart(req.body?.email)
})
const resetIpLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, bucket: "parent-reset-ip" })
const resetIdLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  bucket: "parent-reset-id",
  keyGenerator: (req) => normalizeKeyPart(req.body?.email)
})

parentRouter.post("/auth/register", setupIpLimit, setupIdLimit, requestParentSetup)
parentRouter.post("/auth/verify-setup", setupIpLimit, setupIdLimit, verifyParentSetup)
parentRouter.post("/auth/complete-setup", setupIpLimit, setupIdLimit, completeParentSetup)
parentRouter.post("/auth/login", loginIpLimit, loginIdLimit, parentSignIn)
parentRouter.post("/auth/logout", parentSignOut)
parentRouter.get("/auth/me", isParentAuth, getCurrentParent)
parentRouter.post("/auth/refresh", refreshParentSession)

parentRouter.post("/auth/forgot-password", resetIpLimit, resetIdLimit, sendParentPasswordReset)
parentRouter.post("/auth/verify-reset", resetIpLimit, resetIdLimit, verifyParentPasswordReset)
parentRouter.post("/auth/reset-password", resetIpLimit, resetIdLimit, resetParentPassword)

// Authenticated Parent Portal data routes. Ownership is re-checked inside every
// controller from the parent's linked email, never trusted from the client.
const portalLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 600, bucket: "parent-portal" })

parentRouter.get("/children", portalLimit, isParentAuth, getParentChildren)
parentRouter.get("/children/:childId", portalLimit, isParentAuth, getChildProgress)
parentRouter.get("/children/:childId/chat", portalLimit, isParentAuth, getChildChatHistory)
parentRouter.get("/children/:childId/connections", portalLimit, isParentAuth, getChildConnections)
parentRouter.post("/children/:childId/report", portalLimit, isParentAuth, reportChildSafety)

parentRouter.get("/otp/pending", portalLimit, isParentAuth, getParentPendingOtp)
parentRouter.post("/otp/:id/approve", portalLimit, isParentAuth, approveParentOtp)
parentRouter.post("/otp/:id/deny", portalLimit, isParentAuth, denyParentOtp)

export default parentRouter
