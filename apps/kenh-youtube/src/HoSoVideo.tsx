// Hồ sơ video: một chỗ xem mọi thứ về một video (đề tài, sản xuất, YouTube, lịch, báo cáo đêm).
import { useEffect, useRef, type ReactNode } from 'react'
import type { DuLieuKenh } from './kieu'
import type { HoSo } from './lienKet'
import { lienKetBaoCao, lienKetMuc } from './diaChi'
import { gioVN, ngayVN, oTrongKeTiep } from './lich'
import { Chip, ChipHoSo, Hop, KhoiLenh, NhanTrangThai, buocTiep, cacBuoc, dangKyMoi, linkVideo, phanTram, phutGiay, soVN, thuGio } from './chung'

function Dong({ ten, children }: { ten: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 py-1 text-sm">
      <dt className="w-28 shrink-0 text-slate-500">{ten}</dt>
      <dd className="min-w-0 flex-1 break-words text-slate-800">{children}</dd>
    </div>
  )
}

function So({ ten, gt }: { ten: string; gt: string }) {
  return (
    <div className="min-w-0">
      <div className="truncate text-xs text-slate-500">{ten}</div>
      <div className="text-sm font-semibold text-slate-900 tabular-nums">{gt}</div>
    </div>
  )
}

const Xam = ({ children }: { children: ReactNode }) => <div className="text-sm text-slate-500">{children}</div>
const LienKet = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} className="mt-1 inline-block text-sm text-amber-700 hover:underline">
    {children}
  </a>
)
const nutNgoai = 'rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100'

export default function HoSoVideo({ khoa, hoSo, duLieu, dong }: { khoa: string; hoSo: HoSo[]; duLieu: DuLieuKenh; dong: () => void }) {
  const h = hoSo.find((x) => x.khoa === khoa)
  const khung = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const phim = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dong()
    }
    window.addEventListener('keydown', phim)
    const cu = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    khung.current?.focus()
    return () => {
      window.removeEventListener('keydown', phim)
      document.body.style.overflow = cu
    }
  }, [dong])

  const v = h?.video ?? null
  const s = h?.sanXuat ?? null
  const d = h?.deTai ?? null
  const thuMuc = s?.thuMuc ?? d?.thuMuc ?? null
  const buoc = s ? cacBuoc(s) : []
  const tiep = buocTiep(buoc)
  const trong = oTrongKeTiep(new Date(), duLieu.video)

  return (
    <div className="fixed inset-0 z-40">
      <button type="button" aria-label="Đóng hồ sơ" onClick={dong} className="absolute inset-0 h-full w-full cursor-default bg-slate-900/40" />
      <div
        ref={khung}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Hồ sơ video"
        className="absolute top-0 right-0 flex h-full w-full flex-col bg-slate-50 shadow-xl outline-none sm:w-[520px]"
      >
        <div className="flex items-start gap-3 border-b border-slate-200 bg-white p-4">
          <div className="min-w-0 flex-1">
            {h ? (
              <>
                <div className="text-xs break-words text-slate-500">{thuMuc ?? (h.so != null ? `Video ${String(h.so).padStart(2, '0')}` : 'Video ngoài thư mục sản xuất')}</div>
                <h2 className="text-base leading-snug font-semibold break-words text-slate-900">{h.tieuDe}</h2>
                <div className="mt-2">
                  <ChipHoSo h={h} />
                </div>
              </>
            ) : (
              <h2 className="text-base font-semibold text-slate-900">Không tìm thấy hồ sơ</h2>
            )}
          </div>
          <button type="button" aria-label="Đóng" onClick={dong} className="shrink-0 rounded-md border border-slate-300 px-2.5 py-1 text-slate-600 hover:bg-slate-100">
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {!h && <Xam>Hồ sơ này không còn trong dữ liệu. Thử tải lại dữ liệu.</Xam>}

          {h && (
            <Hop tieuDe="Đề tài">
              {d ? (
                <>
                  <div className="font-medium break-words text-slate-900">{d.tieuDe}</div>
                  {d.dich && <div className="text-sm break-words text-slate-600">{d.dich}</div>}
                  <dl className="mt-2">
                    <Dong ten="Số đề tài">
                      {d.so}
                      {d.uuTien ? ' ★' : ''}
                    </Dong>
                    {d.kieu && <Dong ten="Kiểu">{d.kieu}</Dong>}
                    {d.tuongTu && <Dong ten="Video tương tự">{d.tuongTu}</Dong>}
                    {d.nguon && <Dong ten="Nguồn thật">{d.nguon}</Dong>}
                  </dl>
                  <LienKet href={lienKetMuc('de-tai', { so: String(d.so) })}>Xem trong kho đề tài →</LienKet>
                </>
              ) : (
                <Xam>Chưa có đề tài ghi cho video này.</Xam>
              )}
            </Hop>
          )}

          {h && (
            <Hop tieuDe="Sản xuất">
              {s ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {buoc.map((b) => (
                      <Chip key={b.ten} mau={b.canhBao ? 'cam' : b.xong ? 'xanhla' : 'xam'}>
                        {b.xong ? '✓' : '✗'} {b.ten}
                        {b.chiTiet && b.ten !== 'YouTube' ? ` (${b.chiTiet})` : ''}
                      </Chip>
                    ))}
                  </div>
                  <dl className="mt-2">
                    <Dong ten="Việc tiếp">{tiep ? tiep.ten : 'Xong cả 9 bước'}</Dong>
                    <Dong ten="Số từ lời dẫn">{s.loiDan ? soVN(s.soTuLoiDan) : '–'}</Dong>
                    <Dong ten="Ảnh / câu lệnh">
                      {s.soAnh}/{s.soCauLenh}
                    </Dong>
                    {s.noiDungChinh && <Dong ten="Nội dung chính">{s.noiDungChinh}</Dong>}
                    <Dong ten="Sửa lần cuối">{gioVN(s.capNhat)}</Dong>
                  </dl>
                  <LienKet href={lienKetMuc('san-xuat')}>Xem mục Sản xuất →</LienKet>
                </>
              ) : (
                <Xam>Chưa có thư mục sản xuất.</Xam>
              )}
            </Hop>
          )}

          {h && (
            <Hop tieuDe="YouTube">
              {v ? (
                <>
                  <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                    <NhanTrangThai v={v} />
                    <span className="text-slate-700">{thuGio(v.gioDang)}</span>
                    <span className="text-slate-500">· dài {phutGiay(v.thoiLuongGiay)}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <So ten="Lượt xem" gt={soVN(v.luotXem)} />
                    <So ten="Phút xem" gt={soVN(v.phutXem)} />
                    <So ten="TB/lượt" gt={phutGiay(v.tbGiay)} />
                    <So ten="% xem" gt={phanTram(v.phanTramXem)} />
                    <So ten="+ĐK" gt={dangKyMoi(v.dangKyMoi)} />
                    <So ten="Thích" gt={soVN(v.thich)} />
                    <So ten="Bình luận" gt={soVN(v.binhLuan)} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href={linkVideo(v.id)} target="_blank" rel="noopener noreferrer" className={nutNgoai}>
                      Mở trên YouTube ↗
                    </a>
                    <a href={`https://studio.youtube.com/video/${v.id}/edit`} target="_blank" rel="noopener noreferrer" className={nutNgoai}>
                      Mở trong Studio ↗
                    </a>
                  </div>
                </>
              ) : (
                <>
                  <Xam>Chưa tải lên YouTube.</Xam>
                  {thuMuc && trong && (
                    <div className="mt-2 space-y-1">
                      <div className="text-xs text-slate-500">Lệnh đăng, hẹn vào ô trống kế tiếp ({trong.nhan}):</div>
                      <KhoiLenh van={`python tools/dang_youtube.py ${thuMuc} "${ngayVN(trong.luc)} 02:00"`} />
                    </div>
                  )}
                </>
              )}
            </Hop>
          )}

          {v && (
            <Hop tieuDe="Lịch">
              <div className="text-sm text-slate-800">
                {v.henGio ? 'Đã hẹn vào ' : v.trangThai === 'public' ? 'Đã đăng lúc ' : 'Giờ ghi nhận: '}
                {thuGio(v.gioDang)}
              </div>
              <LienKet href={lienKetMuc('lich')}>Xem trên lịch →</LienKet>
            </Hop>
          )}

          {h && h.baoCaoDem.length > 0 && (
            <Hop tieuDe="Báo cáo đêm">
              <ul className="space-y-1">
                {h.baoCaoDem.map((b) => (
                  <li key={b.tep} className="text-sm break-words">
                    <a href={lienKetBaoCao(b.tep)} className="text-amber-700 hover:underline">
                      [{b.so}] {b.ten}
                    </a>
                    <span className="text-slate-500"> · {b.ngay}</span>
                  </li>
                ))}
              </ul>
            </Hop>
          )}
        </div>
      </div>
    </div>
  )
}
