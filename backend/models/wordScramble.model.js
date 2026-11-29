import mongoose from "mongoose";

const wordScrambleSchema=new mongoose.Schema({
    word:{
        type:String,
        required:true,
        unique:true,
        trim:true
    },
    hint:{
        type:String,
        default:""
    },
    category:{
        type:String,
        default:"general"
    },
    difficulty:{
        type:String,
        enum:["easy","medium","hard"],
        default:"easy"
    },
    isActive:{
        type:Boolean,
        default:true
    }
},{timestamps:true})

wordScrambleSchema.index({ isActive: 1 })
wordScrambleSchema.index({ category: 1 })
wordScrambleSchema.index({ difficulty: 1 })

const WordScramble=mongoose.model("WordScramble",wordScrambleSchema)
export default WordScramble
