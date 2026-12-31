import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { useKhoaCuon } from '../lib/manHinh'

/** Bề ngang ảnh khi phóng to (px): đủ đọc số ngày trong chấm trên điện thoại */
const RONG_TO = 1800

/** Xem ảnh SVG toàn màn hình: vừa khung → bấm để phóng to đúng chỗ đó (kéo để xem chỗ khác) → bấm lần nữa để thu lại */
export default function XemAnh({ svg, ten, onDong }: { svg: string; ten: string; onDong: () => void }) {
  useKhoaCuon()
  const [to, setTo] = useState(false)
  const khung = useRef<HTMLDivElement>(null)
  const nutDong = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    nutDong.current?.focus()
    const phim = (e: KeyboardEvent) => e.key === 'Escape' && onDong()
    addEventListener('keydown', phim)
    return () => removeEventListener('keydown', phim)
  }, [onDong])

  function bam(e: MouseEvent<HTMLDivElement>) {
    const cu = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - cu.left) / cu.width
    const y = (e.clientY - cu.top) / cu.height
    const anh = e.currentTarget
    flushSync(() => setTo(!to))
    const k = khung.current
    if (!to && k) k.scrollTo(anh.offsetLeft + x * anh.offsetWidth - k.clientWidth / 2, anh.offsetTop + y * anh.offsetHeight - k.clientHeight / 2)
  }

  // Gắn thẳng vào body: nằm trong khối space-y của trang thì bị thêm lề dưới, hở một vệt ở đáy
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={ten} className="fixed inset-0 z-50 bg-black/90">
      <div ref={khung} className="relative flex h-full w-full overflow-auto overscroll-contain" onClick={(e) => e.target === e.currentTarget && onDong()}>
        <div
          onClick={bam}
          className={`m-auto shrink-0 [&_svg]:block [&_svg]:h-auto [&_svg]:w-full ${to ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
          style={{ width: to ? RONG_TO : 'min(100vw, 80dvh)' }} // ảnh 4:5 → cao 100dvh thì rộng 80dvh
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
      <button ref={nutDong} onClick={onDong} aria-label="Đóng" className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] grid h-11 w-11 place-items-center rounded-full bg-black/70 text-xl text-white hover:bg-black">✕</button>
    </div>,
    document.body,
  )
}
