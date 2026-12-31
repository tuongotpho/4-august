import { useEffect, useSyncExternalStore } from 'react'

// Cùng mốc với `sm:` của Tailwind (640px): dưới mốc này là giao diện điện thoại
const KHO_DIEN_THOAI = '(max-width: 639.98px)'

const nghe = (kho: string) => (cb: () => void) => {
  const m = matchMedia(kho)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}
const ngheDienThoai = nghe(KHO_DIEN_THOAI)
// Cùng mốc với `lg:`: đủ rộng để đặt hai khối cạnh nhau
const KHO_RONG = '(min-width: 1024px)'
const ngheRong = nghe(KHO_RONG)

/** Màn đủ rộng để xếp cạnh nhau (từ 1024px)? */
export const useManRong = () => useSyncExternalStore(ngheRong, () => matchMedia(KHO_RONG).matches)

/** Đang ở khổ điện thoại? Dùng khi hai khổ khác hẳn bố cục (bảng / thẻ); chỉ khác cỡ, khoảng cách thì dùng `sm:`. */
export const useDienThoai = () => useSyncExternalStore(ngheDienThoai, () => matchMedia(KHO_DIEN_THOAI).matches)

let soKhoa = 0
/** Hộp thoại đang mở: khoá cuộn trang phía sau (nhiều hộp chồng nhau thì mở lại khi hộp cuối đóng) */
export function useKhoaCuon() {
  useEffect(() => {
    if (++soKhoa === 1) document.body.style.overflow = 'hidden'
    return () => {
      if (--soKhoa === 0) document.body.style.overflow = ''
    }
  }, [])
}
