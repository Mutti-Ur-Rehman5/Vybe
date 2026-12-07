import mongoose from "mongoose";
import { contentOwnershipFields, addContentOwnershipIndexes } from "./contentOwnership.js";

const quizQuestionSchema=new mongoose.Schema({
    question:{
        type:String,
        required:true
    },
    options:[
        { type:String, required:true }
    ],
    correctAnswer:{
        type:Number,
        required:true
    },
    category:{
        type:String,
        enum:["generalKnowledge","science","math","moral","nature","history"],
        default:"generalKnowledge"
    },
    image:{
        type:String
    },
    difficulty:{
        type:String,
        enum:["easy","medium","hard"],
        default:"easy"
    },
    starsAwarded:{
        type:Number,
        default:1
    },
    isActive:{
        type:Boolean,
        default:true
    },
    ...contentOwnershipFields()
},{timestamps:true})

quizQuestionSchema.index({ category: 1 })
quizQuestionSchema.index({ category: 1, isActive: 1 })
quizQuestionSchema.index({ difficulty: 1 })
addContentOwnershipIndexes(quizQuestionSchema)

const QuizQuestion=mongoose.model("QuizQuestion",quizQuestionSchema)
export default QuizQuestion
