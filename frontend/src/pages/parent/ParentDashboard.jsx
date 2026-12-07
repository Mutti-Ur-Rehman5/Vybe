import React, { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { useSelector } from "react-redux"
import { IoStar, IoPeople, IoSparkles, IoCheckmarkCircle, IoArrowForward } from "react-icons/io5"
import ParentLayout from "../../components/parent/ParentLayout"
import KidsPanel from "../../components/kids/KidsPanel"
import ParentChildCard from "../../components/parent/ParentChildCard"
import PendingApprovals from "../../components/parent/PendingApprovals"
import parentApi from "../../parentApi"

function WeeklyBars({ data }) {
  const max = Math.max(1, ...data.map((day) => day.count))
  return (
    <div className='flex items-end gap-2 h-24' role='img' aria-label='Weekly activity chart'>
      {data.map((day) => (
        <div key={day.date} className='flex-1 flex flex-col items-center gap-1'>
          <span className='text-[10px] font-bold text-gray-500'>{day.count}</span>
          <div className='w-full rounded-t-xl bg-gradient-to-t from-purple-400 to-pink-400' style={{ height: `${Math.max(6, (day.count / max) * 64)}px` }}/>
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

function ParentDashboard() {
  const { parentData } = useSelector((state) => state.parent)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    parentApi.get("/children")
      .then((result) => { if (active) setData(result.data) })
      .catch((err) => { if (active) setError(err.response?.data?.message || "Could not load your children") })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const children = data?.children || []
  const totals = data?.totals || {}
  const weekly = data?.weekly || []

  return (
    <ParentLayout
      title='Parent Dashboard'
      subtitle={parentData?.email ? `Signed in as ${parentData.email}` : "Welcome to the Parent Portal"}
    >
      <div className='space-y-4'>
        <KidsPanel floating className='p-5 sm:p-6'>
          <div className='flex items-start gap-3'>
            <span className='w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center shadow-md shrink-0'>
              <IoSparkles className='w-6 h-6'/>
            </span>
            <div className='min-w-0'>
              <h2 className='text-xl font-bold text-gray-800'>Welcome{parentData?.name ? `, ${parentData.name}` : ""}</h2>
              <p className='text-sm text-gray-600 mt-1'>A quick view of your children&apos;s learning. Only children linked to your parent email appear here.</p>
            </div>
          </div>
        </KidsPanel>

        {error && <p className='rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600' role='alert'>{error}</p>}

        {loading ? (
          <KidsPanel className='p-6 text-center text-gray-500'><span role='status'>Loading your children...</span></KidsPanel>
        ) : (
          <>
            <div className='grid grid-cols-2 lg:grid-cols-4 gap-3'>
              <Stat label='Linked children' value={totals.children || 0} tone='text-purple-700' icon={<IoPeople className='w-5 h-5'/>}/>
              <Stat label='Total stars' value={totals.stars || 0} tone='text-amber-600' icon={<IoStar className='w-5 h-5'/>}/>
              <Stat label='Quizzes taken' value={totals.quizzesTaken || 0} tone='text-emerald-600' icon={<IoCheckmarkCircle className='w-5 h-5'/>}/>
              <Stat label='Stories read' value={totals.storiesRead || 0} tone='text-pink-600' icon={<IoCheckmarkCircle className='w-5 h-5'/>}/>
            </div>

            {weekly.length > 0 && (
              <KidsPanel className='p-5'>
                <div className='flex items-center justify-between mb-3'>
                  <h3 className='font-bold text-gray-800'>Family activity this week</h3>
                  <span className='text-xs text-gray-500'>Quizzes, games and drawings</span>
                </div>
                <WeeklyBars data={weekly}/>
              </KidsPanel>
            )}

            <div className='flex items-center justify-between'>
              <h3 className='text-lg font-bold text-gray-800'>My children</h3>
              <Link to='/parent/children' className='ks-focusable min-h-[44px] inline-flex items-center gap-1 px-2 rounded-full text-sm font-semibold text-purple-700 hover:underline'>
                View all <IoArrowForward className='w-4 h-4'/>
              </Link>
            </div>

            {children.length === 0 ? (
              <KidsPanel className='p-6 text-center'>
                <p className='text-gray-700 font-semibold'>No children are linked to this email yet.</p>
                <p className='text-sm text-gray-500 mt-1'>Ask the child to sign up with this parent email, or update their parent email first.</p>
              </KidsPanel>
            ) : (
              <div className='grid gap-3 sm:grid-cols-2'>
                {children.slice(0, 4).map((child) => <ParentChildCard key={child._id} child={child}/>) }
              </div>
            )}

            <PendingApprovals compact/>
          </>
        )}
      </div>
    </ParentLayout>
  )
}

export default ParentDashboard
