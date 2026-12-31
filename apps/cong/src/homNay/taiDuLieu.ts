// Đọc dữ liệu các app cho trang "Hôm nay": mỗi app một database riêng trong project app-from-ai, bằng chính quyền của người đăng nhập.
// Dùng bản Firestore "lite" (chỉ đọc một lần, nhẹ). File này KHÔNG được có lệnh ghi.
import { collection, doc, getDoc, getDocs, getFirestore } from 'firebase/firestore/lite'
import { app } from '../firebase'
import { docHoSo, docLop, type CongTyThue, type DuLieuOt, type ToKhaiGon } from './tinh'

const doc1 = async (db: string, duong: string) => (await getDoc(doc(getFirestore(app, db), duong))).data()
const docHet = async <T>(db: string, duong: string) =>
  (await getDocs(collection(getFirestore(app, db), duong))).docs.map((d) => ({ ...d.data(), id: d.id }) as T)

export const taiLop = async (uid: string) => docLop(await docHet<{ id: string }>('antoan', `users/${uid}/lop`))

export async function taiHoaDon(uid: string) {
  const [hoSo, caiDat] = await Promise.all([docHet('hoadon', `users/${uid}/dossiers`), doc1('hoadon', `users/${uid}/meta/settings`)])
  return { hoSo: docHoSo(hoSo), canhBaoSauNgay: caiDat?.canhBaoChoKtSauNgay as number | undefined }
}

export async function taiThue(uid: string): Promise<CongTyThue[]> {
  const goc = `nguoiDung/${uid}/congTy`
  const ds = await docHet<{ id: string; hoSo?: { tenNNT?: string } }>('khaithue', goc)
  return Promise.all(ds.map(async (c) => ({ mst: c.id, ten: c.hoSo?.tenNNT || c.id, toKhai: await docHet<ToKhaiGon>('khaithue', `${goc}/${c.id}/toKhai`) })))
}

export async function taiTuongOt(): Promise<DuLieuOt> {
  const bang = ['customers', 'products', 'orders', 'receipts', 'stockIns', 'purchases'] as const
  const kq = await Promise.all(bang.map((b) => docHet('tuongot-sale', b)))
  return Object.fromEntries(bang.map((b, i) => [b, kq[i]])) as unknown as DuLieuOt
}
