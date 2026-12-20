import { describe, expect, it } from 'vitest';
import { baoCaoNamCsv, lapBaoCaoNam } from './bao_cao_nam.js';
import type { GiaoDich } from './types.js';

const gd = (p: Partial<GiaoDich>): GiaoDich => ({
  id: p.id ?? Math.random().toString(),
  loai: 'chi',
  ngay: '2026-01-01',
  soTien: 0,
  noiDung: '',
  doiTuong: '',
  ghiChu: '',
  daHoan: false,
  hinhThuc: 'CK',
  nhom: 'Khác',
  ...p,
});

const ds = [
  gd({ id: 'a', loai: 'thu', ngay: '2025-03-01', soTien: 20e6, nhom: 'Thưởng' }),
  gd({ id: 'b', ngay: '2025-06-01', soTien: 5e6, nhom: 'Sinh nhật' }),
  gd({ id: 'c', loai: 'thu', ngay: '2026-01-10', soTien: 10e6, nhom: 'Thưởng' }),
  gd({ id: 'd', ngay: '2026-01-20', soTien: 3e6, nhom: 'Sinh nhật', noiDung: 'Sinh nhật sếp' }),
  gd({ id: 'e', ngay: '2026-05-02', soTien: 8e6, nhom: 'Liên hoan, giao lưu', noiDung: 'Liên hoan' }),
  // phòng ứng cho anh X 2tr, anh X mới hoàn 500k
  gd({ id: 'u', ngay: '2026-06-01', soTien: 2e6, nhom: 'Ứng, vay, trả', doiTuong: 'Anh X' }),
  gd({ id: 'h', loai: 'thu', ngay: '2026-07-01', soTien: 5e5, nhom: 'Hoàn ứng, hoàn tiền', hoanCho: 'u' }),
  gd({ id: 'k', ngay: null, soTien: 1e6 }), // không ngày: không vào năm nào
  gd({ id: 'z', ngay: '2027-01-05', soTien: 9e6 }),
];

describe('báo cáo năm quỹ phòng', () => {
  const bc = lapBaoCaoNam(ds, 2026, '2026-12-20');

  it('tồn đầu năm, thu chi trong năm, tồn cuối năm', () => {
    expect(bc.tonDau).toBe(15e6);
    expect(bc.thu).toBe(10.5e6);
    expect(bc.chi).toBe(13e6);
    expect(bc.tonCuoi).toBe(12.5e6);
    expect(bc.soGd).toBe(5);
    expect(bc.khongNgay).toBe(1);
    expect(bc.namTruoc).toEqual({ thu: 20e6, chi: 5e6 });
  });

  it('12 tháng, tồn cuối tháng lũy kế từ tồn đầu năm', () => {
    expect(bc.thang).toHaveLength(12);
    expect(bc.thang[0]).toMatchObject({ thu: 10e6, chi: 3e6, ton: 22e6 });
    expect(bc.thang[11].ton).toBe(bc.tonCuoi);
  });

  it('theo nhóm có cột năm trước, chi lớn nhất xếp giảm dần', () => {
    expect(bc.nhomChi.find((n) => n.nhom === 'Sinh nhật')).toMatchObject({ tien: 3e6, namTruoc: 5e6 });
    expect(bc.chiLon.map((g) => g.id)).toEqual(['e', 'd', 'u']);
  });

  it('tiền ứng còn treo đến cuối năm', () => {
    expect(bc.congNo).toHaveLength(1);
    expect(bc.noPhong).toBe(1.5e6);
    expect(bc.phongNo).toBe(0);
  });

  it('phụ lục sổ quỹ năm: tồn chạy từ tồn đầu năm, khớp tồn cuối', () => {
    expect(bc.so.map((g) => g.id)).toEqual(['c', 'd', 'e', 'u', 'h']);
    expect(bc.so.at(-1)!.ton).toBe(bc.tonCuoi);
  });

  it('xuất CSV đủ mục, số khớp', () => {
    const csv = baoCaoNamCsv(bc);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const dong = csv.slice(1).split('\r\n');
    expect(dong).toContain('"Tồn quỹ cuối năm","12500000"');
    expect(dong).toContain('"Cả năm","10500000","13000000","-2500000","12500000","5"');
    expect(dong.some((d) => d.startsWith('"PHỤ LỤC'))).toBe(true);
  });

  it('năm không có giao dịch', () => {
    const r = lapBaoCaoNam(ds, 2024, '2026-12-20');
    expect(r.soGd).toBe(0);
    expect(r.nhanXet).toEqual(['Năm 2024 chưa có giao dịch nào.']);
  });
});
