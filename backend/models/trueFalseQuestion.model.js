import mongoose from "mongoose";
import { contentOwnershipFields, addContentOwnershipIndexes } from "./contentOwnership.js";

const trueFalseSchema=new mongoose.Schema({
    statement:{
        type:String,
        required:true
    },
    isTrue:{
        type:Boolean,
        required:true
    },
    isActive:{
        type:Boolean,
        default:true
    },
    ...contentOwnershipFields()
},{timestamps:true})

trueFalseSchema.index({ isActive: 1 })
trueFalseSchema.index({ ownerType: 1, ownerId: 1, statement: 1 }, { unique: true })
addContentOwnershipIndexes(trueFalseSchema)

const TrueFalseQuestion=mongoose.model("TrueFalseQuestion",trueFalseSchema)
export default TrueFalseQuestion
