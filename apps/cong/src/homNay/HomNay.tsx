import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { homNay as ngayVN } from '../../../antoan/src/lib/model'
import { DEFAULT_SETTINGS } from '../../../hoadon/src/lib/types'
import { DS_APP } from '../dsApp'
import * as tai from './taiDuLieu'
import { hoaDon, lichHaiNgay, ngayDayDu, thue, tien, tienDay, tuongOt, type Dong, type Muc, type NgayLich } from './tinh'

/** Mỗi app đọc riêng: một app lỗi thì chỉ thẻ đó báo lỗi, các thẻ khác vẫn hiện */
type Ket<T> = { du?: T; loi?: string; dang: boolean }
const DANG_CU = 5 * 60_000

function useTai<T>(ham: () => Promise<T>, lan: number): Ket<T> {
  const [k, setK] = useState<Ket<T>>({ dang: true })
  useEffect(() => {
    let bo = false
    setK((c) => ({ ...c, dang: true }))
    ham().then(
      (du) => !bo && setK({ du, dang: false }),
      // Lỗi thì bỏ số cũ: thà báo không đọc được còn hơn hiện số đã cũ mà không nói
      (e) => !bo && setK({ loi: thongBao(e), dang: false }),
    )
    return () => {
      bo = true
    }
  }, [ham, lan])
  return k
}

function thongBao(e: unknown) {
  const ma = (e as { code?: string }).code ?? ''
  if (ma.includes('permission-denied')) return 'Tài khoản này không có quyền xem dữ liệu app này.'
  if (ma.includes('unavailable') || !navigator.onLine) return 'Không có mạng hoặc máy chủ chưa trả lời.'
  return (e as Error).message || ma
}

export default function HomNay({ uid }: { uid: string }) {
  const [lan, setLan] = useState(0)
  const [luc, setLuc] = useState(() => new Date())
  const lucRef = useRef(luc)
  const lamMoi = useCallback(() => {
    lucRef.current = new Date()
    setLuc(lucRef.current)
    setLan((n) => n + 1)
  }, [])
  // Mở lại app trên điện thoại sau hơn 5 phút (hoặc đã sang ngày mới) thì tự đọc lại
  useEffect(() => {
    const xem = () => {
      if (document.visibilityState !== 'visible') return
      const cu = lucRef.current
      if (Date.now() - cu.getTime() > DANG_CU || ngayVN(cu) !== ngayVN()) lamMoi()
    }
    document.addEventListener('visibilitychange', xem)
    return () => document.removeEventListener('visibilitychange', xem)
  }, [lamMoi])

  const lop = useTai(useCallback(() => tai.taiLop(uid), [uid]), lan)
  const hd = useTai(useCallback(() => tai.taiHoaDon(uid), [uid]), lan)
  const kt = useTai(useCallback(() => tai.taiThue(uid), [uid]), lan)
  const ot = useTai(tai.taiTuongOt, lan)

  const ngay = ngayVN(luc)
  const no = lop.du && tienDay(lop.du, luc)
  const hs = hd.du && hoaDon(hd.du.hoSo, hd.du.canhBaoSauNgay ?? DEFAULT_SETTINGS.canhBaoChoKtSauNgay)
  const dangDoc = lop.dang || hd.dang || kt.dang || ot.dang

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-lg font-bold">{ngayDayDu(ngay)}</h2>
        <span className="text-xs text-slate-500">Đọc lúc {luc.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
        <button onClick={lamMoi} disabled={dangDoc} className="ml-auto min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">
          {dangDoc ? 'Đang đọc…' : 'Làm mới'}
        </button>
      </div>

      <The ma="antoan" tieuDe="Lịch" ket={lop}>
        {lop.du && (
          <div className="grid gap-4 md:grid-cols-2">
            {lichHaiNgay(lop.du, ngay).map((n, i) => (
              <Lich key={n.ngay} n={n} nhan={i ? 'Ngày mai' : 'Hôm nay'} />
            ))}
          </div>
        )}
      </The>

      <div className="grid items-start gap-4 md:grid-cols-2">
        <The ma="khaithue" tieuDe="Hạn thuế" ket={kt}>
          {kt.du && <DanhSach dong={thue(kt.du, ngay)} trong="Chưa có công ty nào trong app." />}
        </The>
        <The ma="hoadon" tieuDe="Hoá đơn cần xử lý" so={hs ? `${hs.soViec} hồ sơ` : undefined} ket={hd}>
          {hs && <DanhSach dong={hs.dong} trong="Mọi hồ sơ đã thanh toán." />}
        </The>
        <The ma="antoan" tieuDe="Tiền dạy chưa thu" so={no && no.soLop > 0 ? tien(no.tong) : undefined} ket={lop}>
          {no && <DanhSach dong={no.dong} trong="Không còn lớp nào chờ tiền." />}
        </The>
        <The ma="tuongot-si" tieuDe="Tương ớt" ket={ot}>
          {ot.du && <DanhSach dong={tuongOt(ot.du, ngay)} trong="Chưa có loại hàng nào." />}
        </The>
      </div>
    </div>
  )
}

function The({ ma, tieuDe, so, ket, children }: { ma: string; tieuDe: string; so?: string; ket: Ket<unknown>; children: ReactNode }) {
  const a = DS_APP.find((x) => x.ma === ma)!
  return (
    <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm" style={{ borderTop: `3px solid ${a.mau}` }}>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3">
        <h3 className="font-bold">{tieuDe}</h3>
        {so && <span className="font-semibold text-slate-600">{so}</span>}
        <a href={a.duongDan} className="-my-2 ml-auto py-2 text-sm font-medium hover:underline" style={{ color: a.mau }}>
          Mở app →
        </a>
      </div>
      {ket.loi ? <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">Không đọc được: {ket.loi}</p> : ket.du === undefined ? <p className="text-sm text-slate-500">Đang đọc…</p> : children}
    </section>
  )
}

function Lich({ n, nhan }: { n: NgayLich; nhan: string }) {
  return (
    <div className="min-w-0">
      <h4 className="mb-1.5 text-sm font-semibold text-slate-500">{nhan}</h4>
      {!n.muc.length && <p className="text-sm text-slate-500">Không có lịch.</p>}
      <ul className="space-y-2">
        {n.muc.map((m) => (
          <li key={m.id}>
            <a href={`/lich-giang/?lop=${encodeURIComponent(m.id)}`} className={`block rounded-lg border-l-4 px-3 py-2 ${m.congViec ? 'border-violet-500 bg-violet-50 hover:bg-violet-100' : 'border-teal-600 bg-teal-50 hover:bg-teal-100'}`}>
              <span className="block text-xs font-semibold text-slate-600">
                {m.gio} · {m.congViec ? 'Công việc' : 'Dạy'}
              </span>
              <span className="block break-words font-semibold">{m.ten}</span>
              {m.phu && <span className="block break-words text-sm text-slate-600">{m.phu}</span>}
              {m.task.map((t, i) => (
                <span key={i} className={`block break-words text-sm ${t.xong ? 'text-slate-400 line-through' : ''}`}>
                  {t.xong ? '☑' : '☐'} {t.ten}
                </span>
              ))}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

const MAU: Record<Muc, string> = { gap: 'bg-red-600', chuY: 'bg-amber-500', thuong: 'bg-slate-300' }
const NHAN: Record<Muc, string> = { gap: 'Gấp', chuY: 'Cần chú ý', thuong: '' }
const TOI_DA = 6

function DanhSach({ dong, trong }: { dong: Dong[]; trong: string }) {
  const [het, setHet] = useState(false)
  if (!dong.length) return <p className="text-sm text-slate-500">{trong}</p>
  return (
    <>
      <ul className="divide-y divide-slate-100">
        {(het ? dong : dong.slice(0, TOI_DA)).map((d, i) => (
          <li key={i} className="flex items-start gap-2.5 py-2 text-sm">
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${MAU[d.muc]}`} title={NHAN[d.muc]} />
            <span className="min-w-0 flex-1">
              <span className="block break-words font-medium">{d.chu}</span>
              {d.phu && <span className={`block break-words ${d.muc === 'gap' ? 'text-red-700' : 'text-slate-500'}`}>{d.phu}</span>}
            </span>
            {d.so && <span className="max-w-[45%] shrink-0 text-right font-semibold">{d.so}</span>}
          </li>
        ))}
      </ul>
      {dong.length > TOI_DA && !het && (
        <button onClick={() => setHet(true)} className="min-h-10 text-sm font-medium text-slate-600 hover:underline">
          Xem thêm {dong.length - TOI_DA} dòng
        </button>
      )}
    </>
  )
}
