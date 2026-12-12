# ITEC-ESports — Cổng Sự Kiện & Giải Đấu Thể Thao Điện Tử

Nền tảng web quản lý sự kiện, giải đấu, trận đấu và bảng xếp hạng trực tuyến của **Câu Lạc Bộ Thể Thao Điện Tử ITEC** (Trường Đại học Công nghệ Thông tin và Truyền thông Thái Nguyên).

**Trang web chính thức:** [https://itec-esports.vercel.app/](https://itec-esports.vercel.app/)

---

## Tính năng chính

- **Quản lý giải đấu & sự kiện (`/tournaments`, `/manage`)**
  - Tạo, chỉnh sửa, xóa giải đấu (chỉ `Admin` tạo/xóa; `Admin` & `Member` điều hành trận đấu).
  - Hỗ trợ bộ môn **Garena Free Fire VN** (chế độ **Sinh tồn** & **Tử chiến BO**) và mở rộng **Liên Quân Mobile**.
  - Sắp xếp giải đấu mới nhất lên trước, lọc theo trạng thái (`Đang diễn ra`, `Sắp diễn ra`, `Đã xong`), bộ môn và từ khóa tìm kiếm.
  - Upload trực tiếp ảnh Theme / Banner giải đấu lên **ImgBB** kèm xem trước.
- **Quản lý trận đấu & tính điểm trực tiếp (`/tournaments/[id]`)**
  - **Chế độ Sinh tồn:** 5 bản đồ (`Đảo Quân Sự`, `Đảo Sa Mạc`, `Đảo Bình Minh`, `Đảo Thế Kỷ`, `Đảo Thiên Đường`), import danh sách team/tuyển thủ từ Excel (`.xlsx/.xls/.csv`), chỉnh sửa trực tiếp tên đội & thành viên, chọn Top 1–12 chống trùng giữa các đội, tự động quy đổi điểm hạng (`Top 1 = 12đ` → `Top 11–12 = 0đ`) cộng điểm kill.
  - **Chế độ Tử chiến / Đối kháng:** Tùy chọn Best of (`BO1`, `BO3`, `BO5`, `BO7`...), nhập danh sách tuyển thủ cho Đội A & Đội B, cập nhật tỷ số `+ / -` và số kill từng tuyển thủ.
  - Đồng bộ trạng thái giải đấu ↔ trận đấu (`Sắp diễn ra`, `Đang diễn ra`, `Đã diễn ra`), ẩn nút cập nhật khi trận chưa bắt đầu.
- **Bảng xếp hạng Tổng, Trận & MVP + Xuất ảnh Poster PNG**
  - **Bảng xếp hạng Tổng:** Tự động cộng dồn điểm hạng, kill, Booyah / thắng-thua hiệu số ván từ toàn bộ trận đấu.
  - **Tab MVP:** Tổng hợp và xếp hạng tuyển thủ theo tổng số kill qua các trận.
  - **Bảng xếp hạng Trận:** Xem bảng điểm từng trận Sinh tồn dưới dạng bảng xếp hạng.
  - **Tải ảnh BXH (Admin & Member):** Xuất ảnh poster PNG độ phân giải cao cho BXH Tổng, BXH MVP và BXH Trận.
- **Đăng nhập Google & Phân quyền**
  - Đăng nhập qua Google OAuth (NextAuth v5); tài khoản mới mặc định có quyền `user`.
  - Hỗ trợ phân quyền `user`, `member`, `admin` ngay trong trang `/manage`.
- **Tối ưu hiệu năng & Giao diện**
  - Hỗ trợ Dark / Light mode, nền động Esports Canvas tối ưu theo viewport, thông báo Toast, Router Cache (`staleTimes`) kết hợp `loading.tsx` streaming skeletons và đồng bộ thời gian thực qua `BroadcastChannel`.

---

## Công nghệ sử dụng

- **Framework:** Next.js `16.2.7` (App Router, Turbopack), React `19.2.4`, TypeScript `5`
- **Styling:** Tailwind CSS `v4` (`@tailwindcss/postcss`, `Rajdhani` & `Inter` via `next/font/google`)
- **Database:** MongoDB & Mongoose `9.13.4`
- **Authentication:** NextAuth `v5` (`next-auth@5.0.0-beta.32`, Google OAuth, JWT session)
- **Tiện ích khác:** `xlsx` (nhập/xuất Excel danh sách tuyển thủ), ImgBB API (lưu trữ ảnh), HTML5 Canvas (xuất poster BXH)

---

## Cấu trúc thư mục chính

```text
├── app/
│   ├── api/                 # API routes (auth, tournaments, matches, users, imgbb)
│   ├── manage/              # Trang quản lý giải đấu & phân quyền (Admin/Member)
│   ├── tournaments/         # Danh sách giải đấu & chi tiết giải đấu [id]
│   ├── globals.css          # Theme tokens (Light/Dark), toast & backdrop animations
│   ├── layout.tsx           # RootLayout (fonts, ThemeProvider, Header, Footer)
│   └── page.tsx             # Trang chủ (Hero + danh sách giải đấu)
├── components/
│   ├── layout/              # Header, Footer, ThemeProvider
│   ├── manage/              # Giao diện điều hành ManageDashboardClient
│   ├── sections/            # HeroSection
│   ├── tournaments/         # Card giải/trận, BXH, MVP, các modals & xem BXH trận
│   └── ui/                  # EsportsBackdrop, CustomSelect, ToastProvider, BackButton
├── hooks/                   # useRealtimeSync, useTheme, useHeaderScroll
├── lib/                     # mongodb, scoring, serializers, excel, leaderboard-poster, constants, types
├── models/                  # Mongoose schemas (User, Tournament, Match)
├── public/                  # Logo CLB, icon game và ảnh bản đồ Free Fire
├── auth.ts                  # Cấu hình NextAuth v5 (Google OAuth + JWT role sync)
└── next.config.ts           # Cấu hình Turbopack & experimental.staleTimes
```

---

## Cài đặt & chạy dự án

### 1. Cài dependencies

```bash
npm install
```

### 2. Cấu hình biến môi trường

Sao chép file [.env.example](.env.example) thành `.env.local` và điền đầy đủ thông tin:

```env
# MongoDB Connection String (Local hoặc MongoDB Atlas)
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db_name>?retryWrites=true&w=majority

# NextAuth v5 Secret (tạo bằng: npx auth secret hoặc openssl rand -base64 32)
AUTH_SECRET=replace-with-a-long-random-secret

# Google OAuth Credentials (https://console.cloud.google.com/apis/credentials)
# Authorized redirect URIs:
#   - Local:      http://localhost:3000/api/auth/callback/google
#   - Production: https://itec-esports.vercel.app/api/auth/callback/google
AUTH_GOOGLE_ID=your-google-client-id.apps.googleusercontent.com
AUTH_GOOGLE_SECRET=your-google-client-secret

# Danh sách email tự động gán quyền Admin khi đăng nhập Google (ngăn cách dấu phẩy)
ADMIN_EMAILS=admin@example.com

# ImgBB API Key dùng để upload ảnh giải đấu (lấy tại https://api.imgbb.com/)
IMGBB_API_KEY=your-imgbb-api-key
```

### 3. Chạy môi trường phát triển

```bash
npm run dev
```

Mở trình duyệt tại [http://localhost:3000](http://localhost:3000).

### 4. Các lệnh kiểm tra & build production

```bash
# Kiểm tra TypeScript
npx tsc --noEmit

# Kiểm tra ESLint
npm run lint

# Build & chạy production
npm run build
npm run start
```

---

## Triển khai trên Vercel ([https://itec-esports.vercel.app/](https://itec-esports.vercel.app/))

1. **Environment Variables (Vercel Project Settings):** Thêm đủ `MONGODB_URI`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ADMIN_EMAILS`, `IMGBB_API_KEY`.
2. **Google Cloud Console (OAuth 2.0 Client):**
   - **Authorized JavaScript origins:** thêm `https://itec-esports.vercel.app`
   - **Authorized redirect URIs:** thêm `https://itec-esports.vercel.app/api/auth/callback/google`
3. **MongoDB Atlas (Network Access):** Cho phép IP Vercel (`0.0.0.0/0` hoặc cấu hình kết nối serverless phù hợp).
