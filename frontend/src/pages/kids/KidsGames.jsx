import React from 'react'
import { useNavigate } from 'react-router-dom'
import KidsTile from '../../components/kids/KidsTile'
import KidsScreen from '../../components/kids/KidsScreen'
import KidsBackButton from '../../components/kids/KidsBackButton'
import { KIDS_IMAGES } from '../../components/kids/kidsImages'

function KidsGames() {
  const navigate=useNavigate()

  const games=[
    {icon:"🐾",image:KIDS_IMAGES.games.animal,label:"Guess the Animal",path:"/kids/games/animal",tint:"green"},
    {icon:"❓",image:KIDS_IMAGES.games["true-false"],label:"True or False",path:"/kids/games/true-false",tint:"blue"},
    {icon:"🔤",image:KIDS_IMAGES.games["word-scramble"],label:"Word Scramble",path:"/kids/games/word-scramble",tint:"orange"},
    {icon:"🔢",image:KIDS_IMAGES.games["quick-math"],label:"Quick Math",path:"/kids/games/quick-math",tint:"amber"},
    {icon:"🔍",image:KIDS_IMAGES.games["odd-one-out"],label:"Odd One Out",path:"/kids/games/odd-one-out",tint:"pink"},
    {icon:"🔮",image:KIDS_IMAGES.games["pattern-finder"],label:"Pattern Finder",path:"/kids/games/pattern-finder",tint:"emerald"},
    {icon:"🃏",image:KIDS_IMAGES.games["memory-match"],label:"Memory Match",path:"/kids/games/memory-match",tint:"purple"}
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
            image={game.image}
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
