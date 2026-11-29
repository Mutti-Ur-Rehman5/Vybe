import React from 'react'
import { IoArrowBack } from "react-icons/io5"

function KidsBackButton({onClick,label="Back"}) {
  return (
    <button
      onClick={onClick}
      className='ks-glass ks-panel ks-focusable ks-hover-lift inline-flex items-center gap-1.5 min-h-[44px] pl-3 pr-4 -ml-1 mb-4 rounded-full text-purple-700 font-semibold'
    >
      <IoArrowBack className="w-5 h-5"/>
      <span className="text-base">{label}</span>
    </button>
  )
}

export default KidsBackButton
