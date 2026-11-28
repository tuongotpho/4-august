import { useMemo, useState } from 'react'
import type { DeTai, TrangThaiDeTai } from './kieu'
import { Chip, Hop, MAU_APP, the, boDau } from './chung'

type Loc = 'tat' | TrangThaiDeTai
const NUT: [Loc, string][] = [
  ['tat', 'Tất cả'],
  ['cho', 'Chờ làm'],
  ['dang', 'Đang làm'],
  ['xong', 'Đã làm'],
]

function O({ nhan, so }: { nhan: string; so: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="text-xs text-slate-500">{nhan}</div>
      <div className="text-2xl font-bold" style={{ color: MAU_APP }}>
        {so.toLocaleString('vi-VN')}
      </div>
    </div>
  )
}

export default function KhoDeTai({ deTai }: { deTai: DeTai[] }) {
  const [loc, setLoc] = useState<Loc>('tat')
  const [chiSao, setChiSao] = useState(false)
  const [tim, setTim] = useState('')
  const dem = (t: TrangThaiDeTai) => deTai.filter((d) => d.trangThai === t).length
  const ds = useMemo(() => {
    const q = boDau(tim.trim()).toLowerCase()
    return deTai.filter((d) => {
      if (loc !== 'tat' && d.trangThai !== loc) return false
      if (chiSao && !d.uuTien) return false
      if (!q) return true
      return boDau([d.tieuDe, d.dich, d.nguon, d.tuongTu].join(' ')).toLowerCase().includes(q)
    })
  }, [deTai, loc, chiSao, tim])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <O nhan="Đã làm" so={dem('xong')} />
        <O nhan="Đang làm" so={dem('dang')} />
        <O nhan="Chờ làm" so={dem('cho')} />
        <O nhan="★ ưu tiên còn chờ" so={deTai.filter((d) => d.uuTien && d.trangThai === 'cho').length} />
      </div>

      <Hop>
        <div className="flex flex-wrap items-center gap-2">
          {NUT.map(([k, ten]) => (
            <button
              key={k}
              type="button"
              onClick={() => setLoc(k)}
              className={`rounded-full border px-3 py-1 text-sm ${loc === k ? 'text-white' : 'border-slate-300 bg-white text-slate-700'}`}
              style={loc === k ? { background: MAU_APP, borderColor: MAU_APP } : undefined}
            >
              {ten}
            </button>
          ))}
          <label className="flex items-center gap-1 text-sm text-slate-700">
            <input type="checkbox" checked={chiSao} onChange={(e) => setChiSao(e.target.checked)} />
            Chỉ ★
          </label>
        </div>
        <input
          type="search"
          value={tim}
          onChange={(e) => setTim(e.target.value)}
          placeholder="Tìm đề tài…"
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <div className="mt-2 text-xs text-slate-500">{ds.length.toLocaleString('vi-VN')} đề tài</div>
      </Hop>

      <div className="space-y-2">
        {ds.map((d) => (
          <div key={d.so} className={`${the} min-w-0 p-3`}>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Số {d.so}</span>
              {d.trangThai === 'xong' && (
                <Chip mau="xanhla">
                  Đã làm{d.ngay ? ` ${d.ngay}` : ''}
                  {d.thuMuc ? ` → ${d.thuMuc}` : ''}
                </Chip>
              )}
              {d.trangThai === 'dang' && <Chip mau="cam">Đang làm</Chip>}
              {d.trangThai === 'cho' && <Chip>Chờ làm</Chip>}
              {d.uuTien && <span className="text-amber-600">★</span>}
            </div>
            <div className="mt-1 font-bold break-words text-slate-900">{d.tieuDe}</div>
            {d.dich && <div className="text-sm break-words text-slate-700">{d.dich}</div>}
            {d.kieu && <div className="text-xs text-slate-500">{d.kieu}</div>}
            {d.tuongTu && <div className="mt-1 text-xs break-words text-slate-600">Video tương tự: {d.tuongTu}</div>}
            {d.nguon && <div className="text-xs break-words text-slate-600">Nguồn thật: {d.nguon}</div>}
          </div>
        ))}
        {ds.length === 0 && <div className="text-sm text-slate-500">Không có đề tài nào khớp.</div>}
      </div>
    </div>
  )
}
