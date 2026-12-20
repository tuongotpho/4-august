import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { baoCaoNamCsv, lapBaoCaoNam, type DongNhom } from '../lib/bao_cao_nam.js';
import { dinhDangNgay, dinhDangTien } from '../lib/tinh_toan.js';
import type { GiaoDich } from '../lib/types.js';

const tien = (n: number) => (n ? dinhDangTien(n) : '—');
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '—');

function Muc({ so, ten, children }: { so: string; ten: string; children: React.ReactNode }) {
  return (
    <section className="muc">
      <h2>
        {so}. {ten}
      </h2>
      {children}
    </section>
  );
}

function BangNhom({ ds, tong, nam }: { ds: DongNhom[]; tong: number; nam: number }) {
  return (
    <table className="bang-in">
      <thead>
        <tr>
          <th>Nhóm</th>
          <th className="so">Số lần</th>
          <th className="so">Số tiền (đồng)</th>
          <th className="so">Tỷ lệ</th>
          <th className="so">Năm {nam - 1}</th>
        </tr>
      </thead>
      <tbody>
        {ds.map((n) => (
          <tr key={n.nhom}>
            <td>{n.nhom}</td>
            <td className="so">{n.so}</td>
            <td className="so">{tien(n.tien)}</td>
            <td className="so">{pct(n.tien, tong)}</td>
            <td className="so">{tien(n.namTruoc)}</td>
          </tr>
        ))}
        <tr className="dam">
          <td>Cộng</td>
          <td className="so">{ds.reduce((s, n) => s + n.so, 0)}</td>
          <td className="so">{tien(tong)}</td>
          <td className="so">{tong ? '100%' : '—'}</td>
          <td className="so">{tien(ds.reduce((s, n) => s + n.namTruoc, 0))}</td>
        </tr>
      </tbody>
    </table>
  );
}

/**
 * Báo cáo tổng hợp quỹ phòng theo năm — xem như trang A4, "In / Lưu PDF" dùng hộp in của trình duyệt,
 * "Xuất Excel" tải file CSV gồm các bảng của báo cáo + sổ quỹ năm.
 */
export function BaoCaoNam({ ds, dsNam, onClose }: { ds: GiaoDich[]; dsNam: string[]; onClose: () => void }) {
  const homNay = new Date().toLocaleDateString('sv-SE');
  const [nam, setNam] = useState(() => Number(dsNam.includes(homNay.slice(0, 4)) ? homNay.slice(0, 4) : dsNam.at(-1) ?? homNay.slice(0, 4)));
  const [kemSo, setKemSo] = useState(false);
  const bc = useMemo(() => lapBaoCaoNam(ds, nam, homNay), [ds, nam, homNay]);

  // khi in chỉ in khung báo cáo (CSS @media print trong styles.css)
  useEffect(() => {
    document.body.classList.add('in-bao-cao');
    const phim = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', phim);
    return () => {
      document.body.classList.remove('in-bao-cao');
      removeEventListener('keydown', phim);
    };
  }, [onClose]);

  function inRa() {
    const cu = document.title;
    document.title = `Bao cao quy phong nam ${nam}`; // tên file PDF gợi ý
    print();
    document.title = cu;
  }

  function xuatExcel() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([baoCaoNamCsv(bc)], { type: 'text/csv;charset=utf-8' }));
    a.download = `bao-cao-quy-ktat-nam-${nam}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return createPortal(
    <div className="bao-cao-in">
      <div className="khong-in thanh-bc">
        <b>Báo cáo năm</b>
        <select value={nam} onChange={(e) => setNam(Number(e.target.value))}>
          {dsNam.map((y) => (
            <option key={y} value={y}>
              Năm {y}
            </option>
          ))}
        </select>
        <label className="o-chon">
          <input type="checkbox" checked={kemSo} onChange={(e) => setKemSo(e.target.checked)} /> Kèm phụ lục sổ quỹ
        </label>
        <span style={{ flex: 1 }} />
        <button onClick={xuatExcel}>⬇ Xuất Excel</button>
        <button className="chinh" onClick={inRa}>
          🖨 In / Lưu PDF
        </button>
        <button onClick={onClose}>Đóng</button>
      </div>

      <div className="vung-cuon">
        <div className="trang-a4">
          <div className="dau-vb">
            <div>
              <div className="dam">PHÒNG KỸ THUẬT AN TOÀN</div>
            </div>
            <div className="nghieng">
              Ngày {homNay.slice(8, 10)} tháng {homNay.slice(5, 7)} năm {homNay.slice(0, 4)}
            </div>
          </div>
          <h1>Báo cáo tổng hợp quỹ phòng năm {nam}</h1>
          <p className="giua-dong nghieng">
            (Số liệu tính đến ngày {dinhDangNgay(homNay)}
            {nam < Number(homNay.slice(0, 4)) ? '' : ', năm chưa kết thúc'})
          </p>

          <Muc so="I" ten="Tổng quan">
            <table className="bang-in">
              <tbody>
                <tr>
                  <td>Tồn quỹ đầu năm (01/01/{nam})</td>
                  <td className="so">{dinhDangTien(bc.tonDau)}</td>
                </tr>
                <tr>
                  <td>Tổng thu trong năm</td>
                  <td className="so">{dinhDangTien(bc.thu)}</td>
                </tr>
                <tr>
                  <td>Tổng chi trong năm</td>
                  <td className="so">{dinhDangTien(bc.chi)}</td>
                </tr>
                <tr className="dam">
                  <td>Tồn quỹ cuối năm</td>
                  <td className="so">{dinhDangTien(bc.tonCuoi)}</td>
                </tr>
              </tbody>
            </table>
            <p className="ghi-chu">
              Đơn vị: đồng. {bc.soGd} giao dịch trong năm.
              {bc.khongNgay > 0 && ` Sổ có ${bc.khongNgay} giao dịch không ghi ngày — không tính vào năm nào.`}
            </p>
            <div className="dam">Nhận xét:</div>
            <ul>
              {bc.nhanXet.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Muc>

          {bc.soGd > 0 && (
            <>
              <Muc so="II" ten="Thu – chi theo tháng">
                <table className="bang-in">
                  <thead>
                    <tr>
                      <th>Tháng</th>
                      <th className="so">Thu</th>
                      <th className="so">Chi</th>
                      <th className="so">Chênh lệch</th>
                      <th className="so">Tồn cuối tháng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bc.thang.map((t) => (
                      <tr key={t.thang}>
                        <td>Tháng {t.thang}</td>
                        <td className="so">{tien(t.thu)}</td>
                        <td className="so">{tien(t.chi)}</td>
                        <td className="so">{tien(t.thu - t.chi)}</td>
                        <td className="so">{dinhDangTien(t.ton)}</td>
                      </tr>
                    ))}
                    <tr className="dam">
                      <td>Cả năm</td>
                      <td className="so">{tien(bc.thu)}</td>
                      <td className="so">{tien(bc.chi)}</td>
                      <td className="so">{tien(bc.thu - bc.chi)}</td>
                      <td className="so">{dinhDangTien(bc.tonCuoi)}</td>
                    </tr>
                  </tbody>
                </table>
              </Muc>

              <Muc so="III" ten="Thu theo nhóm">
                <BangNhom ds={bc.nhomThu} tong={bc.thu} nam={nam} />
              </Muc>

              <Muc so="IV" ten="Chi theo nhóm">
                <BangNhom ds={bc.nhomChi} tong={bc.chi} nam={nam} />
              </Muc>

              <Muc so="V" ten="Các khoản chi lớn nhất">
                <table className="bang-in">
                  <thead>
                    <tr>
                      <th>STT</th>
                      <th>Ngày</th>
                      <th>Nội dung</th>
                      <th>Nhóm</th>
                      <th className="so">Số tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bc.chiLon.map((g, i) => (
                      <tr key={g.id}>
                        <td className="giua-dong">{i + 1}</td>
                        <td className="ngay">{dinhDangNgay(g.ngay)}</td>
                        <td>{g.noiDung}</td>
                        <td>{g.nhom}</td>
                        <td className="so">{tien(g.soTien ?? 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Muc>

              <Muc so="VI" ten={`Tiền ứng còn treo (${bc.congNo.length})`}>
                {bc.congNo.length === 0 ? (
                  <p>Không còn khoản ứng nào chưa trả / chưa hoàn.</p>
                ) : (
                  <table className="bang-in">
                    <thead>
                      <tr>
                        <th>Ngày ứng</th>
                        <th>Nội dung</th>
                        <th>Đơn vị/Người</th>
                        <th>Chiều</th>
                        <th className="so">Còn lại</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bc.congNo.map((k) => (
                        <tr key={k.g.id}>
                          <td className="ngay">{dinhDangNgay(k.g.ngay)}</td>
                          <td>{k.g.noiDung}</td>
                          <td>{k.g.doiTuong}</td>
                          <td>{k.chieu === 'phong_no' ? 'Phòng nợ' : 'Nợ phòng'}</td>
                          <td className="so">{tien(k.conLai)}</td>
                        </tr>
                      ))}
                      <tr className="dam">
                        <td colSpan={4}>Phòng còn nợ / Người khác nợ phòng</td>
                        <td className="so">
                          {tien(bc.phongNo)} / {tien(bc.noPhong)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </Muc>
            </>
          )}

          <div className="ky">
            <div className="dam">NGƯỜI LẬP</div>
          </div>

          {kemSo && bc.so.length > 0 && (
            <section className="phu-luc">
              <h2 className="giua-dong">Phụ lục: Sổ quỹ năm {nam}</h2>
              <table className="bang-in">
                <thead>
                  <tr>
                    <th>Ngày</th>
                    <th>Nội dung</th>
                    <th>Nhóm</th>
                    <th className="so">Thu</th>
                    <th className="so">Chi</th>
                    <th className="so">Tồn</th>
                  </tr>
                </thead>
                <tbody>
                  {bc.so.map((g) => (
                    <tr key={g.id}>
                      <td className="ngay">{dinhDangNgay(g.ngay)}</td>
                      <td>
                        {g.noiDung}
                        {g.doiTuong && ` — ${g.doiTuong}`}
                      </td>
                      <td>{g.nhom}</td>
                      <td className="so">{g.loai === 'thu' ? dinhDangTien(g.soTien) : ''}</td>
                      <td className="so">{g.loai === 'chi' ? dinhDangTien(g.soTien) : ''}</td>
                      <td className="so">{dinhDangTien(g.ton)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
