import mongoose from "mongoose";
import { contentOwnershipFields, addContentOwnershipIndexes } from "./contentOwnership.js";

const kidStorySchema=new mongoose.Schema({
    title:{
        type:String,
        required:true
    },
    content:{
        type:String,
        required:true
    },
    coverImage:{
        type:String
    },
    illustrations:[
        new mongoose.Schema({
            url:{type:String,required:true},
            alt:{type:String,default:""},
            afterParagraph:{type:Number,default:0,min:0}
        },{_id:false})
    ],
    category:{
        type:String,
        enum:["moral","adventure","friendship","family","nature","science"],
        default:"moral"
    },
    readingLevel:{
        type:String,
        enum:["easy","medium","hard"],
        default:"easy"
    },
    starsAwarded:{
        type:Number,
        default:5
    },
    isActive:{
        type:Boolean,
        default:true
    },
    translations:{
        type:new mongoose.Schema({
            en:{
                title:{type:String},
                content:{type:String},
                moralSummary:{type:String}
            },
            ur:{
                title:{type:String},
                content:{type:String},
                moralSummary:{type:String}
            }
        },{_id:false}),
        default:{}
    },
    ...contentOwnershipFields()
},{timestamps:true})

kidStorySchema.index({ category: 1 })
kidStorySchema.index({ isActive: 1 })
addContentOwnershipIndexes(kidStorySchema)

const KidStory=mongoose.model("KidStory",kidStorySchema)
export default KidStory
