import type { ReactNode } from 'react'
import type { DuLieuKenh, DongPhanTich, MocLichSu } from './kieu'
import type { HoSo } from './lienKet'
import { cacOLich, henLechLich, oTrongKeTiep, gioVN } from './lich'
import { Chip, Hop, LinkHoSo, MAU_APP, XemTatCa, kieuHoSo, ngayNgan, rutGon, soVN, viecTiep } from './chung'
import { lienKetHoSo, lienKetMuc } from './diaChi'
import BangVideo from './BangVideo'
import LichThang from './LichThang'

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

function Kpi({ nhan, so, phu, href }: { nhan: string; so: string; phu?: string; href: string }) {
  return (
    <a href={href} className="block min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 hover:border-amber-600">
      <div className="truncate text-xs text-slate-500">{nhan}</div>
      <div className="truncate text-xl leading-tight font-semibold text-slate-900 tabular-nums">{so}</div>
      <div className="h-4 truncate text-xs text-slate-500">{phu ?? ''}</div>
    </a>
  )
}

function ThanhPhanTram({ tieuDe, dong, doiTen }: { tieuDe: string; dong: DongPhanTich[]; doiTen?: Record<string, string> }) {
  const tong = dong.reduce((t, d) => t + d.luot, 0)
  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-xs font-semibold text-slate-600">{tieuDe}</h3>
      {dong.length === 0 || tong <= 0 ? (
        <div className="text-sm text-slate-500">Chưa có số liệu</div>
      ) : (
        <ul className="space-y-1.5">
          {dong.map((d) => {
            const pt = (d.luot / tong) * 100
            return (
              <li key={d.ten} className="text-xs">
                <div className="flex justify-between gap-2">
                  <span className="min-w-0 break-words text-slate-700">{doiTen?.[d.ten] ?? d.ten}</span>
                  <span className="shrink-0 text-slate-600 tabular-nums">
                    {soVN(d.luot)} · {pt.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%
                  </span>
                </div>
                <svg className="mt-0.5 block h-1.5 w-full" aria-hidden="true">
                  <rect width="100%" height="6" rx="3" fill="#f1f5f9" />
                  <rect width={`${pt}%`} height="6" rx="3" fill={MAU_APP} />
                </svg>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function DuongXuHuong({ ten, diem }: { ten: string; diem: { ngay: string; gt: number }[] }) {
  if (diem.length < 2) return null
  const W = 400
  const H = 100
  const min = Math.min(...diem.map((d) => d.gt))
  const max = Math.max(...diem.map((d) => d.gt))
  const bien = max - min || 1
  const toa = diem.map((d, i) => `${(i / (diem.length - 1)) * W},${H - 6 - ((d.gt - min) / bien) * (H - 12)}`)
  return (
    <div className="min-w-0">
      <div className="mb-1 flex justify-between text-xs text-slate-600">
        <span className="font-medium">{ten}</span>
        <span className="tabular-nums">
          {soVN(min)} → {soVN(max)}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-28 w-full rounded bg-slate-50" role="img" aria-label={`Biểu đồ đường: ${ten} theo ngày`}>
        <polyline points={`0,${H} ${toa.join(' ')} ${W},${H}`} fill={MAU_APP} fillOpacity="0.12" stroke="none" />
        <polyline points={toa.join(' ')} fill="none" stroke={MAU_APP} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-0.5 flex justify-between text-xs text-slate-500">
        <span>{diem[0].ngay}</span>
        <span>{diem[diem.length - 1].ngay}</span>
      </div>
    </div>
  )
}

interface Viec {
  khoa: string
  chip: ReactNode
  noiDung: ReactNode
}

const linkHoSo = (h: HoSo, chu?: string) => (
  <a href={lienKetHoSo(h.khoa)} className="text-amber-700 hover:underline">
    {chu ?? `${h.so != null ? `${String(h.so).padStart(2, '0')} · ` : ''}${rutGon(h.tieuDe, 60)}`}
  </a>
)

export default function TongQuan({ duLieu, lichSu, hoSo }: { duLieu: DuLieuKenh; lichSu: MocLichSu[]; hoSo: HoSo[] }) {
  const bayGio = new Date()
  const video = duLieu.video
  const congKhai = video.filter((v) => v.trangThai === 'public')
  const tongXem = video.reduce((t, v) => t + v.luotXem, 0)
  const coPhut = video.some((v) => v.phutXem != null)
  const tongPhut = video.reduce((t, v) => t + (v.phutXem ?? 0), 0)
  const henGio = video.filter((v) => v.henGio).length
  const trong = oTrongKeTiep(bayGio, video)
  const choSao = duLieu.deTai.filter((d) => d.uuTien && d.trangThai === 'cho').length
  const dangLam = hoSo.filter((h) => kieuHoSo(h) === 'dang-lam')
  const choDang = hoSo.filter((h) => kieuHoSo(h) === 'cho-dang')
  const cuoi = lichSu[lichSu.length - 1]
  const truoc = lichSu[lichSu.length - 2]
  const deltaDk = cuoi && truoc && cuoi.dangKy != null && truoc.dangKy != null ? cuoi.dangKy - truoc.dangKy : null
  const bieuDo = [...congKhai].sort((a, b) => new Date(a.gioDang).getTime() - new Date(b.gioDang).getTime())
  const maxXem = Math.max(...bieuDo.map((v) => v.luotXem), 1)
  const diemLS = lichSu.slice(-60)

  // ---- Việc cần làm (tự sinh) ----
  const gioiHan = bayGio.getTime() + 28 * 86400_000
  const oTrong4Tuan = cacOLich(bayGio, video, 8).filter((o) => !o.video.length && new Date(o.luc).getTime() < gioiHan).length
  const viec: Viec[] = []
  for (const h of dangLam) {
    viec.push({ khoa: `dl-${h.khoa}`, chip: <Chip mau="cam">Đang làm</Chip>, noiDung: <>{linkHoSo(h)} — việc tiếp: {viecTiep(h)}</> })
  }
  for (const h of choDang) {
    viec.push({
      khoa: `cd-${h.khoa}`,
      chip: <Chip>Chờ đăng</Chip>,
      noiDung: (
        <>
          {linkHoSo(h)} — đã làm xong, chưa đăng{trong ? `; ô trống kế tiếp: ${ngayNgan(trong.luc)} 02:00` : ''}
        </>
      ),
    })
  }
  for (const v of henLechLich(video)) {
    const h = hoSo.find((x) => x.video?.id === v.id)
    viec.push({
      khoa: `lech-${v.id}`,
      chip: <Chip mau="cam">Lệch lịch</Chip>,
      noiDung: (
        <>
          {h ? linkHoSo(h) : v.tieuDe} — hẹn {gioVN(v.gioDang)}, không đúng T4/T7 02:00
        </>
      ),
    })
  }
  if (oTrong4Tuan > 0) {
    viec.push({
      khoa: 'o-trong',
      chip: <Chip>Lịch</Chip>,
      noiDung: (
        <a href={lienKetMuc('lich')} className="text-amber-700 hover:underline">
          Còn {oTrong4Tuan} ô T4/T7 trống trong 4 tuần tới
        </a>
      ),
    })
  }
  duLieu.ghiChu.forEach((g, i) => viec.push({ khoa: `gc-${i}`, chip: <Chip mau="cam">Cảnh báo</Chip>, noiDung: <span className="text-slate-700">{g}</span> }))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-8">
        <Kpi
          nhan="Người đăng ký"
          so={duLieu.kenh.dangKy == null ? 'ẩn' : soVN(duLieu.kenh.dangKy)}
          phu={deltaDk != null && truoc ? `${deltaDk >= 0 ? '▲ +' : '▼ '}${soVN(deltaDk)} so với ${truoc.ngay}` : undefined}
          href={lienKetMuc('video')}
        />
        <Kpi nhan="Lượt xem" so={soVN(tongXem)} href={lienKetMuc('video')} />
        <Kpi nhan="Phút xem" so={coPhut ? soVN(tongPhut) : '–'} href={lienKetMuc('video')} />
        <Kpi nhan="Video công khai" so={soVN(congKhai.length)} href={lienKetMuc('video', { loc: 'cong-khai' })} />
        <Kpi nhan="Đang hẹn giờ" so={soVN(henGio)} href={lienKetMuc('video', { loc: 'hen' })} />
        <Kpi nhan="Ô trống kế tiếp" so={trong ? ngayNgan(trong.luc) : '–'} phu={trong ? '02:00' : undefined} href={lienKetMuc('lich')} />
        <Kpi nhan="Đề tài ★ còn chờ" so={soVN(choSao)} href={lienKetMuc('de-tai', { loc: 'cho', sao: '1' })} />
        <Kpi nhan="Đang sản xuất" so={soVN(dangLam.length)} href={lienKetMuc('san-xuat')} />
      </div>

      <Hop tieuDe="Việc cần làm" phai={<XemTatCa href={lienKetMuc('san-xuat')} />}>
        {viec.length === 0 ? (
          <div className="text-sm text-slate-500">Không có việc tồn.</div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {viec.map((v) => (
              <li key={v.khoa} className="flex items-start gap-3 py-2 text-sm first:pt-0 last:pb-0">
                <span className="w-24 shrink-0">{v.chip}</span>
                <div className="min-w-0 flex-1 break-words">{v.noiDung}</div>
              </li>
            ))}
          </ul>
        )}
      </Hop>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-4">
          <Hop tieuDe="Video" phai={<XemTatCa href={lienKetMuc('video')} />}>
            <BangVideo video={video} gon />
          </Hop>
          <Hop tieuDe="Lượt xem từng video" phai={<XemTatCa href={lienKetMuc('video', { loc: 'cong-khai' })} />}>
            {bieuDo.length === 0 ? (
              <div className="text-sm text-slate-500">Chưa có video công khai.</div>
            ) : (
              <ul className="space-y-1.5">
                {bieuDo.map((v) => (
                  <li key={v.id} className="flex items-center gap-2 text-xs">
                    <span className="w-28 shrink-0 truncate sm:w-72" title={v.tieuDe}>
                      <LinkHoSo q={{ videoId: v.id }}>{rutGon(v.tieuDe, 40)}</LinkHoSo>
                    </span>
                    <svg className="block h-3.5 min-w-0 flex-1" aria-hidden="true">
                      <rect width="100%" height="14" rx="3" fill="#f1f5f9" />
                      <rect width={`${(v.luotXem / maxXem) * 100}%`} height="14" rx="3" fill={MAU_APP} />
                    </svg>
                    <span className="w-14 shrink-0 text-right font-medium text-slate-800 tabular-nums">{soVN(v.luotXem)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Hop>
        </div>

        <div className="min-w-0 space-y-4">
          <LichThang video={video} chuyen gon xemTatCa />
          <Hop tieuDe="Nguồn xem và thiết bị">
            <div className="space-y-4">
              <ThanhPhanTram tieuDe="Nguồn lượt xem" dong={duLieu.phanTich?.nguonXem ?? []} doiTen={TEN_NGUON} />
              <ThanhPhanTram tieuDe="Thiết bị" dong={duLieu.phanTich?.thietBi ?? []} doiTen={TEN_THIET_BI} />
              {duLieu.phanTich && (
                <div className="text-xs text-slate-500">
                  Số liệu từ {duLieu.phanTich.tu} đến {duLieu.phanTich.den}
                </div>
              )}
            </div>
          </Hop>
        </div>
      </div>

      {diemLS.length >= 2 && (
        <Hop tieuDe="Tăng trưởng theo ngày">
          <div className="grid gap-4 md:grid-cols-2">
            <DuongXuHuong ten="Người đăng ký" diem={diemLS.filter((m) => m.dangKy != null).map((m) => ({ ngay: m.ngay, gt: m.dangKy as number }))} />
            <DuongXuHuong ten="Lượt xem" diem={diemLS.map((m) => ({ ngay: m.ngay, gt: m.luotXem }))} />
          </div>
        </Hop>
      )}
    </div>
  )
}
