import React, { useRef, useState } from 'react'
import { ShieldAlert, Copy, Check, Upload, ShieldCheck } from 'lucide-react'
import { activate } from '../license.js'
import { copyText } from '../utils.js'
import BrandLogo from './BrandLogo.jsx'

export default function Activation({ deviceId, onDone }) {
  const [keyInput, setKeyInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)
  const [fileName, setFileName] = useState('')
  const fileRef = useRef(null)

  const handleCopy = async () => {
    const ok = await copyText(deviceId)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  const handleImportFile = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const txt = await f.text()
      setKeyInput(txt.trim())
      setFileName(f.name)
      setErr('')
    } catch {
      setErr('تعذر قراءة ملف الترخيص')
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!keyInput.trim()) {
      setErr('يرجى إدخال أو لصق كود/ملف الترخيص أولاً')
      return
    }
    setErr('')
    setBusy(true)
    const r = await activate(keyInput)
    setBusy(false)
    if (r.ok) onDone()
    else setErr(r.msg)
  }

  return (
    <div className="app-bg min-h-full max-w-md mx-auto text-slate-900 dark:text-white flex flex-col justify-center px-5 py-6 safe-top safe-bottom overflow-y-auto transition-colors duration-300">
      <div className="flex items-center gap-2 mb-4">
        <BrandLogo size="md" />
        <div className="leading-tight">
          <div className="text-sm font-bold">Royal Soft</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">رويال سوفت</div>
        </div>
      </div>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 grid place-items-center mb-3">
            <ShieldAlert size={34} />
          </div>
          <h1 className="text-xl font-bold">انتهت الفترة التجريبية</h1>
          <p className="text-slate-600 dark:text-slate-300 text-sm mt-2 leading-relaxed font-medium">
            انتهت الفترة التجريبية (7 أيام)، يرجى الاتصال بالموزع لتفعيل البرنامج وإدخال كود/ملف الترخيص
          </p>
        </div>

        <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 text-center">
            رمز / بصمة الجهاز (أرسله للموزع للحصول على الترخيص)
          </div>
          <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 rounded-xl px-3 py-2.5 border border-slate-200 dark:border-slate-700">
            <span dir="ltr" className="font-mono text-sm font-bold tracking-wider text-slate-800 dark:text-emerald-400 select-all truncate">
              {deviceId || '...'}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="shrink-0 flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white px-3 py-1.5 text-xs font-bold active:scale-95 transition"
            >
              {copied ? <><Check size={14} /> تم النسخ</> : <><Copy size={14} /> نسخ</>}
            </button>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                كود التفعيل أو محتوى ملف الترخيص
              </label>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                <Upload size={14} /> استيراد ملف الترخيص
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".lic,.txt,.json,.key,text/plain,application/json,*/*"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>
            <textarea
              className="inp font-mono text-sm leading-relaxed"
              dir="ltr"
              rows={3}
              placeholder="BSH-XXXX-XXXX-2026 أو الصق محتوى ملف الترخيص هنا..."
              value={keyInput}
              onChange={(e) => {
                setKeyInput(e.target.value)
                if (err) setErr('')
              }}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
            />
            {fileName && (
              <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                تم تحميل الملف: {fileName}
              </div>
            )}
          </div>

          {err && (
            <div className="bg-red-500/15 border border-red-500/50 text-red-600 dark:text-red-300 rounded-2xl p-3 text-xs text-center font-bold">
              {err}
            </div>
          )}

          <button
            disabled={busy}
            className="btn bg-emerald-600 hover:bg-emerald-500 w-full flex items-center justify-center gap-2 disabled:opacity-60 shadow-lg shadow-emerald-600/20"
          >
            <ShieldCheck size={20} />
            {busy ? 'جارٍ التحقق...' : 'تفعيل البرنامج الآن'}
          </button>
        </form>
      </div>
    </div>
  )
}
