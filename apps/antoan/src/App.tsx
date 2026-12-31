import type { User } from 'firebase/auth'
import { Fragment, useEffect, useState } from 'react'
import BangDuoi from './components/BangDuoi'
import CaiDatPage from './components/CaiDatPage'
import CongNo from './components/CongNo'
import DanhSach, { type LocBanDau } from './components/DanhSach'
import DanTin from './components/DanTin'
import LichThang from './components/LichThang'
import NamGiang from './components/NamGiang'
import SuaLop from './components/SuaLop'
import TongHop from './components/TongHop'
import { MO_CAI_DAT, QUA_CONG, TRANG_CHU, veTrangChuDangNhap } from './lib/cong'
import { dongBoNen, useLoiLich, useLop } from './lib/hooks'
import { GIO_MAC_DINH, homNay, lopMoi, ngayVN, thu, type LopGiang } from './lib/model'
import { CHUA_DANG_NHAP, setStore } from './lib/store'
import { congNo } from './lib/tinh'

type Tab = 'lich' | 'danhSach' | 'congNo' | 'tongHop' | 'namGiang' | 'caiDat'
type Mode = { kind: 'checking' } | { kind: 'login' } | { kind: 'cloud'; user: User }

const fb = () => import('./lib/firebase')

export default function App() {
  const [mode, setMode] = useState<Mode>({ kind: 'checking' })
  const [loiDN, setLoiDN] = useState('')

  useEffect(() => {
    let unsub = () => {}
    fb().then(({ onUser, storeFor }) => {
      unsub = onUser((u) => {
        if (u) {
          setStore(storeFor(u))
          setMode({ kind: 'cloud', user: u })
        } else {
          setStore(CHUA_DANG_NHAP)
          setMode({ kind: 'login' })
        }
      })
    })
    return () => unsub()
  }, [])

  async function dangNhap() {
    setLoiDN('')
    try {
      await (await fb()).dangNhapGoogle()
    } catch (e) {
      const code = (e as { code?: string }).code ?? ''
      if (code.includes('popup-closed') || code.includes('cancelled')) return
      setLoiDN(
        code.includes('unauthorized-domain')
          ? 'Tên miền này chưa được phép đăng nhập: Firebase Console → Authentication → Settings → Authorized domains, thêm tên miền của trang.'
          : code.includes('popup-blocked')
            ? 'Trình duyệt đã chặn cửa sổ đăng nhập. Cho phép cửa sổ bật lên (popup) rồi bấm lại.'
            : 'Đăng nhập không được: ' + ((e as Error).message || code),
      )
    }
  }

  if (mode.kind === 'checking') return <p className="p-8 text-slate-500">Đang khởi động…</p>
  if (mode.kind === 'login' && QUA_CONG) {
    // Qua cổng chung: đăng nhập ở trang chủ
    veTrangChuDangNhap()
    return <p className="p-8 text-slate-500">Đang về trang chủ để đăng nhập…</p>
  }
  if (mode.kind === 'login') {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="card w-full max-w-md space-y-4 text-center">
          <h1 className="flex items-center justify-center gap-2 text-xl font-bold text-slate-800"><img src="icon.svg" alt="" className="h-9 w-9" />Quản lý công việc</h1>
          <p className="text-sm text-slate-600">Đăng nhập Google để dữ liệu được cất trên mạng: máy tính, điện thoại đều thấy cùng một lịch. Chỉ tài khoản của anh xem được dữ liệu của anh.</p>
          <button className="btn-primary w-full py-2.5 text-base" onClick={() => void dangNhap()}>Đăng nhập bằng Google</button>
          {loiDN && <p className="rounded bg-red-50 p-2 text-left text-xs text-red-700">{loiDN}</p>}
          <BanQuyen />
        </div>
      </div>
    )
  }
  return <ManHinh user={mode.user} />
}

/** Chân trang chung (mẫu thống nhất trang chủ + 5 app): cuối nội dung, đường kẻ mảnh phía trên, cách 32px, đệm 16px, chữ 12px xám, căn giữa. */
function BanQuyen() {
  return (
    <footer className="mt-8 w-full border-t border-slate-200 px-4 py-4 text-center text-xs text-slate-500">
      <p>(C) August87 - 0982722036</p>
    </footer>
  )
}

function ManHinh({ user }: { user: User }) {
  const ds = useLop()
  const loiLich = useLoiLich()
  const [tab, setTab] = useState<Tab>(MO_CAI_DAT ? 'caiDat' : 'lich')
  const [sua, setSua] = useState<{ lop: LopGiang; moi: boolean } | null>(null)
  const [danTin, setDanTin] = useState(false)
  const [bangThem, setBangThem] = useState(false)
  // Ngày đang chọn ở Lịch: giữ khi đổi tab, nút + trên điện thoại thêm vào đúng ngày này
  const [ngayChon, setNgayChon] = useState(homNay)
  // Bộ lọc mang từ trang Tổng hợp sang Danh sách; đổi `lan` để Danh sách dựng lại với bộ lọc mới
  const [loc, setLoc] = useState<LocBanDau & { lan: number }>()

  // Mở thẳng một lớp: link từ Google Calendar / bot Telegram (?lop=id)
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('lop')
    if (!id || !ds) return
    const l = ds.find((x) => x.id === id)
    if (l) setSua({ lop: l, moi: false })
    history.replaceState(null, '', location.pathname)
  }, [ds])

  // Lớp còn chờ đẩy lên Google Calendar (sửa lúc mất mạng, lỗi lần trước…) -> thử lại khi mở app
  useEffect(() => {
    if (ds) void dongBoNen()
  }, [ds === null]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!ds) return <p className="p-8 text-slate-500">Đang tải lịch…</p>

  const soNo = congNo(ds).reduce((s, n) => s + n.lop.length, 0)
  const TABS: [Tab, string, string][] = [
    ['lich', '📅', 'Lịch'],
    ['danhSach', '📋', 'Danh sách'],
    ['congNo', '💰', `Công nợ${soNo ? ` (${soNo})` : ''}`],
    ['tongHop', '📊', 'Tổng hợp'],
    ['namGiang', '🎨', 'Năm giảng'],
    // Qua cổng chung: Cài đặt mở từ trang chủ (?cai-dat), không nằm trên thanh tab
    ...(QUA_CONG ? [] : [['caiDat', '⚙️', 'Cài đặt'] as [Tab, string, string]]),
  ]
  // Điện thoại: 2 tab · nút + · 2 tab; Cài đặt nằm ở góc phải đầu trang; Năm giảng mở từ Tổng hợp
  const tabDuoi = TABS.filter(([k]) => k !== 'caiDat' && k !== 'namGiang')
  const sangDuoi = tab === 'namGiang' ? 'tongHop' : tab
  const ngayThem = tab === 'lich' ? ngayChon : homNay()
  const chonTab = (k: Tab) => {
    setTab(k)
    scrollTo(0, 0)
  }
  const mo = (l: LopGiang) => setSua({ lop: l, moi: !ds.some((x) => x.id === l.id) })
  const them = (ngay = homNay(), congViec = false) =>
    setSua({ lop: lopMoi({ ngay, congViec, ...(congViec ? { buoi: 'ca_ngay', gioBD: GIO_MAC_DINH.ca_ngay[0], gioKT: GIO_MAC_DINH.ca_ngay[1] } : { gioBD: GIO_MAC_DINH.sang[0], gioKT: GIO_MAC_DINH.sang[1] }) }), moi: true })

  return (
    <div className="w-full p-2 pb-24 sm:p-4 lg:px-6">
      <header className="sticky top-0 z-20 -mx-2 mb-2 flex items-center gap-2 bg-slate-50/95 px-2 pb-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] backdrop-blur sm:static sm:mx-0 sm:mb-3 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-[env(safe-area-inset-top)] sm:backdrop-blur-none">
        {QUA_CONG && <NutTrangChu />}
        <h1 className="flex items-center gap-2 text-lg font-bold text-slate-800"><img src="icon.svg" alt="" className="h-7 w-7" /><span className="hidden sm:inline">Quản lý công việc</span><span className="sm:hidden">{tab === 'lich' ? 'Lịch công việc' : TABS.find(([k]) => k === tab)?.[2].replace(/ \(.*\)$/, '') ?? 'Cài đặt'}</span></h1>
        {/* máy tính: tab ở trên; điện thoại: thanh tab dưới đáy */}
        <nav className="ml-4 hidden gap-1 sm:flex">
          {TABS.map(([k, icon, ten]) => (
            <button key={k} onClick={() => setTab(k)} className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ${tab === k ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-slate-200'}`}>
              {icon} {ten}
            </button>
          ))}
        </nav>
        <span className="flex-1" />
        <button className="btn" onClick={() => setDanTin(true)}>📋 <span className="hidden sm:inline">Dán tin nhắn</span><span className="sm:hidden">Dán tin</span></button>
        {!QUA_CONG && (
          <button className={`grid h-10 w-10 place-items-center rounded-md text-xl sm:hidden ${tab === 'caiDat' ? 'bg-teal-100' : ''}`} onClick={() => chonTab('caiDat')} aria-label="Cài đặt">⚙️</button>
        )}
        <button className="btn-primary hidden sm:inline-flex" onClick={() => them()}>+ Thêm lớp</button>
        {/* Qua cổng chung: đăng xuất ở trang chủ (nút nhà góc trái) */}
        {!QUA_CONG && (
          <button className="hidden text-xs text-slate-400 hover:text-slate-600 sm:block" title={user.email ?? ''} onClick={() => void fb().then((f) => f.dangXuat())}>Đăng xuất</button>
        )}
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white/95 backdrop-blur sm:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {tabDuoi.map(([k, icon, ten], i) => (
          <Fragment key={k}>
            {i === 2 && (
              <button className="flex flex-1 items-center justify-center" onClick={() => setBangThem(true)} aria-label="Thêm lịch">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-700 text-3xl leading-none text-white shadow active:bg-teal-800">+</span>
              </button>
            )}
            <button onClick={() => chonTab(k)} aria-current={sangDuoi === k ? 'page' : undefined} className={`relative flex min-h-14 flex-1 flex-col items-center justify-center text-xs ${sangDuoi === k ? 'font-semibold text-teal-700' : 'text-slate-500'}`}>
              {sangDuoi === k && <span className="absolute inset-x-4 top-0 h-0.5 rounded-b bg-teal-700" />}
              <span className="text-lg leading-6">{icon}</span>
              {ten.replace(/ \(.*\)$/, '')}
              {k === 'congNo' && soNo > 0 && <span className="absolute left-1/2 top-1 ml-1.5 rounded-full bg-amber-500 px-1.5 text-[10px] font-semibold leading-4 text-white">{soNo}</span>}
            </button>
          </Fragment>
        ))}
      </nav>

      {loiLich && <p className="mb-2 rounded bg-amber-50 px-3 py-1.5 text-xs text-amber-800">📅 Chưa đồng bộ được Google Calendar: {loiLich}</p>}

      {tab === 'lich' && <LichThang ds={ds} onMo={mo} onThem={them} chon={ngayChon} setChon={setNgayChon} />}
      {tab === 'danhSach' && <DanhSach key={loc?.lan ?? 0} ds={ds} onMo={mo} locBanDau={loc} />}
      {tab === 'congNo' && <CongNo ds={ds} onMo={mo} />}
      {tab === 'namGiang' && <NamGiang ds={ds} onMo={mo} />}
      {tab === 'tongHop' && (
        <button className="card mb-3 flex w-full items-center gap-3 !p-3 text-left active:bg-slate-100 sm:hidden" onClick={() => chonTab('namGiang')}>
          <span className="text-xl">🎨</span>
          <span className="flex-1 text-sm font-medium text-slate-800">Năm giảng: cả năm trong một tấm ảnh</span>
          <span className="text-slate-400">›</span>
        </button>
      )}
      {tab === 'tongHop' && (
        <TongHop
          ds={ds}
          onLoc={(l) => {
            setLoc({ ...l, lan: Date.now() })
            setTab('danhSach')
            scrollTo(0, 0)
          }}
        />
      )}
      {tab === 'caiDat' && <CaiDatPage ds={ds} />}

      <BanQuyen />

      {bangThem && (
        <BangDuoi tieuDe={`Thêm vào ${thu(ngayThem)} ${ngayVN(ngayThem)}`} onDong={() => setBangThem(false)}>
          {([
            ['🎓', 'Lớp giảng', 'Có đối tác, khách hàng, thù lao', () => them(ngayThem)],
            ['💼', 'Lịch công việc', 'Đánh dấu ngày bận, lên task từng ngày', () => them(ngayThem, true)],
            ['📋', 'Dán tin nhắn', 'AI đọc tin Zalo rồi tự điền ngày, giờ', () => setDanTin(true)],
          ] as const).map(([icon, ten, moTa, lam]) => (
            <button key={ten} className="flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left active:bg-slate-100" onClick={() => { setBangThem(false); lam() }}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-xl">{icon}</span>
              <span>
                <span className="block font-medium text-slate-800">{ten}</span>
                <span className="block text-xs text-slate-500">{moTa}</span>
              </span>
            </button>
          ))}
        </BangDuoi>
      )}
      {danTin && <DanTin onDong={() => setDanTin(false)} onMo={(l) => setSua({ lop: l, moi: true })} />}
      {sua && <SuaLop key={sua.lop.id} lop={sua.lop} moi={sua.moi} tatCa={ds} onDong={() => setSua(null)} />}
    </div>
  )
}

/** Nút về trang chủ chung (mẫu thống nhất 5 app): góc trái đầu trang, ô 40px bo 8px, biểu tượng ngôi nhà. */
function NutTrangChu() {
  return (
    <a href={TRANG_CHU} aria-label="Về trang chủ" title="Về trang chủ" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
        <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      </svg>
    </a>
  )
}
