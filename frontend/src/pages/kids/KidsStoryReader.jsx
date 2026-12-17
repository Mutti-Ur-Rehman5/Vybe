import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { useNavigate, useSearchParams } from 'react-router-dom'
import KidsButton from '../../components/kids/KidsButton'
import KidsScreen from '../../components/kids/KidsScreen'
import KidsBackButton from '../../components/kids/KidsBackButton'
import KidsEmptyState from '../../components/kids/KidsEmptyState'
import KidsPanel from '../../components/kids/KidsPanel'
import KidsProgress from '../../components/kids/KidsProgress'
import KidsImage from '../../components/kids/KidsImage'
import LanguageToggle from '../../components/kids/KidsLanguage'
import KidsSourceBadge from '../../components/kids/KidsSourceBadge'
import { useKidsLanguage } from '../../components/kids/kidsLanguageContext'

const DEFAULT_MIN_READ_SECONDS = 60

function KidsStoryReader() {
  const [stories,setStories]=useState([])
  const [selectedStory,setSelectedStory]=useState(null)
  const [loading,setLoading]=useState(false)
  const [readResult,setReadResult]=useState(null)
  const [readSession,setReadSession]=useState(null)
  const [remaining,setRemaining]=useState(DEFAULT_MIN_READ_SECONDS)
  const [readError,setReadError]=useState("")
  const [marking,setMarking]=useState(false)
  const { lang } = useKidsLanguage()
  const isUr = lang === "ur"
  const navigate=useNavigate()
  const [searchParams]=useSearchParams()
  const assignmentId=searchParams.get("assignment")
  const storyParam=searchParams.get("story")

  useEffect(()=>{
    let active=true
    const fetchStories=async ()=>{
      try {
        const result=await axios.get(`${serverUrl}/api/kids/stories?lang=${lang}`,{withCredentials:true})
        if(active) setStories(result.data)
      } catch (error) {
        console.log(error)
      }
    }
    fetchStories()
    return ()=>{active=false}
  },[lang])

  const selectedStoryId=selectedStory?._id

  // Re-fetch the open story when the language changes, without touching the reading timer.
  useEffect(()=>{
    if(!selectedStoryId) return
    let active=true
    const refreshStory=async ()=>{
      try {
        const result=await axios.get(`${serverUrl}/api/kids/stories/${selectedStoryId}?lang=${lang}`,{withCredentials:true})
        if(active) setSelectedStory(prev=>prev&&prev._id===selectedStoryId?{...prev,...result.data}:prev)
      } catch (error) {
        console.log(error)
      }
    }
    refreshStory()
    return ()=>{active=false}
  },[lang,selectedStoryId])

  // Countdown only ticks while the tab is visible. Hiding the tab pauses it.
  useEffect(()=>{
    if(!readSession||readSession.alreadyRead||readResult) return
    const id=setInterval(()=>{
      if(document.visibilityState==="hidden") return
      setRemaining(prev=>prev<=1?0:prev-1)
    },1000)
    return ()=>clearInterval(id)
  },[readSession,readResult])

  const handleReadStory=async (id)=>{
    setLoading(true)
    setReadResult(null)
    setReadError("")
    setReadSession(null)
    try {
      const [storyResult,sessionResult]=await Promise.all([
        axios.get(`${serverUrl}/api/kids/stories/${id}?lang=${lang}`,{withCredentials:true}),
        axios.post(`${serverUrl}/api/kids/stories/${id}/start-read`,{},{withCredentials:true})
      ])
      setSelectedStory(storyResult.data)
      setReadSession(sessionResult.data)
      setRemaining(sessionResult.data?.minReadSeconds ?? DEFAULT_MIN_READ_SECONDS)
      setLoading(false)
    } catch (error) {
      console.log(error)
      setReadError("Oops, we could not open that story. Please try again.")
      setLoading(false)
    }
  }

  const handleMarkRead=async ()=>{
    setMarking(true)
    setReadError("")
    try {
      const result=await axios.post(`${serverUrl}/api/kids/stories/${selectedStory._id}/read`,{},{withCredentials:true})
      setReadResult(result.data)
    } catch (error) {
      setReadError(error?.response?.data?.message||"Oops, please try again in a moment.")
    } finally {
      setMarking(false)
    }
  }

  const closeStory=()=>{
    if(assignmentId){
      navigate(`/kids/assignments/${assignmentId}`)
      return
    }
    setSelectedStory(null)
    setReadResult(null)
    setReadSession(null)
    setReadError("")
    setRemaining(DEFAULT_MIN_READ_SECONDS)
  }

  // A story assignment links straight to its story. Opening it here starts the same
  // timed reading session as the normal story list, so completion is still verified
  // by the server.
  useEffect(()=>{
    if(storyParam) handleReadStory(storyParam)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[storyParam])

  if(selectedStory){
    const minReadSeconds=readSession?.minReadSeconds ?? DEFAULT_MIN_READ_SECONDS
    const alreadyRead=readSession?.alreadyRead || selectedStory.isRead || readResult?.alreadyRead
    return (
      <KidsScreen white>
        <div className='flex items-center justify-between gap-3 mb-3'>
          <KidsBackButton onClick={closeStory} label={assignmentId?"Back to Assignment":"Back to Stories"}/>
          <LanguageToggle/>
        </div>

        {selectedStory.coverImage&&(
          <KidsImage
            src={selectedStory.coverImage}
            alt={`Cover illustration for ${selectedStory.title}`}
            width={400}
            height={300}
            className='ks-raised w-full h-48 object-cover rounded-3xl mb-4'
          />
        )}

        <div className='flex items-center gap-2 mb-2'>
          <span className={`bg-purple-100 text-purple-600 text-base font-semibold px-3 py-1 rounded-full ${isUr?"urdu-font":""}`}>{selectedStory.category}</span>
          <span className={`bg-blue-100 text-blue-600 text-base font-semibold px-3 py-1 rounded-full ${isUr?"urdu-font":""}`}>{selectedStory.readingLevel}</span>
          {selectedStory.fromParent&&<KidsSourceBadge/>}
          {alreadyRead&&<span className='bg-green-100 text-green-700 text-base font-semibold px-3 py-1 rounded-full'>Read ✅</span>}
        </div>

        <KidsPanel solid className='p-5 mb-4'>
          <h1 className={`text-2xl font-bold text-gray-800 mb-3 ${isUr?"urdu-font":""}`} dir={isUr?"rtl":"ltr"}>{selectedStory.title}</h1>
          <p className={`text-gray-700 leading-relaxed text-lg whitespace-pre-wrap ${isUr?"urdu-font":""}`} dir={isUr?"rtl":"ltr"}>{selectedStory.content}</p>
        </KidsPanel>

        {Array.isArray(selectedStory.illustrations)&&selectedStory.illustrations.filter(ill=>ill?.url).length>0&&(
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4'>
            {selectedStory.illustrations.filter(ill=>ill?.url).map((ill,index)=>(
              <KidsImage
                key={`${ill.url}-${index}`}
                src={ill.url}
                alt={ill.alt||`Illustration ${index+1} for ${selectedStory.title}`}
                width={400}
                height={240}
                className='w-full h-auto rounded-3xl object-cover ks-raised'
              />
            ))}
          </div>
        )}

        {selectedStory.moralSummary&&(
          <KidsPanel className='p-4 mb-2'>
            <p className={`text-amber-700 font-bold text-base mb-1 ${isUr?"urdu-font":""}`}>{isUr?"اخلاقی سبق":"Moral of the Story"}</p>
            <p className={`text-gray-700 text-lg ${isUr?"urdu-font":""}`} dir={isUr?"rtl":"ltr"}>{selectedStory.moralSummary}</p>
          </KidsPanel>
        )}

        {readResult&&!readResult.alreadyRead?(
          <KidsPanel className='p-6 text-center mt-6 kids-pop'>
            <span className='text-4xl inline-block kids-star-pop'>🎉</span>
            <p className='text-green-600 font-bold text-xl mt-2'>You earned {readResult.starsEarned} stars!</p>
            <p className='text-gray-600 text-base mt-1'>Total: {readResult.totalStars} ⭐</p>
            {assignmentId&&<p className='text-green-700 font-semibold text-base mt-2'>Your assignment is now complete! 🎯</p>}
          </KidsPanel>
        ):alreadyRead?(
          <KidsPanel className='p-5 text-center mt-6'>
            <span className='text-3xl block mb-1'>✅</span>
            <p className='text-green-700 font-bold text-lg'>You already read this story!</p>
            <p className='text-gray-600 text-base mt-1'>Stars are only awarded once. Keep exploring! 📚</p>
          </KidsPanel>
        ):(
          <div className='mt-6'>
            {remaining>0&&(
              <div className='mb-3'>
                <KidsProgress value={minReadSeconds-remaining} total={minReadSeconds} label={`Keep reading… ${remaining}s`}/>
              </div>
            )}
            <div className={remaining===0?"kids-pop":""}>
              <KidsButton
                onClick={handleMarkRead}
                variant={remaining===0?"success":"glass"}
                disabled={remaining>0}
                loading={marking}
                className="w-full"
              >
                {remaining>0?`Keep reading… ${remaining}s`:"⭐ Mark as Read & Earn Stars"}
              </KidsButton>
            </div>
            {readError&&<p className='text-center text-rose-600 font-semibold text-base mt-3'>{readError}</p>}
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
                <KidsImage
                  src={story.coverImage}
                  alt={`Cover illustration for ${story.title}`}
                  width={64}
                  height={64}
                  className='w-16 h-16 rounded-2xl object-cover shrink-0'
                />
              ):(
                <div className='w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-400 to-purple-400 flex items-center justify-center text-3xl shrink-0'>📖</div>
              )}
              <div className='flex-1 min-w-0'>
                <h3 className={`font-bold text-gray-800 text-lg leading-tight ${isUr?"urdu-font":""}`} dir={isUr?"rtl":"ltr"}>{story.title}</h3>
                <div className='flex gap-2 mt-1 items-center flex-wrap'>
                  <span className='text-base bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full'>{story.category}</span>
                  <span className='text-base text-amber-500 font-semibold'>⭐ {story.starsAwarded}</span>
                  {story.fromParent&&<KidsSourceBadge/>}
                  {story.isRead&&<span className='text-base bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-semibold'>Read ✅</span>}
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
