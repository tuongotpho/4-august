import { useState } from 'react';
import type { MauNhap } from '../lib/mau_nhap.js';
import { DAI_TEN_NHOM, demDung, dsNhom, xoaNhom, type NhomRieng } from '../lib/nhom.js';
import type { GiaoDich, Loai } from '../lib/types.js';

interface Props {
  rieng: NhomRieng;
  ds: GiaoDich[];
  dsMau: MauNhap[];
  /** Thêm nhóm, trả tên đã lưu; tên không hợp lệ thì báo lỗi */
  onThem: (loai: Loai, ten: string) => Promise<string>;
  onLuu: (r: NhomRieng) => Promise<void>;
  onDong: () => void;
}

/** Tạo / xóa nhóm thu, chi. Nhóm có sẵn không xóa được; nhóm đang dùng phải chuyển hết giao dịch trước. */
export function QuanLyNhom({ rieng, ds, dsMau, onThem, onLuu, onDong }: Props) {
  const [loai, setLoai] = useState<Loai>('chi');
  const [ten, setTen] = useState('');
  const [loi, setLoi] = useState('');
  const [dangLuu, setDangLuu] = useState(false);

  async function lam(viec: () => Promise<unknown>) {
    setLoi('');
    setDangLuu(true);
    try {
      await viec();
    } catch (e) {
      setLoi((e as Error).message);
    } finally {
      setDangLuu(false);
    }
  }

  return (
    <div className="phu" onMouseDown={(e) => e.target === e.currentTarget && onDong()}>
      <form
        className="hop"
        onSubmit={(e) => {
          e.preventDefault();
          lam(async () => {
            await onThem(loai, ten);
            setTen('');
          });
        }}
      >
        <div className="dau-hop rong">
          <h2>Nhóm thu, chi</h2>
          <button type="button" className="dong" onClick={onDong} aria-label="Đóng">
            ✕
          </button>
        </div>
        <div className="chon-loai rong">
          {(['chi', 'thu'] as const).map((l) => (
            <button type="button" key={l} className={loai === l ? `chon ${l}` : ''} onClick={() => setLoai(l)}>
              {l === 'thu' ? 'Nhóm thu' : 'Nhóm chi'}
            </button>
          ))}
        </div>
        <div className="them-nhom rong">
          <input
            aria-label="Tên nhóm mới"
            placeholder={`Tên nhóm ${loai} mới`}
            maxLength={DAI_TEN_NHOM}
            value={ten}
            onChange={(e) => setTen(e.target.value)}
          />
          <button type="submit" className="chinh" disabled={dangLuu || !ten.trim()}>
            Tạo nhóm
          </button>
        </div>
        {loi && <p className="loi rong">{loi}</p>}
        <ul className="ds-nhom rong">
          {dsNhom(loai, rieng).map((n) => {
            const d = demDung(loai, n, ds, dsMau);
            const dung = [d.giaoDich && `${d.giaoDich} giao dịch`, d.mau && `${d.mau} mẫu nhập`].filter(Boolean).join(', ');
            return (
              <li key={n}>
                <span>
                  {n} <span className="nho">{dung || 'chưa dùng'}</span>
                </span>
                {rieng[loai].includes(n) && (
                  <button
                    type="button"
                    className="nguy"
                    disabled={dangLuu || !!dung}
                    title={dung ? 'Chuyển hết giao dịch, mẫu nhập sang nhóm khác rồi mới xóa được' : undefined}
                    onClick={() => confirm(`Xóa nhóm "${n}"?`) && lam(() => onLuu(xoaNhom(rieng, loai, n)))}
                  >
                    Xóa
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <p className="nho rong">Nhóm tự tạo chỉ xóa được khi không còn giao dịch hay mẫu nhập nào dùng.</p>
      </form>
    </div>
  );
}
