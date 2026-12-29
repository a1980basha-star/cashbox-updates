import { get, set } from 'idb-keyval'
import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

const BACKUP_DIR = 'backups'
const WEB_BACKUPS_KEY = 'cashbox-backups-store-v1'

const pad = (n) => String(n).padStart(2, '0')

export const formatBytes = (bytes = 0) => {
  const b = Number(bytes) || 0
  if (b < 1024) return `${b} B`
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`
  return `${(b / (1024 * 1024)).toFixed(2)} MB`
}

export const parseBackupMeta = (name = '', fallbackMtime = 0) => {
  const m = /^backup_(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})(?:-(\d{2}))?\.json$/i.exec(name)
  if (m) {
    const [, y, mo, d, hh, mm, ss = '00'] = m
    const dt = new Date(Number(y), Number(mo) - 1, Number(d), Number(hh), Number(mm), Number(ss))
    const ts = Number.isFinite(dt.getTime()) ? dt.getTime() : fallbackMtime
    return {
      dateLabel: `${d}/${mo}/${y}`,
      timeLabel: `${hh}:${mm}`,
      timestamp: Math.max(ts, fallbackMtime || 0),
    }
  }
  const dt = new Date(fallbackMtime || Date.now())
  return {
    dateLabel: `${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()}`,
    timeLabel: `${pad(dt.getHours())}:${pad(dt.getMinutes())}`,
    timestamp: fallbackMtime || dt.getTime(),
  }
}

const buildBackupFilename = (now, existingNames = new Set()) => {
  const datePart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const timePart = `${pad(now.getHours())}-${pad(now.getMinutes())}`
  const baseName = `backup_${datePart}_${timePart}.json`
  if (!existingNames.has(baseName)) return baseName
  return `backup_${datePart}_${timePart}-${pad(now.getSeconds())}.json`
}

const getByteLength = (str) => {
  try {
    return new Blob([str]).size
  } catch {
    return str.length
  }
}

const ensureNativeDir = async () => {
  try {
    await Filesystem.mkdir({
      path: BACKUP_DIR,
      directory: Directory.Data,
      recursive: true,
    })
  } catch {}
}

const readWebStore = async () => {
  try {
    const list = (await get(WEB_BACKUPS_KEY)) ?? JSON.parse(localStorage.getItem(WEB_BACKUPS_KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

const writeWebStore = async (list) => {
  try { await set(WEB_BACKUPS_KEY, list) } catch {}
  try { localStorage.setItem(WEB_BACKUPS_KEY, JSON.stringify(list)) } catch {}
}

export const listBackups = async () => {
  if (Capacitor.isNativePlatform()) {
    await ensureNativeDir()
    try {
      const res = await Filesystem.readdir({
        path: BACKUP_DIR,
        directory: Directory.Data,
      })
      const entries = (res.files || []).filter((f) => {
        const name = typeof f === 'string' ? f : f.name
        return typeof name === 'string' && name.toLowerCase().endsWith('.json')
      })

      const items = await Promise.all(
        entries.map(async (f) => {
          const name = typeof f === 'string' ? f : f.name
          let size = typeof f === 'object' && typeof f.size === 'number' ? f.size : 0
          let mtime = typeof f === 'object' && typeof f.mtime === 'number' ? f.mtime : 0
          if (!size || !mtime) {
            try {
              const st = await Filesystem.stat({
                path: `${BACKUP_DIR}/${name}`,
                directory: Directory.Data,
              })
              if (!size && typeof st.size === 'number') size = st.size
              if (!mtime && typeof st.mtime === 'number') mtime = st.mtime
            } catch {}
          }
          const meta = parseBackupMeta(name, mtime)
          return {
            name,
            size,
            mtime: meta.timestamp,
            dateLabel: meta.dateLabel,
            timeLabel: meta.timeLabel,
          }
        })
      )
      return items.sort((a, b) => b.mtime - a.mtime)
    } catch {
      return []
    }
  }

  const store = await readWebStore()
  return store
    .map((item) => {
      const meta = parseBackupMeta(item.name, item.mtime)
      return {
        name: item.name,
        size: item.size || getByteLength(item.json || ''),
        mtime: meta.timestamp,
        dateLabel: meta.dateLabel,
        timeLabel: meta.timeLabel,
      }
    })
    .sort((a, b) => b.mtime - a.mtime)
}

export const createBackup = async (data) => {
  const now = new Date()
  const existing = await listBackups()
  const existingNames = new Set(existing.map((b) => b.name))
  const name = buildBackupFilename(now, existingNames)

  const payload = {
    app: 'cashbox',
    exportedAt: now.toISOString(),
    ...data,
  }
  const json = JSON.stringify(payload, null, 2)
  const size = getByteLength(json)
  const mtime = now.getTime()

  if (Capacitor.isNativePlatform()) {
    await ensureNativeDir()
    await Filesystem.writeFile({
      path: `${BACKUP_DIR}/${name}`,
      data: json,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
      recursive: true,
    })
  } else {
    const store = await readWebStore()
    const filtered = store.filter((x) => x.name !== name)
    filtered.unshift({ name, size, mtime, json })
    await writeWebStore(filtered)
  }

  const meta = parseBackupMeta(name, mtime)
  return {
    name,
    size,
    mtime: meta.timestamp,
    dateLabel: meta.dateLabel,
    timeLabel: meta.timeLabel,
    json,
  }
}

export const readBackupText = async (name) => {
  if (Capacitor.isNativePlatform()) {
    const res = await Filesystem.readFile({
      path: `${BACKUP_DIR}/${name}`,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    })
    return typeof res.data === 'string' ? res.data : ''
  }

  const store = await readWebStore()
  const found = store.find((x) => x.name === name)
  if (!found?.json) throw new Error('Backup not found')
  return found.json
}

export const readBackupData = async (name) => {
  const text = await readBackupText(name)
  const parsed = JSON.parse(text)
  if (!Array.isArray(parsed?.txs) || !parsed?.settings) {
    throw new Error('Invalid backup format')
  }
  return parsed
}

export const deleteBackup = async (name) => {
  if (Capacitor.isNativePlatform()) {
    await Filesystem.deleteFile({
      path: `${BACKUP_DIR}/${name}`,
      directory: Directory.Data,
    })
    return
  }

  const store = await readWebStore()
  await writeWebStore(store.filter((x) => x.name !== name))
}

export const shareBackup = async (name, preloadedJson = null) => {
  const json = preloadedJson ?? (await readBackupText(name))

  if (Capacitor.isNativePlatform()) {
    const cached = await Filesystem.writeFile({
      path: name,
      data: json,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    })
    try {
      await Share.share({
        title: 'نسخة احتياطية — الصندوق النقدي',
        text: `نسخة احتياطية لتطبيق الصندوق (${name})`,
        url: cached.uri,
        dialogTitle: 'مشاركة النسخة الاحتياطية (واتساب / تطبيق آخر)',
      })
    } catch (err) {
      const msg = String(err?.message || err || '').toLowerCase()
      if (!msg.includes('cancel')) throw err
    }
    return
  }

  // Web fallback: download .json file
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
