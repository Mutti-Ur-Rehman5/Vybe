import express from "express"
import isAuth from "../middlewares/isAuth.js"
import requireRole from "../middlewares/requireRole.js"

import { upload } from "../middlewares/multer.js"
import { comment, getAllPosts,like, saved, uploadPost } from "../controllers/post.controllers.js"

const postRouter=express.Router()
const adultOnly=[isAuth,requireRole("ADULT","ADULT_TEMPORARY")]

postRouter.post("/upload",...adultOnly,upload.single("media"),uploadPost)
postRouter.get("/getAll",...adultOnly,getAllPosts)
postRouter.get("/like/:postId",...adultOnly,like)
postRouter.get("/saved/:postId",...adultOnly,saved)
postRouter.post("/comment/:postId",...adultOnly,comment)

export default postRouter
