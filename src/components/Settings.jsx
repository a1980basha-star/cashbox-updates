import React, { useRef, useState } from 'react'
import { KeyRound, Store, Download, Upload, Trash2, ShieldCheck, Sun, Moon, Palette, Copy, Check, Fingerprint, Info, Share2, RotateCcw, Type } from 'lucide-react'
import { maskKey, activate } from '../license.js'
import { hash, DEFAULT, copyText, applyFontSize } from '../utils.js'
import { APP_VERSION } from '../updater.js'
import { createBackup, shareBackup, formatBytes } from '../backup.js'
import RestoreBackupModal from './RestoreBackupModal.jsx'

const Card = ({ icon: I, title, children }) => (
  <section className="bg-white rounded-3xl p-4 shadow-sm space-y-3">
    <h2 className="font-bold flex items-center gap-2"><I size={20} className="text-emerald-600" />{title}</h2>
    {children}
  </section>
)

export default function Settings({ data, update, lic, status, onLicenseChange }) {
  const [cur, setCur] = useState(''), [nw, setNw] = useState(''), [cf, setCf] = useState('')
  const [msg, setMsg] = useState(null)
  const [name, setName] = useState(data.settings.name)
  const [licInput, setLicInput] = useState('')
  const [licBusy, setLicBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [backupBusy, setBackupBusy] = useState(false)
  const [lastBackup, setLastBackup] = useState(null)
  const [restoreOpen, setRestoreOpen] = useState(false)
  const licFile = useRef()
  const say = (t, ok = true) => { setMsg({ t, ok }); setTimeout(() => setMsg(null), 3500) }

  const isDark = data.settings.theme === 'dark'
  const setTheme = (theme) => update((d) => ({ ...d, settings: { ...d.settings, theme } }))
  const fontSize = data.settings.fontSize || 'medium'
  const setFontSize = (size) => {
    applyFontSize(size)
    update((d) => ({ ...d, settings: { ...d.settings, fontSize: size } }))
  }
  const deviceId = status?.deviceId || ''

  const copyDev = async () => {
    if (await copyText(deviceId)) { setCopied(true); setTimeout(() => setCopied(false), 2500) }
  }
  const importLic = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    try { setLicInput((await f.text()).trim()) } catch { say('تعذر قراءة ملف الترخيص', false) }
  }
  const doActivate = async (e) => {
    e.preventDefault()
    if (!licInput.trim()) return say('يرجى لصق كود/ملف الترخيص أولاً', false)
    setLicBusy(true)
    const r = await activate(licInput)
    setLicBusy(false)
    if (r.ok) { setLicInput(''); say('تم تفعيل البرنامج بنجاح'); onLicenseChange?.() }
    else say(r.msg, false)
  }

  const changePass = (e) => {
    e.preventDefault()
    if (hash(cur) !== data.settings.pass) return say('كلمة السر الحالية غير صحيحة', false)
    if (nw.length < 4) return say('كلمة السر الجديدة يجب ألا تقل عن 4 خانات', false)
    if (nw !== cf) return say('تأكيد كلمة السر غير مطابق', false)
    update((d) => ({ ...d, settings: { ...d.settings, pass: hash(nw), changed: true, hintShown: false } }))
    setCur(''); setNw(''); setCf(''); say('تم تغيير كلمة السر بنجاح')
  }
  const backup = async () => {
    setBackupBusy(true)
    try {
      const saved = await createBackup(data)
      setLastBackup(saved)
      say('تم حفظ النسخة الاحتياطية بنجاح داخل التطبيق')
    } catch {
      say('تعذر حفظ النسخة الاحتياطية', false)
    } finally {
      setBackupBusy(false)
    }
  }
  const shareLastBackup = async () => {
    if (!lastBackup) return
    try {
      await shareBackup(lastBackup.name, lastBackup.json)
    } catch {
      say('تعذر مشاركة النسخة الاحتياطية', false)
    }
  }
  const applyRestoredData = (d) => {
    update(() => ({ settings: { ...DEFAULT.settings, ...d.settings }, txs: d.txs }))
    setName(d.settings.name || data.settings.name)
  }
  const reset = () => {
    if (!confirm('سيتم حذف جميع الحركات نهائيًا. هل أنت متأكد؟')) return
    if (!confirm('تأكيد أخير: تصفير الصندوق؟ لا يمكن التراجع (يُنصح بأخذ نسخة احتياطية).')) return
    update((d) => ({ ...d, txs: [] })); say('تم تصفير الصندوق')
  }

  return (
    <div className="p-4 space-y-4">
      <h1 className="font-bold text-lg text-slate-700 px-1">الإعدادات والتحكم</h1>
      {msg && <div className={`fixed top-16 inset-x-4 max-w-md mx-auto z-50 text-white text-center font-bold rounded-2xl p-3 shadow-lg ${msg.ok ? 'bg-emerald-600' : 'bg-red-600'}`}>{msg.t}</div>}

      <Card icon={Palette} title="المظهر">
        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-2xl">
          <button onClick={() => setTheme('light')} className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition ${!isDark ? 'bg-white text-slate-900 shadow' : 'text-slate-500'}`}>
            <Sun size={18} /> الوضع الفاتح
          </button>
          <button onClick={() => setTheme('dark')} className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition ${isDark ? '!bg-slate-950 text-white shadow' : 'text-slate-500'}`}>
            <Moon size={18} /> الوضع الداكن
          </button>
        </div>
      </Card>

      <Card icon={Type} title="التحكم بحجم الخط">
        <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1 rounded-2xl">
          {[
            ['small', 'صغير', 'text-xs'],
            ['medium', 'متوسط (افتراضي)', 'text-sm'],
            ['large', 'كبير', 'text-base'],
          ].map(([key, label, sizeCls]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFontSize(key)}
              className={`flex items-center justify-center py-3 px-1 rounded-xl font-bold transition ${sizeCls} ${
                fontSize === key
                  ? isDark
                    ? '!bg-slate-950 text-white shadow'
                    : 'bg-white text-slate-900 shadow'
                  : 'text-slate-500'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      <Card icon={ShieldCheck} title="الترخيص والتفعيل">
        {lic ? (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3">
            <div className="text-emerald-600 font-bold">مفعّل بنجاح ✓ (ترخيص دائم)</div>
            <div dir="ltr" className="text-slate-500 text-sm font-mono text-right mt-1">{maskKey(lic.key)}</div>
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm font-bold text-amber-600">
            نسخة تجريبية — متبقٍ {status?.daysLeft ?? 0} من {status?.trialDays ?? 7} أيام. للتفعيل الدائم تواصل مع الموزع.
          </div>
        )}

        <div className="space-y-1.5">
          <div className="text-xs font-bold text-slate-500 flex items-center gap-1"><Fingerprint size={14} /> بصمة الجهاز (أرسلها للموزع)</div>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2.5">
            <span dir="ltr" className="font-mono text-sm font-bold tracking-wider text-emerald-600 select-all truncate">{deviceId || '...'}</span>
            <button type="button" onClick={copyDev} className="shrink-0 flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-3 py-1.5 text-xs font-bold active:scale-95">
              {copied ? <><Check size={14} /> تم النسخ</> : <><Copy size={14} /> نسخ</>}
            </button>
          </div>
        </div>

        {!lic && (
          <form onSubmit={doActivate} className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-500">كود التفعيل أو محتوى ملف الترخيص</label>
              <button type="button" onClick={() => licFile.current?.click()} className="flex items-center gap-1 text-xs font-bold text-emerald-600"><Upload size={14} /> استيراد ملف</button>
              <input ref={licFile} type="file" accept=".lic,.txt,.json,.key,text/plain,application/json,*/*" className="hidden" onChange={importLic} />
            </div>
            <textarea className="inp font-mono text-sm" dir="ltr" rows={3} placeholder="BSH-XXXX-XXXX-2026" value={licInput}
              onChange={(e) => setLicInput(e.target.value)} autoComplete="off" spellCheck={false} />
            <button disabled={licBusy} className="btn bg-emerald-600 w-full flex items-center justify-center gap-2 disabled:opacity-60">
              <ShieldCheck size={20} /> {licBusy ? 'جارٍ التحقق...' : 'تفعيل البرنامج الآن'}
            </button>
          </form>
        )}
      </Card>

      <Card icon={Store} title="اسم الصندوق / المتجر">
        <input className="inp" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn bg-slate-900 w-full" onClick={() => { update((d) => ({ ...d, settings: { ...d.settings, name: name.trim() || 'الصندوق النقدي' } })); say('تم حفظ الاسم') }}>حفظ الاسم</button>
      </Card>

      <Card icon={KeyRound} title="تغيير كلمة السر">
        <form onSubmit={changePass} className="space-y-3">
          <input className="inp" type="password" inputMode="numeric" placeholder="كلمة السر الحالية" value={cur} onChange={(e) => setCur(e.target.value)} />
          <input className="inp" type="password" inputMode="numeric" placeholder="كلمة السر الجديدة" value={nw} onChange={(e) => setNw(e.target.value)} />
          <input className="inp" type="password" inputMode="numeric" placeholder="تأكيد كلمة السر الجديدة" value={cf} onChange={(e) => setCf(e.target.value)} />
          <button className="btn bg-emerald-600 w-full">تغيير كلمة السر</button>
        </form>
      </Card>

      <Card icon={Download} title="النسخ الاحتياطي">
        <button
          onClick={backup}
          disabled={backupBusy}
          className="btn bg-blue-600 w-full flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <Download size={20} /> {backupBusy ? 'جارٍ حفظ النسخة...' : 'أخذ نسخة احتياطية'}
        </button>

        {lastBackup && (
          <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                آخر نسخة محفوظة ({formatBytes(lastBackup.size)})
              </div>
              <div dir="ltr" className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate text-right">
                {lastBackup.name}
              </div>
            </div>
            <button
              type="button"
              onClick={shareLastBackup}
              className="shrink-0 flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3 py-2 text-xs font-bold active:scale-95 transition"
            >
              <Share2 size={14} /> مشاركة (واتساب)
            </button>
          </div>
        )}

        <button
          onClick={() => setRestoreOpen(true)}
          className="btn bg-slate-700 w-full flex items-center justify-center gap-2"
        >
          <RotateCcw size={20} /> استرجاع نسخة احتياطية
        </button>
      </Card>

      <RestoreBackupModal
        open={restoreOpen}
        onClose={() => setRestoreOpen(false)}
        onRestoreData={applyRestoredData}
        onNotify={say}
      />

      <Card icon={Trash2} title="منطقة الخطر">
        <button onClick={reset} className="btn bg-red-600 w-full">تصفير الصندوق (حذف كل الحركات)</button>
      </Card>

      <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400 pb-2">
        <Info size={13} /> الإصدار <span dir="ltr" className="font-mono">v{APP_VERSION}</span> • Royal Soft
      </div>
    </div>
  )
}
