import mongoose from "mongoose"

const parentAccountSchema = new mongoose.Schema({
  name: { type: String, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, select: false },
  isVerified: { type: Boolean, default: false },
  status: { type: String, enum: ["active", "suspended"], default: "active" },
  tokenVersion: { type: Number, default: 0, select: false },
  lastLoginAt: { type: Date }
}, { timestamps: true })

parentAccountSchema.index({ status: 1 })

parentAccountSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.passwordHash
    delete ret.tokenVersion
    delete ret.__v
    return ret
  }
})

const ParentAccount = mongoose.model("ParentAccount", parentAccountSchema)
export default ParentAccount
