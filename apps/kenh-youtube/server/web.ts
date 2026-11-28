// Máy chủ app Kênh YouTube (hàm "kenhyoutube" nhóm lethanh, hosting/functions/index.js). Đã bỏ tiền tố /kenh-youtube.
//   GET  /api/du-lieu  — trang web đọc dữ liệu: cần vé đăng nhập Firebase (project app-from-ai) + email trong KENH_YT_EMAIL
//   POST /api/day      — máy người dùng đẩy dữ liệu lên (tools/xuat_kenh.py --day): cần mã bí mật KENH_YT_KHOA
// Dữ liệu cất ở Cloud Storage bucket KENH_YT_BUCKET dưới kenh-youtube/ — luật Storage của bucket chỉ mở users/<uid>/
// cho trình duyệt, nên chỉ máy chủ (firebase-admin) đọc ghi được. Không có tệp dữ liệu nào trong public/.
import { createHash, timingSafeEqual } from 'node:crypto'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { kiemDuLieu, themMoc, TOI_DA_BYTE } from '../src/kiem'
import type { MocLichSu, PhanHoiDuLieu } from '../src/kieu'

export interface KhoKenh {
  doc(ten: string): Promise<string | null>
  ghi(ten: string, noiDung: string): Promise<void>
}
export interface ThongTinVe {
  email?: string
  email_verified?: boolean
}
type Env = Record<string, string | undefined>

const PROJECT = 'app-from-ai'
const TEP_DU_LIEU = 'du-lieu.json'
const TEP_LICH_SU = 'lich-su.json'

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })

let khoaGoogle: ReturnType<typeof createRemoteJWKSet> | null = null
async function kiemVeFirebase(ve: string): Promise<ThongTinVe> {
  khoaGoogle ??= createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'))
  const { payload } = await jwtVerify(ve, khoaGoogle, { issuer: `https://securetoken.google.com/${PROJECT}`, audience: PROJECT })
  return payload as ThongTinVe
}

type Tep = { download(): Promise<[Buffer]>; save(d: string, o: object): Promise<void> }
type Bucket = { file(p: string): Tep }

function khoFirebase(tenBucket: string): KhoKenh {
  let bucket: Promise<Bucket> | null = null
  const lay = () =>
    (bucket ??= (async () => {
      const app = (await import('firebase-admin/app' as string)) as { getApps(): unknown[]; initializeApp(): unknown }
      if (!app.getApps().length) app.initializeApp()
      const st = (await import('firebase-admin/storage' as string)) as { getStorage(): { bucket(t: string): Bucket } }
      return st.getStorage().bucket(tenBucket)
    })())
  return {
    async doc(ten) {
      try {
        return (await (await lay()).file('kenh-youtube/' + ten).download())[0].toString('utf8')
      } catch (e) {
        if ((e as { code?: number }).code === 404) return null
        throw e
      }
    },
    async ghi(ten, noiDung) {
      await (await lay()).file('kenh-youtube/' + ten).save(noiDung, { contentType: 'application/json; charset=utf-8', resumable: false })
    },
  }
}

/** So mã bí mật không lộ thời gian (băm trước để hai chuỗi luôn cùng độ dài) */
function dungKhoa(guiLen: string, that: string) {
  const a = createHash('sha256').update(guiLen).digest()
  const b = createHash('sha256').update(that).digest()
  return timingSafeEqual(a, b)
}

const layVe = (req: Request) => (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim()

export function taoXuLy(env: Env, tuyChon: { kho?: KhoKenh; kiemVe?: (ve: string) => Promise<ThongTinVe> } = {}) {
  const kho = tuyChon.kho ?? khoFirebase(env.KENH_YT_BUCKET ?? 'hoadon-npsc')
  const kiemVe = tuyChon.kiemVe ?? kiemVeFirebase
  const duocPhep = (env.KENH_YT_EMAIL ?? '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)

  const docLichSu = async (): Promise<MocLichSu[]> => {
    const t = await kho.doc(TEP_LICH_SU)
    return t ? (JSON.parse(t) as MocLichSu[]) : []
  }

  async function duLieu(req: Request) {
    const ve = layVe(req)
    if (!ve) return json({ loi: 'Chưa đăng nhập' }, 401)
    let tt: ThongTinVe
    try {
      tt = await kiemVe(ve)
    } catch {
      return json({ loi: 'Phiên đăng nhập hết hạn, đăng nhập lại' }, 401)
    }
    if (tt.email_verified !== true || !tt.email || !duocPhep.includes(tt.email.toLowerCase()))
      return json({ loi: `Tài khoản ${tt.email ?? '(không rõ)'} không được xem kênh này` }, 403)
    const t = await kho.doc(TEP_DU_LIEU)
    const kq: PhanHoiDuLieu = { duLieu: t ? JSON.parse(t) : null, lichSu: await docLichSu() }
    return json(kq)
  }

  async function day(req: Request) {
    // trim: đặt bí mật bằng ống dẫn PowerShell (Get-Content | firebase … --data-file -) gắn thêm xuống dòng ở cuối (lỗi 28/11/2026)
    const khoa = (env.KENH_YT_KHOA ?? '').trim()
    if (khoa.length < 32) return json({ loi: 'Máy chủ chưa đặt mã KENH_YT_KHOA (ít nhất 32 ký tự)' }, 503)
    if (!dungKhoa(layVe(req), khoa)) return json({ loi: 'Sai mã đẩy dữ liệu' }, 401)
    const than = await req.text()
    if (Buffer.byteLength(than) > TOI_DA_BYTE) return json({ loi: `Dữ liệu quá ${TOI_DA_BYTE} byte` }, 413)
    let d
    try {
      d = kiemDuLieu(JSON.parse(than))
    } catch (e) {
      return json({ loi: (e as Error).message }, 400)
    }
    const lichSu = themMoc(await docLichSu(), d)
    await kho.ghi(TEP_DU_LIEU, JSON.stringify(d))
    await kho.ghi(TEP_LICH_SU, JSON.stringify(lichSu))
    return json({ ok: true, soVideo: d.video.length, soDeTai: d.deTai.length, soThuMuc: d.sanXuat.length, soBaoCao: d.baoCao.length, soMoc: lichSu.length })
  }

  return async (req: Request): Promise<Response> => {
    try {
      const duong = new URL(req.url).pathname
      if (duong === '/api/du-lieu') return req.method === 'GET' ? await duLieu(req) : json({ loi: 'Chỉ GET' }, 405)
      if (duong === '/api/day') return req.method === 'POST' ? await day(req) : json({ loi: 'Chỉ POST' }, 405)
      return json({ loi: 'Không có' }, 404)
    } catch (e) {
      console.error(e)
      return json({ loi: 'Máy chủ lỗi' }, 500)
    }
  }
}
