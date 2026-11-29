import { useMemo, useState } from 'react'
import type { VideoKenh } from './kieu'
import { cacOLich, ngayVN } from './lich'
import { Hop, LinkHoSo, MAU_APP, XemTatCa, rutGon } from './chung'
import { lienKetMuc } from './diaChi'

const THU_DAU = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const hai = (n: number) => String(n).padStart(2, '0')

function mauVideo(v: VideoKenh): string {
  if (v.trangThai === 'public') return 'bg-green-100 text-green-900'
  if (v.trangThai === 'private' && v.henGio) return 'bg-blue-100 text-blue-900'
  return 'bg-slate-200 text-slate-800'
}

/** Lịch một tháng (giờ VN). lech = số tháng so với tháng hiện tại; chuyen = hiện nút ‹ ›; xemTatCa = hiện link sang mục Lịch */
export default function LichThang({ video, lech = 0, chuyen = false, gon = false, xemTatCa = false }: { video: VideoKenh[]; lech?: number; chuyen?: boolean; gon?: boolean; xemTatCa?: boolean }) {
  const [them, setThem] = useState(0)
  const bayGio = new Date()
  const homNay = ngayVN(bayGio)
  const goc = Number(homNay.slice(0, 4)) * 12 + Number(homNay.slice(5, 7)) - 1 + lech + them
  const nam = Math.floor(goc / 12)
  const thang = goc % 12

  const { theoNgay, ngayTrong } = useMemo(() => {
    const m = new Map<string, VideoKenh[]>()
    for (const v of video) {
      const k = ngayVN(v.gioDang)
      m.set(k, [...(m.get(k) ?? []), v])
    }
    const t = new Set(cacOLich(new Date(), video, 60).filter((o) => !o.video.length).map((o) => ngayVN(o.luc)))
    return { theoNgay: m, ngayTrong: t }
  }, [video])

  const dauThang = new Date(Date.UTC(nam, thang, 1))
  const dem = (dauThang.getUTCDay() + 6) % 7
  const soNgay = new Date(Date.UTC(nam, thang + 1, 0)).getUTCDate()
  const o: (number | null)[] = [...Array<null>(dem).fill(null), ...Array.from({ length: soNgay }, (_, i) => i + 1)]
  while (o.length % 7) o.push(null)
  const cao = gon ? 'min-h-12 xl:min-h-14' : 'min-h-12 sm:min-h-20'

  const nut = 'rounded-md border border-slate-300 px-2 py-0.5 text-sm text-slate-700 hover:bg-slate-100'
  return (
    <Hop>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-800">
          Lịch tháng {thang + 1}/{nam}
        </h2>
        <div className="flex items-center gap-2">
          {chuyen && (
            <div className="flex gap-1">
              <button type="button" className={nut} aria-label="Tháng trước" onClick={() => setThem((x) => x - 1)}>
                ‹
              </button>
              {them !== 0 && (
                <button type="button" className={`${nut} text-xs`} onClick={() => setThem(0)}>
                  Nay
                </button>
              )}
              <button type="button" className={nut} aria-label="Tháng sau" onClick={() => setThem((x) => x + 1)}>
                ›
              </button>
            </div>
          )}
          {xemTatCa && <XemTatCa href={lienKetMuc('lich')} />}
        </div>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
        {THU_DAU.map((t, i) => (
          <div key={t} className={`py-1 text-center text-xs font-medium ${i === 2 || i === 5 ? 'bg-slate-100 text-slate-700' : 'bg-slate-50 text-slate-500'}`}>
            {t}
          </div>
        ))}
        {o.map((d, i) => {
          if (d == null) return <div key={i} className={`${cao} bg-slate-50`} />
          const khoa = `${nam}-${hai(thang + 1)}-${hai(d)}`
          const cot = i % 7
          const ds = theoNgay.get(khoa) ?? []
          const homNayO = khoa === homNay
          return (
            <div
              key={i}
              className={`${cao} min-w-0 overflow-hidden p-0.5 ${cot === 2 || cot === 5 ? 'bg-slate-50' : 'bg-white'} ${homNayO ? 'outline-2 -outline-offset-2' : ''}`}
              style={homNayO ? { outlineColor: MAU_APP, outlineStyle: 'solid' } : undefined}
            >
              <div className={`text-[11px] tabular-nums ${homNayO ? 'font-bold' : 'text-slate-500'}`} style={homNayO ? { color: MAU_APP } : undefined}>
                {d}
              </div>
              {ds.map((v) => (
                <div key={v.id} title={v.tieuDe} className={`mt-0.5 min-w-0 truncate rounded px-1 text-[11px] leading-tight ${mauVideo(v)}`}>
                  <LinkHoSo q={{ videoId: v.id }} className="block truncate hover:underline">
                    <span className="hidden sm:inline">{rutGon(v.tieuDe, 24)}</span>
                    <span className="sm:hidden">●</span>
                  </LinkHoSo>
                </div>
              ))}
              {ngayTrong.has(khoa) && ds.length === 0 && (
                <div className="mt-0.5 rounded border border-dashed border-slate-300 px-1 text-center text-[11px] text-slate-400">
                  <span className="hidden sm:inline">Trống</span>
                  <span className="sm:hidden">○</span>
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
        <span className="rounded bg-green-100 px-2 py-0.5">Đã đăng</span>
        <span className="rounded bg-blue-100 px-2 py-0.5">Đã hẹn</span>
        <span className="rounded border border-dashed border-slate-300 px-2 py-0.5">Trống</span>
      </div>
    </Hop>
  )
}
