import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { CUR, fmtMoney, fmtDate } from './utils.js'

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const ROWS_FIRST = 9, ROWS_NEXT = 18

export async function exportPdf({ name, periodLabel, typeLabel, list, sums, codes }) {
  await document.fonts.ready
  const chunks = []
  let i = 0
  chunks.push(list.slice(0, ROWS_FIRST)); i = ROWS_FIRST
  while (i < list.length) { chunks.push(list.slice(i, i + ROWS_NEXT)); i += ROWS_NEXT }
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 794, H = 1123

  const header = `
    <div style="background:#0f172a;color:#fff;border-radius:14px;padding:14px 20px;margin-bottom:14px;line-height:1.8;overflow:visible">
      <div style="font-size:24px;font-weight:700;line-height:1.8;padding:8px 4px;overflow:visible">تقرير الصندوق النقدي</div>
      <div style="font-size:15px;color:#cbd5e1;line-height:1.8;padding:8px 4px;overflow:visible">${esc(name)}</div>
      <div style="font-size:14px;line-height:1.8;padding:8px 4px;overflow:visible">الفترة: <b>${esc(periodLabel)}</b> &nbsp;|&nbsp; النوع: <b>${esc(typeLabel)}</b></div>
    </div>
    <div style="display:flex;gap:10px;margin-bottom:14px;flex-direction:column;overflow:visible">
      ${codes.map((c) => `
        <div style="border:1px solid #e2e8f0;border-radius:12px;padding:10px 14px;background:#fff;color:#0f172a;line-height:1.8;overflow:visible">
          <div style="font-weight:700;margin-bottom:4px;line-height:1.8;padding:8px 4px;overflow:visible;white-space:normal">${CUR[c].label} (${CUR[c].sym})</div>
          <div style="display:flex;gap:10px;overflow:visible">
            <div style="flex:1;background:#ecfdf5;border-radius:10px;padding:6px;text-align:center;line-height:1.8;overflow:visible"><div style="font-size:12px;color:#64748b;line-height:1.8;padding:8px 4px;overflow:visible">إجمالي المقبوضات</div><div dir="ltr" style="font-weight:700;color:#059669;font-size:16px;line-height:1.8;padding:8px 4px;overflow:visible">${fmtMoney(sums[c].in, c)}</div></div>
            <div style="flex:1;background:#fef2f2;border-radius:10px;padding:6px;text-align:center;line-height:1.8;overflow:visible"><div style="font-size:12px;color:#64748b;line-height:1.8;padding:8px 4px;overflow:visible">إجمالي المدفوعات</div><div dir="ltr" style="font-weight:700;color:#dc2626;font-size:16px;line-height:1.8;padding:8px 4px;overflow:visible">${fmtMoney(sums[c].out, c)}</div></div>
            <div style="flex:1;background:#f1f5f9;border-radius:10px;padding:6px;text-align:center;line-height:1.8;overflow:visible"><div style="font-size:12px;color:#64748b;line-height:1.8;padding:8px 4px;overflow:visible">صافي الحركة</div><div dir="ltr" style="font-weight:700;color:#0f172a;font-size:16px;line-height:1.8;padding:8px 4px;overflow:visible">${fmtMoney(sums[c].bal, c)}</div></div>
          </div>
        </div>`).join('')}
    </div>`

  for (let p = 0; p < chunks.length; p++) {
    const rows = chunks[p].map((t, k) => `
      <tr style="background:${k % 2 ? '#f8fafc' : '#fff'};color:#0f172a;line-height:1.8">
        <td style="padding:8px 4px;border-bottom:1px solid #e2e8f0;line-height:1.8;overflow:visible;vertical-align:middle">${fmtDate(t.date)}</td>
        <td style="padding:8px 4px;border-bottom:1px solid #e2e8f0;color:${t.type === 'in' ? '#059669' : '#dc2626'};font-weight:700;line-height:1.8;overflow:visible;vertical-align:middle">${t.type === 'in' ? 'قبض' : 'دفع'}</td>
        <td dir="ltr" style="padding:8px 4px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;line-height:1.8;overflow:visible;vertical-align:middle">${t.type === 'in' ? '+' : '-'}${fmtMoney(t.amount, t.currency)}</td>
        <td style="padding:8px 4px;border-bottom:1px solid #e2e8f0;line-height:1.8;overflow:visible;white-space:normal;word-break:break-word;vertical-align:middle">${esc(t.note) || '-'}</td>
      </tr>`).join('')
    const el = document.createElement('div')
    el.id = 'pdf-export-root'
    el.dir = 'rtl'
    el.style.cssText = `position:fixed;left:-10000px;top:0;width:${W}px;height:${H}px;box-sizing:border-box;padding:32px;background:#fff;font-family:Cairo,sans-serif;color:#0f172a;font-size:14px;line-height:1.8;overflow:visible`
    el.innerHTML = `${p === 0 ? header : ''}
      <table style="width:100%;border-collapse:collapse;text-align:right;line-height:1.8;overflow:visible">
        <thead><tr style="background:#0f172a;color:#fff;line-height:1.8">
          <th style="padding:8px 4px;width:16%;line-height:1.8;overflow:visible;vertical-align:middle">تاريخ القبض/الدفع</th><th style="padding:8px 4px;width:10%;line-height:1.8;overflow:visible;vertical-align:middle">النوع</th><th style="padding:8px 4px;width:24%;line-height:1.8;overflow:visible;vertical-align:middle">المبلغ</th><th style="padding:8px 4px;line-height:1.8;overflow:visible;vertical-align:middle">الملاحظات</th>
        </tr></thead><tbody>${rows}</tbody></table>
      <div style="position:absolute;bottom:14px;left:0;right:0;text-align:center;font-size:11px;color:#94a3b8;line-height:1.8;padding:8px 4px;overflow:visible">صفحة ${p + 1} من ${chunks.length} • ${fmtDate(new Date().toISOString().slice(0, 10))}</div>`
    document.body.appendChild(el)
    const canvas = await html2canvas(el, {
      scale: 2,
      backgroundColor: '#fff',
      windowWidth: 1200,
      onclone: (clonedDoc) => {
        const style = clonedDoc.createElement('style')
        style.textContent = `
          #pdf-export-root,
          #pdf-export-root * {
            font-family: 'Tahoma', 'Arial', sans-serif !important;
            overflow: visible !important;
          }
          #pdf-export-root div,
          #pdf-export-root span,
          #pdf-export-root td,
          #pdf-export-root th,
          #pdf-export-root h1,
          #pdf-export-root h2,
          #pdf-export-root h3,
          #pdf-export-root p {
            padding-top: 10px !important;
            padding-bottom: 10px !important;
            line-height: 2 !important;
          }
        `
        clonedDoc.head.appendChild(style)
      },
    })
    document.body.removeChild(el)
    if (p) pdf.addPage()
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297)
  }

  const fileName = `cash-report-${new Date().toISOString().slice(0, 10)}.pdf`

  if (Capacitor.isNativePlatform()) {
    const dataUri = pdf.output('datauristring')
    const base64Data = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Cache,
    })
    try {
      await Share.share({
        title: 'تقرير الصندوق النقدي',
        text: `${name} - ${periodLabel}`,
        url: saved.uri,
        dialogTitle: 'مشاركة أو حفظ ملف PDF',
      })
    } catch (err) {
      const msg = String(err?.message || err || '').toLowerCase()
      if (!msg.includes('cancel')) throw err
    }
  } else {
    pdf.save(fileName)
  }
}
