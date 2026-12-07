import mongoose from "mongoose"

// Append-only audit trail for parent actions. Admin reads this in Stage 5;
// auth events are already written in Stage 1.
const parentAuditLogSchema = new mongoose.Schema({
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: "ParentAccount", required: true },
  action: { type: String, required: true },
  targetType: { type: String },
  targetId: { type: String },
  meta: { type: Object },
  ip: { type: String },
  userAgent: { type: String }
}, { timestamps: true })

parentAuditLogSchema.index({ parentId: 1, createdAt: -1 })
parentAuditLogSchema.index({ action: 1, createdAt: -1 })

const ParentAuditLog = mongoose.model("ParentAuditLog", parentAuditLogSchema)
export default ParentAuditLog
