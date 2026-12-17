import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { useNavigate } from 'react-router-dom'
import KidsScreen from '../../components/kids/KidsScreen'
import KidsBackButton from '../../components/kids/KidsBackButton'
import KidsPanel from '../../components/kids/KidsPanel'
import KidsEmptyState from '../../components/kids/KidsEmptyState'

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

const formatDue = (dueDate) => {
  if (!dueDate) return "No due date"
  try {
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(dueDate))
  } catch {
    return "No due date"
  }
}

function KidsAssignments() {
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    axios.get(`${serverUrl}/api/kids/assignments`, { withCredentials: true })
      .then((result) => { if (active) setAssignments(result.data.assignments || []) })
      .catch(() => { if (active) setError("We could not load your assignments. Please try again.") })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <KidsScreen tint="amber">
      <KidsBackButton onClick={() => navigate("/kids")} label="Back"/>
      <h1 className='text-2xl font-bold text-purple-700 mb-2'>📋 My Assignments</h1>
      <p className='text-gray-600 text-base mb-5'>Things your parent asked you to do.</p>

      {error && <p role='alert' className='rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600 mb-4'>{error}</p>}

      {loading ? (
        <div className='ks-glass ks-panel rounded-full px-5 py-3 text-center text-gray-600 text-lg'>Loading assignments…</div>
      ) : assignments.length === 0 ? (
        <KidsEmptyState emoji="🎒" title="No assignments yet" message="When your parent gives you a task, it will appear here."/>
      ) : (
        <div className='space-y-3'>
          {assignments.map((assignment) => {
            const meta = TYPE_META[assignment.type] || { icon: "📋", label: "Task" }
            return (
              <div
                key={assignment._id}
                role='button'
                tabIndex={0}
                aria-label={`${assignment.title}, ${STATUS_LABEL[assignment.status] || assignment.status}`}
                onClick={() => navigate(`/kids/assignments/${assignment._id}`)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(`/kids/assignments/${assignment._id}`) } }}
                className='ks-glass ks-panel ks-focusable ks-hover-lift rounded-3xl p-4 cursor-pointer'
              >
                <div className='flex items-start gap-3'>
                  <span aria-hidden='true' className='text-3xl shrink-0'>{meta.icon}</span>
                  <div className='min-w-0 flex-1'>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <p className='font-bold text-gray-800 truncate'>{assignment.title}</p>
                      <span className={`text-[11px] font-bold px-2 py-1 rounded-full ${STATUS_TONE[assignment.status] || STATUS_TONE.PENDING}`}>
                        {STATUS_LABEL[assignment.status] || assignment.status}
                      </span>
                    </div>
                    <p className='text-sm text-gray-500 mt-0.5'>
                      {meta.label} · Due {formatDue(assignment.dueDate)} · ⭐ {assignment.starReward}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </KidsScreen>
  )
}

export default KidsAssignments
