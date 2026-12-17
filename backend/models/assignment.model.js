import mongoose from "mongoose"

// One assignment document can target one child or several of the parent's children.
// Completion is tracked per child so the star reward is awarded exactly once per child.
const completionSchema = new mongoose.Schema({
  childId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  status: {
    type: String,
    enum: ["PENDING", "AWAITING_PARENT", "DONE"],
    default: "PENDING"
  },
  score: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  percent: { type: Number, default: 0 },
  timeSpentSeconds: { type: Number, default: 0 },
  completedAt: { type: Date },
  confirmedAt: { type: Date },
  starsAwarded: { type: Boolean, default: false },
  starsAwardedAt: { type: Date }
}, { _id: false })

const assignmentSchema = new mongoose.Schema({
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ParentAccount",
    required: true,
    index: true
  },
  childIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }],
  title: { type: String, required: true, trim: true },
  instructions: { type: String, default: "", trim: true },
  dueDate: { type: Date },
  type: {
    type: String,
    enum: ["quiz", "story", "game", "free"],
    required: true
  },
  // Quiz assignments play a named parent bundle.
  quizBundleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ContentBundle"
  },
  // Story assignments point at a parent-created story.
  storyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "KidStory"
  },
  gameType: {
    type: String,
    enum: ["word-scramble", "odd-one-out", "pattern-finder", "memory-match", "animal", "truefalse", null],
    default: null
  },
  targetScore: { type: Number, default: 0 },
  starReward: { type: Number, default: 5 },
  image: { type: String, default: "" },
  status: {
    type: String,
    enum: ["ACTIVE", "ARCHIVED"],
    default: "ACTIVE",
    index: true
  },
  completions: [completionSchema]
}, { timestamps: true })

assignmentSchema.index({ parentId: 1, createdAt: -1 })
assignmentSchema.index({ childIds: 1, status: 1, dueDate: 1 })

const Assignment = mongoose.model("Assignment", assignmentSchema)
export default Assignment
