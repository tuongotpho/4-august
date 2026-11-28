import { describe, expect, it } from 'vitest'
import { cacOLich, gioVN, henLechLich, oTrongKeTiep, thuVN } from '../src/lich'
import type { VideoKenh } from '../src/kieu'

const vd = (tieuDe: string, gioDang: string, henGio = true): VideoKenh => ({
  id: tieuDe, tieuDe, trangThai: henGio ? 'private' : 'public', taiLen: '2026-11-25T07:00:00Z', gioDang, henGio,
  thoiLuongGiay: 600, luotXem: 0, thich: 0, binhLuan: 0, phutXem: null, tbGiay: null, phanTramXem: null, dangKyMoi: null, thuMuc: null,
})
// 02:00 giờ VN = 19:00 UTC hôm trước
const hen = (ngayUtcHomTruoc: string) => `${ngayUtcHomTruoc}T19:00:00Z`

// Lịch thật của kênh đo ngày 28/11/2026 (8 video hẹn 02/12 → 26/12)
const DA_HEN = [
  vd('Elderly', hen('2026-12-01')), vd('Weirdest', hen('2026-12-04')), vd('No fire', hen('2026-12-08')), vd('Neanderthals', hen('2026-12-11')),
  vd('Predators', hen('2026-12-15')), vd('Sleep', hen('2026-12-18')), vd('POV child', hen('2026-12-22')), vd('Hunting', hen('2026-12-25')),
]
const BAY_GIO = new Date('2026-11-28T10:00:00+07:00')

describe('Giờ Việt Nam', () => {
  it('đổi UTC sang giờ VN', () => {
    expect(gioVN('2026-12-01T19:00:00Z')).toBe('02/12/2026 02:00')
    expect(thuVN('2026-12-01T19:00:00Z')).toBe('Thứ Tư')
    expect(thuVN('2026-12-04T19:00:00Z')).toBe('Thứ Bảy')
  })
})

describe('Lịch đăng thứ Tư + thứ Bảy 02:00', () => {
  it('liệt kê đúng các ô kế tiếp và gắn video đã hẹn', () => {
    const o = cacOLich(BAY_GIO, DA_HEN, 10)
    expect(o.map((x) => x.nhan)).toEqual([
      'Thứ Tư 02/12/2026 02:00', 'Thứ Bảy 05/12/2026 02:00', 'Thứ Tư 09/12/2026 02:00', 'Thứ Bảy 12/12/2026 02:00',
      'Thứ Tư 16/12/2026 02:00', 'Thứ Bảy 19/12/2026 02:00', 'Thứ Tư 23/12/2026 02:00', 'Thứ Bảy 26/12/2026 02:00',
      'Thứ Tư 30/12/2026 02:00', 'Thứ Bảy 02/01/2027 02:00',
    ])
    expect(o[0].video.map((v) => v.tieuDe)).toEqual(['Elderly'])
    expect(o[8].video).toEqual([])
  })

  it('ô trống kế tiếp là thứ Tư 30/12/2026', () => {
    expect(oTrongKeTiep(BAY_GIO, DA_HEN)?.nhan).toBe('Thứ Tư 30/12/2026 02:00')
  })

  it('đúng 02:00 đã qua thì bỏ ô đó', () => {
    const o = cacOLich(new Date('2026-12-02T02:00:00+07:00'), [], 1)
    expect(o[0].nhan).toBe('Thứ Bảy 05/12/2026 02:00')
  })

  it('bắt video hẹn lệch lịch (00:00 hoặc sai thứ)', () => {
    const lech = henLechLich([...DA_HEN, vd('Lệch giờ', '2026-12-29T17:00:00Z'), vd('Lệch thứ', '2026-12-30T19:00:00Z'), vd('Đã đăng', '2026-11-27T17:00:00Z', false)])
    expect(lech.map((v) => v.tieuDe)).toEqual(['Lệch giờ', 'Lệch thứ'])
  })
})
