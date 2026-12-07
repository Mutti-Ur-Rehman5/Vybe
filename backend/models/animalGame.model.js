import mongoose from "mongoose";
import { contentOwnershipFields, addContentOwnershipIndexes } from "./contentOwnership.js";

const animalGameSchema=new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    emoji:{
        type:String,
        required:true
    },
    fact:{
        type:String,
        required:true
    },
    isActive:{
        type:Boolean,
        default:true
    },
    ...contentOwnershipFields()
},{timestamps:true})

animalGameSchema.index({ isActive: 1 })
animalGameSchema.index({ ownerType: 1, ownerId: 1, name: 1 }, { unique: true })
addContentOwnershipIndexes(animalGameSchema)

const AnimalGame=mongoose.model("AnimalGame",animalGameSchema)
export default AnimalGame
