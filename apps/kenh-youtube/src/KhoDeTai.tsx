import { useContext, useEffect, useMemo, useState } from 'react'
import type { DeTai, TrangThaiDeTai } from './kieu'
import { Chip, Hop, LinkHoSo, NguCanhHoSo, NutChep, NutLoc, TieuDeMuc, boDau, the } from './chung'
import { timHoSo } from './lienKet'
import { lienKetMuc } from './diaChi'

type Loc = 'tat' | TrangThaiDeTai

function ChipDeTai({ d }: { d: DeTai }) {
  if (d.trangThai === 'xong') return <Chip mau="xanhla">Đã làm{d.ngay ? ` ${d.ngay}` : ''}</Chip>
  if (d.trangThai === 'dang') return <Chip mau="cam">Đang làm</Chip>
  return <Chip>Chờ làm</Chip>
}

/** Tiêu đề đề tài: đã làm / đang làm thì bấm mở hồ sơ; còn chờ thì có nút chép lệnh chọn */
function TieuDeDeTai({ d }: { d: DeTai }) {
  return (
    <div className="min-w-0">
      <div className="font-semibold text-slate-900">
        {d.trangThai === 'cho' ? (
          d.tieuDe
        ) : (
          <LinkHoSo q={{ soDeTai: d.so, thuMuc: d.thuMuc }}>{d.tieuDe}</LinkHoSo>
        )}
      </div>
      {d.dich && <div className="text-xs text-slate-500">{d.dich}</div>}
      {d.trangThai === 'cho' && (
        <div className="mt-1">
          <NutChep van={`làm đề tài số ${d.so}`} nhan="Chép lệnh chọn" />
        </div>
      )}
    </div>
  )
}

/** Một cột "Tư liệu": đề tài mới có video tương tự + nguồn thật (bảng 13–50 của DE-TAI-CHO-LAM.md);
 *  đề tài đã làm (bảng 1–12 không có 2 cột đó) thì hiện nội dung chính video đã dùng, để tránh làm trùng. */
function TuLieu({ d }: { d: DeTai }) {
  const daDung = timHoSo(useContext(NguCanhHoSo), { soDeTai: d.so, thuMuc: d.thuMuc })?.sanXuat?.noiDungChinh
  if (!d.tuongTu && !d.nguon && !daDung) return <span className="text-slate-300">–</span>
  return (
    <div className="space-y-0.5 break-words text-slate-600">
      {d.tuongTu && (
        <div>
          <span className="text-slate-400">Video tương tự: </span>
          {d.tuongTu}
        </div>
      )}
      {d.nguon && (
        <div>
          <span className="text-slate-400">Nguồn thật: </span>
          {d.nguon}
        </div>
      )}
      {daDung && (
        <div>
          <span className="text-slate-400">Đã dùng trong video: </span>
          {daDung}
        </div>
      )}
    </div>
  )
}

export default function KhoDeTai({ deTai, loc: locTho, chiSao, soChon }: { deTai: DeTai[]; loc?: string; chiSao: boolean; soChon: number | null }) {
  const loc: Loc = locTho === 'cho' || locTho === 'dang' || locTho === 'xong' ? locTho : 'tat'
  const [tim, setTim] = useState('')
  const dem = (t: TrangThaiDeTai) => deTai.filter((d) => d.trangThai === t).length
  const NUT: [Loc, string, number][] = [
    ['tat', 'Tất cả', deTai.length],
    ['cho', 'Chờ', dem('cho')],
    ['dang', 'Đang làm', dem('dang')],
    ['xong', 'Đã làm', dem('xong')],
  ]
  const ds = useMemo(() => {
    const q = boDau(tim.trim()).toLowerCase()
    return deTai
      .filter((d) => {
        if (loc !== 'tat' && d.trangThai !== loc) return false
        if (chiSao && !d.uuTien) return false
        if (!q) return true
        return boDau([d.tieuDe, d.dich, d.nguon, d.tuongTu].join(' ')).toLowerCase().includes(q)
      })
      .sort((a, b) => a.so - b.so)
  }, [deTai, loc, chiSao, tim])

  // đề tài được trỏ tới từ hồ sơ video: cuộn tới và tô sáng dòng đó
  useEffect(() => {
    if (soChon == null) return
    const f = requestAnimationFrame(() => {
      const cac = document.querySelectorAll(`[data-de-tai="${soChon}"]`)
      const thay = [...cac].find((e) => (e as HTMLElement).offsetParent !== null) ?? cac[0]
      thay?.scrollIntoView({ block: 'center' })
    })
    return () => cancelAnimationFrame(f)
  }, [soChon])

  const sang = (so: number) => (so === soChon ? 'bg-amber-50' : '')

  return (
    <div>
      <TieuDeMuc ten="Đề tài" mota={`${ds.length.toLocaleString('vi-VN')} đề tài · chọn đề tài chờ rồi chép lệnh dán cho Claude`}>
        {NUT.map(([k, ten, n]) => (
          <NutLoc key={k} href={lienKetMuc('de-tai', { ...(k === 'tat' ? {} : { loc: k }), ...(chiSao ? { sao: '1' } : {}) })} dang={loc === k}>
            {ten} ({n.toLocaleString('vi-VN')})
          </NutLoc>
        ))}
        <NutLoc href={lienKetMuc('de-tai', { ...(loc === 'tat' ? {} : { loc }), ...(chiSao ? {} : { sao: '1' }) })} dang={chiSao}>
          Chỉ ★
        </NutLoc>
        <input
          type="search"
          value={tim}
          onChange={(e) => setTim(e.target.value)}
          placeholder="Tìm đề tài…"
          className="min-w-0 rounded-md border border-slate-300 px-3 py-1 text-sm sm:w-56"
        />
      </TieuDeMuc>

      <Hop>
        {ds.length === 0 && <div className="text-sm text-slate-500">Không có đề tài nào khớp.</div>}

        {/* thẻ dưới 768px */}
        <div className="space-y-2 md:hidden">
          {ds.map((d) => (
            <div key={d.so} data-de-tai={d.so} className={`${the} min-w-0 p-3 ${sang(d.so)}`}>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500">Số {d.so}</span>
                <ChipDeTai d={d} />
                {d.uuTien && <span className="text-slate-700">★</span>}
                {d.thuMuc && <span className="text-slate-500">→ {d.thuMuc}</span>}
              </div>
              <div className="mt-1 break-words">
                <TieuDeDeTai d={d} />
              </div>
              {d.kieu && <div className="text-xs text-slate-500">{d.kieu}</div>}
              <div className="mt-1 text-xs">
                <TuLieu d={d} />
              </div>
            </div>
          ))}
        </div>

        {/* bảng từ 768px */}
        {ds.length > 0 && (
          <div className="hidden max-h-[calc(100vh-14rem)] overflow-auto md:block">
            <table className="w-full border-separate border-spacing-0 text-left text-sm">
              <thead>
                <tr>
                  {['Số', 'Trạng thái', '★', 'Tiêu đề', 'Kiểu', 'Tư liệu', 'Thư mục'].map((c) => (
                    <th key={c} className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-2 py-2 text-xs font-medium whitespace-nowrap text-slate-600">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ds.map((d) => (
                  <tr key={d.so} data-de-tai={d.so} className={`align-top hover:bg-slate-50 ${sang(d.so)}`}>
                    <td className="border-b border-slate-100 px-2 py-2 tabular-nums">{d.so}</td>
                    <td className="border-b border-slate-100 px-2 py-2">
                      <ChipDeTai d={d} />
                    </td>
                    <td className="border-b border-slate-100 px-2 py-2 text-slate-700">{d.uuTien ? '★' : ''}</td>
                    <td className="min-w-64 border-b border-slate-100 px-2 py-2 break-words">
                      <TieuDeDeTai d={d} />
                    </td>
                    <td className="min-w-36 border-b border-slate-100 px-2 py-2 text-xs text-slate-600">{d.kieu}</td>
                    <td className="min-w-72 border-b border-slate-100 px-2 py-2 text-xs">
                      <TuLieu d={d} />
                    </td>
                    <td className="border-b border-slate-100 px-2 py-2 text-xs whitespace-nowrap text-slate-500">{d.thuMuc ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Hop>
    </div>
  )
}
