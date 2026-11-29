import jwt from "jsonwebtoken"

// Access token. Short enough to limit the value of a leaked token, long enough not to
// interrupt normal use. Every token carries the user's tokenVersion so a password reset
// (or forced logout) invalidates all previously issued tokens.
const genToken=async (user)=>{
    const userId=user?._id || user
    const tv=Number(user?.tokenVersion || 0)
    return jwt.sign({userId,tv},process.env.JWT_SECRET,{
        expiresIn:process.env.JWT_EXPIRES_IN||"7d"
    })
}

export default genToken
