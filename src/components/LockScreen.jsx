import React, { useState } from 'react'
import { Lock, Delete } from 'lucide-react'
import { hash } from '../utils.js'
import BrandLogo from './BrandLogo.jsx'

export default function LockScreen({ settings, onUnlock, onHintDone }) {
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)
  const showHint = settings.hintShown && !settings.changed

  const submit = (v) => {
    if (hash(v) === settings.pass) { if (showHint) onHintDone(); onUnlock() }
    else { setErr(true); setTimeout(() => { setPin(''); setErr(false) }, 600) }
  }
  const press = (d) => {
    if (err) return
    const v = (pin + d).slice(0, 12)
    setPin(v)
    if (v.length >= 4 && hash(v) === settings.pass) submit(v)
  }

  return (
    <div className="h-full max-w-md mx-auto bg-slate-900 dark:bg-slate-950 text-white flex flex-col items-center justify-center px-6 safe-top safe-bottom relative">
      <div className="absolute top-0 start-0 p-4 safe-top flex items-center gap-2">
        <BrandLogo size="md" />
        <div className="leading-tight">
          <div className="text-sm font-bold">Royal Soft</div>
          <div className="text-[11px] text-slate-400">رويال سوفت</div>
        </div>
      </div>
      <div className="w-20 h-20 rounded-3xl bg-emerald-500 grid place-items-center mb-4"><Lock size={38} /></div>
      <h1 className="text-2xl font-bold">{settings.name}</h1>
      <p className="text-slate-400 mt-1 mb-6">أدخل كلمة السر للدخول</p>
      <div className={`flex gap-3 h-6 mb-2 ${err ? 'animate-pulse' : ''}`}>
        {Array.from({ length: Math.max(4, pin.length) }).map((_, i) => (
          <span key={i} className={`w-4 h-4 rounded-full border-2 ${err ? 'border-red-500 bg-red-500' : i < pin.length ? 'bg-emerald-400 border-emerald-400' : 'border-slate-500'}`} />
        ))}
      </div>
      <p className="h-6 text-red-400 text-sm">{err ? 'كلمة السر غير صحيحة' : showHint ? 'تلميح: كلمة السر الافتراضية 1234' : ''}</p>
      <div className="grid grid-cols-3 gap-4 mt-4 w-full max-w-xs" dir="ltr">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button key={n} onClick={() => press(String(n))} className="h-16 rounded-full bg-white/10 text-2xl font-bold active:bg-white/25">{n}</button>
        ))}
        <button onClick={() => setPin(pin.slice(0, -1))} className="h-16 rounded-full grid place-items-center active:bg-white/25"><Delete /></button>
        <button onClick={() => press('0')} className="h-16 rounded-full bg-white/10 text-2xl font-bold active:bg-white/25">0</button>
        <button onClick={() => pin && submit(pin)} className="h-16 rounded-full bg-emerald-500 text-lg font-bold active:scale-95">دخول</button>
      </div>
    </div>
  )
}
