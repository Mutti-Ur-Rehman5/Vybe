import mongoose from "mongoose";

const quizResultSchema=new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    gameType:{
        type:String,
        default:"quiz"
    },
    category:{
        type:String,
        required:true
    },
    score:{
        type:Number,
        required:true
    },
    totalQuestions:{
        type:Number,
        required:true
    },
    starsEarned:{
        type:Number,
        default:0
    },
    status:{
        type:String,
        enum:["PENDING","COMPLETED"],
        default:"COMPLETED"
    },
    sessionId:{
        type:String,
        unique:true,
        sparse:true
    },
    serverPayload:{
        type:mongoose.Schema.Types.Mixed,
        default:null
    },
    // Set when this session was launched from a parent assignment. The assignment
    // service reads it to record completion and award the bonus exactly once.
    assignmentId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Assignment",
        default:null
    },
    details:{
        type:mongoose.Schema.Types.Mixed,
        default:null
    },
    completedAt:{
        type:Date,
        default:Date.now
    }
},{timestamps:true})

quizResultSchema.index({ userId: 1 })
quizResultSchema.index({ category: 1 })
quizResultSchema.index({ completedAt: 1 })
quizResultSchema.index({ userId: 1, completedAt: 1 })
quizResultSchema.index({ gameType: 1 })
quizResultSchema.index({ assignmentId: 1 })
quizResultSchema.index({ status: 1 })
quizResultSchema.index({ userId: 1, gameType: 1, completedAt: 1 })

const QuizResult=mongoose.model("QuizResult",quizResultSchema)
export default QuizResult
