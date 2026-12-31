import { dsNhom, type NhomRieng } from '../lib/nhom.js';
import type { Loai } from '../lib/types.js';

const MOI = '\u0000moi';

interface Props {
  loai: Loai;
  rieng: NhomRieng;
  value: string;
  /** Có thì thêm lựa chọn rỗng với chữ này */
  chuTrong?: string;
  onChon: (nhom: string) => void;
  onThem: (loai: Loai, ten: string) => Promise<string>;
}

/** Ô chọn nhóm, có "+ Tạo nhóm mới…" ngay trong danh sách. */
export function ChonNhom({ loai, rieng, value, chuTrong, onChon, onThem }: Props) {
  const ds = dsNhom(loai, rieng);
  // Nhóm cũ không còn trong danh sách (vd. nhập từ file): vẫn hiện đúng tên đang ghi
  if (value && !ds.includes(value)) ds.unshift(value);

  async function taoMoi() {
    const ten = prompt(`Tên nhóm ${loai} mới`);
    if (ten == null) return;
    try {
      onChon(await onThem(loai, ten));
    } catch (e) {
      alert((e as Error).message);
    }
  }

  return (
    <select value={value} onChange={(e) => (e.target.value === MOI ? taoMoi() : onChon(e.target.value))}>
      {chuTrong != null && <option value="">{chuTrong}</option>}
      {ds.map((n) => (
        <option key={n} value={n}>
          {n}
        </option>
      ))}
      <option value={MOI}>+ Tạo nhóm mới…</option>
    </select>
  );
}
