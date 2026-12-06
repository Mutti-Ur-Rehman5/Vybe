import React from 'react'
import KidsImage from './KidsImage'
import { KIDS_IMAGES } from './kidsImages'

function KidsEmptyState({emoji="📭",title,message,image=KIDS_IMAGES.misc.empty}) {
  return (
    <div className='ks-glass ks-panel rounded-3xl text-center py-8 px-4 kids-pop'>
      {image===false?(
        <span className='text-5xl block mb-3'>{emoji}</span>
      ):(
        <KidsImage src={image} alt="" width={240} height={180} className='w-40 h-auto mx-auto mb-3'/>
      )}
      {title&&<p className='text-gray-800 font-bold text-lg'>{title}</p>}
      {message&&<p className='text-gray-500 text-base mt-1'>{message}</p>}
    </div>
  )
}

export default KidsEmptyState
