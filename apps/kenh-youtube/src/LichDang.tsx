import { useState } from 'react'
import type { VideoKenh } from './kieu'
import { gioVN, henLechLich } from './lich'
import { HopVang, LinkHoSo, TieuDeMuc } from './chung'
import LichThang from './LichThang'

const nut = 'rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-700 hover:bg-slate-100'

export default function LichDang({ video }: { video: VideoKenh[] }) {
  const [dich, setDich] = useState(0)
  const lech = henLechLich(video)

  return (
    <div>
      <TieuDeMuc ten="Lịch đăng" mota="Cố định thứ Tư và thứ Bảy, 02:00 giờ Việt Nam">
        {/* Luôn chỉ 2 thẻ tháng; ‹ › trượt cả hai đi 1 tháng */}
        <button type="button" className={nut} onClick={() => setDich((x) => x - 1)}>
          ‹ Tháng trước
        </button>
        {dich !== 0 && (
          <button type="button" className={nut} onClick={() => setDich(0)}>
            Tháng này
          </button>
        )}
        <button type="button" className={nut} onClick={() => setDich((x) => x + 1)}>
          Tháng sau ›
        </button>
      </TieuDeMuc>
      {/* Hai lịch tháng chiếm hết chiều ngang; hộp cảnh báo chỉ hiện khi có video hẹn lệch giờ */}
      {lech.length > 0 && (
        <div className="mb-4">
          <HopVang tieuDe="Video hẹn lệch lịch">
            <ul className="list-disc space-y-1 pl-5 break-words">
              {lech.map((v) => (
                <li key={v.id}>
                  <LinkHoSo q={{ videoId: v.id }} className="underline">
                    {v.tieuDe}
                  </LinkHoSo>{' '}
                  — {gioVN(v.gioDang)}
                </li>
              ))}
            </ul>
          </HopVang>
        </div>
      )}
      <div className="grid min-w-0 gap-4 xl:grid-cols-2">
        <LichThang video={video} lech={dich} />
        <LichThang video={video} lech={dich + 1} />
      </div>
    </div>
  )
}
