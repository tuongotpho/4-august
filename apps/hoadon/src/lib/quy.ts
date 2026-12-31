import { daysBetween } from './dates.js'
import { firstInvoiceDate, statusOf, totalOf } from './status.js'
import type { Dossier } from './types.js'

/**
 * Hạch toán hồ sơ đã được kế toán thanh toán thành KHOẢN THU bên app Quỹ phòng (database "quyphong").
 * Mối nối chỉ nằm ở khoản thu: ô `hoaDon` = { mã hồ sơ: tổng tiền HĐ lúc hạch toán }.
 * Xóa khoản thu bên quỹ -> hồ sơ tự trở lại "chưa vào quỹ". Một khoản thu gắn được nhiều hồ sơ (kế toán trả gộp).
 */

/** Giao dịch bên Quỹ phòng (apps/quyphong/webapp/src/lib/types.ts) — chỉ khai các ô dùng ở đây. */
export interface KhoanThu {
  id: string
  loai: 'thu'
  ngay: string | null
  soTien: number | null
  noiDung: string
  doiTuong: string
  ghiChu: string
  daHoan: boolean
  hinhThuc: 'TM' | 'CK' | ''
  nhom: string
  hoaDon?: Record<string, number>
}

export const NHOM_THU_HD = 'Thanh toán hóa đơn'
const NHOM_THU_UNG = 'Ứng, vay' // tiền người khác ứng cho phòng — không phải kế toán trả hóa đơn

export type BanDoQuy = Map<string, KhoanThu>

/** Mã cố định theo hồ sơ: bấm hai lần / hai máy cũng không ra hai khoản thu. */
export const maKhoanThu = (hoSoId: string) => `hd-${hoSoId}`

/** Mã hồ sơ -> khoản thu đang gắn. */
export function banDoQuy(ds: KhoanThu[]): BanDoQuy {
  const m: BanDoQuy = new Map()
  for (const k of ds) for (const id of Object.keys(k.hoaDon ?? {})) m.set(id, k)
  return m
}

export const canHachToan = (d: Dossier, quy: BanDoQuy) => statusOf(d) === 'daTt' && !d.khongVaoQuy && !quy.has(d.id)

/** Đã đánh dấu "không cần hạch toán" (đã gắn khoản thu thì khoản thu thắng). */
export const boQuaQuy = (d: Dossier, quy: BanDoQuy) => statusOf(d) === 'daTt' && !!d.khongVaoQuy && !quy.has(d.id)

/** Hồ sơ đã vào quỹ mà nay khác lúc hạch toán -> câu báo; khớp -> ''. */
export function lechQuy(d: Dossier, quy: BanDoQuy, tatCa: Dossier[]): string {
  const k = quy.get(d.id)
  if (!k) return ''
  if (statusOf(d) !== 'daTt') return 'Đã vào quỹ nhưng hồ sơ không còn ở trạng thái đã thanh toán'
  const luc = k.hoaDon![d.id]
  if (luc === totalOf(d)) return ''
  // Đã sửa khoản thu bên quỹ cho bằng tổng các hồ sơ gắn vào thì coi như khớp
  const gan = tatCa.filter((x) => k.hoaDon![x.id] != null)
  if (k.soTien === gan.reduce((a, x) => a + totalOf(x), 0)) return ''
  return 'Tổng tiền hóa đơn đã đổi sau khi vào quỹ'
}

/** Khoản thu điền sẵn cho một hồ sơ. */
export function khoanThuMoi(d: Dossier): KhoanThu {
  const so = d.invoices.map((i) => i.soHd).filter(Boolean).join(', ')
  const viec = d.noiDung.trim() || d.invoices[0]?.tenNguoiBan || ''
  return {
    id: maKhoanThu(d.id),
    loai: 'thu',
    ngay: d.ngayKeToanTt || null,
    soTien: totalOf(d),
    noiDung: [`Thanh toán HĐ${so && ' ' + so}`, viec].filter(Boolean).join(' - '),
    doiTuong: d.nguoiDeNghi.trim(),
    ghiChu: '',
    daHoan: false,
    hinhThuc: d.hinhThucTt === 'Tiền mặt' ? 'TM' : 'CK',
    nhom: NHOM_THU_HD,
  }
}

const lechNgay = (d: Dossier, k: KhoanThu) => Math.abs(daysBetween(d.ngayKeToanTt || firstInvoiceDate(d), k.ngay ?? '') ?? Infinity)
const lechTien = (d: Dossier, k: KhoanThu) => Math.abs((k.soTien ?? 0) - totalOf(d))

/** Khoản thu nhập tay có vẻ là của hồ sơ này: tiền lệch không quá 0,5% (ít nhất 1.000 đ), ngày cách không quá 45 ngày. */
const giong = (d: Dossier, k: KhoanThu) =>
  k.nhom !== NHOM_THU_UNG && !Object.keys(k.hoaDon ?? {}).length && lechTien(d, k) <= Math.max(1000, totalOf(d) * 0.005) && lechNgay(d, k) <= 45

/** Gợi ý gắn cho từng hồ sơ; mỗi khoản thu chỉ gợi ý cho một hồ sơ (cặp giống nhất được trước). */
export function goiYGan(ds: Dossier[], khoan: KhoanThu[]): Map<string, KhoanThu> {
  const cap = ds.flatMap((d) => khoan.filter((k) => totalOf(d) > 0 && giong(d, k)).map((k) => ({ d, k })))
  cap.sort((a, b) => lechTien(a.d, a.k) - lechTien(b.d, b.k) || lechNgay(a.d, a.k) - lechNgay(b.d, b.k))
  const m = new Map<string, KhoanThu>()
  const daDung = new Set<string>()
  for (const { d, k } of cap) {
    if (m.has(d.id) || daDung.has(k.id)) continue
    m.set(d.id, k)
    daDung.add(k.id)
  }
  return m
}

/** Các khoản thu chọn được để gắn: giống tiền trước, rồi các khoản nhóm "Thanh toán hóa đơn" trong 60 ngày (kể cả đã gắn hồ sơ khác — trả gộp). */
export function khoanGanDuoc(d: Dossier, khoan: KhoanThu[]): KhoanThu[] {
  return khoan
    .filter((k) => giong(d, k) || (k.nhom === NHOM_THU_HD && lechNgay(d, k) <= 60))
    .sort((a, b) => Number(giong(d, b)) - Number(giong(d, a)) || lechNgay(d, a) - lechNgay(d, b))
}

/** Một việc ghi sang quỹ: tạo khoản thu mới, hoặc gắn hồ sơ vào khoản thu có sẵn. */
export type ViecQuy = { hoSo: string; tongTien: number } & ({ moi: KhoanThu } | { ganVao: string })
