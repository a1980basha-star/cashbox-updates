import React from 'react'
import { Plus, Minus } from 'lucide-react'
import { CUR, CODES, fmtMoney } from '../utils.js'
import { TxItem } from './Transactions.jsx'

export default function Dashboard({ txs, sums, onAdd, onEdit, onDelete, onMore }) {
  return (
    <div className="p-4 space-y-5">
      {CODES.map((c) => {
        const s = sums[c]
        return (
          <section key={c}>
            <h2 className="font-bold text-slate-700 mb-2">{CUR[c].label} ({CUR[c].sym})</h2>
            <div className="rounded-3xl bg-slate-900 text-white p-5 shadow-lg">
              <div className="text-slate-400 text-sm">الرصيد الحالي في الصندوق</div>
              <div className={`text-3xl font-bold mt-1 ${s.bal < 0 ? 'text-red-400' : 'text-emerald-400'}`}><span className="num">{fmtMoney(s.bal, c)}</span></div>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div className="rounded-2xl bg-white p-3 border-s-4 border-emerald-500 shadow-sm">
                <div className="text-xs text-slate-500">إجمالي المقبوضات (+)</div>
                <div className="font-bold text-emerald-600 mt-1"><span className="num">{fmtMoney(s.in, c)}</span></div>
              </div>
              <div className="rounded-2xl bg-white p-3 border-s-4 border-red-500 shadow-sm">
                <div className="text-xs text-slate-500">إجمالي المدفوعات (-)</div>
                <div className="font-bold text-red-600 mt-1"><span className="num">{fmtMoney(s.out, c)}</span></div>
              </div>
            </div>
          </section>
        )
      })}

      <div className="grid gap-3">
        <button onClick={() => onAdd('in')} className="btn bg-emerald-600 text-lg py-4 flex items-center justify-center gap-2 shadow"><Plus size={24} /> سند قبض (إضافة للصندوق)</button>
        <button onClick={() => onAdd('out')} className="btn bg-red-600 text-lg py-4 flex items-center justify-center gap-2 shadow"><Minus size={24} /> سند دفع (صرف من الصندوق)</button>
      </div>

      <section>
        <div className="flex justify-between items-center mb-2">
          <h2 className="font-bold text-slate-700">أحدث الحركات</h2>
          <button onClick={onMore} className="text-emerald-600 text-sm font-bold">عرض الكل</button>
        </div>
        {txs.length === 0 && <p className="text-center text-slate-400 py-8">لا توجد حركات بعد</p>}
        <div className="space-y-2">
          {[...txs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 8).map((t) => <TxItem key={t.id} t={t} onEdit={onEdit} onDelete={onDelete} />)}
        </div>
      </section>
    </div>
  )
}
