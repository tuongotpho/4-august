import { describe, expect, it } from 'vitest'
import { lopMoi } from '../src/lib/model'
import { chiaNhanTien } from '../src/lib/tinh'

describe('chia lớp để đánh dấu đã nhận tiền', () => {
  it('tách lớp chưa ghi thù lao; bỏ lớp đã nhận tiền và lịch công việc', () => {
    const { co, thieu } = chiaNhanTien([
      lopMoi({ id: 'co', chiPhi: 1_500_000 }),
      lopMoi({ id: 'thieu', chiPhi: null }),
      lopMoi({ id: 'da', chiPhi: 1_000_000, thanhToan: 'da' }),
      lopMoi({ id: 'viec', congViec: true }),
    ])
    expect(co.map((l) => l.id)).toEqual(['co'])
    expect(thieu.map((l) => l.id)).toEqual(['thieu'])
  })

  it('thù lao 0 đồng là đã ghi, vẫn đánh dấu được', () => {
    expect(chiaNhanTien([lopMoi({ id: 'khong', chiPhi: 0 })]).co).toHaveLength(1)
  })

  it('không chọn gì', () => {
    expect(chiaNhanTien([])).toEqual({ co: [], thieu: [] })
  })
})
