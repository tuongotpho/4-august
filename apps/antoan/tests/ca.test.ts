// Ca trong ngày: suy từ giờ bắt đầu–kết thúc (không có giờ thì theo ô Buổi). Không thêm trường dữ liệu.
import { describe, expect, it } from 'vitest'
import { caCuaLop, caTrongNgay, lopMoi, tenCa } from '../src/lib/model'

const ca = (gioBD: string, gioKT: string, buoi?: Parameters<typeof lopMoi>[0]['buoi']) =>
  caCuaLop(lopMoi({ gioBD, gioKT, ...(buoi ? { buoi } : {}) }))

describe('ca của một lớp', () => {
  it('giờ mặc định từng buổi', () => {
    expect(ca('08:00', '11:30')).toEqual(['sang'])
    expect(ca('13:30', '17:00')).toEqual(['chieu'])
    expect(ca('19:30', '21:30')).toEqual(['toi'])
    expect(ca('08:00', '16:30')).toEqual(['sang', 'chieu'])
  })
  it('lấn sang ca khác dưới 30 phút thì không tính', () => {
    expect(ca('07:30', '12:15')).toEqual(['sang'])
    expect(ca('11:45', '17:00')).toEqual(['chieu'])
    expect(ca('13:00', '18:20')).toEqual(['chieu'])
  })
  it('vắt qua 2 ca, kéo tới tối', () => {
    expect(ca('16:00', '20:00')).toEqual(['chieu', 'toi'])
    expect(ca('07:30', '21:00')).toEqual(['sang', 'chieu', 'toi'])
  })
  it('không có giờ / giờ sai -> theo ô Buổi', () => {
    expect(ca('', '', 'toi')).toEqual(['toi'])
    expect(ca('', '', 'ca_ngay')).toEqual(['sang', 'chieu'])
    expect(ca('14:00', '', 'chieu')).toEqual(['chieu'])
    expect(ca('17:00', '09:00', 'sang')).toEqual(['sang'])
  })
})

describe('tên ca', () => {
  it('sáng + chiều = cả ngày', () => {
    expect(tenCa(['sang', 'chieu'])).toBe('Cả ngày')
    expect(tenCa(['sang', 'chieu', 'toi'])).toBe('Cả ngày + Tối')
    expect(tenCa(['chieu', 'toi'])).toBe('Chiều + Tối')
    expect(tenCa(['sang', 'toi'])).toBe('Sáng + Tối')
    expect(tenCa(['toi'])).toBe('Tối')
  })
})

describe('ca trong một ngày', () => {
  it('lớp ưu tiên hơn việc, lịch huỷ bỏ qua', () => {
    const ds = [
      lopMoi({ id: 'v', gioBD: '08:00', gioKT: '16:30', congViec: true }),
      lopMoi({ id: 'l', gioBD: '13:30', gioKT: '17:00' }),
      lopMoi({ id: 'h', gioBD: '19:00', gioKT: '21:00', huy: true }),
    ]
    expect(caTrongNgay(ds)).toEqual({ sang: 'viec', chieu: 'lop', toi: null })
    expect(caTrongNgay([])).toEqual({ sang: null, chieu: null, toi: null })
  })
})
