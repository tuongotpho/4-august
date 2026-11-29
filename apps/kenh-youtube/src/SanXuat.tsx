import type { SanXuat as SanXuatKieu } from './kieu'
import { gioVN } from './lich'
import { Chip, Hop, LinkHoSo, TieuDeMuc, buocTiep, cacBuoc, the } from './chung'

const COT = ['Lời dẫn', 'Giọng', 'Câu lệnh', 'Ảnh', 'Video', 'Phụ đề', 'Ảnh thu nhỏ', 'Metadata', 'YouTube']
const TIEU_COT = 'sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-2 py-2 text-xs font-medium whitespace-nowrap text-slate-600'

export default function SanXuat({ sanXuat }: { sanXuat: SanXuatKieu[] }) {
  const ds = [...sanXuat].sort((a, b) => b.so - a.so).map((s) => ({ s, buoc: cacBuoc(s) }))
  const dau = <TieuDeMuc ten="Sản xuất" mota="Mỗi thư mục video đã làm xong những bước nào, việc tiếp theo là gì" />
  if (ds.length === 0) {
    return (
      <div>
        {dau}
        <div className="text-sm text-slate-500">Chưa có thư mục video nào.</div>
      </div>
    )
  }
  return (
    <div>
      {dau}
      {/* thẻ dưới 768px */}
      <div className="space-y-3 md:hidden">
        {ds.map(({ s, buoc }) => {
          const tiep = buocTiep(buoc)
          return (
            <div key={s.thuMuc} className={`${the} min-w-0 p-4`}>
              <div className="text-xs break-words text-slate-500">
                {String(s.so).padStart(2, '0')} · {s.thuMuc}
              </div>
              <div className="font-semibold break-words">
                <LinkHoSo q={{ thuMuc: s.thuMuc }}>{s.tieuDe ?? '(chưa có tiêu đề)'}</LinkHoSo>
              </div>
              {s.noiDungChinh && <div className="mt-1 text-xs break-words text-slate-600">{s.noiDungChinh}</div>}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {buoc.map((b) => (
                  <Chip key={b.ten} mau={b.canhBao ? 'cam' : b.xong ? 'xanhla' : 'xam'}>
                    {b.xong ? '✓' : '✗'} {b.ten}
                    {b.chiTiet ? ` (${b.chiTiet})` : ''}
                  </Chip>
                ))}
              </div>
              <div className="mt-2 text-sm font-medium text-slate-800">{tiep ? `Việc tiếp: ${tiep.ten}` : 'Xong'}</div>
              <div className="text-xs text-slate-500">Sửa lần cuối {gioVN(s.capNhat)}</div>
            </div>
          )
        })}
      </div>

      {/* bảng ma trận từ 768px */}
      <Hop className="hidden md:block">
        <div className="max-h-[calc(100vh-11rem)] overflow-auto">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className={`${TIEU_COT} text-left`}>Thư mục</th>
                {COT.map((c) => (
                  <th key={c} className={`${TIEU_COT} text-center`}>
                    {c}
                  </th>
                ))}
                <th className={`${TIEU_COT} text-left`}>Việc tiếp</th>
                <th className={`${TIEU_COT} text-left`}>Sửa lần cuối</th>
              </tr>
            </thead>
            <tbody>
              {ds.map(({ s, buoc }) => {
                const tiep = buocTiep(buoc)
                return (
                  <tr key={s.thuMuc} className="align-top hover:bg-slate-50">
                    <td className="min-w-64 border-b border-slate-100 px-2 py-2">
                      <div className="text-xs text-slate-500">{s.thuMuc}</div>
                      <div className="font-semibold break-words">
                        <LinkHoSo q={{ thuMuc: s.thuMuc }}>{s.tieuDe ?? '(chưa có tiêu đề)'}</LinkHoSo>
                      </div>
                      {s.noiDungChinh && <div className="text-xs break-words text-slate-500">{s.noiDungChinh}</div>}
                    </td>
                    {buoc.map((b) => (
                      <td
                        key={b.ten}
                        className={`border-b border-slate-100 px-2 py-2 text-center text-xs whitespace-nowrap tabular-nums ${
                          b.canhBao && !b.xong ? 'bg-orange-50 text-orange-800' : b.xong ? 'bg-green-50 text-green-700' : 'text-slate-400'
                        }`}
                      >
                        {b.ten === 'YouTube' ? (
                          <span>{b.chiTiet}</span>
                        ) : b.ten === 'Ảnh' ? (
                          <span>
                            {b.xong ? '✓' : '✗'} {b.chiTiet}
                          </span>
                        ) : (
                          <span>
                            {b.xong ? '✓' : '✗'}
                            {b.xong && b.chiTiet ? ` ${b.chiTiet}` : ''}
                          </span>
                        )}
                      </td>
                    ))}
                    <td className="border-b border-slate-100 px-2 py-2 text-xs font-medium whitespace-nowrap">
                      {tiep ? <span className="text-slate-800">{tiep.ten}</span> : <span className="text-green-700">Xong</span>}
                    </td>
                    <td className="border-b border-slate-100 px-2 py-2 text-xs whitespace-nowrap text-slate-500">{gioVN(s.capNhat)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Hop>
    </div>
  )
}
