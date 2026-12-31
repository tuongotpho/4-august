import { useState } from 'react';
import { doiNhomHangLoat, type NhomMoi, type NhomRieng } from '../lib/nhom.js';
import { dinhDangTien, tong } from '../lib/tinh_toan.js';
import type { GiaoDich, Loai } from '../lib/types.js';
import { ChonNhom } from './ChonNhom.js';

interface Props {
  ds: GiaoDich[];
  rieng: NhomRieng;
  onThemNhom: (loai: Loai, ten: string) => Promise<string>;
  onLuu: (thayDoi: { id: string; nhom: string }[]) => Promise<void>;
  onDong: () => void;
}

/** Đổi nhóm cho mọi giao dịch đã chọn. Thu và chi có danh sách nhóm khác nhau nên chọn riêng. */
export function SuaNhomNhieu({ ds, rieng, onThemNhom, onLuu, onDong }: Props) {
  const [moi, setMoi] = useState<NhomMoi>({});
  const [loi, setLoi] = useState('');
  const [dangLuu, setDangLuu] = useState(false);
  const { thayDoi, doiCongNo } = doiNhomHangLoat(ds, moi);
  const t = tong(ds);

  return (
    <div className="phu" onMouseDown={(e) => e.target === e.currentTarget && !dangLuu && onDong()}>
      <form
        className="hop"
        onSubmit={async (e) => {
          e.preventDefault();
          setLoi('');
          setDangLuu(true);
          try {
            await onLuu(thayDoi);
          } catch (err) {
            setLoi('Chưa đổi được: ' + (err as Error).message);
            setDangLuu(false);
          }
        }}
      >
        <div className="dau-hop rong">
          <h2>Sửa nhóm {ds.length} giao dịch</h2>
          <button type="button" className="dong" onClick={onDong} disabled={dangLuu} aria-label="Đóng">
            ✕
          </button>
        </div>
        {(['chi', 'thu'] as const).map((loai) => {
          const so = ds.filter((g) => g.loai === loai).length;
          return so === 0 ? null : (
            <label key={loai} className="rong">
              {so} khoản {loai} ({dinhDangTien(t[loai])} đ) chuyển sang nhóm
              <ChonNhom
                loai={loai}
                rieng={rieng}
                value={moi[loai] ?? ''}
                chuTrong="— Giữ nguyên —"
                onChon={(n) => setMoi((x) => ({ ...x, [loai]: n }))}
                onThem={onThemNhom}
              />
            </label>
          );
        })}
        {doiCongNo > 0 && (
          <p className="luu-y rong">
            Lưu ý: {doiCongNo} khoản sẽ được thêm vào hoặc bỏ ra khỏi Công nợ ứng vì đổi nhóm ứng, vay.
          </p>
        )}
        {loi && <p className="loi rong">{loi}</p>}
        <div className="nut-hang rong">
          <span style={{ flex: 1 }} />
          <button type="button" onClick={onDong} disabled={dangLuu}>
            Hủy
          </button>
          <button type="submit" className="chinh" disabled={dangLuu || !thayDoi.length}>
            {dangLuu ? 'Đang lưu…' : `Đổi nhóm ${thayDoi.length} giao dịch`}
          </button>
        </div>
      </form>
    </div>
  );
}
