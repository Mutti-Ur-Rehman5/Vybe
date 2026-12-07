import jwt from "jsonwebtoken"
import User from "../models/user.model.js"

// Authentication middleware.
// - Token comes from the Authorization: Bearer header (cross-origin SPA) or the auth cookie (local dev).
// - Missing/invalid/expired tokens always get a generic 401 (never a 500 or raw JWT error text).
// - The user is loaded on every request so deactivated/deleted accounts are rejected immediately.
const isAuth=async (req,res,next)=>{
    try {
        const authHeader=req.headers.authorization
        const bearerToken=authHeader&&authHeader.startsWith("Bearer ")?authHeader.slice(7):null
        const token=bearerToken || req.cookies.token
        if(!token){
            return res.status(401).json({message:"Not authenticated"})
        }

        let verifyToken
        try {
            verifyToken=jwt.verify(token,process.env.JWT_SECRET)
        } catch (jwtError) {
            return res.status(401).json({message:"Session expired. Please sign in again."})
        }

        // Parent portal tokens must never be accepted on user routes.
        if(verifyToken?.role==="PARENT" || verifyToken?.purpose==="parent_access" || verifyToken?.purpose==="parent_refresh"){
            return res.status(403).json({message:"Access denied"})
        }

        req.userId=verifyToken.userId

        const user=await User.findById(req.userId).select("isActive role tokenVersion")
        if(!user){
            return res.status(401).json({message:"Not authenticated"})
        }
        if(user.isActive===false){
            return res.status(403).json({message:"Account deactivated. Contact an administrator."})
        }
        // Token versioning lets us revoke every existing session (password reset, forced logout).
        if(Number(verifyToken.tv||0)!==Number(user.tokenVersion||0)){
            return res.status(401).json({message:"Session expired. Please sign in again."})
        }
        req.userRole=user.role

        return next()
    } catch (error) {
        console.error("[isAuth] unexpected error:", error && error.message)
        return res.status(500).json({message:"Internal server error"})
    }
 }

 export default isAuth