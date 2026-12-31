// @vitest-environment node
/** Ghi sang sổ Quỹ phòng trên Firebase GIẢ LẬP, dùng đúng luật của app Quỹ phòng: npm run test:quy */
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth'
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDocs, initializeFirestore, memoryLocalCache, setDoc, type Firestore } from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { emptyDossier, emptyInvoice } from '../src/lib/model'
import { khoanThuMoi, type KhoanThu } from '../src/lib/quy'
import { FirebaseSoQuy } from '../src/lib/store/QuyStore'

const apps: FirebaseApp[] = []
async function user(name: string) {
  const app = initializeApp({ projectId: 'demo-quy', apiKey: 'gia-lap' }, name)
  apps.push(app)
  const auth = getAuth(app)
  connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true })
  const { user } = await signInAnonymously(auth)
  const db = initializeFirestore(app, { localCache: memoryLocalCache() }, 'quyphong')
  const [host, port] = process.env.FIRESTORE_EMULATOR_HOST!.split(':')
  connectFirestoreEmulator(db, host, Number(port))
  return { db, uid: user.uid }
}
const moi = (id: string, tien: number) =>
  khoanThuMoi({ ...emptyDossier(), id, noiDung: id, ngayKeToanTt: '2026-03-20', invoices: [{ ...emptyInvoice(), tongTien: tien }] })

describe.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)('Hạch toán sang Quỹ phòng (Firebase giả lập)', () => {
  let db: Firestore
  let uid: string
  let so: FirebaseSoQuy
  let dbB: Firestore
  const docSo = async () => new Map((await getDocs(collection(db, 'users', uid, 'giao_dich'))).docs.map((d) => [d.id, d.data()]))
  const dat = (id: string, p: Partial<KhoanThu>) => setDoc(doc(db, 'users', uid, 'giao_dich', id), { loai: 'thu', soTien: 1, ...p })

  beforeAll(async () => {
    ;({ db, uid } = await user('a'))
    dbB = (await user('b')).db
    so = new FirebaseSoQuy(db, uid)
  })
  afterAll(() => Promise.all(apps.map(deleteApp)))

  it('hai máy bấm cùng lúc chỉ ra một khoản thu; bấm lại bị từ chối', async () => {
    const viec = [{ hoSo: 'h1', tongTien: 500, moi: moi('h1', 500) }]
    const kq = await Promise.allSettled([so.hachToan(viec), new FirebaseSoQuy(db, uid).hachToan(viec)])
    expect(kq.filter((k) => k.status === 'fulfilled')).toHaveLength(1)
    await expect(so.hachToan(viec)).rejects.toThrow('đã có khoản thu')
    const s = await docSo()
    expect(s.size).toBe(1)
    expect(s.get('hd-h1')).toMatchObject({ loai: 'thu', soTien: 500, hoaDon: { h1: 500 } })
    expect(s.get('hd-h1')).not.toHaveProperty('id')
  })

  it('một hồ sơ hỏng thì cả lượt không ghi gì', async () => {
    await expect(so.hachToan([{ hoSo: 'h2', tongTien: 1, moi: moi('h2', 1) }, { hoSo: 'h1', tongTien: 1, moi: moi('h1', 1) }])).rejects.toThrow()
    await expect(so.hachToan([{ hoSo: 'h2', tongTien: 1, moi: moi('h2', 1) }, { hoSo: 'h3', tongTien: 1, ganVao: 'khong-co' }])).rejects.toThrow('vừa bị xóa')
    expect((await docSo()).has('hd-h2')).toBe(false)
  })

  it('gắn hai hồ sơ vào khoản nhập tay, gỡ ra: khoản vẫn còn nguyên số tiền', async () => {
    await dat('tay', { soTien: 900, noiDung: 'gốc' })
    await so.hachToan([{ hoSo: 'h4', tongTien: 400, ganVao: 'tay' }, { hoSo: 'h5', tongTien: 500, ganVao: 'tay' }])
    expect((await docSo()).get('tay')).toMatchObject({ soTien: 900, noiDung: 'gốc', hoaDon: { h4: 400, h5: 500 } })
    await expect(so.hachToan([{ hoSo: 'h1', tongTien: 500, ganVao: 'tay' }])).rejects.toThrow('máy khác')
    await so.boHachToan('h4', 'tay')
    await so.boHachToan('h5', 'tay')
    expect((await docSo()).get('tay')).toMatchObject({ soTien: 900, hoaDon: {} })
  })

  it('bỏ hạch toán xóa khoản app tạo, trừ khi còn hồ sơ khác gắn vào', async () => {
    await so.hachToan([{ hoSo: 'h6', tongTien: 1, ganVao: 'hd-h1' }])
    await so.boHachToan('h1', 'hd-h1')
    expect((await docSo()).get('hd-h1')).toMatchObject({ hoaDon: { h6: 1 } })
    await so.hachToan([{ hoSo: 'h7', tongTien: 7, moi: moi('h7', 7) }])
    await so.boHachToan('h7', 'hd-h7')
    expect((await docSo()).has('hd-h7')).toBe(false)
  })

  it('theo dõi: chỉ nhận khoản thu, thấy ngay khi khoản bị xóa bên quỹ', async () => {
    await setDoc(doc(db, 'users', uid, 'giao_dich', 'chi'), { loai: 'chi', soTien: 1 })
    await dat('sap-xoa', { hoaDon: { h9: 1 } })
    const lan: string[][] = []
    const huy = so.theoDoi((ds) => lan.push(ds.map((k) => k.id)), (e) => { throw e })
    await expect.poll(() => lan.at(-1)?.includes('sap-xoa')).toBe(true)
    expect(lan.at(-1)).not.toContain('chi')
    await deleteDoc(doc(db, 'users', uid, 'giao_dich', 'sap-xoa'))
    await expect.poll(() => lan.at(-1)?.includes('sap-xoa')).toBe(false)
    huy()
  })

  it('người khác không ghi được', async () => {
    await expect(new FirebaseSoQuy(dbB, uid).hachToan([{ hoSo: 'h8', tongTien: 1, moi: moi('h8', 1) }])).rejects.toMatchObject({ code: 'permission-denied' })
  })
})
