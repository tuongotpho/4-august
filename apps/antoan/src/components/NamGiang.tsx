import { useMemo, useState, type MouseEvent } from 'react'
import { homNay, ngayVN, tenCa, caCuaLop, tenLop, thu, type LopGiang } from '../lib/model'
import { cacNamGiang, CAO, PHONG, RONG, tinhNam, veNam, xuatPng } from '../lib/namGiang'

const tenTep = (nam: string) => `nam-giang-${nam}.png`
// Điện thoại: mở bảng chia sẻ (lưu vào Ảnh, gửi Zalo, Facebook…)
const chiaSeDuoc = () => {
  try {
    return !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] })
  } catch {
    return false
  }
}

/** Cả năm trong một tấm ảnh: mỗi ngày một chấm, màu theo số buổi dạy; xuất PNG nét cao */
export default function NamGiang({ ds, onMo }: { ds: LopGiang[]; onMo: (l: LopGiang) => void }) {
  const hn = homNay()
  const cacNam = useMemo(() => cacNamGiang(ds, hn), [ds, hn])
  const [nam, setNam] = useState(hn.slice(0, 4))
  const [chon, setChon] = useState('')
  const [dang, setDang] = useState(false)
  const [loi, setLoi] = useState('')
  const du = useMemo(() => tinhNam(ds, nam, hn), [ds, nam, hn])
  const svg = useMemo(() => veNam(du), [du])
  const g = du.ngay.get(chon)

  const bam = (e: MouseEvent) => setChon((e.target as Element).closest('[data-ngay]')?.getAttribute('data-ngay') ?? '')

  async function xuat(cach: 'tai' | 'chiaSe') {
    setDang(true)
    setLoi('')
    try {
      const b = await xuatPng(svg)
      if (cach === 'chiaSe') await navigator.share({ files: [new File([b], tenTep(nam), { type: 'image/png' })] })
      else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(b)
        a.download = tenTep(nam)
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setLoi('Chưa xuất được ảnh: ' + (e as Error).message)
    } finally {
      setDang(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {cacNam.map((n) => (
          <button key={n} aria-pressed={n === nam} onClick={() => { setNam(n); setChon('') }} className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium sm:py-1.5 ${n === nam ? 'bg-teal-700 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}`}>{n}</button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-primary" disabled={dang} onClick={() => void xuat('tai')}>{dang ? 'Đang vẽ ảnh…' : '⬇ Tải ảnh nét cao'}</button>
        {chiaSeDuoc() && <button className="btn" disabled={dang} onClick={() => void xuat('chiaSe')}>Chia sẻ</button>}
        <span className="text-xs text-slate-500">PNG {RONG * PHONG} × {CAO * PHONG}. Ảnh không có tiền hay tên khách hàng.</span>
      </div>
      {loi && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{loi}</p>}

      <div
        className="overflow-hidden rounded-xl shadow [&_[data-ngay]]:cursor-pointer [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
        role="img"
        aria-label={`Năm ${nam}: ${du.soLop} lớp, ${du.soNgay} ngày lên lớp, ${du.soBuoi} buổi`}
        onClick={bam}
        dangerouslySetInnerHTML={{ __html: svg }}
      />

      {g ? (
        <div className="card !p-3">
          <h3 className="mb-1 font-semibold text-slate-800">{thu(chon)} {ngayVN(chon)} · {g.buoi} buổi{g.sapToi ? ' (sắp dạy)' : ''}</h3>
          {g.lop.map((l) => (
            <button key={l.id} onClick={() => onMo(l)} className="flex min-h-10 w-full items-center gap-2 rounded px-1 text-left text-sm hover:bg-teal-50">
              <span className="w-24 shrink-0 text-slate-500">{l.gioBD && l.gioKT ? `${l.gioBD}–${l.gioKT}` : tenCa(caCuaLop(l))}</span>
              <span className="min-w-0 flex-1 break-words">{tenLop(l)}{l.doiTac && <span className="text-slate-500"> · {l.doiTac}</span>}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-500">Bấm vào chấm màu để xem lớp của ngày đó. Buổi tính theo ca sáng / chiều / tối: dạy cả ngày là 2 buổi, hai lớp trong cùng một ca tính 1 buổi. Không tính lớp huỷ và lịch công việc.</p>
      )}
    </div>
  )
}
