import crypto from "crypto"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import sendMail from "../config/Mail.js"
import genToken from "../config/token.js"
import { cookieOptions, clearCookieOptions } from "../config/cookie.js"
import User from "../models/user.model.js"
import KidsProfile from "../models/kidsProfile.model.js"
import PasswordReset from "../models/passwordReset.model.js"
import { validatePassword, isValidEmail, normalizeEmail, validateKidAge } from "../utils/validation.js"

const BCRYPT_ROUNDS=10
const RESET_CODE_TTL_MS=10*60*1000
const MAX_RESET_ATTEMPTS=5
const GENERIC_RESET_MESSAGE="If an account exists for that email, a reset code has been sent."
const GENERIC_CODE_ERROR="Invalid or expired code."
const INVALID_CREDENTIALS="Invalid credentials"

// A fixed hash keeps sign-in timing constant-ish when the account does not exist.
const DUMMY_HASH=bcrypt.hashSync("not-a-real-password",BCRYPT_ROUNDS)

const safeUser=(user,token)=>({
    _id:user._id,
    name:user.name,
    userName:user.userName,
    email:user.email,
    profileImage:user.profileImage,
    bio:user.bio,
    profession:user.profession,
    gender:user.gender,
    role:user.role || "ADULT",
    dateOfBirth:user.dateOfBirth,
    isVerified:user.isVerified,
    followers:user.followers,
    following:user.following,
    posts:user.posts,
    saved:user.saved,
    loops:user.loops,
    story:user.story,
    token
})

const signResetToken=(record)=>{
    return jwt.sign(
        {purpose:"password_reset",resetId:String(record._id),userId:String(record.userId)},
        process.env.JWT_SECRET,
        {expiresIn:"10m"}
    )
}

const logEmailFailure=(error)=>{
    console.error("[auth] password reset email failed:", error && error.message)
}

export const signUp=async (req,res)=>{
    try {
        const {name,email,password,userName}=req.body||{}

        if(!name||!userName||!email){
            return res.status(400).json({message:"Name, username and email are required"})
        }
        if(!isValidEmail(email)){
            return res.status(400).json({message:"Enter a valid email addressss"})
        }
        if(typeof userName!=="string"||userName.trim().length<3){
            return res.status(400).json({message:"Username must be at least 3 characters"})
        }

        const passwordError=validatePassword(password)
        if(passwordError){
            return res.status(400).json({message:passwordError})
        }

        const normalizedEmail=normalizeEmail(email)

        const findByEmail=await User.findOne({email:normalizedEmail})
        if(findByEmail){
            return res.status(400).json({message:"Email already exist !"})
        }
        const findByUserName=await User.findOne({userName:userName.trim()})
        if(findByUserName){
            return res.status(400).json({message:"UserName already exist !"})
        }

        const hashedPassword=await bcrypt.hash(password,BCRYPT_ROUNDS)

        const user=await User.create({
            name,
            userName:userName.trim(),
            email:normalizedEmail,
            password:hashedPassword
        })

        const token=await genToken(user)
        res.cookie("token",token,cookieOptions())

        return res.status(201).json(safeUser(user,token))
    } catch (error) {
        if(error && error.code===11000){
            return res.status(400).json({message:"Email or username already in use"})
        }
        console.error("[auth] signup error:", error && error.message)
        return res.status(500).json({message:"Could not create the account"})
    }
}

export const signIn=async (req,res)=>{
    try {
        const {password,userName,email}=req.body||{}
        const identifier=typeof (email||userName)==="string"?(email||userName).trim():""

        if(!identifier||typeof password!=="string"||!password){
            return res.status(400).json({message:INVALID_CREDENTIALS})
        }

        const user=await User.findOne({
            $or:[{userName:identifier},{email:identifier.toLowerCase()}]
        }).select("+password +tokenVersion")

        const isMatch=await bcrypt.compare(password,user?.password||DUMMY_HASH)

        if(!user||!isMatch){
            return res.status(400).json({message:INVALID_CREDENTIALS})
        }
        if(user.isActive===false){
            return res.status(403).json({message:"Account deactivated. Contact an administrator."})
        }

        const token=await genToken(user)
        res.cookie("token",token,cookieOptions())

        return res.status(200).json(safeUser(user,token))
    } catch (error) {
        console.error("[auth] signin error:", error && error.message)
        return res.status(500).json({message:"Could not sign in"})
    }
}


export const signOut=async (req,res)=>{
    try {
        res.clearCookie("token",clearCookieOptions())
        return res.status(200).json({message:"sign out successfully"})
    } catch (error) {
        return res.status(500).json({message:"Could not sign out"})
    }
}

// ==================== Password reset ====================

const maskEmail=(email)=>{
    const [local,domain=""]=String(email||"").split("@")
    if(!local) return ""
    const visible=local.slice(0,1)
    return `${visible}***@${domain}`
}

export const sendOtp=async (req,res)=>{
    try {
        const email=normalizeEmail(req.body?.email)
        if(!email){
            return res.status(400).json({message:"Email is required"})
        }
        if(!isValidEmail(email)){
            return res.status(400).json({message:"Enter a valid email address"})
        }

        const user=await User.findOne({email}).select("_id email role parentEmail isActive")

        // Always hash (even when the account is missing) so response timing does not reveal existence.
        const code=String(crypto.randomInt(0,1000000)).padStart(6,"0")
        const codeHash=await bcrypt.hash(code,BCRYPT_ROUNDS)

        if(user && user.isActive!==false){
            await PasswordReset.deleteMany({userId:user._id})
            await PasswordReset.create({
                userId:user._id,
                codeHash,
                expiresAt:new Date(Date.now()+RESET_CODE_TTL_MS),
                attemptsRemaining:MAX_RESET_ATTEMPTS
            })

            const recipients=[user.email]
            if(user.role==="CHILD" && user.parentEmail && normalizeEmail(user.parentEmail)!==normalizeEmail(user.email)){
                recipients.push(normalizeEmail(user.parentEmail))
            }

            try {
                await Promise.all(recipients.map((to)=>sendMail(to,code,10)))
            } catch (error) {
                logEmailFailure(error)
                return res.status(500).json({message:"Could not send reset code. Please try again later."})
            }
        }

        return res.status(200).json({
            message:GENERIC_RESET_MESSAGE,
            maskedEmail:maskEmail(email)
        })
    } catch (error) {
        console.error("[auth] sendOtp error:", error && error.message)
        return res.status(500).json({message:"Could not process the request"})
    }
}


export const verifyOtp=async (req,res)=>{
    try {
        const email=normalizeEmail(req.body?.email)
        const otp=typeof req.body?.otp==="string"?req.body.otp.trim():String(req.body?.otp??"")

        if(!email||!otp){
            return res.status(400).json({message:"Email and code are required"})
        }
        if(!/^\d{6}$/.test(otp)){
            return res.status(400).json({message:GENERIC_CODE_ERROR})
        }

        const user=await User.findOne({email})
        if(!user){
            return res.status(400).json({message:GENERIC_CODE_ERROR})
        }

        const record=await PasswordReset.findOne({userId:user._id,consumedAt:null}).sort({createdAt:-1})

        if(!record || record.expiresAt<=new Date()){
            if(record) await PasswordReset.deleteMany({userId:user._id})
            return res.status(400).json({message:GENERIC_CODE_ERROR})
        }
        if(record.attemptsRemaining<=0){
            return res.status(429).json({message:"Too many attempts. Request a new code."})
        }

        const isMatch=await bcrypt.compare(otp,record.codeHash)
        if(!isMatch){
            record.attemptsRemaining=Math.max(0,record.attemptsRemaining-1)
            await record.save()
            return res.status(400).json({message:`${GENERIC_CODE_ERROR} ${record.attemptsRemaining} attempts left.`})
        }

        record.verifiedAt=new Date()
        await record.save()

        return res.status(200).json({
            message:"Code verified",
            resetToken:signResetToken(record)
        })
    } catch (error) {
        console.error("[auth] verifyOtp error:", error && error.message)
        return res.status(500).json({message:"Could not verify the code"})
    }
}

export const resetPassword=async (req,res)=>{
    try {
        const email=normalizeEmail(req.body?.email)
        const {password,resetToken}=req.body||{}

        const passwordError=validatePassword(password)
        if(passwordError){
            return res.status(400).json({message:passwordError})
        }
        if(!email||!resetToken){
            return res.status(400).json({message:"Verify your reset code before setting a new password"})
        }

        let payload
        try {
            payload=jwt.verify(resetToken,process.env.JWT_SECRET)
        } catch {
            return res.status(400).json({message:"This reset link has expired. Request a new code."})
        }
        if(payload.purpose!=="password_reset"||!payload.resetId){
            return res.status(400).json({message:"This reset link is invalid. Request a new code."})
        }

        const user=await User.findOne({email})
        if(!user||String(user._id)!==String(payload.userId)){
            return res.status(400).json({message:"This reset link is invalid. Request a new code."})
        }

        const record=await PasswordReset.findOne({_id:payload.resetId,userId:user._id,consumedAt:null})
        if(!record||!record.verifiedAt||record.expiresAt<=new Date()){
            return res.status(400).json({message:"This reset link has expired. Request a new code."})
        }

        const hashedPassword=await bcrypt.hash(password,BCRYPT_ROUNDS)

        // Atomically replace the password and revoke every previously issued token.
        await User.updateOne(
            {_id:user._id},
            {
                $set:{
                    password:hashedPassword,
                    isOtpVerified:false,
                    resetOtp:null,
                    otpExpires:null
                },
                $inc:{tokenVersion:1}
            }
        )

        record.consumedAt=new Date()
        await record.save()
        await PasswordReset.deleteMany({userId:user._id})

        return res.status(200).json({message:"password reset successfully"})
    } catch (error) {
        console.error("[auth] resetPassword error:", error && error.message)
        return res.status(500).json({message:"Could not reset the password"})
    }
}

export const signUpChild=async (req,res)=>{
    try {
        const {name,userName,childEmail,parentEmail,password,dateOfBirth,avatarId}=req.body||{}

        if(!name||!userName||!childEmail||!parentEmail){
            return res.status(400).json({message:"name, username, child email and parent email are required"})
        }
        if(!isValidEmail(childEmail)||!isValidEmail(parentEmail)){
            return res.status(400).json({message:"Enter valid child and parent email addresses"})
        }

        const normalizedChildEmail=normalizeEmail(childEmail)
        const normalizedParentEmail=normalizeEmail(parentEmail)

        if(normalizedChildEmail===normalizedParentEmail){
            return res.status(400).json({message:"child email and parent email must be different"})
        }

        const passwordError=validatePassword(password)
        if(passwordError){
            return res.status(400).json({message:passwordError})
        }

        const ageError=validateKidAge(dateOfBirth)
        if(ageError){
            return res.status(400).json({message:ageError})
        }

        const findByEmail=await User.findOne({email:normalizedChildEmail})
        if(findByEmail){
            return res.status(400).json({message:"Email already exist !"})
        }

        const findByUserName=await User.findOne({userName:userName.trim()})
        if(findByUserName){
            return res.status(400).json({message:"UserName already exist !"})
        }

        const hashedPassword=await bcrypt.hash(password,BCRYPT_ROUNDS)

        const user=await User.create({
            name,
            userName:userName.trim(),
            email:normalizedChildEmail,
            password:hashedPassword,
            role:"CHILD",
            parentEmail:normalizedParentEmail,
            dateOfBirth:dateOfBirth?new Date(dateOfBirth):undefined,
            profileImage:avatarId||undefined
        })

        await KidsProfile.create({userId:user._id})

        const token=await genToken(user)
        res.cookie("token",token,cookieOptions())

        return res.status(201).json(safeUser(user,token))
    } catch (error) {
        if(error && error.code===11000){
            return res.status(400).json({message:"Email or username already in use"})
        }
        console.error("[auth] child signup error:", error && error.message)
        return res.status(500).json({message:"Could not create the account"})
    }
}
