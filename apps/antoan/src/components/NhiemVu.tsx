import { useState } from 'react'
import { demNhiemVu, nhiemVuNgay, ngayVN, soNgayConLai, suaNhiemVu, themNhiemVu, thu, xoaNhiemVu, type LopGiang, type NhiemVu } from '../lib/model'

/** Nhãn đếm task "✓ 2/5" (không có task thì không hiện) */
export function DemTask({ l, ngay, className = '' }: { l: LopGiang; ngay?: string; className?: string }) {
  const { xong, tong } = demNhiemVu(l, ngay)
  if (!tong) return null
  const het = xong === tong
  return (
    <span className={`rounded px-1 text-xs font-medium tabular-nums ${het ? 'bg-emerald-100 text-emerald-700' : 'bg-violet-100 text-violet-700'} ${className}`} title={`${xong}/${tong} task đã xong`}>
      ✓{xong}/{tong}
    </span>
  )
}

/** Một dòng task: ô tick + tên + nút xoá */
function DongTask({ v, onTick, onXoa }: { v: NhiemVu; onTick: (xong: boolean) => void; onXoa: () => void }) {
  return (
    <li className="group flex items-start gap-2 py-2 sm:py-0.5">
      <input type="checkbox" className="h-6 w-6 shrink-0 accent-violet-600 sm:mt-0.5 sm:h-5 sm:w-5" checked={v.xong} onChange={(e) => onTick(e.target.checked)} aria-label={`Xong: ${v.ten}`} />
      <span className={`min-w-0 flex-1 break-words text-base leading-6 sm:text-sm sm:leading-5 ${v.xong ? 'text-slate-400 line-through' : 'text-slate-800'}`}>{v.ten}</span>
      <button type="button" className="-my-2 h-10 w-10 shrink-0 rounded text-xl text-slate-400 sm:my-0 sm:h-auto sm:w-auto sm:px-1.5 sm:text-base hover:bg-red-50 hover:text-red-600" onClick={onXoa} aria-label={`Xoá task ${v.ten}`}>×</button>
    </li>
  )
}

/**
 * Danh sách task của MỘT ngày trong lịch công việc + ô thêm task.
 * Lịch nhiều ngày: chọn "x ngày" để tự lên task đó cho các ngày sau (tới hết lịch).
 * onDoi nhận bản lịch đã sửa — hộp sửa thì chỉ đổi trên màn hình, khung ngày ở Lịch thì lưu luôn.
 */
export function TaskNgay({ l, ngay, onDoi, coTieuDe = false }: { l: LopGiang; ngay: string; onDoi: (l: LopGiang) => void; coTieuDe?: boolean }) {
  const [ten, setTen] = useState('')
  const [soNgay, setSoNgay] = useState(1)
  const ds = nhiemVuNgay(l, ngay)
  const conLai = soNgayConLai(l, ngay)
  const them = () => {
    if (!ten.trim()) return
    onDoi(themNhiemVu(l, ngay, ten, soNgay))
    setTen('')
  }
  return (
    <div>
      {coTieuDe && (
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          {thu(ngay)} {ngayVN(ngay)} <DemTask l={l} ngay={ngay} />
        </div>
      )}
      {ds.length > 0 && (
        <ul className="mt-0.5">
          {ds.map((v) => (
            <DongTask key={v.id} v={v} onTick={(xong) => onDoi(suaNhiemVu(l, v.id, { xong }))} onXoa={() => onDoi(xoaNhiemVu(l, v.id))} />
          ))}
        </ul>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <input
          className="inp min-w-[10rem] flex-1 basis-40 sm:!py-1"
          placeholder="+ Thêm task…"
          enterKeyHint="done"
          value={ten}
          onChange={(e) => setTen(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              them()
            }
          }}
          aria-label={`Thêm task ngày ${ngayVN(ngay)}`}
        />
        {conLai > 1 && (
          <select className="inp !w-auto flex-1 sm:flex-none sm:!py-1" value={Math.min(soNgay, conLai)} onChange={(e) => setSoNgay(Number(e.target.value))} aria-label="Lên task cho mấy ngày" title="Tự lên task này cho các ngày sau của lịch">
            {Array.from({ length: conLai }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n === 1 ? 'Chỉ ngày này' : n === conLai ? `${n} ngày (hết lịch)` : `${n} ngày`}</option>
            ))}
          </select>
        )}
        <button type="button" className="btn shrink-0 !py-1 !text-sm" disabled={!ten.trim()} onClick={them}>Thêm</button>
      </div>
    </div>
  )
}
