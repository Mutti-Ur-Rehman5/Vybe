import React from 'react'

// Small badge shown on learning content that a parent created for this child.
// Kept presentational so every Kids surface renders the same marker.
function KidsSourceBadge({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 min-h-[32px] px-3 py-1 rounded-full bg-purple-100/90 text-purple-700 text-sm font-semibold ring-1 ring-purple-200 ${className}`}>
      <span aria-hidden="true">👨‍👩‍👧</span>
      <span>From your parent/teacher</span>
    </span>
  )
}

export default KidsSourceBadge
