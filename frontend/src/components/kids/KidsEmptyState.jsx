import React from 'react'

function KidsEmptyState({emoji="📭",title,message}) {
  return (
    <div className='ks-glass ks-panel rounded-3xl text-center py-8 px-4 kids-pop'>
      <span className='text-5xl block mb-3'>{emoji}</span>
      {title&&<p className='text-gray-800 font-bold text-lg'>{title}</p>}
      {message&&<p className='text-gray-500 text-base mt-1'>{message}</p>}
    </div>
  )
}

export default KidsEmptyState
