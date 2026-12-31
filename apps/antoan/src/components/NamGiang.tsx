import { useCallback, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useManRong } from '../lib/manHinh'
import { cacNgay, dinhDangTien, homNay, ngayVN, thu, type LopGiang } from '../lib/model'
import { cacNamGiang, CAO, chiLuoi, LUOI, PHONG, RONG, tinhNam, veNam, xuatPng } from '../lib/namGiang'
import BangDuoi from './BangDuoi'
import { TheLopNgay } from './LichThang'
import XemAnh from './XemAnh'

const KHOA_TIEN = 'atld-nam-giang-an-tien'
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
  const [hienTien, setHienTien] = useState(() => localStorage.getItem(KHOA_TIEN) !== '1')
  const [dang, setDang] = useState(false)
  const [loi, setLoi] = useState('')
  const du = useMemo(() => tinhNam(ds, nam, hn), [ds, nam, hn])
  const svg = useMemo(() => veNam(du, hienTien), [du, hienTien])
  const rong = useManRong()
  // Khoảng từ mép trên trang tới khung (menu có thể xuống 2 dòng) + lề dưới, để cả khung vừa một màn hình
  const khung = useRef<HTMLDivElement>(null)
  const [tru, setTru] = useState(84)
  useLayoutEffect(() => {
    const do_ = () => khung.current && setTru(Math.round(khung.current.getBoundingClientRect().top + scrollY) + 22)
    do_()
    addEventListener('resize', do_)
    return () => removeEventListener('resize', do_)
  }, [rong])
  // Máy tính: khung bên cạnh luôn có một ngày (mặc định hôm nay); điện thoại: chỉ mở bảng khi đã bấm
  const ngay = chon || (rong && nam === hn.slice(0, 4) ? hn : '')
  const g = du.ngay.get(ngay)
  const lich = useMemo(() => (ngay ? ds.filter((l) => cacNgay(l).includes(ngay)).sort((a, b) => a.gioBD.localeCompare(b.gioBD)) : []), [ds, ngay])

  // Bấm một ngày (cả ngày trống) → lịch chi tiết ngày đó; bấm phần khác của ảnh (tiêu đề, chú thích) → mở ảnh toàn màn hình
  const [xem, setXem] = useState(false)
  const dongXem = useCallback(() => setXem(false), [])
  const dongNgay = useCallback(() => setChon(''), [])
  const bam = (e: MouseEvent) => {
    const el = e.target as Element
    const n = el.closest('[data-o]')?.getAttribute('data-o')
    if (n) setChon(n)
    else if (!el.closest('[data-luoi]')) setXem(true)
  }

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

  const tieuDeNgay = ngay && `${thu(ngay)} ${ngayVN(ngay)}${g ? ` · ${g.buoi} buổi${g.sapToi ? ' (sắp dạy)' : ''}` : ''}`
  const chiTiet = lich.length ? (
    <div className="space-y-2">
      {lich.map((l) => <TheLopNgay key={l.id} l={l} ngay={ngay} onMo={(x) => { if (!rong) setChon(''); onMo(x) }} />)}
    </div>
  ) : (
    <p className="text-sm text-slate-500">Trống lịch.</p>
  )

  const chonNam = (
    <div className="no-scrollbar flex gap-1.5 overflow-x-auto lg:flex-wrap">
      {cacNam.map((n) => (
        <button key={n} aria-pressed={n === nam} onClick={() => { setNam(n); setChon('') }} className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium sm:py-1.5 lg:px-2.5 lg:py-1 ${n === nam ? 'bg-teal-700 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}`}>{n}</button>
      ))}
    </div>
  )
  const nut = (
    <div className="flex flex-wrap items-center gap-2">
      <button className="btn-primary" title={`PNG ${RONG * PHONG} × ${CAO * PHONG}, không có tên khách hàng, đối tác`} disabled={dang} onClick={() => void xuat('tai')}>{dang ? 'Đang vẽ ảnh…' : '⬇ Tải ảnh nét cao'}</button>
      <button className="btn" onClick={() => setXem(true)}>🔍 Xem lớn</button>
      {chiaSeDuoc() && <button className="btn" disabled={dang} onClick={() => void xuat('chiaSe')}>Chia sẻ</button>}
    </div>
  )
  const oTien = (
    <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-slate-700 lg:min-h-0 lg:text-xs">
      <input type="checkbox" className="h-4 w-4 accent-teal-700" checked={hienTien} onChange={(e) => { setHienTien(e.target.checked); localStorage.setItem(KHOA_TIEN, e.target.checked ? '0' : '1') }} />
      Hiện thù lao trong ảnh (bỏ tick trước khi đăng lên mạng)
    </label>
  )
  const thieu = du.thieuTien > 0 && <span className="text-amber-700"> · {du.thieuTien} lớp chưa ghi thù lao</span>
  const baoLoi = loi && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{loi}</p>
  const anh = (
    <div
      className="cursor-zoom-in overflow-hidden rounded-xl shadow [&_[data-luoi]]:cursor-default [&_[data-o]]:cursor-pointer [&_[data-o]:hover]:fill-teal-700/15 [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
      role="img"
      aria-label={`Năm ${nam}: ${du.soLop} lớp, ${du.soNgay} ngày lên lớp, ${du.soBuoi} buổi`}
      onClick={bam}
      dangerouslySetInnerHTML={{ __html: rong ? chiLuoi(svg) : svg }}
    />
  )
  // Khoanh ngày đang xem; chỉ trên trang, không vào ảnh xuất
  const khoanh = ngay && <style>{`[role=img] [data-o="${ngay}"]{fill:rgb(15 118 110 / .14);stroke:#0f766e;stroke-width:2}`}</style>
  const xemLon = xem && <XemAnh svg={svg} ten={`Năm giảng ${nam}`} onDong={dongXem} />

  if (rong)
    return (
      // Cả lịch năm + chi tiết ngày vừa một màn hình; chi tiết dài thì cuộn trong khung
      <div ref={khung} className="flex items-start justify-center gap-4" style={{ height: `calc(100dvh - ${tru}px)` }}>
        {khoanh}
        <div className="min-w-0 flex-1" style={{ maxWidth: `calc((100dvh - ${tru}px) * ${LUOI.rong / LUOI.cao})` }}>{anh}</div>
        <aside className="flex h-full w-80 shrink-0 flex-col gap-2.5 xl:w-96">
          {chonNam}
          <div className="grid grid-cols-3 gap-2 text-sm">
            {([[du.soLop, 'lớp'], [du.soNgay, 'ngày lên lớp'], [du.soBuoi, 'buổi']] as const).map(([v, ten]) => (
              <div key={ten} className="rounded-md bg-white px-2 py-1 shadow-sm"><b className="text-lg text-slate-800">{v}</b> <span className="block text-xs text-slate-500">{ten}</span></div>
            ))}
          </div>
          <p className="text-sm text-slate-700">Tổng thù lao: <b>{dinhDangTien(du.tien)} đ</b>{thieu}</p>
          <div className="card flex min-h-0 flex-1 flex-col !p-3">
            <h3 className="mb-2 font-semibold text-slate-800">{tieuDeNgay || 'Lịch chi tiết'}</h3>
            <div className="min-h-0 flex-1 overflow-y-auto">{ngay ? chiTiet : <p className="text-sm text-slate-500">Bấm vào một ngày trên lịch năm để xem chi tiết.</p>}</div>
          </div>
          {nut}
          {oTien}
          {baoLoi}
        </aside>
        {xemLon}
      </div>
    )

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      {chonNam}
      {nut}
      <div>
        <p className="text-sm text-slate-700">Tổng thù lao {nam}: <b>{dinhDangTien(du.tien)} đ</b>{thieu}</p>
        {oTien}
      </div>
      {baoLoi}
      {anh}
      {khoanh}
      <p className="text-xs text-slate-500">Bấm vào một ngày để xem lịch chi tiết. Buổi tính theo ca sáng / chiều / tối: dạy cả ngày là 2 buổi, hai lớp trong cùng một ca tính 1 buổi. Không tính lớp huỷ và lịch công việc.</p>
      {chon && <BangDuoi tieuDe={tieuDeNgay} onDong={dongNgay}>{chiTiet}</BangDuoi>}
      {xemLon}
    </div>
  )
}
