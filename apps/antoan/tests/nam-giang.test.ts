import { describe, expect, it } from 'vitest'
import { lopMoi } from '../src/lib/model'
import { cacNamGiang, chiLuoi, cotDau, tinhNam, veNam } from '../src/lib/namGiang'

const lop = (id: string, ngay: string, gio: [string, string], them = {}) => lopMoi({ id, ngay, gioBD: gio[0], gioKT: gio[1], khachHang: 'Khách <b>bí mật</b>', chiPhi: 1_234_567, ...them })
const SANG: [string, string] = ['08:00', '11:30']
const NGAY: [string, string] = ['08:00', '16:30']
const TOI: [string, string] = ['19:30', '21:30']
const ds = [
  lop('a', '2026-03-02', SANG), // Thứ Hai
  lop('b', '2026-03-03', NGAY),
  lop('c', '2026-03-04', NGAY), lop('d', '2026-03-04', TOI), // 3 buổi
  lop('e', '2026-05-10', SANG), lop('f', '2026-05-10', ['09:00', '11:00']), // cùng ca -> 1 buổi
  lop('g', '2026-06-01', NGAY, { huy: true }),
  lop('h', '2026-06-02', NGAY, { congViec: true }),
  lop('i', '2026-12-31', NGAY, { soNgay: 2 }), // vắt sang 2027
  lop('k', '2026-12-20', TOI),
]

describe('Năm giảng', () => {
  it('đếm buổi theo ca, bỏ lớp huỷ + lịch công việc, ngày chưa tới không vào tổng', () => {
    const n = tinhNam(ds, '2026', '2026-12-25')
    expect(n).toMatchObject({ soLop: 7, soNgay: 5, soBuoi: 1 + 2 + 3 + 1 + 1, theoBuoi: { 1: 3, 2: 1, 3: 1 }, soSapToi: 1, chuoi: 3, thangNhieu: { thang: 3, buoi: 6 } })
    expect(n.ngay.get('2026-12-31')).toMatchObject({ buoi: 2, sapToi: true })
    expect(n.ngay.has('2026-06-02')).toBe(false)
  })
  it('lớp vắt năm: mỗi năm chỉ tính ngày của năm đó', () => {
    expect([...tinhNam(ds, '2027', '2027-02-01').ngay.keys()]).toEqual(['2027-01-01'])
    expect(cacNamGiang(ds, '2026-12-25')).toEqual(['2027', '2026'])
  })
  it('thù lao: lớp đã tới ngày, bỏ lớp huỷ / công việc / sắp dạy; đếm lớp chưa ghi', () => {
    const n = tinhNam([...ds, lop('m', '2026-07-01', SANG, { chiPhi: null })], '2026', '2026-12-25')
    expect([n.tien, n.thieuTien]).toEqual([7 * 1_234_567, 1])
  })
  it('xếp theo tuần: mùng 1 đúng cột thứ; cùng thứ thì thẳng cột giữa các tháng', () => {
    expect([cotDau('2026', 1), cotDau('2026', 2), cotDau('2026', 6)]).toEqual([3, 6, 0]) // Thứ Năm, Chủ nhật, Thứ Hai
    const s = veNam(tinhNam([lop('x', '2026-01-03', SANG), lop('y', '2026-08-01', SANG)], '2026', '2026-12-25')) // đều là Thứ Bảy tuần đầu
    const x = [...s.matchAll(/data-ngay="[^"]+" cx="([\d.]+)"/g)].map((m) => m[1])
    expect(x).toHaveLength(2)
    expect(x[0]).toBe(x[1])
  })
  it('mọi ngày đều có ô bấm; bản máy tính chỉ cắt phần lưới', () => {
    const s = veNam(tinhNam(ds, '2026', '2026-12-25'))
    expect(s.match(/data-o=/g)).toHaveLength(365)
    expect(chiLuoi(s)).toContain('viewBox="60 318 980 684"')
  })
  it('năm trống không lỗi', () => {
    expect(tinhNam([], '2026', '2026-12-25')).toMatchObject({ soBuoi: 0, chuoi: 0, thangNhieu: null, thuNhieu: null })
  })
  it('ảnh: đủ chấm của năm, đúng màu, không lộ khách hàng, ẩn được tiền', () => {
    const dem = (s: string, r: RegExp) => (s.match(r) ?? []).length
    const s = veNam(tinhNam(ds, '2026', '2026-12-25'))
    expect(dem(s, /data-ngay=/g)).toBe(6)
    expect(dem(s, /fill="#d6d0bf"/g)).toBe(365 - 6)
    expect(dem(veNam(tinhNam([], '2024', '2026-12-25')), /fill="#d6d0bf"/g)).toBe(366)
    expect(s).toMatch(/data-ngay="2026-03-04"[^>]*fill="#7c3aed"/)
    expect(s).not.toMatch(/bí mật/)
    expect(s).toContain('triệu đồng')
    expect(veNam(tinhNam(ds, '2026', '2026-12-25'), false)).not.toContain('triệu đồng')
    expect(new DOMParser().parseFromString(s, 'image/svg+xml').querySelector('parsererror')).toBeNull()
  })
})
