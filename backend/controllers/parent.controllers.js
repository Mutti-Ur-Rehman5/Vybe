import mongoose from "mongoose"
import User from "../models/user.model.js"
import KidsProfile from "../models/kidsProfile.model.js"
import RewardProfile from "../models/rewardProfile.model.js"
import QuizResult from "../models/quizResult.model.js"
import KidStory from "../models/kidStory.model.js"
import OTPRecord from "../models/otpRecord.model.js"
import ChatMessage from "../models/chatMessage.model.js"
import Conversation from "../models/conversation.model.js"
import { logParentAction } from "../utils/parentAudit.js"

// Every query in this controller starts from the authenticated parent's own email.
// A childId supplied by the client is only accepted after this ownership check.
const linkedChildIds = async (parentEmail) => {
  const children = await User.find({ role: "CHILD", parentEmail }).select("_id").lean()
  return children.map((child) => child._id)
}

const isOwnedChild = async (parentEmail, childId) => {
  if (!mongoose.Types.ObjectId.isValid(String(childId || ""))) return null
  return User.findOne({ _id: childId, role: "CHILD", parentEmail }).select("name userName profileImage dateOfBirth createdAt isActive").lean()
}

const dayKey = (date) => {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

const lastSevenDays = () => {
  const days = []
  const now = new Date()
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    days.push(dayKey(d))
  }
  return days
}

const emptyWeekly = () => lastSevenDays().map((date) => ({ date, count: 0 }))

const fillWeekly = (rows) => {
  const map = new Map(rows.map((row) => [row._id, row.count]))
  return lastSevenDays().map((date) => ({ date, count: map.get(date) || 0 }))
}

const safeChild = (user) => ({
  _id: user._id,
  name: user.name,
  userName: user.userName,
  avatar: user.profileImage,
  dateOfBirth: user.dateOfBirth,
  joinedAt: user.createdAt,
  isActive: user.isActive !== false
})

// GET /api/parent/children — summary cards for every linked child.
export const getParentChildren = async (req, res) => {
  try {
    const parentEmail = req.parent.email
    const children = await User.find({ role: "CHILD", parentEmail })
      .select("name userName profileImage dateOfBirth createdAt isActive")
      .sort({ createdAt: 1 })
      .lean()

    const ids = children.map((child) => child._id)
    if (ids.length === 0) {
      return res.status(200).json({ children: [], totals: { children: 0, quizzesTaken: 0, gamesPlayed: 0, storiesRead: 0, stars: 0 }, weekly: emptyWeekly() })
    }

    const since = new Date()
    since.setDate(since.getDate() - 6)
    since.setHours(0, 0, 0, 0)

    const [profiles, quizRows, gameRows, weeklyRows, drawingRows] = await Promise.all([
      KidsProfile.find({ userId: { $in: ids } }).lean(),
      QuizResult.aggregate([
        { $match: { userId: { $in: ids }, status: { $ne: "PENDING" }, gameType: { $in: ["quiz", null] } } },
        { $group: { _id: "$userId", count: { $sum: 1 }, score: { $sum: "$score" }, total: { $sum: "$totalQuestions" } } }
      ]),
      QuizResult.aggregate([
        { $match: { userId: { $in: ids }, status: { $ne: "PENDING" }, gameType: { $nin: ["quiz", null] } } },
        { $group: { _id: "$userId", count: { $sum: 1 } } }
      ]),
      QuizResult.aggregate([
        { $match: { userId: { $in: ids }, status: { $ne: "PENDING" }, completedAt: { $gte: since } } },
        { $group: { _id: { userId: "$userId", day: { $dateToString: { format: "%Y-%m-%d", date: "$completedAt" } } }, count: { $sum: 1 } } }
      ]),
      KidsProfile.aggregate([
        { $match: { userId: { $in: ids } } },
        { $unwind: { path: "$drawings", preserveNullAndEmptyArrays: false } },
        { $match: { "drawings.createdAt": { $gte: since } } },
        { $group: { _id: { userId: "$userId", day: { $dateToString: { format: "%Y-%m-%d", date: "$drawings.createdAt" } } }, count: { $sum: 1 } } }
      ])
    ])

    const profileMap = new Map(profiles.map((profile) => [String(profile.userId), profile]))
    const quizMap = new Map(quizRows.map((row) => [String(row._id), row]))
    const gameMap = new Map(gameRows.map((row) => [String(row._id), row]))
    const weeklyMap = new Map()
    for (const row of [...weeklyRows, ...drawingRows]) {
      const key = String(row._id.userId)
      if (!weeklyMap.has(key)) weeklyMap.set(key, [])
      weeklyMap.get(key).push({ _id: row._id.day, count: row.count })
    }

    const totals = { children: children.length, quizzesTaken: 0, gamesPlayed: 0, storiesRead: 0, stars: 0 }
    const weeklyTotals = new Map()

    const result = children.map((child) => {
      const profile = profileMap.get(String(child._id)) || {}
      const quiz = quizMap.get(String(child._id)) || { count: 0, score: 0, total: 0 }
      const games = gameMap.get(String(child._id)) || { count: 0 }
      const weekly = fillWeekly(weeklyMap.get(String(child._id)) || [])
      const avgScore = quiz.total > 0 ? Math.round((quiz.score / quiz.total) * 100) : 0
      const storiesRead = (profile.completedStories || []).length

      totals.quizzesTaken += quiz.count
      totals.gamesPlayed += games.count
      totals.storiesRead += storiesRead
      totals.stars += profile.stars || 0
      for (const day of weekly) weeklyTotals.set(day.date, (weeklyTotals.get(day.date) || 0) + day.count)

      return {
        ...safeChild(child),
        stars: profile.stars || 0,
        badges: profile.badges || [],
        badgeCount: (profile.badges || []).length,
        quizzesTaken: quiz.count,
        averageScore: avgScore,
        gamesPlayed: games.count,
        storiesRead,
        weeklyActivity: weekly,
        weeklyTotal: weekly.reduce((sum, day) => sum + day.count, 0)
      }
    })

    return res.status(200).json({
      children: result,
      totals,
      weekly: lastSevenDays().map((date) => ({ date, count: weeklyTotals.get(date) || 0 }))
    })
  } catch (error) {
    console.error("[parent] get children error:", error && error.message)
    return res.status(500).json({ message: "Could not load your children" })
  }
}

// GET /api/parent/children/:childId — owned child progress detail.
export const getChildProgress = async (req, res) => {
  try {
    const child = await isOwnedChild(req.parent.email, req.params.childId)
    if (!child) return res.status(403).json({ message: "Access denied" })

    const since = new Date()
    since.setDate(since.getDate() - 6)
    since.setHours(0, 0, 0, 0)

    const [profile, reward, quizStats, recentQuizzes, categories, games, weeklyRows, drawings] = await Promise.all([
      KidsProfile.findOne({ userId: child._id }).lean(),
      RewardProfile.findOne({ userId: child._id }).lean(),
      QuizResult.aggregate([
        { $match: { userId: child._id, status: { $ne: "PENDING" }, gameType: { $in: ["quiz", null] } } },
        { $group: { _id: null, count: { $sum: 1 }, score: { $sum: "$score" }, total: { $sum: "$totalQuestions" }, stars: { $sum: "$starsEarned" } } }
      ]),
      QuizResult.find({ userId: child._id, status: { $ne: "PENDING" }, gameType: { $in: ["quiz", null] } })
        .sort({ completedAt: -1 })
        .limit(10)
        .select("category score totalQuestions starsEarned completedAt")
        .lean(),
      QuizResult.aggregate([
        { $match: { userId: child._id, status: { $ne: "PENDING" }, gameType: { $in: ["quiz", null] } } },
        { $group: { _id: "$category", count: { $sum: 1 }, score: { $sum: "$score" }, total: { $sum: "$totalQuestions" } } },
        { $sort: { count: -1 } }
      ]),
      QuizResult.aggregate([
        { $match: { userId: child._id, status: { $ne: "PENDING" }, gameType: { $nin: ["quiz", null] } } },
        { $group: { _id: "$gameType", count: { $sum: 1 }, score: { $sum: "$score" }, total: { $sum: "$totalQuestions" } } },
        { $sort: { count: -1 } }
      ]),
      QuizResult.aggregate([
        { $match: { userId: child._id, status: { $ne: "PENDING" }, completedAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$completedAt" } }, count: { $sum: 1 } } }
      ]),
      KidsProfile.aggregate([
        { $match: { userId: child._id } },
        { $unwind: "$drawings" },
        { $match: { "drawings.createdAt": { $gte: since } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$drawings.createdAt" } }, count: { $sum: 1 } } }
      ])
    ])

    // Story lookup depends on the profile fetched above, so it runs after the batch.
    const storyRows = await KidStory.find({ _id: { $in: (profile?.completedStories || []) } })
      .select("title category coverImage")
      .lean()

    const stats = quizStats[0] || { count: 0, score: 0, total: 0, stars: 0 }
    const weeklyMap = new Map()
    for (const row of [...weeklyRows, ...drawings]) weeklyMap.set(row._id, (weeklyMap.get(row._id) || 0) + row.count)
    const weekly = lastSevenDays().map((date) => ({ date, count: weeklyMap.get(date) || 0 }))

    return res.status(200).json({
      child: safeChild(child),
      summary: {
        stars: profile?.stars || 0,
        currentBadge: reward?.currentBadge,
        badges: profile?.badges || [],
        badgeCount: (profile?.badges || []).length,
        quizzesTaken: stats.count,
        averageScore: stats.total > 0 ? Math.round((stats.score / stats.total) * 100) : 0,
        quizStars: stats.stars,
        gamesPlayed: games.reduce((sum, game) => sum + game.count, 0),
        storiesRead: (profile?.completedStories || []).length,
        drawings: (profile?.drawings || []).length,
        weeklyActivity: weekly,
        weeklyTotal: weekly.reduce((sum, day) => sum + day.count, 0)
      },
      recentQuizzes: recentQuizzes.map((quiz) => ({
        category: quiz.category,
        score: quiz.score,
        totalQuestions: quiz.totalQuestions,
        percent: quiz.totalQuestions > 0 ? Math.round((quiz.score / quiz.totalQuestions) * 100) : 0,
        starsEarned: quiz.starsEarned,
        completedAt: quiz.completedAt
      })),
      categories: categories.map((row) => ({
        category: row._id,
        attempts: row.count,
        averageScore: row.total > 0 ? Math.round((row.score / row.total) * 100) : 0
      })),
      games: games.map((row) => ({
        gameType: row._id,
        plays: row.count,
        averageScore: row.total > 0 ? Math.round((row.score / row.total) * 100) : 0
      })),
      stories: storyRows
    })
  } catch (error) {
    console.error("[parent] child progress error:", error && error.message)
    return res.status(500).json({ message: "Could not load this child's progress" })
  }
}

// GET /api/parent/otp/pending — approval requests for this parent's children only.
export const getParentPendingOtp = async (req, res) => {
  try {
    const ids = await linkedChildIds(req.parent.email)
    if (ids.length === 0) return res.status(200).json({ requests: [] })

    await OTPRecord.updateMany(
      { userId: { $in: ids }, approvalStatus: "PENDING", expiresAt: { $lte: new Date() } },
      { $set: { approvalStatus: "EXPIRED" } }
    )

    const records = await OTPRecord.find({ userId: { $in: ids }, approvalStatus: "PENDING" })
      .sort({ createdAt: -1 })
      .populate("userId", "name profileImage userName")
      .lean()

    return res.status(200).json({
      requests: records.map((record) => ({
        _id: record._id,
        child: record.userId ? { _id: record.userId._id, name: record.userId.name, avatar: record.userId.profileImage, userName: record.userId.userName } : null,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt
      }))
    })
  } catch (error) {
    console.error("[parent] pending otp error:", error && error.message)
    return res.status(500).json({ message: "Could not load approval requests" })
  }
}

const resolveParentOtp = async (req, res, nextStatus, action) => {
  try {
    const record = await OTPRecord.findById(req.params.id)
    if (!record) return res.status(404).json({ message: "Request not found" })

    const child = await isOwnedChild(req.parent.email, record.userId)
    if (!child) return res.status(403).json({ message: "Access denied" })

    if (record.approvalStatus !== "PENDING") {
      return res.status(409).json({ message: `This request has already been ${String(record.approvalStatus).toLowerCase()}`, status: record.approvalStatus })
    }
    if (record.expiresAt <= new Date()) {
      record.approvalStatus = "EXPIRED"
      await record.save()
      return res.status(400).json({ message: "This request has expired", status: "EXPIRED" })
    }

    record.approvalStatus = nextStatus
    await record.save()
    await logParentAction(req, req.parentId, action, {
      targetType: "OTPRecord",
      targetId: record._id,
      meta: { childId: String(record.userId), childName: child.name }
    })

    return res.status(200).json({ status: nextStatus })
  } catch (error) {
    console.error("[parent] resolve otp error:", error && error.message)
    return res.status(500).json({ message: "Could not update the request" })
  }
}

export const approveParentOtp = (req, res) => resolveParentOtp(req, res, "APPROVED", "PARENT_OTP_APPROVED")
export const denyParentOtp = (req, res) => resolveParentOtp(req, res, "DENIED", "PARENT_OTP_DENIED")

// GET /api/parent/children/:childId/chat — read-only FlockChat history.
export const getChildChatHistory = async (req, res) => {
  try {
    const child = await isOwnedChild(req.parent.email, req.params.childId)
    if (!child) return res.status(403).json({ message: "Access denied" })

    const page = Math.max(parseInt(req.query.page) || 1, 1)
    const limit = 20
    const skip = (page - 1) * limit
    const [messages, total] = await Promise.all([
      ChatMessage.find({ childId: child._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("role text flagged createdAt")
        .lean(),
      ChatMessage.countDocuments({ childId: child._id })
    ])

    return res.status(200).json({
      child: safeChild(child),
      messages: messages.reverse(),
      page,
      totalPages: Math.ceil(total / limit),
      total
    })
  } catch (error) {
    console.error("[parent] child chat error:", error && error.message)
    return res.status(500).json({ message: "Could not load chat history" })
  }
}

// GET /api/parent/children/:childId/connections — read-only connections/friends.
export const getChildConnections = async (req, res) => {
  try {
    const child = await isOwnedChild(req.parent.email, req.params.childId)
    if (!child) return res.status(403).json({ message: "Access denied" })

    const conversations = await Conversation.find({ participants: child._id })
      .populate("participants", "name userName profileImage role")
      .select("participants updatedAt")
      .lean()

    const seen = new Set()
    const connections = []
    for (const conversation of conversations) {
      for (const participant of conversation.participants || []) {
        const id = String(participant._id)
        if (id === String(child._id) || seen.has(id)) continue
        seen.add(id)
        connections.push({
          _id: participant._id,
          name: participant.name,
          userName: participant.userName,
          avatar: participant.profileImage,
          role: participant.role,
          lastInteraction: conversation.updatedAt
        })
      }
    }

    return res.status(200).json({ child: safeChild(child), connections })
  } catch (error) {
    console.error("[parent] child connections error:", error && error.message)
    return res.status(500).json({ message: "Could not load connections" })
  }
}

// POST /api/parent/children/:childId/report — flag a chat message or connection for admin.
export const reportChildSafety = async (req, res) => {
  try {
    const child = await isOwnedChild(req.parent.email, req.params.childId)
    if (!child) return res.status(403).json({ message: "Access denied" })

    const type = String(req.body?.type || "concern")
    const reason = String(req.body?.reason || "").trim().slice(0, 500)
    const targetId = req.body?.targetId ? String(req.body.targetId) : null
    if (!reason) return res.status(400).json({ message: "Please describe the concern" })
    if (type === "chat") {
      if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
        return res.status(400).json({ message: "A chat message is required" })
      }
      const updated = await ChatMessage.updateOne(
        { _id: targetId, childId: child._id },
        { $set: { flagged: true, flagReason: `Reported by parent: ${reason}` } }
      )
      if (updated.matchedCount === 0) return res.status(404).json({ message: "Chat message not found" })
    }

    await logParentAction(req, req.parentId, "PARENT_SAFETY_REPORT", {
      targetType: type,
      targetId,
      meta: { childId: String(child._id), childName: child.name, reason }
    })

    return res.status(200).json({ message: "Report sent to the admin team" })
  } catch (error) {
    console.error("[parent] report error:", error && error.message)
    return res.status(500).json({ message: "Could not send the report" })
  }
}
