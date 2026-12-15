// Task làm việc theo từng ngày của lịch công việc (trường nhiemVu, thêm 12/2026).
import { describe, expect, it } from 'vitest'
import { soNgayConLai, cacNgay, chuanLop, demNhiemVu, doiNgayLich, lopMoi, nhiemVuNgay, nhiemVuNgoaiLich, suaNhiemVu, themNhiemVu, xoaNhiemVu } from '../src/lib/model'

const viec = lopMoi({ id: 'v1', ngay: '2026-12-15', soNgay: 3, buoi: 'nhieu_ngay', congViec: true, noiDung: 'Thí nghiệm TBA 110kV' })

describe('task từng ngày', () => {
  it('bản ghi cũ không có nhiemVu -> danh sách rỗng; dòng hỏng bị bỏ', () => {
    const { nhiemVu: _bo, ...cu } = viec
    expect(chuanLop(cu as typeof viec).nhiemVu).toEqual([])
    const hong = chuanLop({ ...viec, nhiemVu: [{ id: 'a', ngay: '2026-12-15', ten: ' Đo cách điện ', xong: 1 }, { ten: 'thiếu ngày' }, null, { ngay: '2026-12-16', ten: '' }] as never })
    expect(hong.nhiemVu).toEqual([{ id: 'a', ngay: '2026-12-15', ten: 'Đo cách điện', xong: true }])
  })

  it('thêm / đánh dấu xong / xoá, đếm theo ngày và cả lịch', () => {
    let l = themNhiemVu(viec, '2026-12-15', '  Đo   cách điện MBA ')
    l = themNhiemVu(l, '2026-12-15', 'Thử rơ-le')
    l = themNhiemVu(l, '2026-12-16', 'Viết biên bản')
    l = themNhiemVu(l, '2026-12-16', '   ') // trống -> bỏ qua
    expect(nhiemVuNgay(l, '2026-12-15').map((v) => v.ten)).toEqual(['Đo cách điện MBA', 'Thử rơ-le'])
    expect(demNhiemVu(l)).toEqual({ xong: 0, tong: 3 })

    const id = nhiemVuNgay(l, '2026-12-15')[1].id
    l = suaNhiemVu(l, id, { xong: true })
    expect(demNhiemVu(l, '2026-12-15')).toEqual({ xong: 1, tong: 2 })
    expect(demNhiemVu(l, '2026-12-16')).toEqual({ xong: 0, tong: 1 })
    expect(demNhiemVu(l, '2026-12-17')).toEqual({ xong: 0, tong: 0 })

    l = xoaNhiemVu(l, id)
    expect(demNhiemVu(l)).toEqual({ xong: 0, tong: 2 })
    expect(viec.nhiemVu).toEqual([]) // không sửa bản gốc
  })

  it('dời ngày bắt đầu -> task dời theo; rút ngắn lịch -> task thừa hiện riêng, không mất', () => {
    let l = themNhiemVu(themNhiemVu(viec, '2026-12-15', 'Ngày 1'), '2026-12-17', 'Ngày 3')
    l = doiNgayLich(l, '2026-12-20')
    expect(cacNgay(l)).toEqual(['2026-12-20', '2026-12-21', '2026-12-22'])
    expect(l.nhiemVu.map((v) => [v.ngay, v.ten])).toEqual([['2026-12-20', 'Ngày 1'], ['2026-12-22', 'Ngày 3']])
    expect(nhiemVuNgoaiLich(l)).toEqual([])
    expect(nhiemVuNgoaiLich({ ...l, soNgay: 2 }).map((v) => v.ten)).toEqual(['Ngày 3'])
  })

  it('task nhiều ngày: tự lên cho các ngày sau, không vượt ngày cuối của lịch', () => {
    expect(soNgayConLai(viec, '2026-12-15')).toBe(3)
    expect(soNgayConLai(viec, '2026-12-16')).toBe(2)
    let l = themNhiemVu(viec, '2026-12-15', 'Họp an toàn đầu ca', 3)
    expect(l.nhiemVu.map((v) => v.ngay)).toEqual(['2026-12-15', '2026-12-16', '2026-12-17'])
    expect(new Set(l.nhiemVu.map((v) => v.id)).size).toBe(3)
    l = suaNhiemVu(l, l.nhiemVu[0].id, { xong: true }) // tick ngày đầu không ảnh hưởng ngày sau
    expect(demNhiemVu(l, '2026-12-16')).toEqual({ xong: 0, tong: 1 })
    l = themNhiemVu(l, '2026-12-16', 'Dọn hiện trường', 10) // chọn quá -> chỉ tới 17/12
    expect(nhiemVuNgay(l, '2026-12-17').map((v) => v.ten)).toEqual(['Họp an toàn đầu ca', 'Dọn hiện trường'])
    expect(demNhiemVu(l)).toEqual({ xong: 1, tong: 5 })
  })
})
