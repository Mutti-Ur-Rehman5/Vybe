import React from 'react'
import { spatial } from '../spatial/spatialTheme'

// Glass panel. Radius is always rounded-3xl; pass padding via className.
function KidsPanel({level="panel",solid=false,floating=false,className="",children}) {
  const skin = floating
    ? spatial.floating
    : solid
      ? spatial.strong
      : level==="raised"
        ? spatial.raised
        : spatial.panel
  return (
    <div className={`${skin} ${className}`}>{children}</div>
  )
}

export default KidsPanel
