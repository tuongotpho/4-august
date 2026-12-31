import { dinhDangTien } from '../lib/model'

export interface MucTien {
  khoa: string
  soLop: number
  tien: number
  daTT: number
  phu?: string
}

/** Bảng "tên – số lớp – thù lao – chưa nhận" dạng danh sách hai dòng cho điện thoại, có vạch tỷ lệ */
export default function DsTien({ ds, onBam }: { ds: MucTien[]; onBam?: (khoa: string) => void }) {
  const max = Math.max(1, ...ds.map((d) => d.tien))
  return (
    <ul className="divide-y divide-slate-100">
      {ds.map((d) => (
        <li key={d.khoa}>
          <button className="block w-full py-2.5 text-left enabled:active:bg-teal-50" disabled={!onBam} onClick={() => onBam?.(d.khoa)}>
            <span className="flex items-baseline gap-3">
              <span className="min-w-0 flex-1 break-words font-medium text-slate-800">{d.khoa}</span>
              <span className="shrink-0 font-semibold tabular-nums text-slate-800">{dinhDangTien(d.tien)}</span>
              {onBam && <span className="-ml-1 text-slate-300" aria-hidden="true">›</span>}
            </span>
            <span className="mt-0.5 flex items-baseline gap-3 text-xs text-slate-500">
              <span className="min-w-0 flex-1 truncate">{d.soLop} lớp{d.phu && ` · ${d.phu}`}</span>
              {d.tien > d.daTT && <span className="shrink-0 tabular-nums text-amber-700">chưa nhận {dinhDangTien(d.tien - d.daTT)}</span>}
            </span>
            <span className="mt-1.5 block h-1 rounded bg-slate-100">
              <span className="block h-1 rounded bg-teal-600" style={{ width: `${(d.tien / max) * 100}%` }} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
