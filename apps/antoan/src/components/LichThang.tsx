import { useMemo, useRef, useState } from 'react'
import { caCuaLop, caTrongNgay, congNgay, demNhiemVu, dinhDangTien, DS_CA, homNay, ngayCuoi, ngayVN, TEN_BUOI, TEN_CA, tenCa, tenLop, thu, thuLao, trangThai, type BanCa, type Ca, type LopGiang } from '../lib/model'
import { luuLop } from '../lib/hooks'
import { useDienThoai } from '../lib/manHinh'
import { DemTask, TaskNgay } from './NhiemVu'
import { MAU_TRANG_THAI, NhanTrangThai, VIEN_TRANG_THAI } from './TheLop'

const THU = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const CHU_CA: Record<Ca, string> = { sang: 'S', chieu: 'C', toi: 'T' }
const MAU_CA: Record<'lop' | 'viec' | 'trong', string> = {
  lop: 'bg-teal-600 text-white',
  viec: 'bg-violet-400 text-white',
  trong: 'bg-slate-100 text-slate-300',
}
const mauCa = (b: BanCa) => MAU_CA[b ?? 'trong']

/** Dải 3 ô Sáng · Chiều · Tối của một ngày */
function DaiCa({ ca }: { ca: Record<Ca, BanCa> }) {
  return (
    <span className="flex gap-px" aria-label={DS_CA.map((c) => `${TEN_CA[c]}: ${ca[c] === 'lop' ? 'dạy' : ca[c] === 'viec' ? 'bận việc' : 'trống'}`).join(', ')}>
      {DS_CA.map((c) => (
        <span key={c} className={`flex h-2 w-2.5 items-center justify-center rounded-sm text-[9px] font-bold leading-none sm:h-3.5 sm:w-3.5 ${mauCa(ca[c])}`}>
          <span className="hidden sm:inline">{CHU_CA[c]}</span>
        </span>
      ))}
    </span>
  )
}

/** Một lớp trong khung "ngày được chọn": đủ thông tin, tên khách hàng không bị cắt */
export function TheLopNgay({ l, onMo, coNgay = false, ngay }: { l: LopGiang; onMo: (l: LopGiang) => void; coNgay?: boolean; /** ngày đang xem: lịch công việc hiện task của ngày này, tick / thêm là lưu luôn */ ngay?: string }) {
  const tt = trangThai(l)
  const hn = homNay()
  const tenNgay = l.ngay === hn ? 'Hôm nay' : l.ngay === congNgay(hn, 1) ? 'Mai' : `${thu(l.ngay)} ${ngayVN(l.ngay, false)}`
  const dong: [string, string][] = l.congViec
    ? [['Ở đâu', l.diaDiem], ['Ghi chú', l.ghiChu]]
    : [
        ['Đối tác', [l.doiTac, l.lienHe].filter(Boolean).join(' · ')],
        ['Ở đâu', l.hinhThuc === 'online' ? 'Online' : l.diaDiem],
        ['Nội dung', l.noiDung],
      ]
  return (
    <div className={`rounded-md border border-l-4 border-slate-200 ${VIEN_TRANG_THAI[tt]} ${l.huy ? 'opacity-60' : ''}`}>
    <button
      className="block w-full rounded-md px-3 py-2 text-left hover:bg-slate-50"
      onClick={() => onMo(l)}
    >
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold tabular-nums text-slate-700">
          {coNgay && <span className="text-teal-700">{tenNgay} · </span>}
          {l.gioBD ? `${l.gioBD}–${l.gioKT}` : TEN_BUOI[l.buoi]}
          <span className={`ml-1.5 rounded px-1.5 py-px text-xs font-medium ${l.congViec ? 'bg-violet-100 text-violet-700' : 'bg-teal-50 text-teal-700'}`}>{tenCa(caCuaLop(l))}</span>
          {l.soNgay > 1 && <span className="font-normal text-slate-500"> · {ngayVN(l.ngay, false)}–{ngayVN(ngayCuoi(l), false)}</span>}
        </span>
        <span className="ml-auto"><NhanTrangThai l={l} /></span>
      </div>
      <div className={`mt-0.5 font-semibold leading-snug text-slate-900 ${l.huy ? 'line-through' : ''}`}>
        {l.congViec ? '💼 ' : l.hinhThuc === 'online' && '💻 '}
        {tenLop(l)}
        {l.congViec && <DemTask l={l} ngay={ngay} className="ml-1.5 align-middle" />}
      </div>
      <dl className="mt-1 grid grid-cols-[4.5rem_1fr] gap-x-2 gap-y-0.5 text-xs">
        {dong.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-slate-400">{k}</dt>
            <dd className="text-slate-700">{v}</dd>
          </div>
        ))}
        {!l.congViec && (
          <>
            <dt className="text-slate-400">Thù lao</dt>
            <dd className="font-medium text-slate-800">{l.chiPhi === null ? 'chưa ghi' : `${dinhDangTien(l.chiPhi)} đ`}</dd>
          </>
        )}
      </dl>
    </button>
    {l.congViec && !l.huy && ngay && (
      <div className="border-t border-violet-100 px-3 pb-2 pt-1">
        <TaskNgay l={l} ngay={ngay} onDoi={(n) => void luuLop(n, false).catch((e) => alert(`Chưa lưu được task: ${(e as Error).message}`))} />
      </div>
    )}
    </div>
  )
}

export default function LichThang({ ds, onMo, onThem, chon, setChon }: { ds: LopGiang[]; onMo: (l: LopGiang) => void; onThem: (ngay: string, congViec?: boolean) => void; chon: string; setChon: (ngay: string) => void }) {
  const dienThoai = useDienThoai()
  const vuot = useRef<{ x: number; y: number } | null>(null)
  const hn = homNay()
  const [thang, setThang] = useState(chon.slice(0, 7))

  // mỗi ngày -> các lớp diễn ra ngày đó (lớp nhiều ngày hiện ở mọi ngày)
  const theoNgay = useMemo(() => {
    const m = new Map<string, LopGiang[]>()
    for (const l of ds) {
      for (let n = l.ngay; n <= ngayCuoi(l); n = congNgay(n, 1)) m.set(n, [...(m.get(n) ?? []), l])
    }
    return m
  }, [ds])

  const o = useMemo(() => {
    const dau = `${thang}-01`
    const t = new Date(dau + 'T00:00:00Z').getUTCDay()
    const batDau = congNgay(dau, -((t + 6) % 7)) // về thứ 2
    return Array.from({ length: 42 }, (_, i) => congNgay(batDau, i))
  }, [thang])
  const hienO = o.slice(0, o[35].slice(0, 7) === thang ? 42 : 35)

  const sapToi = ds
    .filter((l) => !l.huy && ngayCuoi(l) >= hn && l.ngay <= congNgay(hn, 30))
    .sort((a, b) => (a.ngay + (a.gioBD || '99')).localeCompare(b.ngay + (b.gioBD || '99')))
  const doiThang = (n: number) => {
    const d = new Date(thang + '-01T00:00:00Z')
    d.setUTCMonth(d.getUTCMonth() + n)
    setThang(d.toISOString().slice(0, 7))
  }
  const trongThang = ds.filter((l) => l.ngay.startsWith(thang) && !l.huy)
  const lopThang = trongThang.filter((l) => !l.congViec)
  const viecThang = trongThang.length - lopThang.length
  const lopChon = [...(theoNgay.get(chon) ?? [])].sort((a, b) => (a.gioBD || '99').localeCompare(b.gioBD || '99'))
  const soLopChon = lopChon.filter((l) => !l.congViec).length
  const soViecChon = lopChon.length - soLopChon
  /** Ngày bận công việc chính (không tính việc đã hủy) -> tô nền ô ngày */
  const banViec = (n: string) => (theoNgay.get(n) ?? []).some((l) => l.congViec && !l.huy)
  /** Có lớp đã giảng chưa nhận tiền / chưa ghi thù lao -> chấm cam (lịch điện thoại không đủ chỗ ghi tên lớp) */
  const conNo = (n: string) => (theoNgay.get(n) ?? []).some((l) => ['cho_tien', 'thieu_thu_lao'].includes(trangThai(l)))
  const caChon = caTrongNgay(lopChon)
  const caDay = DS_CA.filter((c) => caChon[c] === 'lop')
  const caTrong = DS_CA.filter((c) => !caChon[c])

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="card min-w-0 !p-2 sm:!p-4">
        <div className="mb-2 flex flex-wrap items-center gap-x-1 gap-y-1 sm:flex-nowrap sm:gap-2">
          <button className="btn w-10 !px-2 sm:w-auto" onClick={() => doiThang(-1)} aria-label="Tháng trước">‹</button>
          <h2 className="flex-1 text-center font-semibold whitespace-nowrap text-slate-800 sm:min-w-36 sm:flex-none">Tháng {thang.slice(5)}/{thang.slice(0, 4)}</h2>
          <button className="btn w-10 !px-2 sm:w-auto" onClick={() => doiThang(1)} aria-label="Tháng sau">›</button>
          <button className="btn whitespace-nowrap" onClick={() => { setThang(hn.slice(0, 7)); setChon(hn) }}>Hôm nay</button>
          <span className="w-full text-center text-xs text-slate-500 sm:ml-auto sm:w-auto sm:text-right">
            {lopThang.length} lớp · {lopThang.reduce((s, l) => s + thuLao(l), 0).toLocaleString('vi-VN')} đ{viecThang > 0 && ` · ${viecThang} việc`}
          </span>
        </div>
        <div
          className="grid grid-cols-7 overflow-hidden text-xs sm:gap-px sm:rounded-md sm:border sm:border-slate-200 sm:bg-slate-200"
          // điện thoại: vuốt ngang trên lịch để đổi tháng
          onTouchStart={(e) => { vuot.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null }}
          onTouchEnd={(e) => {
            const dau = vuot.current
            vuot.current = null
            if (!dau) return
            const dx = e.changedTouches[0].clientX - dau.x
            const dy = e.changedTouches[0].clientY - dau.y
            if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) doiThang(dx < 0 ? 1 : -1)
          }}
        >
          {THU.map((t) => <div key={t} className="py-1 text-center sm:bg-slate-50 font-medium text-slate-500">{t}</div>)}
          {hienO.map((n) => {
            const lop = theoNgay.get(n) ?? []
            const ngoai = !n.startsWith(thang)
            if (dienThoai) {
              return (
                <button
                  key={n}
                  onClick={() => setChon(n)}
                  aria-pressed={chon === n}
                  aria-label={`${thu(n)} ${ngayVN(n)}${lop.length ? `, ${lop.length} lịch` : ''}${conNo(n) ? ', còn chờ tiền' : ''}`}
                  className={`relative flex h-13 flex-col items-center justify-center gap-1 rounded-lg ${banViec(n) ? 'bg-violet-50' : ''} ${ngoai ? 'opacity-40' : ''} ${chon === n ? 'ring-2 ring-inset ring-teal-600' : ''}`}
                >
                  <span className={`grid h-7 min-w-7 place-items-center rounded-full text-base tabular-nums ${n === hn ? 'bg-teal-700 font-bold text-white' : lop.length ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>{Number(n.slice(8))}</span>
                  <span className="h-2">{lop.some((l) => !l.huy) && <DaiCa ca={caTrongNgay(lop)} />}</span>
                  {conNo(n) && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500" />}
                </button>
              )
            }
            return (
              <button
                key={n}
                onClick={() => setChon(n)}
                onDoubleClick={() => onThem(n)}
                className={`min-h-16 p-1 text-left align-top sm:min-h-24 xl:min-h-28 ${banViec(n) ? 'bg-violet-50' : 'bg-white'} ${ngoai ? 'opacity-40' : ''} ${chon === n ? 'ring-2 ring-inset ring-teal-600' : ''}`}
              >
                <span className="mb-0.5 flex flex-wrap items-center justify-between gap-0.5">
                  <span className={`inline-block rounded px-1 ${n === hn ? 'bg-teal-700 font-bold text-white' : 'text-slate-600'}`}>{Number(n.slice(8))}</span>
                  {lop.some((l) => !l.huy) && <DaiCa ca={caTrongNgay(lop)} />}
                </span>
                {lop.slice(0, 3).map((l) => (
                  <span key={l.id} className={`mb-0.5 block truncate rounded px-1 leading-4 ${MAU_TRANG_THAI[trangThai(l)]}`}>
                    <span className="hidden sm:inline">{l.gioBD} </span>{l.congViec && '💼'}{tenLop(l)}{l.congViec && demNhiemVu(l, n).tong > 0 && <span className="hidden sm:inline"> ✓{demNhiemVu(l, n).xong}/{demNhiemVu(l, n).tong}</span>}
                  </span>
                ))}
                {lop.length > 3 && <span className="block text-slate-400">+{lop.length - 3}</span>}
              </button>
            )
          })}
        </div>
        {dienThoai && (
          <p className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="flex items-center gap-1"><span className={`h-2 w-2.5 rounded-sm ${MAU_CA.lop}`} /> dạy</span>
            <span className="flex items-center gap-1"><span className={`h-2 w-2.5 rounded-sm ${MAU_CA.viec}`} /> bận việc</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> chờ tiền</span>
            <span>3 ô: sáng · chiều · tối</span>
          </p>
        )}
        <p className="mt-2 hidden text-xs text-slate-400 sm:block">
          Chạm vào ngày để xem lịch; nút “+ Lớp” / “+ Việc” ở khung ngày để thêm (máy tính: bấm đúp vào ngày).
          <span className="ml-1 inline-flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-sm border border-violet-200 bg-violet-50" /> nền tím = ngày bận công việc chính.</span>
          <span className="ml-1 inline-flex flex-wrap items-center gap-1">
            Ba ô <b className="font-semibold text-slate-500">S · C · T</b> = ca Sáng · Chiều · Tối:
            <span className={`inline-block h-3 w-3 rounded-sm ${MAU_CA.lop}`} /> dạy
            <span className={`inline-block h-3 w-3 rounded-sm ${MAU_CA.viec}`} /> bận việc
            <span className={`inline-block h-3 w-3 rounded-sm border border-slate-200 ${MAU_CA.trong}`} /> trống.
          </span>
        </p>
      </div>

      <div className="space-y-4">
        <div className="card !p-3">
          <div className="mb-2 flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-slate-800">{thu(chon) === 'CN' ? 'Chủ nhật' : `Thứ ${Number(thu(chon).slice(1))}`}, {ngayVN(chon)}</h3>
              {lopChon.length > 0 && (
                <p className="text-xs text-slate-500">
                  {soLopChon > 0 && `${soLopChon} lớp · ${lopChon.reduce((s, l) => s + thuLao(l), 0).toLocaleString('vi-VN')} đ`}
                  {soLopChon > 0 && soViecChon > 0 && ' · '}
                  {soViecChon > 0 && <span className="whitespace-nowrap font-medium text-violet-700">💼 bận công việc</span>}
                </p>
              )}
              {lopChon.some((l) => !l.huy) && (
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  <DaiCa ca={caChon} />
                  {caDay.length > 0 && <span className="font-semibold text-teal-700">Dạy: {tenCa(caDay)}</span>}
                  <span className="text-slate-500">{caTrong.length ? `Còn trống: ${caTrong.map((c) => TEN_CA[c]).join(', ')}` : 'Kín cả 3 ca'}</span>
                </p>
              )}
            </div>
            <button className="btn shrink-0 !py-1 !text-xs" onClick={() => onThem(chon)}>+ Lớp</button>
            <button className="btn shrink-0 !py-1 !text-xs" onClick={() => onThem(chon, true)}>+ Việc</button>
          </div>
          {lopChon.length === 0 && <p className="text-sm text-slate-400">Trống lịch.</p>}
          <div className="space-y-2">
            {lopChon.map((l) => <TheLopNgay key={l.id} l={l} onMo={onMo} ngay={chon} />)}
          </div>
        </div>
        <div className="card !p-3">
          <h3 className="mb-2 font-semibold text-slate-800">Sắp tới (30 ngày)</h3>
          {sapToi.length === 0 && <p className="text-sm text-slate-400">Chưa có lịch.</p>}
          <div className="space-y-2">
            {sapToi.map((l) => <TheLopNgay key={l.id} l={l} onMo={onMo} coNgay />)}
          </div>
        </div>
      </div>
    </div>
  )
}
