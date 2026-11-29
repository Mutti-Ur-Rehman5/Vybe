import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { ClipLoader } from 'react-spinners'
import AdminLayout from '../../components/admin/AdminLayout'

function AdminFlaggedChat() {
  const [messages,setMessages]=useState([])
  const [stats,setStats]=useState(null)
  const [page,setPage]=useState(1)
  const [totalPages,setTotalPages]=useState(1)
  const [total,setTotal]=useState(0)
  const [loading,setLoading]=useState(true)
  const [historyModal,setHistoryModal]=useState(null)
  const [historyLoading,setHistoryLoading]=useState(false)

  const fetchMessages=async (p=1)=>{
    setLoading(true)
    try {
      const result=await axios.get(`${serverUrl}/api/admin/chat/flagged?page=${p}`,{withCredentials:true})
      setMessages(result.data.messages)
      setPage(result.data.page)
      setTotalPages(result.data.totalPages)
      setTotal(result.data.total)
    } catch (error) {console.log(error)}
    setLoading(false)
  }

  const fetchStats=async ()=>{
    try {
      const result=await axios.get(`${serverUrl}/api/admin/chat/stats`,{withCredentials:true})
      setStats(result.data)
    } catch (error) {console.log(error)}
  }

  useEffect(()=>{fetchMessages(page);fetchStats()},[page])

  const handleDismiss=async (id)=>{
    try {
      await axios.put(`${serverUrl}/api/admin/chat/flagged/${id}/dismiss`,{},{withCredentials:true})
      fetchMessages(page)
      fetchStats()
    } catch (error) {console.log(error)}
  }

  const handleDelete=async (id)=>{
    if(!confirm("Permanently delete this message?")) return
    try {
      await axios.delete(`${serverUrl}/api/admin/chat/flagged/${id}`,{withCredentials:true})
      fetchMessages(page)
      fetchStats()
    } catch (error) {console.log(error)}
  }

  const openHistory=async (childId,name)=>{
    if(!childId) return
    setHistoryLoading(true)
    setHistoryModal({childId,name,messages:[]})
    try {
      const result=await axios.get(`${serverUrl}/api/admin/mgmt/chat/child/${childId}?limit=50`,{withCredentials:true})
      setHistoryModal({childId,name,messages:result.data.messages})
    } catch (error) {console.log(error);setHistoryModal(m=>({...m,messages:[]}))}
    setHistoryLoading(false)
  }

  return (
    <AdminLayout title="FlockChat Flagged Messages" subtitle="Review AI-flagged child chat messages">
      {/* Stats */}
      {stats&&(
        <div className='grid grid-cols-3 gap-2 sm:gap-3 mb-5'>
          <div className='ks-glass ks-raised rounded-2xl p-3 sm:p-4 text-center'>
            <p className='text-xl sm:text-2xl font-bold text-gray-800'>{stats.totalMessages}</p>
            <p className='text-[11px] sm:text-xs text-gray-500'>Total Messages</p>
          </div>
          <div className='ks-glass ks-raised rounded-2xl p-3 sm:p-4 text-center'>
            <p className='text-xl sm:text-2xl font-bold text-red-600'>{stats.flaggedMessages}</p>
            <p className='text-[11px] sm:text-xs text-gray-500'>Flagged</p>
          </div>
          <div className='ks-glass ks-raised rounded-2xl p-3 sm:p-4 text-center'>
            <p className='text-xl sm:text-2xl font-bold text-blue-600'>{stats.activeChildren}</p>
            <p className='text-[11px] sm:text-xs text-gray-500'>Active Kids</p>
          </div>
        </div>
      )}

      {loading?<div className='text-center py-10'><ClipLoader size={30} color="#7c3aed"/></div>:messages.length===0?(
        <div className='ks-glass ks-glass-strong rounded-3xl text-center py-16 text-gray-500'>
          <span className='text-4xl block mb-3'>✅</span>
          <p>No flagged messages to review!</p>
        </div>
      ):(
        <div className='space-y-3'>
          <p className='text-sm text-gray-600'>{total} flagged message{total!==1?"s":""}</p>
          {messages.map(msg=>(
            <div key={msg._id} className='ks-glass ks-glass-strong rounded-3xl p-3 sm:p-4'>
              <div className='flex items-start justify-between gap-2 mb-2'>
                <div className='flex items-center gap-2 min-w-0'>
                  <span className='w-9 h-9 shrink-0 rounded-full bg-purple-100 flex items-center justify-center text-sm font-bold text-purple-700'>
                    {msg.childId?.name?.[0]||"?"}
                  </span>
                  <div className='min-w-0'>
                    <p className='font-semibold text-sm text-gray-800 truncate'>{msg.childId?.name||"Unknown"} (@{msg.childId?.userName||"?"})</p>
                    <p className='text-xs text-gray-500'>{new Date(msg.createdAt).toLocaleString()}</p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${msg.role==="user"?"bg-blue-100 text-blue-700":"bg-purple-100 text-purple-700"}`}>{msg.role}</span>
              </div>
              <p className='text-sm text-gray-800 bg-white/85 rounded-2xl border border-white/80 p-3 mb-2 break-words'>{msg.text}</p>
              {msg.flagReason&&<p className='text-xs text-red-600 mb-2'>Reason: {msg.flagReason}</p>}
              <div className='flex gap-2 flex-wrap'>
                <button onClick={()=>openHistory(msg.childId?._id,msg.childId?.name||"Unknown")} className='ks-focusable min-h-[44px] px-4 inline-flex items-center bg-purple-600 text-white rounded-full text-xs font-semibold hover:bg-purple-700'>View Child History</button>
                <button onClick={()=>handleDismiss(msg._id)} className='ks-focusable min-h-[44px] px-4 inline-flex items-center bg-green-600 text-white rounded-full text-xs font-semibold hover:bg-green-700'>Dismiss Flag</button>
                <button onClick={()=>handleDelete(msg._id)} className='ks-focusable min-h-[44px] px-4 inline-flex items-center bg-red-600 text-white rounded-full text-xs font-semibold hover:bg-red-700'>Delete Message</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages>1&&(
        <div className='flex justify-center items-center gap-2 mt-6 flex-wrap'>
          <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className='ks-glass ks-glass-strong ks-btn ks-focusable min-h-[44px] px-4 rounded-full text-sm disabled:opacity-40'>Prev</button>
          <span className='px-2 text-sm text-gray-600'>Page {page}/{totalPages}</span>
          <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className='ks-glass ks-glass-strong ks-btn ks-focusable min-h-[44px] px-4 rounded-full text-sm disabled:opacity-40'>Next</button>
        </div>
      )}

      {/* Chat History Modal */}
      {historyModal&&(
        <div className='fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4' onClick={()=>setHistoryModal(null)}>
          <div className='ks-glass ks-glass-strong ks-floating rounded-3xl p-5 max-w-lg w-full max-h-[85vh] flex flex-col' onClick={e=>e.stopPropagation()}>
            <div className='flex items-center justify-between gap-2 mb-3'>
              <h3 className='font-bold text-gray-800 truncate'>Chat History — {historyModal.name}</h3>
              <button onClick={()=>setHistoryModal(null)} aria-label="Close" className='w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-800 ks-focusable'>✕</button>
            </div>
            {historyLoading
              ? <div className='text-center py-10'><ClipLoader size={28} color="#7c3aed"/></div>
              : historyModal.messages.length===0
                ? <p className='text-center text-gray-500 py-8'>No chat history.</p>
                : (
                  <div className='space-y-2 overflow-y-auto pr-1'>
                    {historyModal.messages.map(m=>(
                      <div key={m._id} className='flex items-start gap-2'>
                        <span className={`text-[11px] px-2 py-0.5 rounded-full mt-0.5 font-semibold shrink-0 ${m.role==="user"?"bg-blue-100 text-blue-700":"bg-purple-100 text-purple-700"}`}>{m.role}</span>
                        <div className='flex-1 min-w-0'>
                          <p className={`text-sm ${m.role==="user"?"text-gray-800":"text-purple-700"} bg-white/85 border border-white/80 rounded-2xl px-3 py-2 break-words`}>{m.text}</p>
                          <p className='text-[10px] text-gray-500 mt-0.5'>{new Date(m.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )
            }
          </div>
        </div>
      )}
    </AdminLayout>
  )
}

export default AdminFlaggedChat
