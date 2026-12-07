import React, { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { IoChatbubbles, IoFlag, IoPeople, IoShieldCheckmark, IoSend } from "react-icons/io5"
import ParentLayout from "../../components/parent/ParentLayout"
import KidsPanel from "../../components/kids/KidsPanel"
import KidsButton from "../../components/kids/KidsButton"
import KidsImage from "../../components/kids/KidsImage"
import PendingApprovals from "../../components/parent/PendingApprovals"
import { avatarFor } from "../../components/kids/kidsImages"
import parentApi from "../../parentApi"

function ParentSafety() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [children, setChildren] = useState([])
  const [loadingChildren, setLoadingChildren] = useState(true)
  const [chat, setChat] = useState({ messages: [], page: 1, totalPages: 1 })
  const [connections, setConnections] = useState([])
  const [loadingData, setLoadingData] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [reason, setReason] = useState("")
  const [reporting, setReporting] = useState("")

  const selectedId = searchParams.get("child") || ""

  useEffect(() => {
    let active = true
    parentApi.get("/children")
      .then((result) => {
        if (!active) return
        const list = result.data.children || []
        setChildren(list)
        if (!selectedId && list.length > 0) setSearchParams({ child: list[0]._id }, { replace: true })
      })
      .catch((err) => { if (active) setError(err.response?.data?.message || "Could not load your children") })
      .finally(() => { if (active) setLoadingChildren(false) })
    return () => { active = false }
  }, [selectedId, setSearchParams])

  const loadChildData = async (page = 1) => {
    if (!selectedId) return
    setLoadingData(true)
    setError("")
    try {
      const [chatResult, connectionResult] = await Promise.all([
        parentApi.get(`/children/${selectedId}/chat?page=${page}`),
        parentApi.get(`/children/${selectedId}/connections`)
      ])
      setChat(chatResult.data)
      setConnections(connectionResult.data.connections || [])
    } catch (err) {
      setError(err.response?.data?.message || "Could not load safety data")
    } finally {
      setLoadingData(false)
    }
  }

  useEffect(() => {
    if (selectedId) loadChildData(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  const report = async (type, targetId, message) => {
    const finalReason = (message || reason).trim()
    if (!finalReason) {
      setError("Please describe the concern before sending a report.")
      return
    }
    setReporting(`${type}-${targetId || "general"}`)
    setError("")
    setNotice("")
    try {
      await parentApi.post(`/children/${selectedId}/report`, { type, targetId, reason: finalReason })
      setNotice("Report sent to the admin team. Flagged chat messages appear in the admin queue.")
      setReason("")
      if (type === "chat") loadChildData(chat.page || 1)
    } catch (err) {
      setError(err.response?.data?.message || "Could not send the report")
    } finally {
      setReporting("")
    }
  }

  const selectedChild = children.find((child) => child._id === selectedId)

  return (
    <ParentLayout title='Approvals & Safety' subtitle='Adult Mode approvals, chat history and connections for your own children'>
      <div className='space-y-4'>
        <PendingApprovals/>

        <KidsPanel className='p-5'>
          <div className='flex flex-wrap items-center gap-3'>
            <label htmlFor='safety-child' className='text-sm font-bold text-gray-700 inline-flex items-center gap-2'>
              <IoPeople className='w-5 h-5 text-purple-700'/> Choose child
            </label>
            <select
              id='safety-child'
              value={selectedId}
              onChange={(event) => setSearchParams({ child: event.target.value }, { replace: true })}
              className='ks-input rounded-full px-4 min-h-[44px] min-w-[200px] text-gray-700 bg-white/80'
              disabled={loadingChildren || children.length === 0}
            >
              {children.length === 0 && <option value=''>No linked children</option>}
              {children.map((child) => <option key={child._id} value={child._id}>{child.name}</option>)}
            </select>
            {selectedChild && <span className='text-xs text-gray-500'>Read-only view of @{selectedChild.userName}</span>}
          </div>
        </KidsPanel>

        {error && <p className='rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600' role='alert'>{error}</p>}
        {notice && <p className='rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700' role='status'>{notice}</p>}

        {!selectedId ? (
          <KidsPanel className='p-6 text-center text-gray-500'>No child selected.</KidsPanel>
        ) : (
          <div className='grid gap-4 lg:grid-cols-2'>
            <KidsPanel className='p-5'>
              <h3 className='font-bold text-gray-800 inline-flex items-center gap-2 mb-3'>
                <IoChatbubbles className='w-5 h-5 text-purple-700'/> FlockChat history
              </h3>
              {loadingData ? (
                <p className='text-sm text-gray-500' role='status'>Loading chat...</p>
              ) : chat.messages.length === 0 ? (
                <p className='text-sm text-gray-500'>No chat messages yet.</p>
              ) : (
                <>
                  <ul className='space-y-2 max-h-[420px] overflow-y-auto pr-1'>
                    {chat.messages.map((message) => (
                      <li key={message._id} className={`rounded-2xl px-3 py-2 text-sm ${message.role === "user" ? "bg-purple-50 text-gray-800 ml-8" : "bg-white/70 text-gray-700 mr-8"}`}>
                        <div className='flex items-start gap-2'>
                          <div className='min-w-0 flex-1'>
                            <p className='whitespace-pre-wrap break-words'>{message.text}</p>
                            <p className='text-[10px] text-gray-500 mt-1'>
                              {message.role === "user" ? "Child" : "FlockChat"} · {new Date(message.createdAt).toLocaleString()}
                              {message.flagged && <span className='ml-2 font-bold text-red-600'>Flagged</span>}
                            </p>
                          </div>
                          <button
                            type='button'
                            onClick={() => report("chat", message._id, reason)}
                            disabled={reporting === `chat-${message._id}`}
                            aria-label='Report this chat message to admin'
                            className='ks-focusable w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-red-500 hover:bg-red-50 disabled:opacity-50'
                          >
                            <IoFlag className='w-4 h-4'/>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {chat.totalPages > 1 && (
                    <div className='flex items-center justify-between mt-3 text-sm'>
                      <button
                        type='button'
                        className='ks-focusable min-h-[44px] px-3 rounded-full font-semibold text-gray-600 disabled:opacity-40'
                        disabled={chat.page <= 1 || loadingData}
                        onClick={() => loadChildData(chat.page - 1)}
                      >
                        Newer
                      </button>
                      <span className='text-gray-500'>Page {chat.page} of {chat.totalPages}</span>
                      <button
                        type='button'
                        className='ks-focusable min-h-[44px] px-3 rounded-full font-semibold text-gray-600 disabled:opacity-40'
                        disabled={chat.page >= chat.totalPages || loadingData}
                        onClick={() => loadChildData(chat.page + 1)}
                      >
                        Older
                      </button>
                    </div>
                  )}
                </>
              )}
            </KidsPanel>

            <div className='space-y-4'>
              <KidsPanel className='p-5'>
                <h3 className='font-bold text-gray-800 inline-flex items-center gap-2 mb-3'>
                  <IoPeople className='w-5 h-5 text-purple-700'/> Connections
                </h3>
                {connections.length === 0 ? (
                  <p className='text-sm text-gray-500'>No connections or friends found.</p>
                ) : (
                  <ul className='space-y-2'>
                    {connections.map((connection) => (
                      <li key={connection._id} className='flex items-center gap-2 rounded-2xl bg-white/60 p-2'>
                        <KidsImage
                          src={connection.avatar || avatarFor(connection.name || "person")}
                          alt={`${connection.name || "Connection"} avatar`}
                          width={40}
                          height={40}
                          className='w-10 h-10 rounded-full object-cover bg-white/70'
                        />
                        <div className='min-w-0 flex-1'>
                          <p className='text-sm font-semibold text-gray-800 truncate'>{connection.name}</p>
                          <p className='text-[11px] text-gray-500 truncate'>@{connection.userName} · {connection.role}</p>
                        </div>
                        <button
                          type='button'
                          onClick={() => report("connection", connection._id, reason)}
                          disabled={reporting === `connection-${connection._id}`}
                          aria-label={`Report connection ${connection.name}`}
                          className='ks-focusable w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-red-500 hover:bg-red-50 disabled:opacity-50'
                        >
                          <IoFlag className='w-4 h-4'/>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </KidsPanel>

              <KidsPanel className='p-5'>
                <h3 className='font-bold text-gray-800 inline-flex items-center gap-2 mb-2'>
                  <IoShieldCheckmark className='w-5 h-5 text-purple-700'/> Report a concern
                </h3>
                <label htmlFor='safety-reason' className='sr-only'>Concern details</label>
                <textarea
                  id='safety-reason'
                  value={reason}
                  onChange={(event) => setReason(event.target.value.slice(0, 500))}
                  rows={3}
                  placeholder='Describe what the admin team should review'
                  className='ks-input rounded-2xl w-full px-4 py-3 text-sm text-gray-700 bg-white/80'
                />
                <p className='text-[11px] text-gray-500 mt-1'>{reason.length}/500</p>
                <KidsButton
                  onClick={() => report("concern", null, reason)}
                  loading={reporting === "concern-general"}
                  disabled={!reason.trim()}
                  className='mt-2 w-full inline-flex items-center justify-center gap-2'
                >
                  <IoSend className='w-4 h-4'/> Send report
                </KidsButton>
                <p className='text-[11px] text-gray-500 mt-2'>Reports are written to the parent audit log and chat flags appear in the admin queue.</p>
              </KidsPanel>
            </div>
          </div>
        )}
      </div>
    </ParentLayout>
  )
}

export default ParentSafety
