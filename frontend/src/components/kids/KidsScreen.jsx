import React from 'react'
import KidsNav from './KidsNav'
import SpatialBackground from '../spatial/SpatialBackground'
import { kidsScreens } from './kidsTheme'

function KidsScreen({tint="purple",children,nav=true,white=false}) {
  const bg=white?"bg-white":`bg-gradient-to-b ${kidsScreens[tint]||kidsScreens.purple} to-white`
  return (
    <div className={`kids-spatial-root relative w-full min-h-screen overflow-x-hidden ${bg} pb-[110px]`}>
      <SpatialBackground/>
      <div className='relative z-10 max-w-lg mx-auto px-4 pt-6'>{children}</div>
      {nav&&<KidsNav/>}
    </div>
  )
}

export default KidsScreen
