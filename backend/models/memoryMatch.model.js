import mongoose from "mongoose";

const memoryMatchSchema=new mongoose.Schema({
    name:{
        type:String,
        required:true,
        unique:true,
        trim:true
    },
    cards:{
        type:[String],
        required:true,
        validate:{
            validator:(arr)=>Array.isArray(arr)&&arr.length>=3&&arr.length<=8,
            message:"cards must contain between 3 and 8 emoji (each becomes a pair)"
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

memoryMatchSchema.index({ isActive: 1 })
memoryMatchSchema.index({ category: 1 })
memoryMatchSchema.index({ difficulty: 1 })

const MemoryMatch=mongoose.model("MemoryMatch",memoryMatchSchema)
export default MemoryMatch
