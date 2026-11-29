import mongoose from "mongoose"
import dotenv from "dotenv"
import AnimalGame from "../models/animalGame.model.js"
import TrueFalseQuestion from "../models/trueFalseQuestion.model.js"
import WordScramble from "../models/wordScramble.model.js"
import OddOneOut from "../models/oddOneOut.model.js"
import PatternFinder from "../models/patternFinder.model.js"
import MemoryMatch from "../models/memoryMatch.model.js"

dotenv.config()

const ANIMALS=[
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

const TRUE_FALSE=[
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

// [word, hint emoji, category, difficulty]
const WORDS=[
    ["CAT","🐱","animals","easy"],["DOG","🐶","animals","easy"],["SUN","☀️","nature","easy"],
    ["BOOK","📖","school","easy"],["TREE","🌳","nature","easy"],["FISH","🐟","animals","easy"],
    ["STAR","⭐","nature","easy"],["MOON","🌙","nature","easy"],["RAIN","🌧️","nature","easy"],
    ["APPLE","🍎","food","easy"],["MILK","🥛","food","easy"],["FROG","🐸","animals","easy"],
    ["BIRD","🐦","animals","easy"],["HOME","🏠","school","easy"],["BALL","⚽","school","easy"],
    ["CAKE","🍰","food","easy"],["LION","🦁","animals","easy"],["BOAT","⛵","school","easy"],
    ["NOSE","👃","school","easy"],["HAND","✋","school","easy"],["SNOW","❄️","nature","easy"],
    ["KITE","🪁","school","easy"],["ROSE","🌹","nature","easy"],["CLOUD","☁️","nature","easy"],
    ["TRAIN","🚆","school","medium"],["PHONE","📱","school","medium"],["PLANET","🪐","science","medium"],
    ["TIGER","🐯","animals","medium"],["BANANA","🍌","food","medium"],["ORANGE","🍊","food","medium"],
    ["PENCIL","✏️","school","medium"],["ROCKET","🚀","science","medium"],["FLOWER","🌸","nature","medium"],
    ["GARDEN","🌷","nature","medium"],["BRIDGE","🌉","school","hard"],["CASTLE","🏰","school","hard"],
    ["DRAGON","🐉","stories","hard"],["SUMMER","🌞","nature","easy"],["WINTER","⛄","nature","medium"]
]

// [items[4], oddIndex, explanation, category, difficulty]
const ODD=[
    [["🍎","🍌","🍇","🚗"],3,"A car is not a fruit.","food","easy"],
    [["🐕","🐱","🐟","🌳"],3,"A tree is not an animal.","animals","easy"],
    [["🔴","🔵","🟡","🐸"],3,"A frog is not a colour.","colors","easy"],
    [["2","4","6","9"],3,"9 is odd; the rest are even.","math","medium"],
    [["✏️","📕","🖍️","🍕"],3,"Pizza is not a school item.","school","easy"],
    [["🚗","🚌","🚲","🐦"],3,"A bird is not a vehicle.","school","easy"],
    [["👕","👖","🧦","🍔"],3,"A burger is not clothing.","food","easy"],
    [["🌧️","❄️","☀️","🪑"],3,"A chair is not weather.","nature","medium"],
    [["🐘","🦁","🐯","🌸"],3,"A flower is not an animal.","animals","easy"],
    [["🍕","🍔","🍟","📘"],3,"A book is not food.","food","easy"],
    [["⚽","🏀","🎾","🖌️"],3,"A paintbrush is not a ball.","school","medium"],
    [["🥛","💧","🧃","🥪"],3,"A sandwich is not a drink.","food","easy"],
    [["🐝","🦋","🐜","🪨"],3,"A rock is not an insect.","nature","easy"],
    [["🎈","🎁","🎉","🧦"],3,"A sock is not a party item.","general","medium"],
    [["1","3","5","8"],3,"8 is even; the rest are odd.","math","hard"],
    [["🍓","🍒","🍑","🥕"],3,"A carrot is a vegetable.","food","easy"],
    [["🚀","✈️","🚁","🐢"],3,"A turtle does not fly.","animals","medium"],
    [["📱","💻","🖥️","🍩"],3,"A donut is not a device.","school","easy"],
    [["🌳","🌷","🌼","🦴"],3,"A bone is not a plant.","nature","easy"],
    [["🐧","🐻‍❄️","🦭","🐫"],3,"A camel does not live in the cold.","animals","hard"],
    [["🎸","🎹","🥁","🍎"],3,"An apple is not an instrument.","general","easy"],
    [["👟","👞","👡","🧢"],3,"A cap is not footwear.","school","easy"],
    [["🌙","⭐","☁️","🔥"],3,"Fire is not in the sky.","nature","medium"],
    [["🍇","🍋","🍊","🧅"],3,"An onion is a vegetable.","food","medium"],
    [["🐬","🐳","🦈","🐿️"],3,"A squirrel does not live in water.","animals","medium"],
    [["👁️","👂","👃","🦶"],3,"A foot is not on your face.","school","easy"],
    [["🍞","🧀","🥚","🪵"],3,"Wood is not food.","food","medium"],
    [["🐮","🐷","🐑","🦒"],3,"A giraffe does not live on a farm.","animals","easy"]
]

// [sequence, answer, options[3], category, difficulty]
const PATTERN=[
    [["🔴","🔵","🔴","🔵"],"🔴",["🔴","🔵","🟢"],"colors","easy"],
    [["⭐","🌙","⭐","🌙"],"⭐",["🌙","⭐","☀️"],"nature","easy"],
    [["1","2","3","4"],"5",["5","6","3"],"math","easy"],
    [["🐶","🐶","🐱","🐱","🐶"],"🐶",["🐱","🐶","🐟"],"animals","medium"],
    [["🟥","🟧","🟨","🟧"],"🟥",["🟥","🟨","🟩"],"colors","medium"],
    [["A","B","C","D"],"E",["E","F","G"],"school","easy"],
    [["🍎","🍌","🍎","🍌"],"🍎",["🍌","🍎","🍇"],"food","easy"],
    [["⬆️","⬇️","⬆️","⬇️"],"⬆️",["⬇️","⬆️","➡️"],"general","easy"],
    [["2","4","6","8"],"10",["10","9","12"],"math","medium"],
    [["🐟","🐟","🐠","🐟","🐟"],"🐠",["🐟","🐠","🐬"],"animals","medium"],
    [["☀️","🌙","☀️","🌙"],"☀️",["🌙","☀️","⭐"],"nature","easy"],
    [["🔺","🔻","🔺","🔻"],"🔺",["🔻","🔺","🔵"],"general","easy"],
    [["5","10","15","20"],"25",["25","30","24"],"math","medium"],
    [["🅰️","🅱️","🅰️","🅱️"],"🅰️",["🅱️","🅰️","🆎"],"school","medium"],
    [["🎵","🎶","🎵","🎶"],"🎵",["🎶","🎵","🎷"],"general","easy"],
    [["🚗","🚕","🚗","🚕"],"🚗",["🚕","🚗","🚙"],"general","easy"],
    [["10","20","30","40"],"50",["50","45","60"],"math","medium"],
    [["🐝","🐝","🦋","🐝","🐝"],"🦋",["🐝","🦋","🐜"],"animals","medium"],
    [["🟩","🟦","🟩","🟦"],"🟩",["🟦","🟩","🟪"],"colors","easy"],
    [["🍦","🍧","🍦","🍧"],"🍦",["🍧","🍦","🍨"],"food","easy"],
    [["3","6","9","12"],"15",["15","18","14"],"math","hard"],
    [["📕","📗","📕","📗"],"📕",["📗","📕","📘"],"school","medium"],
    [["🌸","🌸","🌼","🌸","🌸"],"🌼",["🌸","🌼","🌻"],"nature","medium"],
    [["⬅️","➡️","⬅️","➡️"],"⬅️",["➡️","⬅️","⬆️"],"general","easy"],
    [["1","1","2","3","5"],"8",["8","7","9"],"math","hard"],
    [["🍭","🍬","🍭","🍬"],"🍭",["🍬","🍭","🍫"],"food","easy"]
]

const MEMORY=[
    {name:"Fruits",cards:["🍎","🍌","🍇","🍉"],category:"food",difficulty:"easy"},
    {name:"Animals",cards:["🐶","🐱","🐼","🦊"],category:"animals",difficulty:"easy"},
    {name:"Weather",cards:["☀️","🌧️","❄️","🌈"],category:"nature",difficulty:"easy"},
    {name:"Space",cards:["🌙","⭐","🚀","🪐"],category:"science",difficulty:"medium"},
    {name:"Sea Life",cards:["🐟","🐙","🦀","🐬"],category:"animals",difficulty:"medium"},
    {name:"Sweets",cards:["🍭","🍬","🍩","🧁"],category:"food",difficulty:"easy"},
    {name:"School",cards:["✏️","📕","🎒","🖍️"],category:"school",difficulty:"medium"},
    {name:"Colors",cards:["🔴","🔵","🟢","🟡"],category:"colors",difficulty:"hard"}
]

const upsertMany=async (Model,items,keyFn,mapFn)=>{
    const ops=items.map(item=>({
        updateOne:{
            filter:keyFn(item),
            update:{$setOnInsert:mapFn(item)},
            upsert:true
        }
    }))
    if(ops.length===0) return 0
    const res=await Model.bulkWrite(ops)
    return res.upsertedCount
}

async function seed(){
    const animals=await upsertMany(AnimalGame,ANIMALS,a=>({name:a.name}),a=>({...a,isActive:true}))
    const tf=await upsertMany(TrueFalseQuestion,TRUE_FALSE,t=>({statement:t.statement}),t=>({...t,isActive:true}))
    const words=await upsertMany(WordScramble,WORDS,w=>({word:w[0]}),w=>({word:w[0],hint:w[1],category:w[2],difficulty:w[3],isActive:true}))
    const odd=await upsertMany(OddOneOut,ODD,o=>({items:o[0]}),o=>({items:o[0],oddIndex:o[1],explanation:o[2],category:o[3],difficulty:o[4],isActive:true}))
    const patterns=await upsertMany(PatternFinder,PATTERN,p=>({sequence:p[0]}),p=>({sequence:p[0],answer:p[1],options:p[2],category:p[3],difficulty:p[4],isActive:true}))
    const memory=await upsertMany(MemoryMatch,MEMORY,m=>({name:m.name}),m=>({...m,isActive:true}))

    const totals={
        animals:await AnimalGame.countDocuments(),
        trueFalse:await TrueFalseQuestion.countDocuments(),
        words:await WordScramble.countDocuments(),
        oddOneOut:await OddOneOut.countDocuments(),
        patterns:await PatternFinder.countDocuments(),
        memory:await MemoryMatch.countDocuments()
    }

    console.log("✅ Game content seed complete (existing entries skipped).")
    console.log(`   Inserted -> animals:${animals} trueFalse:${tf} words:${words} odd:${odd} patterns:${patterns} memory:${memory}`)
    console.log("   Totals in DB:",JSON.stringify(totals))
}

async function main(){
    try {
        await mongoose.connect(process.env.MONGODB_URL)
        console.log("Connected to MongoDB")
        await seed()
        process.exit(0)
    } catch (error) {
        console.error("❌ Game seed failed:",error)
        process.exit(1)
    }
}

main()
