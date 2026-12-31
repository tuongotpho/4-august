import { useState } from 'react';
import { KIEU_XEP, xepSo, type KieuXep } from '../lib/sap_xep.js';
import { dinhDangNgay, dinhDangTien, type DongSo } from '../lib/tinh_toan.js';
import type { GiaoDich } from '../lib/types.js';

interface Props {
  ds: DongSo[];
  onChon: (g: GiaoDich) => void;
  onSuaNhom: (ds: GiaoDich[]) => void;
  onQuanLyNhom: () => void;
  /** Mã các dòng đang chọn; null = không ở chế độ chọn */
  chon: Set<string> | null;
  datChon: (c: Set<string> | null) => void;
}

export function BangSo({ ds, onChon, onSuaNhom, onQuanLyNhom, chon, datChon }: Props) {
  const [kieu, setKieu] = useState<KieuXep>('ngay-giam');
  const dong = xepSo(ds, kieu);
  // Chỉ tính các dòng đang hiện: dòng bị bộ lọc che thì không sửa ngầm
  const daChon = chon ? ds.filter((g) => chon.has(g.id)) : [];
  const chonHet = ds.length > 0 && daChon.length === ds.length;

  const batTat = (id: string) => {
    const c = new Set(chon);
    if (!c.delete(id)) c.add(id);
    datChon(c);
  };

  const cotXep = (cot: 'ngay' | 'thu' | 'chi', ten: string, lop = '') => {
    const dang = kieu.startsWith(cot + '-');
    const giam = kieu.endsWith('-giam');
    return (
      <th className={lop} aria-sort={dang ? (giam ? 'descending' : 'ascending') : 'none'}>
        <button
          type="button"
          className={dang ? 'nut-xep chon' : 'nut-xep'}
          title={`Sắp xếp theo ${ten.toLowerCase()}`}
          onClick={() => setKieu(`${cot}-${dang && giam ? 'tang' : 'giam'}`)}
        >
          {ten} {dang ? (giam ? '↓' : '↑') : '↕'}
        </button>
      </th>
    );
  };

  return (
    <>
      <div className="thanh-so">
        <select aria-label="Sắp xếp" value={kieu} onChange={(e) => setKieu(e.target.value as KieuXep)}>
          {Object.entries(KIEU_XEP).map(([k, t]) => (
            <option key={k} value={k}>
              {t}
            </option>
          ))}
        </select>
        <button type="button" onClick={onQuanLyNhom}>
          Quản lý nhóm
        </button>
        {!chon && (
          <button type="button" onClick={() => datChon(new Set())} disabled={!ds.length}>
            Chọn nhiều
          </button>
        )}
      </div>
      {chon && (
        <div className="thanh-chon">
          <label className="o-chon">
            <input type="checkbox" checked={chonHet} onChange={() => datChon(new Set(chonHet ? [] : ds.map((g) => g.id)))} />
            Tất cả ({ds.length})
          </label>
          <b>Đã chọn {daChon.length}</b>
          <span className="day an-dt" />
          <button type="button" onClick={() => datChon(null)}>
            Thôi chọn
          </button>
          <button type="button" className="chinh" disabled={!daChon.length} onClick={() => onSuaNhom(daChon)}>
            Sửa nhóm
          </button>
        </div>
      )}
      <div className="cuon">
        <p className="nho">
          {ds.length} giao dịch — bấm vào một dòng để {chon ? 'chọn' : 'sửa'}
        </p>
        <table className={chon ? 'bang so-quy the-dt dang-chon' : 'bang so-quy the-dt'}>
          <thead>
            <tr>
              {chon && <th></th>}
              {cotXep('ngay', 'Ngày')}
              <th>Nội dung</th>
              <th className="an-dt">Nhóm</th>
              {cotXep('thu', 'Thu', 'so')}
              {cotXep('chi', 'Chi', 'so')}
              <th className="so" title="Tồn quỹ ngay sau giao dịch, tính theo thời gian">
                Tồn quỹ
              </th>
              <th className="an-dt">HT</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {dong.map((g) => {
              const v = g.canhBao;
              const co = !!chon?.has(g.id);
              return (
                <tr key={g.id} className={co ? 'da-chon' : undefined} onClick={() => (chon ? batTat(g.id) : onChon(g))}>
                  {chon && (
                    <td className="o-tick">
                      <input
                        type="checkbox"
                        aria-label={`Chọn ${g.noiDung}`}
                        checked={co}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => batTat(g.id)}
                      />
                    </td>
                  )}
                  <td className="ngay">
                    {dinhDangNgay(g.ngay)}
                    <span className="chi-dt"> · {g.nhom}</span>
                  </td>
                  <td className="noi-dung">
                    {g.noiDung}
                    {(g.doiTuong || g.ghiChu) && <div className="nho">{[g.doiTuong, g.ghiChu].filter(Boolean).join(' · ')}</div>}
                  </td>
                  <td className="nho an-dt">{g.nhom}</td>
                  <td className="so thu tien">{g.loai === 'thu' ? dinhDangTien(g.soTien) : ''}</td>
                  <td className="so chi tien">{g.loai === 'chi' ? dinhDangTien(g.soTien) : ''}</td>
                  <td className={`so ton ${g.ton < 0 ? 'am' : ''}`}>{dinhDangTien(g.ton)}</td>
                  <td className="nho an-dt">{g.hinhThuc}</td>
                  <td className="nhan">
                    {g.hinhThuc && <span className="nhan-tag chi-dt">{g.hinhThuc}</span>}
                    {g.daHoan && <span className="nhan-tag hoan">Đã hoàn</span>}
                    {v.length > 0 && (
                      <span className="nhan-tag canh-bao" title={v.join('\n')}>
                        !
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
