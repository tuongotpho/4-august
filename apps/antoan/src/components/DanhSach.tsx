import { useMemo, useState } from 'react'
import { luuNhieuLop, taiFile } from '../lib/hooks'
import { useDienThoai } from '../lib/manHinh'
import { chiaNhanTien } from '../lib/tinh'
import BangDuoi from './BangDuoi'
import DanhSachDienThoai from './DanhSachDienThoai'
import { DemTask } from './NhiemVu'
import {
  boDau, caCuaLop, dinhDangTien, homNay, ngayVN, TEN_BUOI, TEN_HINH_THUC, TEN_TRANG_THAI, tenCa, tenLop, thu, thuLao, trangThai, type LopGiang, type TrangThai,
} from '../lib/model'
import { NhanTrangThai } from './TheLop'

/** Đối tác bỏ trống: trang Tổng hợp gom dưới tên này */
export const CHUA_RO = '(chưa rõ)'

/** Nút lọc trạng thái trên điện thoại: việc cần làm xếp trước */
const TT_DIEN_THOAI: (TrangThai | '')[] = ['', 'sap_toi', 'cho_tien', 'thieu_thu_lao', 'cong_viec', 'xong', 'huy']

export interface LocBanDau {
  nam: string
  doiTac?: string
  lienHe?: string
  tim?: string
}

export default function DanhSach({ ds, onMo, locBanDau }: { ds: LopGiang[]; onMo: (l: LopGiang) => void; locBanDau?: LocBanDau }) {
  const cacNam = useMemo(() => [...new Set(ds.map((l) => l.ngay.slice(0, 4)))].sort().reverse(), [ds])
  const [nam, setNam] = useState(locBanDau?.nam ?? homNay().slice(0, 4))
  const [doiTac, setDoiTac] = useState(locBanDau?.doiTac ?? '')
  const [lienHe, setLienHe] = useState(locBanDau?.lienHe ?? '')
  const [tt, setTt] = useState<TrangThai | ''>('')
  const [tim, setTim] = useState(locBanDau?.tim ?? '')
  const [chon, setChon] = useState<Set<string>>(new Set())
  const [ngayTT, setNgayTT] = useState(homNay())
  const dienThoai = useDienThoai()
  const [moLoc, setMoLoc] = useState(false)
  const [dangChon, setDangChon] = useState(false)

  const cacDoiTac = useMemo(() => {
    const d = [...new Set(ds.map((l) => l.doiTac).filter(Boolean))].sort()
    return ds.some((l) => !l.doiTac) ? [...d, CHUA_RO] : d
  }, [ds])
  const cacLienHe = useMemo(() => {
    const d = [...new Set(ds.map((l) => l.lienHe.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'))
    return ds.some((l) => !l.lienHe.trim()) ? [...d, CHUA_RO] : d
  }, [ds])
  const loc = useMemo(() => {
    const k = boDau(tim)
    return ds
      .filter((l) => !nam || l.ngay.startsWith(nam))
      .filter((l) => !doiTac || (doiTac === CHUA_RO ? !l.doiTac : l.doiTac === doiTac))
      .filter((l) => !lienHe || (lienHe === CHUA_RO ? !l.lienHe.trim() : l.lienHe.trim() === lienHe))
      .filter((l) => !tt || trangThai(l) === tt)
      .filter((l) => !k || boDau([l.khachHang, l.lienHe, l.doiTac, l.diaDiem, l.noiDung, l.ghiChu].join(' ')).includes(k))
      .slice()
      .reverse()
  }, [ds, nam, doiTac, lienHe, tt, tim])

  const tong = loc.reduce((s, l) => s + thuLao(l), 0)
  const soViec = loc.filter((l) => l.congViec).length
  const daChon = loc.filter((l) => chon.has(l.id))
  const tatCaChon = loc.length > 0 && daChon.length === loc.length

  async function danhDauDaTT() {
    const { co: can, thieu } = chiaNhanTien(daChon)
    if (!can.length) {
      if (thieu.length) alert('Các lớp này chưa ghi thù lao — mở từng lớp để nhập trước.')
      return
    }
    const boQua = thieu.length ? `\n\nBỏ qua ${thieu.length} lớp chưa ghi thù lao (nhập tiền trước rồi đánh dấu sau): ${thieu.slice(0, 5).map(tenLop).join(', ')}${thieu.length > 5 ? '…' : ''}` : ''
    if (!confirm(`Đánh dấu ĐÃ NHẬN TIỀN ${can.length} lớp (${dinhDangTien(can.reduce((s, l) => s + (l.chiPhi ?? 0), 0))} đ), ngày nhận ${ngayVN(ngayTT)}?${boQua}`)) return
    await luuNhieuLop(can.map((l) => ({ ...l, thanhToan: 'da', ngayTT })))
    thoiChon()
  }

  const doiChon = (id: string) => setChon((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  function thoiChon() {
    setChon(new Set())
    setDangChon(false)
  }

  function xuatCsv() {
    const o = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`
    const dong = [
      ['Ngày', 'Loại', 'Thứ', 'Số ngày', 'Giờ bắt đầu', 'Giờ kết thúc', 'Buổi', 'Hình thức', 'Đối tác', 'Người liên hệ', 'Khách hàng', 'Địa điểm', 'Nội dung', 'Thù lao', 'Trạng thái', 'Ngày thanh toán', 'Ghi chú'],
      ...loc.map((l) => [
        ngayVN(l.ngay), l.congViec ? 'Công việc' : 'Lớp giảng', thu(l.ngay), l.soNgay, l.gioBD, l.gioKT, TEN_BUOI[l.buoi], TEN_HINH_THUC[l.hinhThuc], l.doiTac, l.lienHe, l.khachHang,
        l.diaDiem, l.noiDung, l.congViec ? '' : l.chiPhi ?? '', TEN_TRANG_THAI[trangThai(l)], ngayVN(l.ngayTT), l.ghiChu,
      ]),
    ]
    // BOM để Excel mở đúng tiếng Việt
    taiFile('﻿' + dong.map((d) => d.map(o).join(',')).join('\r\n'), `lich-${nam || 'tat-ca'}.csv`, 'text/csv;charset=utf-8')
  }

  const tomTat = `${loc.length - soViec} lớp${soViec > 0 ? ` · ${soViec} việc` : ''}`

  if (dienThoai) {
    const soLoc = [doiTac, lienHe].filter(Boolean).length
    const nhan = chiaNhanTien(daChon)
    return (
      <div className={`space-y-3 ${dangChon ? 'pb-32' : ''}`}>
        <div className="flex gap-2">
          <input type="search" className="inp min-w-0 flex-1" value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Tìm khách hàng, liên hệ…" aria-label="Tìm" />
          <button className={`btn shrink-0 ${soLoc ? '!border-teal-700 !text-teal-700' : ''}`} onClick={() => setMoLoc(true)}>
            {nam || 'Mọi năm'} · Lọc{soLoc > 0 && ` (${soLoc})`}
          </button>
        </div>
        <div className="no-scrollbar -mx-2 flex gap-1.5 overflow-x-auto px-2">
          {TT_DIEN_THOAI.map((k) => (
            <button key={k} onClick={() => setTt(k)} aria-pressed={tt === k} className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm ${tt === k ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700'}`}>{k ? TEN_TRANG_THAI[k] : 'Tất cả'}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 px-1">
          <p className="min-w-0 flex-1 text-sm text-slate-600">{tomTat} · <b className="tabular-nums text-slate-800">{dinhDangTien(tong)} đ</b></p>
          {loc.length > 0 && <button className="btn shrink-0" onClick={() => (dangChon ? thoiChon() : setDangChon(true))}>{dangChon ? 'Thôi chọn' : 'Chọn'}</button>}
        </div>

        <DanhSachDienThoai ds={loc} onMo={onMo} dangChon={dangChon} chon={chon} onChon={doiChon} />

        {dangChon && (
          <div className="fixed inset-x-0 bottom-0 z-30 space-y-2 border-t border-slate-200 bg-white px-3 pt-3 shadow-[0_-4px_12px_rgb(0_0_0/0.08)]" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span><b>Đã chọn {daChon.length}</b> · {dinhDangTien(daChon.reduce((s, l) => s + thuLao(l), 0))} đ</span>
              <button className="min-h-10 px-2 font-medium text-teal-700" onClick={() => setChon(tatCaChon ? new Set() : new Set(loc.map((l) => l.id)))}>{tatCaChon ? 'Bỏ hết' : 'Chọn hết'}</button>
            </div>
            {nhan.thieu.length > 0 && <p className="rounded bg-red-50 px-2 py-1 text-xs text-red-700">{nhan.thieu.length} lớp chưa ghi thù lao sẽ bị bỏ qua — mở lớp để nhập tiền trước.</p>}
            <label className="flex items-center justify-between gap-2 text-sm">Ngày nhận tiền <input type="date" className="inp !w-44" value={ngayTT} onChange={(e) => setNgayTT(e.target.value)} /></label>
            <div className="flex gap-2">
              <button className="btn !py-2.5" onClick={thoiChon}>Huỷ</button>
              <button className="btn-primary flex-1 !py-2.5" disabled={!nhan.co.length} onClick={() => void danhDauDaTT()}>✓ Đã nhận tiền{nhan.co.length > 0 && ` (${nhan.co.length} lớp)`}</button>
            </div>
          </div>
        )}

        {moLoc && (
          <BangDuoi tieuDe="Lọc danh sách" onDong={() => setMoLoc(false)}>
            <div className="space-y-3">
              <label className="block">
                <span className="lbl">Năm</span>
                <select className="inp" value={nam} onChange={(e) => setNam(e.target.value)}>
                  <option value="">Tất cả</option>
                  {[...new Set([...(nam ? [nam] : []), ...cacNam])].sort().reverse().map((n) => <option key={n}>{n}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="lbl">Đối tác</span>
                <select className="inp" value={doiTac} onChange={(e) => setDoiTac(e.target.value)}>
                  <option value="">Tất cả</option>
                  {cacDoiTac.map((n) => <option key={n}>{n}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="lbl">Người liên hệ</span>
                <select className="inp" value={lienHe} onChange={(e) => setLienHe(e.target.value)}>
                  <option value="">Tất cả</option>
                  {cacLienHe.map((n) => <option key={n}>{n}</option>)}
                </select>
              </label>
              <div className="flex gap-2">
                <button className="btn flex-1 !py-2.5" onClick={() => { setNam(homNay().slice(0, 4)); setDoiTac(''); setLienHe('') }}>Xoá lọc</button>
                <button className="btn-primary flex-1 !py-2.5" onClick={() => setMoLoc(false)}>Xem {tomTat}</button>
              </div>
              <button className="btn w-full !py-2.5" onClick={xuatCsv}>⬇ Xuất Excel (CSV) theo bộ lọc</button>
            </div>
          </BangDuoi>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="card flex flex-wrap items-end gap-2 !p-3">
        <label>
          <span className="lbl">Năm</span>
          <select className="inp" value={nam} onChange={(e) => setNam(e.target.value)}>
            <option value="">Tất cả</option>
            {cacNam.map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label>
          <span className="lbl">Đối tác</span>
          <select className="inp" value={doiTac} onChange={(e) => setDoiTac(e.target.value)}>
            <option value="">Tất cả</option>
            {cacDoiTac.map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label>
          <span className="lbl">Người liên hệ</span>
          <select className="inp" value={lienHe} onChange={(e) => setLienHe(e.target.value)}>
            <option value="">Tất cả</option>
            {cacLienHe.map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label>
          <span className="lbl">Trạng thái</span>
          <select className="inp" value={tt} onChange={(e) => setTt(e.target.value as TrangThai | '')}>
            <option value="">Tất cả</option>
            {Object.entries(TEN_TRANG_THAI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="min-w-48 flex-1">
          <span className="lbl">Tìm</span>
          <input className="inp" value={tim} onChange={(e) => setTim(e.target.value)} placeholder="khách hàng, liên hệ, địa điểm…" />
        </label>
        <button className="btn" onClick={xuatCsv}>⬇ Xuất Excel (CSV)</button>
      </div>

      {daChon.length > 0 && (
        <div className="card flex flex-wrap items-center gap-2 !bg-teal-50 !p-2 text-sm">
          <b>Đã chọn {daChon.length} mục</b> · {dinhDangTien(daChon.reduce((s, l) => s + thuLao(l), 0))} đ
          <span className="ml-2">Ngày nhận tiền</span>
          <input type="date" className="inp !w-40" value={ngayTT} onChange={(e) => setNgayTT(e.target.value)} />
          <button className="btn-primary" onClick={() => void danhDauDaTT()}>✓ Đánh dấu đã nhận tiền</button>
          <button className="btn" onClick={() => setChon(new Set())}>Bỏ chọn</button>
        </div>
      )}

      <div className="card overflow-x-auto !p-0">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="w-8 p-2">
                <input type="checkbox" checked={tatCaChon} onChange={() => setChon(tatCaChon ? new Set() : new Set(loc.map((l) => l.id)))} />
              </th>
              <th className="p-2">Ngày</th>
              <th className="p-2">Khách hàng</th>
              <th className="p-2">Đối tác · Liên hệ</th>
              <th className="p-2">Giờ / Hình thức</th>
              <th className="p-2 text-right">Thù lao</th>
              <th className="p-2">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {loc.map((l) => (
              <tr key={l.id} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50" onClick={() => onMo(l)}>
                <td className="p-2" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={chon.has(l.id)}
                    onChange={() => doiChon(l.id)}
                  />
                </td>
                <td className="whitespace-nowrap p-2">
                  <span className="text-slate-400">{thu(l.ngay)} </span>{ngayVN(l.ngay)}
                  {l.soNgay > 1 && <span className="text-xs text-slate-500"> ({l.soNgay} ngày)</span>}
                </td>
                <td className="p-2">
                  <span className="font-medium text-slate-800">{l.congViec && '💼 '}{tenLop(l)}</span>{l.congViec && <DemTask l={l} className="ml-1.5" />}
                  {l.diaDiem && <span className="block text-xs text-slate-500">{l.diaDiem}</span>}
                </td>
                <td className="p-2 text-slate-600">{[l.doiTac, l.lienHe].filter(Boolean).join(' · ')}</td>
                <td className="whitespace-nowrap p-2 text-slate-600">
                  {l.gioBD ? `${l.gioBD}–${l.gioKT}` : TEN_BUOI[l.buoi]}
                  <span className="block text-xs font-medium text-teal-700">{tenCa(caCuaLop(l))}</span>
                  {l.hinhThuc === 'online' && <span className="ml-1 text-xs text-sky-700">online</span>}
                </td>
                <td className="whitespace-nowrap p-2 text-right">{l.congViec ? '' : dinhDangTien(l.chiPhi)}</td>
                <td className="p-2"><NhanTrangThai l={l} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200 bg-slate-50 text-sm font-medium">
              <td className="p-2" colSpan={5}>{loc.length - soViec} lớp{soViec > 0 && ` · ${soViec} lịch công việc (không tính tiền)`}</td>
              <td className="p-2 text-right">{dinhDangTien(tong)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
