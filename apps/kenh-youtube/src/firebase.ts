// Chỉ dùng phần ĐĂNG NHẬP của Firebase (project app-from-ai, cùng khoá với cổng) → dùng chung phiên với trang chủ.
import { initializeApp } from 'firebase/app'
import { getAuth, onAuthStateChanged, type User } from 'firebase/auth'

const app = initializeApp({
  apiKey: 'AIzaSyCfCX-xKHVnvv2tEb_AVdxL_xvqnnSjgcQ',
  authDomain: 'app-from-ai.firebaseapp.com',
  projectId: 'app-from-ai',
  appId: '1:895767442095:web:7f5f49b9a8b1e2bd259a5a',
})
export const auth = getAuth(app)
export const theoDoiNguoiDung = (cb: (u: User | null) => void) => onAuthStateChanged(auth, cb)
