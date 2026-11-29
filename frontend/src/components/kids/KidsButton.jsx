import React from 'react'
import { ClipLoader } from 'react-spinners'

function KidsButton({children,onClick,loading=false,disabled=false,variant="primary",size="md",className=""}) {
  const variants={
    primary:"bg-gradient-to-r from-yellow-400 to-pink-500 text-white",
    blue:"bg-gradient-to-r from-blue-400 to-blue-500 text-white",
    secondary:"bg-white text-purple-600 border-2 border-purple-300 hover:bg-purple-50",
    success:"bg-gradient-to-r from-green-400 to-green-500 text-white",
    danger:"bg-gradient-to-r from-red-400 to-red-500 text-white",
    glass:"ks-glass ks-glass-strong text-purple-700"
  }
  const sizes={
    sm:"px-5 py-2 text-base",
    md:"px-8 py-3 text-lg",
    lg:"px-10 py-4 text-xl"
  }

  return (
    <button
      className={`ks-btn ks-focusable min-h-[44px] rounded-full font-bold disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      onClick={onClick}
      disabled={disabled||loading}
    >
      {loading?<ClipLoader size={25} color={variant==="primary"||variant==="blue"||variant==="success"||variant==="danger"?"white":"#7c3aed"}/>:children}
    </button>
  )
}

export default KidsButton
