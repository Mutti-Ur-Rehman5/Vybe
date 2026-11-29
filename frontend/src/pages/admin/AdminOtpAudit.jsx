import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { ClipLoader } from 'react-spinners'
import AdminLayout from '../../components/admin/AdminLayout'

const STATUS_COLORS={
  APPROVED:"bg-green-100 text-green-700",
  DENIED:"bg-red-100 text-red-700",
  PENDING:"bg-amber-100 text-amber-700",
  EXPIRED:"bg-gray-100 text-gray-600"
}

function AdminOtpAudit() {
  const [records,setRecords]=useState([])
  const [stats,setStats]=useState(null)
  const [page,setPage]=useState(1)
  const [totalPages,setTotalPages]=useState(1)
  const [total,setTotal]=useState(0)
  const [filter,setFilter]=useState("")
  const [loading,setLoading]=useState(true)

  const fetchRecords=async (p=1)=>{
    setLoading(true)
    try {
      const url=filter?`${serverUrl}/api/admin/otp/logs?page=${p}&status=${filter}`:`${serverUrl}/api/admin/otp/logs?page=${p}`
      const result=await axios.get(url,{withCredentials:true})
      setRecords(result.data.records)
      setPage(result.data.page)
      setTotalPages(result.data.totalPages)
      setTotal(result.data.total)
    } catch (error) {console.log(error)}
    setLoading(false)
  }

  const fetchStats=async ()=>{
    try {
      const result=await axios.get(`${serverUrl}/api/admin/otp/stats`,{withCredentials:true})
      setStats(result.data)
    } catch (error) {console.log(error)}
  }

  useEffect(()=>{fetchRecords(page);fetchStats()},[page,filter])

  return (
    <AdminLayout title="OTP Audit Log" subtitle="Approval and denial history for parent OTP requests">
      {/* Stats */}
      {stats&&(
        <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3 mb-5'>
          <div className='ks-glass ks-raised rounded-2xl p-3 text-center'>
            <p className='text-xl font-bold text-gray-800'>{stats.total}</p>
            <p className='text-xs text-gray-500'>Total</p>
          </div>
          <div className='ks-glass ks-raised rounded-2xl p-3 text-center'>
            <p className='text-xl font-bold text-green-600'>{stats.approved}</p>
            <p className='text-xs text-gray-500'>Approved</p>
          </div>
          <div className='ks-glass ks-raised rounded-2xl p-3 text-center'>
            <p className='text-xl font-bold text-red-600'>{stats.denied}</p>
            <p className='text-xs text-gray-500'>Denied</p>
          </div>
          <div className='ks-glass ks-raised rounded-2xl p-3 text-center'>
            <p className='text-xl font-bold text-amber-600'>{stats.pending}</p>
            <p className='text-xs text-gray-500'>Pending</p>
          </div>
          <div className='ks-glass ks-raised rounded-2xl p-3 text-center'>
            <p className='text-xl font-bold text-gray-500'>{stats.expired}</p>
            <p className='text-xs text-gray-500'>Expired</p>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className='flex flex-wrap gap-2 mb-4'>
        {["","APPROVED","DENIED","PENDING","EXPIRED"].map(s=>(
          <button
            key={s}
            onClick={()=>{setFilter(s);setPage(1)}}
            aria-pressed={filter===s}
            className={`ks-focusable min-h-[44px] px-4 rounded-full text-xs font-semibold transition-colors ${filter===s?"bg-purple-600 text-white shadow":"ks-glass ks-glass-strong text-gray-600 hover:text-purple-700"}`}
          >
            {s||"All"}
          </button>
        ))}
      </div>

      {loading?<div className='text-center py-10'><ClipLoader size={30} color="#7c3aed"/></div>:records.length===0?(
        <div className='ks-glass ks-glass-strong rounded-3xl text-center py-16 text-gray-500'>
          <span className='text-4xl block mb-3'>🔐</span>
          <p>No OTP records found</p>
        </div>
      ):(
        <>
          <p className='text-sm text-gray-600 mb-3'>{total} record{total!==1?"s":""}</p>
          <div className='ks-glass ks-glass-strong rounded-3xl p-2 sm:p-3 mb-4'>
            <div className='ks-table-shell'>
              <table className='ks-table'>
                <thead>
                  <tr>
                    <th>Child</th>
                    <th>Target Email</th>
                    <th>Status</th>
                    <th>Attempts</th>
                    <th>Created</th>
                    <th>Expires</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map(r=>(
                    <tr key={r._id}>
                      <td>
                        <p className='font-semibold text-gray-800'>{r.userId?.name||"Unknown"}</p>
                        <p className='text-xs text-gray-500'>@{r.userId?.userName||"?"}</p>
                      </td>
                      <td className='text-gray-600 text-xs break-all'>{r.targetEmail}</td>
                      <td>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${STATUS_COLORS[r.approvalStatus]||"bg-gray-100 text-gray-600"}`}>{r.approvalStatus}</span>
                      </td>
                      <td className='text-gray-600'>{3-r.attemptsRemaining}/3</td>
                      <td className='text-gray-500 text-xs whitespace-nowrap'>{new Date(r.createdAt).toLocaleString()}</td>
                      <td className='text-gray-500 text-xs whitespace-nowrap'>{new Date(r.expiresAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {totalPages>1&&(
        <div className='flex justify-center items-center gap-2 mt-6 flex-wrap'>
          <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className='ks-glass ks-glass-strong ks-btn ks-focusable min-h-[44px] px-4 rounded-full text-sm disabled:opacity-40'>Prev</button>
          <span className='px-2 text-sm text-gray-600'>Page {page}/{totalPages}</span>
          <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className='ks-glass ks-glass-strong ks-btn ks-focusable min-h-[44px] px-4 rounded-full text-sm disabled:opacity-40'>Next</button>
        </div>
      )}
    </AdminLayout>
  )
}

export default AdminOtpAudit
