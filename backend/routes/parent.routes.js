import express from "express"
import multer from "multer"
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
import {
  getParentContent,
  createParentContent,
  updateParentContent,
  deleteParentContent,
  toggleParentContent,
  getParentBundles,
  createParentBundle,
  updateParentBundle,
  deleteParentBundle
} from "../controllers/parentContent.controllers.js"
import {
  getParentAssignments,
  createParentAssignment,
  updateParentAssignment,
  deleteParentAssignment,
  confirmParentAssignment
} from "../controllers/parentAssignments.controllers.js"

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

// Parent-created learning content. Files pass the same MIME/size checks as other
// uploads; text is moderated before anything becomes visible to a child.
const contentUpload = multer({
  dest: "./public",
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\//.test(file.mimetype)) return cb(null, true)
    return cb(null, false)
  }
})
const uploadContent = (req, res, next) => {
  contentUpload.fields([
    { name: "coverImage", maxCount: 1 },
    { name: "image", maxCount: 1 },
    { name: "illustrations", maxCount: 4 }
  ])(req, res, (error) => {
    if (!error) return next()
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: "Images must be 5MB or smaller" })
    }
    return res.status(400).json({ message: "Only image uploads are allowed" })
  })
}

parentRouter.get("/content/bundles", portalLimit, isParentAuth, getParentBundles)
parentRouter.post("/content/bundles", portalLimit, isParentAuth, createParentBundle)
parentRouter.put("/content/bundles/:id", portalLimit, isParentAuth, updateParentBundle)
parentRouter.delete("/content/bundles/:id", portalLimit, isParentAuth, deleteParentBundle)

parentRouter.get("/content/:type", portalLimit, isParentAuth, getParentContent)
parentRouter.post("/content/:type", portalLimit, isParentAuth, uploadContent, createParentContent)
parentRouter.put("/content/:type/:id", portalLimit, isParentAuth, uploadContent, updateParentContent)
parentRouter.delete("/content/:type/:id", portalLimit, isParentAuth, deleteParentContent)
parentRouter.post("/content/:type/:id/toggle", portalLimit, isParentAuth, toggleParentContent)

// Assignments. An optional image uses the same MIME/size checks as content uploads.
parentRouter.get("/assignments", portalLimit, isParentAuth, getParentAssignments)
parentRouter.post("/assignments", portalLimit, isParentAuth, uploadContent, createParentAssignment)
parentRouter.put("/assignments/:id", portalLimit, isParentAuth, uploadContent, updateParentAssignment)
parentRouter.delete("/assignments/:id", portalLimit, isParentAuth, deleteParentAssignment)
parentRouter.post("/assignments/:id/confirm", portalLimit, isParentAuth, confirmParentAssignment)

export default parentRouter
