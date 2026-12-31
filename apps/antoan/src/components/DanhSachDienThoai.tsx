import { useMemo } from 'react'
import { caCuaLop, dinhDangTien, ngayVN, TEN_BUOI, tenCa, tenLop, thu, thuLao, trangThai, type LopGiang } from '../lib/model'
import { DemTask } from './NhiemVu'
import { NhanTrangThai, VIEN_TRANG_THAI } from './TheLop'

/** Danh sách lớp trên điện thoại: thẻ gom theo tháng. Đang chọn nhiều (`dangChon`): chạm thẻ = tick, không mở lớp. */
export default function DanhSachDienThoai({ ds, onMo, dangChon, chon, onChon }: {
  ds: LopGiang[]
  onMo: (l: LopGiang) => void
  dangChon: boolean
  chon: Set<string>
  onChon: (id: string) => void
}) {
  const thang = useMemo(() => {
    const m = new Map<string, LopGiang[]>()
    for (const l of ds) {
      const k = l.ngay.slice(0, 7)
      const co = m.get(k)
      if (co) co.push(l)
      else m.set(k, [l])
    }
    return [...m]
  }, [ds])

  if (!ds.length) return <p className="card text-center text-sm text-slate-500">Không có lịch nào khớp bộ lọc.</p>

  return (
    <div className="space-y-4">
      {thang.map(([k, lop]) => (
        <section key={k}>
          <h3 className="mb-1.5 flex items-baseline justify-between px-1 text-sm font-semibold text-slate-700">
            Tháng {k.slice(5)}/{k.slice(0, 4)}
            <span className="text-xs font-normal tabular-nums text-slate-500">{dinhDangTien(lop.reduce((s, l) => s + thuLao(l), 0))} đ</span>
          </h3>
          <ul className="space-y-2">
            {lop.map((l) => (
              <li key={l.id}>
                <button
                  className={`flex w-full gap-3 rounded-xl border border-l-4 border-slate-200 p-3 text-left ${VIEN_TRANG_THAI[trangThai(l)]} ${dangChon && chon.has(l.id) ? 'bg-teal-50' : 'bg-white active:bg-slate-50'} ${l.huy ? 'opacity-60' : ''}`}
                  aria-pressed={dangChon ? chon.has(l.id) : undefined}
                  onClick={() => (dangChon ? onChon(l.id) : onMo(l))}
                >
                  {dangChon && (
                    <span className={`mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 text-sm font-bold text-white ${chon.has(l.id) ? 'border-teal-700 bg-teal-700' : 'border-slate-300 bg-white'}`} aria-hidden="true">
                      {chon.has(l.id) && '✓'}
                    </span>
                  )}
                  <span className="w-9 shrink-0 text-center">
                    <span className="block text-xs text-slate-500">{thu(l.ngay)}</span>
                    <span className="block text-xl font-bold leading-6 tabular-nums text-slate-800">{l.ngay.slice(8)}</span>
                    {l.soNgay > 1 && <span className="block text-[11px] text-slate-500">{l.soNgay} ngày</span>}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`line-clamp-2 font-medium leading-snug text-slate-900 ${l.huy ? 'line-through' : ''}`}>
                      {l.congViec ? '💼 ' : l.hinhThuc === 'online' && '💻 '}{tenLop(l)}
                      {l.congViec && <DemTask l={l} className="ml-1.5" />}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {l.gioBD ? `${l.gioBD}–${l.gioKT}` : TEN_BUOI[l.buoi]} · <span className="font-medium text-teal-700">{tenCa(caCuaLop(l))}</span>
                    </span>
                    <span className="block truncate text-xs text-slate-500">{[l.doiTac, l.lienHe, l.diaDiem].filter(Boolean).join(' · ')}</span>
                    <span className="mt-1.5 flex items-center justify-between gap-2">
                      <NhanTrangThai l={l} />
                      {!l.congViec && <span className="font-semibold tabular-nums text-slate-800">{l.chiPhi === null ? 'chưa ghi' : `${dinhDangTien(l.chiPhi)} đ`}</span>}
                    </span>
                    {l.thanhToan === 'da' && l.ngayTT && <span className="mt-0.5 block text-right text-[11px] text-slate-400">nhận ngày {ngayVN(l.ngayTT)}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
