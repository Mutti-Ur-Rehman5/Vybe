import mongoose from "mongoose";
import { contentOwnershipFields, addContentOwnershipIndexes } from "./contentOwnership.js";

const memoryMatchSchema=new mongoose.Schema({
    name:{
        type:String,
        required:true,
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
    },
    ...contentOwnershipFields()
},{timestamps:true})

memoryMatchSchema.index({ isActive: 1 })
memoryMatchSchema.index({ category: 1 })
memoryMatchSchema.index({ difficulty: 1 })
memoryMatchSchema.index({ ownerType: 1, ownerId: 1, name: 1 }, { unique: true })
addContentOwnershipIndexes(memoryMatchSchema)

const MemoryMatch=mongoose.model("MemoryMatch",memoryMatchSchema)
export default MemoryMatch
