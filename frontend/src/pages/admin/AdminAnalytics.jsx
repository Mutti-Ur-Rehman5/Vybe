import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminLoading from '../../components/admin/AdminLoading'

function AdminAnalytics() {
  const [data,setData]=useState(null)
  const [loading,setLoading]=useState(true)

  useEffect(()=>{
    const fetch=async ()=>{
      try {
        const result=await axios.get(`${serverUrl}/api/admin/mgmt/analytics`,{withCredentials:true})
        setData(result.data)
      } catch (error) {console.log(error)}
      setLoading(false)
    }
    fetch()
  },[])

  if(loading) return <AdminLoading/>

  const T=()=>data.totals||{}
  const C=()=>data.content||{}
  const E=()=>data.engagement||{}
  const M=()=>data.moderation||{}
  const K=()=>data.kidsEngagement||{}

  return (
    <AdminLayout title="Analytics" subtitle="Platform usage and engagement overview">
      <Section title="User Totals">
        <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
          <Stat label="Adults" value={T().adults||0} tone="text-pink-600"/>
          <Stat label="Kids" value={T().kids||0} tone="text-blue-600"/>
          <Stat label="Admins" value={T().admins||0} tone="text-purple-600"/>
          <Stat label="Total Users" value={T().users||0} tone="text-green-600"/>
        </div>
      </Section>

      <Section title="Content Volume">
        <div className='grid grid-cols-2 md:grid-cols-5 gap-3'>
          <Stat label="Posts" value={C().posts||0} tone="text-indigo-600"/>
          <Stat label="Loops" value={C().loops||0} tone="text-cyan-600"/>
          <Stat label="Stories" value={C().stories||0} tone="text-amber-600"/>
          <Stat label="Posts Today" value={C().postsToday||0} tone="text-red-600"/>
          <Stat label="Loops Today" value={C().loopsToday||0} tone="text-teal-600"/>
        </div>
      </Section>

      <Section title="Engagement">
        <div className='grid grid-cols-2 md:grid-cols-5 gap-3'>
          <Stat label="Quizzes" value={E().quizzes||0} tone="text-blue-600"/>
          <Stat label="Total Stars" value={E().totalStars||0} tone="text-yellow-600"/>
          <Stat label="Chats" value={E().chats||0} tone="text-green-600"/>
          <Stat label="Flagged Chats" value={E().flaggedChats||0} tone="text-red-600"/>
          <Stat label="Active Today" value={data.activeToday||0} tone="text-purple-600"/>
        </div>
      </Section>

      <Section title="Kids Mode Engagement">
        <div className='grid grid-cols-1 md:grid-cols-4 gap-3 mb-3'>
          <Stat label="Avg Stars / Child" value={K().avgStarsPerChild||0} tone="text-yellow-600"/>
          <Stat label="Active Children" value={K().activeChildren||0} tone="text-blue-600"/>
        </div>
        {K().topCategory&&(
          <div className='text-sm text-gray-700 space-y-1 mb-2'>
            <p>🏆 Most Popular Quiz Category: <span className='font-semibold capitalize'>{K().topCategory.category}</span> ({K().topCategory.attempts} attempts, ⭐ {K().topCategory.totalStars})</p>
          </div>
        )}
        {K().topWeek&&(
          <p className='text-sm text-gray-700'>📅 Most Active Week: <span className='font-semibold'>{K().topWeek.week}</span> ({K().topWeek.attempts} quizzes, ⭐ {K().topWeek.totalStars})</p>
        )}
        {!K().topCategory&&<p className='text-sm text-gray-500'>No quiz activity yet.</p>}
      </Section>

      <Section title="Moderation Activity">
        <div className='grid grid-cols-2 md:grid-cols-5 gap-3'>
          <Stat label="Rejected" value={M().rejected||0} tone="text-red-600"/>
          <Stat label="Restored" value={M().restored||0} tone="text-green-600"/>
          <Stat label="Overturned" value={M().overturned||0} tone="text-amber-600"/>
          <Stat label="Deleted" value={M().deleted||0} tone="text-gray-600"/>
          <Stat label="Flagged by AI" value={M().flaggedByAI||0} tone="text-purple-600"/>
        </div>
      </Section>

      <Section title="Signups (Last 7 Days)">
        <div className='grid grid-cols-2 md:grid-cols-5 gap-3'>
          {(data.sevenDaySignups||[]).map(s=>(
            <Stat key={s._id} label={s._id} value={s.count} tone="text-indigo-600"/>
          ))}
          {(data.sevenDaySignups||[]).length===0&&<p className='text-gray-500 col-span-full text-sm'>No signups recorded yet.</p>}
        </div>
      </Section>
    </AdminLayout>
  )
}

function Section({title,children}){
  return (
    <div className='ks-glass ks-glass-strong rounded-3xl p-4 sm:p-5 mb-4'>
      <h2 className='font-bold text-gray-800 mb-3'>{title}</h2>
      {children}
    </div>
  )
}

function Stat({label,value,tone}){
  return (
    <div className='ks-glass ks-raised rounded-2xl p-4'>
      <p className={`text-2xl font-bold ${tone}`}>{value}</p>
      <p className='text-xs font-semibold mt-1 text-gray-600'>{label}</p>
    </div>
  )
}

export default AdminAnalytics
