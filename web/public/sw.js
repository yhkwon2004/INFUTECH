// INFU RETRO 대시보드 서비스 워커 — 앱 껍데기(HTML · JS · CSS · 아이콘)만 캐시해 설치형으로 빠르게 연다.
// 환자 · 알림 데이터(/api)는 절대 캐시하지 않는다 (항상 서버의 최신값).
const CACHE = 'infu-shell-v1'
self.addEventListener('install', (e) => { self.skipWaiting() })
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api') || url.pathname.startsWith('/ws')
      || url.pathname.startsWith('/download')) return
  if (e.request.mode === 'navigate') {            // 화면 이동: 네트워크 우선, 오프라인이면 캐시한 첫 화면
    e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put('/', c)); return r })
      .catch(() => caches.match('/')))
    return
  }
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {   // 해시가 붙은 파일: 캐시 우선
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); return r })))
  }
})
