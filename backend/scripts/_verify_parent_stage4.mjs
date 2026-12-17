import dotenv from "dotenv"
dotenv.config()

import bcrypt from "bcryptjs"
import mongoose from "mongoose"
import connectDb from "../config/db.js"
import User from "../models/user.model.js"
import KidsProfile from "../models/kidsProfile.model.js"
import RewardProfile from "../models/rewardProfile.model.js"
import QuizResult from "../models/quizResult.model.js"
import QuizQuestion from "../models/quizQuestion.model.js"
import KidStory from "../models/kidStory.model.js"
import StoryReadSession from "../models/storyReadSession.model.js"
import ContentBundle from "../models/contentBundle.model.js"
import Assignment from "../models/assignment.model.js"
import ParentAccount from "../models/parentAccount.model.js"
import ParentAuditLog from "../models/parentAuditLog.model.js"
import { genParentAccessToken } from "../config/parentToken.js"
import genToken from "../config/token.js"

const base = `http://127.0.0.1:${process.env.PORT || 8000}`
const ts = Date.now()
const created = { parents: [], users: [], profiles: [], rewards: [], quizzes: [], stories: [], bundles: [], assignments: [], results: [] }
const out = {}

const call = async (path, { method = "GET", body, token } = {}) => {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  let payload
  if (body) {
    headers["Content-Type"] = "application/json"
    payload = JSON.stringify(body)
  }
  const res = await fetch(`${base}${path}`, { method, headers, body: payload })
  const json = await res.json().catch(() => ({}))
  return { status: res.status, json }
}

const main = async () => {
  await connectDb()
  const hash = await bcrypt.hash("Test12345", 10)
  const tag = String(ts).slice(-6)

  const parentA = await ParentAccount.create({ name: "Assign Parent A", email: `qa.aa.${tag}@example.org`, passwordHash: hash, isVerified: true, status: "active" })
  const parentB = await ParentAccount.create({ name: "Assign Parent B", email: `qa.ab.${tag}@example.org`, passwordHash: hash, isVerified: true, status: "active" })
  created.parents.push(parentA._id, parentB._id)

  const childA = await User.create({ name: "Assign Child A", userName: `qaasa${tag}`, email: `qa.asa.${tag}@example.org`, password: hash, role: "CHILD", parentEmail: parentA.email, isActive: true })
  const childB = await User.create({ name: "Assign Child B", userName: `qaasb${tag}`, email: `qa.asb.${tag}@example.org`, password: hash, role: "CHILD", parentEmail: parentB.email, isActive: true })
  created.users.push(childA._id, childB._id)

  const profileA = await KidsProfile.create({ userId: childA._id, stars: 0, badges: [] })
  const profileB = await KidsProfile.create({ userId: childB._id, stars: 0, badges: [] })
  const rewardA = await RewardProfile.create({ userId: childA._id, totalStars: 0, currentBadge: "newcomer", badgeHistory: [] })
  const rewardB = await RewardProfile.create({ userId: childB._id, totalStars: 0, currentBadge: "newcomer", badgeHistory: [] })
  created.profiles.push(profileA._id, profileB._id)
  created.rewards.push(rewardA._id, rewardB._id)

  const parentTokenA = genParentAccessToken(parentA)
  const parentTokenB = genParentAccessToken(parentB)
  const childTokenA = await genToken(childA)
  const childTokenB = await genToken(childB)

  // ----- Parent creates two quiz questions and a bundle for child A only -----
  const quizIds = []
  for (let i = 0; i < 2; i++) {
    const res = await call("/api/parent/content/quiz", {
      method: "POST",
      token: parentTokenA,
      body: {
        question: `Assignment QA question ${i} ${tag}?`,
        options: ["Alpha", "Bravo", "Charlie", "Delta"],
        correctAnswer: 1,
        category: "math",
        difficulty: "easy",
        audienceChildIds: [String(childA._id)],
        curriculum: { subject: "Math", class: "2", chapter: "Numbers" }
      }
    })
    if (res.json.item?._id) { quizIds.push(res.json.item._id); created.quizzes.push(res.json.item._id) }
  }
  const bundleRes = await call("/api/parent/content/bundles", {
    method: "POST",
    token: parentTokenA,
    body: { name: `Assignment Bundle ${tag}`, contentType: "quiz", itemIds: quizIds, audienceChildIds: [String(childA._id)] }
  })
  const bundleId = bundleRes.json.bundle?._id
  if (bundleId) created.bundles.push(bundleId)

  const storyRes = await call("/api/parent/content/story", {
    method: "POST",
    token: parentTokenA,
    body: {
      title: `Assignment Story ${tag}`,
      content: "A friendly fox learns to share berries with a rabbit on a bright morning.",
      category: "moral",
      readingLevel: "easy",
      starsAwarded: 4,
      audienceChildIds: [String(childA._id)]
    }
  })
  const storyId = storyRes.json.item?._id
  if (storyId) created.stories.push(storyId)

  out.setup = {
    quizCount: quizIds.length,
    bundleStatus: bundleRes.json.bundle?.status,
    storyStatus: storyRes.json.item?.status
  }

  // ----- Create assignments -----
  const createAssignment = async (body) => {
    const res = await call("/api/parent/assignments", { method: "POST", token: parentTokenA, body })
    if (res.json.assignment?._id) created.assignments.push(res.json.assignment._id)
    return res
  }

  const quizAssignment = await createAssignment({
    title: `Quiz assignment ${tag}`,
    instructions: "Do your best",
    type: "quiz",
    childIds: [String(childA._id)],
    quizBundleId: String(bundleId),
    dueDate: new Date(Date.now() + 86400000).toISOString(),
    starReward: 7
  })
  const quizAssignmentId = quizAssignment.json.assignment?._id

  const gameAssignment = await createAssignment({
    title: `Game assignment ${tag}`,
    type: "game",
    childIds: [String(childA._id)],
    gameType: "word-scramble",
    targetScore: 1,
    starReward: 5
  })
  const gameAssignmentId = gameAssignment.json.assignment?._id

  const storyAssignment = await createAssignment({
    title: `Story assignment ${tag}`,
    type: "story",
    childIds: [String(childA._id)],
    storyId: String(storyId),
    starReward: 6
  })
  const storyAssignmentId = storyAssignment.json.assignment?._id

  const freeAssignment = await createAssignment({
    title: `Free assignment ${tag}`,
    type: "free",
    childIds: [String(childA._id)],
    starReward: 3
  })
  const freeAssignmentId = freeAssignment.json.assignment?._id

  out.assignmentsCreated = {
    quiz: quizAssignment.status,
    game: gameAssignment.status,
    story: storyAssignment.status,
    free: freeAssignment.status,
    idsPresent: Boolean(quizAssignmentId && gameAssignmentId && storyAssignmentId && freeAssignmentId)
  }

  // ----- Isolation -----
  const listA = await call("/api/kids/assignments", { token: childTokenA })
  const listB = await call("/api/kids/assignments", { token: childTokenB })
  const bDirect = await call(`/api/kids/assignments/${quizAssignmentId}`, { token: childTokenB })
  const bStart = await call(`/api/kids/assignments/${quizAssignmentId}/start`, { method: "POST", token: childTokenB })
  const parentBList = await call("/api/parent/assignments", { token: parentTokenB })
  const parentBDelete = await call(`/api/parent/assignments/${quizAssignmentId}`, { method: "DELETE", token: parentTokenB })
  out.isolation = {
    childACount: listA.json.assignments?.length,
    childBCount: listB.json.assignments?.length,
    childBDirectStatus: bDirect.status,
    childBStartStatus: bStart.status,
    parentBListCount: parentBList.json.assignments?.length,
    parentBDeleteStatus: parentBDelete.status
  }

  // ----- Quiz assignment: complete once, replay does not double reward -----
  const startQuiz = await call(`/api/kids/assignments/${quizAssignmentId}/start`, { method: "POST", token: childTokenA })
  const quizSession = startQuiz.json.sessionId
  if (quizSession) created.results.push(quizSession)
  const storedQuiz = quizSession ? await QuizResult.findOne({ sessionId: quizSession }).lean() : null
  const quizAnswers = storedQuiz?.serverPayload?.answers || []
  const starsBeforeQuiz = (await KidsProfile.findById(profileA._id).lean())?.stars || 0
  const submitQuiz = await call("/api/kids/quiz/result", {
    method: "POST",
    token: childTokenA,
    body: { sessionId: quizSession, answers: quizAnswers }
  })
  const starsAfterQuiz = (await KidsProfile.findById(profileA._id).lean())?.stars || 0
  const quizDetail = await call(`/api/kids/assignments/${quizAssignmentId}`, { token: childTokenA })

  const startQuizReplay = await call(`/api/kids/assignments/${quizAssignmentId}/start`, { method: "POST", token: childTokenA })
  if (startQuizReplay.json.sessionId) created.results.push(startQuizReplay.json.sessionId)
  const replayStored = startQuizReplay.json.sessionId ? await QuizResult.findOne({ sessionId: startQuizReplay.json.sessionId }).lean() : null
  const starsBeforeReplay = (await KidsProfile.findById(profileA._id).lean())?.stars || 0
  const submitReplay = await call("/api/kids/quiz/result", {
    method: "POST",
    token: childTokenA,
    body: { sessionId: startQuizReplay.json.sessionId, answers: replayStored?.serverPayload?.answers || [] }
  })
  const starsAfterReplay = (await KidsProfile.findById(profileA._id).lean())?.stars || 0

  out.quizAssignment = {
    startStatus: startQuiz.status,
    mode: startQuiz.json.mode,
    questionCount: startQuiz.json.questions?.length,
    storedAssignmentId: storedQuiz?.assignmentId ? String(storedQuiz.assignmentId) : null,
    submitStatus: submitQuiz.status,
    completed: submitQuiz.json.assignment?.completed,
    starsAwarded: submitQuiz.json.assignment?.starsAwarded,
    detailStatus: quizDetail.json.assignment?.status,
    starsDelta: starsAfterQuiz - starsBeforeQuiz,
    replayCompleted: submitReplay.json.assignment?.completed,
    replayAlreadyDone: submitReplay.json.assignment?.alreadyDone,
    replayStarsAwarded: submitReplay.json.assignment?.starsAwarded,
    replayStarsDelta: starsAfterReplay - starsBeforeReplay
  }

  // ----- Game assignment: below target stays pending, target met completes -----
  const startGameBelow = await call(`/api/kids/assignments/${gameAssignmentId}/start`, { method: "POST", token: childTokenA })
  const gameSessionBelow = startGameBelow.json.sessionId
  if (gameSessionBelow) created.results.push(gameSessionBelow)
  const submitGameBelow = await call(`/api/kids/games/word-scramble/submit`, {
    method: "POST",
    token: childTokenA,
    body: { sessionId: gameSessionBelow, answers: [] }
  })

  const startGame = await call(`/api/kids/assignments/${gameAssignmentId}/start`, { method: "POST", token: childTokenA })
  const gameSession = startGame.json.sessionId
  if (gameSession) created.results.push(gameSession)
  const storedGame = gameSession ? await QuizResult.findOne({ sessionId: gameSession }).lean() : null
  const gameAnswers = storedGame?.serverPayload?.answers || []
  const starsBeforeGame = (await KidsProfile.findById(profileA._id).lean())?.stars || 0
  const submitGame = await call(`/api/kids/games/word-scramble/submit`, {
    method: "POST",
    token: childTokenA,
    body: { sessionId: gameSession, answers: gameAnswers }
  })
  const starsAfterGame = (await KidsProfile.findById(profileA._id).lean())?.stars || 0
  const gameDetail = await call(`/api/kids/assignments/${gameAssignmentId}`, { token: childTokenA })

  out.gameAssignment = {
    startStatus: startGame.status,
    mode: startGame.json.mode,
    storedAssignmentId: storedGame?.assignmentId ? String(storedGame.assignmentId) : null,
    belowTargetCompleted: submitGameBelow.json.assignment?.completed,
    belowTargetEligible: submitGameBelow.json.assignment?.eligible,
    metTargetCompleted: submitGame.json.assignment?.completed,
    metTargetStarsAwarded: submitGame.json.assignment?.starsAwarded,
    detailStatus: gameDetail.json.assignment?.status,
    starsDelta: starsAfterGame - starsBeforeGame
  }

  // ----- Story assignment: backdate the read session, then mark read -----
  const startStory = await call(`/api/kids/assignments/${storyAssignmentId}/start`, { method: "POST", token: childTokenA })
  await StoryReadSession.deleteMany({ childId: childA._id, storyId })
  const readSession = await StoryReadSession.create({ childId: childA._id, storyId, startedAt: new Date(Date.now() - 5 * 60 * 1000) })
  const readStory = await call(`/api/kids/stories/${storyId}/read`, { method: "POST", token: childTokenA })
  const storyDetail = await call(`/api/kids/assignments/${storyAssignmentId}`, { token: childTokenA })
  const reread = await call(`/api/kids/stories/${storyId}/read`, { method: "POST", token: childTokenA })
  const storyDetailAfter = await call(`/api/kids/assignments/${storyAssignmentId}`, { token: childTokenA })
  await StoryReadSession.deleteOne({ _id: readSession._id })

  out.storyAssignment = {
    startStatus: startStory.status,
    mode: startStory.json.mode,
    storyIdMatches: String(startStory.json.storyId) === String(storyId),
    readStatus: readStory.status,
    detailStatus: storyDetail.json.assignment?.status,
    detailPercent: storyDetail.json.assignment?.completion?.percent,
    alreadyRead: reread.json.alreadyRead,
    statusAfterReread: storyDetailAfter.json.assignment?.status
  }

  // ----- Free task: child done -> parent confirms -> stars once -----
  const freeDone = await call(`/api/kids/assignments/${freeAssignmentId}/free-complete`, { method: "POST", token: childTokenA })
  const freeDetailBefore = await call(`/api/kids/assignments/${freeAssignmentId}`, { token: childTokenA })
  const starsBeforeFree = (await KidsProfile.findById(profileA._id).lean())?.stars || 0
  const freeConfirm = await call(`/api/parent/assignments/${freeAssignmentId}/confirm`, {
    method: "POST",
    token: parentTokenA,
    body: { childId: String(childA._id) }
  })
  const starsAfterFree = (await KidsProfile.findById(profileA._id).lean())?.stars || 0
  const freeConfirmAgain = await call(`/api/parent/assignments/${freeAssignmentId}/confirm`, {
    method: "POST",
    token: parentTokenA,
    body: { childId: String(childA._id) }
  })
  const freeDetailAfter = await call(`/api/kids/assignments/${freeAssignmentId}`, { token: childTokenA })

  out.freeAssignment = {
    doneStatus: freeDone.json.status,
    awaitingStatus: freeDetailBefore.json.assignment?.status,
    confirmStatus: freeConfirm.status,
    confirmedCompletion: freeConfirm.json.assignment?.completions?.[0]?.status,
    starsDelta: starsAfterFree - starsBeforeFree,
    secondConfirmStatus: freeConfirmAgain.status,
    finalStatus: freeDetailAfter.json.assignment?.status
  }

  // ----- Parent extend + delete -----
  const extend = await call(`/api/parent/assignments/${freeAssignmentId}`, {
    method: "PUT",
    token: parentTokenA,
    body: { dueDate: new Date(Date.now() + 172800000).toISOString(), starReward: 4 }
  })
  const parentList = await call("/api/parent/assignments", { token: parentTokenA })
  const deleteQuizAssignment = await call(`/api/parent/assignments/${quizAssignmentId}`, { method: "DELETE", token: parentTokenA })
  const listAfterDelete = await call("/api/kids/assignments", { token: childTokenA })

  out.parentManage = {
    extendStatus: extend.status,
    extendedReward: extend.json.assignment?.starReward,
    parentCount: parentList.json.assignments?.length,
    deleteStatus: deleteQuizAssignment.status,
    childStillSeesDeleted: (listAfterDelete.json.assignments || []).some((a) => String(a._id) === String(quizAssignmentId))
  }

  // ----- Role matrix -----
  const parentOnKids = await call("/api/kids/profile", { token: parentTokenA })
  const childOnParent = await call("/api/parent/assignments", { token: childTokenA })
  out.roles = { parentOnKids: parentOnKids.status, childOnParent: childOnParent.status }

  // ----- Audit -----
  out.audit = await ParentAuditLog.find({ parentId: parentA._id }).distinct("action")

  // ----- Cleanup -----
  await ParentAuditLog.deleteMany({ parentId: { $in: [parentA._id, parentB._id] } })
  await Assignment.deleteMany({ _id: { $in: created.assignments } })
  await ContentBundle.deleteMany({ _id: { $in: created.bundles } })
  await StoryReadSession.deleteMany({ childId: { $in: created.users } })
  await QuizResult.deleteMany({ userId: { $in: created.users } })
  await QuizQuestion.deleteMany({ _id: { $in: created.quizzes } })
  await KidStory.deleteMany({ _id: { $in: created.stories } })
  await RewardProfile.deleteMany({ _id: { $in: created.rewards } })
  await KidsProfile.deleteMany({ _id: { $in: created.profiles } })
  await User.deleteMany({ _id: { $in: created.users } })
  await ParentAccount.deleteMany({ _id: { $in: created.parents } })

  console.log(JSON.stringify(out, null, 2))
  await mongoose.disconnect()
}

main().catch(async (error) => {
  console.error("VERIFY FAILED:", error && error.stack)
  try { await mongoose.disconnect() } catch {}
  process.exit(1)
})
