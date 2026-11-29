// TEMPORARY QA SMOKE SCRIPT — Stage 1. Deleted after use.
import dotenv from "dotenv"
dotenv.config()
import mongoose from "mongoose"
import { v2 as cloudinary } from "cloudinary"
import User from "./models/user.model.js"
import Post from "./models/post.model.js"
import Notification from "./models/notification.model.js"
import KidsProfile from "./models/kidsProfile.model.js"
import RewardProfile from "./models/rewardProfile.model.js"
import QuizResult from "./models/quizResult.model.js"
import Message from "./models/message.model.js"
import Conversation from "./models/conversation.model.js"
import PasswordReset from "./models/passwordReset.model.js"
import OTPRecord from "./models/otpRecord.model.js"

const BASE = "http://localhost:8000"
const PASSWORD = "Smoke1234!"

const results = []
const check = (name, pass, detail = "") => {
    results.push({ name, pass: !!pass })
    console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  :: " + detail : ""}`)
}

const api = async (method, path, { token, body, form } = {}) => {
    const headers = {}
    if (token) headers.Authorization = `Bearer ${token}`
    let payload
    if (form) payload = form
    else if (body !== undefined) {
        headers["Content-Type"] = "application/json"
        payload = JSON.stringify(body)
    }
    const res = await fetch(BASE + path, { method, headers, body: payload })
    const text = await res.text()
    let data = text
    try { data = JSON.parse(text) } catch {}
    return { status: res.status, data }
}

const tinyPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==",
    "base64"
)

const cleanupUsers = async (ids) => {
    await PasswordReset.deleteMany({ userId: { $in: ids } })
    await OTPRecord.deleteMany({ userId: { $in: ids } })
    await KidsProfile.deleteMany({ userId: { $in: ids } })
    await RewardProfile.deleteMany({ userId: { $in: ids } })
    await QuizResult.deleteMany({ userId: { $in: ids } })
    await Post.deleteMany({ author: { $in: ids } })
    await Message.deleteMany({ $or: [{ sender: { $in: ids } }, { receiver: { $in: ids } }] })
    await Conversation.deleteMany({ participants: { $in: ids } })
    await Notification.deleteMany({ $or: [{ sender: { $in: ids } }, { receiver: { $in: ids } }] })
    await User.deleteMany({ _id: { $in: ids }, userName: /^qa_smoke_/ })
}

const run = async () => {
    await mongoose.connect(process.env.MONGODB_URL)
    const stamp = Date.now()
    const adultEmail = `qa.smoke.adult.${stamp}@example.com`
    const kidEmail = `qa.smoke.kid.${stamp}@example.com`

    // ---------- Adult: signup, upload one post, read feed ----------
    const signup = await api("POST", "/api/auth/signup", {
        body: { name: "QA Smoke Adult", userName: `qa_smoke_adult_${stamp}`, email: adultEmail, password: PASSWORD }
    })
    check("adult signup", signup.status === 201, `status ${signup.status}`)
    const token = signup.data?.token
    const adultId = signup.data?._id

    const form = new FormData()
    form.append("media", new Blob([tinyPng], { type: "image/png" }), "qa-smoke.png")
    form.append("caption", "QA Stage 1 smoke post")
    form.append("mediaType", "image")
    const upload = await api("POST", "/api/post/upload", { token, form })
    check("adult can upload a post", upload.status === 201 || upload.status === 200, `status ${upload.status} ${upload.data?.message || ""}`)
    const postId = upload.data?._id || upload.data?.post?._id
    const mediaUrl = upload.data?.media || upload.data?.post?.media

    const feed = await api("GET", "/api/post/getAll", { token })
    check("adult sees the new post in the feed", feed.status === 200 && Array.isArray(feed.data) && feed.data.some((p) => String(p._id) === String(postId)), `feed ${Array.isArray(feed.data) ? feed.data.length : "n/a"}, post ${postId ? "found" : "missing"}`)

    const like = await api("GET", `/api/post/like/${postId}`, { token })
    check("adult can like a post", like.status === 200, `status ${like.status}`)
    const unread = await api("GET", "/api/user/getAllNotifications", { token })
    check("adult can load notifications", unread.status === 200, `status ${unread.status}`)

    // ---------- Kid: signup, quiz, game, story list ----------
    const kidSignup = await api("POST", "/api/auth/signup/child", {
        body: {
            name: "QA Smoke Kid",
            userName: `qa_smoke_kid_${stamp}`,
            childEmail: kidEmail,
            parentEmail: `qa.smoke.parent.${stamp}@example.com`,
            password: PASSWORD,
            dateOfBirth: "2014-05-05"
        }
    })
    check("child signup", kidSignup.status === 201, `status ${kidSignup.status}`)
    const kidToken = kidSignup.data?.token
    const kidId = kidSignup.data?._id

    const quiz = await api("GET", "/api/kids/quiz/generalKnowledge", { token: kidToken })
    const questions = Array.isArray(quiz.data?.questions) ? quiz.data.questions : []
    check("kid can load quiz questions", quiz.status === 200 && questions.length > 0, `status ${quiz.status}, questions ${questions.length}`)
    const q = questions[0]
    if (q && quiz.data?.sessionId) {
        const submit = await api("POST", "/api/kids/quiz/result", {
            token: kidToken,
            body: { sessionId: quiz.data.sessionId, answers: questions.map(() => 0) }
        })
        check("kid can submit a quiz result", submit.status === 200 || submit.status === 201, `status ${submit.status} ${submit.data?.message || ""}`)
    }

    const stories = await api("GET", "/api/kids/stories", { token: kidToken })
    check("kid can list stories", stories.status === 200, `status ${stories.status}`)
    const profile = await api("GET", "/api/kids/profile", { token: kidToken })
    check("kid can load own profile", profile.status === 200, `status ${profile.status}`)
    const kidAdultBlock = await api("GET", "/api/message/prevChats", { token: kidToken })
    check("kid is still blocked from adult chat list", kidAdultBlock.status === 403, `status ${kidAdultBlock.status}`)

    // ---------- Admin: login + dashboard + one moderation read ----------
    const admin = await api("POST", "/api/admin/auth/login", {
        body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }
    })
    check("admin login", admin.status === 200, `status ${admin.status}`)
    const adminToken = admin.data?.token
    const dash = await api("GET", "/api/admin/dashboard", { token: adminToken })
    const dashboardOk = dash.status === 200 && dash.data && typeof dash.data === "object"
    check("admin can load dashboard", dashboardOk, `status ${dash.status}`)
    const users = await api("GET", "/api/admin/mgmt/users?page=1&limit=5", { token: adminToken })
    check("admin can list users", users.status === 200 && Array.isArray(users.data?.users), `status ${users.status}`)
    const adminAdultBlock = await api("GET", "/api/post/getAll", { token: adminToken })
    check("admin is still blocked from the adult feed", adminAdultBlock.status === 403, `status ${adminAdultBlock.status}`)

    // ---------- cleanup ----------
    if (mediaUrl) {
        const publicId = mediaUrl.split("/upload/")[1]?.replace(/^v\d+\//, "").replace(/\.[a-z0-9]+$/i, "")
        if (publicId) {
            try {
                cloudinary.config({
                    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
                    api_key: process.env.CLOUDINARY_API_KEY,
                    api_secret: process.env.CLOUDINARY_API_SECRET
                })
                await cloudinary.uploader.destroy(publicId, { resource_type: "image" })
            } catch (error) {
                console.warn("cloudinary cleanup skipped:", error && error.message)
            }
        }
    }
    await cleanupUsers([adultId, kidId])
    const leftovers = await User.countDocuments({ userName: /^qa_smoke_/ })
    check("cleanup removed smoke test accounts", leftovers === 0, `leftovers ${leftovers}`)

    const failed = results.filter((r) => !r.pass)
    console.log(`\nSMOKE SUMMARY: ${results.length - failed.length}/${results.length} passed, ${failed.length} failed`)
    await mongoose.disconnect()
    process.exit(failed.length ? 1 : 0)
}

run().catch(async (error) => {
    console.error("SMOKE SCRIPT ERROR:", error && error.message)
    try { await mongoose.disconnect() } catch {}
    process.exit(2)
})
