export const APP_VERSION = '1.0.1'
export const GITHUB_RELEASES_LATEST_API =
  'https://api.github.com/repos/a1980basha-star/cashbox-updates/releases/latest'
export const GITHUB_RELEASES_PAGE =
  'https://github.com/a1980basha-star/cashbox-updates/releases/latest'

export const parseVersion = (raw = '') => {
  const str = String(raw || '').trim()
  const m = str.match(/(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:\.(\d+))?/)
  if (!m) return null
  return [
    Number(m[1] || 0),
    Number(m[2] || 0),
    Number(m[3] || 0),
    Number(m[4] || 0),
  ]
}

export const isNewerVersion = (remoteVer, currentVer = APP_VERSION) => {
  const r = parseVersion(remoteVer)
  const c = parseVersion(currentVer)
  if (!r || !c) return false
  for (let i = 0; i < 4; i++) {
    if (r[i] > c[i]) return true
    if (r[i] < c[i]) return false
  }
  return false
}

export const checkLatestRelease = async () => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null
  }
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 10000) : null
  try {
    const res = await fetch(GITHUB_RELEASES_LATEST_API, {
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal: ctrl?.signal,
    })
    if (!res.ok) return null
    const data = await res.json()
    if (!data || data.draft || data.prerelease) return null

    const rawTag = data.tag_name || data.name || ''
    if (!isNewerVersion(rawTag, APP_VERSION)) return null

    const assets = Array.isArray(data.assets) ? data.assets : []
    const apkAsset = assets.find(
      (a) => a?.browser_download_url && /\.apk$/i.test(a?.name || '')
    )
    const anyAsset = assets.find((a) => a?.browser_download_url)
    const downloadUrl =
      apkAsset?.browser_download_url ||
      anyAsset?.browser_download_url ||
      data.html_url ||
      GITHUB_RELEASES_PAGE

    return {
      version: String(rawTag).replace(/^[^\d]*/, '') || rawTag,
      tag: rawTag,
      url: downloadUrl,
    }
  } catch {
    return null
  } finally {
    if (timer) clearTimeout(timer)
  }
}
