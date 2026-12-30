// 웹 시연 전용 가상 병동. 실장치·병동 서버와 연결하거나 실명 정보를 저장하지 않는다.
import { randomUUID, randomInt } from 'node:crypto'

const HOUR = 3_600_000
const IDLE_MS = 30_000
const CODE_TTL = 5 * 60_000
const actions = { nurse: ['ack', 'pause', 'resume', 'reset', 'issue'], mobile: ['call', 'share', 'demo', 'link', 'unlink'], guardian: ['pair', 'leave'] }

export class ApiError extends Error {
  constructor(status, code) {
    super(code)
    this.status = status
  }
}

function newCall(now) {
  return { id: randomUUID(), status: 'OPEN', createdAt: now, ackedAt: null, count: 1 }
}

function initialBeds(now) {
  const beds = [
    ['301-1', '김*늘', '생리식염주사액', 500, 340, 100],
    ['301-2', '이*준', '포도당주사액 5%', 500, 125, 75],
    ['302-1', '박*현', '하트만액', 1000, 730, 100],
    ['302-2', '최*린', '생리식염주사액', 500, 40, 80],
    ['303-1', '윤*우', '포도당주사액 5%', 1000, 820, 120],
    ['303-2', '정*원', '생리식염주사액', 500, 270, 90],
    ['304-1', '한*진', '하트만액', 1000, 180, 100],
    ['304-2', '오*빈', '생리식염주사액', 500, 460, 60],
  ].map(([id, name, drug, volumeMl, remainingMl, flowMlh]) =>
    ({ id, name, drug, volumeMl, remainingMl, flowMlh, status: 'RUNNING', call: null }))
  beds[2].call = newCall(now - 2 * 60_000)
  beds[4].call = { ...newCall(now - 12 * 60_000), status: 'ACKED', ackedAt: now - 11 * 60_000 }
  beds[5].status = 'OFFLINE'
  return beds
}

function present(bed, now, guardian) {
  const running = bed.status === 'RUNNING'
  const remainingMl = running ? bed.remainingMl : null
  const etaAt = running && bed.remainingMl > 0 ? now + Math.ceil(bed.remainingMl / bed.flowMlh * HOUR) : null
  // 명시적인 허용 목록으로 응답한다. 내부 필드가 늘어도 시연용 API에 노출되지 않는다.
  return {
    id: bed.id, name: guardian ? '' : bed.name, drug: guardian ? '' : bed.drug,
    volumeMl: bed.volumeMl, remainingMl, flowMlh: running && !guardian && remainingMl > 0 ? bed.flowMlh : null,
    etaAt, status: bed.status, call: bed.call ? { ...bed.call } : null,
  }
}

export function checkFields(value, fields) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== fields.length || fields.some(key => !Object.hasOwn(value, key))) {
    throw new ApiError(400, 'INVALID_INPUT')
  }
}

function validate(role, input) {
  if (!actions[role].includes(input?.type)) throw new ApiError(403, 'FORBIDDEN')
  const fields = ['type', 'requestId', 'revision']
  if (['pause', 'resume', 'ack', 'issue'].includes(input.type)) fields.push('id')
  if (input.type === 'share') fields.push('enabled')
  if (input.type === 'pair' || input.type === 'link') fields.push('code')
  checkFields(input, fields)
  const isKey = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value)
  if (!isKey(input.requestId) || !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      (fields.includes('code') && (typeof input.code !== 'string' || !/^[0-9]{6}$/.test(input.code))) ||
      (fields.includes('id') && !isKey(input.id)) ||
      (fields.includes('enabled') && typeof input.enabled !== 'boolean')) {
    throw new ApiError(400, 'INVALID_INPUT')
  }
}

export function createWard(clock, sessions) {
  let lastTime, beds
  const invites = new Map()
  // 새 쿠키를 받아도 시도 제한을 초기화할 수 없도록 두 종류를 서버에서 따로 집계한다.
  const failures = { link: [], pair: [] }

  function revoke(owner) {
    if (owner.consent?.recipient) {
      owner.consent.recipient.bed = null
      owner.consent.recipient.until = null
      owner.consent.recipient.revision++
    }
    owner.consent = null
    owner.revision++
  }

  function tick() {
    const now = clock()
    if (!beds) beds = initialBeds(now)
    // 시연을 보고 있지 않을 때는 가상 투여만 멈춘다. 동의와 코드 만료는 실제 시각 기준이다.
    const elapsed = now - (lastTime ?? now)
    if (elapsed > 0 && elapsed <= IDLE_MS) {
      for (const bed of beds) {
        if (bed.status === 'RUNNING') bed.remainingMl = Math.max(0, bed.remainingMl - bed.flowMlh * elapsed / HOUR)
      }
    }
    lastTime = now
    for (const [bedId, invite] of invites) if (invite.expiresAt <= now) invites.delete(bedId)
    for (const [token, session] of sessions) {
      if (session.consent && (session.consent.until <= now || session.expires <= now)) revoke(session)
      if (session.expires <= now) sessions.delete(token)
    }
    return now
  }

  function snapshot(session, now) {
    const {role, revision, consent, bed} = session
    const selected = role === 'nurse' ? beds : bed ? [bed] : []
    return {
      role, revision, now, sharedUntil: consent?.until ?? session.until ?? null,
      ...(role === 'nurse' ? { activeInvites: Array.from(invites.values(), item => item.inviteId) } : {}),
      ...(role === 'mobile' ? {
        pairingCode: consent?.code ?? null,
        pairingExpiresAt: consent?.code ? consent.until : null,
      } : {}),
      beds: selected.map(item => present(item, now, role === 'guardian')),
    }
  }

  function uniqueCode(type) {
    // 환자 연결 코드와 보호자 코드는 숫자 영역을 분리하고 동시에 중복 발급하지 않는다.
    const patient = type === 'link'
    const occupied = new Set(Array.from(patient ? invites.values() : sessions.values(),
      item => patient ? item.code : item.consent?.code))
    let code
    do {
      code = String(patient ? randomInt(100000, 550000) : randomInt(550000, 1000000))
    } while (occupied.has(code))
    return code
  }

  function bind(session, { type, code }, now) {
    if (session.bed) throw new ApiError(409, 'ALREADY_LINKED')
    if (type === 'demo') {
      session.bed = beds[0]
    } else {
      const attempts = failures[type] = failures[type].filter(t => t > now - 60_000)
      if (attempts.length >= 5) throw new ApiError(429, 'RATE_LIMITED')
      const source = type === 'link'
        ? [...invites.values()].find(i => i.code === code)
        : [...sessions.values()].find(s => s.consent?.code === code)
      if (!source) {
        attempts.push(now)
        if (attempts.length >= 5) throw new ApiError(429, 'RATE_LIMITED')
        throw new ApiError(403, 'INVALID_CODE')
      }
      if (type === 'link') {
        session.bed = beds.find(b => b.id === source.bedId)
        invites.delete(source.bedId)
      } else {
        session.bed = source.bed
        session.until = now + HOUR
        source.consent = { recipient: session, until: session.until }
        source.revision++
      }
    }
    session.revision++
  }

  function apply(session, input, now) {
    const { type, id, enabled } = input
    if (type === 'reset') {
      beds = initialBeds(now)
      invites.clear()
      for (const s of sessions.values()) {
        if (s.role === 'nurse' || s.bed) s.revision++
        s.bed = s.consent = s.until = null
      }
      return
    }
    if (['pair', 'link', 'demo'].includes(type)) return bind(session, input, now)
    if (type === 'leave') {
      const owner = [...sessions.values()].find(s => s.consent?.recipient === session)
      if (!owner) throw new ApiError(403, 'NOT_LINKED')
      revoke(owner)
      return
    }
    const bed = session.role === 'mobile' ? session.bed :
      beds.find(b => type === 'ack' ? b.call?.id === id : b.id === id)
    if (!bed) {
      if (session.role === 'mobile') throw new ApiError(403, 'NOT_LINKED')
      throw new ApiError(404, 'NOT_FOUND')
    }
    if (type === 'issue') {
      // 침상마다 한 건만 유효하다. 코드 원문을 병동 목록, URL, 재시도 이력에 남기지 않는다.
      const issued = { inviteId: randomUUID(), code: uniqueCode('link'), bedId: id, expiresAt: now + CODE_TTL }
      invites.set(id, issued)
      return issued
    }
    if (type === 'unlink') {
      revoke(session)
      session.bed = null
      return
    }
    if (type === 'share') {
      const next = enabled ? { code: uniqueCode('pair'), until: now + CODE_TTL } : null
      revoke(session)
      session.consent = next
      return
    }
    if (type === 'call') {
      if (bed.call?.status === 'OPEN') bed.call.count++
      else bed.call = newCall(now)
    } else if (type === 'ack') {
      if (bed.call.status !== 'OPEN') throw new ApiError(409, 'INVALID_STATE')
      bed.call.status = 'ACKED'
      bed.call.ackedAt = now
    } else {
      const pause = type === 'pause'
      if (bed.status !== (pause ? 'RUNNING' : 'PAUSED') || bed.remainingMl <= 0) {
        throw new ApiError(409, 'INVALID_STATE')
      }
      bed.status = pause ? 'PAUSED' : 'RUNNING'
    }
    // 다른 침상의 사건은 버전 번호로도 노출하지 않는다.
    for (const s of sessions.values()) if (s.role === 'nurse' || s.bed === bed) s.revision++
  }

  return {
    read(session) {
      return snapshot(session, tick())
    },
    act(input, session) {
      validate(session.role, input)
      const now = tick()
      const {requestId, type, id, enabled} = input
      const signature = JSON.stringify([type, id, enabled])
      const applied = session.applied
      // 결과 데이터나 일회용 코드를 캐시하지 않고 재시도 시 현재 접근 범위만 응답한다.
      if (applied.has(requestId)) {
        if (applied.get(requestId) !== signature) throw new ApiError(409, 'REQUEST_ID_CONFLICT')
        return snapshot(session, now)
      }
      if (input.revision !== session.revision) throw new ApiError(409, 'STALE')
      const issued = apply(session, input, now)
      applied.set(requestId, signature)
      if (applied.size > 128) applied.delete(applied.keys().next().value)
      const view = snapshot(session, now)
      if (issued) view.issued = issued
      return view
    },
  }
}
