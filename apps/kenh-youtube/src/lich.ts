// Lịch đăng của kênh (chốt 28/11/2026): thứ Tư + thứ Bảy, 02:00 giờ Việt Nam (UTC+7).
import type { VideoKenh } from './kieu'

const GIO_VN = 7 * 3600_000
export const NGAY_DANG = [3, 6] as const // 0 = Chủ nhật … 3 = thứ Tư, 6 = thứ Bảy
export const GIO_DANG = 2
const THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']

const hai = (n: number) => String(n).padStart(2, '0')
/** Ngày giờ theo giờ VN, dạng dd/mm/yyyy HH:MM */
export function gioVN(iso: string | Date): string {
  const t = new Date(new Date(iso).getTime() + GIO_VN)
  return `${hai(t.getUTCDate())}/${hai(t.getUTCMonth() + 1)}/${t.getUTCFullYear()} ${hai(t.getUTCHours())}:${hai(t.getUTCMinutes())}`
}
/** Khoá ngày theo giờ VN: yyyy-mm-dd */
export function ngayVN(iso: string | Date): string {
  return new Date(new Date(iso).getTime() + GIO_VN).toISOString().slice(0, 10)
}
export function thuVN(iso: string | Date): string {
  return THU[new Date(new Date(iso).getTime() + GIO_VN).getUTCDay()]
}

export interface OLich {
  /** Giờ đăng (ISO UTC) */
  luc: string
  nhan: string
  video: VideoKenh[]
}

/** soO ô đăng kế tiếp (tính từ bayGio), mỗi ô kèm các video đã hẹn rơi vào đúng ngày đó (giờ VN). */
export function cacOLich(bayGio: Date, video: VideoKenh[], soO = 12): OLich[] {
  const hen = video.filter((v) => v.henGio || new Date(v.gioDang) > bayGio)
  const theoNgay = new Map<string, VideoKenh[]>()
  for (const v of hen) {
    const k = ngayVN(v.gioDang)
    theoNgay.set(k, [...(theoNgay.get(k) ?? []), v])
  }
  const kq: OLich[] = []
  const homNay = new Date(bayGio.getTime() + GIO_VN) // đọc ngày/tháng/năm VN bằng getUTC*
  for (let i = 0; kq.length < soO && i < 400; i++) {
    const d = new Date(Date.UTC(homNay.getUTCFullYear(), homNay.getUTCMonth(), homNay.getUTCDate() + i, GIO_DANG) - GIO_VN)
    if (!(NGAY_DANG as readonly number[]).includes(new Date(d.getTime() + GIO_VN).getUTCDay())) continue
    if (d <= bayGio) continue
    const luc = d.toISOString()
    kq.push({ luc, nhan: `${thuVN(luc)} ${gioVN(luc)}`, video: theoNgay.get(ngayVN(luc)) ?? [] })
  }
  return kq
}

/** Ô trống đầu tiên (chưa có video nào hẹn) — để hẹn video kế tiếp */
export function oTrongKeTiep(bayGio: Date, video: VideoKenh[]): OLich | null {
  return cacOLich(bayGio, video, 60).find((o) => !o.video.length) ?? null
}

/** Video hẹn lệch lịch (không phải thứ Tư/thứ Bảy 02:00 VN) — để nhắc sửa giờ hẹn */
export function henLechLich(video: VideoKenh[]): VideoKenh[] {
  return video.filter((v) => {
    if (!v.henGio) return false
    const t = new Date(new Date(v.gioDang).getTime() + GIO_VN)
    return !(NGAY_DANG as readonly number[]).includes(t.getUTCDay()) || t.getUTCHours() !== GIO_DANG || t.getUTCMinutes() !== 0
  })
}
