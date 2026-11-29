// Điều hướng bằng địa chỉ (#hash): bấm liên kết, nút Back và dán link đều chạy.
//   #tong-quan  #video?loc=hen  #de-tai?loc=cho&sao=1  #bao-cao/<tệp>  #ho-so/<khoá>
import { useCallback, useEffect, useState } from 'react'

export type Muc = 'tong-quan' | 'video' | 'lich' | 'de-tai' | 'san-xuat' | 'bao-cao' | 'cap-nhat'
export const CAC_MUC: Muc[] = ['tong-quan', 'video', 'lich', 'de-tai', 'san-xuat', 'bao-cao', 'cap-nhat']

export interface DiaChi {
  muc: Muc
  loc: Record<string, string>
  /** Tệp báo cáo đang chọn (#bao-cao/<tệp>) */
  tep: string | null
  /** Khoá hồ sơ đang mở (#ho-so/<khoá>) */
  hoSo: string | null
}

export const lienKetHoSo = (khoa: string): string => `#ho-so/${encodeURIComponent(khoa)}`
export const lienKetBaoCao = (tep: string): string => `#bao-cao/${encodeURIComponent(tep)}`
export function lienKetMuc(muc: Muc, loc?: Record<string, string>): string {
  const q = loc ? new URLSearchParams(loc).toString() : ''
  return `#${muc}${q ? `?${q}` : ''}`
}

const laMuc = (s: string): s is Muc => (CAC_MUC as string[]).includes(s)

export function docDiaChi(hash: string, search = ''): DiaChi {
  const h = hash.replace(/^#/, '')
  const trong: DiaChi = { muc: search.includes('cai-dat') ? 'cap-nhat' : 'tong-quan', loc: {}, tep: null, hoSo: null }
  if (!h) return trong
  const giaiMa = (s: string) => {
    try {
      return decodeURIComponent(s)
    } catch {
      return s
    }
  }
  if (h.startsWith('ho-so/')) return { ...trong, muc: 'tong-quan', hoSo: giaiMa(h.slice(6)) }
  const [duong, query = ''] = h.split('?')
  const [mucTho, ...conLai] = duong.split('/')
  if (!laMuc(mucTho)) return trong
  return {
    muc: mucTho,
    loc: Object.fromEntries(new URLSearchParams(query)),
    tep: mucTho === 'bao-cao' && conLai.length ? giaiMa(conLai.join('/')) : null,
    hoSo: null,
  }
}

interface TrangThai {
  dc: DiaChi
  /** Mục phía sau khung hồ sơ */
  nen: DiaChi
  nenHash: string
  /** Hồ sơ được mở từ trong app (nên đóng bằng history.back) */
  tuApp: boolean
}

const khoiTao = (): TrangThai => {
  const dc = docDiaChi(location.hash, location.search)
  return { dc, nen: dc.hoSo ? docDiaChi('', '') : dc, nenHash: dc.hoSo ? '#tong-quan' : location.hash || '#tong-quan', tuApp: false }
}

export function useDiaChi() {
  const [st, setSt] = useState<TrangThai>(khoiTao)

  useEffect(() => {
    const doi = () => {
      const dc = docDiaChi(location.hash, location.search)
      setSt((s) => ({
        dc,
        nen: dc.hoSo ? s.nen : dc,
        nenHash: dc.hoSo ? s.nenHash : location.hash || lienKetMuc(dc.muc),
        tuApp: dc.hoSo ? s.tuApp || !s.dc.hoSo : false,
      }))
    }
    window.addEventListener('hashchange', doi)
    return () => window.removeEventListener('hashchange', doi)
  }, [])

  const dongHoSo = useCallback(() => {
    if (st.tuApp) history.back()
    else location.hash = st.nenHash
  }, [st.tuApp, st.nenHash])

  return { ...st.nen, hoSo: st.dc.hoSo, dongHoSo }
}
