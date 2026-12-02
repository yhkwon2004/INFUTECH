import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// 개발 중에는 /api · /ws 를 Spring 서버(8081)로 넘긴다
const api = process.env.API_URL ?? 'http://localhost:8081'
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, host: true, proxy: { '/api': api, '/ws': { target: api, ws: true } } },
})
