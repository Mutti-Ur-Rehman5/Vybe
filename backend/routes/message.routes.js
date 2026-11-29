import express from "express"
import isAuth from "../middlewares/isAuth.js"
import requireRole from "../middlewares/requireRole.js"
import rateLimiter from "../middlewares/rateLimiter.js"

import { upload } from "../middlewares/multer.js"
import { getAllMessages, getPrevUserChats, sendMessage } from "../controllers/message.controllers.js"

const messageRouter=express.Router()
const adultOnly=[isAuth,requireRole("ADULT","ADULT_TEMPORARY")]

messageRouter.post("/send/:receiverId",...adultOnly,rateLimiter(60,10*60*1000,"dm"),upload.single("image"),sendMessage)
messageRouter.get("/getAll/:receiverId",...adultOnly,getAllMessages)
messageRouter.get("/prevChats",...adultOnly,getPrevUserChats)

export default messageRouter
