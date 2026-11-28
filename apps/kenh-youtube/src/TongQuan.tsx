import type { DuLieuKenh, DongPhanTich, MocLichSu, VideoKenh } from './kieu'
import { gioVN, thuVN } from './lich'
import { Chip, Hop, HopVang, MAU_APP, phutGiay, soVN } from './chung'

const TEN_NGUON: Record<string, string> = {
  YT_SEARCH: 'Tìm kiếm YouTube',
  YT_CHANNEL: 'Trang kênh',
  SUBSCRIBER: 'Người đăng ký',
  RELATED_VIDEO: 'Video đề xuất',
  YT_OTHER_PAGE: 'Trang khác của YouTube',
  EXT_URL: 'Trang ngoài',
  NO_LINK_OTHER: 'Trực tiếp / khác',
  PLAYLIST: 'Danh sách phát',
  SHORTS: 'Shorts',
  NOTIFICATION: 'Thông báo',
}
const TEN_THIET_BI: Record<string, string> = { DESKTOP: 'Máy tính', MOBILE: 'Điện thoại', TABLET: 'Máy tính bảng', TV: 'TV' }

function NhanTrangThai({ v }: { v: VideoKenh }) {
  if (v.trangThai === 'public') return <Chip mau="xanhla">Công khai</Chip>
  if (v.trangThai === 'private' && v.henGio) return <Chip mau="xanhduong">Hẹn giờ</Chip>
  if (v.trangThai === 'private') return <Chip>Riêng tư</Chip>
  return <Chip mau="cam">Không công khai</Chip>
}

const phanTram = (n: number | null) => (n == null ? '–' : `${n.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`)
const dangKyMoi = (n: number | null) => (n == null ? '–' : n > 0 ? `+${soVN(n)}` : soVN(n))

function O({ nhan, so }: { nhan: string; so: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="text-xs text-slate-500">{nhan}</div>
      <div className="mt-1 truncate text-2xl font-bold" style={{ color: MAU_APP }}>
        {so}
      </div>
    </div>
  )
}

function BieuDoDangKy({ lichSu }: { lichSu: MocLichSu[] }) {
  const diem = lichSu.filter((m) => m.dangKy != null).slice(-30)
  if (diem.length < 2) return null
  const max = Math.max(...diem.map((m) => m.dangKy as number), 1)
  const W = 300
  const H = 80
  const rong = W / diem.length
  return (
    <div className="mt-3">
      <div className="mb-1 text-xs text-slate-500">Người đăng ký theo ngày</div>
      <svg viewBox={`0 0 ${W} ${H + 14}`} className="h-28 w-full" role="img" aria-label="Biểu đồ cột số đăng ký theo ngày">
        {diem.map((m, i) => {
          const cao = Math.max(2, ((m.dangKy as number) / max) * H)
          return (
            <g key={m.ngay}>
              <rect x={i * rong + rong * 0.15} y={H - cao} width={rong * 0.7} height={cao} fill={MAU_APP} rx="1">
                <title>{`${m.ngay}: ${soVN(m.dangKy)}`}</title>
              </rect>
            </g>
          )
        })}
        <text x="0" y={H + 11} fontSize="8" fill="#64748b">
          {diem[0].ngay}
        </text>
        <text x={W} y={H + 11} fontSize="8" fill="#64748b" textAnchor="end">
          {diem[diem.length - 1].ngay}
        </text>
      </svg>
    </div>
  )
}

function KhoiPhanTich({ tieuDe, dong, doiTen }: { tieuDe: string; dong: DongPhanTich[]; doiTen?: Record<string, string> }) {
  const tong = Math.max(...dong.map((d) => d.luot), 1)
  return (
    <Hop tieuDe={tieuDe}>
      {dong.length === 0 ? (
        <div className="text-sm text-slate-500">–</div>
      ) : (
        <ul className="space-y-2">
          {dong.map((d) => (
            <li key={d.ten} className="text-sm">
              <div className="flex justify-between gap-2">
                <span className="min-w-0 break-words">{doiTen?.[d.ten] ?? d.ten}</span>
                <span className="shrink-0 text-slate-600">{soVN(d.luot)}</span>
              </div>
              <div className="mt-0.5 h-1.5 rounded bg-slate-100">
                <div className="h-1.5 rounded" style={{ width: `${(d.luot / tong) * 100}%`, background: MAU_APP }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Hop>
  )
}

export default function TongQuan({ duLieu, lichSu }: { duLieu: DuLieuKenh; lichSu: MocLichSu[] }) {
  const video = [...duLieu.video].sort((a, b) => new Date(a.gioDang).getTime() - new Date(b.gioDang).getTime())
  const tongXem = duLieu.video.reduce((t, v) => t + v.luotXem, 0)
  const congKhai = duLieu.video.filter((v) => v.trangThai === 'public').length
  const henGio = duLieu.video.filter((v) => v.henGio).length
  const cuoi = lichSu[lichSu.length - 1]
  const truoc = lichSu[lichSu.length - 2]

  return (
    <div className="space-y-4">
      {duLieu.ghiChu.length > 0 && (
        <HopVang tieuDe="Cảnh báo của lần cập nhật gần nhất">
          <ul className="list-disc space-y-1 pl-5 break-words">
            {duLieu.ghiChu.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </HopVang>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <O nhan="Người đăng ký" so={duLieu.kenh.dangKy == null ? 'ẩn' : soVN(duLieu.kenh.dangKy)} />
        <O nhan="Lượt xem" so={soVN(tongXem)} />
        <O nhan="Video công khai" so={soVN(congKhai)} />
        <O nhan="Đang hẹn giờ" so={soVN(henGio)} />
      </div>

      {lichSu.length >= 2 && cuoi && truoc && (
        <Hop>
          <div className="text-sm text-slate-700">
            So với {truoc.ngay}:{' '}
            <b>{cuoi.dangKy != null && truoc.dangKy != null ? `${cuoi.dangKy - truoc.dangKy >= 0 ? '+' : ''}${soVN(cuoi.dangKy - truoc.dangKy)}` : '–'}</b> đăng ký,{' '}
            <b>{`${cuoi.luotXem - truoc.luotXem >= 0 ? '+' : ''}${soVN(cuoi.luotXem - truoc.luotXem)}`}</b> lượt xem
          </div>
          <BieuDoDangKy lichSu={lichSu} />
        </Hop>
      )}

      <Hop tieuDe="Các video">
        {video.length === 0 ? (
          <div className="text-sm text-slate-500">Chưa có video nào.</div>
        ) : (
          <>
            <div className="space-y-2 sm:hidden">
              {video.map((v) => (
                <div key={v.id} className="rounded-lg border border-slate-200 p-2">
                  <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" className="block break-words text-sm font-medium text-amber-700 underline">
                    {v.tieuDe}
                  </a>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <NhanTrangThai v={v} />
                    <span>
                      {thuVN(v.gioDang)} {gioVN(v.gioDang)}
                    </span>
                    <span>Dài {phutGiay(v.thoiLuongGiay)}</span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                    {[
                      ['Lượt xem', soVN(v.luotXem)],
                      ['Phút xem', soVN(v.phutXem)],
                      ['TB/lượt', phutGiay(v.tbGiay)],
                      ['% xem', phanTram(v.phanTramXem)],
                      ['+ĐK', dangKyMoi(v.dangKyMoi)],
                      ['Thích', soVN(v.thich)],
                    ].map(([n, s]) => (
                      <div key={n}>
                        <div className="text-slate-500">{n}</div>
                        <div className="font-semibold text-slate-800">{s}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto sm:block">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    {['Tiêu đề', 'Trạng thái', 'Đăng/hẹn', 'Thời lượng', 'Lượt xem', 'Phút xem', 'TB/lượt', '% xem', '+ĐK', 'Thích'].map((c) => (
                      <th key={c} className="px-2 py-2 font-medium whitespace-nowrap">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {video.map((v) => (
                    <tr key={v.id} className="border-b border-slate-100 align-top">
                      <td className="max-w-xs px-2 py-2 break-words">
                        <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" className="text-amber-700 underline">
                          {v.tieuDe}
                        </a>
                      </td>
                      <td className="px-2 py-2">
                        <NhanTrangThai v={v} />
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        {thuVN(v.gioDang)} {gioVN(v.gioDang)}
                      </td>
                      <td className="px-2 py-2">{phutGiay(v.thoiLuongGiay)}</td>
                      <td className="px-2 py-2">{soVN(v.luotXem)}</td>
                      <td className="px-2 py-2">{soVN(v.phutXem)}</td>
                      <td className="px-2 py-2">{phutGiay(v.tbGiay)}</td>
                      <td className="px-2 py-2">{phanTram(v.phanTramXem)}</td>
                      <td className="px-2 py-2">{dangKyMoi(v.dangKyMoi)}</td>
                      <td className="px-2 py-2">{soVN(v.thich)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Hop>

      {duLieu.phanTich && (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            <KhoiPhanTich tieuDe="Nguồn lượt xem" dong={duLieu.phanTich.nguonXem} doiTen={TEN_NGUON} />
            <KhoiPhanTich tieuDe="Quốc gia" dong={duLieu.phanTich.quocGia} />
            <KhoiPhanTich tieuDe="Thiết bị" dong={duLieu.phanTich.thietBi} doiTen={TEN_THIET_BI} />
          </div>
          <div className="text-xs text-slate-500">
            Từ {duLieu.phanTich.tu} đến {duLieu.phanTich.den}
          </div>
        </>
      )}
    </div>
  )
}
