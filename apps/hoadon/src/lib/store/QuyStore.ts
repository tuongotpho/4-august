import { collection, doc, onSnapshot, query, runTransaction, where, type Firestore } from 'firebase/firestore'
import { maKhoanThu, type KhoanThu, type ViecQuy } from '../quy'

/** Ổ cắm sang sổ Quỹ phòng — giao diện chỉ gọi qua đây. */
export interface SoQuy {
  /** Các khoản THU trong sổ quỹ, gửi lại mỗi khi đổi. */
  theoDoi(cb: (ds: KhoanThu[]) => void, loi: (e: Error) => void): () => void
  /** Ghi tất cả hoặc không ghi gì. */
  hachToan(viec: ViecQuy[]): Promise<void>
  /** Gỡ hồ sơ khỏi khoản thu; khoản do app tạo mà không còn hồ sơ nào thì xóa luôn. */
  boHachToan(hoSo: string, khoan: string): Promise<void>
}

/** users/{uid}/giao_dich trong database "quyphong" — luật bên đó chỉ cho chủ tài khoản đọc/ghi. */
export class FirebaseSoQuy implements SoQuy {
  private db: Firestore
  private uid: string
  constructor(db: Firestore, uid: string) {
    this.db = db
    this.uid = uid
  }

  private col() {
    return collection(this.db, 'users', this.uid, 'giao_dich')
  }

  theoDoi(cb: (ds: KhoanThu[]) => void, loi: (e: Error) => void) {
    return onSnapshot(query(this.col(), where('loai', '==', 'thu')), (s) => cb(s.docs.map((d) => ({ ...(d.data() as KhoanThu), id: d.id }))), loi)
  }

  async hachToan(viec: ViecQuy[]) {
    await runTransaction(this.db, async (tx) => {
      const idGan = [...new Set(viec.flatMap((v) => ('ganVao' in v ? [v.ganVao] : [])))]
      const cu = new Map(await Promise.all(idGan.map(async (id) => [id, await tx.get(doc(this.col(), id))] as const)))
      // vừa được máy khác hạch toán thành khoản mới thì không gắn thêm vào khoản thứ hai
      for (const v of viec) {
        if (!('ganVao' in v) || v.ganVao === maKhoanThu(v.hoSo)) continue
        const s = await tx.get(doc(this.col(), maKhoanThu(v.hoSo)))
        if (s.exists() && s.get('hoaDon')?.[v.hoSo] != null) throw new Error('Có hồ sơ vừa được hạch toán ở máy khác — mở lại hộp này để xem')
      }
      const moi = viec.flatMap((v) => ('moi' in v ? [{ ...v, ref: doc(this.col(), maKhoanThu(v.hoSo)) }] : []))
      for (const v of moi) {
        if ((await tx.get(v.ref)).exists()) throw new Error(`"${v.moi.noiDung}" đã có khoản thu trong Quỹ phòng — không ghi thêm`)
      }
      const capNhat = Date.now()
      for (const [id, s] of cu) {
        if (!s.exists()) throw new Error('Khoản thu định gắn vừa bị xóa bên Quỹ phòng — chọn lại')
        const them = Object.fromEntries(viec.filter((v) => 'ganVao' in v && v.ganVao === id).map((v) => [v.hoSo, v.tongTien]))
        tx.update(s.ref, { hoaDon: { ...(s.get('hoaDon') ?? {}), ...them }, capNhat })
      }
      for (const v of moi) {
        const { id: _id, ...con } = v.moi
        tx.set(v.ref, { ...con, hoaDon: { [v.hoSo]: v.tongTien }, capNhat })
      }
    })
  }

  async boHachToan(hoSo: string, khoan: string) {
    const ref = doc(this.col(), khoan)
    await runTransaction(this.db, async (tx) => {
      const s = await tx.get(ref)
      if (!s.exists()) return
      const { [hoSo]: _bo, ...con } = (s.get('hoaDon') ?? {}) as Record<string, number>
      if (khoan === maKhoanThu(hoSo) && !Object.keys(con).length) tx.delete(ref)
      else tx.update(ref, { hoaDon: con, capNhat: Date.now() })
    })
  }
}
