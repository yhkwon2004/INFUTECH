import assert from 'node:assert/strict'
import test from 'node:test'
import { amount, eta, percentage, percentText, statusText, tone } from './model.ts'

const now = Date.parse('2026-12-31T23:55:00+09:00')
const b = { status:'RUNNING', volumeMl:500, remainingMl:340, flowMlh:100, etaAt: now+10*60_000 }

test('정수 표시가 주의·위험 경계를 바꾸지 않는다', () => {
  for (const [remainingMl, color, text] of [
    [150, 'ok', '30'], [149.99, 'warn', '29'], [50, 'warn', '10'],
    [49.99, 'danger','9'], [0.01,'danger','<1'], [0,'danger','0']
  ]) {
    const bed = {...b,remainingMl}
    assert.equal(tone(bed),color)
    assert.equal(percentText(bed),text)
  }
  assert.equal(amount(0.01), '<1')
  assert.equal(eta({...b,remainingMl:0},now), '—')
})

test('비정상 용량·측정값과 중지·미연결 상태는 잔량과 종료 시각을 숨긴다', () => {
  for (const change of [
    {status:'PAUSED'}, {status:'OFFLINE'}, {volumeMl:Infinity}, {volumeMl:0},
    {remainingMl:null}, {remainingMl:NaN}, {remainingMl:-1}, {remainingMl:501}
  ]) {
    const bed = {...b,...change}
    assert.equal(percentage(bed),null)
    assert.equal(eta(bed,now),'—')
    assert.equal(tone(bed),'off')
  }
  assert.equal(statusText({...b,status:'PAUSED'}), '일시 중지')
})

test('한국 표준시 자정과 연말을 처리하고 속도를 받지 않는 보호자도 종료 예상을 본다', () => {
  assert.equal(eta(b,now),'내일 00:05')
  assert.equal(eta({...b,flowMlh:null},now),'내일 00:05')
  for (const change of [{etaAt:now},{etaAt:Infinity},{flowMlh:NaN},{flowMlh:-1},{flowMlh:0}]) {
    assert.equal(eta({...b,...change},now),'—')
  }
})
