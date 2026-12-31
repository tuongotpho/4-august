import { useMemo, useState } from 'react'
import { fmtDate } from '../lib/dates'
import { bao, hoi } from '../lib/dialog'
import type { Quy } from '../lib/hooks'
import { formatMoney } from '../lib/numberToWords'
import { boQuaQuy, canHachToan, goiYGan, khoanGanDuoc, khoanThuMoi, lechQuy, maKhoanThu, type KhoanThu, type ViecQuy } from '../lib/quy'
import { statusOf, totalOf } from '../lib/status'
import { soQuy } from '../lib/store'
import type { Dossier } from '../lib/types'
import MoneyInput from './MoneyInput'

const TAO_MOI = ''
const tenKhoan = (k: KhoanThu) => `${fmtDate(k.ngay ?? '') || 'không ngày'} · ${k.noiDung} · ${formatMoney(k.soTien ?? 0)} đ`

/** Nhãn "Đã vào quỹ" / "Lệch quỹ", hoặc nút hạch toán với hồ sơ đã thanh toán. Sổ quỹ chưa tải xong thì không hiện gì. */
export function NhanQuy({ d, quy, tatCa, onMo }: { d: Dossier; quy: Quy; tatCa: Dossier[]; onMo: () => void }) {
  if (!quy.ds) return null
  const k = quy.banDo.get(d.id)
  const boQua = boQuaQuy(d, quy.banDo)
  if (!k && !boQua && !canHachToan(d, quy.banDo)) return null
  const lech = lechQuy(d, quy.banDo, tatCa)
  const bam = (e: React.MouseEvent) => {
    e.stopPropagation()
    onMo()
  }
  return k ? (
    <button
      type="button"
      onClick={bam}
      title={`${lech ? lech + '\n' : ''}Khoản thu bên Quỹ phòng: ${tenKhoan(k)}`}
      className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${lech ? 'border-amber-400 bg-amber-50 text-amber-800' : 'border-emerald-300 bg-white text-emerald-700'}`}
    >
      {lech ? '⚠ Lệch quỹ' : '✓ Đã vào quỹ'}
    </button>
  ) : boQua ? (
    <button type="button" onClick={bam} title="Đã đánh dấu không cần hạch toán — bấm để đổi lại" className="whitespace-nowrap text-xs text-slate-400 hover:underline">
      Không vào quỹ
    </button>
  ) : (
    <button type="button" onClick={bam} className="whitespace-nowrap text-xs text-blue-600 hover:underline">
      Hạch toán vào quỹ
    </button>
  )
}

/** Hộp hạch toán các hồ sơ đã chọn thành khoản thu bên Quỹ phòng; hồ sơ đã vào quỹ thì xem / bỏ hạch toán. */
export default function HachToanQuy({ ds, tatCa, quy, luu, onClose, onXong }: { ds: Dossier[]; tatCa: Dossier[]; quy: Quy; luu: (d: Dossier) => void | Promise<void>; onClose: () => void; onXong?: () => void }) {
  const [sua, setSua] = useState<Record<string, Partial<KhoanThu>>>({}) // chỗ người dùng sửa so với điền sẵn
  const [chonGan, setChonGan] = useState<Record<string, string>>({})
  const [bo, setBo] = useState<Set<string>>(new Set())
  const [dangLuu, setDangLuu] = useState(false)
  const [loi, setLoi] = useState('')

  const khoan = quy.ds ?? []
  const can = ds.filter((d) => canHachToan(d, quy.banDo))
  const daVao = ds.filter((d) => quy.banDo.has(d.id))
  const khongCan = ds.filter((d) => boQuaQuy(d, quy.banDo))
  const chuaTt = ds.filter((d) => statusOf(d) !== 'daTt' && !quy.banDo.has(d.id)).length
  const goiY = useMemo(() => goiYGan(ds.filter((d) => canHachToan(d, quy.banDo)), quy.ds ?? []), [ds, quy])

  const dong = can.map((d) => {
    const gan = khoan.find((k) => k.id === (chonGan[d.id] ?? goiY.get(d.id)?.id))
    return { d, gan, moi: { ...khoanThuMoi(d), ...sua[d.id] } }
  })
  const lam = dong.filter((x) => !bo.has(x.d.id))
  const taoMoi = lam.filter((x) => !x.gan)
  const thieu = taoMoi.filter((x) => !x.moi.soTien || !x.moi.ngay || !x.moi.noiDung.trim()).length
  const tongMoi = taoMoi.reduce((a, x) => a + (x.moi.soTien ?? 0), 0)

  async function chay(viec: () => Promise<void>) {
    setLoi('')
    setDangLuu(true)
    try {
      await viec()
    } catch (e) {
      const { code, message } = e as { code?: string; message: string }
      setLoi(code === 'unavailable' ? 'Không có mạng — chưa ghi vào quỹ, thử lại sau.' : code ? `Không ghi được (${code}).` : message)
    } finally {
      setDangLuu(false)
    }
  }

  const ghi = () =>
    chay(async () => {
      const viec: ViecQuy[] = lam.map(({ d, gan, moi }) => ({
        hoSo: d.id,
        tongTien: totalOf(d),
        ...(gan ? { ganVao: gan.id } : { moi: { ...moi, noiDung: moi.noiDung.trim() } }),
      }))
      await soQuy.hachToan(viec)
      onClose()
      onXong?.()
      const soGan = lam.length - taoMoi.length
      void bao(
        [taoMoi.length && `Đã ghi ${taoMoi.length} khoản thu vào Quỹ phòng: ${formatMoney(tongMoi)} đ.`, soGan && `Đã gắn ${soGan} hồ sơ vào khoản thu có sẵn.`]
          .filter(Boolean)
          .join('\n'),
      )
    })

  async function danhDauKhongCan() {
    const ok = await hoi(
      `Đánh dấu ${lam.length} hồ sơ đang tick là KHÔNG cần hạch toán?\nKhông ghi gì vào Quỹ phòng, chỉ đưa ra khỏi danh sách chờ. Đổi lại được bất cứ lúc nào.`,
      { okLabel: 'Đánh dấu' },
    )
    if (!ok) return
    await chay(async () => {
      for (const { d } of lam) await luu({ ...d, khongVaoQuy: true })
      onClose()
      onXong?.()
    })
  }

  const duaLai = (xs: Dossier[]) =>
    chay(async () => {
      for (const d of xs) await luu({ ...d, khongVaoQuy: false })
    })

  async function boHachToan(d: Dossier, k: KhoanThu) {
    const xoa = k.id === maKhoanThu(d.id) && Object.keys(k.hoaDon ?? {}).length === 1
    const ok = await hoi(
      xoa
        ? `Bỏ hạch toán sẽ XÓA khoản thu này khỏi sổ Quỹ phòng:\n${tenKhoan(k)}`
        : `Gỡ hồ sơ khỏi khoản thu này? Khoản thu vẫn giữ nguyên bên Quỹ phòng:\n${tenKhoan(k)}`,
      { okLabel: xoa ? 'Xóa khoản thu' : 'Gỡ hồ sơ' },
    )
    if (ok) await chay(() => soQuy.boHachToan(d.id, k.id))
  }

  const ten = (d: Dossier) => d.noiDung || d.invoices[0]?.tenNguoiBan || '(chưa đặt nội dung)'

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4" onClick={() => !dangLuu && onClose()}>
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-t-xl bg-white shadow-xl sm:rounded-lg" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 pt-5">
          <h3 className="text-lg font-semibold text-slate-800">💰 Hạch toán vào Quỹ phòng</h3>
          <p className="mt-1 text-xs text-slate-500">
            Mỗi hồ sơ thành một khoản thu nhóm "Thanh toán hóa đơn". Khoản đã nhập tay bên quỹ thì gắn vào, không ghi thêm.
          </p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-3">
          {!quy.ds && <p className="text-sm text-slate-500">{quy.loi ? `Không đọc được sổ Quỹ phòng: ${quy.loi}` : 'Đang tải sổ Quỹ phòng…'}</p>}

          {quy.ds && dong.map(({ d, gan, moi }) => {
            const boQua = bo.has(d.id)
            const doi = (p: Partial<KhoanThu>) => setSua((x) => ({ ...x, [d.id]: { ...x[d.id], ...p } }))
            return (
              <div key={d.id} className={`rounded-lg border border-slate-200 p-3 ${boQua ? 'opacity-50' : ''}`}>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={!boQua}
                    onChange={() => setBo((x) => { const n = new Set(x); if (!n.delete(d.id)) n.add(d.id); return n })}
                  />
                  <span className="min-w-0 flex-1 break-words font-medium text-slate-800">{ten(d)}</span>
                  <b className="whitespace-nowrap text-slate-800">{formatMoney(totalOf(d))} đ</b>
                </label>
                {!boQua && (
                  <div className="mt-2 space-y-2">
                    <select
                      aria-label="Cách hạch toán"
                      className={`inp ${gan ? '!border-amber-400 !bg-amber-50' : ''}`}
                      value={gan?.id ?? TAO_MOI}
                      onChange={(e) => setChonGan((x) => ({ ...x, [d.id]: e.target.value }))}
                    >
                      <option value={TAO_MOI}>+ Tạo khoản thu mới</option>
                      {khoanGanDuoc(d, khoan).map((k) => (
                        <option key={k.id} value={k.id}>
                          Gắn vào: {tenKhoan(k)}
                        </option>
                      ))}
                    </select>
                    {gan ? (
                      <p className="text-xs text-amber-800">
                        {gan.id === goiY.get(d.id)?.id && 'Quỹ đã có khoản gần giống. '}Chỉ gắn hồ sơ vào khoản này, không đổi số tiền trong quỹ. Nếu không phải, chọn "Tạo khoản thu mới".
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        <input aria-label="Nội dung" className="inp col-span-2 sm:col-span-3" value={moi.noiDung} onChange={(e) => doi({ noiDung: e.target.value })} />
                        <input aria-label="Ngày thu" type="date" className="inp" value={moi.ngay ?? ''} onChange={(e) => doi({ ngay: e.target.value || null })} />
                        <MoneyInput value={moi.soTien ?? 0} onChange={(n) => doi({ soTien: n })} />
                        <select aria-label="Hình thức" className="inp col-span-2 sm:col-span-1" value={moi.hinhThuc} onChange={(e) => doi({ hinhThuc: e.target.value as KhoanThu['hinhThuc'] })}>
                          <option value="CK">Chuyển khoản</option>
                          <option value="TM">Tiền mặt</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}

          {daVao.map((d) => {
            const k = quy.banDo.get(d.id)!
            const lech = lechQuy(d, quy.banDo, tatCa)
            return (
              <div key={d.id} className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 text-sm">
                <div className="flex items-start gap-2">
                  <span className="min-w-0 flex-1 break-words font-medium text-slate-800">✓ {ten(d)}</span>
                  <b className="whitespace-nowrap text-slate-800">{formatMoney(totalOf(d))} đ</b>
                </div>
                <p className="mt-1 text-xs text-slate-600">Đã vào quỹ: {tenKhoan(k)}</p>
                {lech && <p className="mt-1 text-xs text-amber-800">⚠ {lech} (lúc hạch toán: {formatMoney(k.hoaDon![d.id])} đ). Sửa khoản thu bên Quỹ phòng, hoặc bỏ hạch toán rồi làm lại.</p>}
                <button className="mt-1 text-xs text-red-600 hover:underline" disabled={dangLuu} onClick={() => boHachToan(d, k)}>
                  Bỏ hạch toán
                </button>
              </div>
            )
          })}

          {khongCan.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
              {khongCan.length === 1 ? <>"{ten(khongCan[0])}"</> : <b>{khongCan.length} hồ sơ</b>} đã đánh dấu không cần hạch toán.{' '}
              <button className="text-xs text-blue-600 hover:underline" disabled={dangLuu} onClick={() => duaLai(khongCan)}>
                Đưa lại vào danh sách chờ
              </button>
            </div>
          )}

          {chuaTt > 0 && <p className="text-xs text-slate-500">Bỏ qua {chuaTt} hồ sơ chưa được kế toán thanh toán.</p>}
        </div>

        <div className="border-t border-slate-200 px-5 py-3">
          {loi && <p className="mb-2 text-sm text-red-700">{loi}</p>}
          {thieu > 0 && <p className="mb-2 text-xs text-red-700">{thieu} khoản còn thiếu ngày, nội dung hoặc số tiền.</p>}
          <div className="flex flex-wrap justify-end gap-2">
            {can.length > 0 && (
              <button className="btn mr-auto" onClick={danhDauKhongCan} disabled={!quy.ds || !lam.length || dangLuu}>
                Không cần hạch toán
              </button>
            )}
            <button className="btn" onClick={onClose} disabled={dangLuu}>Đóng</button>
            {can.length > 0 && (
              <button className="btn-primary" onClick={ghi} disabled={!quy.ds || !lam.length || thieu > 0 || dangLuu}>
                {dangLuu ? 'Đang ghi…' : taoMoi.length ? `Hạch toán ${lam.length} hồ sơ · +${formatMoney(tongMoi)} đ` : `Gắn ${lam.length} hồ sơ`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
