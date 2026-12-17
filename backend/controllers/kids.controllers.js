import crypto from "crypto"
import mongoose from "mongoose"
import KidStory from "../models/kidStory.model.js"
import QuizQuestion from "../models/quizQuestion.model.js"
import QuizResult from "../models/quizResult.model.js"
import QuizSeenQuestion from "../models/quizSeenQuestion.model.js"
import KidsProfile from "../models/kidsProfile.model.js"
import RewardProfile from "../models/rewardProfile.model.js"
import ChatMessage from "../models/chatMessage.model.js"
import StoryReadSession from "../models/storyReadSession.model.js"
import User from "../models/user.model.js"
import uploadOnCloudinary from "../config/cloudinary.js"
import { buildSystemPrompt, callGemini, postFilter, filterUserInput } from "../services/flockchat.service.js"
import { BADGE_THRESHOLDS, updateBadges, awardStars } from "../services/rewards.service.js"
import { startGame, submitGame, normalizeDifficulty } from "../services/games.service.js"
import { visibilityForChild, contentSource } from "../models/contentOwnership.js"
import {
    getChildAssignments,
    getChildAssignment,
    findChildAssignment,
    findChildCompletion,
    assignmentStatusFor,
    startQuizAssignment,
    markFreeTaskAwaitingParent,
    recordAssignmentProgress,
    syncStoryAssignments
} from "../services/assignment.service.js"

const STORY_MIN_READ_SECONDS=Math.max(0,parseInt(process.env.STORY_MIN_READ_SECONDS||"60",10)||60)
const STORY_READ_TOLERANCE_SECONDS=5
const STORY_READ_SESSION_MAX_AGE_MS=3*60*60*1000

const requiredStoryReadMs=()=>Math.max(0,STORY_MIN_READ_SECONDS-STORY_READ_TOLERANCE_SECONDS)*1000

export const getStories=async (req,res)=>{
    try {
        const lang = (req.query.lang && (req.query.lang === "ur" || req.query.lang === "en")) ? req.query.lang : "en"
        const [stories,profile]=await Promise.all([
            KidStory.find(visibilityForChild(req.userId)).select("title content translations coverImage illustrations category readingLevel starsAwarded ownerType"),
            KidsProfile.findOne({userId:req.userId}).select("completedStories").lean()
        ])
        const readIds=new Set((profile?.completedStories||[]).map(id=>String(id)))
        const localized=stories.map(s=>{
            const t=(s.translations&&s.translations[lang])||{}
            const tEn=(s.translations&&s.translations.en)||{}
            return {
                _id:s._id,
                title:t.title||tEn.title||s.title,
                content:t.content||tEn.content||s.content,
                moralSummary:t.moralSummary||tEn.moralSummary||"",
                coverImage:s.coverImage,
                illustrations:s.illustrations||[],
                category:s.category,
                readingLevel:s.readingLevel,
                starsAwarded:s.starsAwarded,
                source:contentSource(s),
                fromParent:s.ownerType==="PARENT",
                isRead:readIds.has(String(s._id))
            }
        })
        return res.status(200).json(localized)
    } catch (error) {
        return res.status(500).json({message:`get stories error ${error}`})
    }
}

export const getStory=async (req,res)=>{
    try {
        const lang = (req.query.lang && (req.query.lang === "ur" || req.query.lang === "en")) ? req.query.lang : "en"
        const story=await KidStory.findOne(visibilityForChild(req.userId, {_id:req.params.id}))
        if(!story){
            return res.status(404).json({message:"story not found"})
        }
        const profile=await KidsProfile.findOne({userId:req.userId}).select("completedStories").lean()
        const readIds=new Set((profile?.completedStories||[]).map(id=>String(id)))
        const t=(story.translations&&story.translations[lang])||{}
        const tEn=(story.translations&&story.translations.en)||{}
        const result=story.toObject()
        result.title=t.title||tEn.title||story.title
        result.content=t.content||tEn.content||story.content
        result.moralSummary=t.moralSummary||tEn.moralSummary||""
        result.source=contentSource(story)
        result.fromParent=story.ownerType==="PARENT"
        result.isRead=readIds.has(String(story._id))
        return res.status(200).json(result)
    } catch (error) {
        return res.status(500).json({message:`get story error ${error}`})
    }
}

export const startStoryRead=async (req,res)=>{
    try {
        const story=await KidStory.findOne(visibilityForChild(req.userId, {_id:req.params.id})).select("_id")
        if(!story){
            return res.status(404).json({message:"story not found"})
        }

        const startedAt=new Date()
        const session=await StoryReadSession.findOneAndUpdate(
            {childId:req.userId,storyId:story._id},
            {$set:{startedAt}},
            {new:true,upsert:true,setDefaultsOnInsert:true}
        )

        const profile=await KidsProfile.findOne({userId:req.userId}).select("completedStories").lean()
        const alreadyRead=!!(profile?.completedStories||[]).some(id=>String(id)===String(story._id))

        return res.status(200).json({
            storyId:story._id,
            startedAt:session.startedAt,
            minReadSeconds:STORY_MIN_READ_SECONDS,
            alreadyRead
        })
    } catch (error) {
        return res.status(500).json({message:`start read error ${error}`})
    }
}

export const markStoryRead=async (req,res)=>{
    try {
        const story=await KidStory.findOne(visibilityForChild(req.userId, {_id:req.params.id}))
        if(!story){
            return res.status(404).json({message:"story not found"})
        }

        let profile=await KidsProfile.findOne({userId:req.userId})
        if(!profile){
            profile=await KidsProfile.create({userId:req.userId})
        }

        if(profile.completedStories.some(id=>String(id)===String(story._id))){
            return res.status(200).json({message:"already read",stars:profile.stars,alreadyRead:true})
        }

        const session=await StoryReadSession.findOne({childId:req.userId,storyId:story._id})
        if(!session){
            return res.status(400).json({message:"Please read the story a little longer"})
        }

        const elapsedMs=Date.now()-new Date(session.startedAt).getTime()
        if(elapsedMs>STORY_READ_SESSION_MAX_AGE_MS){
            await StoryReadSession.deleteOne({_id:session._id})
            return res.status(400).json({message:"Please read the story a little longer"})
        }

        const requiredMs=requiredStoryReadMs()
        if(elapsedMs<requiredMs){
            return res.status(400).json({
                message:"Please read the story a little longer",
                secondsRemaining:Math.ceil((requiredMs-elapsedMs)/1000)
            })
        }

        profile.completedStories.push(story._id)
        profile.stars+=story.starsAwarded
        await profile.save()

        await updateBadges(req.userId,profile.stars)
        await StoryReadSession.deleteOne({_id:session._id})

        // Completing a story may satisfy one or more story assignments. The service
        // awards each assignment's bonus only once, even if the child re-reads it.
        await syncStoryAssignments(req.userId)
        const refreshed=await KidsProfile.findById(profile._id).select("stars").lean()

        return res.status(200).json({message:"story marked as read",starsEarned:story.starsAwarded,totalStars:refreshed?.stars??profile.stars,alreadyRead:false})
    } catch (error) {
        return res.status(500).json({message:`mark read error ${error}`})
    }
}

const QUIZ_SESSION_TTL_MS=60*60*1000
const QUIZ_QUESTIONS_PER_SESSION=10

const shuffle=items=>{
    const arr=[...items]
    for(let i=arr.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1))
        const tmp=arr[i]
        arr[i]=arr[j]
        arr[j]=tmp
    }
    return arr
}

// Pick questions unseen by this child in this category. A new cycle starts only
// when fewer than 10 unseen questions remain, so the whole active bank is used
// before any question is shown again.
const pickQuizQuestionIds=async (childId,category,activeIds)=>{
    let tracker=await QuizSeenQuestion.findOne({childId,category})
    if(!tracker){
        try{
            tracker=await QuizSeenQuestion.create({childId,category,questionIds:[],cycle:0})
        }catch(error){
            if(error?.code===11000){
                tracker=await QuizSeenQuestion.findOne({childId,category})
            }else{
                throw error
            }
        }
    }

    const activeSet=new Set(activeIds)
    const seenIds=(tracker?.questionIds||[]).map(id=>String(id)).filter(id=>activeSet.has(id))
    const seenSet=new Set(seenIds)
    const unseenIds=activeIds.filter(id=>!seenSet.has(id))

    let pickedIds
    let nextSeenIds
    let nextCycle=tracker?.cycle||0

    if(activeIds.length<=QUIZ_QUESTIONS_PER_SESSION){
        // Small bank: serve every active question once, no duplicates.
        pickedIds=shuffle(activeIds)
        nextSeenIds=pickedIds
    }else if(unseenIds.length>=QUIZ_QUESTIONS_PER_SESSION){
        pickedIds=shuffle(unseenIds).slice(0,QUIZ_QUESTIONS_PER_SESSION)
        nextSeenIds=[...seenIds,...pickedIds]
    }else{
        // Fewer than 10 unseen remain: finish them and start a fresh cycle.
        const remainingUnseen=shuffle(unseenIds)
        const fillPool=activeIds.filter(id=>!remainingUnseen.includes(id))
        const fills=shuffle(fillPool).slice(0,QUIZ_QUESTIONS_PER_SESSION-remainingUnseen.length)
        pickedIds=[...remainingUnseen,...fills]
        nextSeenIds=pickedIds
        nextCycle+=1
    }

    await QuizSeenQuestion.updateOne(
        {childId,category},
        {$set:{questionIds:nextSeenIds,cycle:nextCycle}},
        {upsert:true}
    )

    return pickedIds
}

export const getQuizQuestions=async (req,res)=>{
    try {
        const {category}=req.params
        const activeQuestions=await QuizQuestion.find(visibilityForChild(req.userId, {category})).lean()
        if(activeQuestions.length===0){
            return res.status(200).json({sessionId:null,category,questions:[]})
        }

        const byId=new Map(activeQuestions.map(q=>[String(q._id),q]))
        const pickedIds=await pickQuizQuestionIds(req.userId,category,activeQuestions.map(q=>String(q._id)))
        const questions=pickedIds.map(id=>byId.get(id)).filter(Boolean)

        const sessionId=crypto.randomUUID()
        await QuizResult.create({
            userId:req.userId,
            gameType:"quiz",
            category,
            score:0,
            totalQuestions:questions.length,
            starsEarned:0,
            status:"PENDING",
            sessionId,
            serverPayload:{answers:questions.map(q=>q.correctAnswer)},
            completedAt:new Date()
        })

        const safe=questions.map(q=>({_id:q._id,question:q.question,options:q.options,category:q.category,difficulty:q.difficulty,image:q.image,source:contentSource(q),fromParent:q.ownerType==="PARENT"}))
        return res.status(200).json({sessionId,category,questions:safe})
    } catch (error) {
        return res.status(500).json({message:`get quiz error ${error}`})
    }
}

export const submitQuizResult=async (req,res)=>{
    try {
        const {sessionId,answers}=req.body
        if(!sessionId){
            return res.status(400).json({message:"sessionId is required"})
        }

        const session=await QuizResult.findOne({sessionId,userId:req.userId,gameType:"quiz"})
        if(!session){
            return res.status(404).json({message:"quiz session not found"})
        }
        if(session.status!=="PENDING"){
            return res.status(409).json({message:"this quiz has already been submitted"})
        }
        if(Date.now()-new Date(session.completedAt).getTime()>QUIZ_SESSION_TTL_MS){
            session.status="COMPLETED"
            session.serverPayload=null
            await session.save()
            return res.status(410).json({message:"quiz session expired"})
        }

        const correct=Array.isArray(session.serverPayload?.answers)?session.serverPayload.answers:[]
        const given=Array.isArray(answers)?answers:[]
        let score=0
        const results=[]
        for(let i=0;i<correct.length;i++){
            const ok=Number(given[i])===Number(correct[i])
            results.push(ok)
            if(ok) score++
        }

        const starsEarned=score*2

        session.score=score
        session.totalQuestions=correct.length
        session.starsEarned=starsEarned
        session.status="COMPLETED"
        session.serverPayload=null
        session.completedAt=new Date()
        await session.save()

        const totalStars=await awardStars(req.userId,starsEarned)

        let assignment=null
        if(session.assignmentId){
            const progress=await recordAssignmentProgress({
                assignmentId:session.assignmentId,
                childId:req.userId,
                score,
                total:correct.length,
                requireTarget:false
            })
            if(progress.found){
                assignment={
                    completed:Boolean(progress.completed),
                    alreadyDone:Boolean(progress.alreadyDone),
                    starsAwarded:Boolean(progress.eligible),
                    starReward:Number(progress.assignment?.starReward||0),
                    totalStars:progress.totalStars
                }
            }
        }

        return res.status(200).json({correctCount:score,totalQuestions:correct.length,starsEarned,totalStars,results,assignment})
    } catch (error) {
        return res.status(500).json({message:`submit quiz error ${error}`})
    }
}

export const startGameSession=async (req,res)=>{
    try {
        const difficulty=normalizeDifficulty(req.query.difficulty)
        const payload=await startGame(req.params.gameType,req.userId,difficulty)
        return res.status(200).json(payload)
    } catch (error) {
        return res.status(error.status||500).json({message:error.status?error.message:`start game error ${error}`})
    }
}

export const submitGameSession=async (req,res)=>{
    try {
        const {sessionId,answers}=req.body
        const payload=await submitGame(req.params.gameType,req.userId,sessionId,answers)

        if(payload.assignmentId){
            const progress=await recordAssignmentProgress({
                assignmentId:payload.assignmentId,
                childId:req.userId,
                score:payload.correctCount,
                total:payload.totalQuestions,
                requireTarget:true
            })
            if(progress.found){
                payload.assignment={
                    completed:Boolean(progress.completed),
                    alreadyDone:Boolean(progress.alreadyDone),
                    eligible:progress.eligible!==false,
                    starsAwarded:Boolean(progress.eligible),
                    starReward:Number(progress.assignment?.starReward||0),
                    targetScore:progress.assignment?.targetScore??0,
                    totalStars:progress.totalStars
                }
            }
        }

        return res.status(200).json(payload)
    } catch (error) {
        return res.status(error.status||500).json({message:error.status?error.message:`submit game error ${error}`})
    }
}

// ==================== Parent assignments ====================

export const getMyAssignments=async (req,res)=>{
    try {
        const assignments=await getChildAssignments(req.userId)
        return res.status(200).json({assignments})
    } catch (error) {
        return res.status(500).json({message:`assignments error ${error}`})
    }
}

export const getMyAssignment=async (req,res)=>{
    try {
        if(!mongoose.Types.ObjectId.isValid(String(req.params.id||""))){
            return res.status(404).json({message:"assignment not found"})
        }
        const assignment=await getChildAssignment(req.params.id,req.userId)
        if(!assignment){
            return res.status(404).json({message:"assignment not found"})
        }
        return res.status(200).json({assignment})
    } catch (error) {
        return res.status(500).json({message:`assignment error ${error}`})
    }
}

export const startMyAssignment=async (req,res)=>{
    try {
        if(!mongoose.Types.ObjectId.isValid(String(req.params.id||""))){
            return res.status(404).json({message:"assignment not found"})
        }
        const assignment=await findChildAssignment(req.params.id,req.userId)
        if(!assignment){
            return res.status(404).json({message:"assignment not found"})
        }

        const completion=findChildCompletion(assignment,req.userId)
        const status=assignmentStatusFor(assignment,completion)
        if(status==="DONE"){
            return res.status(200).json({mode:"done",assignmentId:String(assignment._id),status})
        }
        if(assignment.type==="free"){
            return res.status(400).json({message:"Mark this task done when you finish it"})
        }
        if(assignment.type==="story"){
            if(!assignment.storyId){
                return res.status(400).json({message:"Assignment content is no longer available"})
            }
            // If the child already finished this story before the assignment was
            // created, the reading requirement is already met. Complete it now so
            // the bonus is awarded once instead of leaving the task stuck.
            const profile=await KidsProfile.findOne({userId:req.userId}).select("completedStories").lean()
            const alreadyRead=(profile?.completedStories||[]).some(id=>String(id)===String(assignment.storyId))
            if(alreadyRead){
                const progress=await recordAssignmentProgress({
                    assignmentId:assignment._id,
                    childId:req.userId,
                    score:1,
                    total:1,
                    requireTarget:false
                })
                if(progress.found&&(progress.completed||progress.alreadyDone)){
                    return res.status(200).json({mode:"done",assignmentId:String(assignment._id),status:"DONE"})
                }
            }
            return res.status(200).json({mode:"story",assignmentId:String(assignment._id),storyId:String(assignment.storyId)})
        }
        if(assignment.type==="game"){
            if(!assignment.gameType){
                return res.status(400).json({message:"Assignment content is no longer available"})
            }
            const payload=await startGame(assignment.gameType,req.userId,null,assignment._id)
            return res.status(200).json({...payload,mode:"game",assignmentId:String(assignment._id)})
        }

        const payload=await startQuizAssignment(assignment,req.userId)
        return res.status(200).json(payload)
    } catch (error) {
        return res.status(error.status||500).json({message:error.status?error.message:`assignment start error ${error}`})
    }
}

export const completeFreeAssignment=async (req,res)=>{
    try {
        if(!mongoose.Types.ObjectId.isValid(String(req.params.id||""))){
            return res.status(404).json({message:"assignment not found"})
        }
        const result=await markFreeTaskAwaitingParent(req.params.id,req.userId)
        if(!result.found){
            return res.status(404).json({message:"assignment not found"})
        }
        if(result.alreadyDone){
            return res.status(200).json({message:"already done",status:"DONE"})
        }
        return res.status(200).json({message:"Waiting for your parent to confirm",status:"AWAITING_PARENT"})
    } catch (error) {
        return res.status(500).json({message:`assignment error ${error}`})
    }
}

export const saveDrawing=async (req,res)=>{
    try {
        let drawingUrl;
        if(req.file){
            drawingUrl=await uploadOnCloudinary(req.file.path)
        }
        if(!drawingUrl){
            return res.status(400).json({message:"drawing image is required"})
        }

        let profile=await KidsProfile.findOne({userId:req.userId})
        if(!profile){
            profile=await KidsProfile.create({userId:req.userId})
        }

        profile.drawings.push({url:drawingUrl})
        profile.stars+=2
        await profile.save()

        await updateBadges(req.userId,profile.stars)

        return res.status(200).json({message:"drawing saved",url:drawingUrl,totalStars:profile.stars})
    } catch (error) {
        return res.status(500).json({message:`save drawing error ${error}`})
    }
}

export const getKidsProfile=async (req,res)=>{
    try {
        let profile=await KidsProfile.findOne({userId:req.userId})
        if(!profile){
            profile=await KidsProfile.create({userId:req.userId})
        }

        let reward=await RewardProfile.findOne({userId:req.userId})
        if(!reward){
            reward=await RewardProfile.create({userId:req.userId,currentBadge:"newcomer",totalStars:profile.stars})
        }

        return res.status(200).json({
            stars:profile.stars,
            badges:profile.badges,
            completedStories:profile.completedStories.length,
            completedQuizzes:profile.completedQuizzes.length,
            drawings:profile.drawings.length,
            currentBadge:reward.currentBadge,
            badgeThresholds:BADGE_THRESHOLDS
        })
    } catch (error) {
        return res.status(500).json({message:`get profile error ${error}`})
    }
}

export const sendChat=async (req,res)=>{
    try {
        const {message}=req.body
        if(!message||!message.trim()){
            return res.status(400).json({message:"message is required"})
        }

        if(message.length>500){
            return res.status(400).json({message:"message too long (max 500 characters)"})
        }

        const userFilter=filterUserInput(message)
        if(!userFilter.safe){
            await ChatMessage.create({childId:req.userId,role:"user",text:message,flagged:true,flagReason:userFilter.reason})
            return res.status(200).json({
                reply:"I can't chat about that, but I'd love to talk about your favorite animal or help with homework! What sounds fun?",
                flagged:true
            })
        }

        const user=await User.findById(req.userId).select("dateOfBirth name")
        const childAge=user?.dateOfBirth?Math.floor((Date.now()-new Date(user.dateOfBirth).getTime())/(365.25*24*60*60*1000)):null

        const recentMessages=await ChatMessage.find({childId:req.userId})
            .sort({createdAt:-1})
            .limit(10)
            .select("role text")
            .lean()

        const conversationHistory=[...recentMessages.reverse().map(m=>({role:m.role,text:m.text})),{role:"user",text:message}]

        const systemPrompt=buildSystemPrompt(childAge)
        const messages=[{role:"user",text:systemPrompt+"\n\n---\n\nChat history and current message:"},...conversationHistory]

        let reply
        try{
            const geminiResult=await callGemini(messages)
            reply=geminiResult.text

            if(geminiResult.flagged){
                await ChatMessage.create({childId:req.userId,role:"user",text:message,flagged:true,flagReason:"Gemini blocked response"})
                return res.status(200).json({reply,flagged:true})
            }
        }catch(error){
            reply="Oops, I'm having trouble thinking right now. Let's try again in a moment! What would you like to talk about?"
        }

        const outputFilter=postFilter(reply)
        let flagged=false
        let flagReason=null

        if(!outputFilter.safe){
            flagged=true
            flagReason=outputFilter.reason
            reply="I can't chat about that, but I'd love to talk about your favorite animal or help with homework! What sounds fun?"
        }

        await ChatMessage.create({childId:req.userId,role:"user",text:message,flagged:false})
        await ChatMessage.create({childId:req.userId,role:"assistant",text:reply,flagged,flagReason})

        return res.status(200).json({reply,flagged})
    } catch (error) {
        return res.status(500).json({message:`chat error ${error}`})
    }
}

export const getChatHistory=async (req,res)=>{
    try {
        const page=parseInt(req.query.page)||1
        const limit=20
        const skip=(page-1)*limit

        const messages=await ChatMessage.find({childId:req.userId})
            .sort({createdAt:-1})
            .skip(skip)
            .limit(limit)
            .select("role text flagged createdAt")
            .lean()

        const total=await ChatMessage.countDocuments({childId:req.userId})

        return res.status(200).json({
            messages:messages.reverse(),
            page,
            totalPages:Math.ceil(total/limit),
            total
        })
    } catch (error) {
        return res.status(500).json({message:`get chat history error ${error}`})
    }
}
