import type { ReactNode } from 'react'
import { X } from 'lucide-react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}>{children}</section>
}

export function CardTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
      <h2 className="text-lg font-bold text-slate-800">{children}</h2>{right}
    </div>
  )
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose(): void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${wide ? 'max-w-3xl' : 'max-w-lg'}`} onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-slate-100" aria-label="닫기"><X size={20} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  )
}

export const input = 'w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

export function Btn({ children, onClick, kind = 'primary', disabled, className = '', type = 'button' }: {
  children: ReactNode; onClick?(): void; kind?: 'primary' | 'danger' | 'ghost' | 'success' | 'warn'; disabled?: boolean; className?: string; type?: 'button' | 'submit'
}) {
  const k = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700', danger: 'bg-red-600 text-white hover:bg-red-700',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700', warn: 'bg-amber-500 text-white hover:bg-amber-600',
    ghost: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  }[kind]
  return (
    <button type={type} disabled={disabled} onClick={onClick}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${k} ${className}`}>
      {children}
    </button>
  )
}

export function Empty({ icon, text }: { icon: ReactNode; text: string }) {
  return <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-400">{icon}<p>{text}</p></div>
}
