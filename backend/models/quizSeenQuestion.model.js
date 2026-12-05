import mongoose from "mongoose"

const quizSeenQuestionSchema=new mongoose.Schema({
    childId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    category:{
        type:String,
        required:true,
        enum:["generalKnowledge","science","math","moral","nature","history"]
    },
    questionIds:[
        {
            type:mongoose.Schema.Types.ObjectId,
            ref:"QuizQuestion"
        }
    ],
    cycle:{
        type:Number,
        default:0
    }
},{timestamps:true})

// One seen-cycle tracker per child per category.
quizSeenQuestionSchema.index({ childId: 1, category: 1 }, { unique: true })

const QuizSeenQuestion=mongoose.model("QuizSeenQuestion",quizSeenQuestionSchema)
export default QuizSeenQuestion
