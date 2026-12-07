import mongoose from "mongoose";
import { contentOwnershipFields, addContentOwnershipIndexes } from "./contentOwnership.js";

const oddOneOutSchema=new mongoose.Schema({
    items:{
        type:[String],
        required:true,
        validate:{
            validator:(arr)=>Array.isArray(arr)&&arr.length>=3,
            message:"items must contain at least 3 entries"
        }
    },
    oddIndex:{
        type:Number,
        required:true,
        min:0
    },
    explanation:{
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

oddOneOutSchema.index({ isActive: 1 })
oddOneOutSchema.index({ category: 1 })
oddOneOutSchema.index({ difficulty: 1 })
addContentOwnershipIndexes(oddOneOutSchema)

const OddOneOut=mongoose.model("OddOneOut",oddOneOutSchema)
export default OddOneOut
