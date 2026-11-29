import express from "express"
import { adminLogin } from "../controllers/adminAuth.controllers.js"
import rateLimit, { normalizeKeyPart } from "../middlewares/rateLimit.js"

const adminAuthRouter=express.Router()

const adminLoginLimit=rateLimit({windowMs:15*60*1000,max:20,bucket:"admin-login-ip"})
const adminLoginIdLimit=rateLimit({
    windowMs:15*60*1000,
    max:8,
    bucket:"admin-login-id",
    keyGenerator:(req)=>normalizeKeyPart(req.body?.email)
})

adminAuthRouter.post("/login",adminLoginLimit,adminLoginIdLimit,adminLogin)

export default adminAuthRouter
