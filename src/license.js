import { get, set } from 'idb-keyval'
import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { hash, uid } from './utils.js'
import { isValidKey, isValidDeviceKey, extractValidLicense } from './keycheck.js'

export const TRIAL_DAYS = 7
const TRIAL_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000

const DEV_KEY = 'cashbox-device-v1'
const LIC_KEY = 'cashbox-license-v1'
const TRIAL_KEYS = ['cashbox-trial-v1', '_cb_sys_guard_v1']

const NATIVE_DEV_FILE = '.cb_sys_dev.dat'
const NATIVE_LIC_FILE = '.cb_sys_lic.dat'
const NATIVE_TRIAL_FILE = '.cb_sys_trial.dat'

const SALT = 'cb$2026#offline!cert'
const TRIAL_SALT = 'cb$2026#trial!guard@v1'

// --- Company Secret & Device-Bound HMAC-SHA256 Licensing (100% Offline) ---
const COMPANY_SECRET = 'ROYAL_SOFT_SECRET_2026_BSH'
const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // 32 unambiguous chars (no 0/O/1/I)

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

const toUtf8Bytes = (str) => {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str)
  const raw = unescape(encodeURIComponent(str))
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

const sha256Bytes = (input) => {
  const msg = input instanceof Uint8Array ? input : toUtf8Bytes(String(input))
  const bitLen = msg.length * 8
  const paddedLen = Math.ceil((msg.length + 9) / 64) * 64
  const padded = new Uint8Array(paddedLen)
  padded.set(msg)
  padded[msg.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false)
  view.setUint32(paddedLen - 4, bitLen >>> 0, false)

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19
  const w = new Uint32Array(64)

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false)
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3)
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }

    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) >>> 0

      h = g; g = f; f = e
      e = (d + temp1) >>> 0
      d = c; c = b; b = a
      a = (temp1 + temp2) >>> 0
    }

    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0
  }

  const digest = new Uint8Array(32)
  const outView = new DataView(digest.buffer)
  outView.setUint32(0, h0, false); outView.setUint32(4, h1, false)
  outView.setUint32(8, h2, false); outView.setUint32(12, h3, false)
  outView.setUint32(16, h4, false); outView.setUint32(20, h5, false)
  outView.setUint32(24, h6, false); outView.setUint32(28, h7, false)
  return digest
}

const hmacSha256Bytes = (keyStr, msgStr) => {
  const blockSize = 64
  let keyBytes = toUtf8Bytes(String(keyStr))
  if (keyBytes.length > blockSize) keyBytes = sha256Bytes(keyBytes)

  const keyBlock = new Uint8Array(blockSize)
  keyBlock.set(keyBytes)

  const oKeyPad = new Uint8Array(blockSize)
  const iKeyPad = new Uint8Array(blockSize)
  for (let i = 0; i < blockSize; i++) {
    oKeyPad[i] = keyBlock[i] ^ 0x5c
    iKeyPad[i] = keyBlock[i] ^ 0x36
  }

  const msgBytes = toUtf8Bytes(String(msgStr))
  const inner = new Uint8Array(blockSize + msgBytes.length)
  inner.set(iKeyPad, 0)
  inner.set(msgBytes, blockSize)
  const innerHash = sha256Bytes(inner)

  const outer = new Uint8Array(blockSize + 32)
  outer.set(oKeyPad, 0)
  outer.set(innerHash, blockSize)
  return sha256Bytes(outer)
}

export const normalizeCode = (s = '') =>
  String(s)
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF\s]/g, '')
    .replace(/[–—−]/g, '-')
    .toUpperCase()

export const generateExpectedKey = (deviceId) => {
  const cleanDev = normalizeCode(deviceId)
  if (!cleanDev) return ''
  const digest = hmacSha256Bytes(COMPANY_SECRET, cleanDev)
  let raw = ''
  for (let i = 0; i < 12; i++) {
    raw += KEY_ALPHABET[digest[i] & 31]
  }
  return `BSH-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`
}

const extractMatchingDeviceKey = (rawInput, expectedKey) => {
  if (!rawInput || !expectedKey) return null
  const str = String(rawInput).trim()
  if (!str) return null

  const checkText = (text) => {
    if (!text) return null
    const cleaned = String(text)
      .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
      .replace(/[–—−]/g, '-')

    if (normalizeCode(cleaned) === expectedKey) return expectedKey

    const matches = cleaned.toUpperCase().match(/BSH-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/g) || []
    for (const candidate of matches) {
      if (candidate === expectedKey) return expectedKey
    }
    return null
  }

  const direct = checkText(str)
  if (direct) return direct

  try {
    const parsed = JSON.parse(str)
    const candidate = parsed?.key || parsed?.license || parsed?.code || parsed?.token || ''
    const fromJson = checkText(String(candidate))
    if (fromJson) return fromJson
  } catch {}

  try {
    const compact = str.replace(/\s+/g, '')
    if (/^[A-Za-z0-9+/=_-]{16,}$/.test(compact)) {
      const std = compact.replace(/-/g, '+').replace(/_/g, '/')
      const decoded = decodeURIComponent(escape(atob(std)))
      const fromB64 = checkText(decoded)
      if (fromB64) return fromB64
    }
  } catch {}

  return null
}

// --- Local encrypted storage (Key-stream XOR + Base64 + integrity signature) ---
const enc = (obj, keySalt = SALT) => {
  const json = JSON.stringify(obj)
  let out = ''
  for (let i = 0; i < json.length; i++) {
    const k = keySalt.charCodeAt(i % keySalt.length) ^ ((i * 31) & 0xff)
    out += String.fromCharCode(json.charCodeAt(i) ^ k)
  }
  return btoa(unescape(encodeURIComponent(out)))
}

// Legacy decoder compatible with v1 stored device/license blobs + new key-stream decoder
const dec = (s, keySalt = SALT, allowLegacy = true) => {
  if (!s || typeof s !== 'string') return null
  try {
    const raw = decodeURIComponent(escape(atob(s)))
    let out = ''
    for (let i = 0; i < raw.length; i++) {
      const k = keySalt.charCodeAt(i % keySalt.length) ^ ((i * 31) & 0xff)
      out += String.fromCharCode(raw.charCodeAt(i) ^ k)
    }
    return JSON.parse(out)
  } catch {}
  if (allowLegacy) {
    try {
      const raw = decodeURIComponent(escape(atob(s)))
      let out = ''
      for (let i = 0; i < raw.length; i++) {
        out += String.fromCharCode(raw.charCodeAt(i) ^ SALT.charCodeAt(i % SALT.length))
      }
      return JSON.parse(out)
    } catch {}
  }
  return null
}

const readNativeFile = async (path) => {
  if (!Capacitor.isNativePlatform()) return null
  try {
    const r = await Filesystem.readFile({ path, directory: Directory.Data, encoding: Encoding.UTF8 })
    return typeof r.data === 'string' && r.data.trim() ? r.data.trim() : null
  } catch {
    return null
  }
}

const writeNativeFile = async (path, data) => {
  if (!Capacitor.isNativePlatform()) return
  try {
    await Filesystem.writeFile({ path, data, directory: Directory.Data, encoding: Encoding.UTF8 })
  } catch {}
}

const readSlot = async (k, nativeFile) => {
  const candidates = []
  try { const v = await get(k); if (v) candidates.push(v) } catch {}
  try { const v = localStorage.getItem(k); if (v) candidates.push(v) } catch {}
  if (nativeFile) {
    const nv = await readNativeFile(nativeFile)
    if (nv) candidates.push(nv)
  }
  for (const raw of candidates) {
    const parsed = dec(raw, SALT, true)
    if (parsed) return parsed
  }
  return null
}

const writeSlot = async (k, obj, nativeFile) => {
  const v = enc(obj, SALT)
  try { await set(k, v) } catch {}
  try { localStorage.setItem(k, v) } catch {}
  if (nativeFile) await writeNativeFile(nativeFile, v)
}

// --- Device ID / Fingerprint: generated once locally, persisted across storage & native Data ---
export const getDeviceId = async () => {
  const saved = await readSlot(DEV_KEY, NATIVE_DEV_FILE)
  if (saved?.id && saved.sig === hash(saved.id + SALT)) {
    // Ensure all redundant slots stay in sync
    await writeSlot(DEV_KEY, saved, NATIVE_DEV_FILE)
    return saved.id
  }
  const raw = (globalThis.crypto?.randomUUID?.() ?? uid() + uid()).replace(/-/g, '').toUpperCase()
  const id = `DEV-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}`
  await writeSlot(DEV_KEY, { id, sig: hash(id + SALT) }, NATIVE_DEV_FILE)
  return id
}

// --- Encrypted 7-Day Trial Tracking (redundant storage + anti-tamper + clock rollback guard) ---
const signTrial = (dev, startAt, seenAt) => hash(`TRIAL|${dev}|${startAt}|${seenAt}|${TRIAL_SALT}`)

const persistTrial = async (record) => {
  const payload = enc(record, TRIAL_SALT)
  for (const k of TRIAL_KEYS) {
    try { await set(k, payload) } catch {}
    try { localStorage.setItem(k, payload) } catch {}
  }
  await writeNativeFile(NATIVE_TRIAL_FILE, payload)
}

export const ensureTrial = async (deviceId) => {
  const dev = deviceId || (await getDeviceId())
  const now = Date.now()
  const rawBlobs = []

  for (const k of TRIAL_KEYS) {
    try { const v = await get(k); if (v) rawBlobs.push(v) } catch {}
    try { const v = localStorage.getItem(k); if (v) rawBlobs.push(v) } catch {}
  }
  const nativeBlob = await readNativeFile(NATIVE_TRIAL_FILE)
  if (nativeBlob) rawBlobs.push(nativeBlob)

  const validRecords = []
  for (const blob of rawBlobs) {
    const r = dec(blob, TRIAL_SALT, false)
    if (
      r &&
      typeof r.dev === 'string' &&
      typeof r.startAt === 'number' &&
      Number.isFinite(r.startAt) &&
      typeof r.seenAt === 'number' &&
      Number.isFinite(r.seenAt) &&
      r.sig === signTrial(r.dev, r.startAt, r.seenAt)
    ) {
      validRecords.push(r)
    }
  }

  let startAt
  let seenAt

  if (validRecords.length > 0) {
    startAt = Math.min(...validRecords.map((r) => r.startAt))
    seenAt = Math.max(now, ...validRecords.map((r) => r.seenAt))
  } else if (rawBlobs.length > 0) {
    // Storage had encrypted trial data, but every copy was tampered with / corrupted
    startAt = now - TRIAL_MS - 1000
    seenAt = now
  } else {
    // Genuine first launch of the app: start 7-day free trial
    startAt = now
    seenAt = now
  }

  const record = { dev, startAt, seenAt, sig: signTrial(dev, startAt, seenAt) }
  await persistTrial(record)

  const effectiveNow = Math.max(now, seenAt)
  const elapsedMs = Math.max(0, effectiveNow - startAt)
  const remainingMs = Math.max(0, TRIAL_MS - elapsedMs)
  const expired = remainingMs <= 0
  const daysLeft = expired ? 0 : Math.min(TRIAL_DAYS, Math.max(1, Math.ceil(remainingMs / 86400000)))

  return { startAt, seenAt, remainingMs, expired, daysLeft }
}

const signCert = (key, dev, at) => hash(`CERT|${key}|${dev}|${at}|${SALT}`)

const isStoredKeyValid = (key, dev, expectedKey) =>
  key === expectedKey || isValidKey(key) || isValidDeviceKey(key, dev)

// --- 100% Offline check of stored lifetime activation certificate ---
export const checkLicense = async () => {
  const dev = await getDeviceId()
  const c = await readSlot(LIC_KEY, NATIVE_LIC_FILE)
  const expectedKey = generateExpectedKey(dev)
  if (!c || c.dev !== dev || !isStoredKeyValid(c.key, dev, expectedKey) || c.sig !== signCert(c.key, c.dev, c.at)) {
    return null
  }
  await writeSlot(LIC_KEY, c, NATIVE_LIC_FILE)
  return { key: c.key, at: c.at }
}

// --- Comprehensive License & 7-Day Trial Status ---
export const getLicenseStatus = async () => {
  const dev = await getDeviceId()
  const trial = await ensureTrial(dev)
  const cert = await checkLicense()

  if (cert) {
    return {
      activated: true,
      expired: false,
      daysLeft: 0,
      trialDays: TRIAL_DAYS,
      trialStartAt: trial.startAt,
      remainingMs: 0,
      deviceId: dev,
      key: cert.key,
      at: cert.at,
    }
  }

  return {
    activated: false,
    expired: trial.expired,
    daysLeft: trial.daysLeft,
    trialDays: TRIAL_DAYS,
    trialStartAt: trial.startAt,
    remainingMs: trial.remainingMs,
    deviceId: dev,
    key: null,
    at: null,
  }
}

export const maskKey = (k = '') => {
  const p = k.split('-')
  if (p.length < 3) return k.slice(0, 3) + '****'
  return [p[0], ...p.slice(1, -1).map((x) => '*'.repeat(x.length)), p[p.length - 1]].join('-')
}

// --- 100% Instant Offline Activation (accepts pre-generated BSH-...-2026 keys, device-bound keys, or license file) ---
export const activate = async (rawInput) => {
  if (!rawInput || !String(rawInput).trim()) {
    return { ok: false, msg: 'يرجى إدخال مفتاح الترخيص' }
  }
  const dev = await getDeviceId()
  const expectedKey = generateExpectedKey(dev)
  const matchedKey = extractMatchingDeviceKey(rawInput, expectedKey) || extractValidLicense(rawInput, dev)
  if (!matchedKey) {
    return { ok: false, msg: 'مفتاح الترخيص غير صحيح' }
  }
  const at = new Date().toISOString()
  await writeSlot(LIC_KEY, { key: matchedKey, dev, at, sig: signCert(matchedKey, dev, at) }, NATIVE_LIC_FILE)
  return { ok: true, key: matchedKey }
}
