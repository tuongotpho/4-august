// Trang "Hôm nay": gom việc cần để ý từ 4 app (lịch + tiền dạy, thuế, hoá đơn, tương ớt). CHỈ ĐỌC, không ghi gì.
// Cách tính lấy THẲNG từ mã của từng app (apps/<app>) để số ở đây luôn khớp số trong app — đừng chép công thức sang đây.
// Riêng hạn thuế viết lại gọn (kho.ts của Khai thuế kéo theo cả thư viện Excel); tinh.test.ts so kết quả với tinhTongQuan của app.
import { cacNgay, caCuaLop, chuanLop, congNgay, nhiemVuNgay, tenCa, tenLop, thu, type LopGiang } from '../../../antoan/src/lib/model'
import { congNo, sapXepTheoNgay } from '../../../antoan/src/lib/tinh'
import { normalizeDossier } from '../../../hoadon/src/lib/model'
import { STATUS_LABEL, statusOf, totalOf, waitingDays, type StatusKey } from '../../../hoadon/src/lib/status'
import type { Dossier } from '../../../hoadon/src/lib/types'
import { hanNop } from '../../../khaithue/app/src/core/ky'
import { debtByCustomer, predictAll, stockRows } from '../../../tuongot-si/src/logic'
import type { AppData } from '../../../tuongot-si/src/types'

/** gap = quá hạn / phải làm ngay; chuY = nên để ý; thuong = để biết */
export type Muc = 'gap' | 'chuY' | 'thuong'
export interface Dong {
  muc: Muc
  chu: string
  phu?: string
  /** Số liệu canh phải */
  so?: string
}

export const tien = (n: number) => Math.round(n).toLocaleString('vi-VN') + ' đ'

// ---------------- Lịch ----------------

export interface MucLich {
  id: string
  congViec: boolean
  gio: string
  ten: string
  phu: string
  task: { ten: string; xong: boolean }[]
}
export interface NgayLich {
  ngay: string
  muc: MucLich[]
}

export const docLop = (ds: (Partial<LopGiang> & { id: string })[]): LopGiang[] => ds.map(chuanLop)

export function lichNgay(ds: LopGiang[], ngay: string): NgayLich {
  const muc = ds
    .filter((l) => !l.huy && cacNgay(l).includes(ngay))
    .sort((a, b) => a.gioBD.localeCompare(b.gioBD) || sapXepTheoNgay(a, b))
    .map((l) => ({
      id: l.id,
      congViec: l.congViec,
      gio: l.gioBD ? l.gioBD + (l.gioKT ? '–' + l.gioKT : '') : tenCa(caCuaLop(l)),
      ten: tenLop(l),
      phu: [l.congViec ? '' : l.doiTac, l.hinhThuc === 'online' && !l.congViec ? 'Online' : l.diaDiem].filter(Boolean).join(' · '),
      task: nhiemVuNgay(l, ngay).map(({ ten, xong }) => ({ ten, xong })),
    }))
  return { ngay, muc }
}

export const lichHaiNgay = (ds: LopGiang[], homNay: string) => [lichNgay(ds, homNay), lichNgay(ds, congNgay(homNay, 1))]

const TEN_THU: Record<string, string> = { CN: 'Chủ nhật', T2: 'Thứ Hai', T3: 'Thứ Ba', T4: 'Thứ Tư', T5: 'Thứ Năm', T6: 'Thứ Sáu', T7: 'Thứ Bảy' }
export const ngayDayDu = (ngay: string) => `${TEN_THU[thu(ngay)]}, ${ngay.split('-').reverse().join('/')}`

// ---------------- Tiền dạy chưa thu ----------------

export function tienDay(ds: LopGiang[], bayGio: Date): { tong: number; soLop: number; dong: Dong[] } {
  const nhom = congNo(ds, bayGio)
  const dong: Dong[] = nhom.map((n) => {
    const thieu = n.lop.filter((l) => l.chiPhi === null).length
    return {
      muc: thieu ? 'chuY' : 'thuong',
      chu: n.doiTac,
      phu: `${n.lop.length} lớp · lâu nhất ${n.soNgayCho} ngày${thieu ? ` · ${thieu} lớp chưa ghi thù lao` : ''}`,
      so: n.tong ? tien(n.tong) : undefined, // chưa ghi thù lao lớp nào thì để trống, khỏi hiểu nhầm là 0 đ
    }
  })
  return { tong: nhom.reduce((s, n) => s + n.tong, 0), soLop: nhom.reduce((s, n) => s + n.lop.length, 0), dong }
}

// ---------------- Thuế ----------------

export interface ToKhaiGon {
  maTKhai: string
  ky: string
  loaiTKhai: string
  khongChapNhan?: boolean
  ct?: Record<string, number>
}
export interface CongTyThue {
  mst: string
  ten: string
  toKhai: ToKhaiGon[]
}

type Quy = { nam: number; quy: 1 | 2 | 3 | 4 }
const khoa = (k: Quy) => `${k.nam}-Q${k.quy}`
const tenQuy = (k: Quy) => `${k.quy}/${k.nam}`
const sau = (k: Quy): Quy => (k.quy === 4 ? { nam: k.nam + 1, quy: 1 } : { nam: k.nam, quy: (k.quy + 1) as Quy['quy'] })
const conNgay = (han: string, homNay: string) => Math.round((Date.parse(han.split('/').reverse().join('-')) - Date.parse(homNay)) / 86400_000)

/** Quý đã có tờ khai 01/GTGT (mã 842) được chấp nhận — cùng luật với tinhTrangKy của app Khai thuế */
function daCo(ds: ToKhaiGon[], k: string): boolean {
  const cua = ds.filter((t) => t.maTKhai === '842' && t.ky === k && !t.khongChapNhan)
  if (cua.some((t) => t.loaiTKhai === 'B')) return true
  return new Set(cua.filter((t) => t.loaiTKhai === 'C').map((t) => t.ct?.ct43 ?? 0)).size === 1 // nhiều bản lần đầu khác số = chưa rõ bản nào đúng
}

/** Bot Telegram của Khai thuế bắt đầu nhắc từ 10 ngày trước hạn — tô nổi cùng mốc */
const NGAY_NHAC = 10

export function quyThieu(c: CongTyThue, homNay: string): { quaHan: string[]; toi: { quy: Quy; han: string; con: number } | null } {
  const coKy = c.toKhai.filter((t) => t.maTKhai === '842' || t.maTKhai === '864').map((t) => t.ky).filter((k) => /^\d{4}-Q[1-4]$/.test(k)).sort()
  if (!coKy.length) return { quaHan: [], toi: null }
  const nay = `${homNay.slice(0, 4)}-Q${Math.ceil(Number(homNay.slice(5, 7)) / 3)}`
  const quaHan: string[] = []
  let k: Quy = { nam: Number(coKy[0].slice(0, 4)), quy: Number(coKy[0].slice(6)) as Quy['quy'] }
  for (; khoa(k) < nay; k = sau(k)) {
    if (daCo(c.toKhai, khoa(k))) continue
    const han = hanNop(k)
    const con = conNgay(han, homNay)
    if (con >= 0) return { quaHan, toi: { quy: k, han, con } }
    quaHan.push(tenQuy(k))
  }
  const han = hanNop(k) // quý đang chạy: hạn sắp tới sau khi quý kết thúc
  return { quaHan, toi: { quy: k, han, con: conNgay(han, homNay) } }
}

export function thue(ds: CongTyThue[], homNay: string): Dong[] {
  return ds.flatMap((c): Dong[] => {
    const { quaHan, toi } = quyThieu(c, homNay)
    if (!toi) return [{ muc: 'thuong', chu: c.ten, phu: 'Chưa có tờ khai quý nào trong app' }]
    const ra: Dong[] = []
    if (quaHan.length) ra.push({ muc: 'gap', chu: c.ten, phu: `Đã qua hạn mà app chưa có tờ khai GTGT quý ${quaHan.join(', ')}` })
    ra.push({
      muc: toi.con <= NGAY_NHAC ? 'chuY' : 'thuong',
      chu: c.ten,
      phu: `Tờ khai GTGT quý ${tenQuy(toi.quy)} · hạn ${toi.han}`,
      so: toi.con === 0 ? 'Hôm nay' : `còn ${toi.con} ngày`,
    })
    return ra
  })
}

// ---------------- Hoá đơn ----------------

export const docHoSo = (ds: unknown[]): Dossier[] => ds.map((d) => normalizeDossier(d as Dossier))

export function hoaDon(ds: Dossier[], canhBaoSauNgay: number): { soViec: number; dong: Dong[] } {
  const dong: Dong[] = []
  let soViec = 0
  const them = (cua: Dossier[], muc: Muc, chu: string, phu?: string) => {
    if (cua.length) dong.push({ muc, chu, phu, so: `${cua.length} hồ sơ · ${tien(cua.reduce((s, d) => s + totalOf(d), 0))}` })
  }
  for (const k of ['chuaHd', 'choLamHs', 'choNop'] as StatusKey[]) {
    const cua = ds.filter((d) => statusOf(d) === k)
    soViec += cua.length
    them(cua, 'chuY', STATUS_LABEL[k])
  }
  const cho = ds.filter((d) => statusOf(d) === 'choKt')
  const lau = cho.filter((d) => (waitingDays(d) ?? 0) > canhBaoSauNgay)
  soViec += lau.length
  them(lau, 'gap', `Kế toán giữ quá ${canhBaoSauNgay} ngày`, 'Nên hỏi lại kế toán')
  them(cho.filter((d) => !lau.includes(d)), 'thuong', STATUS_LABEL.choKt)
  return { soViec, dong }
}

// ---------------- Tương ớt ----------------

export type DuLieuOt = Pick<AppData, 'customers' | 'products' | 'orders' | 'receipts' | 'stockIns' | 'purchases'>

export function tuongOt(d: DuLieuOt, homNay: string): Dong[] {
  const kho: Dong[] = stockRows(d)
    .filter((r) => !r.product.inactive)
    .map((r) => ({ muc: r.stock <= 0 ? 'gap' : r.low ? 'chuY' : 'thuong', chu: r.product.name, phu: r.stock < 0 ? 'Bán nhiều hơn nhập: sổ thiếu phiếu nhập' : r.stock === 0 ? 'Hết hàng' : r.low ? 'Sắp hết' : undefined, so: `${r.stock} chai` }))
  const no = [...debtByCustomer(d).values()].filter((x) => x > 0)
  if (no.length) kho.push({ muc: 'thuong', chu: 'Khách còn nợ', phu: `${no.length} khách`, so: tien(no.reduce((a, b) => a + b, 0)) })
  const denKy = predictAll(d, homNay).filter((p) => p.status === 'soon' || p.status === 'overdue')
  if (denKy.length) kho.push({ muc: 'thuong', chu: 'Khách tới kỳ mua lại (ước tính)', phu: denKy.map((p) => p.customer.name).join(', ') })
  return kho
}
