import { useMemo, useState } from 'react'
import type { VideoKenh } from './kieu'
import { phutGiay, soVN, Hop, LinkHoSo, NhanTrangThai, NutLoc, TieuDeMuc, dangKyMoi, linkVideo, phanTram, thuGio } from './chung'
import { lienKetMuc } from './diaChi'

type Khoa = 'stt' | 'tieuDe' | 'thuMuc' | 'trangThai' | 'gioDang' | 'thoiLuong' | 'luotXem' | 'phutXem' | 'tb' | 'phanTram' | 'dk' | 'thich' | 'binhLuan'
type Loc = 'tat' | 'cong-khai' | 'hen'

interface Cot {
  khoa: Khoa
  ten: string
  so?: boolean
}
const COT_DAY_DU: Cot[] = [
  { khoa: 'stt', ten: '#', so: true },
  { khoa: 'tieuDe', ten: 'Tiêu đề' },
  { khoa: 'thuMuc', ten: 'Thư mục' },
  { khoa: 'trangThai', ten: 'Trạng thái' },
  { khoa: 'gioDang', ten: 'Đăng/hẹn' },
  { khoa: 'thoiLuong', ten: 'Thời lượng', so: true },
  { khoa: 'luotXem', ten: 'Lượt xem', so: true },
  { khoa: 'phutXem', ten: 'Phút xem', so: true },
  { khoa: 'tb', ten: 'TB/lượt', so: true },
  { khoa: 'phanTram', ten: '% xem', so: true },
  { khoa: 'dk', ten: '+ĐK', so: true },
  { khoa: 'thich', ten: 'Thích', so: true },
  { khoa: 'binhLuan', ten: 'Bình luận', so: true },
]
const COT_GON: Khoa[] = ['stt', 'tieuDe', 'trangThai', 'gioDang', 'luotXem', 'phanTram', 'dk']
const NUT: [Loc, string][] = [
  ['tat', 'Tất cả'],
  ['cong-khai', 'Công khai'],
  ['hen', 'Hẹn giờ'],
]

function hangTrangThai(v: VideoKenh): number {
  if (v.trangThai === 'public') return 0
  if (v.trangThai === 'private' && v.henGio) return 1
  if (v.trangThai === 'private') return 2
  return 3
}

function giaTri(v: VideoKenh, k: Khoa, stt: number): number | string | null {
  switch (k) {
    case 'stt':
      return stt
    case 'tieuDe':
      return v.tieuDe.toLowerCase()
    case 'thuMuc':
      return v.thuMuc ?? ''
    case 'trangThai':
      return hangTrangThai(v)
    case 'gioDang':
      return new Date(v.gioDang).getTime()
    case 'thoiLuong':
      return v.thoiLuongGiay
    case 'luotXem':
      return v.luotXem
    case 'phutXem':
      return v.phutXem
    case 'tb':
      return v.tbGiay
    case 'phanTram':
      return v.phanTramXem
    case 'dk':
      return v.dangKyMoi
    case 'thich':
      return v.thich
    case 'binhLuan':
      return v.binhLuan
  }
}

function oDuLieu(v: VideoKenh, k: Khoa, stt: number) {
  switch (k) {
    case 'stt':
      return stt
    case 'tieuDe':
      return (
        <>
          <LinkHoSo q={{ videoId: v.id }}>{v.tieuDe}</LinkHoSo>{' '}
          <a href={linkVideo(v.id)} target="_blank" rel="noopener noreferrer" title="Mở trên YouTube" aria-label="Mở trên YouTube" className="text-xs text-slate-400 hover:text-amber-700">
            ↗
          </a>
        </>
      )
    case 'thuMuc':
      return <span className="text-xs text-slate-500">{v.thuMuc ?? '–'}</span>
    case 'trangThai':
      return <NhanTrangThai v={v} />
    case 'gioDang':
      return thuGio(v.gioDang)
    case 'thoiLuong':
      return phutGiay(v.thoiLuongGiay)
    case 'luotXem':
      return soVN(v.luotXem)
    case 'phutXem':
      return soVN(v.phutXem)
    case 'tb':
      return phutGiay(v.tbGiay)
    case 'phanTram':
      return phanTram(v.phanTramXem)
    case 'dk':
      return dangKyMoi(v.dangKyMoi)
    case 'thich':
      return soVN(v.thich)
    case 'binhLuan':
      return soVN(v.binhLuan)
  }
}

const tong = (ds: VideoKenh[], f: (v: VideoKenh) => number | null) => (ds.some((v) => f(v) != null) ? ds.reduce((t, v) => t + (f(v) ?? 0), 0) : null)

export default function BangVideo({ video, gon = false, loc: locTho }: { video: VideoKenh[]; gon?: boolean; loc?: string }) {
  const [sapXep, setSapXep] = useState<{ khoa: Khoa; giam: boolean }>({ khoa: 'gioDang', giam: false })
  const loc: Loc = locTho === 'cong-khai' || locTho === 'hen' ? locTho : 'tat'

  // số thứ tự cố định theo ngày đăng, không đổi khi xếp lại
  const stt = useMemo(() => {
    const m = new Map<string, number>()
    ;[...video].sort((a, b) => new Date(a.gioDang).getTime() - new Date(b.gioDang).getTime()).forEach((v, i) => m.set(v.id, i + 1))
    return m
  }, [video])

  const ds = useMemo(() => {
    const loc2 = video.filter((v) => (loc === 'tat' ? true : loc === 'cong-khai' ? v.trangThai === 'public' : v.henGio))
    const { khoa, giam } = sapXep
    return [...loc2].sort((a, b) => {
      const x = giaTri(a, khoa, stt.get(a.id) ?? 0)
      const y = giaTri(b, khoa, stt.get(b.id) ?? 0)
      if (x == null && y == null) return 0
      if (x == null) return 1
      if (y == null) return -1
      const c = typeof x === 'string' && typeof y === 'string' ? x.localeCompare(y, 'vi') : (x as number) - (y as number)
      return giam ? -c : c
    })
  }, [video, loc, sapXep, stt])

  const cot = gon ? COT_DAY_DU.filter((c) => COT_GON.includes(c.khoa)) : COT_DAY_DU
  const dau = (k: Khoa) => (sapXep.khoa === k ? (sapXep.giam ? ' ▼' : ' ▲') : '')
  const bam = (k: Khoa) => setSapXep((s) => (s.khoa === k ? { khoa: k, giam: !s.giam } : { khoa: k, giam: false }))

  const bang = (
    <>
      {/* thẻ trên điện thoại */}
      <div className="space-y-2 sm:hidden">
        {ds.map((v) => (
          <div key={v.id} className="rounded-lg border border-slate-200 p-3">
            <div className="text-sm font-medium break-words">
              <span className="mr-1.5 text-slate-400 tabular-nums">#{stt.get(v.id)}</span>
              <LinkHoSo q={{ videoId: v.id }}>{v.tieuDe}</LinkHoSo>{' '}
              <a href={linkVideo(v.id)} target="_blank" rel="noopener noreferrer" aria-label="Mở trên YouTube" className="text-xs text-slate-400 hover:text-amber-700">
                ↗
              </a>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <NhanTrangThai v={v} />
              <span>{thuGio(v.gioDang)}</span>
              <span>Dài {phutGiay(v.thoiLuongGiay)}</span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
              {[
                ['Lượt xem', soVN(v.luotXem)],
                ['Phút xem', soVN(v.phutXem)],
                ['TB/lượt', phutGiay(v.tbGiay)],
                ['% xem', phanTram(v.phanTramXem)],
                ['+ĐK', dangKyMoi(v.dangKyMoi)],
                ['Thích', soVN(v.thich)],
              ].map(([n, s]) => (
                <div key={n}>
                  <div className="text-slate-500">{n}</div>
                  <div className="font-semibold text-slate-800">{s}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {/* bảng từ 640px */}
      <div className={`hidden overflow-auto sm:block ${gon ? '' : 'max-h-[calc(100vh-13rem)]'}`}>
        <table className="w-full border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              {cot.map((c) => (
                <th key={c.khoa} className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 p-0 text-xs font-medium text-slate-600">
                  <button type="button" onClick={() => bam(c.khoa)} className={`w-full cursor-pointer px-2 py-2 whitespace-nowrap hover:bg-slate-100 ${c.so ? 'text-right' : 'text-left'}`}>
                    {c.ten}
                    {dau(c.khoa)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ds.map((v) => (
              <tr key={v.id} className="hover:bg-slate-50">
                {cot.map((c) => (
                  <td
                    key={c.khoa}
                    className={`h-9 border-b border-slate-100 px-2 py-1 ${c.so ? 'text-right tabular-nums' : ''} ${c.khoa === 'tieuDe' ? 'min-w-64 break-words' : 'whitespace-nowrap'}`}
                  >
                    {oDuLieu(v, c.khoa, stt.get(v.id) ?? 0)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {!gon && ds.length > 0 && (
            <tfoot>
              <tr className="font-semibold">
                {cot.map((c) => {
                  let nd = ''
                  if (c.khoa === 'tieuDe') nd = `Tổng (${ds.length} video)`
                  else if (c.khoa === 'luotXem') nd = soVN(tong(ds, (v) => v.luotXem))
                  else if (c.khoa === 'phutXem') nd = soVN(tong(ds, (v) => v.phutXem))
                  else if (c.khoa === 'dk') nd = dangKyMoi(tong(ds, (v) => v.dangKyMoi))
                  else if (c.khoa === 'thich') nd = soVN(tong(ds, (v) => v.thich))
                  else if (c.khoa === 'binhLuan') nd = soVN(tong(ds, (v) => v.binhLuan))
                  return (
                    <td key={c.khoa} className={`border-t-2 border-slate-300 bg-slate-50 px-2 py-2 whitespace-nowrap ${c.so ? 'text-right tabular-nums' : ''}`}>
                      {nd}
                    </td>
                  )
                })}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </>
  )

  if (gon) return video.length === 0 ? <div className="text-sm text-slate-500">Chưa có video nào.</div> : bang

  return (
    <>
      <TieuDeMuc ten="Video" mota={`${ds.length.toLocaleString('vi-VN')} video đã tải lên · bấm tiêu đề cột để xếp`}>
        {NUT.map(([k, ten]) => (
          <NutLoc key={k} href={lienKetMuc('video', k === 'tat' ? undefined : { loc: k })} dang={loc === k}>
            {ten}
          </NutLoc>
        ))}
      </TieuDeMuc>
      <Hop>{video.length === 0 ? <div className="text-sm text-slate-500">Chưa có video nào.</div> : bang}</Hop>
    </>
  )
}
