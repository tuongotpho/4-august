import { useContext } from 'react'
import type { BaoCao as BaoCaoKieu } from './kieu'
import Markdown from './Markdown'
import { Chip, Hop, NguCanhHoSo, TieuDeMuc, the } from './chung'
import { lienKetBaoCao, lienKetHoSo } from './diaChi'

export default function BaoCao({ baoCao, chon }: { baoCao: BaoCaoKieu[]; chon: string | null }) {
  const hoSo = useContext(NguCanhHoSo)
  const ds = [...baoCao].sort((a, b) => Number(b.so) - Number(a.so))
  const dau = <TieuDeMuc ten="Báo cáo" mota="Báo cáo của các lần chạy đêm và các đợt rà soát" />
  if (ds.length === 0) {
    return (
      <div>
        {dau}
        <div className="text-sm text-slate-500">Chưa có báo cáo nào.</div>
      </div>
    )
  }
  const dang = ds.find((b) => b.tep === chon) ?? ds[0]
  const hoSoNoi = hoSo.find((h) => h.baoCaoDem.some((b) => b.tep === dang.tep))
  return (
    <div>
      {dau}
      <div className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="max-h-72 space-y-2 overflow-y-auto lg:max-h-[calc(100vh-11rem)]">
          {ds.map((b) => (
            <a
              key={b.tep}
              href={lienKetBaoCao(b.tep)}
              aria-current={b.tep === dang.tep ? 'true' : undefined}
              className={`${the} block w-full min-w-0 p-3 text-left hover:bg-slate-50 ${b.tep === dang.tep ? 'ring-2 ring-amber-600' : ''}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium break-words text-slate-900">
                  [{b.so}] {b.ten}
                </span>
                {b.dem && <Chip mau="xanhduong">Đêm</Chip>}
              </div>
              <div className="text-xs text-slate-500">{b.ngay}</div>
              {b.tomTat && <div className="mt-1 line-clamp-2 text-xs break-words text-slate-700">{b.tomTat}</div>}
            </a>
          ))}
        </div>
        <Hop className="min-w-0 overflow-hidden">
          <div className="mb-2 text-sm font-semibold break-words text-slate-900">
            [{dang.so}] {dang.ten} <span className="font-normal text-slate-500">· {dang.ngay}</span>
          </div>
          {hoSoNoi && (
            <a href={lienKetHoSo(hoSoNoi.khoa)} className="mb-2 inline-block text-sm text-amber-700 hover:underline">
              Hồ sơ video →
            </a>
          )}
          <div className="max-h-[70vh] min-w-0 overflow-auto lg:max-h-[calc(100vh-13rem)]">
            <Markdown van={dang.noiDung} />
          </div>
        </Hop>
      </div>
    </div>
  )
}
