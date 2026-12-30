import assert from 'node:assert/strict'
import test from 'node:test'
import { alertReason, eta, hasReading, infusionState } from '../src/fmt.ts'

const after = (minutes) => new Date(Date.now() + minutes * 60000).toISOString()
const reading = { status: 'RUNNING', phase: 'MONITOR', fsm: 'MONITOR', flowMlh: 100, remainingMl: 50, remainingPct: 10 }

test('실제 잔량 0과 미측정 상태를 구분한다', () => {
  assert.equal(hasReading({ ...reading, remainingMl: 0, remainingPct: 0 }), true)
  for (const change of [{ remainingMl: null }, { remainingPct: -1 }, { remainingPct: null }, { remainingPct: NaN }]) {
    const missing = { ...reading, ...change }
    assert.equal(hasReading(missing), false)
    assert.equal(infusionState(missing), '측정값 없음')
  }
})

test('처방, 일시중지, 분리, 보정 중인 채널은 기존 측정값과 종료 시각을 숨긴다', () => {
  for (const change of [{ status: 'PRESCRIBED' }, { status: 'PAUSED' }, { phase: 'IDLE' }, { phase: 'CALIB' }]) {
    const i = { ...reading, ...change, etaAt: after(1) }
    assert.equal(hasReading(i), false)
    assert.notEqual(infusionState(i), 'AI 감시 중')
    assert.equal(eta(i), '—')
  }
})

test('이상 의심, 경보, 회복 중에도 유효한 잔량은 표시하고 종료 예상은 제외한다', () => {
  for (const change of [{ fsm: 'SUSPECT' }, { fsm: 'ALARM' }, { fsm: 'RECOVER' }, { flowMlh: 0 }, { label: 'OCCLUSION' }]) {
    const i = { ...reading, ...change, etaAt: after(5) }
    assert.equal(hasReading(i), true)
    assert.equal(eta(i), '—')
  }
})

test('이미 지난 시간과 잘못된 값은 건너뛰고 가장 먼저 끝나는 채널을 선택한다', () => {
  const invalid = [after(-1), 'invalid', null].map((etaAt) => ({ ...reading, etaAt }))
  assert.equal(eta(...invalid), '—')
  // 10분 안쪽은 초까지, 그보다 멀면 분 단위로 보인다
  assert.equal(eta(...invalid, { ...reading, etaAt: after(21) }, { ...reading, etaAt: after(3) }), '3분 00초 후')
  assert.equal(eta(...invalid, { ...reading, etaAt: after(21) }), '21분 후')
})

test('투여 중 수액백 감지가 끊기면 소진이나 분리로 단정하지 않는다', () => {
  assert.equal(infusionState({ ...reading, phase: 'IDLE' }), '수액백 미감지')
})

test('침상 카드의 알림 줄에 쓰는 사유는 그 알림 종류의 짧은 이름이다', () => {
  assert.equal(alertReason({ type: 'NURSE_CALL', message: '환자 호출 · 앱에서 호출' }), '환자 호출')
  assert.equal(alertReason({ type: 'SENSOR_FAULT', message: '로드셀 센서 이상 — 감시 중단, 장치 점검 · CH1' }), '센서 이상')
  assert.equal(alertReason({ type: 'POLE_FALL', message: '폴대 전도 의심 — 환자·폴대 확인' }), '폴대 전도 의심')
  // 모르는 종류는 문구의 첫 마디 (채널 · 수치 꼬리는 뗀다)
  assert.equal(alertReason({ type: 'NEW_KIND', message: '새 알림 — 설명 · CH2 · 12%' }), '새 알림')
  assert.equal(alertReason({ type: 'NEW_KIND', message: '짧은 알림 · CH2' }), '짧은 알림')
})
