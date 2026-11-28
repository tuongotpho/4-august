// Các app qua cổng (5 app của 4.August + the-visa + kênh YouTube). duongDan = đường dẫn con dưới cổng (vercel.json chuyển tiếp sang diaChiGoc).
// mau = màu nhận diện (giữ đúng màu chủ đạo app đang dùng — chốt 24/10/2026, báo cáo F:\AI\08-…).

export interface AppCon {
  ma: string
  ten: string
  moTa: string
  kyHieu: string
  mau: string
  /** Đường dẫn icon riêng của app (trong public/icons/) */
  icon?: string
  duongDan: string
  /** Địa chỉ Vercel cũ của app (vercel.json chuyển tiếp); app mới chỉ có trên Firebase thì bỏ trống */
  diaChiGoc?: string
  /** Địa chỉ Kết nối AI khi app đã chuyển sang Firebase (cùng tên miền với cổng); chưa có thì dùng diaChiGoc + '/mcp' */
  mcp?: string
  /** Trong "cài đặt riêng" của app có gì (mở bằng duongDan + ?cai-dat) */
  caiDat: string
  /** File khai báo app (manifest) của app; qua cổng được thay bằng manifest chung để cài từ trang nào cũng ra một app phạm vi "/" */
  manifest?: string
}

/** ?ve=<đường dẫn>: app gửi về trang chủ khi chưa đăng nhập; đăng nhập xong mở lại đúng chỗ.
 *  Chỉ nhận đường dẫn thuộc các app trong danh sách (không cho chuyển sang trang lạ). */
export function duongVeHopLe(ve: string | null): string | null {
  if (!ve || !ve.startsWith('/') || ve.startsWith('//')) return null
  return DS_APP.some((a) => ve.startsWith(a.duongDan)) ? ve : null
}

export const DS_APP: AppCon[] = [
  {
    ma: 'quyphong',
    ten: 'Quỹ phòng KTAT',
    moTa: 'Sổ thu – chi, công nợ ứng',
    kyHieu: 'QP',
    mau: '#1f4e78',
    icon: './icons/quyphong.png',
    duongDan: '/quy-phong/',
    diaChiGoc: 'https://quyphong.vercel.app',
    mcp: 'https://app-by-lethanh.web.app/quy-phong/mcp',
    caiDat: 'Kết nối AI: máy đã cho phép, nhật ký AI ghi / xoá',
    manifest: 'manifest.webmanifest',
  },
  {
    ma: 'antoan',
    ten: 'Quản lý công việc',
    moTa: 'Lịch công việc, thù lao, công nợ đối tác',
    kyHieu: 'CV',
    mau: '#0f766e',
    icon: './icons/antoan.svg',
    duongDan: '/lich-giang/',
    diaChiGoc: 'https://quanly-at.vercel.app',
    mcp: 'https://app-by-lethanh.web.app/lich-giang/mcp',
    caiDat: 'Nhập Excel, Google Calendar, bot Telegram, Kết nối AI, gộp đối tác, sao lưu',
    manifest: 'manifest.webmanifest',
  },
  {
    ma: 'tuongot-si',
    ten: 'Bán buôn tương ớt',
    moTa: 'Đơn hàng, khách, tồn kho',
    kyHieu: 'TƠ',
    mau: '#b91c1c',
    icon: './icons/tuongot-si.svg',
    duongDan: '/tuong-ot/',
    diaChiGoc: 'https://tuongot-si.vercel.app',
    mcp: 'https://app-by-lethanh.web.app/tuong-ot/mcp',
    caiDat: 'Thông tin in hoá đơn, tài khoản nhận tiền (mã QR), sao lưu, Kết nối AI',
    manifest: 'manifest.webmanifest',
  },
  {
    ma: 'hoadon',
    ten: 'Hoá đơn NPSC',
    moTa: 'Hồ sơ hoá đơn, tờ trình, ĐNTT',
    kyHieu: 'HĐ',
    mau: '#2563eb',
    icon: './icons/hoadon.png',
    duongDan: '/hoa-don/',
    diaChiGoc: 'https://hoadon-npsc.vercel.app',
    mcp: 'https://app-by-lethanh.web.app/hoa-don/mcp',
    caiDat: 'Danh sách lựa chọn, hàng cấm, quy tắc tiền, thông tin mẫu Word, sao lưu, bot Telegram, quyền của AI',
    manifest: 'site.webmanifest',
  },
  {
    ma: 'khaithue',
    ten: 'Khai thuế',
    moTa: 'Tờ khai quý, hoá đơn, sổ quỹ',
    kyHieu: 'KT',
    mau: '#047857',
    icon: './icons/khaithue.svg',
    duongDan: '/khai-thue/',
    diaChiGoc: 'https://khaithue.vercel.app',
    mcp: 'https://app-by-lethanh.web.app/khai-thue/mcp',
    caiDat: 'Kết nối AI, nhắc hạn nộp qua Telegram, người xem chung',
  },
  {
    ma: 'the-visa',
    ten: 'Chi tiêu thẻ',
    moTa: 'Sao kê thẻ tín dụng, biểu đồ, nhận xét',
    kyHieu: 'TV',
    mau: '#0b8a5f',
    icon: './icons/the-visa.svg',
    duongDan: '/the-visa/',
    diaChiGoc: 'https://the-visa-lethanh.vercel.app',
    mcp: 'https://app-by-lethanh.web.app/the-visa/mcp',
    caiDat: 'Tải sao kê PDF, các kỳ đã lưu, đổi nhóm giao dịch, Kết nối AI (MCP)',
  },
  {
    // App thứ 7 (28/11/2026): chỉ có trên Firebase, không có Kết nối AI. Dữ liệu do tools/xuat_kenh.py của dự án video đẩy lên.
    ma: 'kenh-youtube',
    ten: 'Kênh YouTube',
    moTa: 'The Ancient You: số liệu, lịch đăng, đề tài, sản xuất',
    kyHieu: 'YT',
    mau: '#b45309',
    icon: './icons/kenh-youtube.svg',
    duongDan: '/kenh-youtube/',
    caiDat: 'Cách cập nhật dữ liệu từ máy (python tools/xuat_kenh.py --day)',
    manifest: 'manifest.webmanifest',
  },
]
