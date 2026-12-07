import mongoose from "mongoose"
import User from "../models/user.model.js"
import QuizQuestion from "../models/quizQuestion.model.js"
import KidStory from "../models/kidStory.model.js"
import WordScramble from "../models/wordScramble.model.js"
import OddOneOut from "../models/oddOneOut.model.js"
import PatternFinder from "../models/patternFinder.model.js"
import MemoryMatch from "../models/memoryMatch.model.js"
import AnimalGame from "../models/animalGame.model.js"
import TrueFalseQuestion from "../models/trueFalseQuestion.model.js"
import ContentBundle from "../models/contentBundle.model.js"
import uploadOnCloudinary from "../config/cloudinary.js"
import { logParentAction } from "../utils/parentAudit.js"
import { moderateContent, normalizeCurriculum } from "../models/contentOwnership.js"

const QUIZ_CATEGORIES = ["generalKnowledge", "science", "math", "moral", "nature", "history"]
const STORY_CATEGORIES = ["moral", "adventure", "friendship", "family", "nature", "science"]
const DIFFICULTIES = ["easy", "medium", "hard"]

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
const clamp = (value, min, max, fallback) => {
  const n = int(value, fallback)
  return Math.min(max, Math.max(min, n))
}
const uniqueStrings = (value) => (Array.isArray(value) ? value.map((v) => text(v, 80)).filter(Boolean) : [])

const parseAudience = async (req, raw) => {
  let list = raw
  if (typeof list === "string") {
    try { list = JSON.parse(list) } catch { list = list.split(",") }
  }
  if (!Array.isArray(list)) list = []
  const ids = [...new Set(list.map(String).filter((id) => mongoose.Types.ObjectId.isValid(id)))]
  if (ids.length === 0) throw fail(400, "Choose at least one of your children for this content")

  const owned = await User.find({ role: "CHILD", parentEmail: req.parent.email }).distinct("_id")
  const ownedSet = new Set(owned.map(String))
  if (ids.some((id) => !ownedSet.has(id))) throw fail(403, "Access denied")
  return ids.map((id) => new mongoose.Types.ObjectId(id))
}

const parseIllustrations = (raw) => {
  if (!raw) return []
  let parsed = raw
  if (typeof raw === "string") {
    try { parsed = JSON.parse(raw) } catch { parsed = [] }
  }
  if (!Array.isArray(parsed)) return []
  return parsed.slice(0, 4).map((item) => ({
    url: text(item?.url, 500),
    alt: text(item?.alt, 160),
    afterParagraph: Math.max(0, int(item?.afterParagraph, 0))
  })).filter((item) => item.url)
}

const parseTranslations = (raw) => {
  if (!raw) return undefined
  let parsed = raw
  if (typeof raw === "string") {
    try { parsed = JSON.parse(raw) } catch { throw fail(400, "translations must be valid JSON") }
  }
  if (!parsed || typeof parsed !== "object") throw fail(400, "translations must be an object")
  const pick = (value) => ({
    title: text(value?.title, 160),
    content: text(value?.content, 8000),
    moralSummary: text(value?.moralSummary, 400)
  })
  return { en: pick(parsed.en), ur: pick(parsed.ur) }
}

const uploadedUrl = async (req, field) => {
  const file = req.files?.[field]?.[0]
  if (!file) return undefined
  return uploadOnCloudinary(file.path)
}

const audienceTexts = () => []

const ENTITY = {
  quiz: {
    model: QuizQuestion,
    label: "quiz question",
    parse: async (req) => {
      const body = req.body || {}
      const options = uniqueStrings(body.options)
      if (!text(body.question)) throw fail(400, "question is required")
      if (options.length < 2) throw fail(400, "options must contain at least 2 choices")
      const correctAnswer = int(body.correctAnswer, -1)
      if (correctAnswer < 0 || correctAnswer >= options.length) throw fail(400, "correctAnswer must point to an option")
      const category = QUIZ_CATEGORIES.includes(body.category) ? body.category : "generalKnowledge"
      return {
        question: text(body.question, 500),
        options,
        correctAnswer,
        category,
        difficulty: DIFFICULTIES.includes(body.difficulty) ? body.difficulty : "easy",
        starsAwarded: clamp(body.starsAwarded, 1, 10, 1),
        image: text(body.image, 500)
      }
    },
    texts: (doc) => [doc.question, ...(doc.options || [])],
    image: async (req) => uploadedUrl(req, "image")
  },
  story: {
    model: KidStory,
    label: "story",
    parse: async (req) => {
      const body = req.body || {}
      const translations = parseTranslations(body.translations)
      const title = text(body.title, 160)
      const content = text(body.content, 12000)
      const hasTranslation = translations && (translations.en?.content || translations.ur?.content)
      if (!title || (!content && !hasTranslation)) throw fail(400, "title and content are required")
      const illustrations = parseIllustrations(body.illustrations)
      for (let i = 0; i < Math.min(4, req.files?.illustrations?.length || 0); i += 1) {
        const url = await uploadOnCloudinary(req.files.illustrations[i].path)
        if (url) illustrations.push({ url, alt: "", afterParagraph: 0 })
      }
      const cover = await uploadedUrl(req, "coverImage")
      return {
        title,
        content,
        category: STORY_CATEGORIES.includes(body.category) ? body.category : "moral",
        readingLevel: DIFFICULTIES.includes(body.readingLevel) ? body.readingLevel : "easy",
        starsAwarded: clamp(body.starsAwarded, 1, 20, 5),
        coverImage: cover || text(body.coverImage, 500),
        illustrations,
        translations
      }
    },
    texts: (doc) => [
      doc.title, doc.content,
      doc.translations?.en?.title, doc.translations?.en?.content, doc.translations?.en?.moralSummary,
      doc.translations?.ur?.title, doc.translations?.ur?.content, doc.translations?.ur?.moralSummary
    ]
  },
  "word-scramble": {
    model: WordScramble,
    label: "word",
    parse: async (req) => {
      const body = req.body || {}
      const word = text(body.word, 40).toUpperCase()
      if (!word) throw fail(400, "word is required")
      return {
        word,
        hint: text(body.hint, 160),
        category: text(body.category, 40) || "general",
        difficulty: DIFFICULTIES.includes(body.difficulty) ? body.difficulty : "easy"
      }
    },
    texts: (doc) => [doc.word, doc.hint]
  },
  "odd-one-out": {
    model: OddOneOut,
    label: "set",
    parse: async (req) => {
      const body = req.body || {}
      const items = uniqueStrings(body.items)
      if (items.length < 3) throw fail(400, "items must contain at least 3 entries")
      const oddIndex = int(body.oddIndex, -1)
      if (oddIndex < 0 || oddIndex >= items.length) throw fail(400, "oddIndex must point to an existing item")
      return {
        items,
        oddIndex,
        explanation: text(body.explanation, 300),
        category: text(body.category, 40) || "general",
        difficulty: DIFFICULTIES.includes(body.difficulty) ? body.difficulty : "easy"
      }
    },
    texts: (doc) => [...(doc.items || []), doc.explanation]
  },
  "pattern-finder": {
    model: PatternFinder,
    label: "pattern",
    parse: async (req) => {
      const body = req.body || {}
      const sequence = uniqueStrings(body.sequence)
      const options = uniqueStrings(body.options)
      const answer = text(body.answer, 60)
      if (sequence.length < 3) throw fail(400, "sequence must contain at least 3 entries")
      if (options.length < 2) throw fail(400, "options must contain at least 2 choices")
      if (!answer || !options.includes(answer)) throw fail(400, "answer must be one of the options")
      return {
        sequence,
        answer,
        options,
        category: text(body.category, 40) || "general",
        difficulty: DIFFICULTIES.includes(body.difficulty) ? body.difficulty : "easy"
      }
    },
    texts: (doc) => [...(doc.sequence || []), ...(doc.options || []), doc.answer]
  },
  "memory-match": {
    model: MemoryMatch,
    label: "card set",
    parse: async (req) => {
      const body = req.body || {}
      const name = text(body.name, 60)
      const cards = uniqueStrings(body.cards)
      if (!name) throw fail(400, "name is required")
      if (cards.length < 3 || cards.length > 8) throw fail(400, "cards must contain 3 to 8 emoji")
      return {
        name,
        cards,
        category: text(body.category, 40) || "general",
        difficulty: DIFFICULTIES.includes(body.difficulty) ? body.difficulty : "easy"
      }
    },
    texts: (doc) => [doc.name, ...(doc.cards || [])]
  },
  animal: {
    model: AnimalGame,
    label: "animal",
    parse: async (req) => {
      const body = req.body || {}
      if (!text(body.name) || !text(body.emoji) || !text(body.fact)) throw fail(400, "name, emoji and fact are required")
      return {
        name: text(body.name, 60),
        emoji: text(body.emoji, 16),
        fact: text(body.fact, 400)
      }
    },
    texts: (doc) => [doc.name, doc.fact]
  },
  truefalse: {
    model: TrueFalseQuestion,
    label: "statement",
    parse: async (req) => {
      const body = req.body || {}
      if (!text(body.statement) || body.isTrue === undefined) throw fail(400, "statement and isTrue are required")
      return { statement: text(body.statement, 400), isTrue: body.isTrue === true || body.isTrue === "true" }
    },
    texts: (doc) => [doc.statement]
  }
}

const parseType = (req) => {
  const entity = ENTITY[req.params.type]
  if (!entity) throw fail(404, "Unknown content type")
  return entity
}

const ownedDoc = async (entity, req) => {
  if (!mongoose.Types.ObjectId.isValid(String(req.params.id || ""))) throw fail(403, "Access denied")
  const doc = await entity.model.findOne({ _id: req.params.id, ownerType: "PARENT", ownerId: req.parentId })
  if (!doc) throw fail(403, "Access denied")
  return doc
}

const applyParentMeta = (doc, audience, curriculum, moderation, wantsActive) => {
  doc.ownerType = "PARENT"
  doc.audienceChildIds = audience
  doc.curriculum = curriculum
  doc.moderation = { flagged: moderation.flagged, reason: moderation.reason }
  if (moderation.flagged) doc.status = "PENDING"
  else if (wantsActive === false) doc.status = "INACTIVE"
  else doc.status = "ACTIVE"
  doc.isActive = doc.status === "ACTIVE"
}

const serialize = (doc) => {
  const raw = typeof doc.toObject === "function" ? doc.toObject() : doc
  return {
    ...raw,
    ownerType: raw.ownerType || "ADMIN",
    source: raw.ownerType === "PARENT" ? "PARENT" : "ADMIN",
    fromParent: raw.ownerType === "PARENT"
  }
}

export const getParentContent = async (req, res) => {
  try {
    const entity = parseType(req)
    const filter = { ownerType: "PARENT", ownerId: req.parentId }
    if (req.query.status) filter.status = req.query.status
    const items = await entity.model.find(filter).sort({ createdAt: -1 }).lean()
    return res.status(200).json({ type: req.params.type, items: items.map(serialize) })
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.status ? error.message : "Could not load your content" })
  }
}

export const createParentContent = async (req, res) => {
  try {
    const entity = parseType(req)
    const audience = await parseAudience(req, req.body?.audienceChildIds)
    const data = await entity.parse(req)
    const curriculum = normalizeCurriculum(req.body?.curriculum || req.body)
    const moderation = moderateContent(entity.texts(data))
    const wantsActive = req.body?.isActive !== false && req.body?.isActive !== "false"

    const doc = new entity.model({ ...data, ownerId: req.parentId })
    const image = entity.image ? await entity.image(req) : undefined
    if (image) doc.image = image
    applyParentMeta(doc, audience, curriculum, moderation, wantsActive)
    await doc.save()

    await logParentAction(req, req.parentId, moderation.flagged ? "PARENT_CONTENT_PENDING" : "PARENT_CONTENT_CREATED", {
      targetType: req.params.type,
      targetId: doc._id,
      meta: { status: doc.status, audienceCount: audience.length }
    })

    return res.status(201).json({ item: serialize(doc), pendingReview: moderation.flagged })
  } catch (error) {
    if (error?.code === 11000) return res.status(400).json({ message: "You already created an item with that name or word" })
    return res.status(error.status || 500).json({ message: error.status ? error.message : "Could not create the content" })
  }
}

export const updateParentContent = async (req, res) => {
  try {
    const entity = parseType(req)
    const doc = await ownedDoc(entity, req)
    const audience = req.body?.audienceChildIds !== undefined
      ? await parseAudience(req, req.body.audienceChildIds)
      : doc.audienceChildIds
    const data = await entity.parse(req)
    const curriculum = req.body?.curriculum ? normalizeCurriculum(req.body.curriculum) : doc.curriculum
    const moderation = moderateContent(entity.texts(data))
    const wantsActive = req.body?.isActive !== undefined
      ? String(req.body.isActive) !== "false"
      : doc.status === "ACTIVE"

    Object.assign(doc, data)
    const image = entity.image ? await entity.image(req) : undefined
    if (image) doc.image = image
    applyParentMeta(doc, audience, curriculum, moderation, wantsActive)
    await doc.save()

    await logParentAction(req, req.parentId, "PARENT_CONTENT_UPDATED", {
      targetType: req.params.type,
      targetId: doc._id,
      meta: { status: doc.status }
    })

    return res.status(200).json({ item: serialize(doc), pendingReview: moderation.flagged })
  } catch (error) {
    if (error?.code === 11000) return res.status(400).json({ message: "You already created an item with that name or word" })
    return res.status(error.status || 500).json({ message: error.status ? error.message : "Could not update the content" })
  }
}

export const deleteParentContent = async (req, res) => {
  try {
    const entity = parseType(req)
    const doc = await ownedDoc(entity, req)
    await entity.model.deleteOne({ _id: doc._id })
    await ContentBundle.updateMany({ parentId: req.parentId }, { $pull: { itemIds: doc._id } })
    await logParentAction(req, req.parentId, "PARENT_CONTENT_DELETED", {
      targetType: req.params.type,
      targetId: doc._id
    })
    return res.status(200).json({ message: "deleted" })
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.status ? error.message : "Could not delete the content" })
  }
}

export const toggleParentContent = async (req, res) => {
  try {
    const entity = parseType(req)
    const doc = await ownedDoc(entity, req)
    if (doc.status === "PENDING") return res.status(400).json({ message: "This content is waiting for admin review" })
    if (doc.status === "REJECTED") return res.status(400).json({ message: "This content was rejected by an admin" })
    doc.status = doc.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"
    doc.isActive = doc.status === "ACTIVE"
    await doc.save()
    await logParentAction(req, req.parentId, "PARENT_CONTENT_TOGGLED", {
      targetType: req.params.type,
      targetId: doc._id,
      meta: { status: doc.status }
    })
    return res.status(200).json({ item: serialize(doc) })
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.status ? error.message : "Could not change the content status" })
  }
}

// ==================== Named bundles ====================

const bundleModelFor = (contentType, gameType) => {
  if (contentType === "quiz") return QuizQuestion
  const entity = ENTITY[gameType]
  return entity?.model || null
}

const validateBundleItems = async (req, itemIds, contentType, gameType) => {
  const model = bundleModelFor(contentType, gameType)
  if (!model) throw fail(400, "Choose a valid bundle type")
  const ids = [...new Set((Array.isArray(itemIds) ? itemIds : []).map(String).filter((id) => mongoose.Types.ObjectId.isValid(id)))]
  if (ids.length === 0) throw fail(400, "Choose at least one item for the bundle")
  const found = await model.countDocuments({ _id: { $in: ids }, ownerType: "PARENT", ownerId: req.parentId })
  if (found !== ids.length) throw fail(403, "Access denied")
  return ids
}

export const getParentBundles = async (req, res) => {
  try {
    const bundles = await ContentBundle.find({ parentId: req.parentId }).sort({ createdAt: -1 }).lean()
    return res.status(200).json({ bundles })
  } catch (error) {
    return res.status(500).json({ message: "Could not load bundles" })
  }
}

export const createParentBundle = async (req, res) => {
  try {
    const name = text(req.body?.name, 80)
    if (!name) return res.status(400).json({ message: "Bundle name is required" })
    const contentType = req.body?.contentType === "game" ? "game" : "quiz"
    const gameType = contentType === "game" ? text(req.body?.gameType, 40) : null
    const itemIds = await validateBundleItems(req, req.body?.itemIds, contentType, gameType)
    const audience = await parseAudience(req, req.body?.audienceChildIds)
    const curriculum = normalizeCurriculum(req.body?.curriculum || req.body)
    const moderation = moderateContent([name])
    const wantsActive = req.body?.isActive !== false && String(req.body?.isActive) !== "false"

    const bundle = await ContentBundle.create({
      parentId: req.parentId,
      name,
      contentType,
      gameType,
      itemIds,
      ownerType: "PARENT",
      ownerId: req.parentId,
      audienceChildIds: audience,
      curriculum,
      moderation: { flagged: moderation.flagged, reason: moderation.reason },
      status: moderation.flagged ? "PENDING" : (wantsActive ? "ACTIVE" : "INACTIVE"),
      isActive: !moderation.flagged && wantsActive
    })

    await logParentAction(req, req.parentId, "PARENT_BUNDLE_CREATED", {
      targetType: "bundle",
      targetId: bundle._id,
      meta: { status: bundle.status }
    })
    return res.status(201).json({ bundle, pendingReview: moderation.flagged })
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.status ? error.message : "Could not create the bundle" })
  }
}

export const updateParentBundle = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(String(req.params.id || ""))) return res.status(403).json({ message: "Access denied" })
    const bundle = await ContentBundle.findOne({ _id: req.params.id, parentId: req.parentId })
    if (!bundle) return res.status(403).json({ message: "Access denied" })

    const name = text(req.body?.name, 80) || bundle.name
    const contentType = req.body?.contentType === "game" ? "game" : (req.body?.contentType === "quiz" ? "quiz" : bundle.contentType)
    const gameType = contentType === "game" ? (text(req.body?.gameType, 40) || bundle.gameType) : null
    const itemIds = req.body?.itemIds !== undefined
      ? await validateBundleItems(req, req.body.itemIds, contentType, gameType)
      : bundle.itemIds
    const audience = req.body?.audienceChildIds !== undefined
      ? await parseAudience(req, req.body.audienceChildIds)
      : bundle.audienceChildIds
    const moderation = moderateContent([name])

    Object.assign(bundle, {
      name,
      contentType,
      gameType,
      itemIds,
      audienceChildIds: audience,
      curriculum: req.body?.curriculum ? normalizeCurriculum(req.body.curriculum) : bundle.curriculum,
      moderation: { flagged: moderation.flagged, reason: moderation.reason }
    })
    if (moderation.flagged) bundle.status = "PENDING"
    else if (req.body?.isActive !== undefined) bundle.status = String(req.body.isActive) === "false" ? "INACTIVE" : "ACTIVE"
    else if (bundle.status === "PENDING") bundle.status = "ACTIVE"
    bundle.isActive = bundle.status === "ACTIVE"
    await bundle.save()

    await logParentAction(req, req.parentId, "PARENT_BUNDLE_UPDATED", {
      targetType: "bundle",
      targetId: bundle._id,
      meta: { status: bundle.status }
    })
    return res.status(200).json({ bundle, pendingReview: moderation.flagged })
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.status ? error.message : "Could not update the bundle" })
  }
}

export const deleteParentBundle = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(String(req.params.id || ""))) return res.status(403).json({ message: "Access denied" })
    const result = await ContentBundle.deleteOne({ _id: req.params.id, parentId: req.parentId })
    if (result.deletedCount === 0) return res.status(403).json({ message: "Access denied" })
    await logParentAction(req, req.parentId, "PARENT_BUNDLE_DELETED", {
      targetType: "bundle",
      targetId: req.params.id
    })
    return res.status(200).json({ message: "deleted" })
  } catch (error) {
    return res.status(500).json({ message: "Could not delete the bundle" })
  }
}

export const PARENT_CONTENT_TYPES = Object.keys(ENTITY)
