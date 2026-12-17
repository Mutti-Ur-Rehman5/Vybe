import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import KidsScreen from '../../../components/kids/KidsScreen'
import KidsBackButton from '../../../components/kids/KidsBackButton'
import KidsPanel from '../../../components/kids/KidsPanel'
import GameResult from './GameResult'
import GameBanner from './GameBanner'
import KidsSourceBadge from '../../../components/kids/KidsSourceBadge'
import { startGame, submitGame } from './gameApi'

function MemoryMatch() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const assignmentId = searchParams.get("assignment")
  const [session, setSession] = useState(null)
  const [cards, setCards] = useState([])
  const [first, setFirst] = useState(null)
  const [pairs, setPairs] = useState([])
  const [lock, setLock] = useState(false)
  const [phase, setPhase] = useState("loading")
  const [result, setResult] = useState(null)

  const load = async () => {
    setPhase("loading"); setCards([]); setFirst(null); setPairs([]); setLock(false); setResult(null)
    try {
      const data = await startGame("memory-match", undefined, assignmentId)
      if (data.mode === "done" || data.mode === "quiz" || data.mode === "story") {
        navigate(assignmentId ? `/kids/assignments/${assignmentId}` : "/kids/games")
        return
      }
      setSession(data)
      setCards(data.board.map(v => ({ value: v, flipped: false, matched: false })))
      setPhase("play")
    } catch (error) {
      console.log(error); setPhase("error")
    }
  }
  useEffect(() => { load() }, [])

  const pairCount = session?.totalRounds || 0

  const finish = async (finalPairs) => {
    try {
      const res = await submitGame("memory-match", session.sessionId, finalPairs)
      setResult(res); setPhase("result")
    } catch (error) { console.log(error) }
  }

  const handleFlip = (i) => {
    if (lock || phase !== "play") return
    const card = cards[i]
    if (!card || card.flipped || card.matched) return
    if (first === null) {
      setCards(cs => cs.map((c, idx) => idx === i ? { ...c, flipped: true } : c))
      setFirst(i)
      return
    }
    if (first === i) return

    const firstCard = cards[first]
    const newPairs = firstCard.value === card.value ? [...pairs, [first, i]] : null
    setCards(cs => cs.map((c, idx) => idx === i ? { ...c, flipped: true } : c))

    if (newPairs) {
      setPairs(newPairs)
      setTimeout(() => {
        setCards(cs => cs.map((c, idx) => (idx === first || idx === i) ? { ...c, matched: true } : c))
        setFirst(null)
        if (newPairs.length === pairCount) finish(newPairs)
      }, 450)
    } else {
      setLock(true)
      setTimeout(() => {
        setCards(cs => cs.map((c, idx) => (idx === first || idx === i) ? { ...c, flipped: false } : c))
        setFirst(null); setLock(false)
      }, 800)
    }
  }

  if (phase === "result" && result) {
    const assignmentInfo = result.assignment ? { ...result.assignment, awardedNow: result.assignment.starsAwarded } : null
    return <GameResult icon="🃏" title="Memory Match" score={result.correctCount} total={result.totalQuestions} starsEarned={result.starsEarned} totalStars={result.totalStars} capped={result.capped} results={result.results} onPlayAgain={assignmentId?undefined:load} onBack={() => navigate(assignmentId?`/kids/assignments/${assignmentId}`:"/kids/games")} backLabel={assignmentId?"Back to Assignment":"More Games"} assignment={assignmentInfo} tint="purple"/>
  }

  return (
    <KidsScreen tint="purple">
      <KidsBackButton onClick={() => navigate(assignmentId?`/kids/assignments/${assignmentId}`:"/kids/games")} label="Back"/>
      <GameBanner game="memory-match"/>
      {session?.rounds?.[0]?.fromParent&&<div className='mb-3'><KidsSourceBadge/></div>}
      <KidsPanel className='flex items-center justify-between px-4 py-2 mb-4'>
        <span className='text-base font-bold text-gray-600'>Memory Match</span>
        <span className='text-base font-bold text-purple-600'>Pairs {pairs.length}/{pairCount||"?"}</span>
      </KidsPanel>

      {phase === "loading" ? (
        <div className='text-center py-20'>
          <span className='text-5xl kids-float inline-block'>🃏</span>
          <p className='text-gray-500 mt-4 text-lg'>Shuffling cards…</p>
        </div>
      ) : (
        <>
          <KidsPanel level="raised" solid className='p-4 text-center mb-6'>
            <p className='text-gray-600 text-lg'>Find all the matching pairs! 🃏</p>
          </KidsPanel>

          <div className='grid grid-cols-4 gap-2'>
            {cards.map((card, i) => {
              const shown = card.flipped || card.matched
              return (
                <button
                  key={i}
                  onClick={() => handleFlip(i)}
                  aria-label={shown ? String(card.value) : `Hidden card ${i+1}`}
                  className={`ks-focusable aspect-square rounded-2xl text-4xl flex items-center justify-center min-h-[64px] ${
                    card.matched
                      ? "ks-card-matched"
                      : shown
                        ? "ks-option"
                        : "ks-raised bg-gradient-to-br from-purple-400 to-pink-400 border-2 border-purple-300"
                  }`}
                >
                  {shown ? card.value : <span className='text-white text-2xl'>?</span>}
                </button>
              )
            })}
          </div>
        </>
      )}
    </KidsScreen>
  )
}

export default MemoryMatch
