import mongoose from "mongoose"
import Assignment from "../models/assignment.model.js"
import User from "../models/user.model.js"
import ContentBundle from "../models/contentBundle.model.js"
import KidStory from "../models/kidStory.model.js"
import uploadOnCloudinary from "../config/cloudinary.js"
import { logParentAction } from "../utils/parentAudit.js"
import { ASSIGNMENT_GAME_TYPES, confirmFreeTask } from "../services/assignment.service.js"

const fail = (status, message) => {
  const error = new Error(message)
  error.status = status
  return error
}

const text = (value, max = 500) => String(value ?? "").trim().slice(0, max)
const int = (value, fallback = 0) => {
  const n = Number(value)
  return Number.isFinite(n) ? Math.trunc(n) : fallback
}
const clamp = (value, min, max, fallback) => Math.min(max, Math.max(min, int(value, fallback)))

const parseChildIds = async (req, raw) => {
  let list = raw
  if (typeof list === "string") {
    try { list = JSON.parse(list) } catch { list = list.split(",") }
  }
  if (!Array.isArray(list)) list = []
  const ids = [...new Set(list.map(String).filter((id) => mongoose.Types.ObjectId.isValid(id)))]
  if (ids.length === 0) throw fail(400, "Choose at least one of your children")
  const owned = await User.find({ role: "CHILD", parentEmail: req.parent.email }).distinct("_id")
  const ownedSet = new Set(owned.map(String))
  if (ids.some((id) => !ownedSet.has(id))) throw fail(403, "Access denied")
  return ids.map((id) => new mongoose.Types.ObjectId(id))
}

const parseDueDate = (raw) => {
  if (raw === undefined) return undefined
  if (!raw) return null
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) throw fail(400, "Due date is not valid")
  return date
}

const uploadedImage = async (req) => {
  const file = req.files?.image?.[0]
  if (!file) return undefined
  return uploadOnCloudinary(file.path)
}

const validateContent = async (parentId, type, body, childIds = []) => {
  const data = { quizBundleId: null, storyId: null, gameType: null, targetScore: 0 }
  const targetSet = new Set(childIds.map(String))
  const coversChildren = (audience = []) => {
    const shared = new Set(audience.map(String))
    return [...targetSet].every((id) => shared.has(id))
  }
  if (type === "quiz") {
    if (!mongoose.Types.ObjectId.isValid(String(body.quizBundleId || ""))) throw fail(400, "Choose a quiz bundle")
    const bundle = await ContentBundle.findOne({ _id: body.quizBundleId, parentId, contentType: "quiz", status: "ACTIVE" })
    if (!bundle) throw fail(400, "Choose one of your active quiz bundles")
    if (!coversChildren(bundle.audienceChildIds)) throw fail(400, "This quiz is not shared with every child you selected")
    data.quizBundleId = bundle._id
  }
  if (type === "story") {
    if (!mongoose.Types.ObjectId.isValid(String(body.storyId || ""))) throw fail(400, "Choose a story")
    const story = await KidStory.findOne({ _id: body.storyId, ownerType: "PARENT", ownerId: parentId, status: "ACTIVE" })
    if (!story) throw fail(400, "Choose one of your active stories")
    if (!coversChildren(story.audienceChildIds)) throw fail(400, "This story is not shared with every child you selected")
    data.storyId = story._id
  }
  if (type === "game") {
    const gameType = text(body.gameType, 40)
    if (!ASSIGNMENT_GAME_TYPES.includes(gameType)) throw fail(400, "Choose a valid game")
    data.gameType = gameType
    data.targetScore = clamp(body.targetScore, 1, 20, 3)
  }
  return data
}

const populateAssignment = (query) => query
  .populate("childIds", "name profileImage")
  .populate("quizBundleId", "name itemIds")
  .populate("storyId", "title coverImage")

const shapeAssignment = (doc) => {
  const raw = typeof doc.toObject === "function" ? doc.toObject() : doc
  const children = (raw.childIds || []).map((child) => ({ _id: child._id, name: child.name, profileImage: child.profileImage }))
  const childMap = Object.fromEntries(children.map((child) => [String(child._id), child]))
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
    status: raw.status,
    createdAt: raw.createdAt,
    quizBundle: raw.quizBundleId,
    story: raw.storyId,
    children,
    completions: (raw.completions || []).map((completion) => ({
      ...completion,
      child: childMap[String(completion.childId)] || null
    }))
  }
}

export const getParentAssignments = async (req, res) => {
  try {
    const assignments = await populateAssignment(Assignment.find({ parentId: req.parentId }).sort({ createdAt: -1 })).lean()
    return res.status(200).json({ assignments: assignments.map(shapeAssignment) })
  } catch (error) {
    return res.status(500).json({ message: "Could not load assignments" })
  }
}

export const createParentAssignment = async (req, res) => {
  try {
    const body = req.body || {}
    const title = text(body.title, 160)
    if (!title) return res.status(400).json({ message: "Title is required" })
    const type = ["quiz", "story", "game", "free"].includes(body.type) ? body.type : null
    if (!type) return res.status(400).json({ message: "Choose an assignment type" })
    const childIds = await parseChildIds(req, body.childIds ?? body.audienceChildIds)
    const dueDate = parseDueDate(body.dueDate)
    const starReward = clamp(body.starReward, 1, 50, 5)
    const content = await validateContent(req.parentId, type, body, childIds)
    const uploaded = await uploadedImage(req)

    const assignment = await Assignment.create({
      parentId: req.parentId,
      childIds,
      title,
      instructions: text(body.instructions, 2000),
      dueDate,
      type,
      ...content,
      starReward,
      image: uploaded || text(body.image, 500),
      status: body.isActive === false || String(body.isActive) === "false" ? "ARCHIVED" : "ACTIVE",
      completions: childIds.map((childId) => ({ childId }))
    })

    await logParentAction(req, req.parentId, "PARENT_ASSIGNMENT_CREATED", {
      targetType: "assignment",
      targetId: assignment._id,
      meta: { type, children: childIds.length }
    })

    const populated = await populateAssignment(Assignment.findById(assignment._id)).lean()
    return res.status(201).json({ assignment: shapeAssignment(populated) })
  } catch (error) {
    if (error?.code === 11000) return res.status(400).json({ message: "That assignment already exists" })
    return res.status(error.status || 500).json({ message: error.status ? error.message : "Could not create the assignment" })
  }
}

export const updateParentAssignment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(String(req.params.id || ""))) return res.status(403).json({ message: "Access denied" })
    const assignment = await Assignment.findOne({ _id: req.params.id, parentId: req.parentId })
    if (!assignment) return res.status(403).json({ message: "Access denied" })

    const body = req.body || {}
    if (body.title !== undefined) {
      const title = text(body.title, 160)
      if (!title) return res.status(400).json({ message: "Title cannot be empty" })
      assignment.title = title
    }
    if (body.instructions !== undefined) assignment.instructions = text(body.instructions, 2000)
    if (body.dueDate !== undefined) assignment.dueDate = parseDueDate(body.dueDate)
    if (body.starReward !== undefined) assignment.starReward = clamp(body.starReward, 1, 50, assignment.starReward)
    if (body.targetScore !== undefined && assignment.type === "game") assignment.targetScore = clamp(body.targetScore, 1, 20, assignment.targetScore)
    if (body.isActive !== undefined) assignment.status = body.isActive === false || String(body.isActive) === "false" ? "ARCHIVED" : "ACTIVE"
    const uploaded = await uploadedImage(req)
    if (uploaded) assignment.image = uploaded
    else if (body.image !== undefined) assignment.image = text(body.image, 500)

    await assignment.save()
    await logParentAction(req, req.parentId, "PARENT_ASSIGNMENT_UPDATED", {
      targetType: "assignment",
      targetId: assignment._id,
      meta: { status: assignment.status }
    })
    const populated = await populateAssignment(Assignment.findById(assignment._id)).lean()
    return res.status(200).json({ assignment: shapeAssignment(populated) })
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.status ? error.message : "Could not update the assignment" })
  }
}

export const deleteParentAssignment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(String(req.params.id || ""))) return res.status(403).json({ message: "Access denied" })
    const result = await Assignment.deleteOne({ _id: req.params.id, parentId: req.parentId })
    if (result.deletedCount === 0) return res.status(403).json({ message: "Access denied" })
    await logParentAction(req, req.parentId, "PARENT_ASSIGNMENT_DELETED", {
      targetType: "assignment",
      targetId: req.params.id
    })
    return res.status(200).json({ message: "deleted" })
  } catch (error) {
    return res.status(500).json({ message: "Could not delete the assignment" })
  }
}

export const confirmParentAssignment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(String(req.params.id || ""))) return res.status(403).json({ message: "Access denied" })
    const childId = String(req.body?.childId || "")
    if (!mongoose.Types.ObjectId.isValid(childId)) return res.status(400).json({ message: "Choose a child" })
    const result = await confirmFreeTask(req.params.id, req.parentId, childId)
    if (!result.found) return res.status(403).json({ message: "Access denied" })
    if (result.notAwaiting) return res.status(400).json({ message: "This task is not waiting for confirmation" })

    await logParentAction(req, req.parentId, "PARENT_ASSIGNMENT_CONFIRMED", {
      targetType: "assignment",
      targetId: req.params.id,
      meta: { childId, totalStars: result.totalStars }
    })
    const populated = await populateAssignment(Assignment.findById(req.params.id)).lean()
    return res.status(200).json({ assignment: shapeAssignment(populated), totalStars: result.totalStars })
  } catch (error) {
    return res.status(500).json({ message: "Could not confirm the task" })
  }
}
