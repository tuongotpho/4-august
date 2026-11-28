import { Hop, KhoiLenh } from './chung'

export default function CapNhat() {
  return (
    <div className="space-y-4">
      <Hop tieuDe="1. Cập nhật ngay: mở PowerShell, gõ:">
        <div className="space-y-2">
          <KhoiLenh van={'cd F:\\AI\\18.Claude_VIDEO_ytb'} />
          <KhoiLenh van="python tools/xuat_kenh.py --day" />
        </div>
      </Hop>
      <Hop tieuDe="2. Tự động">
        <p className="text-sm text-slate-700">Lịch chạy đêm tự gọi lệnh này sau mỗi video.</p>
      </Hop>
      <Hop tieuDe="3. Chỉ xem trên máy, không đẩy lên">
        <KhoiLenh van="python tools/xuat_kenh.py" />
      </Hop>
      <Hop tieuDe="4. Dữ liệu cất ở đâu">
        <p className="text-sm text-slate-700">Dữ liệu cất trên máy chủ, chỉ tài khoản được phép đọc được sau khi đăng nhập — không có tệp công khai.</p>
      </Hop>
    </div>
  )
}
