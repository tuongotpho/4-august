import { createContext, useContext, useState, type ReactNode } from 'react'
import type { SanXuat, VideoKenh } from './kieu'
import { gioVN, ngayVN } from './lich'
import { timHoSo, type HoSo } from './lienKet'
import { lienKetHoSo } from './diaChi'

export const MAU_APP = '#b45309'

export const the = 'rounded-lg border border-slate-200 bg-white'

export const soVN = (n: number | null | undefined): string => (n == null ? '–' : n.toLocaleString('vi-VN'))

export function phutGiay(giay: number | null | undefined): string {
  if (giay == null) return '–'
  const t = Math.round(giay)
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}

export function boDau(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
}

export function Hop({ tieuDe, phai, children, className = '' }: { tieuDe?: string; phai?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`${the} min-w-0 p-4 ${className}`}>
      {(tieuDe || phai) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {tieuDe && <h2 className="text-sm font-semibold text-slate-800">{tieuDe}</h2>}
          {phai}
        </div>
      )}
      {children}
    </section>
  )
}

export function HopVang({ tieuDe, children }: { tieuDe: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      <div className="mb-1 font-semibold">{tieuDe}</div>
      {children}
    </div>
  )
}

/** Hàng tiêu đề của mỗi mục: tên + một dòng mô tả + bộ lọc (nếu có) */
export function TieuDeMuc({ ten, mota, children }: { ten: string; mota: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-slate-900">{ten}</h2>
        <p className="text-sm text-slate-500">{mota}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

/** Nút lọc dạng liên kết (bộ lọc nằm trên địa chỉ) */
export function NutLoc({ href, dang, children }: { href: string; dang: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      aria-current={dang ? 'true' : undefined}
      className={`rounded-md border px-3 py-1 text-sm whitespace-nowrap ${dang ? 'text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'}`}
      style={dang ? { background: MAU_APP, borderColor: MAU_APP } : undefined}
    >
      {children}
    </a>
  )
}

export function XemTatCa({ href }: { href: string }) {
  return (
    <a href={href} className="text-xs whitespace-nowrap text-amber-700 hover:underline">
      Xem tất cả →
    </a>
  )
}

/** Danh sách hồ sơ video, chia sẻ cho mọi thẻ để tiêu đề video nào cũng bấm mở được hồ sơ */
export const NguCanhHoSo = createContext<HoSo[]>([])

export function LinkHoSo({
  q,
  children,
  className = 'text-amber-700 hover:underline',
}: {
  q: { thuMuc?: string | null; videoId?: string | null; soDeTai?: number | null }
  children: ReactNode
  className?: string
}) {
  const h = timHoSo(useContext(NguCanhHoSo), q)
  return h ? (
    <a href={lienKetHoSo(h.khoa)} className={className}>
      {children}
    </a>
  ) : (
    <>{children}</>
  )
}

export type KieuHoSo = 'cong-khai' | 'hen' | 'yt-khac' | 'cho-dang' | 'dang-lam' | 'khac'

/** 8 bước làm ra video (chưa kể bước đăng YouTube) */
export const cacBuocLam = (s: SanXuat): Buoc[] => cacBuoc(s).slice(0, 8)

export function kieuHoSo(h: HoSo): KieuHoSo {
  const v = h.video
  if (v) return v.trangThai === 'public' ? 'cong-khai' : v.trangThai === 'private' && v.henGio ? 'hen' : 'yt-khac'
  if (h.sanXuat) return cacBuocLam(h.sanXuat).every((b) => b.xong) ? 'cho-dang' : 'dang-lam'
  return h.deTai?.trangThai === 'dang' ? 'dang-lam' : 'khac'
}

export function viecTiep(h: HoSo): string {
  if (!h.sanXuat) return 'bắt đầu sản xuất'
  return cacBuocLam(h.sanXuat).find((b) => !b.xong)?.ten.toLowerCase() ?? 'đăng lên YouTube'
}

export function ChipHoSo({ h }: { h: HoSo }) {
  const k = kieuHoSo(h)
  if (k === 'cong-khai') return <Chip mau="xanhla">Công khai</Chip>
  if (k === 'hen' && h.video) return <Chip mau="xanhduong">Đã hẹn {ngayNgan(h.video.gioDang)}</Chip>
  if (k === 'yt-khac' && h.video) return <NhanTrangThai v={h.video} />
  if (k === 'cho-dang') return <Chip>Chờ đăng</Chip>
  if (k === 'dang-lam') return <Chip mau="cam">Đang sản xuất</Chip>
  return <Chip>{h.deTai?.trangThai === 'xong' ? 'Đã làm' : 'Chưa làm'}</Chip>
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

export function NutChep({ van, nhan = 'Chép' }: { van: string; nhan?: string }) {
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
      {da ? 'Đã chép' : nhan}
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

export const phanTram = (n: number | null) => (n == null ? '–' : `${n.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`)
export const dangKyMoi = (n: number | null) => (n == null ? '–' : n > 0 ? `+${soVN(n)}` : soVN(n))

export function rutGon(s: string, toiDa = 40): string {
  return s.length > toiDa ? `${s.slice(0, toiDa - 1).trimEnd()}…` : s
}

/** "T4 30/12" — thứ + ngày/tháng theo giờ VN */
export function ngayNgan(iso: string | Date): string {
  const k = ngayVN(iso)
  const thu = new Date(`${k}T00:00:00Z`).getUTCDay()
  return `${thu === 0 ? 'CN' : `T${thu + 1}`} ${k.slice(8, 10)}/${k.slice(5, 7)}`
}

/** "T4 30/12/2026 02:00" — thứ ngắn + giờ VN đầy đủ */
export function thuGio(iso: string | Date): string {
  const k = ngayVN(iso)
  const thu = new Date(`${k}T00:00:00Z`).getUTCDay()
  return `${thu === 0 ? 'CN' : `T${thu + 1}`} ${gioVN(iso)}`
}

export const linkVideo = (id: string) => `https://www.youtube.com/watch?v=${id}`

export function NhanTrangThai({ v }: { v: VideoKenh }) {
  if (v.trangThai === 'public') return <Chip mau="xanhla">Công khai</Chip>
  if (v.trangThai === 'private' && v.henGio) return <Chip mau="xanhduong">Hẹn giờ</Chip>
  if (v.trangThai === 'private') return <Chip>Riêng tư</Chip>
  return <Chip mau="cam">Không công khai</Chip>
}

export interface Buoc {
  ten: string
  xong: boolean
  chiTiet?: string
  canhBao?: boolean
}

/** 9 bước sản xuất theo đúng thứ tự: Lời dẫn, Giọng, Câu lệnh vẽ, Ảnh, Video, Phụ đề, Ảnh thu nhỏ, Metadata, YouTube */
export function cacBuoc(s: SanXuat): Buoc[] {
  let yt = '—'
  if (s.trangThaiYT === 'public') yt = 'Công khai'
  else if (s.trangThaiYT === 'private' && s.gioDang) yt = `Hẹn ${gioVN(s.gioDang)}`
  else if (s.trangThaiYT) yt = s.trangThaiYT === 'private' ? 'Riêng tư' : 'Không công khai'
  return [
    { ten: 'Lời dẫn', xong: s.loiDan, chiTiet: s.loiDan ? `${s.soTuLoiDan.toLocaleString('vi-VN')} từ` : undefined },
    { ten: 'Giọng', xong: s.giong },
    { ten: 'Câu lệnh vẽ', xong: s.soCauLenh > 0, chiTiet: s.soCauLenh > 0 ? `${s.soCauLenh}` : undefined },
    { ten: 'Ảnh', xong: s.soCauLenh > 0 && s.soAnh >= s.soCauLenh, chiTiet: `${s.soAnh}/${s.soCauLenh}`, canhBao: s.soAnh < s.soCauLenh },
    { ten: 'Video', xong: s.video },
    { ten: 'Phụ đề', xong: s.phuDe },
    { ten: 'Ảnh thu nhỏ', xong: s.thumbnail },
    { ten: 'Metadata', xong: s.metadata },
    { ten: 'YouTube', xong: s.videoId != null, chiTiet: yt },
  ]
}

export const buocTiep = (b: Buoc[]): Buoc | undefined => b.find((x) => !x.xong)
