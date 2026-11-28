import type { PhanHoiDuLieu } from './kieu'
import { auth } from './firebase'

/** Chạy thử trên máy (npm run dev): đọc tệp JSON ở biến KENH_YT_TEP_THU qua vite, không cần đăng nhập */
export const CHE_DO_THU = import.meta.env.DEV

/** Mở qua cổng app-by-lethanh (đường dẫn /kenh-youtube/) */
export const QUA_CONG = location.pathname.startsWith('/kenh-youtube/')

/** Chưa đăng nhập: về trang chủ đăng nhập rồi quay lại đúng chỗ */
export function veTrangChuDangNhap() {
  location.replace('/?ve=' + encodeURIComponent(location.pathname + location.search))
}

export async function taiDuLieu(): Promise<PhanHoiDuLieu> {
  if (CHE_DO_THU) {
    const r = await fetch('/__du-lieu-thu')
    return ((await r.json()) as PhanHoiDuLieu | null) ?? { duLieu: null, lichSu: [] }
  }
  const ve = await auth.currentUser?.getIdToken()
  if (!ve) throw new Error('Chưa đăng nhập')
  const r = await fetch('./api/du-lieu', { headers: { authorization: `Bearer ${ve}` }, cache: 'no-store' })
  const d = (await r.json().catch(() => ({}))) as PhanHoiDuLieu & { loi?: string }
  if (!r.ok) throw new Error(d.loi ?? `Máy chủ trả lỗi ${r.status}`)
  return d
}
