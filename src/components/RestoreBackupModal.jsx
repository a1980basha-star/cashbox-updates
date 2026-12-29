import React, { useEffect, useRef, useState } from 'react'
import { X, RotateCcw, Trash2, Share2, FolderUp, Clock, HardDrive, Archive } from 'lucide-react'
import { listBackups, readBackupData, deleteBackup, shareBackup, formatBytes } from '../backup.js'

export default function RestoreBackupModal({ open, onClose, onRestoreData, onNotify }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [busyName, setBusyName] = useState('')
  const extFileRef = useRef(null)

  const refresh = async () => {
    setLoading(true)
    try {
      const list = await listBackups()
      setItems(list)
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) refresh()
  }, [open])

  if (!open) return null

  const handleRestoreItem = async (item) => {
    setBusyName(item.name)
    try {
      const parsed = await readBackupData(item.name)
      const count = parsed.txs.length
      if (!confirm(`استرجاع نسخة (${item.dateLabel} - ${item.timeLabel})؟\nسيتم استبدال البيانات الحالية بـ ${count} حركة.`)) {
        return
      }
      onRestoreData(parsed)
      onNotify?.('تم استرجاع النسخة الاحتياطية بنجاح', true)
      onClose()
    } catch {
      onNotify?.('تعذر قراءة أو استرجاع هذه النسخة الاحتياطية', false)
    } finally {
      setBusyName('')
    }
  }

  const handleDeleteItem = async (item) => {
    if (!confirm(`هل تريد حذف النسخة الاحتياطية (${item.dateLabel} - ${item.timeLabel})؟`)) return
    setBusyName(item.name)
    try {
      await deleteBackup(item.name)
      setItems((prev) => prev.filter((x) => x.name !== item.name))
      onNotify?.('تم حذف النسخة الاحتياطية', true)
    } catch {
      onNotify?.('تعذر حذف النسخة الاحتياطية', false)
    } finally {
      setBusyName('')
    }
  }

  const handleShareItem = async (item) => {
    setBusyName(item.name)
    try {
      await shareBackup(item.name)
    } catch {
      onNotify?.('تعذر مشاركة النسخة الاحتياطية', false)
    } finally {
      setBusyName('')
    }
  }

  const handleImportExternal = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const parsed = JSON.parse(await f.text())
      if (!Array.isArray(parsed?.txs) || !parsed?.settings) throw new Error('invalid')
      if (!confirm(`سيتم استبدال البيانات الحالية بـ ${parsed.txs.length} حركة من الملف الخارجي. متابعة؟`)) return
      onRestoreData(parsed)
      onNotify?.('تم استيراد واسترجاع النسخة الخارجية بنجاح', true)
      onClose()
    } catch {
      onNotify?.('ملف النسخة الاحتياطية غير صالح', false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="sheet bg-white dark:bg-slate-900 w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[85vh] flex flex-col overflow-hidden safe-bottom">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Archive size={20} className="text-emerald-600" />
              استرجاع نسخة احتياطية
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              النسخ المحفوظة داخل التطبيق (مرتبة من الأحدث للأقدم)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 grid place-items-center active:scale-95"
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>

        {/* Backup List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">جارٍ تحميل النسخ المحفوظة...</div>
          ) : items.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 grid place-items-center mx-auto">
                <Archive size={28} />
              </div>
              <div className="font-bold text-slate-700 dark:text-slate-200 text-sm">
                لا توجد نسخ احتياطية محفوظة بعد
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                اضغط على «أخذ نسخة احتياطية» لحفظ نسخة منظمة هنا، أو استخدم الزر بالأسفل للاستيراد من ملف خارجي.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const isBusy = busyName === item.name
              return (
                <div
                  key={item.name}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3.5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900 dark:text-white">
                        <Clock size={15} className="text-emerald-600 shrink-0" />
                        <span className="num">{item.dateLabel}</span>
                        <span className="text-slate-400">•</span>
                        <span className="num">{item.timeLabel}</span>
                      </div>
                      <div dir="ltr" className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate text-right">
                        {item.name}
                      </div>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-slate-200/80 dark:bg-slate-700 px-2 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 num">
                      <HardDrive size={12} />
                      {formatBytes(item.size)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRestoreItem(item)}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 px-3 text-xs font-bold active:scale-95 transition disabled:opacity-60"
                    >
                      <RotateCcw size={15} />
                      استرجاع
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleShareItem(item)}
                      className="flex items-center justify-center gap-1 rounded-xl bg-blue-600/15 text-blue-600 dark:text-blue-400 py-2.5 px-3 text-xs font-bold active:scale-95 transition disabled:opacity-60"
                      title="مشاركة النسخة"
                    >
                      <Share2 size={15} />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteItem(item)}
                      className="flex items-center justify-center gap-1 rounded-xl bg-red-600/15 text-red-600 dark:text-red-400 py-2.5 px-3 text-xs font-bold active:scale-95 transition disabled:opacity-60"
                      title="حذف النسخة"
                    >
                      <Trash2 size={15} />
                      حذف
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Footer: External file import */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={() => extFileRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 py-3 px-4 text-sm font-bold active:scale-95 transition"
          >
            <FolderUp size={18} className="text-slate-500 dark:text-slate-400" />
            استيراد نسخة من ملف خارجي
          </button>
          <input
            ref={extFileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleImportExternal}
          />
        </div>
      </div>
    </div>
  )
}
