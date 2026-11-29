import React from 'react'

// Glowing glass progress bar. Purely presentational.
function KidsProgress({value=0,total=0,label=""}) {
  const pct=total>0?Math.min(100,Math.max(0,(value/total)*100)):0
  return (
    <div className='flex items-center gap-3'>
      <div className='flex-1 h-3 ks-progress-track rounded-full overflow-hidden'>
        <div className='h-full ks-progress-fill rounded-full' style={{width:`${pct}%`}}/>
      </div>
      {label&&<span className='text-base font-bold text-purple-600 shrink-0'>{label}</span>}
    </div>
  )
}

export default KidsProgress
