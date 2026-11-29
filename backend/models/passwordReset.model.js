import mongoose from "mongoose"

// Short-lived, single-use password-reset code.
// The code itself is only ever stored as a bcrypt hash; the record is deleted after use.
const passwordResetSchema=new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true,
        index:true
    },
    codeHash:{
        type:String,
        required:true
    },
    expiresAt:{
        type:Date,
        required:true
    },
    attemptsRemaining:{
        type:Number,
        default:5
    },
    verifiedAt:{
        type:Date,
        default:null
    },
    consumedAt:{
        type:Date,
        default:null
    }
},{timestamps:true})

// MongoDB removes expired documents automatically.
passwordResetSchema.index({expiresAt:1},{expireAfterSeconds:0})
passwordResetSchema.index({userId:1,createdAt:-1})

const PasswordReset=mongoose.model("PasswordReset",passwordResetSchema)
export default PasswordReset
