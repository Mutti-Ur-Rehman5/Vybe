import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { useNavigate } from 'react-router-dom'
import KidsScreen from '../../components/kids/KidsScreen'
import KidsBackButton from '../../components/kids/KidsBackButton'
import KidsPanel from '../../components/kids/KidsPanel'
import KidsProgress from '../../components/kids/KidsProgress'
import KidsImage from '../../components/kids/KidsImage'
import { badgeImage } from '../../components/kids/kidsImages'

function KidsRewards() {
  const [profile,setProfile]=useState(null)
  const navigate=useNavigate()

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

  if(!profile){
    return (
      <div className='w-full min-h-screen bg-gradient-to-b from-amber-50 to-white flex items-center justify-center'>
        <span className='text-4xl kids-float inline-block'>🏆</span>
      </div>
    )
  }

  return (
    <KidsScreen tint="amber">
      <KidsBackButton onClick={()=>navigate("/kids")} label="Back"/>

      {/* Star Total */}
      <div className='ks-raised rounded-3xl p-6 text-white text-center mb-6 bg-gradient-to-r from-yellow-400 to-amber-500'>
        <span className='text-5xl block mb-2 kids-star-pop'>⭐</span>
        <p className='text-4xl font-bold'>{profile.stars}</p>
        <p className='text-base opacity-90 mt-1'>Total Stars Earned</p>
      </div>

      {/* Stats */}
      <div className='grid grid-cols-3 gap-3 mb-6'>
        <KidsPanel className='p-4 text-center'>
          <span className='text-2xl block'>📖</span>
          <p className='font-bold text-xl text-gray-800'>{profile.completedStories}</p>
          <p className='text-base text-gray-600'>Stories</p>
        </KidsPanel>
        <KidsPanel className='p-4 text-center'>
          <span className='text-2xl block'>🧠</span>
          <p className='font-bold text-xl text-gray-800'>{profile.completedQuizzes}</p>
          <p className='text-base text-gray-600'>Quizzes</p>
        </KidsPanel>
        <KidsPanel className='p-4 text-center'>
          <span className='text-2xl block'>🎨</span>
          <p className='font-bold text-xl text-gray-800'>{profile.drawings}</p>
          <p className='text-base text-gray-600'>Drawings</p>
        </KidsPanel>
      </div>

      {/* Badges */}
      <h2 className='text-xl font-bold text-gray-800 mb-4'>🏅 Badges</h2>
      <div className='grid grid-cols-3 gap-3'>
        {profile.badgeThresholds?.map((threshold)=>{
          const earned=profile.badges?.some(b=>b.badgeId===threshold.badgeId)
          return (
            <KidsPanel key={threshold.badgeId} className='p-4 text-center'>
              <KidsImage
                src={badgeImage(threshold.badgeId)}
                alt={`${threshold.name} badge`}
                width={80}
                height={80}
                className={`w-16 h-16 mx-auto mb-1 ${earned?"kids-star-pop":"grayscale opacity-60"}`}
              />
              <p className='font-bold text-base text-gray-700 leading-tight'>{threshold.name}</p>
              {earned?(
                <p className='text-base text-green-600 font-semibold mt-1'>Earned! ✅</p>
              ):(
                <div className='mt-2'>
                  <KidsProgress value={profile.stars} total={threshold.starsRequired}/>
                  <p className='text-sm text-gray-500 mt-1'>{profile.stars}/{threshold.starsRequired}</p>
                </div>
              )}
            </KidsPanel>
          )
        })}
      </div>
    </KidsScreen>
  )
}

export default KidsRewards
