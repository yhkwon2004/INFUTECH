import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Channel, CLASSES, DENSITY, EVENT_BITS, FSM_STATES, PHASES } from '../src/edge/core.ts'
import { WEIGHTS } from '../src/edge/weights.ts'

// 펌웨어(firmware/test/host/test_golden.c)와 같은 벡터 · 같은 허용 오차로 브라우저 이식본을 검사한다.
const repo = new URL('../../', import.meta.url)
const close = (a, b) => Math.abs(a - b) <= 1e-9 * (1 + Math.abs(b))
const number = (t) => (t === 'nan' ? NaN : t === 'inf' ? Infinity : t === '-inf' ? -Infinity : Number(t))

function replay(file) {
  const bad = []
  let ch, cfg, name, cases = 0, steps = 0
  for (const [n, line] of readFileSync(new URL(file, repo), 'utf8').split('\n').entries()) {
    const f = line.trim().split(/\s+/)
    if (!f[0]) continue
    if (f[0] === 'CASE') {
      name = f[1]; cfg = { tareG: +f[2], bagMl: +f[3] }; cases++
      ch = new Channel(WEIGHTS, { ...cfg, rxMlh: +f[4] || null, dripSet: +f[5] })
      continue
    }
    if (f[0] === 'RX') { ch.setPrescription(+f[1] || null, cfg.bagMl, cfg.tareG, +f[2]); continue }
    if (f[0] === 'ACK') { ch.ack(); continue }
    const [phase, fsm, s, label, run, mask] = f.slice(1, 7).map(Number)
    const [w, flow, rem, p0, p1, p2] = f.slice(7).map(Number)
    const o = ch.step(number(f[0]))
    steps++
    const got = {
      phase: PHASES.indexOf(o.phase), fsm: FSM_STATES.indexOf(o.fsm), s: o.s, label: o.label ? CLASSES.indexOf(o.label) : -1,
      run: o.run, mask: o.events.reduce((m, e) => m | (1 << EVENT_BITS.indexOf(e)), 0),
    }
    const eta = flow > 1e-4 * 3600 / DENSITY ? rem * 3600 / flow : -1
    const probs = label < 0 ? o.probs === null : o.probs !== null && [p0, p1, p2].every((p, i) => Math.abs(o.probs[i] - p) <= 2e-5)
    const same = got.phase === phase && got.fsm === fsm && got.s === s && got.label === label && got.run === run && got.mask === mask
      && close(o.w, w) && close(o.flowMlh, flow) && close(o.remainingMl, rem) && close(o.etaS, eta) && probs
    if (!same && bad.length < 5) bad.push(`${file}:${n + 1} ${name} 기대 ${line.trim()} / 결과 ${JSON.stringify({ ...got, w: o.w, flow: o.flowMlh, rem: o.remainingMl, eta: o.etaS, probs: o.probs })}`)
  }
  return { cases, steps, bad }
}

test('브라우저 엣지 코어가 기준 구현의 골든 벡터와 매초 일치한다', () => {
  const r = replay('firmware/test/host/golden.txt')
  assert.deepEqual(r.bad, [])
  assert.deepEqual([r.cases, r.steps], [8, 3864])
})

test('처방 변경 · 확인(ACK) · 비정상 샘플 회귀 벡터와 매초 일치한다', () => {
  const r = replay('firmware/test/host/golden_rx.txt')
  assert.deepEqual(r.bad, [])
  assert.deepEqual([r.cases, r.steps], [7, 2368])
})

test('웹 가중치가 학습 결과(ml/artifacts/model.json)와 같은 float32 값이다', () => {
  const m = JSON.parse(readFileSync(new URL('ml/artifacts/model.json', repo), 'utf8'))
  for (const k of ['Kc', 'bc', 'W1', 'b1', 'W2', 'b2'])
    assert.deepEqual([...WEIGHTS[k]], m.float[k].flat(Infinity).map(Math.fround), `${k} — ml/export_c.py 를 다시 실행하세요`)
  assert.equal(Math.fround(WEIGHTS.temperature), Math.fround(m.temperature))
})
