import { useSyncExternalStore } from 'react'

/**
 * 1초마다 다시 그리게 하는 공용 시계 — 알림 경과 시간("0:42")처럼 서버가 보내지 않아도 흐르는 값에 쓴다.
 * 화면에 쓰는 곳이 있을 때만 돈다.
 */
let now = Date.now()
let timer: ReturnType<typeof setInterval> | undefined
const subs = new Set<() => void>()

function subscribe(fn: () => void) {
  subs.add(fn)
  now = Date.now()
  timer ??= setInterval(() => { now = Date.now(); subs.forEach((f) => f()) }, 1000)
  return () => {
    subs.delete(fn)
    if (!subs.size && timer) { clearInterval(timer); timer = undefined }
  }
}
const read = () => now

/** 지금 시각 [ms]. 이 값을 쓰는 컴포넌트는 1초마다 다시 그려진다. */
export const useNow = () => useSyncExternalStore(subscribe, read, read)
