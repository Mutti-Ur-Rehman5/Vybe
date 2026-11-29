import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { setUserData } from '../../redux/userSlice'
import { clearToken } from '../../auth'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminLoading from '../../components/admin/AdminLoading'

function AdminDashboard() {
  const [stats,setStats]=useState(null)
  const [loading,setLoading]=useState(true)
  const navigate=useNavigate()
  const dispatch=useDispatch()

  const handleLogOut=async()=>{
    try {
      await axios.get(`${serverUrl}/api/auth/signout`,{withCredentials:true})
    } catch {
      // still clear the client session even if the request fails
    }
    clearToken()
    dispatch(setUserData(null))
    navigate("/signin",{replace:true})
  }

  useEffect(()=>{
    const fetchStats=async ()=>{
      try {
        const result=await axios.get(`${serverUrl}/api/admin/dashboard`,{withCredentials:true})
        setStats(result.data)
      } catch (error) {
        console.log(error)
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  },[])

  if(loading){
    return <AdminLoading/>
  }

  const cards=[
    {label:"Kids Users",value:stats?.totalKids||0,icon:"👶",color:"bg-blue-500"},
    {label:"Stories",value:stats?.totalStories||0,icon:"📖",color:"bg-purple-500"},
    {label:"Quiz Questions",value:stats?.totalQuizQuestions||0,icon:"🧠",color:"bg-green-500"},
    {label:"Animals",value:stats?.totalAnimals||0,icon:"🐾",color:"bg-amber-500"},
    {label:"True/False",value:stats?.totalTrueFalse||0,icon:"❓",color:"bg-blue-400"},
    {label:"OTP Requests",value:stats?.totalOtpRequests||0,icon:"🔐",color:"bg-pink-500"},
    {label:"Flagged Chats",value:stats?.flaggedChats||0,icon:"🚩",color:"bg-red-500"}
  ]

  const sections=[
    {label:"User Management",path:"/admin/users",icon:"👥",desc:"Search, activate, deactivate, delete users & reset passwords"},
    {label:"Adult Content",path:"/admin/adult-content",icon:"🖼️",desc:"Review & remove posts, loops, stories, comments"},
    {label:"Analytics",path:"/admin/analytics",icon:"📊",desc:"User totals, content volume, engagement, moderation"},
    {label:"Kids Content",path:"/admin/content",icon:"📚",desc:"Manage stories, quizzes, badges & game assets"},
    {label:"Flagged Chat",path:"/admin/flagged-chat",icon:"🚩",desc:"Review flagged FlockChat messages"},
    {label:"OTP Audit Log",path:"/admin/otp-audit",icon:"🔐",desc:"View approval/denial history"}
  ]

  return (
    <AdminLayout
      title="Admin Dashboard"
      subtitle="Flocksy Kids Mode Administration"
      actions={
        <button onClick={handleLogOut} className='ks-btn ks-focusable min-h-[44px] px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold'>
          Log Out
        </button>
      }
    >
      {/* Stats Grid */}
      <div className='grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6'>
        {cards.map((card,i)=>(
          <div key={i} className='ks-glass ks-raised rounded-3xl p-4 ks-hover-lift'>
            <div className='flex items-center gap-3'>
              <span className={`w-10 h-10 shrink-0 rounded-2xl ${card.color} flex items-center justify-center text-white text-lg shadow`}>{card.icon}</span>
              <div className='min-w-0'>
                <p className='text-2xl font-bold text-gray-800 leading-tight'>{card.value}</p>
                <p className='text-xs text-gray-500 leading-tight'>{card.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Navigation Sections */}
      <div className='grid md:grid-cols-3 gap-3 sm:gap-4'>
        {sections.map((section,i)=>(
          <button
            key={i}
            type='button'
            onClick={()=>navigate(section.path)}
            className='ks-glass ks-panel rounded-3xl p-6 text-left ks-hover-lift ks-focusable'
          >
            <span className='text-3xl block mb-3'>{section.icon}</span>
            <h3 className='text-lg font-bold text-gray-800 mb-1'>{section.label}</h3>
            <p className='text-sm text-gray-500'>{section.desc}</p>
          </button>
        ))}
      </div>
    </AdminLayout>
  )
}

export default AdminDashboard
