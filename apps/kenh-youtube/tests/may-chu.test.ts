import { describe, expect, it } from 'vitest'
import { taoXuLy, type KhoKenh } from '../server/web'
import type { DuLieuKenh } from '../src/kieu'

const KHOA = 'k'.repeat(40)
const EMAIL = 'chu@vi.du'

function khoNho() {
  const tep = new Map<string, string>()
  const kho: KhoKenh = { doc: async (t) => tep.get(t) ?? null, ghi: async (t, n) => void tep.set(t, n) }
  return { tep, kho }
}
const kiemVe = async (ve: string) => {
  if (ve === 've-chu') return { email: EMAIL, email_verified: true }
  if (ve === 've-la') return { email: 'la@vi.du', email_verified: true }
  if (ve === 've-chua-xac-minh') return { email: EMAIL, email_verified: false }
  throw new Error('vé hỏng')
}
const may = (kho: KhoKenh, khoa = KHOA) => taoXuLy({ KENH_YT_KHOA: khoa, KENH_YT_EMAIL: EMAIL }, { kho, kiemVe })

const video = (id: string, taiLen: string) => ({
  id, tieuDe: id, trangThai: 'public', taiLen, gioDang: taiLen, henGio: false, thoiLuongGiay: 600,
  luotXem: 5, thich: 1, binhLuan: 0, phutXem: 3, tbGiay: 92, phanTramXem: 14, dangKyMoi: 0, thuMuc: null,
})
const goi = (): DuLieuKenh =>
  ({
    phienBan: 1, taoLuc: '2026-11-28T03:00:00Z',
    kenh: { ten: 'The Ancient You', dangKy: 76, luotXemKenh: 3, soVideoCongKhai: 2 },
    phanTich: null,
    // video gia đình cũ (2024) phải bị máy chủ bỏ dù máy có lỡ gửi lên
    video: [video('moi', '2026-11-25T07:38:00Z'), video('gia-dinh-cu', '2024-05-14T08:23:00Z')],
    deTai: [{ so: 1, trangThai: 'xong', ngay: '25/11/2026', thuMuc: '01_toothaches', tieuDe: 'T', dich: 'D', kieu: 'K', uuTien: false, tuongTu: '', nguon: '' }],
    sanXuat: [{ thuMuc: '99_cu', so: 99, videoId: 'gia-dinh-cu', trangThaiYT: 'public', gioDang: '2024-05-14T08:23:00Z' } as never],
    baoCao: [{ so: '01', ngay: '28/11/2026', ten: 'Báo cáo', tep: '01-BAO-CAO-X.md', tomTat: '', noiDung: '# [01]', dem: false }],
    ghiChu: [],
  }) as unknown as DuLieuKenh

const day = (h: ReturnType<typeof may>, than: string, khoa = KHOA) =>
  h(new Request('https://x/api/day', { method: 'POST', headers: { authorization: `Bearer ${khoa}` }, body: than }))
const doc = (h: ReturnType<typeof may>, ve?: string) =>
  h(new Request('https://x/api/du-lieu', { headers: ve ? { authorization: `Bearer ${ve}` } : {} }))

describe('Đẩy dữ liệu lên (POST /api/day)', () => {
  it('sai mã → 401, không ghi gì', async () => {
    const { tep, kho } = khoNho()
    expect((await day(may(kho), JSON.stringify(goi()), 'sai')).status).toBe(401)
    expect(tep.size).toBe(0)
  })

  it('bí mật trên máy chủ dính xuống dòng ở cuối (đặt qua PowerShell) vẫn nhận đúng mã', async () => {
    const { kho } = khoNho()
    expect((await day(may(kho, KHOA + '\r\n'), JSON.stringify(goi()))).status).toBe(200)
  })

  it('máy chủ chưa đặt mã (hoặc mã ngắn) → 503', async () => {
    const { kho } = khoNho()
    expect((await day(may(kho, 'ngan'), JSON.stringify(goi()), 'ngan')).status).toBe(503)
  })

  it('đúng mã → lưu, bỏ video tải lên trước 01/11/2026 và gỡ liên kết của nó', async () => {
    const { tep, kho } = khoNho()
    const r = await day(may(kho), JSON.stringify(goi()))
    expect(r.status).toBe(200)
    expect(await r.json()).toMatchObject({ ok: true, soVideo: 1 })
    const luu = JSON.parse(tep.get('du-lieu.json')!) as DuLieuKenh
    expect(luu.video.map((v) => v.id)).toEqual(['moi'])
    expect(JSON.stringify(luu)).not.toContain('gia-dinh-cu')
    expect(JSON.parse(tep.get('lich-su.json')!)).toEqual([{ ngay: '2026-11-28', dangKy: 76, luotXem: 5, phutXem: 3, soVideo: 1 }])
  })

  it('đẩy 2 lần cùng ngày → lịch sử chỉ 1 mốc (thay số mới), khác ngày → thêm mốc', async () => {
    const { tep, kho } = khoNho()
    const h = may(kho)
    await day(h, JSON.stringify(goi()))
    await day(h, JSON.stringify({ ...goi(), kenh: { ...goi().kenh, dangKy: 80 } }))
    await day(h, JSON.stringify({ ...goi(), taoLuc: '2026-11-29T03:00:00Z' }))
    const ls = JSON.parse(tep.get('lich-su.json')!)
    expect(ls.map((m: { ngay: string; dangKy: number }) => [m.ngay, m.dangKy])).toEqual([['2026-11-28', 80], ['2026-11-29', 76]])
  })

  it('dữ liệu sai kiểu → 400, giữ nguyên bản cũ', async () => {
    const { tep, kho } = khoNho()
    const h = may(kho)
    await day(h, JSON.stringify(goi()))
    const cu = tep.get('du-lieu.json')
    expect((await day(h, '{"phienBan":2}')).status).toBe(400)
    expect((await day(h, 'không phải json')).status).toBe(400)
    expect((await day(h, JSON.stringify({ ...goi(), video: [{ id: 'x' }] }))).status).toBe(400)
    expect(tep.get('du-lieu.json')).toBe(cu)
  })

  it('quá 4 MB → 413', async () => {
    const { kho } = khoNho()
    expect((await day(may(kho), 'x'.repeat(4_000_001))).status).toBe(413)
  })

  it('GET /api/day → 405', async () => {
    const { kho } = khoNho()
    expect((await may(kho)(new Request('https://x/api/day'))).status).toBe(405)
  })
})

describe('Trang web đọc dữ liệu (GET /api/du-lieu)', () => {
  it('chưa đăng nhập / vé hỏng → 401', async () => {
    const { kho } = khoNho()
    expect((await doc(may(kho))).status).toBe(401)
    expect((await doc(may(kho), 've-hong')).status).toBe(401)
  })

  it('tài khoản khác hoặc email chưa xác minh → 403', async () => {
    const { kho } = khoNho()
    expect((await doc(may(kho), 've-la')).status).toBe(403)
    expect((await doc(may(kho), 've-chua-xac-minh')).status).toBe(403)
  })

  it('mã đẩy dữ liệu KHÔNG dùng để đọc được', async () => {
    const { kho } = khoNho()
    const h = may(kho)
    await day(h, JSON.stringify(goi()))
    expect((await doc(h, KHOA)).status).toBe(401)
  })

  it('đúng chủ → trả dữ liệu + lịch sử; chưa có thì duLieu null', async () => {
    const { kho } = khoNho()
    const h = may(kho)
    expect(await (await doc(h, 've-chu')).json()).toEqual({ duLieu: null, lichSu: [] })
    await day(h, JSON.stringify(goi()))
    const r = await doc(h, 've-chu')
    expect(r.headers.get('cache-control')).toBe('no-store')
    const d = await r.json()
    expect(d.duLieu.kenh.dangKy).toBe(76)
    expect(d.lichSu).toHaveLength(1)
  })

  it('đường dẫn lạ → 404', async () => {
    const { kho } = khoNho()
    expect((await may(kho)(new Request('https://x/api/khac'))).status).toBe(404)
  })
})
