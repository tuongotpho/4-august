import { useCallback, useEffect, useState } from 'react'
import type { PhanHoiDuLieu } from './kieu'
import { CHE_DO_THU, QUA_CONG, taiDuLieu, veTrangChuDangNhap } from './api'
import { theoDoiNguoiDung } from './firebase'
import { gioVN } from './lich'
import { MAU_APP, the } from './chung'
import TongQuan from './TongQuan'
import LichDang from './LichDang'
import KhoDeTai from './KhoDeTai'
import SanXuat from './SanXuat'
import BaoCao from './BaoCao'
import CapNhat from './CapNhat'

type Tab = 'tong' | 'lich' | 'detai' | 'sanxuat' | 'baocao' | 'capnhat'
const TABS: [Tab, string][] = [
  ['tong', 'Tổng quan'],
  ['lich', 'Lịch đăng'],
  ['detai', 'Đề tài'],
  ['sanxuat', 'Sản xuất'],
  ['baocao', 'Báo cáo'],
  ['capnhat', 'Cập nhật'],
]

function Nhan({ chu }: { chu: string }) {
  return <div className={`${the} p-4 text-sm text-slate-600`}>{chu}</div>
}

export default function App() {
  const [chuaDangNhap, setChuaDangNhap] = useState<'cho' | 'co' | 'khong'>(CHE_DO_THU ? 'co' : 'cho')
  const [phanHoi, setPhanHoi] = useState<PhanHoiDuLieu | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [dangTai, setDangTai] = useState(false)
  const [tab, setTab] = useState<Tab>(() => (location.search.includes('cai-dat') ? 'capnhat' : 'tong'))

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

  const duLieu = phanHoi?.duLieu ?? null

  let noiDung
  if (chuaDangNhap === 'cho') noiDung = <Nhan chu="Đang mở…" />
  else if (chuaDangNhap === 'khong') noiDung = <Nhan chu="Đang chuyển về trang đăng nhập…" />
  else if (loi)
    noiDung = (
      <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
        <div className="font-semibold">Không tải được dữ liệu</div>
        <div className="mt-1 break-words">{loi}</div>
        <button type="button" onClick={() => void tai()} className="mt-3 rounded-lg bg-red-700 px-3 py-1.5 text-white">
          Thử lại
        </button>
      </div>
    )
  else if (!phanHoi) noiDung = <Nhan chu={dangTai ? 'Đang tải…' : 'Đang mở…'} />
  else if (tab === 'capnhat') noiDung = <CapNhat />
  else if (!duLieu)
    noiDung = (
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        Chưa có dữ liệu. Trên máy chạy: <code className="break-words">python tools/xuat_kenh.py --day</code> (trong thư mục F:\AI\18.Claude_VIDEO_ytb)
      </div>
    )
  else if (tab === 'tong') noiDung = <TongQuan duLieu={duLieu} lichSu={phanHoi.lichSu} />
  else if (tab === 'lich') noiDung = <LichDang video={duLieu.video} />
  else if (tab === 'detai') noiDung = <KhoDeTai deTai={duLieu.deTai} />
  else if (tab === 'sanxuat') noiDung = <SanXuat sanXuat={duLieu.sanXuat} baoCao={duLieu.baoCao} />
  else noiDung = <BaoCao baoCao={duLieu.baoCao} />

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {CHE_DO_THU && <div className="bg-amber-200 px-3 py-1 text-center text-xs font-medium text-amber-900">Chế độ thử trên máy</div>}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-3 py-3 sm:px-4">
          {QUA_CONG && (
            <a href="../" title="Về trang chủ" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
                <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              </svg>
            </a>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold" style={{ color: MAU_APP }}>
              Kênh YouTube
            </h1>
            <div className="truncate text-xs text-slate-500">
              {duLieu ? duLieu.kenh.ten : 'The Ancient You'}
              {duLieu && ` · Cập nhật lúc ${gioVN(duLieu.taoLuc)}`}
            </div>
          </div>
          <button
            type="button"
            disabled={dangTai || chuaDangNhap !== 'co'}
            onClick={() => void tai()}
            className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            ↻ Tải lại
          </button>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 sm:px-4">
          {TABS.map(([k, ten]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`shrink-0 border-b-2 px-3 py-2 text-sm whitespace-nowrap ${tab === k ? 'font-semibold' : 'border-transparent text-slate-600'}`}
              style={tab === k ? { color: MAU_APP, borderColor: MAU_APP } : undefined}
            >
              {ten}
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 sm:px-4">{noiDung}</main>
      <footer className="mt-8 w-full border-t border-slate-200 px-4 py-4 text-center text-xs text-slate-500">
        (C) August87 - 0982722036
        <div className="mt-1">Số liệu YouTube Analytics chậm 1–2 ngày so với Studio</div>
      </footer>
    </div>
  )
}
