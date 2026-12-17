import crypto from "crypto"
import Assignment from "../models/assignment.model.js"
import KidsProfile from "../models/kidsProfile.model.js"
import ContentBundle from "../models/contentBundle.model.js"
import QuizQuestion from "../models/quizQuestion.model.js"
import QuizResult from "../models/quizResult.model.js"
import { awardStars } from "./rewards.service.js"
import { visibilityForChild, contentSource } from "../models/contentOwnership.js"

export const ASSIGNMENT_GAME_TYPES = ["word-scramble", "odd-one-out", "pattern-finder", "memory-match", "animal", "truefalse"]

export const findChildCompletion = (assignment, childId) => {
  if (!assignment) return null
  return (assignment.completions || []).find((item) => String(item.childId) === String(childId)) || null
}

// PENDING / AWAITING_PARENT / DONE, plus OVERDUE for display when the due date passed.
export const assignmentStatusFor = (assignment, completion) => {
  if (completion?.status === "DONE") return "DONE"
  if (completion?.status === "AWAITING_PARENT") return "AWAITING_PARENT"
  if (assignment?.dueDate && new Date(assignment.dueDate).getTime() < Date.now()) return "OVERDUE"
  return "PENDING"
}

// Record a play result and award the assignment reward once. The atomic claim on
// starsAwarded makes repeat submissions safe even if two requests arrive together.
export const recordAssignmentProgress = async ({
  assignmentId,
  childId,
  score = 0,
  total = 0,
  timeSpentSeconds = 0,
  requireTarget = true
}) => {
  const assignment = await Assignment.findOne({ _id: assignmentId, status: "ACTIVE", childIds: childId })
  if (!assignment) return { found: false, completed: false }

  const completion = findChildCompletion(assignment, childId)
  if (!completion) return { found: false, completed: false }
  if (completion.status === "DONE") {
    return { found: true, completed: true, alreadyDone: true, assignment }
  }

  const numericScore = Number(score) || 0
  const numericTotal = Number(total) || 0
  const percent = numericTotal > 0 ? Math.round((numericScore / numericTotal) * 100) : (assignment.type === "story" ? 100 : 0)
  const eligible = assignment.type !== "game" || !requireTarget || numericScore >= Number(assignment.targetScore || 0)

  if (!eligible) {
    await Assignment.updateOne(
      { _id: assignment._id, "completions.childId": childId },
      {
        $set: {
          "completions.$.score": Math.max(Number(completion.score || 0), numericScore),
          "completions.$.total": numericTotal || Number(completion.total || 0),
          "completions.$.percent": percent,
          "completions.$.timeSpentSeconds": timeSpentSeconds || Number(completion.timeSpentSeconds || 0)
        }
      }
    )
    return { found: true, completed: false, eligible: false, assignment }
  }

  const claimed = await Assignment.findOneAndUpdate(
    {
      _id: assignment._id,
      status: "ACTIVE",
      completions: {
        $elemMatch: {
          childId,
          status: { $ne: "DONE" },
          starsAwarded: { $ne: true }
        }
      }
    },
    {
      $set: {
        "completions.$.status": "DONE",
        "completions.$.score": Math.max(Number(completion.score || 0), numericScore),
        "completions.$.total": numericTotal || Number(completion.total || 0),
        "completions.$.percent": percent,
        "completions.$.timeSpentSeconds": timeSpentSeconds || Number(completion.timeSpentSeconds || 0),
        "completions.$.completedAt": new Date(),
        "completions.$.starsAwarded": true,
        "completions.$.starsAwardedAt": new Date()
      }
    },
    { new: true }
  )

  if (!claimed) {
    return { found: true, completed: true, alreadyDone: true, assignment }
  }

  const totalStars = await awardStars(childId, Number(assignment.starReward) || 0)
  return { found: true, completed: true, eligible: true, totalStars, assignment: claimed }
}

export const markFreeTaskAwaitingParent = async (assignmentId, childId) => {
  const assignment = await Assignment.findOne({ _id: assignmentId, status: "ACTIVE", type: "free", childIds: childId })
  if (!assignment) return { found: false }
  const completion = findChildCompletion(assignment, childId)
  if (!completion) return { found: false }
  if (completion.status === "DONE") return { found: true, alreadyDone: true, assignment }
  completion.status = "AWAITING_PARENT"
  completion.completedAt = new Date()
  await assignment.save()
  return { found: true, awaitingParent: true, assignment }
}

export const confirmFreeTask = async (assignmentId, parentId, childId) => {
  const assignment = await Assignment.findOne({ _id: assignmentId, parentId, status: "ACTIVE", type: "free", childIds: childId })
  if (!assignment) return { found: false }
  const completion = findChildCompletion(assignment, childId)
  if (!completion) return { found: false }
  if (completion.status !== "AWAITING_PARENT") {
    return { found: true, notAwaiting: true, assignment }
  }

  const confirmed = await Assignment.findOneAndUpdate(
    {
      _id: assignment._id,
      status: "ACTIVE",
      completions: { $elemMatch: { childId, status: "AWAITING_PARENT", starsAwarded: { $ne: true } } }
    },
    {
      $set: {
        "completions.$.status": "DONE",
        "completions.$.confirmedAt": new Date(),
        "completions.$.completedAt": completion.completedAt || new Date(),
        "completions.$.percent": 100,
        "completions.$.starsAwarded": true,
        "completions.$.starsAwardedAt": new Date()
      }
    },
    { new: true }
  )

  if (!confirmed) return { found: true, alreadyDone: true, assignment }
  const totalStars = await awardStars(childId, Number(assignment.starReward) || 0)
  return { found: true, confirmed: true, totalStars, assignment: confirmed }
}

// Story assignments are evaluated against the child's completed-story list. The
// existing read endpoint already enforces the reading timer.
export const syncStoryAssignments = async (childId) => {
  const profile = await KidsProfile.findOne({ userId: childId }).select("completedStories").lean()
  const completed = new Set((profile?.completedStories || []).map((id) => String(id)))
  if (completed.size === 0) return
  const assignments = await Assignment.find({ childIds: childId, status: "ACTIVE", type: "story" }).select("_id storyId completions")
  for (const assignment of assignments) {
    if (!assignment.storyId) continue
    const completion = findChildCompletion(assignment, childId)
    if (completion?.status === "DONE") continue
    if (!completed.has(String(assignment.storyId))) continue
    await recordAssignmentProgress({ assignmentId: assignment._id, childId, score: 1, total: 1, requireTarget: false })
  }
}

export const completeStoryAssignment = async (assignmentId, childId, storyId) => {
  const assignment = await Assignment.findOne({ _id: assignmentId, childIds: childId, status: "ACTIVE", type: "story" }).select("storyId")
  if (!assignment || String(assignment.storyId) !== String(storyId)) return { found: false }
  return recordAssignmentProgress({ assignmentId: assignment._id, childId, score: 1, total: 1, requireTarget: false })
}

// ==================== Child-facing assignment flow ====================

const quizSafe = (questions) => questions.map((q) => ({
  _id: q._id,
  question: q.question,
  options: q.options,
  category: q.category,
  difficulty: q.difficulty,
  image: q.image,
  source: contentSource(q),
  fromParent: q.ownerType === "PARENT"
}))

const shapeChildAssignment = (assignment, childId) => {
  const raw = typeof assignment.toObject === "function" ? assignment.toObject() : assignment
  const completion = findChildCompletion(raw, childId)
  return {
    _id: raw._id,
    title: raw.title,
    instructions: raw.instructions,
    dueDate: raw.dueDate,
    type: raw.type,
    gameType: raw.gameType,
    targetScore: raw.targetScore,
    starReward: raw.starReward,
    image: raw.image,
    status: assignmentStatusFor(raw, completion),
    createdAt: raw.createdAt,
    quizBundle: raw.quizBundleId && typeof raw.quizBundleId === "object"
      ? { _id: raw.quizBundleId._id, name: raw.quizBundleId.name, itemCount: (raw.quizBundleId.itemIds || []).length }
      : null,
    story: raw.storyId && typeof raw.storyId === "object"
      ? { _id: raw.storyId._id, title: raw.storyId.title, coverImage: raw.storyId.coverImage }
      : null,
    completion: completion
      ? {
          status: completion.status,
          score: completion.score,
          total: completion.total,
          percent: completion.percent,
          timeSpentSeconds: completion.timeSpentSeconds,
          completedAt: completion.completedAt,
          confirmedAt: completion.confirmedAt
        }
      : null
  }
}

const populateChildAssignment = (query) => query
  .populate("quizBundleId", "name itemIds")
  .populate("storyId", "title coverImage")

export const getChildAssignments = async (childId) => {
  const assignments = await populateChildAssignment(
    Assignment.find({ childIds: childId, status: "ACTIVE" }).sort({ dueDate: 1, createdAt: -1 })
  ).lean()
  return assignments.map((assignment) => shapeChildAssignment(assignment, childId))
}

export const getChildAssignment = async (assignmentId, childId) => {
  const assignment = await populateChildAssignment(
    Assignment.findOne({ _id: assignmentId, childIds: childId, status: "ACTIVE" })
  ).lean()
  if (!assignment) return null
  return shapeChildAssignment(assignment, childId)
}

export const findChildAssignment = (assignmentId, childId) => {
  return Assignment.findOne({ _id: assignmentId, childIds: childId, status: "ACTIVE" }).select(
    "title type gameType targetScore starReward quizBundleId storyId completions"
  )
}

// Build a quiz session from the assignment's parent bundle. Only questions that are
// active and shared with this child are served, so a bundle can never leak another
// family's content or an unmoderated question.
export const startQuizAssignment = async (assignment, childId) => {
  if (!assignment.quizBundleId) {
    const error = new Error("Assignment content is no longer available")
    error.status = 400
    throw error
  }
  const bundle = await ContentBundle.findOne({ _id: assignment.quizBundleId, status: "ACTIVE" }).select("itemIds")
  const pool = bundle?.itemIds?.length
    ? await QuizQuestion.find(visibilityForChild(childId, { _id: { $in: bundle.itemIds } })).lean()
    : []
  if (pool.length === 0) {
    const error = new Error("This quiz is not available to you yet")
    error.status = 400
    throw error
  }

  const sessionId = crypto.randomUUID()
  await QuizResult.create({
    userId: childId,
    gameType: "quiz",
    category: "assignment",
    score: 0,
    totalQuestions: pool.length,
    starsEarned: 0,
    status: "PENDING",
    sessionId,
    assignmentId: assignment._id,
    serverPayload: { answers: pool.map((q) => q.correctAnswer) },
    completedAt: new Date()
  })

  return {
    mode: "quiz",
    sessionId,
    category: "assignment",
    assignmentId: String(assignment._id),
    questions: quizSafe(pool),
    totalRounds: pool.length
  }
}
