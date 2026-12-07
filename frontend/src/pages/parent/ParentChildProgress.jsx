import React, { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import {
  IoArrowBack, IoStar, IoCheckmarkCircle, IoGameController, IoBook,
  IoTime, IoChatbubbles, IoTrophy
} from "react-icons/io5"
import ParentLayout from "../../components/parent/ParentLayout"
import KidsPanel from "../../components/kids/KidsPanel"
import KidsImage from "../../components/kids/KidsImage"
import { avatarFor, badgeImage } from "../../components/kids/kidsImages"
import parentApi from "../../parentApi"

function WeeklyBars({ data }) {
  const max = Math.max(1, ...data.map((day) => day.count))
  return (
    <div className='flex items-end gap-2 h-28' role='img' aria-label='Weekly child activity chart'>
      {data.map((day) => (
        <div key={day.date} className='flex-1 flex flex-col items-center gap-1'>
          <span className='text-[10px] font-bold text-gray-500'>{day.count}</span>
          <div className='w-full rounded-t-xl bg-gradient-to-t from-emerald-400 to-sky-400' style={{ height: `${Math.max(6, (day.count / max) * 72)}px` }}/>
          <span className='text-[10px] text-gray-500'>{new Date(`${day.date}T00:00:00`).toLocaleDateString([], { weekday: "narrow" })}</span>
        </div>
      ))}
    </div>
  )
}

function Stat({ label, value, tone, icon }) {
  return (
    <KidsPanel className='p-4'>
      <div className={`flex items-center gap-2 ${tone}`}>{icon}<span className='text-2xl font-bold'>{value}</span></div>
      <p className='text-xs font-semibold text-gray-600 mt-1'>{label}</p>
    </KidsPanel>
  )
}

function ParentChildProgress() {
  const { childId } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    setLoading(true)
    parentApi.get(`/children/${childId}`)
      .then((result) => { if (active) setData(result.data) })
      .catch((err) => { if (active) setError(err.response?.data?.message || "Could not load this child's progress") })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [childId])

  const summary = data?.summary || {}

  return (
    <ParentLayout title={data?.child?.name ? `${data.child.name}'s Progress` : "Child Progress"} subtitle='Learning progress for this child only'>
      <div className='space-y-4'>
        <Link to='/parent/children' className='ks-focusable min-h-[44px] inline-flex items-center gap-2 px-2 rounded-full text-sm font-semibold text-gray-600 hover:text-purple-700'>
          <IoArrowBack className='w-5 h-5'/> Back to My Children
        </Link>

        {error && <p className='rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600' role='alert'>{error}</p>}

        {loading ? (
          <KidsPanel className='p-6 text-center text-gray-500'><span role='status'>Loading progress...</span></KidsPanel>
        ) : !data ? null : (
          <>
            <KidsPanel floating className='p-5'>
              <div className='flex items-center gap-3'>
                <KidsImage
                  src={data.child.avatar || avatarFor(data.child.name || "child")}
                  alt={`${data.child.name} avatar`}
                  width={64}
                  height={64}
                  className='w-16 h-16 rounded-full object-cover bg-white/70'
                />
                <div className='min-w-0 flex-1'>
                  <h2 className='text-xl font-bold text-gray-800 truncate'>{data.child.name}</h2>
                  <p className='text-sm text-gray-500 truncate'>@{data.child.userName}</p>
                  <p className='text-xs text-gray-500 mt-1'>{summary.weeklyTotal} activities in the last 7 days</p>
                </div>
                <Link
                  to={`/parent/safety?child=${data.child._id}`}
                  className='ks-focusable min-h-[44px] inline-flex items-center gap-2 px-3 rounded-full bg-white/80 text-purple-700 text-sm font-semibold border border-purple-200'
                >
                  <IoChatbubbles className='w-4 h-4'/> Safety
                </Link>
              </div>
            </KidsPanel>

            <div className='grid grid-cols-2 lg:grid-cols-4 gap-3'>
              <Stat label='Stars' value={summary.stars || 0} tone='text-amber-600' icon={<IoStar className='w-5 h-5'/>}/>
              <Stat label='Average score' value={`${summary.averageScore || 0}%`} tone='text-emerald-600' icon={<IoCheckmarkCircle className='w-5 h-5'/>}/>
              <Stat label='Games played' value={summary.gamesPlayed || 0} tone='text-blue-600' icon={<IoGameController className='w-5 h-5'/>}/>
              <Stat label='Stories read' value={summary.storiesRead || 0} tone='text-pink-600' icon={<IoBook className='w-5 h-5'/>}/>
            </div>

            <KidsPanel className='p-5'>
              <h3 className='font-bold text-gray-800 mb-3'>Weekly activity</h3>
              <WeeklyBars data={summary.weeklyActivity || []}/>
            </KidsPanel>

            <div className='grid gap-4 lg:grid-cols-2'>
              <KidsPanel className='p-5'>
                <h3 className='font-bold text-gray-800 mb-3'>Quiz categories</h3>
                {data.categories.length === 0 ? (
                  <p className='text-sm text-gray-500'>No quizzes completed yet.</p>
                ) : (
                  <ul className='space-y-3'>
                    {data.categories.map((category) => (
                      <li key={category.category}>
                        <div className='flex items-center justify-between text-sm mb-1'>
                          <span className='font-semibold capitalize text-gray-700'>{category.category}</span>
                          <span className='text-gray-500'>{category.averageScore}% · {category.attempts} attempts</span>
                        </div>
                        <div className='h-2.5 rounded-full bg-gray-100 overflow-hidden'>
                          <div className='h-full rounded-full bg-gradient-to-r from-purple-400 to-pink-400' style={{ width: `${category.averageScore}%` }}/>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </KidsPanel>

              <KidsPanel className='p-5'>
                <h3 className='font-bold text-gray-800 mb-3'>Games</h3>
                {data.games.length === 0 ? (
                  <p className='text-sm text-gray-500'>No games played yet.</p>
                ) : (
                  <ul className='space-y-3'>
                    {data.games.map((game) => (
                      <li key={game.gameType}>
                        <div className='flex items-center justify-between text-sm mb-1'>
                          <span className='font-semibold capitalize text-gray-700'>{String(game.gameType).replace(/-/g, " ")}</span>
                          <span className='text-gray-500'>{game.averageScore}% · {game.plays} plays</span>
                        </div>
                        <div className='h-2.5 rounded-full bg-gray-100 overflow-hidden'>
                          <div className='h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400' style={{ width: `${game.averageScore}%` }}/>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </KidsPanel>
            </div>

            <KidsPanel className='p-5 overflow-x-auto'>
              <h3 className='font-bold text-gray-800 mb-3'>Recent quizzes</h3>
              {data.recentQuizzes.length === 0 ? (
                <p className='text-sm text-gray-500'>No quizzes completed yet.</p>
              ) : (
                <table className='w-full min-w-[520px] text-sm'>
                  <thead>
                    <tr className='text-left text-gray-500 border-b border-white/70'>
                      <th className='py-2 pr-3 font-semibold'>Category</th>
                      <th className='py-2 pr-3 font-semibold'>Score</th>
                      <th className='py-2 pr-3 font-semibold'>Stars</th>
                      <th className='py-2 font-semibold'>Completed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentQuizzes.map((quiz, index) => (
                      <tr key={`${quiz.completedAt}-${index}`} className='border-b border-white/50 last:border-0'>
                        <td className='py-2 pr-3 capitalize text-gray-700'>{quiz.category}</td>
                        <td className='py-2 pr-3 text-gray-700'>{quiz.score}/{quiz.totalQuestions} ({quiz.percent}%)</td>
                        <td className='py-2 pr-3 text-amber-600 font-semibold'>{quiz.starsEarned}</td>
                        <td className='py-2 text-gray-500'>{new Date(quiz.completedAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </KidsPanel>

            <div className='grid gap-4 lg:grid-cols-2'>
              <KidsPanel className='p-5'>
                <h3 className='font-bold text-gray-800 mb-3 inline-flex items-center gap-2'><IoTrophy className='w-5 h-5 text-amber-600'/> Badges</h3>
                {summary.badges.length === 0 ? (
                  <p className='text-sm text-gray-500'>No badges earned yet.</p>
                ) : (
                  <ul className='flex flex-wrap gap-2'>
                    {summary.badges.map((badge) => (
                      <li key={`${badge.badgeId}-${badge.earnedAt}`} className='inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5'>
                        <KidsImage src={badgeImage(badge.badgeId)} alt={`${badge.name} badge`} width={24} height={24} className='w-6 h-6'/>
                        <span className='text-sm font-semibold text-gray-700'>{badge.name}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </KidsPanel>

              <KidsPanel className='p-5'>
                <h3 className='font-bold text-gray-800 mb-3 inline-flex items-center gap-2'><IoBook className='w-5 h-5 text-pink-600'/> Stories read</h3>
                {data.stories.length === 0 ? (
                  <p className='text-sm text-gray-500'>No stories completed yet.</p>
                ) : (
                  <ul className='space-y-2'>
                    {data.stories.map((story) => (
                      <li key={story._id} className='flex items-center gap-2'>
                        <KidsImage src={story.coverImage} alt={`${story.title} cover`} width={40} height={40} className='w-10 h-10 rounded-xl object-cover bg-white/70'/>
                        <div className='min-w-0'>
                          <p className='text-sm font-semibold text-gray-700 truncate'>{story.title}</p>
                          <p className='text-[11px] text-gray-500 capitalize'>{story.category}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </KidsPanel>
            </div>

            <KidsPanel className='p-4 flex items-center gap-2 text-sm text-gray-500'>
              <IoTime className='w-4 h-4'/> Drawings this week: <b className='text-gray-700'>{summary.drawings || 0}</b>
              {summary.currentBadge && <span className='ml-auto inline-flex items-center gap-1 text-xs font-semibold text-purple-700'><IoStar className='w-4 h-4'/> Current badge: {summary.currentBadge}</span>}
            </KidsPanel>
          </>
        )}
      </div>
    </ParentLayout>
  )
}

export default ParentChildProgress
