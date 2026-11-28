import type { ReactNode } from 'react'

/** Dựng chữ trong dòng: **đậm**, `code`, [chữ](link http/https). Không dùng dangerouslySetInnerHTML. */
function trongDong(s: string, khoa = 'd'): ReactNode[] {
  const kq: ReactNode[] = []
  const mau = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g
  let cuoi = 0
  let i = 0
  for (const m of s.matchAll(mau)) {
    const vt = m.index ?? 0
    if (vt > cuoi) kq.push(s.slice(cuoi, vt))
    const t = m[0]
    const k = `${khoa}-${i++}`
    if (t.startsWith('**')) {
      kq.push(<strong key={k}>{trongDong(t.slice(2, -2), k)}</strong>)
    } else if (t.startsWith('`')) {
      kq.push(
        <code key={k} className="rounded bg-slate-100 px-1 text-[0.85em] break-words">
          {t.slice(1, -1)}
        </code>,
      )
    } else {
      const g = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t)
      if (g && /^https?:\/\//i.test(g[2])) {
        kq.push(
          <a key={k} href={g[2]} target="_blank" rel="noopener noreferrer" className="text-amber-700 underline break-words">
            {g[1]}
          </a>,
        )
      } else if (g) {
        kq.push(g[1])
      } else {
        kq.push(t)
      }
    }
    cuoi = vt + t.length
  }
  if (cuoi < s.length) kq.push(s.slice(cuoi))
  return kq
}

const tachHang = (d: string): string[] => d.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim())
const laHangKe = (d: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(d) && d.includes('-')
const laDanhSach = (d: string) => /^(\s*)([-*]|\d+\.)\s+/.test(d)

export default function Markdown({ van }: { van: string }) {
  const dong = van.replace(/\r\n?/g, '\n').split('\n')
  const ra: ReactNode[] = []
  let i = 0
  let k = 0
  while (i < dong.length) {
    const d = dong[i]
    if (d.trim() === '') {
      i++
      continue
    }
    // khối code
    if (d.trim().startsWith('```')) {
      const code: string[] = []
      i++
      while (i < dong.length && !dong[i].trim().startsWith('```')) code.push(dong[i++])
      i++
      ra.push(
        <pre key={k++} className="my-2 overflow-x-auto rounded-lg bg-slate-900 p-2 text-xs text-slate-100">
          {code.join('\n')}
        </pre>,
      )
      continue
    }
    // tiêu đề
    const tdm = /^(#{1,4})\s+(.*)$/.exec(d)
    if (tdm) {
      const cap = tdm[1].length
      const lop = ['text-xl font-bold', 'text-lg font-bold', 'text-base font-semibold', 'text-sm font-semibold'][cap - 1]
      ra.push(
        <div key={k++} role="heading" aria-level={cap} className={`mt-3 mb-1 break-words text-slate-900 ${lop}`}>
          {trongDong(tdm[2])}
        </div>,
      )
      i++
      continue
    }
    // đường kẻ
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(d)) {
      ra.push(<hr key={k++} className="my-3 border-slate-200" />)
      i++
      continue
    }
    // trích dẫn
    if (d.trimStart().startsWith('>')) {
      const q: string[] = []
      while (i < dong.length && dong[i].trimStart().startsWith('>')) q.push(dong[i++].replace(/^\s*>\s?/, ''))
      ra.push(
        <blockquote key={k++} className="my-2 border-l-4 border-amber-300 pl-3 text-sm text-slate-600 break-words">
          {q.map((x, j) => (
            <p key={j}>{trongDong(x)}</p>
          ))}
        </blockquote>,
      )
      continue
    }
    // bảng
    if (d.includes('|') && i + 1 < dong.length && laHangKe(dong[i + 1])) {
      const dau = tachHang(d)
      i += 2
      const hang: string[][] = []
      while (i < dong.length && dong[i].includes('|') && dong[i].trim() !== '') hang.push(tachHang(dong[i++]))
      ra.push(
        <div key={k++} className="my-2 overflow-x-auto">
          <table className="min-w-full border-collapse text-xs">
            <thead>
              <tr>
                {dau.map((c, j) => (
                  <th key={j} className="border border-slate-200 bg-slate-50 px-2 py-1 text-left font-semibold">
                    {trongDong(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {hang.map((h, a) => (
                <tr key={a}>
                  {h.map((c, j) => (
                    <td key={j} className="border border-slate-200 px-2 py-1 align-top">
                      {trongDong(c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }
    // danh sách (thụt lề lồng 1 mức)
    if (laDanhSach(d)) {
      const muc: { thut: number; so: boolean; chu: string }[] = []
      while (i < dong.length && laDanhSach(dong[i])) {
        const m = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(dong[i])!
        muc.push({ thut: m[1].replace(/\t/g, '  ').length, so: /\d/.test(m[2]), chu: m[3] })
        i++
      }
      const goc = Math.min(...muc.map((x) => x.thut))
      const cay: { so: boolean; chu: string; con: typeof muc }[] = []
      for (const x of muc) {
        if (x.thut <= goc || cay.length === 0) cay.push({ so: x.so, chu: x.chu, con: [] })
        else cay[cay.length - 1].con.push(x)
      }
      const Ngoai = cay[0].so ? 'ol' : 'ul'
      ra.push(
        <Ngoai key={k++} className={`my-2 space-y-1 pl-5 text-sm break-words ${cay[0].so ? 'list-decimal' : 'list-disc'}`}>
          {cay.map((c, a) => (
            <li key={a}>
              {trongDong(c.chu)}
              {c.con.length > 0 && (
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {c.con.map((y, b) => (
                    <li key={b}>{trongDong(y.chu)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </Ngoai>,
      )
      continue
    }
    // đoạn văn
    const p: string[] = [d]
    i++
    while (
      i < dong.length &&
      dong[i].trim() !== '' &&
      !dong[i].trim().startsWith('```') &&
      !/^#{1,4}\s/.test(dong[i]) &&
      !laDanhSach(dong[i]) &&
      !dong[i].trimStart().startsWith('>') &&
      !(dong[i].includes('|') && i + 1 < dong.length && laHangKe(dong[i + 1]))
    )
      p.push(dong[i++])
    ra.push(
      <p key={k++} className="my-2 text-sm break-words text-slate-800">
        {trongDong(p.join(' '))}
      </p>,
    )
  }
  return <div className="min-w-0">{ra}</div>
}
