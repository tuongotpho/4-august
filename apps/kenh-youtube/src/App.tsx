import { useCallback, useEffect, useMemo, useState } from 'react'
import type { PhanHoiDuLieu } from './kieu'
import { CHE_DO_THU, QUA_CONG, taiDuLieu, veTrangChuDangNhap } from './api'
import { theoDoiNguoiDung } from './firebase'
import { gioVN } from './lich'
import { dungHoSo } from './lienKet'
import { lienKetMuc, useDiaChi, type Muc } from './diaChi'
import { MAU_APP, NguCanhHoSo, the } from './chung'
import TongQuan from './TongQuan'
import BangVideo from './BangVideo'
import LichDang from './LichDang'
import KhoDeTai from './KhoDeTai'
import SanXuat from './SanXuat'
import BaoCao from './BaoCao'
import CapNhat from './CapNhat'
import HoSoVideo from './HoSoVideo'

const TABS: [Muc, string][] = [
  ['tong-quan', 'Tổng quan'],
  ['video', 'Video'],
  ['lich', 'Lịch đăng'],
  ['de-tai', 'Đề tài'],
  ['san-xuat', 'Sản xuất'],
  ['bao-cao', 'Báo cáo'],
  ['cap-nhat', 'Cập nhật'],
]

function Nhan({ chu }: { chu: string }) {
  return <div className={`${the} p-4 text-sm text-slate-600`}>{chu}</div>
}

export default function App() {
  const [chuaDangNhap, setChuaDangNhap] = useState<'cho' | 'co' | 'khong'>(CHE_DO_THU ? 'co' : 'cho')
  const [phanHoi, setPhanHoi] = useState<PhanHoiDuLieu | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [dangTai, setDangTai] = useState(false)
  const { muc, loc, tep, hoSo: khoaHoSo, dongHoSo } = useDiaChi()

  const tai = useCallback(async () => {
    setDangTai(true)
    setLoi(null)
    try {
      setPhanHoi(await taiDuLieu())
    } catch (e) {
      setLoi(e instanceof Error ? e.message : String(e))
    } finally {
      setDangTai(false)
    }
  }, [])

  useEffect(() => {
    if (CHE_DO_THU) {
      void tai()
      return
    }
    return theoDoiNguoiDung((u) => {
      if (!u) {
        setChuaDangNhap('khong')
        veTrangChuDangNhap()
      } else {
        setChuaDangNhap('co')
        void tai()
      }
    })
  }, [tai])

  // sang mục khác thì về đầu trang
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [muc])

  const duLieu = phanHoi?.duLieu ?? null
  const hoSo = useMemo(() => (duLieu ? dungHoSo(duLieu) : []), [duLieu])

  let noiDung
  if (chuaDangNhap === 'cho') noiDung = <Nhan chu="Đang mở…" />
  else if (chuaDangNhap === 'khong') noiDung = <Nhan chu="Đang chuyển về trang đăng nhập…" />
  else if (loi)
    noiDung = (
      <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800">
        <div className="font-semibold">Không tải được dữ liệu</div>
        <div className="mt-1 break-words">{loi}</div>
        <button type="button" onClick={() => void tai()} className="mt-3 rounded-lg bg-red-700 px-3 py-1.5 text-white">
          Thử lại
        </button>
      </div>
    )
  else if (!phanHoi) noiDung = <Nhan chu={dangTai ? 'Đang tải…' : 'Đang mở…'} />
  else if (muc === 'cap-nhat') noiDung = <CapNhat />
  else if (!duLieu)
    noiDung = (
      <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        Chưa có dữ liệu. Trên máy chạy: <code className="break-words">python tools/xuat_kenh.py --day</code> (trong thư mục F:\AI\18.Claude_VIDEO_ytb)
      </div>
    )
  else if (muc === 'tong-quan') noiDung = <TongQuan duLieu={duLieu} lichSu={phanHoi.lichSu} hoSo={hoSo} />
  else if (muc === 'video') noiDung = <BangVideo video={duLieu.video} loc={loc.loc} />
  else if (muc === 'lich') noiDung = <LichDang video={duLieu.video} />
  else if (muc === 'de-tai') noiDung = <KhoDeTai deTai={duLieu.deTai} loc={loc.loc} chiSao={loc.sao === '1'} soChon={loc.so ? Number(loc.so) : null} />
  else if (muc === 'san-xuat') noiDung = <SanXuat sanXuat={duLieu.sanXuat} />
  else noiDung = <BaoCao baoCao={duLieu.baoCao} chon={tep} />

  const nutTai = (lop: string) => (
    <button
      type="button"
      disabled={dangTai || chuaDangNhap !== 'co'}
      onClick={() => void tai()}
      className={`rounded-lg bg-white/15 px-3 py-1.5 text-sm text-white hover:bg-white/25 disabled:opacity-50 ${lop}`}
    >
      ↻ Tải lại
    </button>
  )

  return (
    <NguCanhHoSo.Provider value={hoSo}>
      <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
        <aside className="bg-slate-900 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[220px] lg:shrink-0 lg:flex-col">
          <div className="flex items-center gap-3 px-3 py-3 lg:px-4 lg:py-4">
            {QUA_CONG && (
              <a href="../" title="Về trang chủ" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
                  <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                </svg>
              </a>
            )}
            <div className="min-w-0 flex-1">
              <h1 className="text-lg leading-tight font-bold">Kênh YouTube</h1>
              <div className="truncate text-xs text-slate-300">{duLieu ? duLieu.kenh.ten : 'The Ancient You'}</div>
            </div>
            {nutTai('shrink-0 lg:hidden')}
          </div>
          <nav className="flex gap-1 overflow-x-auto px-2 pb-2 lg:flex-1 lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:pb-0">
            {TABS.map(([k, ten]) => (
              <a
                key={k}
                href={lienKetMuc(k)}
                aria-current={muc === k ? 'page' : undefined}
                className={`shrink-0 rounded-lg px-3 py-2 text-left text-sm whitespace-nowrap ${muc === k ? 'font-semibold text-white' : 'text-slate-300 hover:bg-white/10'}`}
                style={muc === k ? { background: MAU_APP } : undefined}
              >
                {ten}
              </a>
            ))}
          </nav>
          <div className="hidden px-4 py-4 lg:block">
            {duLieu && <div className="mb-2 text-xs text-slate-400">Cập nhật lúc {gioVN(duLieu.taoLuc)}</div>}
            {nutTai('w-full')}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {CHE_DO_THU && <div className="bg-amber-200 px-3 py-1 text-center text-xs font-medium text-amber-900">Chế độ thử trên máy</div>}
          {duLieu && duLieu.ghiChu.length > 0 && (
            <div className="border-b border-amber-300 bg-amber-100 px-4 py-1.5 text-xs break-words text-amber-900 lg:px-6">
              <b>Cảnh báo:</b> {duLieu.ghiChu.join(' · ')}
            </div>
          )}
          <main className="w-full min-w-0 flex-1 px-4 py-4 lg:px-6">{noiDung}</main>
          <footer className="mt-8 w-full border-t border-slate-200 px-4 py-4 text-center text-xs text-slate-500">
            (C) August87 - 0982722036
            <div className="mt-1">Số liệu YouTube Analytics chậm 1–2 ngày so với Studio</div>
          </footer>
        </div>

        {khoaHoSo && duLieu && <HoSoVideo khoa={khoaHoSo} hoSo={hoSo} duLieu={duLieu} dong={dongHoSo} />}
      </div>
    </NguCanhHoSo.Provider>
  )
}
