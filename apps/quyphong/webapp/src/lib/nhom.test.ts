import { describe, expect, it } from 'vitest';
import { LocalStore } from './local_store.js';
import { MAU_MAC_DINH } from './mau_nhap.js';
import { chuanNhomRieng, demDung, doiNhomHangLoat, dsNhom, NHOM_RIENG_TRONG, themNhom, xoaNhom, type NhomRieng } from './nhom.js';
import { xepSo } from './sap_xep.js';
import { soQuy } from './tinh_toan.js';
import type { GiaoDich } from './types.js';

const gd = (o: Partial<GiaoDich>): GiaoDich => ({
  id: 'x', loai: 'chi', ngay: '2026-01-01', soTien: 1000, noiDung: 'x', doiTuong: '', ghiChu: '', daHoan: false, hinhThuc: 'CK', nhom: 'Khác', ...o,
});

describe('nhóm tự tạo', () => {
  it('thêm: làm gọn tên, đứng trước "Khác", không lẫn thu với chi', () => {
    const r = themNhom(NHOM_RIENG_TRONG, 'chi', '  Đào   tạo ');
    expect(r.ten).toBe('Đào tạo');
    expect(dsNhom('chi', r.rieng).slice(-2)).toEqual(['Đào tạo', 'Khác']);
    expect(dsNhom('thu', r.rieng)).not.toContain('Đào tạo');
    expect(NHOM_RIENG_TRONG.chi).toEqual([]);
  });

  it('từ chối tên trống, quá dài, trùng (không kể hoa thường, dạng tổ hợp dấu)', () => {
    const { rieng } = themNhom(NHOM_RIENG_TRONG, 'chi', 'Đào tạo');
    expect(() => themNhom(rieng, 'chi', '  ')).toThrow('Nhập tên');
    expect(() => themNhom(rieng, 'chi', 'a'.repeat(41))).toThrow('dài quá');
    expect(() => themNhom(rieng, 'chi', 'ĐÀO TẠO'.normalize('NFD'))).toThrow('Đã có');
    expect(() => themNhom(rieng, 'chi', 'sinh nhật')).toThrow('Sinh nhật');
    expect(themNhom(rieng, 'thu', 'Đào tạo').rieng.thu).toEqual(['Đào tạo']);
  });

  it('đọc dữ liệu hỏng', () => {
    expect(chuanNhomRieng(null)).toEqual({ thu: [], chi: [] });
    expect(chuanNhomRieng({ thu: 'x', chi: [1, '', 'A', 'a', 'Khác', 'B'] })).toEqual({ thu: [], chi: ['A', 'B'] });
  });

  it('đếm nơi đang dùng, xóa', () => {
    expect(demDung('chi', 'Sinh nhật', [gd({ nhom: 'Sinh nhật' }), gd({ loai: 'thu', nhom: 'Sinh nhật' })], MAU_MAC_DINH)).toEqual({ giaoDich: 1, mau: 2 });
    expect(xoaNhom({ thu: ['A'], chi: ['A', 'B'] }, 'chi', 'A')).toEqual({ thu: ['A'], chi: ['B'] });
  });
});

describe('sửa nhóm hàng loạt', () => {
  const ds = [
    gd({ id: 'a' }),
    gd({ id: 'b', nhom: 'Du lịch' }),
    gd({ id: 'c', loai: 'thu' }),
    gd({ id: 'd', nhom: 'Ứng, vay, trả' }),
    gd({ id: 'e', nhom: 'Ứng, vay, trả', hoanCho: 'z' }),
  ];
  it('chỉ đổi đúng loại, bỏ dòng đã đúng nhóm, đếm dòng ảnh hưởng công nợ', () => {
    const r = doiNhomHangLoat(ds, { chi: 'Du lịch' });
    expect(r.thayDoi.map((x) => x.id)).toEqual(['a', 'd', 'e']);
    expect(r.doiCongNo).toBe(1);
    expect(doiNhomHangLoat(ds, { thu: 'Ứng, vay' })).toEqual({ thayDoi: [{ id: 'c', nhom: 'Ứng, vay' }], doiCongNo: 1 });
    expect(doiNhomHangLoat(ds, {}).thayDoi).toEqual([]);
  });

  it('LocalStore: đổi nhóm giữ nguyên ô khác, lưu nhóm tự tạo', async () => {
    const m = new Map<string, string>();
    const s = new LocalStore({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) });
    await s.nhap(ds, true);
    let nay: GiaoDich[] = [];
    let nhom: NhomRieng | undefined;
    s.theoDoi((x) => (nay = x));
    s.theoDoiNhom((x) => (nhom = x));
    expect(nhom).toEqual({ thu: [], chi: [] });
    await s.doiNhom([{ id: 'a', nhom: 'Mới' }, { id: 'khong-co', nhom: 'Mới' }]);
    expect(nay).toHaveLength(5);
    expect(nay.find((g) => g.id === 'a')).toMatchObject({ ...ds[0], nhom: 'Mới' });
    expect(nay.find((g) => g.id === 'b')).toEqual(ds[1]);
    await s.luuNhom({ thu: [], chi: ['Mới'] });
    expect(nhom).toEqual({ thu: [], chi: ['Mới'] });
  });
});

describe('xếp sổ', () => {
  const so = soQuy([
    gd({ id: 't1', loai: 'thu', ngay: '2026-01-01', soTien: 500 }),
    gd({ id: 'c1', ngay: '2026-01-02', soTien: 300 }),
    gd({ id: 'c0', ngay: '2026-01-03', soTien: null }),
    gd({ id: 't2', loai: 'thu', ngay: '2026-01-04', soTien: 100 }),
    gd({ id: 'c2', ngay: '2026-01-05', soTien: 300 }),
  ]);
  const ids = (k: Parameters<typeof xepSo>[1]) => xepSo(so, k).map((g) => g.id).join(' ');
  it('theo ngày, tiền, thu, chi', () => {
    expect(ids('ngay-giam')).toBe('c2 t2 c0 c1 t1');
    expect(ids('ngay-tang')).toBe('t1 c1 c0 t2 c2');
    expect(ids('tien-giam')).toBe('t1 c2 c1 t2 c0');
    expect(ids('tien-tang')).toBe('t2 c2 c1 t1 c0');
    expect(ids('thu-giam')).toBe('t1 t2 c2 c1 c0');
    expect(ids('thu-tang')).toBe('t2 t1 c2 c1 c0');
    expect(ids('chi-giam')).toBe('c2 c1 c0 t1 t2');
    expect(ids('chi-tang')).toBe('c2 c1 c0 t2 t1');
  });
  it('không đổi mảng gốc và tồn quỹ từng dòng', () => {
    const ton = Object.fromEntries(so.map((g) => [g.id, g.ton]));
    for (const g of xepSo(so, 'chi-giam')) expect(g.ton).toBe(ton[g.id]);
    expect(so[0].id).toBe('t1');
  });
});
