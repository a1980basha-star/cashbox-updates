import React, { useMemo, useState } from 'react'
import { FileDown } from 'lucide-react'
import { CUR, CODES, fmtMoney, fmtDate, totals, rangeFor, today } from '../utils.js'
import { exportPdf } from '../pdf.js'
import { TxItem } from './Transactions.jsx'

const PERIODS = [['all', 'الكل'], ['today', 'اليوم'], ['week', 'هذا الأسبوع'], ['month', 'هذا الشهر'], ['custom', 'فترة مخصصة']]

export default function Reports({ txs, name }) {
  const [period, setPeriod] = useState('month')
  const [from, setFrom] = useState(today())
  const [to, setTo] = useState(today())
  const [type, setType] = useState('all')
  const [cur, setCur] = useState('all')
  const [busy, setBusy] = useState(false)

  const [f, t] = period === 'custom' ? [from, to] : rangeFor(period)
  const list = useMemo(() => txs
    .filter((x) => (!f || x.date >= f) && (!t || x.date <= t) && (type === 'all' || x.type === type) && (cur === 'all' || x.currency === cur))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt), [txs, f, t, type, cur])
  const sums = totals(list)
  const codes = cur === 'all' ? CODES : [cur]
  const periodLabel = f || t ? `من ${fmtDate(f) || '...'} إلى ${fmtDate(t) || '...'}` : 'كل الفترات'

  const doExport = async () => {
    setBusy(true)
    try { await exportPdf({ name, periodLabel, typeLabel: { all: 'الكل', in: 'مقبوضات', out: 'مدفوعات' }[type], list, sums, codes }) }
    catch (e) { alert('تعذر إنشاء PDF: ' + e.message) }
    setBusy(false)
  }

  const Pill = ({ on, ...p }) => <button {...p} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap ${on ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'}`} />

  return (
    <div className="p-4 space-y-4">
      <div className="space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1">{PERIODS.map(([k, l]) => <Pill key={k} on={period === k} onClick={() => setPeriod(k)}>{l}</Pill>)}</div>
        {period === 'custom' && (
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-bold text-slate-600">من تاريخ<input type="date" className="inp mt-1" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
            <label className="text-xs font-bold text-slate-600">إلى تاريخ<input type="date" className="inp mt-1" value={to} onChange={(e) => setTo(e.target.value)} /></label>
          </div>
        )}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[['all', 'الكل'], ['in', 'مقبوضات'], ['out', 'مدفوعات']].map(([k, l]) => <Pill key={k} on={type === k} onClick={() => setType(k)}>{l}</Pill>)}
          <span className="w-px bg-slate-300" />
          {[['all', 'كل العملات'], ['SYP', 'ل.س'], ['USD', '$']].map(([k, l]) => <Pill key={k} on={cur === k} onClick={() => setCur(k)}>{l}</Pill>)}
        </div>
      </div>

      <div className="text-sm text-slate-500">{periodLabel} • {list.length} حركة</div>

      {codes.map((c) => (
        <div key={c} className="bg-white rounded-3xl p-4 shadow-sm">
          <div className="font-bold mb-3">{CUR[c].label} ({CUR[c].sym})</div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-emerald-50 rounded-2xl p-2"><div className="text-[11px] text-slate-500">المقبوضات</div><div className="font-bold text-emerald-600 text-sm"><span className="num">{fmtMoney(sums[c].in, c)}</span></div></div>
            <div className="bg-red-50 rounded-2xl p-2"><div className="text-[11px] text-slate-500">المدفوعات</div><div className="font-bold text-red-600 text-sm"><span className="num">{fmtMoney(sums[c].out, c)}</span></div></div>
            <div className="bg-slate-100 rounded-2xl p-2"><div className="text-[11px] text-slate-500">الصافي</div><div className="font-bold text-sm"><span className="num">{fmtMoney(sums[c].bal, c)}</span></div></div>
          </div>
        </div>
      ))}

      <button disabled={busy || !list.length} onClick={doExport} className="btn w-full bg-slate-900 text-lg flex items-center justify-center gap-2 disabled:opacity-40">
        <FileDown /> {busy ? 'جارٍ الإنشاء...' : 'تصدير التقرير PDF'}
      </button>

      <div className="space-y-2">{list.slice().reverse().map((x) => <TxItem key={x.id} t={x} onEdit={() => {}} onDelete={() => {}} readOnly />)}</div>
    </div>
  )
}
