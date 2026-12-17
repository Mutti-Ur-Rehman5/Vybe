import React, { useEffect, useState } from "react"
import axios from "axios"
import { Navigate, useLocation, useNavigate } from "react-router-dom"
import { useDispatch, useSelector } from "react-redux"
import { IoGrid, IoLogOut, IoMenu, IoClose, IoPeople, IoShieldCheckmark, IoAlbums, IoClipboard } from "react-icons/io5"
import SpatialBackground from "../spatial/SpatialBackground"
import { serverUrl } from "../../App"
import { getParentToken, clearParentToken } from "../../parentAuth"
import { setParentData } from "../../redux/parentSlice"

const NAV = [
  { label: "Dashboard", path: "/parent", icon: IoGrid },
  { label: "My Children", path: "/parent/children", icon: IoPeople },
  { label: "Content", path: "/parent/content", icon: IoAlbums },
  { label: "Assignments", path: "/parent/assignments", icon: IoClipboard },
  { label: "Approvals & Safety", path: "/parent/safety", icon: IoShieldCheckmark }
]

function Brand() {
  return (
    <div className='flex items-center gap-2 px-2 py-2'>
      <span className='w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center shadow-md shrink-0'>
        <IoPeople className='w-5 h-5'/>
      </span>
      <div className='min-w-0'>
        <p className='font-bold text-gray-800 leading-tight'>Flocksy</p>
        <p className='text-[11px] font-semibold text-purple-600 leading-tight'>Parent Portal</p>
      </div>
    </div>
  )
}

function NavList({ onNavigate }) {
  const location = useLocation()
  return (
    <nav aria-label="Parent navigation" className='space-y-1'>
      {NAV.map((item) => {
        const Icon = item.icon
        const active = location.pathname === item.path || (item.path !== "/parent" && location.pathname.startsWith(item.path))
        return (
          <button
            key={item.path}
            type='button'
            onClick={() => onNavigate(item.path)}
            aria-current={active ? "page" : undefined}
            className={`ks-nav-item ks-focusable w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-full text-sm font-semibold text-left ${active ? "bg-purple-100 text-purple-700" : "text-gray-600 hover:text-purple-700"}`}
          >
            <Icon className='w-[20px] h-[20px] shrink-0'/>
            <span className='truncate'>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

// Shared Parent Portal shell: reuses the Kids/Admin Spatial UI (background, glass
// panels, tokens). Purely presentational; it only refreshes the parent session.
function ParentLayout({ title, subtitle, actions, children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [checking, setChecking] = useState(false)
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { parentData } = useSelector((state) => state.parent)
  const token = getParentToken()

  useEffect(() => {
    if (parentData || !token) return
    let active = true
    setChecking(true)
    axios.get(`${serverUrl}/api/parent/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      withCredentials: true
    }).then((result) => {
      if (!active) return
      dispatch(setParentData(result.data))
    }).catch(() => {
      if (!active) return
      clearParentToken()
      dispatch(setParentData(null))
      navigate("/parent/login", { replace: true })
    }).finally(() => {
      if (active) setChecking(false)
    })
    return () => { active = false }
  }, [parentData, token, dispatch, navigate])

  if (!token) return <Navigate to="/parent/login" replace/>

  const go = (path) => {
    setMenuOpen(false)
    navigate(path)
  }

  const logout = async () => {
    try {
      await axios.post(`${serverUrl}/api/parent/auth/logout`, {}, { withCredentials: true })
    } catch {
      // Local sign-out still clears the token below.
    }
    clearParentToken()
    dispatch(setParentData(null))
    navigate("/parent/login", { replace: true })
  }

  return (
    <div className='relative w-full min-h-screen overflow-x-hidden bg-gradient-to-b from-violet-50 via-sky-50 to-white'>
      <SpatialBackground/>

      <div className='relative z-10 mx-auto flex w-full max-w-[1200px] gap-6 px-3 py-4 sm:px-4 lg:px-6 lg:py-6'>
        <aside className='hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] ks-glass ks-floating rounded-3xl p-3'>
          <Brand/>
          <div className='mt-3 flex-1 overflow-y-auto'>
            <NavList onNavigate={go}/>
          </div>
          <div className='pt-2 mt-2 border-t border-white/70'>
            <button
              type='button'
              onClick={logout}
              className='ks-focusable w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-full text-sm font-semibold text-gray-600 hover:text-red-600 ks-nav-item'
            >
              <IoLogOut className='w-[20px] h-[20px] shrink-0'/>
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        <div className='flex min-w-0 flex-1 flex-col'>
          <header className='ks-glass ks-floating rounded-3xl px-3 py-2.5 sm:px-4 mb-4 flex items-center gap-3'>
            <button
              type='button'
              onClick={() => setMenuOpen(true)}
              aria-label="Open parent menu"
              className='lg:hidden ks-glass ks-glass-strong ks-focusable w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-purple-700'
            >
              <IoMenu className='w-6 h-6'/>
            </button>
            <div className='min-w-0 flex-1'>
              <h1 className='text-base sm:text-xl font-bold text-gray-800 leading-tight truncate'>{title}</h1>
              {subtitle && <p className='text-[11px] sm:text-sm text-gray-500 truncate'>{subtitle}</p>}
            </div>
            {actions && <div className='flex items-center gap-2 shrink-0'>{actions}</div>}
          </header>

          <main className='min-w-0'>
            {checking && !parentData ? (
              <div className='ks-glass ks-floating rounded-3xl p-8 text-center text-gray-500' role='status'>Loading your portal...</div>
            ) : children}
          </main>
        </div>
      </div>

      {menuOpen && (
        <div className='fixed inset-0 z-50 lg:hidden'>
          <div className='absolute inset-0 bg-slate-900/40' onClick={() => setMenuOpen(false)} aria-hidden="true"/>
          <aside className='ks-glass ks-glass-strong ks-floating absolute left-3 top-3 bottom-3 w-[min(290px,85vw)] rounded-3xl p-3 flex flex-col'>
            <div className='flex items-center justify-between'>
              <Brand/>
              <button
                type='button'
                onClick={() => setMenuOpen(false)}
                aria-label="Close parent menu"
                className='w-11 h-11 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-800 ks-focusable'
              >
                <IoClose className='w-6 h-6'/>
              </button>
            </div>
            <div className='mt-3 flex-1 overflow-y-auto'>
              <NavList onNavigate={go}/>
            </div>
            <div className='pt-2 mt-2 border-t border-white/70'>
              <button
                type='button'
                onClick={logout}
                className='ks-focusable w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-full text-sm font-semibold text-gray-600 hover:text-red-600 ks-nav-item'
              >
                <IoLogOut className='w-[20px] h-[20px] shrink-0'/>
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}

export default ParentLayout
