// 인증된 개인 Cloud 환경에서만 사용하는 데모 서버. 실제 병동용 인증·인가를 제공하지 않는다.
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { extname } from 'node:path'
import { parseArgs } from 'node:util'
import { ApiError, checkFields, createWard } from './ward.mjs'

const SESSION_SECONDS = 30 * 60
const dist = new URL('../dist/', import.meta.url)
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
}
const safety = {
  'Cache-Control': 'private, no-store',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Robots-Tag': 'noindex, nofollow',
}

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

async function body(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new ApiError(415, 'EXPECTED_JSON')
  }
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 2048) throw new ApiError(413, 'TOO_LARGE')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new ApiError(400, 'INVALID_JSON')
  }
}

function staticPath(url) {
  if (/^\/(nurse|mobile|guardian)\/$/.test(url)) return 'index.html'
  if (/^\/(OFL\.txt|Pretendard\.woff2|[\w-]+\.(svg|png|webmanifest))$/.test(url)
      || /^\/assets\/[\w.-]+\.(js|css|svg|png|woff2|ttf)$/.test(url)) return url.slice(1)
  return null
}

async function serveStatic(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new ApiError(405, 'METHOD_NOT_ALLOWED')
  const path = req.url.split('?')[0]
  if (path === '/' || /^\/(nurse|mobile|guardian)$/.test(path)) {
    res.writeHead(308, { Location: path === '/' ? '/nurse/' : path + '/' })
    return res.end()
  }
  const file = staticPath(path)
  if (!file) throw new ApiError(404, 'NOT_FOUND')
  let data = await readFile(new URL(file, dist)).catch(() => { throw new ApiError(404, 'NOT_FOUND') })
  if (file === 'index.html') {
    // staticPath가 허용한 세 경로에서만 역할별 홈 화면을 설정한다.
    const role = path.split('/')[1]
    const icon = role === 'nurse' ? 'tablet' : 'phone'
    const links = '<link rel="manifest" href="/' + role + '.webmanifest">' +
      '<link rel="apple-touch-icon" href="/' + icon + '-192.png">'
    data = Buffer.from(data.toString().replace('</head>', links + '</head>'))
  }
  res.writeHead(200, { 'Content-Type': mime[extname(file)], 'Content-Length': data.length })
  res.end(data)
}

// 주소·포트가 확인된 로컬 요청과 Cloud가 설정한 정확한 HTTPS Origin만 허용한다.
// Host, X-Forwarded-*를 그대로 신뢰해 허용 출처를 만들지 않는다.
function allowedOrigins(previewHost, port) {
  const hosts = ['localhost', '127.0.0.1', '[::1]']
  for (const nic of Object.values(networkInterfaces()).flat()) {
    if (nic?.family === 'IPv4') hosts.push(nic.address)
  }
  const origins = new Set(hosts.map(host => 'http://' + host + ':' + port))
  if (previewHost) origins.add('https://' + previewHost)
  return origins
}

export function createPairServer({ clock = Date.now, previewHost = process.env.CODEX_PREVIEW_HOST } = {}) {
  const sessions = new Map()
  const ward = createWard(clock, sessions)
  let origins

  function setCookie(res, role, token, seconds, secure) {
    res.setHeader('Set-Cookie', 'il_' + role + '=' + token + '; Path=/' + role + '/api/v1/; HttpOnly; SameSite=Strict; Max-Age=' + seconds + (secure ? '; Secure' : ''))
  }

  function getSession(req, res, role, create) {
    const name = 'il_' + role + '='
    const token = (req.headers.cookie || '').split(';').map(c => c.trim()).find(c => c.startsWith(name))?.slice(name.length)
    const session = sessions.get(token)
    const now = clock()
    if (session?.role === role && session.expires > now) {
      // 명시적인 세션 재개만 갱신한다. 조회 폴링과 보호자 재접속은 공유 만료를 늦추지 않는다.
      if (create && !session.until && !session.consent) {
        session.expires = now + SESSION_SECONDS * 1000
        setCookie(res, role, token, SESSION_SECONDS, req.headers.origin.startsWith('https:'))
      }
      return session
    }
    if (!create) throw new ApiError(401, 'SESSION_EXPIRED')
    for (const [key, entry] of sessions) if (entry.expires <= now) sessions.delete(key)
    if (sessions.size >= 256) throw new ApiError(429, 'RATE_LIMITED')
    const fresh = { role, revision: 1, applied: new Map(), expires: now + SESSION_SECONDS * 1000, token: randomBytes(32).toString('base64url') }
    sessions.set(fresh.token, fresh)
    setCookie(res, role, fresh.token, SESSION_SECONDS, req.headers.origin.startsWith('https:'))
    return fresh
  }

  async function handle(req, res) {
    res.setHeaders(new Map(Object.entries(safety)))
    const api = /^\/(nurse|mobile|guardian)\/api\/v1\/(session|state|action)$/.exec(req.url)
    if (!api) return serveStatic(req, res)
    const [, role, endpoint] = api
    if (req.method !== (endpoint === 'state' ? 'GET' : 'POST')) throw new ApiError(405, 'METHOD_NOT_ALLOWED')
    const origin = req.headers.origin
    origins ??= allowedOrigins(previewHost, req.socket.localPort)
    if (req.headers['x-infulab'] !== '1' || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') ||
        ((origin !== undefined || req.method === 'POST') && !origins.has(origin))) {
      throw new ApiError(403, 'FORBIDDEN')
    }
    const input = req.method === 'POST' ? await body(req) : null
    if (endpoint === 'session') checkFields(input, [])
    const session = getSession(req, res, role, endpoint === 'session')
    const first = endpoint === 'action' && !session.applied.has(input?.requestId)
    const result = endpoint === 'action' ? ward.act(input, session) : ward.read(session)
    // 공유를 시작한 환자는 최대 5분의 코드 대기와 60분의 동의 기간 동안 철회할 수 있어야 한다.
    if (first && ['demo', 'link', 'unlink', 'pair', 'share', 'leave'].includes(input.type)) {
      session.expires = input.type === 'pair' ? result.sharedUntil :
        result.pairingExpiresAt ? result.pairingExpiresAt + 3_600_000 : result.now + SESSION_SECONDS * 1000
      setCookie(res, role, session.token, Math.ceil((session.expires - result.now) / 1000), origin.startsWith('https:'))
    }
    json(res, 200, result)
  }

  return createServer({ requestTimeout: 10_000, headersTimeout: 10_000 }, (req, res) => {
    handle(req, res).catch(err => {
      if (res.destroyed || res.headersSent) return
      if (err instanceof ApiError) json(res, err.status, { error: err.message })
      else json(res, 500, { error: 'INTERNAL_ERROR' })
    })
  })
}

if (import.meta.main) {
  const { values } = parseArgs({ options: {
    port: { type: 'string', default: '3000' }, host: { type: 'string', default: '127.0.0.1' },
  } })
  createPairServer().listen(Number(values.port), values.host, () => {
    console.log('INFUTECH 가상 병동을 시작했습니다. 포트 ' + values.port)
  })
}
