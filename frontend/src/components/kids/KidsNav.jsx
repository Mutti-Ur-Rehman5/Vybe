import React from 'react'
import { GoHomeFill } from "react-icons/go";
import { IoBookSharp, IoSparkles, IoColorPalette, IoTrophy } from "react-icons/io5";
import { FaGamepad } from "react-icons/fa";
import { useNavigate, useLocation } from 'react-router-dom';
import FlockChatWidget from './FlockChatWidget';

function KidsNav() {
  const navigate=useNavigate()
  const location=useLocation()

  const items=[
    {icon:<GoHomeFill className="w-[22px] h-[22px]"/>,label:"Home",path:"/kids"},
    {icon:<IoBookSharp className="w-[22px] h-[22px]"/>,label:"Stories",path:"/kids/stories"},
    {icon:<IoSparkles className="w-[22px] h-[22px]"/>,label:"Quiz",path:"/kids/quiz"},
    {icon:<FaGamepad className="w-[22px] h-[22px]"/>,label:"Games",path:"/kids/games"},
    {icon:<IoColorPalette className="w-[22px] h-[22px]"/>,label:"Draw",path:"/kids/canvas"},
    {icon:<IoTrophy className="w-[22px] h-[22px]"/>,label:"Rewards",path:"/kids/rewards"}
  ]

  return (
    <>
      <FlockChatWidget/>
      <div
        className='fixed bottom-0 left-0 right-0 z-[100] px-3 pointer-events-none'
        style={{paddingBottom:"max(0.75rem, env(safe-area-inset-bottom))"}}
      >
        <nav aria-label="Kids navigation" className='max-w-lg mx-auto ks-glass ks-floating rounded-full pointer-events-auto h-[70px] px-2 flex justify-around items-center'>
          {items.map((item)=>{
            const active=location.pathname===item.path
            return (
              <div key={item.path} onClick={()=>navigate(item.path)} onKeyDown={(e)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();navigate(item.path)}}} role="button" tabIndex={0} aria-label={item.label} aria-current={active?"page":undefined} className={`flex-1 h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors focus:outline-none ks-focusable ${active?"text-purple-600":"text-gray-500 hover:text-purple-500"}`}>
                <span className={`flex items-center justify-center w-11 h-8 rounded-full transition-colors ${active?"bg-purple-100":""}`}>{item.icon}</span>
                <span className="text-xs font-semibold leading-none">{item.label}</span>
              </div>
            )
          })}
        </nav>
      </div>
    </>
  )
}

export default KidsNav
