import React from 'react'
import logoImg from '../assets/logo.png'

const SIZES = {
  sm: 'w-9 h-9 rounded-xl',
  md: 'w-12 h-12 rounded-2xl',
}

export default function BrandLogo({ size = 'sm', className = '' }) {
  const box = SIZES[size] || SIZES.sm
  return (
    <div
      className={`${box} bg-white shadow-sm ring-1 ring-slate-200/90 dark:ring-white/15 overflow-hidden shrink-0 grid place-items-center select-none ${className}`}
      title="Royal Soft - رويال سوفت"
    >
      <img
        src={logoImg}
        alt="Royal Soft Logo"
        className="w-full h-full object-contain scale-[1.32] pointer-events-none"
        draggable={false}
      />
    </div>
  )
}
