// Tab "Năm giảng": mỗi ngày một chấm, màu theo số BUỔI dạy (sáng / chiều / tối) — cùng cách tính ca với tab Lịch.
// Ảnh không bao giờ có tên khách hàng, đối tác; tổng thù lao ẩn được (hienTien) để đăng lên mạng.
import { cacNgay, caTrongNgay, congNgay, soNgayGiua, thuLao, type LopGiang } from './model'

export type SoBuoi = 1 | 2 | 3
export interface NgayGiang {
  buoi: SoBuoi
  /** Chưa tới ngày: vẽ vòng rỗng, không tính vào số tổng */
  sapToi: boolean
  lop: LopGiang[]
}
export interface NamGiang {
  nam: string
  homNay: string
  ngay: Map<string, NgayGiang>
  soLop: number
  soNgay: number
  soBuoi: number
  /** Số ngày dạy 1 / 2 / 3 buổi */
  theoBuoi: Record<SoBuoi, number>
  soSapToi: number
  /** Thù lao các lớp bắt đầu trong năm và đã tới ngày dạy (đồng) — xếp năm theo ngày đầu như tab Tổng hợp */
  tien: number
  /** Số lớp trong đó chưa ghi thù lao */
  thieuTien: number
  thangNhieu: { thang: number; buoi: number } | null
  /** Số ngày dạy liền nhau dài nhất */
  chuoi: number
  /** 0 = Chủ nhật … 6 = Thứ Bảy */
  thuNhieu: { thu: number; ngay: number } | null
}

const nhieuNhat = (dem: number[]) => dem.reduce((m, v, i) => (v > dem[m] ? i : m), 0)

export function tinhNam(ds: LopGiang[], nam: string, homNay: string): NamGiang {
  const theoNgay = new Map<string, LopGiang[]>()
  for (const l of ds) {
    if (l.huy || l.congViec) continue
    for (const n of cacNgay(l)) if (n.startsWith(nam + '-')) theoNgay.set(n, [...(theoNgay.get(n) ?? []), l])
  }
  const ngay = new Map<string, NgayGiang>()
  const theoBuoi: Record<SoBuoi, number> = { 1: 0, 2: 0, 3: 0 }
  const thang = Array<number>(12).fill(0)
  const thu = Array<number>(7).fill(0)
  const daDay = new Set<string>()
  let soNgay = 0
  let chuoi = 0
  let dang = 0
  let truoc = ''
  for (const n of [...theoNgay.keys()].sort()) {
    const lop = theoNgay.get(n)!
    const buoi = Object.values(caTrongNgay(lop)).filter(Boolean).length as SoBuoi
    const sapToi = n > homNay
    ngay.set(n, { buoi, sapToi, lop })
    if (sapToi) continue
    soNgay++
    theoBuoi[buoi]++
    thang[Number(n.slice(5, 7)) - 1] += buoi
    thu[new Date(n + 'T00:00:00Z').getUTCDay()]++
    lop.forEach((l) => daDay.add(l.id))
    dang = truoc && soNgayGiua(truoc, n) === 1 ? dang + 1 : 1
    chuoi = Math.max(chuoi, dang)
    truoc = n
  }
  const tinhTien = ds.filter((l) => !l.huy && !l.congViec && l.ngay.startsWith(nam + '-') && l.ngay <= homNay)
  const t = nhieuNhat(thang)
  const w = nhieuNhat(thu)
  return {
    nam, homNay, ngay, soLop: daDay.size, soNgay, theoBuoi, chuoi,
    soBuoi: theoBuoi[1] + theoBuoi[2] * 2 + theoBuoi[3] * 3,
    soSapToi: ngay.size - soNgay,
    tien: tinhTien.reduce((s, l) => s + thuLao(l), 0),
    thieuTien: tinhTien.filter((l) => l.chiPhi === null).length,
    thangNhieu: soNgay ? { thang: t + 1, buoi: thang[t] } : null,
    thuNhieu: soNgay ? { thu: w, ngay: thu[w] } : null,
  }
}

/** Các năm có lớp giảng (kể cả lớp vắt sang năm sau), mới nhất trước; luôn có năm nay */
export function cacNamGiang(ds: LopGiang[], homNay: string): string[] {
  const co = new Set([homNay.slice(0, 4)])
  for (const l of ds) if (!l.huy && !l.congViec) for (const n of [l.ngay, congNgay(l.ngay, l.soNgay - 1)]) co.add(n.slice(0, 4))
  return [...co].sort().reverse()
}

// ---------------- Vẽ ----------------

export const RONG = 1080
export const CAO = 1350
export const MAU_BUOI: Record<SoBuoi, string> = { 1: '#16a34a', 2: '#e5383b', 3: '#7c3aed' }
const BAN_KINH: Record<SoBuoi, number> = { 1: 9.5, 2: 10.5, 3: 11.5 }
const CHU = '#1c3a34'
const PHU = '#5f716c'
const THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']

// Lưới xếp theo tuần: cột = thứ (Thứ Hai đầu tuần), tháng bắt đầu ở đúng cột của mùng 1 → tối đa 6 + 31 = 37 cột, 6 tuần
const BUOC = 22.4
const KHE = 11
const cotX = (cot: number) => Math.round((150 + cot * BUOC + Math.floor(cot / 7) * KHE) * 10) / 10
/** Cột của mùng 1 (0 = Thứ Hai … 6 = Chủ nhật) */
export const cotDau = (nam: string, thang: number) => (new Date(Date.UTC(Number(nam), thang - 1, 1)).getUTCDay() + 6) % 7

/** Ảnh SVG hoàn chỉnh (vừa hiện trên trang, vừa để xuất PNG). Mỗi chấm có data-ngay để bấm. */
export function veNam(n: NamGiang, hienTien = true): string {
  const o: string[] = []
  const chu = (x: number, y: number, co: number, s: string, them = '') => o.push(`<text x="${x}" y="${y}" font-size="${co}" fill="${CHU}" ${them}>${s}</text>`)
  const so = (v: number) => v.toLocaleString('vi-VN')

  chu(80, 118, 62, `Năm ${n.nam} đứng lớp`, 'font-weight="700"')
  chu(80, 164, 28, 'An toàn lao động · mỗi chấm là một ngày, xếp theo tuần', `style="fill:${PHU}"`)
  const tong: [string, string][] = [[so(n.soLop), 'lớp'], [so(n.soNgay), 'ngày lên lớp'], [so(n.soBuoi), 'buổi giảng']]
  if (hienTien) tong.push([(n.tien / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }), 'triệu đồng thù lao'])
  tong.forEach(([v, ten], i) => {
    const x = 80 + i * (hienTien ? 228 : 310)
    chu(x, 254, 68, v, 'font-weight="700"')
    chu(x, 292, 25, ten, `style="fill:${PHU}"`)
  })

  for (let c = 0; c < 37; c++) {
    if (c % 7 === 5) o.push(`<rect x="${cotX(c) - 12}" y="326" width="${c + 1 < 37 ? BUOC + 24 : 24}" height="594" rx="10" fill="#ece7d9"/>`)
    chu(cotX(c), 350, 16, ['2', '3', '4', '5', '6', '7', 'CN'][c % 7], `text-anchor="middle" style="fill:${PHU}"`)
  }

  // Vùng lưới: bấm vào khe giữa các chấm thì không làm gì (khỏi mở nhầm ảnh lớn)
  o.push('<rect data-luoi="" x="60" y="326" width="980" height="600" fill="transparent"/>')
  for (let t = 0; t < 12; t++) {
    const y = 382 + t * 46.5
    chu(80, y + 8, 24, `T${t + 1}`, `style="fill:${PHU}"`)
    const dau = cotDau(n.nam, t + 1)
    const soNgay = new Date(Date.UTC(Number(n.nam), t + 1, 0)).getUTCDate()
    for (let d = 1; d <= soNgay; d++) {
      const iso = `${n.nam}-${String(t + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      const x = cotX(dau + d - 1)
      const g = n.ngay.get(iso)
      if (iso === n.homNay) o.push(`<circle cx="${x}" cy="${y}" r="14.5" fill="none" stroke="${CHU}" stroke-width="2.5"/>`)
      if (!g) o.push(`<circle cx="${x}" cy="${y}" r="8.5" fill="#d6d0bf"/>`)
      else if (g.sapToi) o.push(`<circle data-ngay="${iso}" cx="${x}" cy="${y}" r="8" fill="#f7f4ec" stroke="${MAU_BUOI[g.buoi]}" stroke-width="3"/>`)
      else o.push(`<circle data-ngay="${iso}" cx="${x}" cy="${y}" r="${BAN_KINH[g.buoi]}" fill="${MAU_BUOI[g.buoi]}"/>`)
      // Ngày trong tháng ghi trong chấm có dạy (đọc được khi phóng to ảnh)
      if (g) o.push(`<text x="${x}" y="${y + 3.6}" font-size="10" font-weight="700" text-anchor="middle" pointer-events="none" fill="${g.sapToi ? MAU_BUOI[g.buoi] : '#fff'}">${d}</text>`)
      // Ô bấm phủ kín cả ngày (chấm nhỏ khó bấm trúng), ngày trống cũng bấm được
      o.push(`<rect data-o="${iso}" x="${Math.round((x - BUOC / 2) * 10) / 10}" y="${y - 23}" width="${BUOC}" height="46" rx="6" fill="transparent"/>`)
    }
  }

  ;([1, 2, 3] as const).forEach((b, i) => {
    const x = 92 + i * 235
    o.push(`<circle cx="${x}" cy="975" r="${BAN_KINH[b]}" fill="${MAU_BUOI[b]}"/>`)
    chu(x + 24, 984, 26, `${b} buổi: ${so(n.theoBuoi[b])} ngày`)
  })
  if (n.soSapToi) {
    o.push(`<circle cx="797" cy="975" r="8.5" fill="none" stroke="${PHU}" stroke-width="3.5"/>`)
    chu(821, 984, 26, `Sắp dạy: ${so(n.soSapToi)}`)
  }

  const vui: [string, string][] = [
    ['Tháng bận nhất', n.thangNhieu ? `Tháng ${n.thangNhieu.thang}` : '—'],
    ['Dạy liền nhau dài nhất', n.chuoi ? `${n.chuoi} ngày` : '—'],
    ['Hay lên lớp nhất', n.thuNhieu ? THU[n.thuNhieu.thu] : '—'],
  ]
  vui.forEach(([ten, v], i) => {
    const x = 80 + i * 312
    o.push(`<rect x="${x}" y="1040" width="296" height="140" rx="18" fill="#ebe6d9"/>`)
    chu(x + 22, 1086, 23, ten, `style="fill:${PHU}"`)
    chu(x + 22, 1144, 40, v, 'font-weight="700"')
  })

  o.push(`<rect y="1240" width="${RONG}" height="110" fill="${CHU}"/>`)
  chu(80, 1307, 32, 'Giảng viên an toàn lao động', 'font-weight="600" style="fill:#e4f3ec"')
  const den = n.nam === n.homNay.slice(0, 4) ? `Tính đến ${n.homNay.split('-').reverse().join('/')}` : `Cả năm ${n.nam}`
  chu(1000, 1306, 26, den, 'text-anchor="end" style="fill:#e4f3ec"')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${RONG} ${CAO}" width="${RONG}" height="${CAO}" font-family="'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"><rect width="${RONG}" height="${CAO}" fill="#f7f4ec"/>${o.join('')}</svg>`
}

/** Bản xem trên máy tính: chỉ phần lưới + chú thích (ảnh ngang, vừa chiều cao màn hình); số tổng hiện ở khung bên cạnh */
export const LUOI = { x: 60, y: 318, rong: 980, cao: 684 }
export const chiLuoi = (svg: string) => svg.replace(/viewBox="[^"]*" width="\d+" height="\d+"/, `viewBox="${LUOI.x} ${LUOI.y} ${LUOI.rong} ${LUOI.cao}"`)

/** Phóng 3 lần = 3240 × 4050 điểm (in nét cỡ A4). Không phóng hơn: iPhone chỉ vẽ được tối đa ~16,7 triệu điểm một ảnh. */
export const PHONG = 3

export async function xuatPng(svg: string): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const anh = new Image()
    anh.src = url
    await anh.decode()
    const c = document.createElement('canvas')
    c.width = RONG * PHONG
    c.height = CAO * PHONG
    c.getContext('2d')!.drawImage(anh, 0, 0, c.width, c.height)
    return await new Promise((ok, loi) => c.toBlob((b) => (b ? ok(b) : loi(new Error('Trình duyệt không tạo được ảnh'))), 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}
