// Dữ liệu kênh do máy người dùng xuất (F:\AI\18.Claude_VIDEO_ytb\tools\xuat_kenh.py) rồi đẩy lên máy chủ.
// Giờ luôn lưu dạng ISO UTC; giao diện đổi sang giờ Việt Nam khi hiển thị.

export type TrangThaiYT = 'public' | 'private' | 'unlisted'

export interface VideoKenh {
  id: string
  tieuDe: string
  trangThai: TrangThaiYT
  /** Lúc tải lên (snippet.publishedAt) — chỉ nhận video tải lên từ 01/11/2026 */
  taiLen: string
  /** Lúc công khai: giờ hẹn (status.publishAt) nếu đang hẹn, không thì lúc đăng */
  gioDang: string
  henGio: boolean
  thoiLuongGiay: number | null
  luotXem: number
  thich: number
  binhLuan: number
  /** Số liệu Analytics (chậm 1–2 ngày); null = chưa có */
  phutXem: number | null
  tbGiay: number | null
  phanTramXem: number | null
  dangKyMoi: number | null
  /** Thư mục video trên máy (NN_slug) nếu khớp tiêu đề */
  thuMuc: string | null
}

export interface DongPhanTich {
  ten: string
  luot: number
}

export interface PhanTich {
  tu: string
  den: string
  nguonXem: DongPhanTich[]
  quocGia: DongPhanTich[]
  thietBi: DongPhanTich[]
}

export type TrangThaiDeTai = 'xong' | 'dang' | 'cho'

export interface DeTai {
  so: number
  trangThai: TrangThaiDeTai
  /** dd/mm/yyyy ghi trong DE-TAI-CHO-LAM.md */
  ngay: string | null
  thuMuc: string | null
  tieuDe: string
  dich: string
  kieu: string
  /** ★ = video tương tự ≥ 1 triệu lượt xem */
  uuTien: boolean
  tuongTu: string
  nguon: string
}

export interface SanXuat {
  thuMuc: string
  so: number
  /** Tiêu đề YouTube trong metadata_youtube.md */
  tieuDe: string | null
  noiDungChinh: string | null
  loiDan: boolean
  soTuLoiDan: number
  giong: boolean
  soCauLenh: number
  soAnh: number
  video: boolean
  phuDe: boolean
  thumbnail: boolean
  metadata: boolean
  videoId: string | null
  trangThaiYT: TrangThaiYT | null
  gioDang: string | null
  /** Lần sửa tệp gần nhất trong thư mục (ISO) */
  capNhat: string
}

export interface BaoCao {
  /** "01", "02"… */
  so: string
  ngay: string
  ten: string
  tep: string
  tomTat: string
  /** Nội dung markdown đầy đủ */
  noiDung: string
  /** Báo cáo lần chạy đêm (NN-BAO-CAO-DEM-*.md) */
  dem: boolean
}

export interface ThongTinKenh {
  ten: string
  dangKy: number | null
  luotXemKenh: number
  soVideoCongKhai: number
}

export interface DuLieuKenh {
  phienBan: 1
  taoLuc: string
  kenh: ThongTinKenh
  phanTich: PhanTich | null
  video: VideoKenh[]
  deTai: DeTai[]
  sanXuat: SanXuat[]
  baoCao: BaoCao[]
  /** Cảnh báo của lần xuất (vd không gọi được API) */
  ghiChu: string[]
}

/** Một mốc mỗi ngày (giờ VN), máy chủ tự ghi khi nhận dữ liệu — để xem số đăng ký / lượt xem tăng theo ngày */
export interface MocLichSu {
  ngay: string
  dangKy: number | null
  luotXem: number
  phutXem: number
  soVideo: number
}

export interface PhanHoiDuLieu {
  duLieu: DuLieuKenh | null
  lichSu: MocLichSu[]
}
