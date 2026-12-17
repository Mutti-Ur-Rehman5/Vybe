import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { useNavigate } from 'react-router-dom'
import KidsTile from '../../components/kids/KidsTile'
import KidsScreen from '../../components/kids/KidsScreen'
import KidsButton from '../../components/kids/KidsButton'
import KidsPanel from '../../components/kids/KidsPanel'
import KidsChip from '../../components/kids/KidsChip'
import KidsImage from '../../components/kids/KidsImage'
import KidsAvatar from '../../components/kids/KidsAvatar'
import { KIDS_IMAGES, badgeImage } from '../../components/kids/kidsImages'
import { useSelector } from 'react-redux'

function KidsHome() {
  const [profile,setProfile]=useState(null)
  const [pendingAssignments,setPendingAssignments]=useState(0)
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
    const fetchAssignments=async ()=>{
      try {
        const result=await axios.get(`${serverUrl}/api/kids/assignments`,{withCredentials:true})
        const open=(result.data.assignments||[]).filter(a=>a.status!=="DONE").length
        setPendingAssignments(open)
      } catch (error) {
        console.log(error)
      }
    }
    fetchProfile()
    fetchAssignments()
  },[])

  const tiles=[
    {icon:"📖",image:KIDS_IMAGES.tiles.stories,label:"Stories",path:"/kids/stories",tint:"blue"},
    {icon:"🧠",image:KIDS_IMAGES.tiles.quiz,label:"Quiz",path:"/kids/quiz",tint:"purple"},
    {icon:"🎮",image:KIDS_IMAGES.tiles.games,label:"Games",path:"/kids/games",tint:"green"},
    {icon:"🎨",image:KIDS_IMAGES.tiles.drawing,label:"Drawing",path:"/kids/canvas",tint:"orange"},
    {icon:"📋",label:`Assignments${pendingAssignments>0?` (${pendingAssignments})`:""}`,path:"/kids/assignments",tint:"rose"},
    {icon:"🏆",image:KIDS_IMAGES.tiles.rewards,label:"Rewards",path:"/kids/rewards",tint:"amber"},
    {icon:"🏅",image:KIDS_IMAGES.tiles.leaderboard,label:"Leaderboard",path:"/kids/leaderboard",tint:"pink"}
  ]

  return (
    <KidsScreen tint="yellow">
      {/* Greeting panel */}
      <KidsPanel level="raised" className='p-4 mb-5 flex items-center gap-3'>
        <KidsAvatar name={userData?.name} avatar={userData?.profileImage} className='w-14 h-14 shrink-0 shadow-sm ring-2 ring-white'/>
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

      <KidsImage
        src={KIDS_IMAGES.misc.homeHero}
        alt="A sunny green hill with a cosy home and an open storybook."
        width={400}
        height={180}
        className='w-full h-auto rounded-3xl mb-5 ks-raised'
      />

      {/* Badge */}
      {profile&&(
        <div className='ks-raised rounded-3xl p-4 mb-5 text-white flex items-center gap-3 bg-gradient-to-r from-purple-500 to-pink-500'>
          <KidsImage
            src={badgeImage(profile.currentBadge||profile.badges?.[profile.badges.length-1]?.badgeId)}
            alt=""
            width={56}
            height={56}
            className='w-14 h-14 shrink-0 drop-shadow'
          />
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
            image={tile.image}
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
