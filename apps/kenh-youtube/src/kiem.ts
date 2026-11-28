// Kiểm dữ liệu máy đẩy lên trước khi lưu (máy chủ dùng). Sai kiểu là từ chối cả gói, không lưu nửa vời.
import type { DuLieuKenh, MocLichSu, VideoKenh } from './kieu'
import { ngayVN } from './lich'

/** Kênh còn video gia đình cũ (riêng tư): chỉ nhận video tải lên từ 01/11/2026 giờ VN */
export const MOC_VIDEO = Date.parse('2026-11-01T00:00:00+07:00')
export const TOI_DA_BYTE = 4_000_000

const laChu = (x: unknown): x is string => typeof x === 'string'
const laSo = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const soHoacNull = (x: unknown) => x === null || laSo(x)
const chuHoacNull = (x: unknown) => x === null || laChu(x)
const laMang = Array.isArray

function loi(msg: string): never {
  throw new Error('Dữ liệu sai: ' + msg)
}

function kiemVideo(v: Record<string, unknown>, i: number): VideoKenh {
  const o = `video[${i}]`
  if (!laChu(v.id) || !laChu(v.tieuDe)) loi(`${o} thiếu id / tiêu đề`)
  if (!['public', 'private', 'unlisted'].includes(v.trangThai as string)) loi(`${o}.trangThai`)
  if (!laChu(v.taiLen) || Number.isNaN(Date.parse(v.taiLen))) loi(`${o}.taiLen`)
  if (!laChu(v.gioDang) || Number.isNaN(Date.parse(v.gioDang))) loi(`${o}.gioDang`)
  if (typeof v.henGio !== 'boolean') loi(`${o}.henGio`)
  for (const k of ['luotXem', 'thich', 'binhLuan']) if (!laSo(v[k])) loi(`${o}.${k}`)
  for (const k of ['thoiLuongGiay', 'phutXem', 'tbGiay', 'phanTramXem', 'dangKyMoi']) if (!soHoacNull(v[k])) loi(`${o}.${k}`)
  if (!chuHoacNull(v.thuMuc)) loi(`${o}.thuMuc`)
  return v as unknown as VideoKenh
}

/** Trả dữ liệu đã kiểm, bỏ mọi video tải lên trước 01/11/2026 (chặn lần hai, máy đã lọc một lần) */
export function kiemDuLieu(x: unknown): DuLieuKenh {
  if (!x || typeof x !== 'object') loi('không phải đối tượng JSON')
  const d = x as Record<string, unknown>
  if (d.phienBan !== 1) loi('phienBan phải là 1')
  if (!laChu(d.taoLuc) || Number.isNaN(Date.parse(d.taoLuc))) loi('taoLuc')
  const k = d.kenh as Record<string, unknown> | undefined
  if (!k || !laChu(k.ten) || !soHoacNull(k.dangKy) || !laSo(k.luotXemKenh) || !laSo(k.soVideoCongKhai)) loi('kenh')
  for (const m of ['video', 'deTai', 'sanXuat', 'baoCao', 'ghiChu']) if (!laMang(d[m])) loi(`${m} phải là danh sách`)
  if (d.phanTich !== null && (typeof d.phanTich !== 'object' || !laMang((d.phanTich as Record<string, unknown>).nguonXem))) loi('phanTich')
  const video = (d.video as Record<string, unknown>[]).map(kiemVideo).filter((v) => Date.parse(v.taiLen) >= MOC_VIDEO)
  for (const [i, t] of (d.deTai as Record<string, unknown>[]).entries())
    if (!laSo(t.so) || !laChu(t.tieuDe) || !['xong', 'dang', 'cho'].includes(t.trangThai as string)) loi(`deTai[${i}]`)
  for (const [i, s] of (d.sanXuat as Record<string, unknown>[]).entries()) if (!laChu(s.thuMuc) || !laSo(s.so)) loi(`sanXuat[${i}]`)
  for (const [i, b] of (d.baoCao as Record<string, unknown>[]).entries()) if (!laChu(b.so) || !laChu(b.ten) || !laChu(b.noiDung)) loi(`baoCao[${i}]`)
  const id = new Set(video.map((v) => v.id))
  // Thư mục sản xuất chỉ giữ liên kết tới video còn lại sau khi lọc
  const sanXuat = (d.sanXuat as DuLieuKenh['sanXuat']).map((s) => (s.videoId && !id.has(s.videoId) ? { ...s, videoId: null, trangThaiYT: null, gioDang: null } : s))
  return { ...(d as unknown as DuLieuKenh), video, sanXuat }
}

/** Ghi/thay mốc của ngày (giờ VN) lúc tạo dữ liệu; giữ tối đa 400 ngày gần nhất, xếp tăng dần */
export function themMoc(lichSu: MocLichSu[], d: DuLieuKenh): MocLichSu[] {
  const moc: MocLichSu = {
    ngay: ngayVN(d.taoLuc),
    dangKy: d.kenh.dangKy,
    luotXem: d.video.reduce((s, v) => s + v.luotXem, 0),
    phutXem: d.video.reduce((s, v) => s + (v.phutXem ?? 0), 0),
    soVideo: d.video.filter((v) => v.trangThai === 'public').length,
  }
  return [...lichSu.filter((m) => m.ngay !== moc.ngay), moc].sort((a, b) => a.ngay.localeCompare(b.ngay)).slice(-400)
}
