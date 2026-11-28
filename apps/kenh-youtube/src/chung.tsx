import { useState, type ReactNode } from 'react'

export const MAU_APP = '#b45309'

export const the = 'rounded-xl border border-slate-200 bg-white shadow-sm'

export const soVN = (n: number | null | undefined): string => (n == null ? '–' : n.toLocaleString('vi-VN'))

export function phutGiay(giay: number | null | undefined): string {
  if (giay == null) return '–'
  const t = Math.round(giay)
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}

export function boDau(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
}

export function Hop({ tieuDe, children, className = '' }: { tieuDe?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`${the} p-3 sm:p-4 ${className}`}>
      {tieuDe && <h2 className="mb-2 text-sm font-semibold text-slate-800">{tieuDe}</h2>}
      {children}
    </section>
  )
}

export function HopVang({ tieuDe, children }: { tieuDe: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      <div className="mb-1 font-semibold">{tieuDe}</div>
      {children}
    </div>
  )
}

export function Chip({ children, mau = 'xam' }: { children: ReactNode; mau?: 'xam' | 'xanhla' | 'xanhduong' | 'cam' | 'do' }) {
  const lop = {
    xam: 'bg-slate-100 text-slate-700',
    xanhla: 'bg-green-100 text-green-800',
    xanhduong: 'bg-blue-100 text-blue-800',
    cam: 'bg-orange-100 text-orange-800',
    do: 'bg-red-100 text-red-800',
  }[mau]
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${lop}`}>{children}</span>
}

export function NutChep({ van }: { van: string }) {
  const [da, setDa] = useState(false)
  return (
    <button
      type="button"
      className="shrink-0 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 hover:bg-slate-100"
      onClick={() => {
        void navigator.clipboard?.writeText(van).then(() => {
          setDa(true)
          setTimeout(() => setDa(false), 1500)
        })
      }}
    >
      {da ? 'Đã chép' : 'Chép'}
    </button>
  )
}

export function KhoiLenh({ van }: { van: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg bg-slate-900 p-2">
      <pre className="min-w-0 flex-1 overflow-x-auto text-xs text-slate-100">{van}</pre>
      <NutChep van={van} />
    </div>
  )
}
