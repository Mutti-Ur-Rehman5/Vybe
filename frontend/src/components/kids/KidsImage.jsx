import React, { useEffect, useState } from 'react'
import { KIDS_IMAGE_FALLBACK, optimizeImageUrl } from './kidsImages'

// Shared image element for Kids Mode: always has alt text, intrinsic width/height
// (so space is reserved), lazy loading, Cloudinary optimisation and a safe fallback.
function KidsImage({
  src,
  alt = "",
  width = 400,
  height = 300,
  className = "",
  loading = "lazy",
  fallback = KIDS_IMAGE_FALLBACK,
  ...rest
}) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  const finalSrc = !src || failed ? fallback : optimizeImageUrl(src, width)

  return (
    <img
      src={finalSrc}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={className}
      {...rest}
    />
  )
}

export default KidsImage
