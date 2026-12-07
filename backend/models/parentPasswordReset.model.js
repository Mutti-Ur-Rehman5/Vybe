import mongoose from "mongoose"

const parentPasswordResetSchema = new mongoose.Schema({
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: "ParentAccount", required: true },
  codeHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  attemptsRemaining: { type: Number, default: 5 },
  verifiedAt: { type: Date, default: null },
  consumedAt: { type: Date, default: null }
}, { timestamps: true })

parentPasswordResetSchema.index({ parentId: 1 })
parentPasswordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

const ParentPasswordReset = mongoose.model("ParentPasswordReset", parentPasswordResetSchema)
export default ParentPasswordReset
