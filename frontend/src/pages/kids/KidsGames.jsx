import React from 'react'
import { useNavigate } from 'react-router-dom'
import KidsTile from '../../components/kids/KidsTile'
import KidsScreen from '../../components/kids/KidsScreen'
import KidsBackButton from '../../components/kids/KidsBackButton'

function KidsGames() {
  const navigate=useNavigate()

  const games=[
    {icon:"🐾",label:"Guess the Animal",path:"/kids/games/animal",tint:"green"},
    {icon:"❓",label:"True or False",path:"/kids/games/true-false",tint:"blue"},
    {icon:"🔤",label:"Word Scramble",path:"/kids/games/word-scramble",tint:"orange"},
    {icon:"🔢",label:"Quick Math",path:"/kids/games/quick-math",tint:"amber"},
    {icon:"🔍",label:"Odd One Out",path:"/kids/games/odd-one-out",tint:"pink"},
    {icon:"🔮",label:"Pattern Finder",path:"/kids/games/pattern-finder",tint:"emerald"},
    {icon:"🃏",label:"Memory Match",path:"/kids/games/memory-match",tint:"purple"}
  ]

  return (
    <KidsScreen tint="green">
      <KidsBackButton onClick={()=>navigate("/kids")} label="Back"/>
      <h1 className='text-2xl font-bold text-purple-700 mb-6'>🎮 Mini Games</h1>
      <div className='grid grid-cols-2 gap-4'>
        {games.map((game)=>(
          <KidsTile
            key={game.path}
            icon={game.icon}
            label={game.label}
            tint={game.tint}
            variant="spatial"
            onClick={()=>navigate(game.path)}
          />
        ))}
      </div>
    </KidsScreen>
  )
}

export default KidsGames
