import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { useNavigate, useSearchParams } from 'react-router-dom'
import KidsButton from '../../components/kids/KidsButton'
import KidsScreen from '../../components/kids/KidsScreen'
import KidsBackButton from '../../components/kids/KidsBackButton'
import KidsTile from '../../components/kids/KidsTile'
import KidsPanel from '../../components/kids/KidsPanel'
import KidsProgress from '../../components/kids/KidsProgress'
import KidsImage from '../../components/kids/KidsImage'
import KidsSourceBadge from '../../components/kids/KidsSourceBadge'
import { KIDS_IMAGES } from '../../components/kids/kidsImages'

const CATEGORIES=[
  {id:"generalKnowledge",label:"General Knowledge",icon:"🌍",image:KIDS_IMAGES.quiz.generalKnowledge,tint:"blue"},
  {id:"science",label:"Science",icon:"🔬",image:KIDS_IMAGES.quiz.science,tint:"green"},
  {id:"math",label:"Math",icon:"🔢",image:KIDS_IMAGES.quiz.math,tint:"orange"},
  {id:"moral",label:"Moral Values",icon:"💝",image:KIDS_IMAGES.quiz.moral,tint:"pink"},
  {id:"nature",label:"Nature",icon:"🌿",image:KIDS_IMAGES.quiz.nature,tint:"emerald"},
  {id:"history",label:"History",icon:"📜",image:KIDS_IMAGES.quiz.history,tint:"amber"}
]

function KidsQuiz() {
  const [phase,setPhase]=useState("category")
  const [category,setCategory]=useState(null)
  const [sessionId,setSessionId]=useState(null)
  const [questions,setQuestions]=useState([])
  const [currentIndex,setCurrentIndex]=useState(0)
  const [selectedAnswer,setSelectedAnswer]=useState(null)
  const [answers,setAnswers]=useState([])
  const [quizResult,setQuizResult]=useState(null)
  const [loading,setLoading]=useState(false)
  const [assignmentError,setAssignmentError]=useState("")
  const navigate=useNavigate()
  const [searchParams]=useSearchParams()
  const assignmentId=searchParams.get("assignment")

  const startAssignmentQuiz=async ()=>{
    setLoading(true)
    setAssignmentError("")
    try {
      const result=await axios.post(`${serverUrl}/api/kids/assignments/${assignmentId}/start`,{},{withCredentials:true})
      if(result.data.mode==="quiz"){
        setSessionId(result.data.sessionId)
        setQuestions(result.data.questions||[])
        setCategory({id:"assignment",label:"Parent assignment"})
        setCurrentIndex(0)
        setSelectedAnswer(null)
        setAnswers([])
        setQuizResult(null)
        setPhase("quiz")
      }else if(result.data.mode==="done"){
        setPhase("done")
      }else{
        setAssignmentError("This assignment opens from My Assignments.")
      }
    } catch (error) {
      setAssignmentError(error?.response?.data?.message||"Could not start this assignment.")
      setPhase("error")
    } finally {
      setLoading(false)
    }
  }

  useEffect(()=>{
    if(assignmentId) startAssignmentQuiz()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[assignmentId])

  const handleSelectCategory=async (cat)=>{
    setCategory(cat)
    setLoading(true)
    try {
      const result=await axios.get(`${serverUrl}/api/kids/quiz/${cat.id}`,{withCredentials:true})
      setSessionId(result.data.sessionId)
      setQuestions(result.data.questions||[])
      setCurrentIndex(0)
      setSelectedAnswer(null)
      setAnswers([])
      setQuizResult(null)
      setPhase("quiz")
      setLoading(false)
    } catch (error) {
      console.log(error)
      setLoading(false)
    }
  }

  const handleAnswer=(index)=>{
    if(selectedAnswer!==null) return
    setSelectedAnswer(index)
  }

  const handleNext=async ()=>{
    const nextAnswers=[...answers,selectedAnswer]
    setAnswers(nextAnswers)
    setSelectedAnswer(null)
    if(currentIndex<questions.length-1){
      setCurrentIndex(prev=>prev+1)
    }else{
      await finishQuiz(nextAnswers)
    }
  }

  const finishQuiz=async (finalAnswers)=>{
    setPhase("result")
    try {
      const result=await axios.post(`${serverUrl}/api/kids/quiz/result`,{
        sessionId,
        answers:finalAnswers
      },{withCredentials:true})
      setQuizResult(result.data)
    } catch (error) {
      console.log(error)
    }
  }

  if(assignmentId && phase==="category"){
    return (
      <KidsScreen tint="purple">
        <KidsBackButton onClick={()=>navigate(`/kids/assignments/${assignmentId}`)} label="Back"/>
        <div className='ks-glass ks-panel rounded-full px-5 py-3 mt-10 text-center text-gray-600 text-lg'>
          {loading?"Getting your quiz ready…":"Loading assignment…"}
        </div>
      </KidsScreen>
    )
  }

  if(assignmentError || phase==="error"){
    return (
      <KidsScreen tint="purple">
        <KidsBackButton onClick={()=>navigate(assignmentId?`/kids/assignments/${assignmentId}`:"/kids")} label="Back"/>
        <div className='text-center mt-10'>
          <span className='text-6xl inline-block mb-4'>🙈</span>
          <h1 className='text-2xl font-bold text-purple-700 mb-3'>We could not open this quiz</h1>
          <p className='text-gray-600 text-lg mb-6'>{assignmentError || "Please try again."}</p>
          <KidsButton onClick={()=>assignmentId?startAssignmentQuiz():navigate("/kids/quiz")}>Try Again</KidsButton>
        </div>
      </KidsScreen>
    )
  }

  if(phase==="done"){
    return (
      <KidsScreen tint="green">
        <KidsBackButton onClick={()=>navigate(`/kids/assignments/${assignmentId}`)} label="Back"/>
        <div className='text-center mt-10'>
          <span className='text-6xl inline-block mb-4'>✅</span>
          <h1 className='text-2xl font-bold text-purple-700 mb-3'>You already finished this!</h1>
          <p className='text-gray-600 text-lg mb-6'>Your quiz is complete. You can check it in My Assignments.</p>
          <KidsButton onClick={()=>navigate(`/kids/assignments/${assignmentId}`)}>Back to Assignment</KidsButton>
        </div>
      </KidsScreen>
    )
  }

  if(phase==="category"){
    return (
      <KidsScreen tint="purple">
        <KidsBackButton onClick={()=>navigate("/kids")} label="Back"/>
        <h1 className='text-2xl font-bold text-purple-700 mb-6'>🧠 Choose a Quiz</h1>
        <div className='grid grid-cols-2 gap-3'>
          {CATEGORIES.map((cat)=>(
            <KidsTile key={cat.id} icon={cat.icon} image={cat.image} label={cat.label} tint={cat.tint} variant="spatial" onClick={()=>handleSelectCategory(cat)}/>
          ))}
        </div>
        {loading&&(
          <div className='ks-glass ks-panel rounded-full px-5 py-3 mt-6 text-center text-gray-600 text-lg'>
            Loading quiz…
          </div>
        )}
      </KidsScreen>
    )
  }

  if(phase==="result"){
    const score=quizResult?.correctCount??0
    const total=quizResult?.totalQuestions??questions.length
    return (
      <KidsScreen tint="green">
        <div className='text-center'>
          <span className='text-6xl inline-block mb-4 kids-star-pop'>🎉</span>
          <h1 className='text-3xl font-bold text-purple-700 mb-2'>Quiz Complete!</h1>
          <p className='text-gray-600 text-lg mb-6'>{category?.label}</p>

          <KidsPanel level="raised" solid className='p-6 mb-6'>
            <p className='text-5xl font-bold text-purple-600'>{score}/{total}</p>
            <p className='text-gray-600 text-lg mt-2'>
              {score===total?"Perfect score! 🌟":score>=total/2?"Great job! 👏":"Keep trying! 💪"}
            </p>
          </KidsPanel>

          {Array.isArray(quizResult?.results)&&quizResult.results.length>0&&(
            <div className='flex flex-wrap justify-center gap-2 mb-6'>
              {quizResult.results.map((ok,i)=>(
                <span key={i} className={`w-9 h-9 rounded-full flex items-center justify-center text-lg shadow-sm ring-1 ring-white ${ok?"bg-green-100":"bg-red-100"}`}>{ok?"✅":"❌"}</span>
              ))}
            </div>
          )}

          {quizResult&&(
            <KidsPanel className='p-4 mb-6 kids-pop'>
              <p className='text-amber-700 font-bold text-lg'>⭐ You earned {quizResult.starsEarned} stars!</p>
              <p className='text-gray-600 text-base'>Total: {quizResult.totalStars} stars</p>
            </KidsPanel>
          )}

          {quizResult?.assignment&&(
            <KidsPanel className='p-4 mb-6 bg-green-50'>
              <p className='text-green-700 font-bold text-lg'>🎯 Assignment complete!</p>
              {quizResult.assignment.starsAwarded
                ? <p className='text-green-700 text-base mt-1'>+{quizResult.assignment.starReward} bonus stars</p>
                : <p className='text-green-700 text-base mt-1'>You already earned the bonus for this one.</p>}
            </KidsPanel>
          )}

          <div className='flex flex-col gap-3'>
            {assignmentId?(
              <KidsButton onClick={()=>navigate(`/kids/assignments/${assignmentId}`)}>Back to Assignment</KidsButton>
            ):(
              <KidsButton onClick={()=>{setPhase("category");setCurrentIndex(0);setSelectedAnswer(null);setAnswers([]);setQuizResult(null);setSessionId(null)}}>Play Again</KidsButton>
            )}
            <KidsButton onClick={()=>navigate("/kids")} variant="glass">Back to Home</KidsButton>
          </div>
        </div>
      </KidsScreen>
    )
  }

  const q=questions[currentIndex]

  return (
    <KidsScreen tint="purple">
      <KidsBackButton onClick={()=>{assignmentId?navigate(`/kids/assignments/${assignmentId}`):setPhase("category");if(!assignmentId){setCurrentIndex(0);setSelectedAnswer(null);setAnswers([])}}} label={assignmentId?"Quit":"Back"}/>

      {/* Progress */}
      <div className='mb-6'>
        <KidsProgress value={currentIndex+1} total={questions.length} label={`${currentIndex+1}/${questions.length}`}/>
      </div>

      <KidsPanel level="raised" solid className='p-5 sm:p-6 mb-6'>
        {q?.fromParent&&<div className='mb-3'><KidsSourceBadge/></div>}
        <KidsImage
          src={q?.image||KIDS_IMAGES.quiz[q?.category]||KIDS_IMAGES.quiz.generalKnowledge}
          alt={category?.label ? `${category.label} quiz illustration` : "Quiz illustration"}
          width={128}
          height={128}
          className='w-24 h-24 mx-auto rounded-3xl mb-4 shadow-sm'
        />
        <p className='text-xl font-bold text-gray-800 mb-6'>{q?.question}</p>
        <div className='space-y-3'>
          {q?.options.map((opt,index)=>(
            <button
              key={index}
              onClick={()=>handleAnswer(index)}
              className={`ks-option ks-focusable w-full p-4 rounded-2xl text-left text-lg font-semibold min-h-[48px] ${selectedAnswer===index?"ks-option-selected":"text-gray-700"}`}
              disabled={selectedAnswer!==null}
            >
              {opt}
            </button>
          ))}
        </div>
      </KidsPanel>

      {selectedAnswer!==null&&(
        <div className='text-center'>
          <KidsButton onClick={handleNext}>
            {currentIndex<questions.length-1?"Next Question":"See Results"}
          </KidsButton>
        </div>
      )}
    </KidsScreen>
  )
}

export default KidsQuiz
