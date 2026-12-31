// Nhóm thu / chi: danh sách có sẵn (types.ts) + nhóm người dùng tự tạo.
// Nhóm tự tạo để ở users/{uid}/cai_dat/nhom { thu: string[], chi: string[] } — giao dịch vẫn chỉ ghi TÊN nhóm.

import { chieuUng } from './cong_no.js';
import type { MauNhap } from './mau_nhap.js';
import { NHOM_CHI, NHOM_THU, type GiaoDich, type Loai } from './types.js';

export type NhomRieng = Record<Loai, string[]>;

export const NHOM_RIENG_TRONG: NhomRieng = { thu: [], chi: [] };
export const DAI_TEN_NHOM = 40;

const goc = (loai: Loai) => (loai === 'thu' ? NHOM_THU : NHOM_CHI);
const gonTen = (s: string) => s.normalize('NFC').trim().replace(/\s+/g, ' ');
const khoa = (s: string) => gonTen(s).toLocaleLowerCase('vi');

/** Đọc dữ liệu đã lưu, bỏ ô hỏng và tên trùng. */
export function chuanNhomRieng(raw: unknown): NhomRieng {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const doc = (loai: Loai) => {
    const daCo = new Set(goc(loai).map(khoa));
    const kq: string[] = [];
    for (const x of Array.isArray(o[loai]) ? (o[loai] as unknown[]) : []) {
      if (typeof x !== 'string' || !gonTen(x) || daCo.has(khoa(x))) continue;
      daCo.add(khoa(x));
      kq.push(gonTen(x));
    }
    return kq;
  };
  return { thu: doc('thu'), chi: doc('chi') };
}

/** Các nhóm chọn được của một loại; "Khác" luôn ở cuối. */
export function dsNhom(loai: Loai, rieng: NhomRieng): string[] {
  return [...goc(loai).filter((n) => n !== 'Khác'), ...rieng[loai], 'Khác'];
}

/** Thêm nhóm mới; tên trống, quá dài hoặc trùng thì báo lỗi. Trả cả tên đã làm gọn. */
export function themNhom(rieng: NhomRieng, loai: Loai, ten: string): { rieng: NhomRieng; ten: string } {
  const t = gonTen(ten);
  if (!t) throw new Error('Nhập tên nhóm');
  if (t.length > DAI_TEN_NHOM) throw new Error(`Tên nhóm dài quá ${DAI_TEN_NHOM} ký tự`);
  const trung = dsNhom(loai, rieng).find((n) => khoa(n) === khoa(t));
  if (trung) throw new Error(`Đã có nhóm ${loai} "${trung}"`);
  return { rieng: { ...rieng, [loai]: [...rieng[loai], t] }, ten: t };
}

export const xoaNhom = (rieng: NhomRieng, loai: Loai, ten: string): NhomRieng => ({
  ...rieng,
  [loai]: rieng[loai].filter((n) => n !== ten),
});

/** Nhóm đang được bao nhiêu giao dịch và mẫu nhập dùng (đang dùng thì không cho xóa). */
export function demDung(loai: Loai, ten: string, ds: GiaoDich[], dsMau: MauNhap[]) {
  const dung = (x: { loai: Loai; nhom: string }) => x.loai === loai && x.nhom === ten;
  return { giaoDich: ds.filter(dung).length, mau: dsMau.filter(dung).length };
}

export type NhomMoi = Partial<Record<Loai, string>>;

/** Sửa nhóm hàng loạt: các dòng thật sự đổi, và số dòng vì thế mà vào / ra Công nợ ứng. */
export function doiNhomHangLoat(ds: GiaoDich[], moi: NhomMoi) {
  const thayDoi: { id: string; nhom: string }[] = [];
  let doiCongNo = 0;
  for (const g of ds) {
    const nhom = moi[g.loai];
    if (!nhom || nhom === g.nhom) continue;
    thayDoi.push({ id: g.id, nhom });
    if (chieuUng(g) !== chieuUng({ ...g, nhom })) doiCongNo++;
  }
  return { thayDoi, doiCongNo };
}
