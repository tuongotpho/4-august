import type { VideoKenh } from './kieu'
import { cacOLich, henLechLich, oTrongKeTiep, gioVN } from './lich'
import { Hop, HopVang, MAU_APP } from './chung'

export default function LichDang({ video }: { video: VideoKenh[] }) {
  const bayGio = new Date()
  const trong = oTrongKeTiep(bayGio, video)
  const cac = cacOLich(bayGio, video, 12)
  const lech = henLechLich(video)
  return (
    <div className="space-y-4">
      <div className="text-sm text-slate-700">Lịch cố định: thứ Tư và thứ Bảy, 02:00 giờ Việt Nam</div>

      <div className="rounded-xl border-2 bg-white p-3 shadow-sm" style={{ borderColor: MAU_APP }}>
        <div className="text-xs text-slate-500">Để hẹn video tiếp theo</div>
        <div className="text-lg font-bold break-words" style={{ color: MAU_APP }}>
          Ô trống kế tiếp: {trong ? trong.nhan : '–'}
        </div>
      </div>

      {lech.length > 0 && (
        <HopVang tieuDe="Video hẹn lệch lịch">
          <ul className="list-disc space-y-1 pl-5 break-words">
            {lech.map((v) => (
              <li key={v.id}>
                {v.tieuDe} — {gioVN(v.gioDang)}
              </li>
            ))}
          </ul>
        </HopVang>
      )}

      <Hop tieuDe="12 ô đăng kế tiếp">
        <ul className="space-y-2">
          {cac.map((o) => (
            <li key={o.luc} className={`rounded-lg border p-2 text-sm ${o.video.length ? 'border-slate-200' : 'border-dashed border-slate-300'}`}>
              <div className="font-medium text-slate-800">{o.nhan}</div>
              {o.video.length ? (
                o.video.map((v) => (
                  <div key={v.id} className="break-words text-slate-700">
                    {v.tieuDe}
                  </div>
                ))
              ) : (
                <div className="text-slate-400">Còn trống</div>
              )}
            </li>
          ))}
        </ul>
      </Hop>
    </div>
  )
}
