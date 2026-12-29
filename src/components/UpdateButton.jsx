import React from 'react'
import { Download } from 'lucide-react'
import { Capacitor } from '@capacitor/core'

export default function UpdateButton({ update, withNav = false }) {
  if (!update?.url) return null

  const open = (e) => {
    // In the native APK, navigating the WebView to an external URL hands it to the system browser
    if (Capacitor.isNativePlatform()) {
      e.preventDefault()
      window.location.href = update.url
    }
  }

  return (
    <a
      href={update.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={open}
      className={`fixed end-3.5 z-50 ${
        withNav ? 'bottom-20' : 'bottom-4'
      } flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-4 py-2.5 shadow-lg shadow-amber-500/30 ring-2 ring-white dark:ring-slate-900 active:scale-95 transition`}
      title={`الإصدار ${update.version}`}
    >
      <span className="relative flex h-2.5 w-2.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-slate-950 opacity-60" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-slate-950" />
      </span>
      <Download size={15} strokeWidth={2.5} />
      <span>يتوفر تحديث جديد</span>
      {update.version && (
        <span dir="ltr" className="bg-slate-950/15 rounded-full px-1.5 py-0.5 text-[11px] font-mono">
          v{update.version}
        </span>
      )}
    </a>
  )
}
