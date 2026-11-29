import express from "express"
import isAuth from "../middlewares/isAuth.js"
import requireRole from "../middlewares/requireRole.js"

import { upload } from "../middlewares/multer.js"
import { getAllStories, getStoryByUserName, uploadStory, viewStory } from "../controllers/story.controllers.js"

const storyRouter=express.Router()
const adultOnly=[isAuth,requireRole("ADULT","ADULT_TEMPORARY")]

storyRouter.post("/upload",...adultOnly,upload.single("media"),uploadStory)
storyRouter.get("/getByUserName/:userName",...adultOnly,getStoryByUserName)
storyRouter.get("/getAll",...adultOnly,getAllStories)
storyRouter.get("/view/:storyId",...adultOnly,viewStory)

export default storyRouter
