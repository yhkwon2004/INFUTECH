// 저장소 루트에서 node app/branding/generate-icons.mjs (Node.js + Inkscape 1.4)
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const patient = 'android/app/src/main/res'
const nurse = '../dashboard-app/android/app/src/main/res'
const catalog = 'ios/Runner/Assets.xcassets'
const webIcons = '../web/public/icons'
const mark = readFileSync('branding/medipole.svg', 'utf8')
const brand = mark.match(/stroke="(#[A-F0-9]+)"/)[1]
const navy = '#0F1B33'
const white = mark.replaceAll(brand, '#FFFFFF')
const paths = Array.from(mark.matchAll(/<path [^>]*?\sd="([^"]+)"/gs), m => m[1].trim().replace(/\s+/g, ' '))
if (paths.length !== 2) throw new Error('외곽선과 수액백 경로를 확인하세요.')

// 108 × 108 좌표계에서 심벌의 가장 바깥 점은 중심에서 61 이내에 있다.
// Android 적응형 아이콘은 지름 66dp, PWA maskable은 지름 80% 안에 넣는다.
function icon(background, scale = .76, radius = 0) {
  const box = background ? `<rect width="108" height="108" rx="${radius}" fill="${background}"/>` : ''
  return white.replace('  <path', `  ${box}\n  <g transform="translate(54 54) scale(${scale}) translate(-54 -54)">\n  <path`)
    .replace('</svg>', '  </g>\n</svg>')
}

const rendered = new Map()
function png(file, size, svg, mode = 'RGBA_8') {
  const key = [size, mode, svg].join(':')
  if (!rendered.has(key)) {
    rendered.set(key, execFileSync('inkscape', ['--pipe', '--export-type=png', '--export-filename=-',
      `--export-width=${size}`, `--export-png-color-mode=${mode}`], { input: svg, stdio: 'pipe' }))
  }
  writeFileSync(file, rendered.get(key))
}

mkdirSync('../web/pair/public', { recursive: true })
writeFileSync('../web/pair/public/mark.svg', mark)
writeFileSync('../web/public/favicon.svg', icon(navy, .76, 24))
png('branding/play-icon-512.png', 512, icon(brand))
png('branding/tablet-icon-512.png', 512, icon(navy))
png('assets/mark.png', 256, mark)
png('web/favicon.png', 48, icon(brand, .76, 24))
png(`${webIcons}/apple-touch-icon.png`, 180, icon(navy), 'RGB_8')
png(`${webIcons}/dashboard-192.png`, 192, icon(navy, .76, 24))
png(`${webIcons}/medipole-192.png`, 192, icon(brand, .76, 24))
for (const size of [192, 512]) {
  png(`web/icons/Icon-${size}.png`, size, icon(brand))
  png(`web/icons/Icon-maskable-${size}.png`, size, icon(brand, .69))
  png(`${webIcons}/icon-${size}.png`, size, icon(navy))
  png(`${webIcons}/maskable-${size}.png`, size, icon(navy, .69))
}

for (const [density, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  for (const [res, color] of [[patient, brand], [nurse, navy]]) {
    const dir = `${res}/mipmap-${density}`
    png(`${dir}/ic_launcher.png`, 48 * scale, icon(color, .76, 24))
    png(`${dir}/ic_launcher_foreground.png`, 108 * scale, icon(null, .52))
    if (res === nurse) png(`${dir}/ic_launcher_round.png`, 48 * scale, icon(color, .69, 54))
  }
}
writeFileSync(`${patient}/drawable/ic_stat_medipole.xml`, `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp" android:height="24dp"
    android:viewportWidth="108" android:viewportHeight="108">
    <path android:strokeColor="#FFFFFF" android:strokeWidth="8"
        android:strokeLineCap="round" android:strokeLineJoin="round"
        android:pathData="${paths[0]}"/>
    <path android:fillColor="#FFFFFF" android:fillType="evenOdd"
        android:pathData="${paths[1]}"/>
</vector>
`)

// 태블릿 가로·세로 시작 화면에 같은 크기의 심벌을 중앙 배치한다.
function splash(width, height) {
  const size = Math.round(Math.min(width, height) * .24)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${navy}"/>
    ${white.replace('<svg ', `<svg x="${(width-size)/2}" y="${(height-size)/2}" width="${size}" height="${size}" `)}
  </svg>`
}
for (const [density, [w, h]] of Object.entries({mdpi:[480,320],hdpi:[800,480],xhdpi:[1280,720],xxhdpi:[1600,960],xxxhdpi:[1920,1280]})) {
  png(`${nurse}/drawable-land-${density}/splash.png`, w, splash(w, h), 'RGB_8')
  png(`${nurse}/drawable-port-${density}/splash.png`, h, splash(h, w), 'RGB_8')
}
png(`${nurse}/drawable/splash.png`, 480, splash(480, 320), 'RGB_8')

for (const set of ['AppIcon.appiconset', 'LaunchImage.imageset']) {
  const dir = `${catalog}/${set}`
  const images = JSON.parse(readFileSync(`${dir}/Contents.json`, 'utf8')).images
  for (const { filename, scale, size } of new Map(images.map(i => [i.filename, i])).values()) {
    const pixels = parseFloat(scale) * (size ? parseFloat(size) : 152)
    if (size) png(`${dir}/${filename}`, pixels, icon(brand), 'RGB_8')
    else png(`${dir}/${filename}`, pixels, icon(null))
  }
}
