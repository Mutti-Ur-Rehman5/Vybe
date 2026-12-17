import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { useNavigate, useParams } from 'react-router-dom'
import KidsScreen from '../../components/kids/KidsScreen'
import KidsBackButton from '../../components/kids/KidsBackButton'
import KidsButton from '../../components/kids/KidsButton'
import KidsPanel from '../../components/kids/KidsPanel'
import KidsImage from '../../components/kids/KidsImage'
import KidsChip from '../../components/kids/KidsChip'
import KidsProgress from '../../components/kids/KidsProgress'

const TYPE_META = {
  quiz: { icon: "🧠", label: "Quiz" },
  story: { icon: "📖", label: "Story" },
  game: { icon: "🎮", label: "Game" },
  free: { icon: "⭐", label: "Task" }
}

const STATUS_LABEL = {
  PENDING: "To do",
  OVERDUE: "Overdue",
  AWAITING_PARENT: "Waiting for parent",
  DONE: "Done"
}

const STATUS_TONE = {
  PENDING: "bg-blue-100 text-blue-700",
  OVERDUE: "bg-rose-100 text-rose-700",
  AWAITING_PARENT: "bg-amber-100 text-amber-700",
  DONE: "bg-green-100 text-green-700"
}

const GAME_ROUTES = {
  "word-scramble": "word-scramble",
  "odd-one-out": "odd-one-out",
  "pattern-finder": "pattern-finder",
  "memory-match": "memory-match",
  animal: "animal",
  truefalse: "true-false"
}

const formatDue = (dueDate) => {
  if (!dueDate) return "No due date"
  try {
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(dueDate))
  } catch {
    return "No due date"
  }
}

function KidsAssignmentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [assignment, setAssignment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [acting, setActing] = useState(false)

  const load = async () => {
    try {
      const result = await axios.get(`${serverUrl}/api/kids/assignments/${id}`, { withCredentials: true })
      setAssignment(result.data.assignment)
      setError("")
    } catch (err) {
      setError(err?.response?.data?.message || "We could not find that assignment.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    if (!assignment) return
    setError("")
    if (assignment.type === "quiz") return navigate(`/kids/quiz?assignment=${assignment._id}`)
    if (assignment.type === "game" && assignment.gameType) {
      const route = GAME_ROUTES[assignment.gameType]
      if (route) return navigate(`/kids/games/${route}?assignment=${assignment._id}`)
      setError("This game is not available right now.")
      return
    }
    if (assignment.type === "story") {
      try {
        // The server may already consider this story read (e.g. it was read before
        // the assignment existed). In that case it returns mode "done" and awards
        // the bonus once, so reload instead of opening the reader.
        const result = await axios.post(`${serverUrl}/api/kids/assignments/${assignment._id}/start`, {}, { withCredentials: true })
        if (result.data.mode === "done") {
          await load()
          return
        }
        if (result.data.mode === "story" && result.data.storyId) {
          return navigate(`/kids/stories?story=${result.data.storyId}&assignment=${assignment._id}`)
        }
        setError("This assignment is not ready yet.")
      } catch (err) {
        setError(err?.response?.data?.message || "Could not start this assignment.")
      }
      return
    }
    setError("This assignment is not ready yet.")
  }

  const markFreeDone = async () => {
    setActing(true)
    setError("")
    try {
      await axios.post(`${serverUrl}/api/kids/assignments/${assignment._id}/free-complete`, {}, { withCredentials: true })
      await load()
    } catch (err) {
      setError(err?.response?.data?.message || "We could not save that. Please try again.")
    } finally {
      setActing(false)
    }
  }

  if (loading) {
    return (
      <KidsScreen tint="amber">
        <KidsBackButton onClick={() => navigate("/kids/assignments")} label="Back"/>
        <div className='ks-glass ks-panel rounded-full px-5 py-3 mt-10 text-center text-gray-600 text-lg'>Loading assignment…</div>
      </KidsScreen>
    )
  }

  if (error && !assignment) {
    return (
      <KidsScreen tint="amber">
        <KidsBackButton onClick={() => navigate("/kids/assignments")} label="Back"/>
        <div className='text-center mt-10'>
          <span className='text-6xl inline-block mb-4'>🙈</span>
          <h1 className='text-2xl font-bold text-purple-700 mb-3'>Assignment not found</h1>
          <p className='text-gray-600 text-lg mb-6'>{error}</p>
          <KidsButton onClick={() => navigate("/kids/assignments")}>Back to Assignments</KidsButton>
        </div>
      </KidsScreen>
    )
  }

  if (!assignment) return null

  const meta = TYPE_META[assignment.type] || { icon: "📋", label: "Task" }
  const status = assignment.status
  const completion = assignment.completion
  const done = status === "DONE"
  const awaiting = status === "AWAITING_PARENT"
  const percent = completion?.percent || 0

  return (
    <KidsScreen tint="amber">
      <KidsBackButton onClick={() => navigate("/kids/assignments")} label="Back"/>

      <div className='flex items-center gap-2 flex-wrap mb-3'>
        <span aria-hidden='true' className='text-3xl'>{meta.icon}</span>
        <span className={`text-xs font-bold px-3 py-1 rounded-full ${STATUS_TONE[status] || STATUS_TONE.PENDING}`}>
          {STATUS_LABEL[status] || status}
        </span>
        <KidsChip className='text-amber-600 text-sm'>⭐ {assignment.starReward}</KidsChip>
      </div>

      <h1 className='text-2xl font-bold text-purple-700 mb-2'>{assignment.title}</h1>
      <p className='text-gray-500 text-base mb-4'>Due {formatDue(assignment.dueDate)}</p>

      {assignment.image && (
        <KidsImage
          src={assignment.image}
          alt={`Illustration for ${assignment.title}`}
          width={400}
          height={220}
          className='w-full h-auto rounded-3xl mb-4 ks-raised'
        />
      )}

      {assignment.instructions && (
        <KidsPanel solid className='p-5 mb-4'>
          <p className='text-gray-700 leading-relaxed text-lg whitespace-pre-wrap'>{assignment.instructions}</p>
        </KidsPanel>
      )}

      {assignment.type === "quiz" && assignment.quizBundle && (
        <p className='text-gray-600 text-base mb-4'>🧠 {assignment.quizBundle.itemCount} question(s) in this quiz.</p>
      )}
      {assignment.type === "story" && assignment.story && (
        <p className='text-gray-600 text-base mb-4'>📖 {assignment.story.title}</p>
      )}
      {assignment.type === "game" && (
        <p className='text-gray-600 text-base mb-4'>
          🎮 Score {assignment.targetScore} or more to finish this game.
        </p>
      )}

      {error && assignment && <p role='alert' className='rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600 mb-4'>{error}</p>}

      {done ? (
        <KidsPanel className='p-5 text-center bg-green-50'>
          <span className='text-4xl block mb-2'>🎉</span>
          <p className='text-green-700 font-bold text-xl'>Assignment complete!</p>
          {completion && completion.total > 0 && (
            <p className='text-green-700 text-base mt-1'>Score: {completion.score}/{completion.total} ({percent}%)</p>
          )}
          {completion?.timeSpentSeconds > 0 && (
            <p className='text-gray-600 text-base mt-1'>Time: {Math.round(completion.timeSpentSeconds / 60)} min</p>
          )}
          <p className='text-gray-600 text-base mt-2'>Great work! ⭐</p>
        </KidsPanel>
      ) : awaiting ? (
        <KidsPanel className='p-5 text-center bg-amber-50'>
          <span className='text-4xl block mb-2'>⏳</span>
          <p className='text-amber-700 font-bold text-xl'>Waiting for your parent</p>
          <p className='text-gray-600 text-base mt-1'>You marked this done. Your parent will confirm it soon.</p>
        </KidsPanel>
      ) : (
        <div className='space-y-3'>
          {completion && completion.total > 0 && completion.percent > 0 && (
            <KidsProgress value={completion.percent} total={100} label={`Best score ${completion.percent}%`}/>
          )}
          {assignment.type === "free" ? (
            <KidsButton onClick={markFreeDone} loading={acting} className='w-full'>I finished this! ⭐</KidsButton>
          ) : (
            <KidsButton onClick={start} className='w-full'>Start {meta.label}</KidsButton>
          )}
          {status === "OVERDUE" && (
            <p className='text-center text-rose-600 font-semibold text-base'>This is overdue, but you can still finish it!</p>
          )}
        </div>
      )}
    </KidsScreen>
  )
}

export default KidsAssignmentDetail
