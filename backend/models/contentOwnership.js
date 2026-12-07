import mongoose from "mongoose"
import { filterUserInput, postFilter } from "../services/flockchat.service.js"

// Shared ownership + moderation fields added to every piece of kids learning content.
// Admin content keeps the default ("ADMIN", global audience) so existing documents and
// admin UI behaviour are unchanged. Parent content is always scoped to explicit children.
export const contentOwnershipFields = () => ({
  ownerType: {
    type: String,
    enum: ["ADMIN", "PARENT"],
    default: "ADMIN",
    index: true
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ParentAccount",
    default: null,
    index: true
  },
  // Only used by parent content: empty for admin means "global".
  audienceChildIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],
  status: {
    type: String,
    enum: ["ACTIVE", "PENDING", "REJECTED", "INACTIVE"],
    default: "ACTIVE",
    index: true
  },
  curriculum: {
    subject: { type: String, trim: true, default: "" },
    class: { type: String, trim: true, default: "" },
    chapter: { type: String, trim: true, default: "" }
  },
  moderation: {
    flagged: { type: Boolean, default: false },
    reason: { type: String, default: "" },
    reviewedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  }
})

export const addContentOwnershipIndexes = (schema) => {
  schema.index({ ownerType: 1, ownerId: 1, status: 1 })
  schema.index({ audienceChildIds: 1, status: 1 })
}

// Kids-facing visibility: global admin content plus active parent content explicitly
// shared with this child. A child can never see another family's parent content.
export const contentVisibility = (childId) => ({
  isActive: { $ne: false },
  $or: [
    { ownerType: { $in: ["ADMIN", null] } },
    { ownerType: "PARENT", status: "ACTIVE", audienceChildIds: childId }
  ]
})

export const visibilityForChild = (childId, extra = {}) => ({
  ...contentVisibility(childId),
  ...extra
})

// Reuse the existing FlockMind moderation rules for every parent-supplied text field.
export const moderateContent = (texts = []) => {
  for (const value of texts) {
    const text = typeof value === "string" ? value.trim() : ""
    if (!text) continue
    const inputCheck = filterUserInput(text)
    if (!inputCheck.safe) return { flagged: true, reason: inputCheck.reason }
    const outputCheck = postFilter(text)
    if (!outputCheck.safe) return { flagged: true, reason: outputCheck.reason }
  }
  return { flagged: false, reason: "" }
}

const cleanText = (value, max) => String(value ?? "").trim().slice(0, max)

export const normalizeCurriculum = (raw = {}) => {
  let value = raw
  // Story uploads use multipart, so the curriculum arrives as a JSON string.
  if (typeof value === "string") {
    try { value = JSON.parse(value) } catch { value = {} }
  }
  if (!value || typeof value !== "object") value = {}
  return {
    subject: cleanText(value.subject, 60),
    class: cleanText(value.class ?? value.classLevel, 40),
    chapter: cleanText(value.chapter, 80)
  }
}

export const contentSource = (doc) => (doc?.ownerType === "PARENT" ? "PARENT" : "ADMIN")
