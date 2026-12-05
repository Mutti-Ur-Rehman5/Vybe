import mongoose from "mongoose"

const storyReadSessionSchema=new mongoose.Schema({
    childId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    storyId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"KidStory",
        required:true
    },
    startedAt:{
        type:Date,
        default:Date.now
    }
},{timestamps:true})

// One active reading session per child per story.
storyReadSessionSchema.index({ childId: 1, storyId: 1 }, { unique: true })
storyReadSessionSchema.index({ startedAt: 1 })

const StoryReadSession=mongoose.model("StoryReadSession",storyReadSessionSchema)
export default StoryReadSession
