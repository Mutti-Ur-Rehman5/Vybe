import React, { useEffect, useRef } from 'react'
import { kidsTints } from './kidsTheme'
import { spatial, spatialTilt } from '../spatial/spatialTheme'
import KidsImage from './KidsImage'

function KidsTile({icon,image,imageAlt="",label,onClick,tint="pink",variant="soft",className=""}) {
  const t=kidsTints[tint]||kidsTints.pink
  const soft=variant==="soft"
  const spatialMode=variant==="spatial"
  const ref=useRef(null)

  // Optional desktop tilt/parallax: fine pointer only, never under reduced motion.
  // Transform is driven by an inline style so it wins over the CSS hover lift.
  useEffect(()=>{
    if(!spatialMode) return
    const el=ref.current
    if(!el) return
    if(!window.matchMedia(spatialTilt.enabled).matches) return
    if(window.matchMedia(spatialTilt.reduced).matches) return
    const onMove=(e)=>{
      const r=el.getBoundingClientRect()
      const px=(e.clientX-r.left)/r.width-0.5
      const py=(e.clientY-r.top)/r.height-0.5
      el.style.transform=`perspective(760px) rotateX(${(-py*8).toFixed(2)}deg) rotateY(${(px*8).toFixed(2)}deg) translateY(-4px)`
    }
    const onLeave=()=>{el.style.transform=""}
    el.addEventListener("pointermove",onMove)
    el.addEventListener("pointerleave",onLeave)
    return ()=>{el.removeEventListener("pointermove",onMove);el.removeEventListener("pointerleave",onLeave)}
  },[spatialMode])

  const skin=spatialMode
    ?`${spatial.raised} ${spatial.hoverLift} ${spatial.focusable}`
    :soft
      ?`${t.card} shadow-sm ring-1 ring-black/5 hover:shadow-md hover:-translate-y-0.5`
      :`${t.chip} text-white shadow-md hover:shadow-lg hover:-translate-y-0.5`

  return (
    <div
      ref={ref}
      onClick={onClick}
      onKeyDown={(e)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onClick&&onClick()}}}
      role="button"
      tabIndex={0}
      aria-label={label}
      className={`group w-full aspect-square cursor-pointer flex flex-col items-center justify-center gap-3 p-4 min-h-[140px] transition-all duration-300 focus:outline-none ${spatialMode?"rounded-3xl":"focus-visible:ring-4 focus-visible:ring-purple-200 rounded-3xl"} ${skin} ${className}`}
    >
      {image?(
        <KidsImage src={image} alt={imageAlt} width={64} height={64} className="w-16 h-16 rounded-2xl object-cover shadow-sm" aria-hidden="true"/>
      ):(
        <span className={`flex items-center justify-center text-4xl w-16 h-16 rounded-2xl ${soft||spatialMode?t.chip+" shadow-sm":""}`}>{icon}</span>
      )}
      <span className={`font-bold text-lg text-center leading-tight ${soft||spatialMode?"text-gray-800":"text-white"}`}>{label}</span>
    </div>
  )
}

export default KidsTile
