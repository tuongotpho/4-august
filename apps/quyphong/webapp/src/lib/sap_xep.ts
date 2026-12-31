import type { DongSo } from './tinh_toan.js';

export const KIEU_XEP = {
  'ngay-giam': 'Mới nhất trước',
  'ngay-tang': 'Cũ nhất trước',
  'tien-giam': 'Số tiền: lớn → nhỏ',
  'tien-tang': 'Số tiền: nhỏ → lớn',
  'thu-giam': 'Tiền thu: lớn → nhỏ',
  'thu-tang': 'Tiền thu: nhỏ → lớn',
  'chi-giam': 'Tiền chi: lớn → nhỏ',
  'chi-tang': 'Tiền chi: nhỏ → lớn',
} as const;

export type KieuXep = keyof typeof KIEU_XEP;

/**
 * Xếp sổ để xem (đầu vào theo thứ tự soQuy: cũ → mới). Tồn quỹ của từng dòng giữ nguyên.
 * Xếp theo tiền thu / chi: loại đó lên trước, loại kia theo sau. Dòng thiếu số tiền luôn ở cuối; bằng tiền thì mới trước.
 */
export function xepSo(ds: DongSo[], kieu: KieuXep): DongSo[] {
  if (kieu === 'ngay-tang') return [...ds];
  const moiTruoc = [...ds].reverse();
  if (kieu === 'ngay-giam') return moiTruoc;
  const [cot, chieu] = kieu.split('-');
  const dau = chieu === 'giam' ? -1 : 1;
  const hang = (g: DongSo) => (cot === 'tien' || g.loai === cot ? 0 : 1);
  return moiTruoc.sort((a, b) => {
    if (hang(a) !== hang(b)) return hang(a) - hang(b);
    if (a.soTien == null || b.soTien == null) return (a.soTien == null ? 1 : 0) - (b.soTien == null ? 1 : 0);
    return dau * (a.soTien - b.soTien);
  });
}
