import { useState } from 'react'
import type { BaoCao as BaoCaoKieu } from './kieu'
import Markdown from './Markdown'
import { Chip, Hop, the } from './chung'

export default function BaoCao({ baoCao }: { baoCao: BaoCaoKieu[] }) {
  const [mo, setMo] = useState<string | null>(null)
  const ds = [...baoCao].sort((a, b) => Number(b.so) - Number(a.so))
  const dang = ds.find((b) => b.tep === mo)
  return (
    <div className="space-y-3">
      {dang && (
        <Hop>
          <div className="mb-2 flex items-start justify-between gap-2">
            <div className="min-w-0 text-sm font-semibold break-words">
              [{dang.so}] {dang.ten}
            </div>
            <button type="button" onClick={() => setMo(null)} className="shrink-0 rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-100">
              Đóng
            </button>
          </div>
          <Markdown van={dang.noiDung} />
        </Hop>
      )}
      {ds.length === 0 && <div className="text-sm text-slate-500">Chưa có báo cáo nào.</div>}
      {ds.map((b) => (
        <button key={b.tep} type="button" onClick={() => setMo(b.tep)} className={`${the} block w-full min-w-0 p-3 text-left hover:bg-slate-50`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium break-words text-slate-900">
              [{b.so}] {b.ten}
            </span>
            {b.dem && <Chip mau="xanhduong">Đêm</Chip>}
          </div>
          <div className="text-xs text-slate-500">{b.ngay}</div>
          {b.tomTat && <div className="mt-1 text-sm break-words text-slate-700">{b.tomTat}</div>}
        </button>
      ))}
    </div>
  )
}
