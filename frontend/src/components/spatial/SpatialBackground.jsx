import React from 'react'

// Soft drifting colour orbs behind every Spatial UI screen (Kids + Admin).
// Orbs are radial gradients (no CSS filter) so only transform is animated.
function SpatialBackground() {
  return (
    <div className='ks-orbs' aria-hidden="true">
      <span className='ks-orb ks-orb-a'></span>
      <span className='ks-orb ks-orb-b'></span>
      <span className='ks-orb ks-orb-c'></span>
    </div>
  )
}

export default SpatialBackground
