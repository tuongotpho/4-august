// Nối các phần dữ liệu thành "hồ sơ video": một video = đề tài + thư mục sản xuất + video YouTube + báo cáo đêm.
// Khoá chung là tên thư mục NN_slug (DE-TAI ghi thư mục, xuat_kenh.py nối video YouTube với thư mục theo tiêu đề).
// Video YouTube không khớp thư mục nào vẫn có hồ sơ riêng (khoá = "yt:" + id).
import type { BaoCao, DeTai, DuLieuKenh, SanXuat, VideoKenh } from './kieu'

export interface HoSo {
  /** thuMuc, hoặc "yt:<id>" nếu video không có thư mục, hoặc "dt:<số>" nếu đề tài đang làm mà chưa có thư mục */
  khoa: string
  so: number | null
  tieuDe: string
  deTai: DeTai | null
  sanXuat: SanXuat | null
  video: VideoKenh | null
  baoCaoDem: BaoCao[]
}

/** Số video trong tên báo cáo đêm: NN-BAO-CAO-DEM-DD-MM-VIDEO-<số>.md */
export function soVideoCuaBaoCao(b: BaoCao): number | null {
  const m = /VIDEO-(\d+)/i.exec(b.tep)
  return m ? Number(m[1]) : null
}

export function dungHoSo(d: DuLieuKenh): HoSo[] {
  const theoKhoa = new Map<string, HoSo>()
  const lay = (khoa: string, so: number | null, tieuDe: string) => {
    let h = theoKhoa.get(khoa)
    if (!h) theoKhoa.set(khoa, (h = { khoa, so, tieuDe, deTai: null, sanXuat: null, video: null, baoCaoDem: [] }))
    return h
  }
  for (const s of d.sanXuat) lay(s.thuMuc, s.so, s.tieuDe ?? s.thuMuc).sanXuat = s
  for (const t of d.deTai) {
    if (t.trangThai === 'cho') continue
    const h = lay(t.thuMuc ?? `dt:${t.so}`, t.thuMuc ? Number(t.thuMuc.slice(0, 2)) : null, t.tieuDe)
    h.deTai = t
    if (!h.sanXuat) h.tieuDe = t.tieuDe
  }
  for (const v of d.video) {
    const h = lay(v.thuMuc ?? `yt:${v.id}`, v.thuMuc ? Number(v.thuMuc.slice(0, 2)) : null, v.tieuDe)
    h.video = v
    h.tieuDe = v.tieuDe // tiêu đề trên YouTube là tên chính thức
  }
  const ds = [...theoKhoa.values()]
  for (const b of d.baoCao.filter((x) => x.dem)) {
    const so = soVideoCuaBaoCao(b)
    const h = ds.find((x) => (so != null && x.so === so) || (x.sanXuat && b.noiDung.includes(x.sanXuat.thuMuc)))
    h?.baoCaoDem.push(b)
  }
  // mới nhất trên; hồ sơ không số (video lạ) xuống cuối
  return ds.sort((a, b) => (b.so ?? -1) - (a.so ?? -1) || a.khoa.localeCompare(b.khoa))
}

/** Tìm hồ sơ chứa một đề tài / thư mục / video (để mọi thẻ cùng mở một hồ sơ) */
export function timHoSo(ds: HoSo[], q: { thuMuc?: string | null; videoId?: string | null; soDeTai?: number | null }): HoSo | undefined {
  return ds.find(
    (h) =>
      (q.thuMuc && h.sanXuat?.thuMuc === q.thuMuc) ||
      (q.thuMuc && h.khoa === q.thuMuc) ||
      (q.videoId && h.video?.id === q.videoId) ||
      (q.soDeTai != null && h.deTai?.so === q.soDeTai),
  )
}
