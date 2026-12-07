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

export default parentRouter
