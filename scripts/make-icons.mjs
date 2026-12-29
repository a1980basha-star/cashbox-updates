import sharp from 'sharp'
import { readFileSync, existsSync } from 'node:fs'

const svg = readFileSync('public/icon.svg')
// Foreground SVG with safe-zone inset for Android adaptive icons (108dp canvas, 72dp safe center)
const fgSvg = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">` +
  `<rect x="136" y="176" width="240" height="160" rx="24" fill="#10b981"/>` +
  `<circle cx="256" cy="256" r="44" fill="#0f172a"/>` +
  `<text x="256" y="273" font-size="48" text-anchor="middle" fill="#10b981" font-family="Arial" font-weight="bold">$</text>` +
  `</svg>`
)

for (const s of [192, 512]) {
  await sharp(svg, { density: 384 }).resize(s, s).png().toFile(`public/icon-${s}.png`)
}

const mipmaps = [
  ['mipmap-mdpi', 48, 108],
  ['mipmap-hdpi', 72, 162],
  ['mipmap-xhdpi', 96, 216],
  ['mipmap-xxhdpi', 144, 324],
  ['mipmap-xxxhdpi', 192, 432],
]

if (existsSync('android/app/src/main/res')) {
  for (const [dir, launcherSize, fgSize] of mipmaps) {
    const base = `android/app/src/main/res/${dir}`
    await sharp(svg, { density: 384 }).resize(launcherSize, launcherSize).png().toFile(`${base}/ic_launcher.png`)
    await sharp(svg, { density: 384 }).resize(launcherSize, launcherSize).png().toFile(`${base}/ic_launcher_round.png`)
    await sharp(fgSvg, { density: 384 }).resize(fgSize, fgSize).png().toFile(`${base}/ic_launcher_foreground.png`)
  }
}

console.log('Web and Android native icons generated successfully')
