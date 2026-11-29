import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { useNavigate } from 'react-router-dom'
import KidsButton from '../../components/kids/KidsButton'
import KidsScreen from '../../components/kids/KidsScreen'
import KidsBackButton from '../../components/kids/KidsBackButton'
import KidsEmptyState from '../../components/kids/KidsEmptyState'
import KidsPanel from '../../components/kids/KidsPanel'
import LanguageToggle from '../../components/kids/KidsLanguage'
import { useKidsLanguage } from '../../components/kids/kidsLanguageContext'

function KidsStoryReader() {
  const [stories,setStories]=useState([])
  const [selectedStory,setSelectedStory]=useState(null)
  const [loading,setLoading]=useState(false)
  const [readResult,setReadResult]=useState(null)
  const { lang } = useKidsLanguage()
  const isUr = lang === "ur"
  const navigate=useNavigate()

  useEffect(()=>{
    const fetchStories=async ()=>{
      try {
        const result=await axios.get(`${serverUrl}/api/kids/stories?lang=${lang}`,{withCredentials:true})
        setStories(result.data)
      } catch (error) {
        console.log(error)
      }
    }
    setSelectedStory(null)
    setReadResult(null)
    fetchStories()
  },[lang])

  const handleReadStory=async (id)=>{
    setLoading(true)
    try {
      const result=await axios.get(`${serverUrl}/api/kids/stories/${id}?lang=${lang}`,{withCredentials:true})
      setSelectedStory(result.data)
      setLoading(false)
    } catch (error) {
      console.log(error)
      setLoading(false)
    }
  }

  const handleMarkRead=async ()=>{
    try {
      const result=await axios.post(`${serverUrl}/api/kids/stories/${selectedStory._id}/read`,{},{withCredentials:true})
      setReadResult(result.data)
    } catch (error) {
      console.log(error)
    }
  }

  if(selectedStory){
    return (
      <KidsScreen white>
        <KidsBackButton onClick={()=>{setSelectedStory(null);setReadResult(null)}} label="Back to Stories"/>

        {selectedStory.coverImage&&(
          <img src={selectedStory.coverImage} alt="" className='ks-raised w-full h-48 object-cover rounded-3xl mb-4'/>
        )}

        <div className='flex items-center gap-2 mb-2'>
          <span className={`bg-purple-100 text-purple-600 text-base font-semibold px-3 py-1 rounded-full ${isUr?"urdu-font":""}`}>{selectedStory.category}</span>
          <span className={`bg-blue-100 text-blue-600 text-base font-semibold px-3 py-1 rounded-full ${isUr?"urdu-font":""}`}>{selectedStory.readingLevel}</span>
        </div>

        <KidsPanel solid className='p-5 mb-4'>
          <h1 className={`text-2xl font-bold text-gray-800 mb-3 ${isUr?"urdu-font":""}`} dir={isUr?"rtl":"ltr"}>{selectedStory.title}</h1>
          <p className={`text-gray-700 leading-relaxed text-lg whitespace-pre-wrap ${isUr?"urdu-font":""}`} dir={isUr?"rtl":"ltr"}>{selectedStory.content}</p>
        </KidsPanel>

        {selectedStory.moralSummary&&(
          <KidsPanel className='p-4 mb-2'>
            <p className={`text-amber-700 font-bold text-base mb-1 ${isUr?"urdu-font":""}`}>{isUr?"اخلاقی سبق":"Moral of the Story"}</p>
            <p className={`text-gray-700 text-lg ${isUr?"urdu-font":""}`} dir={isUr?"rtl":"ltr"}>{selectedStory.moralSummary}</p>
          </KidsPanel>
        )}

        {readResult?(
          <KidsPanel className='p-6 text-center mt-6 kids-pop'>
            <span className='text-4xl inline-block kids-star-pop'>🎉</span>
            <p className='text-green-600 font-bold text-xl mt-2'>You earned {readResult.starsEarned} stars!</p>
            <p className='text-gray-600 text-base mt-1'>Total: {readResult.totalStars} ⭐</p>
          </KidsPanel>
        ):(
          <div className='mt-6'>
            <KidsButton onClick={handleMarkRead} variant="success" className="w-full">
              ⭐ Mark as Read & Earn Stars
            </KidsButton>
          </div>
        )}
      </KidsScreen>
    )
  }

  return (
    <KidsScreen tint="blue">
      <KidsBackButton onClick={()=>navigate("/kids")} label="Back"/>
      <div className='flex items-center justify-between mb-6 gap-3'>
        <h1 className='text-2xl font-bold text-purple-700'>📖 Moral Stories</h1>
        <LanguageToggle/>
      </div>

      {loading?(
        <div className='ks-glass ks-panel rounded-full px-5 py-3 mt-10 text-center text-gray-600 text-lg'>
          Loading story…
        </div>
      ):stories.length===0?(
        <KidsEmptyState emoji="📚" title="No stories yet" message="Check back soon for new adventures!"/>
      ):(
        <div className='space-y-3'>
          {stories.map((story)=>(
            <div key={story._id} onClick={()=>handleReadStory(story._id)} onKeyDown={(e)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();handleReadStory(story._id)}}} role="button" tabIndex={0} aria-label={story.title} className='ks-glass ks-panel ks-focusable ks-hover-lift rounded-3xl p-4 cursor-pointer flex items-center gap-4'>
              {story.coverImage?(
                <img src={story.coverImage} alt="" className='w-16 h-16 rounded-2xl object-cover shrink-0'/>
              ):(
                <div className='w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-400 to-purple-400 flex items-center justify-center text-3xl shrink-0'>📖</div>
              )}
              <div className='flex-1 min-w-0'>
                <h3 className={`font-bold text-gray-800 text-lg leading-tight ${isUr?"urdu-font":""}`} dir={isUr?"rtl":"ltr"}>{story.title}</h3>
                <div className='flex gap-2 mt-1 items-center'>
                  <span className='text-base bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full'>{story.category}</span>
                  <span className='text-base text-amber-500 font-semibold'>⭐ {story.starsAwarded}</span>
                </div>
              </div>
              <span className='text-gray-300 text-xl'>→</span>
            </div>
          ))}
        </div>
      )}
    </KidsScreen>
  )
}

export default KidsStoryReader
