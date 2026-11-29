import express from "express"
import isAuth from "../middlewares/isAuth.js"
import requireRole from "../middlewares/requireRole.js"
import { editProfile, follow, followingList, getAllNotifications, getCurrentUser, getProfile, markAsRead, search, suggestedUsers } from "../controllers/user.controllers.js"
import { upload } from "../middlewares/multer.js"

const userRouter=express.Router()

// Shared: every signed-in role needs its own profile at app boot.
userRouter.get("/current",isAuth,getCurrentUser)

// Adult-only: the social graph does not exist for children or admins.
const adultOnly=[isAuth,requireRole("ADULT","ADULT_TEMPORARY")]

userRouter.get("/suggested",...adultOnly,suggestedUsers)
userRouter.get("/getProfile/:userName",...adultOnly,getProfile)
userRouter.get("/follow/:targetUserId",...adultOnly,follow)
userRouter.get("/followingList",...adultOnly,followingList)
userRouter.get("/search",...adultOnly,search)
userRouter.get("/getAllNotifications",...adultOnly,getAllNotifications)
userRouter.post("/markAsRead",...adultOnly,markAsRead)
userRouter.post("/editProfile",...adultOnly,upload.single("profileImage"),editProfile)

export default userRouter
