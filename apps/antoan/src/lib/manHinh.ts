import { useEffect, useSyncExternalStore } from 'react'

// Cùng mốc với `sm:` của Tailwind (640px): dưới mốc này là giao diện điện thoại
const KHO_DIEN_THOAI = '(max-width: 639.98px)'

const nghe = (cb: () => void) => {
  const m = matchMedia(KHO_DIEN_THOAI)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}

/** Đang ở khổ điện thoại? Dùng khi hai khổ khác hẳn bố cục (bảng / thẻ); chỉ khác cỡ, khoảng cách thì dùng `sm:`. */
export const useDienThoai = () => useSyncExternalStore(nghe, () => matchMedia(KHO_DIEN_THOAI).matches)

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
