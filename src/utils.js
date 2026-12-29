import { get, set } from 'idb-keyval'

export const CUR = {
  SYP: { code: 'SYP', label: 'الليرة السورية', sym: 'ل.س' },
  USD: { code: 'USD', label: 'الدولار', sym: '$' },
}
export const CODES = ['SYP', 'USD']

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const fmtDate = (s) => {
  if (!s) return ''
  const [y, m, d] = s.split('-')
  return `${d}/${m}/${y}`
}
export const fmtMoney = (n, c) =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: c === 'USD' ? 2 : 0 }).format(n || 0) +
  ' ' + CUR[c].sym

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

// simple non-cryptographic hash (works on non-secure contexts too)
export const hash = (str) => {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

export const totals = (txs) => {
  const r = {}
  CODES.forEach((c) => (r[c] = { in: 0, out: 0, bal: 0 }))
  txs.forEach((t) => {
    const x = r[t.currency]
    if (!x) return
    if (t.type === 'in') x.in += t.amount
    else x.out += t.amount
    x.bal = x.in - x.out
  })
  return r
}

export const applyTheme = (theme) => {
  const isDark = theme === 'dark'
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', isDark)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', isDark ? '#020617' : '#0f172a')
  }
  try { localStorage.setItem('cashbox-theme', isDark ? 'dark' : 'light') } catch {}
}

export const FONT_SIZES = { small: '14px', medium: '16px', large: '18px' }

export const applyFontSize = (size) => {
  const val = FONT_SIZES[size] ? size : 'medium'
  if (typeof document !== 'undefined') {
    document.documentElement.style.fontSize = FONT_SIZES[val]
    document.documentElement.dataset.fontSize = val
  }
  try { localStorage.setItem('cashbox-font-size', val) } catch {}
}

export const copyText = async (text) => {
  if (!text) return false
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {}
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    ta.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

export const DEFAULT = {
  settings: { name: 'الصندوق النقدي', pass: hash('1234'), hintShown: true, changed: false, theme: 'light', fontSize: 'medium' },
  txs: [],
}
const KEY = 'cashbox-v1'
export const loadData = async () => {
  try {
    const d = (await get(KEY)) ?? JSON.parse(localStorage.getItem(KEY) || 'null')
    const savedTheme = (() => { try { return localStorage.getItem('cashbox-theme') } catch { return null } })()
    const savedFont = (() => { try { return localStorage.getItem('cashbox-font-size') } catch { return null } })()
    const validFont = FONT_SIZES[savedFont] ? savedFont : 'medium'
    if (!d) {
      const init = {
        ...DEFAULT,
        settings: { ...DEFAULT.settings, theme: savedTheme === 'dark' ? 'dark' : 'light', fontSize: validFont },
      }
      applyTheme(init.settings.theme)
      applyFontSize(init.settings.fontSize)
      return init
    }
    const merged = {
      settings: {
        ...DEFAULT.settings,
        ...d.settings,
        theme: d.settings?.theme || (savedTheme === 'dark' ? 'dark' : 'light'),
        fontSize: FONT_SIZES[d.settings?.fontSize] ? d.settings.fontSize : validFont,
      },
      txs: d.txs || [],
    }
    applyTheme(merged.settings.theme)
    applyFontSize(merged.settings.fontSize)
    return merged
  } catch {
    return DEFAULT
  }
}
export const saveData = (d) => {
  if (d?.settings?.theme) applyTheme(d.settings.theme)
  if (d?.settings?.fontSize) applyFontSize(d.settings.fontSize)
  set(KEY, d).catch(() => {})
  try { localStorage.setItem(KEY, JSON.stringify(d)) } catch {}
}

export const rangeFor = (p) => {
  const now = new Date()
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  if (p === 'today') return [iso(now), iso(now)]
  if (p === 'week') { const s = new Date(now); s.setDate(now.getDate() - ((now.getDay() + 1) % 7)); return [iso(s), iso(now)] }
  if (p === 'month') return [iso(new Date(now.getFullYear(), now.getMonth(), 1)), iso(now)]
  return ['', '']
}
