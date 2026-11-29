import express from "express"
import isAuth from "../middlewares/isAuth.js"
import requireRole from "../middlewares/requireRole.js"
import multer from "multer"
import {
    getFlaggedMessages,dismissFlaggedMessage,deleteFlaggedMessage,getChatStats,
    getOtpAuditLog,getOtpStats,
    adminGetStories,adminCreateStory,adminUpdateStory,adminDeleteStory,
    adminGetQuizQuestions,adminCreateQuizQuestion,adminUpdateQuizQuestion,adminDeleteQuizQuestion,
    adminGetAnimals,adminCreateAnimal,adminUpdateAnimal,adminDeleteAnimal,
    adminGetTrueFalse,adminCreateTrueFalse,adminUpdateTrueFalse,adminDeleteTrueFalse,
    adminGetWordScramble,adminCreateWordScramble,adminUpdateWordScramble,adminDeleteWordScramble,
    adminGetOddOneOut,adminCreateOddOneOut,adminUpdateOddOneOut,adminDeleteOddOneOut,
    adminGetPatternFinder,adminCreatePatternFinder,adminUpdatePatternFinder,adminDeletePatternFinder,
    adminGetMemoryMatch,adminCreateMemoryMatch,adminUpdateMemoryMatch,adminDeleteMemoryMatch,
    adminGetBadges,adminGetDashboard,seedGameAssets
} from "../controllers/admin.controllers.js"

const adminRouter=express.Router()
const upload=multer({dest:"./public"})
const adminAuth=[isAuth,requireRole("ADMIN")]

// Dashboard
adminRouter.get("/dashboard",...adminAuth,adminGetDashboard)

// FlockChat flagged messages
adminRouter.get("/chat/flagged",...adminAuth,getFlaggedMessages)
adminRouter.put("/chat/flagged/:id/dismiss",...adminAuth,dismissFlaggedMessage)
adminRouter.delete("/chat/flagged/:id",...adminAuth,deleteFlaggedMessage)
adminRouter.get("/chat/stats",...adminAuth,getChatStats)

// OTP Audit Log
adminRouter.get("/otp/logs",...adminAuth,getOtpAuditLog)
adminRouter.get("/otp/stats",...adminAuth,getOtpStats)

// Stories CRUD
adminRouter.get("/stories",...adminAuth,adminGetStories)
adminRouter.post("/stories",...adminAuth,upload.single("coverImage"),adminCreateStory)
adminRouter.put("/stories/:id",...adminAuth,upload.single("coverImage"),adminUpdateStory)
adminRouter.delete("/stories/:id",...adminAuth,adminDeleteStory)

// Quiz Questions CRUD
adminRouter.get("/quiz",...adminAuth,adminGetQuizQuestions)
adminRouter.post("/quiz",...adminAuth,adminCreateQuizQuestion)
adminRouter.put("/quiz/:id",...adminAuth,adminUpdateQuizQuestion)
adminRouter.delete("/quiz/:id",...adminAuth,adminDeleteQuizQuestion)

// Animal Game CRUD
adminRouter.get("/games/animals",...adminAuth,adminGetAnimals)
adminRouter.post("/games/animals",...adminAuth,adminCreateAnimal)
adminRouter.put("/games/animals/:id",...adminAuth,adminUpdateAnimal)
adminRouter.delete("/games/animals/:id",...adminAuth,adminDeleteAnimal)

// True/False Game CRUD
adminRouter.get("/games/truefalse",...adminAuth,adminGetTrueFalse)
adminRouter.post("/games/truefalse",...adminAuth,adminCreateTrueFalse)
adminRouter.put("/games/truefalse/:id",...adminAuth,adminUpdateTrueFalse)
adminRouter.delete("/games/truefalse/:id",...adminAuth,adminDeleteTrueFalse)

// Word Scramble CRUD
adminRouter.get("/games/wordscramble",...adminAuth,adminGetWordScramble)
adminRouter.post("/games/wordscramble",...adminAuth,adminCreateWordScramble)
adminRouter.put("/games/wordscramble/:id",...adminAuth,adminUpdateWordScramble)
adminRouter.delete("/games/wordscramble/:id",...adminAuth,adminDeleteWordScramble)

// Odd One Out CRUD
adminRouter.get("/games/oddoneout",...adminAuth,adminGetOddOneOut)
adminRouter.post("/games/oddoneout",...adminAuth,adminCreateOddOneOut)
adminRouter.put("/games/oddoneout/:id",...adminAuth,adminUpdateOddOneOut)
adminRouter.delete("/games/oddoneout/:id",...adminAuth,adminDeleteOddOneOut)

// Pattern Finder CRUD
adminRouter.get("/games/patternfinder",...adminAuth,adminGetPatternFinder)
adminRouter.post("/games/patternfinder",...adminAuth,adminCreatePatternFinder)
adminRouter.put("/games/patternfinder/:id",...adminAuth,adminUpdatePatternFinder)
adminRouter.delete("/games/patternfinder/:id",...adminAuth,adminDeletePatternFinder)

// Memory Match CRUD
adminRouter.get("/games/memorymatch",...adminAuth,adminGetMemoryMatch)
adminRouter.post("/games/memorymatch",...adminAuth,adminCreateMemoryMatch)
adminRouter.put("/games/memorymatch/:id",...adminAuth,adminUpdateMemoryMatch)
adminRouter.delete("/games/memorymatch/:id",...adminAuth,adminDeleteMemoryMatch)

// Badge Definitions (read-only)
adminRouter.get("/badges",...adminAuth,adminGetBadges)

// Seed Game Assets (one-time migration from hardcoded data)
adminRouter.post("/seed/games",...adminAuth,seedGameAssets)

export default adminRouter
