import express from "express"
import isAuth from "../middlewares/isAuth.js"
import requireRole from "../middlewares/requireRole.js"

import { upload } from "../middlewares/multer.js"
import { comment, getAllLoops, like, uploadLoop } from "../controllers/loop.controllers.js"

const loopRouter=express.Router()
const adultOnly=[isAuth,requireRole("ADULT","ADULT_TEMPORARY")]

loopRouter.post("/upload",...adultOnly,upload.single("media"),uploadLoop)
loopRouter.get("/getAll",...adultOnly,getAllLoops)
loopRouter.get("/like/:loopId",...adultOnly,like)
loopRouter.post("/comment/:loopId",...adultOnly,comment)

export default loopRouter
