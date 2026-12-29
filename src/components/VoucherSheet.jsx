import React, { useState } from 'react'
import { X } from 'lucide-react'
import { today } from '../utils.js'

export default function VoucherSheet({ init, onClose, onSave }) {
  const t0 = init.tx
  const [type, setType] = useState(init.type)
  const [amount, setAmount] = useState(t0 ? String(t0.amount) : '')
  const [currency, setCurrency] = useState(t0?.currency || 'SYP')
  const [date, setDate] = useState(t0?.date || today())
  const [note, setNote] = useState(t0?.note || '')
  const [err, setErr] = useState('')

  const submit = (e) => {
    e.preventDefault()
    const a = parseFloat(amount)
    if (!(a > 0)) return setErr('أدخل مبلغًا أكبر من صفر')
    if (!date) return setErr('تاريخ القبض/الدفع مطلوب')
    onSave({ ...(t0 || {}), type, amount: a, currency, date, note: note.trim() })
  }
  const inn = type === 'in'

  return (
    <div className="absolute inset-0 z-50 bg-black/50 flex items-end" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="sheet bg-slate-50 w-full rounded-t-3xl p-5 space-y-4 max-h-[92%] overflow-y-auto safe-bottom">
        <div className="flex justify-between items-center">
          <h2 className="font-bold text-lg">{t0 ? 'تعديل الحركة' : inn ? 'سند قبض جديد' : 'سند دفع جديد'}</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-full bg-slate-200"><X size={20} /></button>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-slate-200 p-1 rounded-2xl">
          <button type="button" onClick={() => setType('in')} className={`py-3 rounded-xl font-bold ${inn ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>قبض (+)</button>
          <button type="button" onClick={() => setType('out')} className={`py-3 rounded-xl font-bold ${!inn ? 'bg-red-600 text-white' : 'text-slate-600'}`}>دفع (-)</button>
        </div>

        <label className="block">
          <span className="text-sm font-bold text-slate-600">المبلغ</span>
          <input className="inp text-2xl font-bold mt-1" type="number" inputMode="decimal" min="0" step="any" placeholder="0" dir="ltr" value={amount}
            onKeyDown={(e) => ['-', '+', 'e', 'E'].includes(e.key) && e.preventDefault()}
            onChange={(e) => setAmount(e.target.value.replace('-', ''))} autoFocus />
        </label>

        <div>
          <span className="text-sm font-bold text-slate-600">العملة</span>
          <div className="grid grid-cols-2 gap-2 mt-1">
            {[['SYP', 'ليرة سورية (ل.س)'], ['USD', 'دولار ($)']].map(([c, l]) => (
              <button type="button" key={c} onClick={() => setCurrency(c)} className={`py-3 rounded-2xl font-bold border-2 ${currency === c ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600'}`}>{l}</button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="text-sm font-bold text-slate-600">{inn ? 'تاريخ القبض' : 'تاريخ الدفع'} *</span>
          <input className="inp mt-1" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        <label className="block">
          <span className="text-sm font-bold text-slate-600">الملاحظات / البيان</span>
          <textarea className="inp mt-1" rows={3} placeholder="تفاصيل الحركة..." value={note} onChange={(e) => setNote(e.target.value)} />
        </label>

        {err && <p className="text-red-600 text-sm font-bold">{err}</p>}
        <button className={`btn w-full text-lg ${inn ? 'bg-emerald-600' : 'bg-red-600'}`}>{t0 ? 'حفظ التعديلات' : inn ? 'حفظ سند القبض' : 'حفظ سند الدفع'}</button>
      </form>
    </div>
  )
}
