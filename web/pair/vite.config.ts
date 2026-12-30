import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 운영용 대시보드, 설치 APK, 외부 SDK를 체험 서버에 포함하지 않는다.
export default defineConfig({
  plugins: [react(), {
    name: 'infulab-home-icons',
    generateBundle() {
      for (const [fileName,path] of Object.entries({
        'tablet-192.png':'../public/icons/dashboard-192.png',
        'tablet-512.png':'../../app/branding/tablet-icon-512.png',
        'phone-192.png':'../public/icons/medipole-192.png',
        'phone-512.png':'../../app/branding/play-icon-512.png',
      })) this.emitFile({type:'asset', fileName, source:readFileSync(new URL(path,import.meta.url))})
      for (const [role,label] of Object.entries({nurse:'간호사', mobile:'환자', guardian:'보호자'})) {
        const icon = role==='nurse' ? 'tablet' : 'phone'
        this.emitFile({type:'asset',fileName:role+'.webmanifest',source: JSON.stringify({
          id:'/'+role+'/', name:'INFUTECH '+label+' 체험', short_name:'INFUTECH '+label, lang:'ko',
          scope:'/'+role+'/', start_url:'/'+role+'/', display:'standalone',
          background_color:'#f7f8fa',theme_color:'#2563eb',
          icons:[192,512].map(size=>({src:'/'+icon+'-'+size+'.png',sizes:size+'x'+size,type:'image/png'}))
        })})
      }
    },
  }],
  build: { sourcemap: false },
})
