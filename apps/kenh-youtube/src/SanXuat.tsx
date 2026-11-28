import type { BaoCao, SanXuat as SanXuatKieu } from './kieu'
import { gioVN } from './lich'
import Markdown from './Markdown'
import { Chip, Hop, the } from './chung'

interface Buoc {
  ten: string
  xong: boolean
  chiTiet?: string
  canhBao?: boolean
}

function cacBuoc(s: SanXuatKieu): Buoc[] {
  const ytXong = s.trangThaiYT != null
  let yt = 'chưa đăng'
  if (s.trangThaiYT === 'public') yt = 'Công khai'
  else if (s.trangThaiYT === 'private' && s.gioDang) yt = `Hẹn ${gioVN(s.gioDang)}`
  else if (s.trangThaiYT) yt = s.trangThaiYT === 'private' ? 'Riêng tư' : 'Không công khai'
  return [
    { ten: 'Lời dẫn', xong: s.loiDan, chiTiet: s.loiDan ? `${s.soTuLoiDan.toLocaleString('vi-VN')} từ` : undefined },
    { ten: 'Giọng', xong: s.giong },
    { ten: 'Câu lệnh vẽ', xong: s.soCauLenh > 0, chiTiet: s.soCauLenh > 0 ? `${s.soCauLenh}` : undefined },
    {
      ten: 'Ảnh',
      xong: s.soCauLenh > 0 && s.soAnh >= s.soCauLenh,
      chiTiet: `${s.soAnh}/${s.soCauLenh}`,
      canhBao: s.soAnh < s.soCauLenh,
    },
    { ten: 'Video', xong: s.video },
    { ten: 'Phụ đề', xong: s.phuDe },
    { ten: 'Ảnh thu nhỏ', xong: s.thumbnail },
    { ten: 'Metadata', xong: s.metadata },
    { ten: 'YouTube', xong: ytXong, chiTiet: yt },
  ]
}

export default function SanXuat({ sanXuat, baoCao }: { sanXuat: SanXuatKieu[]; baoCao: BaoCao[] }) {
  const ds = [...sanXuat].sort((a, b) => b.so - a.so)
  const dem = baoCao.filter((b) => b.dem).sort((a, b) => Number(b.so) - Number(a.so))[0]
  return (
    <div className="space-y-4">
      <Hop tieuDe="Lần chạy đêm gần nhất">
        {dem ? (
          <div className="min-w-0">
            <div className="text-sm font-medium break-words">
              [{dem.so}] {dem.ten} <span className="font-normal text-slate-500">· {dem.ngay}</span>
            </div>
            <div className="mt-1 max-h-96 overflow-y-auto">
              <Markdown van={dem.noiDung} />
            </div>
          </div>
        ) : (
          <div className="text-sm text-slate-500">Chưa có báo cáo chạy đêm nào</div>
        )}
      </Hop>

      {ds.length === 0 && <div className="text-sm text-slate-500">Chưa có thư mục video nào.</div>}
      {ds.map((s) => {
        const buoc = cacBuoc(s)
        const tiep = buoc.find((b) => !b.xong)
        return (
          <div key={s.thuMuc} className={`${the} min-w-0 p-3`}>
            <div className="text-xs text-slate-500 break-words">
              {String(s.so).padStart(2, '0')} · {s.thuMuc}
            </div>
            <div className="font-semibold break-words text-slate-900">{s.tieuDe ?? '(chưa có tiêu đề)'}</div>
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
  )
}
