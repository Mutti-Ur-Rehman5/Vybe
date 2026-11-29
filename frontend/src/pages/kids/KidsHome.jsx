import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { useNavigate } from 'react-router-dom'
import KidsTile from '../../components/kids/KidsTile'
import KidsScreen from '../../components/kids/KidsScreen'
import KidsButton from '../../components/kids/KidsButton'
import KidsPanel from '../../components/kids/KidsPanel'
import KidsChip from '../../components/kids/KidsChip'
import { useSelector } from 'react-redux'

function KidsHome() {
  const [profile,setProfile]=useState(null)
  const navigate=useNavigate()
  const {userData}=useSelector(state=>state.user)

  useEffect(()=>{
    const fetchProfile=async ()=>{
      try {
        const result=await axios.get(`${serverUrl}/api/kids/profile`,{withCredentials:true})
        setProfile(result.data)
      } catch (error) {
        console.log(error)
      }
    }
    fetchProfile()
  },[])

  const tiles=[
    {icon:"📖",label:"Stories",path:"/kids/stories",tint:"blue"},
    {icon:"🧠",label:"Quiz",path:"/kids/quiz",tint:"purple"},
    {icon:"🎮",label:"Games",path:"/kids/games",tint:"green"},
    {icon:"🎨",label:"Drawing",path:"/kids/canvas",tint:"orange"},
    {icon:"🏆",label:"Rewards",path:"/kids/rewards",tint:"amber"},
    {icon:"🏅",label:"Leaderboard",path:"/kids/leaderboard",tint:"pink"}
  ]

  return (
    <KidsScreen tint="yellow">
      {/* Greeting panel */}
      <KidsPanel level="raised" className='p-4 mb-5 flex items-center gap-3'>
        <span className='flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 text-white text-2xl font-bold shrink-0 shadow-sm'>
          {(userData?.name||"?").charAt(0).toUpperCase()}
        </span>
        <div className='min-w-0 flex-1'>
          <h1 className='text-2xl font-bold text-purple-700 truncate'>Hi, {userData?.name}! 👋</h1>
          <p className='text-gray-600 text-base'>What would you like to do today?</p>
        </div>
        {profile&&(
          <KidsChip className='shrink-0 text-amber-600'>
            <span className='text-xl'>⭐</span>
            <span>{profile.stars}</span>
          </KidsChip>
        )}
      </KidsPanel>

      {/* Badge */}
      {profile&&(
        <div className='ks-raised rounded-3xl p-4 mb-5 text-white flex items-center gap-3 bg-gradient-to-r from-purple-500 to-pink-500'>
          <span className='text-3xl'>{profile.badges?.length>0?profile.badges[profile.badges.length-1].icon:"🌟"}</span>
          <div className='min-w-0'>
            <p className='font-bold text-lg leading-tight'>{profile.currentBadge?profile.currentBadge.replace(/_/g," "):"Newcomer"}</p>
            <p className='text-base opacity-90'>{profile.badges?.length>0?"You're on a roll!":"Keep earning stars to unlock badges!"}</p>
          </div>
        </div>
      )}

      {/* Tiles Grid */}
      <div className='grid grid-cols-2 gap-4'>
        {tiles.map((tile)=>(
          <KidsTile
            key={tile.path}
            icon={tile.icon}
            label={tile.label}
            tint={tile.tint}
            variant="spatial"
            onClick={()=>navigate(tile.path)}
          />
        ))}
      </div>

      {/* Switch to Adult Mode */}
      {userData?.role==="CHILD"&&(
        <div className='mt-6 flex justify-center'>
          <KidsButton onClick={()=>navigate("/otp-verify")} variant="glass" size="sm">
            Switch to Adult Mode →
          </KidsButton>
        </div>
      )}
    </KidsScreen>
  )
}

export default KidsHome
