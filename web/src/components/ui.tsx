import type { ReactNode } from 'react'
import { X } from 'lucide-react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-line bg-white shadow-sm ${className}`}>{children}</section>
}

export function CardTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-line px-5 py-4">
      <h2 className="text-base font-semibold text-ink">{children}</h2>{right}
    </div>
  )
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose(): void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div className={`max-h-[92vh] w-full overflow-y-auto rounded-t-xl bg-white shadow-xl sm:rounded-xl ${wide ? 'max-w-3xl' : 'max-w-lg'}`} onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-6 py-4">
          <h3 className="text-base font-semibold">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-line/60" aria-label="닫기"><X size={20} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-sub">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-sub">{hint}</span>}
    </label>
  )
}

export const input = 'h-10 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none placeholder:text-off focus:border-brand focus:ring-2 focus:ring-brand-soft'

export function Btn({ children, onClick, kind = 'primary', disabled, className = '', type = 'button' }: {
  children: ReactNode; onClick?(): void; kind?: 'primary' | 'danger' | 'ghost' | 'success' | 'warn'; disabled?: boolean; className?: string; type?: 'button' | 'submit'
}) {
  // 버튼 색은 3가지뿐: 주요(brand) · 보조(테두리) · 위험(danger). success/warn 은 호환용 별칭.
  const k = {
    primary: 'bg-brand text-white hover:bg-brand-dark', success: 'bg-brand text-white hover:bg-brand-dark',
    danger: 'bg-danger text-white hover:brightness-95',
    ghost: 'border border-line bg-white text-ink hover:bg-canvas', warn: 'border border-line bg-white text-ink hover:bg-canvas',
  }[kind]
  return (
    <button type={type} disabled={disabled} onClick={onClick}
      className={`inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition disabled:opacity-50 ${k} ${className}`}>
      {children}
    </button>
  )
}

export function Empty({ icon, text }: { icon: ReactNode; text: string }) {
  return <div className="flex flex-col items-center justify-center gap-2 py-10 text-off">{icon}<p className="text-sm text-sub">{text}</p></div>
}

/** 페이지 제목 — 모든 화면 같은 크기 · 간격 */
export function PageHeader({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 lg:pr-72">
      <div>
        <h1 className="text-2xl font-bold text-ink">{title}</h1>
        {sub && <p className="mt-1 text-sm text-sub">{sub}</p>}
      </div>
      {right}
    </div>
  )
}
