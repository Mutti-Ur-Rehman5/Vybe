import mongoose from "mongoose"

const parentSetupSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true },
  codeHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  attemptsRemaining: { type: Number, default: 5 },
  verifiedAt: { type: Date, default: null },
  consumedAt: { type: Date, default: null }
}, { timestamps: true })

parentSetupSchema.index({ email: 1 })
parentSetupSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

const ParentSetup = mongoose.model("ParentSetup", parentSetupSchema)
export default ParentSetup
