import React from 'react'
import KidsImage from './KidsImage'
import { avatarFor } from './kidsImages'

// Shows an uploaded profile picture when available, otherwise one of the
// original, friendly Kids Mode avatars chosen deterministically by name.
function KidsAvatar({ name = "", avatar, className = "w-14 h-14", size = 128 }) {
  const src = avatar || avatarFor(name)
  return (
    <KidsImage
      src={src}
      alt={`${name || "Friend"}'s avatar`}
      width={size}
      height={size}
      className={`${className} rounded-full object-cover`}
    />
  )
}

export default KidsAvatar
