import React from "react"
import { Link } from "react-router-dom"
import { IoStar, IoCheckmarkCircle, IoGameController, IoBook } from "react-icons/io5"
import KidsPanel from "../kids/KidsPanel"
import KidsImage from "../kids/KidsImage"
import { avatarFor } from "../kids/kidsImages"

function MiniStat({ icon, label, value, tone = "text-purple-700" }) {
  return (
    <div className='rounded-2xl bg-white/60 px-2 py-2 text-center'>
      <div className={`flex items-center justify-center gap-1 ${tone}`}>{icon}<span className='text-base font-bold'>{value}</span></div>
      <p className='text-[11px] text-gray-500 font-semibold truncate'>{label}</p>
    </div>
  )
}

function ParentChildCard({ child, hrefBase = "/parent/children" }) {
  return (
    <KidsPanel className='p-4'>
      <div className='flex items-center gap-3'>
        <KidsImage
          src={child.avatar || avatarFor(child.name || "child")}
          alt={`${child.name || "Child"} avatar`}
          width={56}
          height={56}
          className='w-14 h-14 rounded-full object-cover shrink-0 bg-white/70'
        />
        <div className='min-w-0 flex-1'>
          <p className='font-bold text-gray-800 truncate'>{child.name}</p>
          <p className='text-xs text-gray-500 truncate'>@{child.userName}</p>
        </div>
        <Link
          to={`${hrefBase}/${child._id}`}
          className='ks-focusable min-h-[44px] inline-flex items-center px-3 rounded-full bg-purple-600 text-white text-sm font-semibold hover:bg-purple-700'
        >
          Progress
        </Link>
      </div>

      <div className='grid grid-cols-4 gap-2 mt-3'>
        <MiniStat icon={<IoStar className='w-4 h-4'/>} label='Stars' value={child.stars} tone='text-amber-600'/>
        <MiniStat icon={<IoCheckmarkCircle className='w-4 h-4'/>} label='Avg score' value={`${child.averageScore}%`} tone='text-emerald-600'/>
        <MiniStat icon={<IoGameController className='w-4 h-4'/>} label='Games' value={child.gamesPlayed} tone='text-blue-600'/>
        <MiniStat icon={<IoBook className='w-4 h-4'/>} label='Stories' value={child.storiesRead} tone='text-pink-600'/>
      </div>

      <div className='mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500'>
        <span>{child.quizzesTaken} quizzes taken</span>
        <span>{child.badgeCount} badges</span>
        <span>{child.weeklyTotal} activities this week</span>
      </div>
    </KidsPanel>
  )
}

export default ParentChildCard
