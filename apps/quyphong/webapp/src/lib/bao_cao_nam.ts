// Báo cáo tổng hợp quỹ phòng theo năm (in / lưu PDF, xuất Excel CSV).
// Tính theo NGÀY giao dịch. Dòng không có ngày không thuộc năm nào — báo riêng số dòng đó.

import { congNo } from './cong_no.js';
import { canhBao, dinhDangNgay, soQuy, theoNhom, type DongSo } from './tinh_toan.js';
import type { GiaoDich, Loai } from './types.js';

export interface DongThang {
  thang: string; // "01".."12"
  thu: number;
  chi: number;
  soGd: number;
  ton: number; // tồn cuối tháng (lũy kế từ tồn đầu năm)
}

export interface DongNhom {
  nhom: string;
  tien: number;
  so: number;
  namTruoc: number;
}

export interface BaoCaoNamQuy {
  nam: number;
  tonDau: number;
  thu: number;
  chi: number;
  tonCuoi: number;
  soGd: number;
  thang: DongThang[];
  nhomThu: DongNhom[];
  nhomChi: DongNhom[];
  namTruoc: { thu: number; chi: number } | null;
  chiLon: GiaoDich[]; // 10 khoản chi lớn nhất
  /** Khoản ứng còn treo tính đến cuối năm (hoặc hôm nay nếu năm chưa hết). */
  congNo: { g: GiaoDich; chieu: 'phong_no' | 'no_phong'; conLai: number }[];
  phongNo: number;
  noPhong: number;
  canKiemTra: number;
  khongNgay: number; // dòng không có ngày trong cả sổ
  so: DongSo[]; // sổ quỹ của năm (phụ lục), cũ trước
  nhanXet: string[];
}

const trieu = (n: number) =>
  Math.abs(n) < 1e6 ? `${n.toLocaleString('vi-VN')} đồng` : `${(Math.round(n / 1e5) / 10).toLocaleString('vi-VN')} triệu đồng`;

function cong(ds: GiaoDich[]) {
  let thu = 0;
  let chi = 0;
  for (const g of ds) (g.loai === 'thu' ? (thu += g.soTien ?? 0) : (chi += g.soTien ?? 0));
  return { thu, chi };
}

function nhomCoNamTruoc(nay: GiaoDich[], truoc: GiaoDich[], loai: Loai): DongNhom[] {
  const t = new Map(theoNhom(truoc, loai).map((x) => [x.nhom, x.tien]));
  return theoNhom(nay, loai).map((x) => ({ ...x, namTruoc: t.get(x.nhom) ?? 0 }));
}

export function lapBaoCaoNam(ds: GiaoDich[], nam: number, homNay = new Date().toLocaleDateString('sv-SE')): BaoCaoNamQuy {
  const dau = `${nam}-01-01`;
  const cuoi = `${nam}-12-31`;
  const coNgay = ds.filter((g) => g.ngay);
  const trongNam = coNgay.filter((g) => g.ngay!.slice(0, 4) === String(nam));
  const truoc = coNgay.filter((g) => g.ngay! < dau);
  const namTruocDs = coNgay.filter((g) => g.ngay!.slice(0, 4) === String(nam - 1));

  const a = cong(truoc);
  const tonDau = a.thu - a.chi;
  const { thu, chi } = cong(trongNam);

  let ton = tonDau;
  const thang: DongThang[] = Array.from({ length: 12 }, (_, i) => {
    const m = String(i + 1).padStart(2, '0');
    const r = trongNam.filter((g) => g.ngay!.slice(5, 7) === m);
    const c = cong(r);
    ton += c.thu - c.chi;
    return { thang: m, ...c, soGd: r.length, ton };
  });

  // công nợ tính trên sổ tới cuối năm
  const den = homNay < cuoi ? homNay : cuoi;
  const khoan = congNo(
    coNgay.filter((g) => g.ngay! <= den),
    den,
  ).filter((k) => k.conLai > 0);
  const phongNo = khoan.filter((k) => k.chieu === 'phong_no').reduce((s, k) => s + k.conLai, 0);
  const noPhong = khoan.filter((k) => k.chieu === 'no_phong').reduce((s, k) => s + k.conLai, 0);

  // tồn trong phụ lục tính lại từ tồn đầu năm (soQuy gộp cả dòng không ngày vào đầu sổ)
  let tonSo = tonDau;
  const so = soQuy(ds, homNay)
    .filter((g) => g.ngay?.slice(0, 4) === String(nam))
    .map((g) => ({ ...g, ton: (tonSo += (g.loai === 'thu' ? 1 : -1) * (g.soTien ?? 0)) }));
  const canKiemTra = so.filter((g) => canhBao(g).length).length;
  const nhomThu = nhomCoNamTruoc(trongNam, namTruocDs, 'thu');
  const nhomChi = nhomCoNamTruoc(trongNam, namTruocDs, 'chi');
  const namTruoc = namTruocDs.length ? cong(namTruocDs) : null;
  const chiLon = trongNam
    .filter((g) => g.loai === 'chi')
    .sort((x, y) => (y.soTien ?? 0) - (x.soTien ?? 0))
    .slice(0, 10);

  // ── nhận xét: chỉ nêu số, không đánh giá ──
  const nhanXet: string[] = [];
  if (trongNam.length) {
    nhanXet.push(
      `Năm ${nam} có ${trongNam.length} giao dịch: thu ${trieu(thu)}, chi ${trieu(chi)}, ` +
        `${thu - chi >= 0 ? 'thu nhiều hơn chi' : 'chi nhiều hơn thu'} ${trieu(Math.abs(thu - chi))}.`,
    );
    nhanXet.push(`Tồn quỹ đầu năm ${trieu(tonDau)}, cuối năm ${trieu(tonDau + thu - chi)}.`);
    if (namTruoc) {
      const ss = (nay: number, cu: number) =>
        cu ? (Math.round((Math.abs(nay - cu) / cu) * 100) === 0 ? 'tương đương' : `${nay > cu ? 'tăng' : 'giảm'} ${Math.round((Math.abs(nay - cu) / cu) * 100)}%`) : 'năm trước không có';
      nhanXet.push(`So với năm ${nam - 1}: thu ${ss(thu, namTruoc.thu)}, chi ${ss(chi, namTruoc.chi)}.`);
    }
    if (nhomChi.length) nhanXet.push(`Chi nhiều nhất cho: ${nhomChi.slice(0, 3).map((n) => `${n.nhom} ${trieu(n.tien)}`).join('; ')}.`);
    if (nhomThu.length) nhanXet.push(`Nguồn thu lớn nhất: ${nhomThu.slice(0, 2).map((n) => `${n.nhom} ${trieu(n.tien)}`).join('; ')}.`);
    const maxChi = thang.reduce((m, t) => (t.chi > m.chi ? t : m), thang[0]);
    if (maxChi.chi) nhanXet.push(`Tháng chi nhiều nhất: tháng ${maxChi.thang} (${trieu(maxChi.chi)}).`);
    if (phongNo || noPhong)
      nhanXet.push(
        `Tiền ứng còn treo đến ${dinhDangNgay(den)}: ` +
          [phongNo ? `phòng còn nợ ${trieu(phongNo)}` : '', noPhong ? `người khác còn nợ phòng ${trieu(noPhong)}` : ''].filter(Boolean).join('; ') +
          '.',
      );
    if (canKiemTra) nhanXet.push(`${canKiemTra} giao dịch trong năm có cảnh báo cần kiểm tra lại.`);
  } else {
    nhanXet.push(`Năm ${nam} chưa có giao dịch nào.`);
  }

  return {
    nam,
    tonDau,
    thu,
    chi,
    tonCuoi: tonDau + thu - chi,
    soGd: trongNam.length,
    thang,
    nhomThu,
    nhomChi,
    namTruoc,
    chiLon,
    congNo: khoan.map((k) => ({ g: k.g, chieu: k.chieu, conLai: k.conLai })),
    phongNo,
    noPhong,
    canKiemTra,
    khongNgay: ds.length - coNgay.length,
    so,
    nhanXet,
  };
}

/** Báo cáo năm dạng CSV (mở bằng Excel): các bảng xếp chồng, cách nhau một dòng trống. */
export function baoCaoNamCsv(bc: BaoCaoNamQuy): string {
  const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const dong: unknown[][] = [
    [`BÁO CÁO TỔNG HỢP QUỸ PHÒNG KTAT NĂM ${bc.nam}`],
    [],
    ['I. TỔNG QUAN', 'Số tiền (đồng)'],
    ['Tồn quỹ đầu năm', bc.tonDau],
    ['Tổng thu trong năm', bc.thu],
    ['Tổng chi trong năm', bc.chi],
    ['Tồn quỹ cuối năm', bc.tonCuoi],
    ['Số giao dịch', bc.soGd],
    [],
    ['Nhận xét'],
    ...bc.nhanXet.map((x) => [x]),
    [],
    ['II. THEO THÁNG', 'Thu', 'Chi', 'Chênh lệch', 'Tồn cuối tháng', 'Số giao dịch'],
    ...bc.thang.map((t) => [`Tháng ${t.thang}`, t.thu, t.chi, t.thu - t.chi, t.ton, t.soGd]),
    ['Cả năm', bc.thu, bc.chi, bc.thu - bc.chi, bc.tonCuoi, bc.soGd],
    [],
    ['III. THU THEO NHÓM', 'Số lần', 'Số tiền', 'Tỷ lệ', `Năm ${bc.nam - 1}`],
    ...bc.nhomThu.map((n) => [n.nhom, n.so, n.tien, bc.thu ? `${Math.round((n.tien / bc.thu) * 100)}%` : '', n.namTruoc]),
    [],
    ['IV. CHI THEO NHÓM', 'Số lần', 'Số tiền', 'Tỷ lệ', `Năm ${bc.nam - 1}`],
    ...bc.nhomChi.map((n) => [n.nhom, n.so, n.tien, bc.chi ? `${Math.round((n.tien / bc.chi) * 100)}%` : '', n.namTruoc]),
    [],
    ['V. 10 KHOẢN CHI LỚN NHẤT', 'Ngày', 'Nhóm', 'Số tiền'],
    ...bc.chiLon.map((g) => [g.noiDung, dinhDangNgay(g.ngay), g.nhom, g.soTien ?? '']),
    [],
    ['VI. TIỀN ỨNG CÒN TREO', 'Ngày ứng', 'Chiều', 'Đơn vị/Người', 'Còn lại'],
    ...bc.congNo.map((k) => [k.g.noiDung, dinhDangNgay(k.g.ngay), k.chieu === 'phong_no' ? 'Phòng nợ' : 'Nợ phòng', k.g.doiTuong, k.conLai]),
    [],
    ['PHỤ LỤC: SỔ QUỸ NĂM'],
    ['Ngày', 'Loại', 'Nhóm', 'Nội dung', 'Đơn vị/Người', 'Thu', 'Chi', 'Tồn quỹ'],
    ...bc.so.map((g) => [
      dinhDangNgay(g.ngay),
      g.loai === 'thu' ? 'Thu' : 'Chi',
      g.nhom,
      g.noiDung,
      g.doiTuong,
      g.loai === 'thu' ? g.soTien ?? '' : '',
      g.loai === 'chi' ? g.soTien ?? '' : '',
      g.ton,
    ]),
  ];
  return '﻿' + dong.map((r) => r.map(q).join(',')).join('\r\n');
}
