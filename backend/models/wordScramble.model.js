import mongoose from "mongoose";
import { contentOwnershipFields, addContentOwnershipIndexes } from "./contentOwnership.js";

const wordScrambleSchema=new mongoose.Schema({
    word:{
        type:String,
        required:true,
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
    },
    ...contentOwnershipFields()
},{timestamps:true})

wordScrambleSchema.index({ isActive: 1 })
wordScrambleSchema.index({ category: 1 })
wordScrambleSchema.index({ difficulty: 1 })
// Admin words stay unique among admin content; parents may reuse common words.
wordScrambleSchema.index({ ownerType: 1, ownerId: 1, word: 1 }, { unique: true })
addContentOwnershipIndexes(wordScrambleSchema)

const WordScramble=mongoose.model("WordScramble",wordScrambleSchema)
export default WordScramble
