import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import KidsScreen from '../../../components/kids/KidsScreen'
import KidsBackButton from '../../../components/kids/KidsBackButton'
import KidsButton from '../../../components/kids/KidsButton'
import KidsPanel from '../../../components/kids/KidsPanel'
import GameResult from './GameResult'
import GameBanner from './GameBanner'
import KidsSourceBadge from '../../../components/kids/KidsSourceBadge'
import { startGame, submitGame } from './gameApi'

function GuessTheAnimal() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const assignmentId = searchParams.get("assignment")
  const [session, setSession] = useState(null)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [selected, setSelected] = useState(null)
  const [phase, setPhase] = useState("loading")
  const [result, setResult] = useState(null)

  const load = async () => {
    setPhase("loading"); setIndex(0); setAnswers([]); setSelected(null); setResult(null)
    try {
      const data = await startGame("animal", undefined, assignmentId)
      if (data.mode === "done" || data.mode === "quiz" || data.mode === "story") {
        navigate(assignmentId ? `/kids/assignments/${assignmentId}` : "/kids/games")
        return
      }
      setSession(data); setPhase("play")
    } catch (error) {
      console.log(error); setPhase("error")
    }
  }
  useEffect(() => { load() }, [])

  const round = session?.rounds?.[index]
  const totalRounds = session?.rounds?.length || 5

  const finish = async (finalAnswers) => {
    try {
      const res = await submitGame("animal", session.sessionId, finalAnswers)
      setResult(res); setPhase("result")
    } catch (error) { console.log(error) }
  }

  const handleNext = async () => {
    if (!selected) return
    const next = [...answers, selected]
    setAnswers(next); setSelected(null)
    if (index + 1 < totalRounds) setIndex(index + 1)
    else await finish(next)
  }

  if (phase === "result" && result) {
    const assignmentInfo = result.assignment ? { ...result.assignment, awardedNow: result.assignment.starsAwarded } : null
    return <GameResult icon="🐾" title="Guess the Animal" score={result.correctCount} total={result.totalQuestions} starsEarned={result.starsEarned} totalStars={result.totalStars} capped={result.capped} results={result.results} reviews={result.reviews} onPlayAgain={assignmentId?undefined:load} onBack={() => navigate(assignmentId?`/kids/assignments/${assignmentId}`:"/kids/games")} backLabel={assignmentId?"Back to Assignment":"More Games"} assignment={assignmentInfo} tint="green"/>
  }

  return (
    <KidsScreen tint="green">
      <KidsBackButton onClick={() => navigate(assignmentId?`/kids/assignments/${assignmentId}`:"/kids/games")} label="Back"/>
      <GameBanner game="animal"/>
      {round?.fromParent&&<div className='mb-3'><KidsSourceBadge/></div>}
      <KidsPanel className='flex items-center justify-between px-4 py-2 mb-4'>
        <span className='text-base font-bold text-gray-600'>Round {Math.min(index + 1, totalRounds)}/{totalRounds}</span>
        <span className='text-base font-bold text-green-600'>Answered {answers.length}</span>
      </KidsPanel>

      {phase === "loading" || !round ? (
        <div className='text-center py-20'>
          <span className='text-5xl kids-float inline-block'>🐾</span>
          <p className='text-gray-500 mt-4 text-lg'>Loading…</p>
        </div>
      ) : (
        <>
          <KidsPanel level="raised" solid className='p-8 text-center mb-6'>
            <p className='text-8xl mb-4'>{round.emoji}</p>
            <p className='text-gray-600 text-lg'>What animal is this?</p>
          </KidsPanel>

          <div className='grid grid-cols-2 gap-3 mb-4'>
            {round.options.map((opt) => (
              <button
                key={opt}
                onClick={() => setSelected(opt)}
                className={`ks-option ks-focusable p-4 rounded-2xl font-bold text-lg min-h-[56px] ${selected === opt ? "ks-option-selected" : "text-gray-700"}`}
              >
                {opt}
              </button>
            ))}
          </div>

          {selected && (
            <KidsButton onClick={handleNext} className="w-full">
              {index + 1 < totalRounds ? "Next Animal" : "See Results"}
            </KidsButton>
          )}
        </>
      )}
    </KidsScreen>
  )
}

export default GuessTheAnimal
