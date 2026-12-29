import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Home, List, BarChart3, Settings as Cog, Lock, Clock } from 'lucide-react'
import { loadData, saveData, uid, totals } from './utils.js'
import LockScreen from './components/LockScreen.jsx'
import Dashboard from './components/Dashboard.jsx'
import Transactions from './components/Transactions.jsx'
import VoucherSheet from './components/VoucherSheet.jsx'
import Reports from './components/Reports.jsx'
import Settings from './components/Settings.jsx'
import Activation from './components/Activation.jsx'
import BrandLogo from './components/BrandLogo.jsx'
import UpdateButton from './components/UpdateButton.jsx'
import { getLicenseStatus } from './license.js'
import { checkLatestRelease } from './updater.js'

const TABS = [
  ['home', 'الرئيسية', Home],
  ['txs', 'الحركات', List],
  ['reports', 'التقارير', BarChart3],
  ['settings', 'الإعدادات', Cog],
]

export default function App() {
  const [data, setData] = useState(null)
  const [locked, setLocked] = useState(true)
  const [tab, setTab] = useState('home')
  const [sheet, setSheet] = useState(null) // {type, tx}
  const [status, setStatus] = useState(undefined) // undefined = checking
  const [update, setUpdate] = useState(null)

  const refreshStatus = useCallback(() => getLicenseStatus().then(setStatus).catch(() => setStatus(null)), [])

  useEffect(() => {
    loadData().then(setData)
    refreshStatus()
  }, [refreshStatus])

  // Silent background update check (only when online)
  useEffect(() => {
    let alive = true
    const run = () => checkLatestRelease().then((r) => { if (alive && r) setUpdate(r) })
    run()
    window.addEventListener('online', run)
    const iv = setInterval(run, 6 * 60 * 60 * 1000)
    return () => { alive = false; window.removeEventListener('online', run); clearInterval(iv) }
  }, [])

  // Re-check trial expiry periodically while app is open
  useEffect(() => {
    if (!status || status.activated) return
    const iv = setInterval(refreshStatus, 60 * 1000)
    return () => clearInterval(iv)
  }, [status, refreshStatus])

  const update_ = (fn) => setData((d) => { const n = fn(d); saveData(n); return n })
  const sums = useMemo(() => totals(data?.txs || []), [data])

  if (!data || status === undefined) return <div className="h-full grid place-items-center text-slate-500">...</div>

  const lic = status?.activated ? { key: status.key, at: status.at } : null
  const trialExpired = !status || (!status.activated && status.expired)

  if (trialExpired) {
    return (
      <>
        <Activation deviceId={status?.deviceId || ''} onDone={refreshStatus} />
        <UpdateButton update={update} />
      </>
    )
  }

  if (locked) {
    return (
      <>
        <LockScreen
          settings={data.settings}
          onUnlock={() => setLocked(false)}
          onHintDone={() => update_((d) => ({ ...d, settings: { ...d.settings, hintShown: false } }))}
        />
        <UpdateButton update={update} />
      </>
    )
  }

  const saveTx = (t) => {
    update_((d) => ({ ...d, txs: t.id && d.txs.some((x) => x.id === t.id) ? d.txs.map((x) => (x.id === t.id ? t : x)) : [{ ...t, id: uid(), createdAt: Date.now() }, ...d.txs] }))
    setSheet(null)
  }
  const delTx = (id) => { if (confirm('هل تريد حذف هذه الحركة؟')) update_((d) => ({ ...d, txs: d.txs.filter((x) => x.id !== id) })) }
  const edit = (tx) => setSheet({ type: tx.type, tx })
  const add = (type) => setSheet({ type })

  return (
    <div className="app-bg h-full max-w-md mx-auto flex flex-col relative">
      <header className="safe-top bg-slate-900 dark:bg-black/60 text-white border-b border-white/5">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size="sm" />
            <h1 className="font-bold text-lg truncate">{data.settings.name}</h1>
          </div>
          <button onClick={() => setLocked(true)} className="shrink-0 flex items-center gap-1.5 bg-white/10 rounded-full px-3 py-2 text-sm active:scale-95">
            <Lock size={16} /> قفل التطبيق الآن
          </button>
        </div>
        {!status.activated && (
          <button
            onClick={() => setTab('settings')}
            className="w-full flex items-center justify-center gap-1.5 bg-amber-500/90 text-slate-950 text-xs font-bold py-1.5"
          >
            <Clock size={14} /> نسخة تجريبية — متبقٍ {status.daysLeft} {status.daysLeft > 2 && status.daysLeft < 11 ? 'أيام' : 'يوم'} • اضغط للتفعيل
          </button>
        )}
      </header>

      <main className="flex-1 overflow-y-auto pb-28">
        {tab === 'home' && <Dashboard txs={data.txs} sums={sums} onAdd={add} onEdit={edit} onDelete={delTx} onMore={() => setTab('txs')} />}
        {tab === 'txs' && <Transactions txs={data.txs} onEdit={edit} onDelete={delTx} />}
        {tab === 'reports' && <Reports txs={data.txs} name={data.settings.name} />}
        {tab === 'settings' && <Settings data={data} update={update_} lic={lic} status={status} onLicenseChange={refreshStatus} />}
      </main>

      <nav className="safe-bottom absolute bottom-0 inset-x-0 bg-white border-t border-slate-200 grid grid-cols-4">
        {TABS.map(([k, l, I]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold ${tab === k ? 'text-emerald-600' : 'text-slate-400'}`}>
            <I size={24} strokeWidth={tab === k ? 2.5 : 2} />{l}
          </button>
        ))}
      </nav>

      <UpdateButton update={update} withNav />
      {sheet && <VoucherSheet init={sheet} onClose={() => setSheet(null)} onSave={saveTx} />}
    </div>
  )
}
