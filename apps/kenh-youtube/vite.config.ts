import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// CHỈ khi chạy thử trên máy (npm run dev): /__du-lieu-thu trả tệp JSON đặt ở biến KENH_YT_TEP_THU
// (vd tệp do tools/xuat_kenh.py ghi ra) để xem giao diện bằng số thật mà không cần đăng nhập / máy chủ.
// Không có trong bản build — dữ liệu kênh không bao giờ nằm trong public/.
const duLieuThu = (): Plugin => ({
  name: 'du-lieu-thu',
  apply: 'serve',
  configureServer(s) {
    s.middlewares.use('/__du-lieu-thu', (_req, res) => {
      const tep = process.env.KENH_YT_TEP_THU
      res.setHeader('content-type', 'application/json; charset=utf-8')
      if (!tep) return res.end('null')
      res.end(JSON.stringify({ duLieu: JSON.parse(readFileSync(tep, 'utf8')), lichSu: [] }))
    })
  },
})

// Chạy dưới /kenh-youtube/ của app-by-lethanh.web.app → đường dẫn tương đối
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), duLieuThu()],
  server: { port: 5310, strictPort: true },
})
