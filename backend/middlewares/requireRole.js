import User from "../models/user.model.js"

// Role guard. Always used after isAuth.
// Roles are matched exactly: an adult-only route lists "ADULT" (and "ADULT_TEMPORARY"),
// so CHILD and ADMIN accounts are rejected even though they are authenticated.
const requireRole=(...roles)=>{
    return async (req,res,next)=>{
        try {
            let role=req.userRole

            if(!role){
                const user=await User.findById(req.userId).select("role isActive")
                if(!user){
                    return res.status(401).json({message:"Not authenticated"})
                }
                if(user.isActive===false){
                    return res.status(403).json({message:"Account deactivated"})
                }
                role=user.role
                req.userRole=role
            }

            if(!roles.includes(role)){
                return res.status(403).json({message:"Access denied"})
            }

            return next()
        } catch (error) {
            console.error("[requireRole] unexpected error:", error && error.message)
            return res.status(500).json({message:"Internal server error"})
        }
    }
}

export default requireRole
