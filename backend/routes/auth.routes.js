import express from "express"
import { resetPassword, sendOtp, signIn, signOut, signUp, signUpChild, verifyOtp } from "../controllers/auth.controllers.js"
import rateLimit, { normalizeKeyPart } from "../middlewares/rateLimit.js"

const authRouter=express.Router()

const FIFTEEN_MINUTES=15*60*1000

const loginIpLimit=rateLimit({windowMs:FIFTEEN_MINUTES,max:30,bucket:"login-ip"})
const loginIdLimit=rateLimit({
    windowMs:FIFTEEN_MINUTES,
    max:10,
    bucket:"login-id",
    keyGenerator:(req)=>normalizeKeyPart(req.body?.email||req.body?.userName)
})
const signupLimit=rateLimit({windowMs:60*60*1000,max:10,bucket:"signup-ip"})
const resetEmailLimit=rateLimit({
    windowMs:FIFTEEN_MINUTES,
    max:5,
    bucket:"reset-email",
    keyGenerator:(req)=>normalizeKeyPart(req.body?.email)
})
const resetIpLimit=rateLimit({windowMs:FIFTEEN_MINUTES,max:20,bucket:"reset-ip"})
const verifyIpLimit=rateLimit({windowMs:FIFTEEN_MINUTES,max:40,bucket:"reset-verify-ip"})
const verifyEmailLimit=rateLimit({
    windowMs:FIFTEEN_MINUTES,
    max:15,
    bucket:"reset-verify-email",
    keyGenerator:(req)=>normalizeKeyPart(req.body?.email)
})
const resetPasswordLimit=rateLimit({windowMs:FIFTEEN_MINUTES,max:15,bucket:"reset-password-ip"})

authRouter.post("/signup",signupLimit,signUp)
authRouter.post("/signup/child",signupLimit,signUpChild)
authRouter.post("/signin",loginIpLimit,loginIdLimit,signIn)
authRouter.post("/sendOtp",resetIpLimit,resetEmailLimit,sendOtp)
authRouter.post("/verifyOtp",verifyIpLimit,verifyEmailLimit,verifyOtp)
authRouter.post("/resetPassword",resetPasswordLimit,resetPassword)
authRouter.get("/signout",signOut)

export default authRouter
