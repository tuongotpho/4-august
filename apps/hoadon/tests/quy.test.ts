import { describe, expect, it } from 'vitest'
import { LOC_MAC_DINH, locHoSo } from '../src/lib/locHoSo'
import { emptyDossier, emptyInvoice } from '../src/lib/model'
import { banDoQuy, canHachToan, goiYGan, khoanGanDuoc, khoanThuMoi, lechQuy, type KhoanThu } from '../src/lib/quy'
import type { Dossier } from '../src/lib/types'

const hs = (id: string, tien: number, p: Partial<Dossier> = {}): Dossier => ({
  ...emptyDossier(),
  id,
  noiDung: `Việc ${id}`,
  invoices: tien ? [{ ...emptyInvoice(), soHd: `S${id}`, ngayHd: '2026-03-01', tongTien: tien }] : [],
  ngayKeToanTt: '2026-03-20',
  ...p,
})
const thu = (id: string, soTien: number | null, p: Partial<KhoanThu> = {}): KhoanThu => ({
  id, loai: 'thu', ngay: '2026-03-20', soTien, noiDung: 'Thanh toán HĐ', doiTuong: '', ghiChu: '', daHoan: false, hinhThuc: 'CK', nhom: 'Thanh toán hóa đơn', ...p,
})

describe('hạch toán hóa đơn vào quỹ', () => {
  it('điền sẵn khoản thu từ hồ sơ', () => {
    const k = khoanThuMoi(hs('a', 1_200_000, { nguoiDeNghi: ' Người A ', hinhThucTt: 'Tiền mặt' }))
    expect(k).toMatchObject({ id: 'hd-a', loai: 'thu', ngay: '2026-03-20', soTien: 1_200_000, noiDung: 'Thanh toán HĐ Sa - Việc a', doiTuong: 'Người A', hinhThuc: 'TM', nhom: 'Thanh toán hóa đơn' })
    expect(khoanThuMoi(hs('b', 0, { noiDung: '' }))).toMatchObject({ noiDung: 'Thanh toán HĐ', soTien: 0, hinhThuc: 'CK' })
  })

  it('chỉ hồ sơ đã thanh toán và chưa có khoản thu mới cần hạch toán; bộ lọc theo đó', () => {
    const ds = [hs('a', 100), hs('b', 200), hs('c', 300, { ngayKeToanTt: '' })]
    const quy = banDoQuy([thu('k', 200, { hoaDon: { b: 200 } })])
    expect(ds.filter((d) => canHachToan(d, quy)).map((d) => d.id)).toEqual(['a'])
    expect(locHoSo(ds, { ...LOC_MAC_DINH, trangThai: 'chuaQuy' }, quy).map((d) => d.id)).toEqual(['a'])
    expect(locHoSo(ds, { ...LOC_MAC_DINH, trangThai: 'daQuy' }, quy).map((d) => d.id)).toEqual(['b'])
    // chưa đọc được sổ quỹ thì không đoán
    expect(locHoSo(ds, { ...LOC_MAC_DINH, trangThai: 'chuaQuy' })).toEqual([])
  })

  it('đánh dấu không cần hạch toán: ra khỏi danh sách chờ, đổi lại được; đã gắn khoản thu thì vẫn là đã vào quỹ', () => {
    const quy = banDoQuy([thu('k', 200, { hoaDon: { b: 200 } })])
    const ds = [hs('a', 100, { khongVaoQuy: true }), hs('b', 200, { khongVaoQuy: true }), hs('c', 300, { khongVaoQuy: false }), hs('d', 1, { khongVaoQuy: true, ngayKeToanTt: '' })]
    const loc = (trangThai: 'chuaQuy' | 'daQuy' | 'boQuaQuy') => locHoSo(ds, { ...LOC_MAC_DINH, trangThai }, quy).map((d) => d.id)
    expect([loc('chuaQuy'), loc('daQuy'), loc('boQuaQuy')]).toEqual([['c'], ['b'], ['a']])
  })

  it('báo lệch khi đổi tiền hoặc bỏ thanh toán; sửa số trong quỹ cho khớp thì hết báo; nhận một phần không báo', () => {
    const a = hs('a', 100_000)
    const b = hs('b', 50_000)
    const quy = (soTien: number) => banDoQuy([thu('k', soTien, { hoaDon: { a: 90_000, b: 50_000 } })])
    expect(lechQuy(a, quy(140_000), [a, b])).toMatch('đã đổi')
    expect(lechQuy(a, quy(150_000), [a, b])).toBe('')
    expect(lechQuy(b, quy(1_000), [a, b])).toBe('')
    expect(lechQuy({ ...b, ngayKeToanTt: '' }, quy(1_000), [a, b])).toMatch('không còn')
    expect(lechQuy(hs('x', 1), quy(1), [])).toBe('')
  })

  it('gợi ý gắn khoản nhập tay: cùng tiền, gần ngày, mỗi khoản một hồ sơ', () => {
    const a = hs('a', 2_000_000)
    const b = hs('b', 2_000_000, { ngayKeToanTt: '2026-03-25' })
    const m = goiYGan([a, b], [
      thu('k1', 2_000_000, { ngay: '2026-03-24' }),
      thu('ung', 2_000_000, { nhom: 'Ứng, vay' }),
      thu('xa', 2_000_000, { ngay: '2025-03-20' }),
      thu('daGan', 2_000_000, { hoaDon: { z: 1 } }),
      thu('khongNgay', 2_000_000, { ngay: null }),
      thu('khongTien', null),
    ])
    expect([...m].map(([d, k]) => [d, k.id])).toEqual([['b', 'k1']])
    expect(goiYGan([hs('c', 0)], [thu('k', 0)]).size).toBe(0)
  })

  it('danh sách chọn tay có cả khoản trả gộp khác tiền, khoản giống tiền lên đầu', () => {
    const ds = khoanGanDuoc(hs('a', 500_000), [thu('gop', 9_000_000, { hoaDon: { z: 1 } }), thu('khac', 9_000_000, { nhom: 'Thưởng' }), thu('dung', 500_000, { ngay: '2026-04-10', nhom: 'Khác' })])
    expect(ds.map((k) => k.id)).toEqual(['dung', 'gop'])
  })
})
