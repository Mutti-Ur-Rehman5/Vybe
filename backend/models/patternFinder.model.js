import mongoose from "mongoose";

const patternFinderSchema=new mongoose.Schema({
    sequence:{
        type:[String],
        required:true,
        validate:{
            validator:(arr)=>Array.isArray(arr)&&arr.length>=3,
            message:"sequence must contain at least 3 entries"
        }
    },
    answer:{
        type:String,
        required:true,
        trim:true
    },
    options:{
        type:[String],
        required:true,
        validate:{
            validator:(arr)=>Array.isArray(arr)&&arr.length>=2,
            message:"options must contain at least 2 choices"
        }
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

patternFinderSchema.index({ isActive: 1 })
patternFinderSchema.index({ category: 1 })
patternFinderSchema.index({ difficulty: 1 })

const PatternFinder=mongoose.model("PatternFinder",patternFinderSchema)
export default PatternFinder
