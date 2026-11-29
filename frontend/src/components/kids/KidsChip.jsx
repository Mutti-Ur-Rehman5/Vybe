import React from 'react'
import { spatial } from '../spatial/spatialTheme'

// Glass pill chip (star counters, category chips, stat chips).
function KidsChip({children,className="",title}) {
  return (
    <span title={title} className={`${spatial.chip} inline-flex items-center gap-2 min-h-[44px] px-4 py-2 font-bold ${className}`}>
      {children}
    </span>
  )
}

export default KidsChip
