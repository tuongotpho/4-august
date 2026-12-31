import { useEffect, useMemo, useRef, useState } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { coFirebase, firebase } from '../lib/firebase.js';
import { MO_CAI_DAT, QUA_CONG, TRANG_CHU, veTrangChuDangNhap } from '../lib/cong.js';
import { FirestoreStore } from '../lib/firestore_store.js';
import { LocalStore } from '../lib/local_store.js';
import type { DataStore } from '../lib/store.js';
import {
  cacNam,
  dinhDangTien,
  docJson,
  loc,
  soQuy,
  tong,
  xuatCsv,
  type BoLoc,
} from '../lib/tinh_toan.js';
import type { GiaoDich, Loai } from '../lib/types.js';
import { dsNhom, NHOM_RIENG_TRONG, themNhom, type NhomRieng } from '../lib/nhom.js';
import { apMau, MAU_MAC_DINH, mauTuGiaoDich, ngayTruoc, type MauNhap } from '../lib/mau_nhap.js';
import { congNo, giaoDichTra } from '../lib/cong_no.js';
import { taoId } from '../lib/store.js';
import { BangSo } from './BangSo.js';
import { ChonMau } from './ChonMau.js';
import { CongNo } from './CongNo.js';
import { FormGiaoDich } from './FormGiaoDich.js';
import { KetNoiAI } from './KetNoiAI.js';
import { QuanLyNhom } from './QuanLyNhom.js';
import { SuaNhomNhieu } from './SuaNhomNhieu.js';
import { ThongKe } from './ThongKe.js';
import { BaoCaoNam } from './BaoCaoNam.js';

export function App() {
  const fb = firebase();
  const [user, setUser] = useState<User | null | undefined>(fb ? undefined : null);

  useEffect(() => (fb ? onAuthStateChanged(fb.auth, setUser) : undefined), []);

  const store = useMemo<DataStore | null>(() => {
    if (!fb) return new LocalStore();
    return user ? new FirestoreStore(fb.db, user.uid) : null;
  }, [user]);

  if (coFirebase && user === undefined) return <div className="giua">Đang tải…</div>;
  if (coFirebase && !user && QUA_CONG) {
    // Qua cổng chung: đăng nhập ở trang chủ
    veTrangChuDangNhap();
    return <div className="giua">Đang về trang chủ để đăng nhập…</div>;
  }
  if (coFirebase && !user)
    return (
      <div className="giua">
        <h1>Quỹ phòng KTAT</h1>
        <button className="chinh" onClick={() => signInWithPopup(fb!.auth, new GoogleAuthProvider())}>
          Đăng nhập bằng Google
        </button>
        <BanQuyen />
      </div>
    );

  return <SoQuy store={store!} user={user ?? null} onDangXuat={fb ? () => signOut(fb.auth) : undefined} />;
}

function BanQuyen() {
  return (
    <footer className="ban-quyen">
      <p>(C) August87 - 0982722036</p>
    </footer>
  );
}

type Tab = 'so' | 'thong-ke' | 'cong-no';

function SoQuy({ store, user, onDangXuat }: { store: DataStore; user: User | null; onDangXuat?: () => void }) {
  const [ds, setDs] = useState<GiaoDich[] | null>(null);
  const [loi, setLoi] = useState('');
  const [tab, setTab] = useState<Tab>('so');
  const [boLoc, setBoLoc] = useState<BoLoc>({});
  /** Form đang mở: sửa một giao dịch, hoặc thêm mới (theo mẫu hoặc trống). */
  const [form, setForm] = useState<{ ban?: GiaoDich; mau?: MauNhap | null; macDinh?: GiaoDich; tieuDe?: string } | null>(null);
  const [moChonMau, setMoChonMau] = useState(false);
  const [moAI, setMoAI] = useState(MO_CAI_DAT);
  /** Điện thoại: menu ⋯ ở đầu trang và phần lọc thêm (nhóm, năm, tháng…) mặc định gập. */
  const [moMenu, setMoMenu] = useState(false);
  const [moLoc, setMoLoc] = useState(false);
  const [moBaoCao, setMoBaoCao] = useState(false);
  const [mauRieng, setMauRieng] = useState<MauNhap[] | null>(null);
  /** null = chưa tải xong */
  const [nhomDaTai, setNhomDaTai] = useState<NhomRieng | null>(null);
  const nhomRieng = nhomDaTai ?? NHOM_RIENG_TRONG;
  const [moNhom, setMoNhom] = useState(false);
  /** Chọn nhiều dòng ở Sổ quỹ (null = tắt) và các dòng đang mở hộp sửa nhóm */
  const [chon, setChon] = useState<Set<string> | null>(null);
  const [suaNhom, setSuaNhom] = useState<GiaoDich[] | null>(null);
  const dsMau = mauRieng ?? MAU_MAC_DINH;
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => store.theoDoi(setDs, (e) => setLoi(e.message)), [store]);
  useEffect(() => store.theoDoiMau(setMauRieng), [store]);
  useEffect(() => store.theoDoiNhom(setNhomDaTai), [store]);

  const taoNhom = async (loai: Loai, ten: string) => {
    // Chưa biết các nhóm đã có mà ghi thì sẽ đè mất chúng
    if (!nhomDaTai) throw new Error('Đang tải danh sách nhóm, thử lại sau giây lát');
    const kq = themNhom(nhomRieng, loai, ten);
    await store.luuNhom(kq.rieng);
    return kq.ten;
  };

  const themMau = (g: GiaoDich) => {
    const ten = prompt('Tên mẫu (hiện trên nút)', g.noiDung.trim());
    if (ten == null) return;
    store.luuMau([...dsMau, mauTuGiaoDich(g, ten)]).then(() => alert(`Đã thêm mẫu "${ten || g.noiDung}"`));
  };

  const so = useMemo(() => soQuy(ds ?? []), [ds]);
  const daLoc = useMemo(() => loc(so, boLoc), [so, boLoc]);
  const tongHet = tong(so);
  const tongLoc = tong(daLoc);
  const coLoc = Object.values(boLoc).some(Boolean);
  const soLocThem = (['loai', 'nhom', 'nam', 'thang', 'chiCanKiemTra'] as const).filter((k) => boLoc[k]).length;
  const soCanKT = so.filter((g) => g.canhBao.length).length;
  const khoanUng = useMemo(() => congNo(ds ?? [], ngayTruoc(0)), [ds]);
  const nam = cacNam(so);
  // Kèm cả nhóm chỉ có trong giao dịch (nhập từ file) để vẫn lọc được
  const loaiLoc: Loai[] = boLoc.loai ? [boLoc.loai] : ['thu', 'chi'];
  const nhomLoc = [
    ...new Set([...loaiLoc.flatMap((l) => dsNhom(l, nhomRieng)), ...so.filter((g) => loaiLoc.includes(g.loai)).map((g) => g.nhom)]),
  ];

  const datLoc = (b: Partial<BoLoc>) => setBoLoc((x) => ({ ...x, ...b }));

  async function nhapFile(f: File) {
    try {
      const moi = docJson(JSON.parse(await f.text()));
      const thayThe =
        (ds?.length ?? 0) > 0 &&
        confirm(
          `Nhập ${moi.length} giao dịch.\n\nOK = THAY THẾ toàn bộ ${ds!.length} giao dịch hiện có.\nHủy = gộp thêm (trùng mã thì ghi đè).`,
        );
      await store.nhap(moi, thayThe);
    } catch (e) {
      alert('Không nhập được: ' + (e as Error).message);
    }
  }

  function xuat() {
    const blob = new Blob([xuatCsv(daLoc)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `so-quy-ktat-${new Date().toLocaleDateString('sv-SE')}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="trang">
      <header>
        {/* Qua cổng chung: nút về trang chủ (mẫu thống nhất 5 app: góc trái, ô 40px, ngôi nhà), luôn hiện */}
        {QUA_CONG && (
          <a className="nut-trang-chu" href={TRANG_CHU} aria-label="Về trang chủ" title="Về trang chủ">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
              <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            </svg>
          </a>
        )}
        <h1>Quỹ phòng KTAT</h1>
        <div className={moMenu ? 'tai-khoan mo' : 'tai-khoan'}>
          <button className="nut-menu" aria-label="Menu" aria-expanded={moMenu} onClick={() => setMoMenu(!moMenu)}>
            ⋯
          </button>
          {moMenu && <div className="nen-menu" onClick={() => setMoMenu(false)} />}
          {/* Máy tính: các nút nằm ngang. Điện thoại: thành danh sách thả xuống từ nút ⋯ */}
          <div className="menu" onClick={() => setMoMenu(false)}>
            {user ? (
              <span className="nho email">{user.email}</span>
            ) : (
              <span className="nho email" title="Chưa cấu hình Firebase — dữ liệu chỉ nằm trong trình duyệt này">
                Lưu trên máy này
              </span>
            )}
            {/* Qua cổng chung: Kết nối AI, đăng xuất ở trang chủ (trang chủ mở Kết nối AI bằng ?cai-dat) */}
            {user && store.ai && !QUA_CONG && <button onClick={() => setMoAI(true)}>Kết nối AI</button>}
            <button onClick={() => fileRef.current?.click()}>Nhập JSON</button>
            <button onClick={xuat} disabled={!daLoc.length}>
              Xuất Excel (CSV)
            </button>
            <button onClick={() => setMoBaoCao(true)} disabled={!so.length}>
              Báo cáo năm
            </button>
            {user && !QUA_CONG && <button onClick={onDangXuat}>Đăng xuất</button>}
          </div>
        </div>
      </header>

      <div className="tong-hop">
        <div className="o-so">
          <span>Tồn quỹ</span>
          <b className={tongHet.ton < 0 ? 'am' : ''}>{dinhDangTien(tongHet.ton)}</b>
        </div>
        <div className="o-so">
          <span>Tổng thu{coLoc && ' (đang lọc)'}</span>
          <b className="thu">{dinhDangTien(coLoc ? tongLoc.thu : tongHet.thu)}</b>
        </div>
        <div className="o-so">
          <span>Tổng chi{coLoc && ' (đang lọc)'}</span>
          <b className="chi">{dinhDangTien(coLoc ? tongLoc.chi : tongHet.chi)}</b>
        </div>
      </div>

      <nav className="the-tab">
        <button className={tab === 'so' ? 'chon' : ''} onClick={() => setTab('so')}>
          Sổ quỹ
        </button>
        <button className={tab === 'thong-ke' ? 'chon' : ''} onClick={() => setTab('thong-ke')}>
          Thống kê
        </button>
        <button className={tab === 'cong-no' ? 'chon' : ''} onClick={() => setTab('cong-no')}>
          Công nợ ứng
        </button>
        <span style={{ flex: 1 }} className="an-dt" />
        <button className="chinh an-dt" onClick={() => setMoChonMau(true)}>
          + Thêm
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) nhapFile(f);
            e.target.value = '';
          }}
        />
      </nav>

      {loi && <p className="loi">{loi}</p>}

      {ds === null ? (
        <p className="giua">Đang tải dữ liệu…</p>
      ) : ds.length === 0 ? (
        <div className="trong">
          <p>Chưa có giao dịch nào.</p>
          <p className="nho">
            Bấm <b>Nhập JSON</b> và chọn file <code>data/giao_dich.json</code> (tạo bởi <code>scripts/chuan_hoa.py</code>), hoặc{' '}
            <b>+ Thêm</b> để nhập tay.
          </p>
        </div>
      ) : (
        <>
          <div className="bo-loc" hidden={tab === 'cong-no'}>
            <input
              type="search"
              placeholder="Tìm nội dung, người, ghi chú…"
              value={boLoc.tuKhoa ?? ''}
              onChange={(e) => datLoc({ tuKhoa: e.target.value })}
            />
            <button className={soLocThem ? 'nut-loc chon' : 'nut-loc'} aria-expanded={moLoc} onClick={() => setMoLoc(!moLoc)}>
              Lọc{soLocThem ? ` (${soLocThem})` : ''} {moLoc ? '▴' : '▾'}
            </button>
            <div className={moLoc ? 'loc-them mo' : 'loc-them'}>
              <select value={boLoc.loai ?? ''} onChange={(e) => datLoc({ loai: e.target.value as BoLoc['loai'], nhom: '' })}>
                <option value="">Thu + Chi</option>
                <option value="thu">Thu</option>
                <option value="chi">Chi</option>
              </select>
              <select value={boLoc.nhom ?? ''} onChange={(e) => datLoc({ nhom: e.target.value })}>
                <option value="">Mọi nhóm</option>
                {nhomLoc.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <select value={boLoc.nam ?? ''} onChange={(e) => datLoc({ nam: e.target.value })}>
                <option value="">Mọi năm</option>
                {nam.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <select value={boLoc.thang ?? ''} onChange={(e) => datLoc({ thang: e.target.value })}>
                <option value="">Mọi tháng</option>
                {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((t) => (
                  <option key={t} value={t}>
                    Tháng {+t}
                  </option>
                ))}
              </select>
              <label className="o-chon">
                <input type="checkbox" checked={!!boLoc.chiCanKiemTra} onChange={(e) => datLoc({ chiCanKiemTra: e.target.checked })} />
                Cần kiểm tra ({soCanKT})
              </label>
              {coLoc && <button onClick={() => setBoLoc({})}>Bỏ lọc</button>}
            </div>
          </div>

          {tab === 'cong-no' ? (
            <CongNo
              ds={khoanUng}
              ton={tongHet.ton}
              onChon={(g) => setForm({ ban: g })}
              onTra={(k) =>
                setForm({
                  macDinh: giaoDichTra(k, taoId(), ngayTruoc(0)),
                  tieuDe: k.chieu === 'phong_no' ? 'Trả tiền ứng' : 'Thu hồi tiền ứng',
                })
              }
            />
          ) : tab === 'so' ? (
            <BangSo
              ds={daLoc}
              onChon={(g) => setForm({ ban: g })}
              onSuaNhom={setSuaNhom}
              onQuanLyNhom={() => setMoNhom(true)}
              chon={chon}
              datChon={setChon}
            />
          ) : (
            <>
              <div className="nut-hang" style={{ marginBottom: 12 }}>
                <button className="chinh" onClick={() => setMoBaoCao(true)} disabled={!so.length}>
                  📄 Báo cáo năm (in / PDF / Excel)
                </button>
              </div>
              <ThongKe ds={daLoc} />
            </>
          )}
        </>
      )}

      <BanQuyen />

      <button className="nut-noi" aria-label="Thêm giao dịch" onClick={() => setMoChonMau(true)}>
        +
      </button>

      {moAI && store.ai && <KetNoiAI ai={store.ai} onDong={() => setMoAI(false)} />}
      {moBaoCao && <BaoCaoNam ds={ds ?? []} dsNam={nam} onClose={() => setMoBaoCao(false)} />}

      {moNhom && (
        <QuanLyNhom rieng={nhomRieng} ds={so} dsMau={dsMau} onThem={taoNhom} onLuu={(r) => store.luuNhom(r)} onDong={() => setMoNhom(false)} />
      )}
      {suaNhom && (
        <SuaNhomNhieu
          ds={suaNhom}
          rieng={nhomRieng}
          onThemNhom={taoNhom}
          onLuu={async (thayDoi) => {
            await store.doiNhom(thayDoi);
            setSuaNhom(null);
            setChon(null);
          }}
          onDong={() => setSuaNhom(null)}
        />
      )}

      {moChonMau && (
        <ChonMau
          dsMau={dsMau}
          onChon={(m) => {
            setMoChonMau(false);
            setForm({ mau: m });
          }}
          onLuuMau={(x) => store.luuMau(x)}
          onDong={() => setMoChonMau(false)}
        />
      )}

      {form && (
        <FormGiaoDich
          ban={form.ban ?? null}
          macDinh={form.mau ? apMau(form.mau, ngayTruoc(0)) : form.macDinh}
          tenMau={form.mau ? `${form.mau.bieuTuong} ${form.mau.ten}` : form.tieuDe}
          khoanUng={khoanUng}
          nhomRieng={nhomRieng}
          onThemNhom={taoNhom}
          onLuu={(g) => store.luu(g)}
          onXoa={(id) => store.xoa(id)}
          onLuuMau={themMau}
          onDong={() => setForm(null)}
        />
      )}
    </div>
  );
}
