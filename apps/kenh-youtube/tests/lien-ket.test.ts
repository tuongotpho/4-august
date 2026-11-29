import { describe, expect, it } from 'vitest'
import { dungHoSo, timHoSo } from '../src/lienKet'
import type { BaoCao, DeTai, DuLieuKenh, SanXuat, VideoKenh } from '../src/kieu'

const sx = (thuMuc: string, tieuDe: string | null): SanXuat => ({
  thuMuc, so: Number(thuMuc.slice(0, 2)), tieuDe, noiDungChinh: null, loiDan: true, soTuLoiDan: 2000, giong: true, soCauLenh: 10, soAnh: 10,
  video: true, phuDe: true, thumbnail: true, metadata: true, videoId: null, trangThaiYT: null, gioDang: null, capNhat: '2026-11-28T00:00:00Z',
})
const dt = (so: number, trangThai: DeTai['trangThai'], thuMuc: string | null, tieuDe = `De tai ${so}`): DeTai => ({
  so, trangThai, ngay: null, thuMuc, tieuDe, dich: '', kieu: '', uuTien: false, tuongTu: '', nguon: '',
})
const vd = (id: string, tieuDe: string, thuMuc: string | null): VideoKenh => ({
  id, tieuDe, trangThai: 'private', taiLen: '2026-11-25T00:00:00Z', gioDang: '2026-12-01T19:00:00Z', henGio: true, thoiLuongGiay: 600,
  luotXem: 0, thich: 0, binhLuan: 0, phutXem: null, tbGiay: null, phanTramXem: null, dangKyMoi: null, thuMuc,
})
const bc = (tep: string, noiDung = ''): BaoCao => ({ so: tep.slice(0, 2), ngay: '', ten: tep, tep, tomTat: '', noiDung, dem: tep.includes('-DEM-') })

const du = (): DuLieuKenh => ({
  phienBan: 1, taoLuc: '2026-11-28T00:00:00Z', kenh: { ten: 'K', dangKy: 1, luotXemKenh: 0, soVideoCongKhai: 0 }, phanTich: null,
  deTai: [dt(10, 'xong', '10_hunting_tricks'), dt(11, 'dang', '11_wayfinding'), dt(12, 'cho', null), dt(13, 'dang', null, 'Moi chon')],
  sanXuat: [sx('10_hunting_tricks', 'The Craziest Hunting Tricks'), sx('11_wayfinding', 'Wayfinding')],
  video: [vd('abc', 'The Craziest Hunting Tricks Used by Ancient Humans', '10_hunting_tricks'), vd('lac', 'Video la', null)],
  baoCao: [bc('03-BAO-CAO-DEM-29-11-VIDEO-11.md'), bc('04-BAO-CAO-DEM-30-11-XONG.md', 'làm tiếp `10_hunting_tricks`'), bc('01-BAO-CAO-TOI-UU-KENH.md')],
  ghiChu: [],
})

describe('Hồ sơ video: nối đề tài + thư mục + YouTube + báo cáo đêm', () => {
  const ds = dungHoSo(du())

  it('một hồ sơ cho mỗi thư mục, đề tài đang làm chưa có thư mục, video không thư mục; bỏ đề tài chờ', () => {
    expect(ds.map((h) => h.khoa)).toEqual(['11_wayfinding', '10_hunting_tricks', 'dt:13', 'yt:lac'])
  })

  it('hồ sơ 10 đủ 4 phần, tiêu đề lấy theo YouTube', () => {
    const h = ds.find((x) => x.khoa === '10_hunting_tricks')!
    expect(h.deTai?.so).toBe(10)
    expect(h.sanXuat?.thuMuc).toBe('10_hunting_tricks')
    expect(h.video?.id).toBe('abc')
    expect(h.tieuDe).toBe('The Craziest Hunting Tricks Used by Ancient Humans')
    expect(h.baoCaoDem.map((b) => b.tep)).toEqual(['04-BAO-CAO-DEM-30-11-XONG.md'])
  })

  it('báo cáo đêm nối theo số VIDEO-NN trong tên tệp; báo cáo thường không nối', () => {
    expect(ds.find((x) => x.khoa === '11_wayfinding')!.baoCaoDem.map((b) => b.tep)).toEqual(['03-BAO-CAO-DEM-29-11-VIDEO-11.md'])
    expect(ds.flatMap((h) => h.baoCaoDem).some((b) => b.tep.startsWith('01-'))).toBe(false)
  })

  it('tìm cùng một hồ sơ từ thẻ đề tài, thẻ sản xuất hay thẻ video', () => {
    const a = timHoSo(ds, { soDeTai: 10 })
    expect(a?.khoa).toBe('10_hunting_tricks')
    expect(timHoSo(ds, { thuMuc: '10_hunting_tricks' })).toBe(a)
    expect(timHoSo(ds, { videoId: 'abc' })).toBe(a)
    expect(timHoSo(ds, { soDeTai: 12 })).toBeUndefined()
  })
})
