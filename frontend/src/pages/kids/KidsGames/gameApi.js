import axios from 'axios'
import { serverUrl } from '../../../App'

export const GAMES=[
  {gameType:"animal",icon:"🐾",label:"Guess the Animal",tint:"green"},
  {gameType:"truefalse",icon:"❓",label:"True or False",tint:"blue"},
  {gameType:"word-scramble",icon:"🔤",label:"Word Scramble",tint:"orange"},
  {gameType:"quick-math",icon:"🔢",label:"Quick Math",tint:"amber"},
  {gameType:"odd-one-out",icon:"🔍",label:"Odd One Out",tint:"pink"},
  {gameType:"pattern-finder",icon:"🔮",label:"Pattern Finder",tint:"emerald"},
  {gameType:"memory-match",icon:"🃏",label:"Memory Match",tint:"purple"},
]

export const startGame=async (gameType,difficulty)=>{
  const params=difficulty?{difficulty}:{}
  const res=await axios.get(`${serverUrl}/api/kids/games/${gameType}/start`,{withCredentials:true,params})
  return res.data
}

export const submitGame=async (gameType,sessionId,answers)=>{
  const res=await axios.post(`${serverUrl}/api/kids/games/${gameType}/submit`,{sessionId,answers},{withCredentials:true})
  return res.data
}
