import mongoose from "mongoose"
import { contentOwnershipFields, addContentOwnershipIndexes } from "./contentOwnership.js"

// A named bundle groups parent-created quiz questions or game rounds so they can be
// assigned as a unit. Items must all belong to the same parent.
const contentBundleSchema = new mongoose.Schema({
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ParentAccount",
    required: true,
    index: true
  },
  name: { type: String, required: true, trim: true },
  contentType: {
    type: String,
    enum: ["quiz", "game"],
    default: "quiz"
  },
  gameType: {
    type: String,
    enum: ["word-scramble", "odd-one-out", "pattern-finder", "memory-match", "animal", "truefalse", null],
    default: null
  },
  itemIds: [{
    type: mongoose.Schema.Types.ObjectId
  }],
  ...contentOwnershipFields()
}, { timestamps: true })

contentBundleSchema.index({ parentId: 1, createdAt: -1 })
addContentOwnershipIndexes(contentBundleSchema)

const ContentBundle = mongoose.model("ContentBundle", contentBundleSchema)
export default ContentBundle
