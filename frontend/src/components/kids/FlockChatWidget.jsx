import React, { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { IoChatbubbleEllipses, IoClose, IoSend } from "react-icons/io5"
import { ClipLoader } from 'react-spinners'
import KidsInput from './KidsInput'

function FlockChatWidget() {
  const [isOpen,setIsOpen]=useState(false)
  const [messages,setMessages]=useState([])
  const [input,setInput]=useState("")
  const [loading,setLoading]=useState(false)
  const [rateLimited,setRateLimited]=useState(false)
  const messagesEndRef=useRef(null)
  const inputRef=useRef(null)

  useEffect(()=>{
    if(isOpen){
      loadHistory()
      setTimeout(()=>inputRef.current?.focus(),100)
    }
  },[isOpen])

  useEffect(()=>{
    messagesEndRef.current?.scrollIntoView({behavior:"smooth"})
  },[messages])

  const loadHistory=async ()=>{
    try {
      const result=await axios.get(`${serverUrl}/api/kids/chat/history`,{withCredentials:true})
      if(result.data.messages?.length>0){
        setMessages(result.data.messages)
      }else{
        setMessages([{role:"assistant",text:"Hi there! I'm FlockChat! Ask me anything about school, animals, fun facts, or homework! 🌟"}])
      }
    } catch {
      setMessages([{role:"assistant",text:"Hi there! I'm FlockChat! Ask me anything about school, animals, fun facts, or homework! 🌟"}])
    }
  }

  const handleSend=async ()=>{
    if(!input.trim()||loading||rateLimited) return

    const userMessage=input.trim()
    setInput("")
    setMessages(prev=>[...prev,{role:"user",text:userMessage}])
    setLoading(true)

    try {
      const result=await axios.post(`${serverUrl}/api/kids/chat`,{message:userMessage},{withCredentials:true})
      setMessages(prev=>[...prev,{role:"assistant",text:result.data.reply,flagged:result.data.flagged}])
    } catch (error) {
      if(error.response?.status===429){
        setRateLimited(true)
        setMessages(prev=>[...prev,{role:"assistant",text:"Whoa, slow down! Take a breather and try again in a little bit! 😊"}])
        setTimeout(()=>setRateLimited(false),(error.response.data?.retryAfter||60)*1000)
      }else{
        setMessages(prev=>[...prev,{role:"assistant",text:"Oops, something went wrong. Let's try again! 💪"}])
      }
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown=(e)=>{
    if(e.key==="Enter"&&!e.shiftKey){
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <>
      {/* Floating Bubble */}
      {!isOpen&&(
        <button
          onClick={()=>setIsOpen(true)}
          className='ks-glass ks-glass-strong ks-floating ks-bubble ks-focusable ks-hover-lift fixed bottom-[96px] right-5 z-[200] w-14 h-14 rounded-full flex items-center justify-center text-purple-600 hover:text-pink-600'
          aria-label="Open FlockChat"
        >
          <IoChatbubbleEllipses className="w-7 h-7"/>
        </button>
      )}

      {/* Chat Panel */}
      {isOpen&&(
        <div className='ks-glass ks-floating rounded-3xl fixed bottom-[96px] right-4 z-[200] w-[340px] max-w-[calc(100vw-32px)] h-[460px] max-h-[60vh] flex flex-col overflow-hidden'>
          {/* Header */}
          <div className='bg-gradient-to-r from-purple-500 to-pink-500 px-4 py-3 flex items-center justify-between shrink-0'>
            <div className='flex items-center gap-2'>
              <span className='text-xl'>💬</span>
              <div>
                <h3 className='text-white font-bold text-base leading-tight'>FlockChat</h3>
                <p className='text-white/80 text-xs'>Ask me anything!</p>
              </div>
            </div>
            <button onClick={()=>setIsOpen(false)} className='flex items-center justify-center w-11 h-11 -mr-2 rounded-full text-white/80 hover:text-white hover:bg-white/15 transition-colors ks-focusable' aria-label="Close chat">
              <IoClose className="w-6 h-6"/>
            </button>
          </div>

          {/* Messages */}
          <div className='flex-1 overflow-y-auto px-3 py-3 space-y-3 bg-white/45'>
            {messages.map((msg,i)=>(
              <div key={i} className={`flex ${msg.role==="user"?"justify-end":"justify-start"}`}>
                <div className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-base leading-relaxed ${
                  msg.role==="user"
                    ?"bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-br-md shadow-sm"
                    :"bg-white/95 text-gray-700 border border-white/90 shadow-sm rounded-bl-md"
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {loading&&(
              <div className='flex justify-start'>
                <div className='bg-white/95 border border-white/90 shadow-sm rounded-2xl rounded-bl-md px-4 py-3'>
                  <ClipLoader size={16} color="#a855f7"/>
                </div>
              </div>
            )}
            <div ref={messagesEndRef}/>
          </div>

          {/* Input */}
          <div className='px-3 py-2 border-t border-white/70 bg-white/60 shrink-0'>
            <div className='flex items-center gap-2'>
              <KidsInput
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e)=>setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={rateLimited?"Wait a moment...":"Type a message..."}
                disabled={loading||rateLimited}
                className="flex-1 text-base"
                maxLength={500}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim()||loading||rateLimited}
                className='ks-btn ks-focusable w-11 h-11 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white disabled:opacity-50 disabled:cursor-not-allowed shrink-0'
                aria-label="Send message"
              >
                {loading?<ClipLoader size={16} color="white"/>:<IoSend className="w-4 h-4"/>}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default FlockChatWidget
