// Offline license key algorithm: BSH-XXXX-XXXX-2026 (plus device-bound CBX-XXXX-XXXX-XXXX & license file extraction)
// Group 1 (XXXX) = 4-char payload, Group 2 (XXXX) = 4-char cryptographic-style checksum signature
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // 32 unambiguous chars (no 0/O/1/I)
const SECRET = 'bsh#cashbox!2026$offline@sig9'

// Multi-round 53-bit keyed hash (works 100% offline in all browsers, WebViews, and Node.js)
const h53 = (str, seed = 0) => {
  let h1 = 0xdeadbeef ^ seed
  let h2 = 0x41c6ce57 ^ seed
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return 4294967296 * (2097151 & h2) + (h1 >>> 0)
}

export const signPayload = (payload) => {
  const r1 = h53(`${SECRET}:BSH:${payload}:2026`, 0x9e3779b9)
  let n = h53(`${payload}:${r1}:${SECRET}`, 0x85ebca6b)
  let sig = ''
  for (let i = 0; i < 4; i++) {
    sig += ALPHA[n % 32]
    n = Math.floor(n / 32)
  }
  return sig
}

export const signDevicePayload = (deviceId, payload) => {
  const cleanDev = String(deviceId || '').trim().toUpperCase()
  const r1 = h53(`${SECRET}:DEV:${cleanDev}:${payload}`, 0x9e3779b9)
  let n = h53(`${cleanDev}:${payload}:${r1}:${SECRET}`, 0x85ebca6b)
  let sig = ''
  for (let i = 0; i < 8; i++) {
    sig += ALPHA[n % 32]
    n = Math.floor(n / 32)
  }
  return `${sig.slice(0, 4)}-${sig.slice(4, 8)}`
}

export const makeKey = (payload) => `BSH-${payload}-${signPayload(payload)}-2026`
export const makeDeviceKey = (deviceId, payload) => `CBX-${payload}-${signDevicePayload(deviceId, payload)}`

export const randomPayload = () => {
  const b = new Uint8Array(4)
  globalThis.crypto.getRandomValues(b)
  return [...b].map((x) => ALPHA[x % 32]).join('')
}

export const normalizeKey = (k = '') =>
  String(k)
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF\s]/g, '')
    .replace(/[–—−]/g, '-')
    .toUpperCase()

export const isValidKey = (raw) => {
  const norm = normalizeKey(raw)
  const m = /^BSH-([A-Z2-9]{4})-([A-Z2-9]{4})-2026$/.exec(norm)
  if (!m) return false
  const [, payload, sig] = m
  if (![...payload].every((c) => ALPHA.includes(c))) return false
  if (![...sig].every((c) => ALPHA.includes(c))) return false
  return signPayload(payload) === sig
}

export const isValidDeviceKey = (raw, deviceId) => {
  if (!deviceId) return false
  const norm = normalizeKey(raw)
  const m = /^CBX-([A-Z2-9]{4})-([A-Z2-9]{4})-([A-Z2-9]{4})$/.exec(norm)
  if (!m) return false
  const [, payload, s1, s2] = m
  if (![...payload, ...s1, ...s2].every((c) => ALPHA.includes(c))) return false
  return signDevicePayload(deviceId, payload) === `${s1}-${s2}`
}

const scanTextForKey = (text, deviceId) => {
  if (!text) return null
  const cleaned = String(text)
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replace(/[–—−]/g, '-')

  if (isValidKey(cleaned)) return normalizeKey(cleaned)
  if (deviceId && isValidDeviceKey(cleaned, deviceId)) return normalizeKey(cleaned)

  const bshMatches = cleaned.toUpperCase().match(/BSH-[A-Z2-9]{4}-[A-Z2-9]{4}-2026/g) || []
  for (const candidate of bshMatches) {
    if (isValidKey(candidate)) return candidate
  }

  if (deviceId) {
    const cbxMatches = cleaned.toUpperCase().match(/CBX-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}/g) || []
    for (const candidate of cbxMatches) {
      if (isValidDeviceKey(candidate, deviceId)) return candidate
    }
  }

  return null
}

// Supports raw key, multi-line .lic/.txt file content, JSON license object, or Base64-encoded license file
export const extractValidLicense = (rawInput = '', deviceId = '') => {
  const str = String(rawInput || '').trim()
  if (!str) return null

  const direct = scanTextForKey(str, deviceId)
  if (direct) return direct

  // Try JSON parsing if it's a JSON license file
  try {
    const parsed = JSON.parse(str)
    const candidate = parsed?.key || parsed?.license || parsed?.code || parsed?.token || ''
    const fromJson = scanTextForKey(String(candidate), deviceId)
    if (fromJson) return fromJson
  } catch {}

  // Try Base64 decoding if the license file content was encoded in Base64
  try {
    const compact = str.replace(/\s+/g, '')
    if (/^[A-Za-z0-9+/=_-]{16,}$/.test(compact)) {
      const std = compact.replace(/-/g, '+').replace(/_/g, '/')
      const decoded = decodeURIComponent(escape(atob(std)))
      const fromB64 = scanTextForKey(decoded, deviceId)
      if (fromB64) return fromB64
    }
  } catch {}

  return null
}
