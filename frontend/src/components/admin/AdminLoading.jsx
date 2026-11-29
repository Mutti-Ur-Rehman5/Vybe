import React from 'react'
import { ClipLoader } from 'react-spinners'
import SpatialBackground from '../spatial/SpatialBackground'

// Shared full-screen loading state for Admin pages (spatial environment).
function AdminLoading() {
  return (
    <div className='relative w-full min-h-screen overflow-x-hidden bg-gradient-to-b from-violet-50 via-sky-50 to-white flex items-center justify-center'>
      <SpatialBackground/>
      <div className='relative z-10 ks-glass ks-floating rounded-3xl px-12 py-10'>
        <ClipLoader size={36} color="#7c3aed"/>
      </div>
    </div>
  )
}

export default AdminLoading
