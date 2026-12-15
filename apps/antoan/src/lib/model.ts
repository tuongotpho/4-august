// Mô hình dữ liệu dùng chung cho web app, máy chủ (bot Telegram) và script nhập Excel.
// Chỉ theo dõi LỊCH GIẢNG. Ngày lưu dạng 'YYYY-MM-DD', giờ 'HH:mm' (giờ Việt Nam).

export type Buoi = 'sang' | 'chieu' | 'toi' | 'ca_ngay' | 'nhieu_ngay'
export type HinhThuc = 'online' | 'truc_tiep'
export type ThanhToan = 'chua' | 'da'
export type Nguon = 'web' | 'telegram' | 'excel'

export interface LopGiang {
  id: string
  ngay: string // YYYY-MM-DD (ngày đầu nếu học nhiều ngày)
  soNgay: number // 1 = một ngày; 2 = "22-23/2"…
  gioBD: string // 'HH:mm' hoặc '' nếu chưa rõ
  gioKT: string
  buoi: Buoi
  hinhThuc: HinhThuc
  doiTac: string // công ty đối tác gửi lớp (TIEC, ESC…)
  lienHe: string // người liên hệ bên đối tác
  khachHang: string // đơn vị được đào tạo
  diaDiem: string
  noiDung: string // chủ đề / ghi chú công việc
  chiPhi: number | null // thù lao (đồng); null = chưa thỏa thuận
  huy: boolean // lớp bị hủy (giữ lại để tra cứu)
  /** Lịch CÔNG VIỆC CHÍNH (không phải lớp giảng): chỉ để biết ngày bận, không có thù lao, không tính doanh thu / công nợ.
   *  Tên việc ghi ở `noiDung`. Trường thêm 11/2026 — bản ghi cũ không có = false. */
  congViec: boolean
  /** Task làm việc theo từng ngày của lịch công việc. Trường thêm 12/2026 — bản ghi cũ không có = []. */
  nhiemVu: NhiemVu[]
  thanhToan: ThanhToan
  ngayTT: string // ngày nhận tiền, '' nếu chưa
  ghiChu: string
  nguon: Nguon
  tinGoc: string // tin nhắn gốc (Zalo dán sang Telegram) để đối chiếu
  eventId: string // sự kiện trên Google Calendar ('' = chưa đồng bộ)
  canDongBo: boolean // có thay đổi chưa đẩy lên Google Calendar
  taoLuc: number
  suaLuc: number
}

/** Một task trong lịch công việc: thuộc một ngày cụ thể (lịch nhiều ngày thì mỗi ngày một danh sách) */
export interface NhiemVu {
  id: string
  ngay: string // YYYY-MM-DD, nằm trong các ngày của lịch
  ten: string
  xong: boolean
}

export interface CaiDat {
  /** Tên khác -> tên chuẩn của đối tác ("AT green" -> "Green"). Khóa = boDau(tên khác). */
  biDanhDoiTac: Record<string, string>
  /** Đồng bộ Google Calendar qua Apps Script (xem apps-script/Lich.gs) */
  lich: { url: string; khoa: string; bat: boolean }
}

export const CAI_DAT_MAC_DINH: CaiDat = { biDanhDoiTac: {}, lich: { url: '', khoa: '', bat: false } }

export const TEN_BUOI: Record<Buoi, string> = {
  sang: 'Sáng',
  chieu: 'Chiều',
  toi: 'Tối',
  ca_ngay: 'Cả ngày',
  nhieu_ngay: 'Nhiều ngày',
}

export const TEN_HINH_THUC: Record<HinhThuc, string> = { online: 'Online', truc_tiep: 'Trực tiếp' }

export function newId(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 12)
}

export function lopMoi(p: Partial<LopGiang> = {}): LopGiang {
  const bayGio = Date.now()
  const l: LopGiang = {
    id: newId(),
    ngay: homNay(),
    soNgay: 1,
    gioBD: '',
    gioKT: '',
    buoi: 'sang',
    hinhThuc: 'truc_tiep',
    doiTac: '',
    lienHe: '',
    khachHang: '',
    diaDiem: '',
    noiDung: '',
    chiPhi: null,
    huy: false,
    congViec: false,
    nhiemVu: [],
    thanhToan: 'chua',
    ngayTT: '',
    ghiChu: '',
    nguon: 'web',
    tinGoc: '',
    eventId: '',
    canDongBo: true,
    taoLuc: bayGio,
    suaLuc: bayGio,
    ...p,
  }
  if (!p.buoi) l.buoi = doanBuoi(l.gioBD, l.gioKT, l.soNgay)
  return l
}

/** Dữ liệu cũ / thiếu ô -> đủ ô, đúng kiểu */
export function chuanLop(x: Partial<LopGiang> & { id: string }): LopGiang {
  const l = lopMoi({ ...x })
  l.id = x.id
  l.soNgay = Math.max(1, Math.round(Number(x.soNgay) || 1))
  l.chiPhi = x.chiPhi === null || x.chiPhi === undefined || x.chiPhi === ('' as unknown) ? null : Number(x.chiPhi) || 0
  l.canDongBo = !!x.canDongBo
  l.huy = !!x.huy
  l.congViec = !!x.congViec
  l.nhiemVu = chuanNhiemVu(x.nhiemVu)
  return l
}

/** Danh sách task từ dữ liệu (thiếu / hỏng ô -> bỏ qua dòng hỏng) */
export function chuanNhiemVu(x: unknown): NhiemVu[] {
  if (!Array.isArray(x)) return []
  return x
    .filter((v): v is Partial<NhiemVu> => !!v && typeof v === 'object')
    .map((v) => ({ id: String(v.id || newId()), ngay: String(v.ngay ?? ''), ten: String(v.ten ?? '').trim(), xong: !!v.xong }))
    .filter((v) => v.ten && /^\d{4}-\d{2}-\d{2}$/.test(v.ngay))
}

// ---------------- Ngày giờ ----------------

/** Hôm nay theo giờ Việt Nam (máy chủ có thể đặt ở nước ngoài) */
export function homNay(d = new Date()): string {
  return new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10)
}

export function congNgay(ngay: string, n: number): string {
  const d = new Date(ngay + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function soNgayGiua(tu: string, den: string): number {
  return Math.round((Date.parse(den + 'T00:00:00Z') - Date.parse(tu + 'T00:00:00Z')) / 86400_000)
}

/** Thứ trong tuần kiểu Việt Nam: 'CN', 'T2'…'T7' */
export function thu(ngay: string): string {
  const t = new Date(ngay + 'T00:00:00Z').getUTCDay()
  return t === 0 ? 'CN' : `T${t + 1}`
}

/** '2026-03-07' -> '07/03/2026' */
export function ngayVN(ngay: string, coNam = true): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) return ngay || ''
  const [y, m, d] = ngay.split('-')
  return coNam ? `${d}/${m}/${y}` : `${d}/${m}`
}

export function doanBuoi(gioBD: string, gioKT: string, soNgay = 1): Buoi {
  if (soNgay > 1) return 'nhieu_ngay'
  if (!gioBD) return 'sang'
  const bd = phut(gioBD)
  const kt = gioKT ? phut(gioKT) : bd + 180
  if (kt - bd >= 6 * 60) return 'ca_ngay'
  if (bd >= 18 * 60) return 'toi'
  if (bd >= 12 * 60) return 'chieu'
  return 'sang'
}

const phut = (g: string) => {
  const [h, m] = g.split(':').map(Number)
  return h * 60 + (m || 0)
}

/** Giờ mặc định khi chỉ biết buổi */
export const GIO_MAC_DINH: Record<Buoi, [string, string]> = {
  sang: ['08:00', '11:30'],
  chieu: ['13:30', '17:00'],
  toi: ['19:30', '21:30'],
  ca_ngay: ['08:00', '16:30'],
  nhieu_ngay: ['08:00', '16:30'],
}

// ---------------- Ca trong ngày (sáng / chiều / tối) ----------------

export type Ca = 'sang' | 'chieu' | 'toi'
export const DS_CA: Ca[] = ['sang', 'chieu', 'toi']
export const TEN_CA: Record<Ca, string> = { sang: 'Sáng', chieu: 'Chiều', toi: 'Tối' }
/** Khung giờ từng ca (phút trong ngày): sáng tới 12h, chiều 12h–18h, tối từ 18h */
const KHUNG_CA: Record<Ca, [number, number]> = { sang: [0, 12 * 60], chieu: [12 * 60, 18 * 60], toi: [18 * 60, 24 * 60] }
/** Lấn sang ca khác ít hơn chừng này phút thì không tính (vd 07:30–12:15 vẫn chỉ là ca sáng) */
const LAN_TOI_THIEU = 30

/** Lớp / việc chiếm những ca nào trong mỗi ngày diễn ra. Có giờ thì tính theo giờ, không có giờ thì theo ô "Buổi". */
export function caCuaLop(l: Pick<LopGiang, 'gioBD' | 'gioKT' | 'buoi'>): Ca[] {
  if (/^\d{1,2}:\d{2}$/.test(l.gioBD) && /^\d{1,2}:\d{2}$/.test(l.gioKT)) {
    const bd = phut(l.gioBD)
    const kt = phut(l.gioKT)
    if (kt > bd) {
      const ca = DS_CA.filter((c) => Math.min(kt, KHUNG_CA[c][1]) - Math.max(bd, KHUNG_CA[c][0]) >= LAN_TOI_THIEU)
      if (ca.length) return ca
    }
  }
  if (l.buoi === 'ca_ngay' || l.buoi === 'nhieu_ngay') return ['sang', 'chieu']
  if (l.buoi === 'chieu' || l.buoi === 'toi') return [l.buoi]
  return ['sang']
}

/** Tên gọn cho các ca: 'Sáng', 'Cả ngày' (sáng + chiều), 'Chiều + Tối', 'Cả ngày + Tối'… */
export function tenCa(ca: Ca[]): string {
  const co = (c: Ca) => ca.includes(c)
  if (co('sang') && co('chieu')) return co('toi') ? 'Cả ngày + Tối' : 'Cả ngày'
  return DS_CA.filter(co).map((c) => TEN_CA[c]).join(' + ')
}

export type BanCa = 'lop' | 'viec' | null
/** Mỗi ca của một ngày đang bận gì: 'lop' (có lớp giảng — ưu tiên), 'viec' (chỉ công việc), null (trống). Bỏ qua lịch đã huỷ. */
export function caTrongNgay(ds: LopGiang[]): Record<Ca, BanCa> {
  const kq: Record<Ca, BanCa> = { sang: null, chieu: null, toi: null }
  for (const l of ds) {
    if (l.huy) continue
    for (const c of caCuaLop(l)) if (kq[c] !== 'lop') kq[c] = l.congViec ? 'viec' : 'lop'
  }
  return kq
}

// ---------------- Trạng thái tính ra ----------------

/** Ngày cuối của lớp (lớp nhiều ngày) */
export const ngayCuoi = (l: Pick<LopGiang, 'ngay' | 'soNgay'>) => congNgay(l.ngay, l.soNgay - 1)

/** Các ngày diễn ra lớp / việc */
export const cacNgay = (l: Pick<LopGiang, 'ngay' | 'soNgay'>): string[] => Array.from({ length: Math.max(1, l.soNgay) }, (_, i) => congNgay(l.ngay, i))

// ---------------- Task từng ngày của lịch công việc ----------------

/** Task của một ngày (giữ thứ tự nhập) */
export const nhiemVuNgay = (l: Pick<LopGiang, 'nhiemVu'>, ngay: string): NhiemVu[] => (l.nhiemVu ?? []).filter((v) => v.ngay === ngay)

/** Task nằm ngoài các ngày của lịch (lịch bị rút ngắn) — hiện riêng để không bị mất */
export function nhiemVuNgoaiLich(l: Pick<LopGiang, 'ngay' | 'soNgay' | 'nhiemVu'>): NhiemVu[] {
  const ngay = new Set(cacNgay(l))
  return (l.nhiemVu ?? []).filter((v) => !ngay.has(v.ngay))
}

/** Đếm task xong / tổng (cả lịch, hoặc một ngày) */
export function demNhiemVu(l: Pick<LopGiang, 'nhiemVu'>, ngay?: string): { xong: number; tong: number } {
  const ds = ngay ? nhiemVuNgay(l, ngay) : l.nhiemVu ?? []
  return { xong: ds.filter((v) => v.xong).length, tong: ds.length }
}

/** Số ngày còn lại của lịch tính từ `ngay` (gồm cả ngày đó) — tối đa chọn được khi thêm task nhiều ngày */
export const soNgayConLai = (l: Pick<LopGiang, 'ngay' | 'soNgay'>, ngay: string): number => Math.max(1, soNgayGiua(ngay, ngayCuoi(l)) + 1)

/** Thêm task vào một ngày; soNgay > 1 = tự lên task đó cho các ngày sau (không vượt quá ngày cuối của lịch).
 *  Mỗi ngày một task riêng, đánh dấu xong riêng. Tên trống -> không đổi. */
export function themNhiemVu<T extends Pick<LopGiang, 'nhiemVu' | 'ngay' | 'soNgay'>>(l: T, ngay: string, ten: string, soNgay = 1): T {
  const t = ten.normalize('NFC').replace(/\s+/g, ' ').trim()
  if (!t) return l
  const n = Math.max(1, Math.min(Math.round(soNgay) || 1, soNgayConLai(l, ngay)))
  const moi = Array.from({ length: n }, (_, i) => ({ id: newId(), ngay: congNgay(ngay, i), ten: t, xong: false }))
  return { ...l, nhiemVu: [...(l.nhiemVu ?? []), ...moi] }
}

/** Sửa một task theo id (đánh dấu xong, đổi tên) */
export function suaNhiemVu<T extends Pick<LopGiang, 'nhiemVu'>>(l: T, id: string, p: Partial<Omit<NhiemVu, 'id'>>): T {
  return { ...l, nhiemVu: (l.nhiemVu ?? []).map((v) => (v.id === id ? { ...v, ...p } : v)) }
}

export function xoaNhiemVu<T extends Pick<LopGiang, 'nhiemVu'>>(l: T, id: string): T {
  return { ...l, nhiemVu: (l.nhiemVu ?? []).filter((v) => v.id !== id) }
}

/** Đổi ngày bắt đầu của lịch: task dời theo cùng số ngày (task ngày thứ 2 vẫn là ngày thứ 2) */
export function doiNgayLich<T extends Pick<LopGiang, 'ngay' | 'nhiemVu'>>(l: T, ngayMoi: string): T {
  const lech = soNgayGiua(l.ngay, ngayMoi)
  if (!lech) return { ...l, ngay: ngayMoi }
  return { ...l, ngay: ngayMoi, nhiemVu: (l.nhiemVu ?? []).map((v) => ({ ...v, ngay: congNgay(v.ngay, lech) })) }
}

/** Đã giảng = ngày cuối đã qua (hoặc là hôm nay và đã qua giờ kết thúc) và không bị hủy */
export function daGiang(l: LopGiang, bayGio = new Date()): boolean {
  if (l.huy) return false
  const hn = homNay(bayGio)
  const cuoi = ngayCuoi(l)
  if (cuoi < hn) return true
  if (cuoi > hn) return false
  const gioVN = new Date(bayGio.getTime() + 7 * 3600_000).toISOString().slice(11, 16)
  return !!l.gioKT && l.gioKT <= gioVN
}

export type TrangThai = 'huy' | 'cong_viec' | 'sap_toi' | 'cho_tien' | 'thieu_thu_lao' | 'xong'

export function trangThai(l: LopGiang, bayGio = new Date()): TrangThai {
  if (l.huy) return 'huy'
  if (l.congViec) return 'cong_viec'
  if (l.thanhToan === 'da') return 'xong'
  if (!daGiang(l, bayGio)) return 'sap_toi'
  if (l.chiPhi === null) return 'thieu_thu_lao'
  return 'cho_tien'
}

export const TEN_TRANG_THAI: Record<TrangThai, string> = {
  huy: 'Đã hủy',
  cong_viec: 'Lịch công việc',
  sap_toi: 'Sắp giảng',
  cho_tien: 'Chờ thanh toán',
  thieu_thu_lao: 'Thiếu thù lao',
  xong: 'Đã thanh toán',
}

/** Tên hiển thị: lớp giảng = khách hàng; lịch công việc = tên việc */
export function tenLop(l: Pick<LopGiang, 'congViec' | 'khachHang' | 'noiDung'>): string {
  if (l.congViec) return l.noiDung.trim() || l.khachHang.trim() || 'Công việc'
  return l.khachHang.trim() || '(chưa rõ khách hàng)'
}

/** Thù lao tính vào doanh thu: lịch công việc và lớp hủy = 0 */
export const thuLao = (l: LopGiang): number => (l.huy || l.congViec ? 0 : l.chiPhi ?? 0)

// ---------------- Tiền ----------------

export function dinhDangTien(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—'
  return n.toLocaleString('vi-VN')
}

/** '1tr5' / '1.5tr' / '1,500,000' / '1500k' / '2 triệu' -> số đồng; không hiểu -> null */
export function docTien(s: string | number | null | undefined): number | null {
  if (s === null || s === undefined) return null
  if (typeof s === 'number') return Number.isFinite(s) ? Math.round(s) : null
  const t = s.toLowerCase().replace(/\s+/g, '').replace(/đ|vnd|vnđ|đồng/g, '')
  if (!t) return null
  let m = /^(\d+)(?:tr|triệu|trieu|m)(\d{1,3})?$/.exec(t)
  if (m) return Number(m[1]) * 1_000_000 + (m[2] ? Number(m[2].padEnd(3, '0')) * 1000 : 0)
  m = /^(\d+(?:[.,]\d+)?)(?:tr|triệu|trieu|m)$/.exec(t)
  if (m) return Math.round(Number(m[1].replace(',', '.')) * 1_000_000)
  m = /^(\d+(?:[.,]\d+)?)(?:k|nghìn|nghin|ngàn)$/.exec(t)
  if (m) return Math.round(Number(m[1].replace(',', '.')) * 1000)
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) return Number(t.replace(/[.,]/g, ''))
  if (/^\d+$/.test(t)) return Number(t)
  return null
}

// ---------------- Chuẩn hóa tên ----------------

/** Bỏ dấu tiếng Việt để so khớp mềm */
export function boDau(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function chuanDoiTac(ten: string, cd: CaiDat): string {
  const t = ten.normalize('NFC').replace(/\s+/g, ' ').trim()
  return cd.biDanhDoiTac[boDau(t)] ?? t
}

/** Địa điểm: "online"/"Online" -> "Online", "Hà nội" -> "Hà Nội" */
export function chuanDiaDiem(s: string): string {
  const t = s.normalize('NFC').replace(/\s+/g, ' ').trim()
  if (/^online$/i.test(t)) return 'Online'
  return t.replace(/(^|\s)(\p{Ll})/gu, (_m, a: string, b: string) => a + b.toUpperCase())
}
