import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  IoGrid, IoPeople, IoImages, IoStatsChart, IoLibrary, IoFlag,
  IoLockClosed, IoArrowBack, IoMenu, IoClose, IoShieldCheckmark
} from 'react-icons/io5'
import SpatialBackground from '../spatial/SpatialBackground'

// Same destinations as the existing admin dashboard tiles. Routes unchanged.
const NAV = [
  {label:"Dashboard",path:"/admin",icon:IoGrid},
  {label:"User Management",path:"/admin/users",icon:IoPeople},
  {label:"Adult Content",path:"/admin/adult-content",icon:IoImages},
  {label:"Analytics",path:"/admin/analytics",icon:IoStatsChart},
  {label:"Kids Content",path:"/admin/content",icon:IoLibrary},
  {label:"Flagged Chat",path:"/admin/flagged-chat",icon:IoFlag},
  {label:"OTP Audit Log",path:"/admin/otp-audit",icon:IoLockClosed},
]

function Brand() {
  return (
    <div className='flex items-center gap-2 px-2 py-2'>
      <span className='w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center shadow-md shrink-0'>
        <IoShieldCheckmark className='w-5 h-5'/>
      </span>
      <div className='min-w-0'>
        <p className='font-bold text-gray-800 leading-tight'>Flocksy</p>
        <p className='text-[11px] font-semibold text-purple-600 leading-tight'>Admin Portal</p>
      </div>
    </div>
  )
}

function NavList({onNavigate}) {
  const location=useLocation()
  return (
    <nav aria-label="Admin navigation" className='space-y-1'>
      {NAV.map(item=>{
        const Icon=item.icon
        const active=location.pathname===item.path
        return (
          <button
            key={item.path}
            type='button'
            onClick={()=>onNavigate(item.path)}
            aria-current={active?"page":undefined}
            className={`ks-nav-item ks-focusable w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-full text-sm font-semibold text-left ${active?"bg-purple-100 text-purple-700":"text-gray-600 hover:text-purple-700"}`}
          >
            <Icon className='w-[20px] h-[20px] shrink-0'/>
            <span className='truncate'>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

function BackToApp({onNavigate}) {
  return (
    <button
      type='button'
      onClick={()=>onNavigate("/")}
      className='ks-focusable w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-full text-sm font-semibold text-gray-600 hover:text-purple-700 ks-nav-item'
    >
      <IoArrowBack className='w-[20px] h-[20px] shrink-0'/>
      <span>Back to App</span>
    </button>
  )
}

// Shared Admin shell: spatial background + floating glass sidebar + glass top bar.
// Purely presentational — it never fetches, mutates or guards anything.
function AdminLayout({title,subtitle,actions,children}) {
  const [menuOpen,setMenuOpen]=useState(false)
  const navigate=useNavigate()

  const go=(path)=>{
    setMenuOpen(false)
    navigate(path)
  }

  return (
    <div className='relative w-full min-h-screen overflow-x-hidden bg-gradient-to-b from-violet-50 via-sky-50 to-white'>
      <SpatialBackground/>

      <div className='relative z-10 mx-auto flex w-full max-w-[1400px] gap-6 px-3 py-4 sm:px-4 lg:px-6 lg:py-6'>
        {/* Desktop floating glass sidebar */}
        <aside className='hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] ks-glass ks-floating rounded-3xl p-3'>
          <Brand/>
          <div className='mt-3 flex-1 overflow-y-auto'>
            <NavList onNavigate={go}/>
          </div>
          <div className='pt-2 mt-2 border-t border-white/70'>
            <BackToApp onNavigate={go}/>
          </div>
        </aside>

        <div className='flex min-w-0 flex-1 flex-col'>
          {/* Glass top bar */}
          <header className='ks-glass ks-floating rounded-3xl px-3 py-2.5 sm:px-4 mb-4 flex items-center gap-3'>
            <button
              type='button'
              onClick={()=>setMenuOpen(true)}
              aria-label="Open admin menu"
              className='lg:hidden ks-glass ks-glass-strong ks-focusable w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-purple-700'
            >
              <IoMenu className='w-6 h-6'/>
            </button>
            <div className='min-w-0 flex-1'>
              <h1 className='text-base sm:text-xl font-bold text-gray-800 leading-tight truncate'>{title}</h1>
              {subtitle&&<p className='text-[11px] sm:text-sm text-gray-500 truncate'>{subtitle}</p>}
            </div>
            {actions&&<div className='flex items-center gap-2 shrink-0'>{actions}</div>}
          </header>

          <main className='min-w-0'>{children}</main>
        </div>
      </div>

      {/* Mobile glass drawer */}
      {menuOpen&&(
        <div className='fixed inset-0 z-50 lg:hidden'>
          <div className='absolute inset-0 bg-slate-900/40' onClick={()=>setMenuOpen(false)} aria-hidden="true"/>
          <aside className='ks-glass ks-glass-strong ks-floating absolute left-3 top-3 bottom-3 w-[min(290px,85vw)] rounded-3xl p-3 flex flex-col'>
            <div className='flex items-center justify-between'>
              <Brand/>
              <button
                type='button'
                onClick={()=>setMenuOpen(false)}
                aria-label="Close admin menu"
                className='w-11 h-11 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-800 ks-focusable'
              >
                <IoClose className='w-6 h-6'/>
              </button>
            </div>
            <div className='mt-3 flex-1 overflow-y-auto'>
              <NavList onNavigate={go}/>
            </div>
            <div className='pt-2 mt-2 border-t border-white/70'>
              <BackToApp onNavigate={go}/>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}

export default AdminLayout
