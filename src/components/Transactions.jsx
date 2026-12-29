import React, { useMemo, useState } from 'react'
import { Search, Pencil, Trash2, ArrowDownLeft, ArrowUpRight, CalendarDays } from 'lucide-react'
import { fmtMoney, fmtDate } from '../utils.js'

export function TxItem({ t, onEdit, onDelete, readOnly }) {
  const inn = t.type === 'in'
  return (
    <div className="bg-white rounded-2xl p-3 shadow-sm flex gap-3">
      <div className={`w-11 h-11 shrink-0 rounded-xl grid place-items-center ${inn ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
        {inn ? <ArrowDownLeft /> : <ArrowUpRight />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start gap-2">
          <span className="font-bold text-sm">{inn ? 'سند قبض' : 'سند دفع'}</span>
          <span className={`font-bold ${inn ? 'text-emerald-600' : 'text-red-600'}`}><span className="num">{inn ? '+' : '-'}{fmtMoney(t.amount, t.currency)}</span></span>
        </div>
        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><CalendarDays size={13} /> {inn ? 'تاريخ القبض' : 'تاريخ الدفع'}: <span className="num">{fmtDate(t.date)}</span></div>
        {t.note && <p className="text-sm text-slate-600 mt-1 break-words">{t.note}</p>}
        {!readOnly && <div className="flex gap-4 mt-2">
          <button onClick={() => onEdit(t)} className="flex items-center gap-1 text-xs text-blue-600 font-bold p-1"><Pencil size={14} /> تعديل</button>
          <button onClick={() => onDelete(t.id)} className="flex items-center gap-1 text-xs text-red-600 font-bold p-1"><Trash2 size={14} /> حذف</button>
        </div>}
      </div>
    </div>
  )
}

const Chip = ({ on, ...p }) => <button {...p} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap ${on ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'}`} />

export default function Transactions({ txs, onEdit, onDelete }) {
  const [q, setQ] = useState('')
  const [type, setType] = useState('all')
  const [cur, setCur] = useState('all')
  const list = useMemo(() => txs
    .filter((t) => (type === 'all' || t.type === type) && (cur === 'all' || t.currency === cur) && (!q || (t.note || '').includes(q) || String(t.amount).includes(q) || t.date.includes(q)))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt), [txs, q, type, cur])
  return (
    <div className="p-4 space-y-3">
      <div className="relative">
        <Search className="absolute top-3.5 start-3 text-slate-400" size={20} />
        <input className="inp ps-10" placeholder="بحث في الملاحظات أو المبلغ أو التاريخ" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        <Chip on={type === 'all'} onClick={() => setType('all')}>الكل</Chip>
        <Chip on={type === 'in'} onClick={() => setType('in')}>مقبوضات</Chip>
        <Chip on={type === 'out'} onClick={() => setType('out')}>مدفوعات</Chip>
        <span className="w-px bg-slate-300" />
        <Chip on={cur === 'all'} onClick={() => setCur('all')}>كل العملات</Chip>
        <Chip on={cur === 'SYP'} onClick={() => setCur('SYP')}>ل.س</Chip>
        <Chip on={cur === 'USD'} onClick={() => setCur('USD')}>$</Chip>
      </div>
      <div className="text-xs text-slate-500">{list.length} حركة</div>
      {list.length === 0 && <p className="text-center text-slate-400 py-10">لا توجد نتائج</p>}
      <div className="space-y-2">{list.map((t) => <TxItem key={t.id} t={t} onEdit={onEdit} onDelete={onDelete} />)}</div>
    </div>
  )
}
