import { useSyncExternalStore } from 'react'

/** PC(Chrome · Edge · Whale) 설치 지원: 브라우저의 설치 이벤트를 잡아 두었다가 버튼으로 띄운다. */
type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let deferred: InstallEvent | null = null
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export const NATIVE_APP = !!(window as unknown as { Capacitor?: { isNativePlatform?(): boolean } }).Capacitor?.isNativePlatform?.()
export const installed = () => window.matchMedia('(display-mode: standalone)').matches || NATIVE_APP

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; emit() })
window.addEventListener('appinstalled', () => { deferred = null; emit() })

/** 지금 설치 버튼을 보여 줄 수 있는지 */
export function useCanInstall() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => !!deferred && !installed())
}

export async function promptInstall() {
  if (!deferred) return false
  await deferred.prompt()
  const { outcome } = await deferred.userChoice
  deferred = null; emit()
  return outcome === 'accepted'
}

/** PC 바탕화면 알림 권한 */
export function notifyState(): 'granted' | 'denied' | 'default' | 'unsupported' {
  return 'Notification' in window ? Notification.permission : 'unsupported'
}
export async function askNotify() {
  if (!('Notification' in window)) return 'unsupported'
  return Notification.requestPermission()
}
