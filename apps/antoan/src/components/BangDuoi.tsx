import { useEffect, type ReactNode } from 'react'
import { useKhoaCuon } from '../lib/manHinh'

/** Bảng trượt từ đáy màn hình (điện thoại): chạm nền tối hoặc phím Esc để đóng */
export default function BangDuoi({ tieuDe, onDong, children }: { tieuDe: string; onDong: () => void; children: ReactNode }) {
  useKhoaCuon()
  useEffect(() => {
    const phim = (e: KeyboardEvent) => e.key === 'Escape' && onDong()
    addEventListener('keydown', phim)
    return () => removeEventListener('keydown', phim)
  }, [onDong])
  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/40" onClick={(e) => e.target === e.currentTarget && onDong()}>
      <div role="dialog" aria-modal="true" aria-label={tieuDe} className="max-h-[85dvh] w-full overflow-y-auto rounded-t-2xl bg-white px-4 pt-2" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
        <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-slate-300" />
        <div className="mb-2 flex items-center">
          <h2 className="flex-1 text-base font-semibold text-slate-800">{tieuDe}</h2>
          <button className="-mr-2 grid h-11 w-11 place-items-center text-xl text-slate-500" onClick={onDong} aria-label="Đóng">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}
