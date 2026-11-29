import React from 'react'

// Glass pill input. Spreads all native input props.
function KidsInput({className="",...rest}) {
  return (
    <input
      className={`ks-input rounded-full px-4 min-h-[44px] disabled:opacity-50 ${className}`}
      {...rest}
    />
  )
}

export default KidsInput
