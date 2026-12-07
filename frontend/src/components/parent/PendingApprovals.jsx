import React, { useEffect, useState } from "react"
import { IoCheckmarkCircle, IoCloseCircle, IoHourglass, IoShieldCheckmark } from "react-icons/io5"
import KidsPanel from "../kids/KidsPanel"
import KidsImage from "../kids/KidsImage"
import { avatarFor } from "../kids/kidsImages"
import parentApi from "../../parentApi"

// Adult Mode approval requests for this parent's own children. Uses the same
// OTPRecord as the e-mail links, so approve/deny here is the same backend action.
function PendingApprovals({ compact = false, onChange }) {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState("")
  const [error, setError] = useState("")

  const load = async () => {
    setLoading(true)
    setError("")
    try {
      const result = await parentApi.get("/otp/pending")
      setRequests(result.data.requests || [])
    } catch (err) {
      setError(err.response?.data?.message || "Could not load approval requests")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const resolve = async (request, decision) => {
    setBusyId(request._id)
    setError("")
    try {
      await parentApi.post(`/otp/${request._id}/${decision}`)
      setRequests((current) => current.filter((item) => item._id !== request._id))
      if (onChange) onChange()
    } catch (err) {
      setError(err.response?.data?.message || "Could not update the request")
      load()
    } finally {
      setBusyId("")
    }
  }

  return (
    <KidsPanel className='p-5'>
      <div className='flex items-center gap-2 text-purple-700 font-bold'>
        <IoShieldCheckmark className='w-5 h-5'/>
        Adult Mode approvals
        {requests.length > 0 && (
          <span className='ml-auto text-xs font-bold bg-amber-100 text-amber-700 rounded-full px-2 py-0.5'>{requests.length} pending</span>
        )}
      </div>

      {error && <p className='mt-2 text-sm font-medium text-red-600' role='alert'>{error}</p>}

      {loading ? (
        <p className='mt-2 text-sm text-gray-500' role='status'>Loading requests...</p>
      ) : requests.length === 0 ? (
        <p className='mt-2 text-sm text-gray-500'>No pending requests.</p>
      ) : (
        <ul className={`mt-3 space-y-2 ${compact ? "" : "sm:space-y-3"}`}>
          {requests.map((request) => (
            <li key={request._id} className='rounded-2xl bg-white/60 p-3'>
              <div className='flex items-center gap-2'>
                <KidsImage
                  src={request.child?.avatar || avatarFor(request.child?.name || "child")}
                  alt={`${request.child?.name || "Child"} avatar`}
                  width={40}
                  height={40}
                  className='w-10 h-10 rounded-full object-cover bg-white/70'
                />
                <div className='min-w-0 flex-1'>
                  <p className='text-sm font-bold text-gray-800 truncate'>{request.child?.name || "Your child"}</p>
                  <p className='text-[11px] text-gray-500 inline-flex items-center gap-1'>
                    <IoHourglass className='w-3 h-3'/>
                    Expires {new Date(request.expiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <div className='flex items-center gap-1 shrink-0'>
                  <button
                    type='button'
                    onClick={() => resolve(request, "approve")}
                    disabled={busyId === request._id}
                    aria-label={`Approve Adult Mode for ${request.child?.name || "child"}`}
                    className='ks-focusable min-h-[44px] px-3 rounded-full bg-green-500 text-white text-sm font-semibold inline-flex items-center gap-1 disabled:opacity-50'
                  >
                    <IoCheckmarkCircle className='w-4 h-4'/> Approve
                  </button>
                  <button
                    type='button'
                    onClick={() => resolve(request, "deny")}
                    disabled={busyId === request._id}
                    aria-label={`Deny Adult Mode for ${request.child?.name || "child"}`}
                    className='ks-focusable min-h-[44px] px-3 rounded-full bg-white text-red-600 border border-red-200 text-sm font-semibold inline-flex items-center gap-1 disabled:opacity-50'
                  >
                    <IoCloseCircle className='w-4 h-4'/> Deny
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </KidsPanel>
  )
}

export default PendingApprovals
