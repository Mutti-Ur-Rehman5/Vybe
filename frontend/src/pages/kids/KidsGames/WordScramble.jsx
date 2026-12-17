import React, { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import KidsScreen from '../../../components/kids/KidsScreen'
import KidsBackButton from '../../../components/kids/KidsBackButton'
import KidsButton from '../../../components/kids/KidsButton'
import KidsPanel from '../../../components/kids/KidsPanel'
import KidsInput from '../../../components/kids/KidsInput'
import GameResult from './GameResult'
import GameBanner from './GameBanner'
import KidsSourceBadge from '../../../components/kids/KidsSourceBadge'
import { startGame, submitGame } from './gameApi'

function WordScramble() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const assignmentId = searchParams.get("assignment")
  const [session, setSession] = useState(null)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [value, setValue] = useState("")
  const [phase, setPhase] = useState("loading")
  const [result, setResult] = useState(null)
  const inputRef = useRef(null)

  const load = async () => {
    setPhase("loading"); setIndex(0); setAnswers([]); setValue(""); setResult(null)
    try {
      const data = await startGame("word-scramble", undefined, assignmentId)
      if (data.mode === "done" || data.mode === "quiz" || data.mode === "story") {
        navigate(assignmentId ? `/kids/assignments/${assignmentId}` : "/kids/games")
        return
      }
      setSession(data)
      setPhase("play")
      setTimeout(() => inputRef.current?.focus(), 100)
    } catch (error) {
      console.log(error)
      setPhase("error")
    }
  }
  useEffect(() => { load() }, [])

  const round = session?.rounds?.[index]
  const totalRounds = session?.rounds?.length || 5

  const finish = async (finalAnswers) => {
    try {
      const res = await submitGame("word-scramble", session.sessionId, finalAnswers)
      setResult(res); setPhase("result")
    } catch (error) { console.log(error) }
  }

  const handleNext = async () => {
    if (!value.trim()) return
    const next = [...answers, value.trim().toUpperCase()]
    setAnswers(next); setValue("")
    if (index + 1 < totalRounds) {
      setIndex(index + 1)
      setTimeout(() => inputRef.current?.focus(), 50)
    } else {
      await finish(next)
    }
  }

  if (phase === "result" && result) {
    const assignmentInfo = result.assignment ? { ...result.assignment, awardedNow: result.assignment.starsAwarded } : null
    return <GameResult icon="🔤" title="Word Scramble" score={result.correctCount} total={result.totalQuestions} starsEarned={result.starsEarned} totalStars={result.totalStars} capped={result.capped} results={result.results} onPlayAgain={assignmentId?undefined:load} onBack={() => navigate(assignmentId?`/kids/assignments/${assignmentId}`:"/kids/games")} backLabel={assignmentId?"Back to Assignment":"More Games"} assignment={assignmentInfo} tint="orange"/>
  }

  return (
    <KidsScreen tint="orange">
      <KidsBackButton onClick={() => navigate(assignmentId?`/kids/assignments/${assignmentId}`:"/kids/games")} label="Back"/>
      <GameBanner game="word-scramble"/>
      {round?.fromParent&&<div className='mb-3'><KidsSourceBadge/></div>}
      <KidsPanel className='flex items-center justify-between px-4 py-2 mb-4'>
        <span className='text-base font-bold text-gray-600'>Round {Math.min(index + 1, totalRounds)}/{totalRounds}</span>
        <span className='text-base font-bold text-orange-600'>Answered {answers.length}</span>
      </KidsPanel>

      {phase === "loading" || !round ? (
        <div className='text-center py-20'>
          <span className='text-5xl kids-float inline-block'>🔤</span>
          <p className='text-gray-500 mt-4 text-lg'>Loading…</p>
        </div>
      ) : (
        <>
          <KidsPanel level="raised" solid className='p-8 text-center mb-6'>
            <p className='text-5xl mb-3'>{round.hint || "🔤"}</p>
            <p className='text-3xl font-bold text-orange-600 tracking-widest mb-2'>{round.scrambled}</p>
            <p className='text-gray-600 text-base'>{round.length} letters</p>
          </KidsPanel>

          <KidsInput
            ref={inputRef}
            value={value}
            onChange={e => setValue(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === "Enter" && handleNext()}
            placeholder="Type the word…"
            autoCapitalize="characters"
            aria-label="Your answer"
            className='w-full text-center text-2xl font-bold tracking-widest py-4 mb-4'
          />

          <KidsButton onClick={handleNext} className="w-full" disabled={!value.trim()}>
            {index + 1 < totalRounds ? "Next Word" : "See Results"}
          </KidsButton>
        </>
      )}
    </KidsScreen>
  )
}

export default WordScramble
