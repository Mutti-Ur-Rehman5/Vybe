import crypto from "crypto"
import QuizResult from "../models/quizResult.model.js"
import AnimalGame from "../models/animalGame.model.js"
import TrueFalseQuestion from "../models/trueFalseQuestion.model.js"
import WordScramble from "../models/wordScramble.model.js"
import OddOneOut from "../models/oddOneOut.model.js"
import PatternFinder from "../models/patternFinder.model.js"
import MemoryMatch from "../models/memoryMatch.model.js"
import { awardStars } from "./rewards.service.js"
import { visibilityForChild } from "../models/contentOwnership.js"

export const MAX_STAR_PLAYS_PER_GAME_PER_DAY=10
export const GAME_ROUNDS=5
const SESSION_TTL_MS=60*60*1000
const STARS_PER_CORRECT=2

// Public metadata for the 7 mini-games (quiz is separate but shares the collection).
export const GAME_TYPES={
    "animal":{label:"Guess the Animal",icon:"🐾",tint:"green"},
    "truefalse":{label:"True or False",icon:"❓",tint:"blue"},
    "word-scramble":{label:"Word Scramble",icon:"🔤",tint:"orange"},
    "quick-math":{label:"Quick Math",icon:"🔢",tint:"amber"},
    "odd-one-out":{label:"Odd One Out",icon:"🔍",tint:"pink"},
    "pattern-finder":{label:"Pattern Finder",icon:"🔮",tint:"emerald"},
    "memory-match":{label:"Memory Match",icon:"🃏",tint:"purple"}
}

// ==================== Fallback content (used only when the DB collection is empty) ====================

const ANIMALS_FALLBACK=[
    {name:"Dog",emoji:"🐕",fact:"Dogs can smell 10,000 times better than humans!"},
    {name:"Cat",emoji:"🐱",fact:"Cats sleep for 12-16 hours a day!"},
    {name:"Elephant",emoji:"🐘",fact:"Elephants are the largest land animals!"},
    {name:"Giraffe",emoji:"🦒",fact:"Giraffes have tongues that are 18 inches long!"},
    {name:"Penguin",emoji:"🐧",fact:"Penguins can hold their breath for 20 minutes!"},
    {name:"Dolphin",emoji:"🐬",fact:"Dolphins sleep with one eye open!"},
    {name:"Lion",emoji:"🦁",fact:"A lion's roar can be heard from 5 miles away!"},
    {name:"Tiger",emoji:"🐅",fact:"Tigers have striped skin, not just striped fur!"},
    {name:"Bear",emoji:"🐻",fact:"Bears can run as fast as a horse!"},
    {name:"Monkey",emoji:"🐒",fact:"Monkeys can understand basic math!"},
    {name:"Rabbit",emoji:"🐰",fact:"Rabbits can jump up to 3 feet high!"},
    {name:"Owl",emoji:"🦉",fact:"Owls can turn their heads almost all the way around!"},
    {name:"Fox",emoji:"🦊",fact:"Foxes use the Earth's magnetic field to hunt!"},
    {name:"Frog",emoji:"🐸",fact:"Frogs absorb water through their skin!"},
    {name:"Turtle",emoji:"🐢",fact:"Some turtles can live over 100 years!"},
    {name:"Fish",emoji:"🐟",fact:"Fish can feel pain and get stressed!"},
    {name:"Horse",emoji:"🐴",fact:"Horses can sleep standing up!"},
    {name:"Cow",emoji:"🐮",fact:"Cows have best friends and get stressed when separated!"},
    {name:"Pig",emoji:"🐷",fact:"Pigs are smarter than dogs!"},
    {name:"Chicken",emoji:"🐔",fact:"Chickens can dream while they sleep!"}
]

const TRUE_FALSE_FALLBACK=[
    {statement:"The Earth is the third planet from the Sun",isTrue:true},
    {statement:"Water boils at 100 degrees Celsius",isTrue:true},
    {statement:"Cats are mammals",isTrue:true},
    {statement:"The Sun is a star",isTrue:true},
    {statement:"Fish can live on land",isTrue:false},
    {statement:"Lightning is faster than thunder",isTrue:true},
    {statement:"Spiders are insects",isTrue:false},
    {statement:"The Moon produces its own light",isTrue:false},
    {statement:"Humans have 206 bones",isTrue:true},
    {statement:"Bats are blind",isTrue:false},
    {statement:"Diamonds are made of carbon",isTrue:true},
    {statement:"Sound travels faster than light",isTrue:false},
    {statement:"Penguins can fly",isTrue:false},
    {statement:"The human heart has 4 chambers",isTrue:true},
    {statement:"Bananas grow on trees",isTrue:false},
    {statement:"Octopuses have 3 hearts",isTrue:true},
    {statement:"Ice is denser than water",isTrue:false},
    {statement:"The Great Wall of China is visible from space",isTrue:false},
    {statement:"Honey never spoils",isTrue:true},
    {statement:"Sharks are mammals",isTrue:false}
]

const WORDS_FALLBACK=[
    {word:"CAT",hint:"🐱",category:"animals",difficulty:"easy"},
    {word:"DOG",hint:"🐶",category:"animals",difficulty:"easy"},
    {word:"SUN",hint:"☀️",category:"nature",difficulty:"easy"},
    {word:"BOOK",hint:"📖",category:"school",difficulty:"easy"},
    {word:"TREE",hint:"🌳",category:"nature",difficulty:"easy"},
    {word:"FISH",hint:"🐟",category:"animals",difficulty:"easy"},
    {word:"STAR",hint:"⭐",category:"nature",difficulty:"easy"},
    {word:"MOON",hint:"🌙",category:"nature",difficulty:"easy"},
    {word:"RAIN",hint:"🌧️",category:"nature",difficulty:"easy"},
    {word:"APPLE",hint:"🍎",category:"food",difficulty:"easy"}
]

const ODD_FALLBACK=[
    {items:["🍎","🍌","🍇","🚗"],oddIndex:3,explanation:"A car is not a fruit.",category:"food",difficulty:"easy"},
    {items:["🐕","🐱","🐟","🌳"],oddIndex:3,explanation:"A tree is not an animal.",category:"animals",difficulty:"easy"},
    {items:["🔴","🔵","🟡","🐸"],oddIndex:3,explanation:"A frog is not a colour.",category:"colors",difficulty:"easy"},
    {items:["2","4","6","9"],oddIndex:3,explanation:"9 is odd, the rest are even.",category:"math",difficulty:"medium"},
    {items:["✏️","📕","🖍️","🍕"],oddIndex:3,explanation:"Pizza is not a school item.",category:"school",difficulty:"easy"}
]

const PATTERN_FALLBACK=[
    {sequence:["🔴","🔵","🔴","🔵"],answer:"🔴",options:["🔴","🔵","🟢"],category:"colors",difficulty:"easy"},
    {sequence:["⭐","🌙","⭐","🌙"],answer:"⭐",options:["🌙","⭐","☀️"],category:"nature",difficulty:"easy"},
    {sequence:["1","2","3","4"],answer:"5",options:["5","6","3"],category:"math",difficulty:"easy"},
    {sequence:["🐶","🐶","🐱","🐱","🐶"],answer:"🐶",options:["🐱","🐶","🐟"],category:"animals",difficulty:"medium"},
    {sequence:["🟥","🟧","🟨","🟧"],answer:"🟥",options:["🟥","🟨","🟩"],category:"colors",difficulty:"medium"}
]

const MEMORY_FALLBACK=[
    {name:"Fruits",cards:["🍎","🍌","🍇","🍉"],category:"food",difficulty:"easy"},
    {name:"Animals",cards:["🐶","🐱","🐼","🦊"],category:"animals",difficulty:"easy"},
    {name:"Weather",cards:["☀️","🌧️","❄️","🌈"],category:"nature",difficulty:"easy"}
]

// ==================== Helpers ====================

const shuffle=(arr)=>{
    const out=[...arr]
    for(let i=out.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1))
        ;[out[i],out[j]]=[out[j],out[i]]
    }
    return out
}

const sampleN=(arr,n)=>{
    if(arr.length===0) return []
    if(arr.length<=n) return shuffle(arr)
    return shuffle(arr).slice(0,n)
}

const scrambleWord=(word)=>{
    const target=word.toUpperCase()
    const letters=target.split("")
    let out=target
    let tries=0
    do{
        out=shuffle(letters).join("")
        tries++
    }while(out===target&&tries<12)
    return out
}

const mathOptions=(answer,count=4)=>{
    const set=new Set([answer])
    let guard=0
    while(set.size<count&&guard<50){
        const delta=(Math.floor(Math.random()*9)+1)*(Math.random()<0.5?-1:1)
        const cand=answer+delta
        if(cand>=0) set.add(cand)
        guard++
    }
    return shuffle([...set]).map(String)
}

export const normalizeDifficulty=(value)=>{
    return ["easy","medium","hard"].includes(value)?value:null
}

// ==================== Content builders ====================

const buildAnimal=async (difficulty,childId)=>{
    let pool=await AnimalGame.find(visibilityForChild(childId)).select("name emoji fact ownerType").lean()
    if(pool.length<4) pool=ANIMALS_FALLBACK
    const rounds=sampleN(pool,GAME_ROUNDS)
    const allNames=pool.map(a=>a.name)
    const answers=[]
    const publicRounds=rounds.map((a)=>{
        answers.push(a.name)
        const distractors=sampleN(allNames.filter(n=>n!==a.name),3)
        const options=shuffle([a.name,...distractors])
        return {emoji:a.emoji,options,source:a.ownerType==="PARENT"?"PARENT":"ADMIN",fromParent:a.ownerType==="PARENT"}
    })
    return {rounds:publicRounds,answers,total:publicRounds.length,reviews:rounds.map(a=>a.fact)}
}

const buildTrueFalse=async (difficulty,childId)=>{
    let pool=await TrueFalseQuestion.find(visibilityForChild(childId)).select("statement isTrue ownerType").lean()
    if(pool.length<4) pool=TRUE_FALSE_FALLBACK
    const rounds=sampleN(pool,GAME_ROUNDS)
    const answers=rounds.map(r=>r.isTrue)
    return {rounds:rounds.map(r=>({statement:r.statement,source:r.ownerType==="PARENT"?"PARENT":"ADMIN",fromParent:r.ownerType==="PARENT"})),answers,total:rounds.length}
}

const buildWordScramble=async (difficulty,childId)=>{
    let pool=await WordScramble.find(visibilityForChild(childId)).select("word hint difficulty ownerType").lean()
    if(difficulty) pool=pool.filter(w=>w.difficulty===difficulty)
    if(pool.length<3) pool=WORDS_FALLBACK
    const rounds=sampleN(pool,GAME_ROUNDS)
    const answers=rounds.map(r=>r.word.toUpperCase())
    return {
        rounds:rounds.map(r=>({scrambled:scrambleWord(r.word),hint:r.hint||"",length:r.word.length,source:r.ownerType==="PARENT"?"PARENT":"ADMIN",fromParent:r.ownerType==="PARENT"})),
        answers,
        total:rounds.length
    }
}

const buildQuickMath=async (difficulty)=>{
    const level=difficulty||"easy"
    const rounds=[]
    const answers=[]
    for(let i=0;i<GAME_ROUNDS;i++){
        let a,b,answer,op
        if(level==="hard"){
            op=sampleN(["+","-","×"],1)[0]
            a=Math.floor(Math.random()*12)+2
            b=Math.floor(Math.random()*12)+2
        }else if(level==="medium"){
            op=sampleN(["+","-","×"],1)[0]
            a=Math.floor(Math.random()*9)+1
            b=Math.floor(Math.random()*9)+1
        }else{
            op=sampleN(["+","-"],1)[0]
            a=Math.floor(Math.random()*9)+1
            b=Math.floor(Math.random()*9)+1
        }
        if(op==="+" ) answer=a+b
        else if(op==="-"){ if(b>a) [a,b]=[b,a]; answer=a-b }
        else answer=a*b
        answers.push(answer)
        rounds.push({question:`${a} ${op} ${b}`,options:mathOptions(answer),source:"ADMIN",fromParent:false})
    }
    return {rounds,answers,total:rounds.length}
}

const buildOddOneOut=async (difficulty,childId)=>{
    let pool=await OddOneOut.find(visibilityForChild(childId)).select("items oddIndex explanation difficulty ownerType").lean()
    if(difficulty) pool=pool.filter(o=>o.difficulty===difficulty)
    if(pool.length<3) pool=ODD_FALLBACK
    const picked=sampleN(pool,GAME_ROUNDS)
    const answers=[]
    const rounds=picked.map((o)=>{
        const oddItem=o.items[o.oddIndex]
        const shuffled=shuffle(o.items)
        answers.push(shuffled.indexOf(oddItem))
        return {items:shuffled,source:o.ownerType==="PARENT"?"PARENT":"ADMIN",fromParent:o.ownerType==="PARENT"}
    })
    return {rounds,answers,total:rounds.length,reviews:picked.map(o=>o.explanation)}
}

const buildPatternFinder=async (difficulty,childId)=>{
    let pool=await PatternFinder.find(visibilityForChild(childId)).select("sequence answer options difficulty ownerType").lean()
    if(difficulty) pool=pool.filter(p=>p.difficulty===difficulty)
    if(pool.length<3) pool=PATTERN_FALLBACK
    const picked=sampleN(pool,GAME_ROUNDS)
    const answers=picked.map(p=>p.answer)
    return {
        rounds:picked.map(p=>({sequence:p.sequence,options:shuffle(p.options),source:p.ownerType==="PARENT"?"PARENT":"ADMIN",fromParent:p.ownerType==="PARENT"})),
        answers,
        total:picked.length
    }
}

const buildMemoryMatch=async (difficulty,childId)=>{
    let pool=await MemoryMatch.find(visibilityForChild(childId)).select("name cards difficulty ownerType").lean()
    if(difficulty) pool=pool.filter(m=>m.difficulty===difficulty)
    if(pool.length===0) pool=MEMORY_FALLBACK
    const picked=sampleN(pool,1)[0]
    const board=shuffle(picked.cards.flatMap(c=>[c,c]))
    const pairCount=picked.cards.length
    return {
        rounds:[{pairCount,cards:board.length,source:picked.ownerType==="PARENT"?"PARENT":"ADMIN",fromParent:picked.ownerType==="PARENT"}],
        board,
        answers:null,
        total:pairCount
    }
}

const BUILDERS={
    "animal":buildAnimal,
    "truefalse":buildTrueFalse,
    "word-scramble":buildWordScramble,
    "quick-math":buildQuickMath,
    "odd-one-out":buildOddOneOut,
    "pattern-finder":buildPatternFinder,
    "memory-match":buildMemoryMatch
}

export const isGameType=(gameType)=>Object.prototype.hasOwnProperty.call(BUILDERS,gameType)

// ==================== Grading ====================

const norm=(v)=>String(v??"").trim().toUpperCase()

const gradeSimple=(gameType,payload,answers)=>{
    const correct=Array.isArray(payload?.answers)?payload.answers:[]
    const given=Array.isArray(answers)?answers:[]
    let score=0
    const results=[]
    for(let i=0;i<correct.length;i++){
        const expected=correct[i]
        const got=given[i]
        let ok=false
        if(gameType==="truefalse"){
            ok=(got===true||got==="true")===(expected===true)
        }else if(gameType==="quick-math"||gameType==="odd-one-out"){
            ok=Number(got)===Number(expected)
        }else if(gameType==="animal"||gameType==="pattern-finder"){
            ok=norm(got)===norm(expected)
        }else{
            ok=norm(got)===norm(expected)
        }
        results.push(ok)
        if(ok) score++
    }
    return {score,total:correct.length,results}
}

const gradeMemory=(payload,answers)=>{
    const board=Array.isArray(payload?.board)?payload.board:[]
    const total=Math.floor(board.length/2)
    const pairs=Array.isArray(answers)?answers:[]
    const seen=new Set()
    let score=0
    const results=[]
    for(const pair of pairs){
        if(score>=total) break
        if(!Array.isArray(pair)||pair.length!==2) continue
        const i=Number(pair[0])
        const j=Number(pair[1])
        if(!Number.isInteger(i)||!Number.isInteger(j)) continue
        if(i===j||i<0||j<0||i>=board.length||j>=board.length) continue
        if(seen.has(i)||seen.has(j)) continue
        if(board[i]!==board[j]) continue
        seen.add(i)
        seen.add(j)
        score++
        results.push(true)
    }
    return {score,total,results}
}

const grade=async (gameType,payload,answers)=>{
    if(gameType==="memory-match") return gradeMemory(payload,answers)
    return gradeSimple(gameType,payload,answers)
}

// ==================== Session lifecycle ====================

const startOfToday=()=>{
    const d=new Date()
    d.setHours(0,0,0,0)
    return d
}

export const startGame=async (gameType,userId,difficulty,assignmentId=null)=>{
    const builder=BUILDERS[gameType]
    if(!builder){
        const err=new Error("unknown game type")
        err.status=404
        throw err
    }

    const content=await builder(difficulty||null,userId)
    const sessionId=crypto.randomUUID()

    await QuizResult.create({
        userId,
        gameType,
        category:gameType,
        score:0,
        totalQuestions:content.total,
        starsEarned:0,
        status:"PENDING",
        sessionId,
        assignmentId:assignmentId||null,
        serverPayload:{answers:content.answers,board:content.board||null,reviews:content.reviews||null},
        completedAt:new Date()
    })

    return {
        sessionId,
        gameType,
        label:GAME_TYPES[gameType]?.label||gameType,
        totalRounds:content.total,
        rounds:content.rounds,
        board:content.board||null,
        assignmentId:assignmentId||null
    }
}

export const submitGame=async (gameType,userId,sessionId,answers)=>{
    if(!sessionId){
        const err=new Error("sessionId is required")
        err.status=400
        throw err
    }

    const session=await QuizResult.findOne({sessionId,userId,gameType})
    if(!session){
        const err=new Error("game session not found")
        err.status=404
        throw err
    }
    if(session.status!=="PENDING"){
        const err=new Error("this game session has already been submitted")
        err.status=409
        throw err
    }
    if(Date.now()-new Date(session.completedAt).getTime()>SESSION_TTL_MS){
        session.status="COMPLETED"
        session.serverPayload=null
        await session.save()
        const err=new Error("game session expired")
        err.status=410
        throw err
    }

    const {score,total,results}=await grade(gameType,session.serverPayload,answers)
    const reviews=session.serverPayload?.reviews||null

    const playsToday=await QuizResult.countDocuments({
        userId,
        gameType,
        status:"COMPLETED",
        completedAt:{$gte:startOfToday()}
    })
    const capped=playsToday>=MAX_STAR_PLAYS_PER_GAME_PER_DAY
    const starsEarned=capped?0:score*STARS_PER_CORRECT

    session.score=score
    session.totalQuestions=total
    session.starsEarned=starsEarned
    session.status="COMPLETED"
    session.serverPayload=null
    session.details={capped,playsToday:playsToday+1}
    session.completedAt=new Date()
    await session.save()

    const totalStars=await awardStars(userId,starsEarned)

    return {
        gameType,
        correctCount:score,
        totalQuestions:total,
        starsEarned,
        totalStars,
        capped,
        assignmentId:session.assignmentId?String(session.assignmentId):null,
        results:results||[],
        reviews
    }
}
