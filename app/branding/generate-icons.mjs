// Node.js + Inkscape 1.4, 저장소 루트에서 node app/branding/generate-icons.mjs
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const res = 'android/app/src/main/res'
const catalog = 'ios/Runner/Assets.xcassets'
const icon = readFileSync('branding/medipole.svg', 'utf8')
const brand = icon.match(/<rect .*fill="(#[A-F0-9]+)"/)[1]
const path = icon.match(/<path .* d="([^"]+)"/)[1].trim().replace(/\s+/g, ' ')
const drop = icon.replace(/<rect [^>]+>/, '')
const legacy = icon.replace(/<rect [^>]+>/, `<rect x="4" y="4" width="100" height="100" rx="24" fill="${brand}"/>`)
// 108dp 적응형 아이콘의 중앙 지름 66dp 안에 물방울이 들어가도록 여백을 둔다.
const foreground = drop.replace('0 0 108 108', '-13.5 -13.5 135 135')

function png(file, size, svg, mode = 'RGBA_8') {
  execFileSync('inkscape', ['--pipe', '--export-type=png', `--export-filename=${file}`,
    `--export-width=${size}`, `--export-png-color-mode=${mode}`], { input: svg, stdio: 'pipe' })
}

png('branding/play-icon-512.png', 512, icon)
png('assets/mark.png', 256, drop.replace('#FFFFFF', brand).replace('0 0 108 108', '22 11 64 80'))
png('web/favicon.png', 48, legacy)
for (const size of [192, 512]) {
  png(`web/icons/Icon-${size}.png`, size, icon)
  png(`web/icons/Icon-maskable-${size}.png`, size, icon)
}

for (const [density, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  png(`${res}/mipmap-${density}/ic_launcher.png`, 48 * scale, legacy)
  png(`${res}/mipmap-${density}/ic_launcher_foreground.png`, 108 * scale, foreground)
}
writeFileSync(`${res}/drawable/ic_stat_medipole.xml`, `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp" android:height="24dp"
    android:viewportWidth="86" android:viewportHeight="86">
    <group android:translateX="-11" android:translateY="-8">
        <path android:fillColor="#FFFFFF" android:fillType="evenOdd"
            android:pathData="${path}"/>
    </group>
</vector>
`)

for (const set of ['AppIcon.appiconset', 'LaunchImage.imageset']) {
  const dir = `${catalog}/${set}`
  const images = JSON.parse(readFileSync(`${dir}/Contents.json`, 'utf8')).images
  for (const { filename, scale, size } of new Map(images.map((i) => [i.filename, i])).values()) {
    const pixels = parseFloat(scale) * (size ? parseFloat(size) : 152)
    if (size) png(`${dir}/${filename}`, pixels, icon, 'RGB_8')
    else png(`${dir}/${filename}`, pixels, drop)
  }
}
