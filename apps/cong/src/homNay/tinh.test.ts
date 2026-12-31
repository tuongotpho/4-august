import { afterEach, describe, expect, it, vi } from 'vitest'
import { gopTuMay, khoTrong, type ToKhaiMay } from '../../../khaithue/app/src/core/kho'
import { tinhTongQuan } from '../../../khaithue/app/src/core/tongQuan'
import nguonTai from './taiDuLieu.ts?raw'
import { docHoSo, docLop, hoaDon, lichHaiNgay, ngayDayDu, quyThieu, thue, tienDay, tuongOt, type DuLieuOt } from './tinh'

afterEach(() => vi.useRealTimers())

describe('Lịch và tiền dạy', () => {
  const bayGio = new Date('2026-12-31T03:00:00Z') // 10h sáng giờ VN
  const lop = docLop([
    { id: 'a', ngay: '2026-12-30', soNgay: 2, congViec: true, noiDung: 'Kiểm tra trạm', nhiemVu: [{ id: 't', ngay: '2026-12-31', ten: 'Lập biên bản', xong: false }, { id: 'u', ngay: '2026-12-30', ten: 'Hôm qua', xong: true }] },
    { id: 'b', ngay: '2026-12-31', gioBD: '19:30', gioKT: '21:30', khachHang: 'Công ty X', doiTac: 'TIEC', chiPhi: 1_000_000 },
    { id: 'c', ngay: '2027-01-01', khachHang: 'Công ty Y', doiTac: 'ESC', huy: true },
    { id: 'd', ngay: '2026-12-01', khachHang: 'Công ty Z', doiTac: 'ESC', chiPhi: 2_000_000 },
    { id: 'e', ngay: '2026-12-11', khachHang: 'Công ty T', doiTac: 'ESC', chiPhi: null },
    { id: 'f', ngay: '2026-12-02', khachHang: 'Công ty K', doiTac: 'TIEC', chiPhi: 3_000_000, thanhToan: 'da' },
  ])
  it('hôm nay có việc nhiều ngày + lớp tối, chỉ task của hôm nay; lớp huỷ không hiện', () => {
    const [nay, mai] = lichHaiNgay(lop, '2026-12-31')
    expect(nay.muc.map((m) => m.id).sort()).toEqual(['a', 'b'])
    expect(nay.muc.find((m) => m.id === 'a')!.task).toEqual([{ ten: 'Lập biên bản', xong: false }])
    expect(mai).toEqual({ ngay: '2027-01-01', muc: [] })
    expect(ngayDayDu('2026-12-31')).toBe('Thứ Năm, 31/12/2026')
  })
  it('tiền chưa thu: bỏ lớp đã trả, chưa dạy, lịch công việc; báo lớp chưa ghi thù lao', () => {
    const t = tienDay(lop, bayGio)
    expect([t.tong, t.soLop]).toEqual([2_000_000, 2])
    expect(t.dong).toHaveLength(1)
    expect(t.dong[0]).toMatchObject({ muc: 'chuY', chu: 'ESC', phu: '2 lớp · lâu nhất 30 ngày · 1 lớp chưa ghi thù lao' })
  })
})

describe('Hạn thuế', () => {
  const tk = (ky: string, them: Partial<ToKhaiMay> = {}): ToKhaiMay => ({ id: ky + JSON.stringify(them), mst: '0100000000', maTKhai: '842', ky, loaiTKhai: 'C', soLan: 0, ngayLap: '', ct: { ct43: 0, ct40: 0 }, tenFile: '', ...them })
  const cty = (toKhai: ToKhaiMay[]) => ({ mst: '0100000000', ten: 'Cty A', toKhai })

  it('đã nộp đủ thì báo hạn của quý đang chạy; tới gần hạn thì tô nổi', () => {
    const c = cty([tk('2026-Q2'), tk('2026-Q3')])
    expect(quyThieu(c, '2026-12-31')).toEqual({ quaHan: [], toi: { quy: { nam: 2026, quy: 4 }, han: '31/01/2027', con: 31 } })
    expect(thue([c], '2026-12-31').map((d) => d.muc)).toEqual(['thuong'])
    expect(thue([c], '2027-01-25')[0]).toMatchObject({ muc: 'chuY', so: 'còn 6 ngày' })
    expect(thue([c], '2027-01-31')[0].so).toBe('Hôm nay')
    expect(thue([c], '2027-02-01')[0]).toMatchObject({ muc: 'gap' })
  })
  it('công ty chưa có tờ khai nào thì nói vậy, không báo quá hạn', () => {
    expect(thue([cty([])], '2026-12-31')).toEqual([{ muc: 'thuong', chu: 'Cty A', phu: 'Chưa có tờ khai quý nào trong app' }])
  })
  it('các quý quá hạn khớp với tinhTongQuan của app Khai thuế', () => {
    const bo = [
      [tk('2025-Q4'), tk('2026-Q2')],
      [tk('2025-Q4'), tk('2026-Q1', { khongChapNhan: true }), tk('2026-Q2'), tk('2026-Q3')],
      [tk('2026-Q1'), tk('2026-Q1', { ct: { ct43: 5, ct40: 0 } }), tk('2026-Q2')], // 2 bản lần đầu khác số
      [tk('2026-Q1', { loaiTKhai: 'B', soLan: 1 }), tk('2026-Q3')],
      [tk('2026-Q1', { maTKhai: '864' }), tk('2026-Q3')],
    ]
    const hoSo = { mst: '0100000000', tenNNT: 'Cty A' } as Parameters<typeof gopTuMay>[1][number]['hoSo']
    for (const ds of bo) for (const ngay of ['2026-12-31', '2026-10-31', '2026-11-01', '2027-01-15']) {
      const tq = tinhTongQuan(gopTuMay(khoTrong(), [{ hoSo, kyNguon: '', suaTay: false }], ds), '0100000000', new Date(ngay + 'T00:00:00'))
      const app = tq.quy.filter((q) => q.quaHan && !q.hieuLuc).map((q) => `${q.ky.quy}/${q.ky.nam}`).reverse()
      expect(quyThieu(cty(ds), ngay).quaHan, ngay + JSON.stringify(ds.map((t) => t.id))).toEqual(app)
    }
  })
})

it('Hoá đơn: tách việc của mình, kế toán giữ lâu, và đang chờ bình thường', () => {
  vi.useFakeTimers({ now: new Date('2026-12-31T05:00:00Z') })
  const hd = (tongTien: number) => [{ tongTien, ngayHd: '2026-12-01' }]
  const r = hoaDon(docHoSo([
    { id: '1', invoices: hd(1e6) },
    { id: '2', invoices: hd(2e6), ngayToTrinh: '2026-12-01', ngayDntt: '2026-12-02' },
    { id: '3', invoices: hd(4e6), ngayNopKeToan: '2026-12-01' },
    { id: '4', invoices: hd(8e6), ngayNopKeToan: '2026-12-28' },
    { id: '5', invoices: hd(9e6), ngayKeToanTt: '2026-12-28' },
    { id: '6' },
  ]), 15)
  expect(r.soViec).toBe(4)
  expect(r.dong.map((d) => [d.muc, d.so])).toEqual([
    ['chuY', '1 hồ sơ · 0 đ'], ['chuY', '1 hồ sơ · 1.000.000 đ'], ['chuY', '1 hồ sơ · 2.000.000 đ'], ['gap', '1 hồ sơ · 4.000.000 đ'], ['thuong', '1 hồ sơ · 8.000.000 đ'],
  ])
})

it('Tương ớt: tồn kho theo ngưỡng của từng loại, nợ chỉ cộng khách còn nợ', () => {
  const sp = (id: string, order: number, them = {}) => ({ id, name: id, price: 0, cost: 0, lowStock: 20, order, ...them })
  const don = (customerId: string, productId: string, qty: number, paid: number) => ({ id: customerId + productId, no: 1, customerId, date: '2026-12-01', items: [{ productId, name: '', qty, price: 1000, cost: 0 }], discount: 0, paid, createdAt: 0 })
  const d = {
    customers: [], receipts: [], purchases: [],
    products: [sp('A', 1), sp('B', 2), sp('C', 3), sp('D', 4, { inactive: true })],
    stockIns: [['A', 10], ['B', 30], ['C', 100]].map(([productId, qty]) => ({ id: String(productId), productId, qty, date: '', unitCost: 0, createdAt: 0 })),
    orders: [don('k1', 'A', 10, 4000), don('k2', 'B', 15, 20000)],
  } as unknown as DuLieuOt
  expect(tuongOt(d, '2026-12-31').map((x) => [x.muc, x.chu, x.so])).toEqual([
    ['gap', 'A', '0 chai'], ['chuY', 'B', '15 chai'], ['thuong', 'C', '100 chai'], ['thuong', 'Khách còn nợ', '6.000 đ'],
  ])
  const am = { ...d, stockIns: [] } as DuLieuOt
  expect(tuongOt(am, '2026-12-31')[0]).toMatchObject({ muc: 'gap', phu: 'Bán nhiều hơn nhập: sổ thiếu phiếu nhập', so: '-10 chai' })
})

it('Phần đọc dữ liệu không có lệnh ghi Firestore', () => {
  expect(nguonTai).not.toMatch(/setDoc|addDoc|updateDoc|deleteDoc|writeBatch|runTransaction/)
})
