# EnVi Speak — Đăng nhập Google, đồng bộ và triển khai web

## 1. Chuẩn bị Supabase

1. Vào Supabase Dashboard, mở project hiện có hoặc tạo project **Free**. Chọn **Connect** để lấy **Project URL** và **Publishable key**. App dùng tên biến cũ `NEXT_PUBLIC_SUPABASE_ANON_KEY` cho publishable key. Có thể dùng legacy anon key nếu project đang dùng nó.
2. Chọn **SQL Editor → New query**. Nếu đã chạy schema EnVi Speak, giữ schema đó. Nếu là project mới, sao chép nội dung [database_schema.sql](database_schema.sql), dán vào editor rồi bấm **Run**. Kết quả đúng là query thành công và bảng `events` có RLS. Dữ liệu đồng bộ dùng chính bảng `events` có sẵn, gồm event cho Sổ tay và cài đặt. Bản cập nhật này dùng tiếp schema có sẵn.
3. Trong **Authentication → URL Configuration**, đặt **Site URL** thành domain Vercel cố định khi đã có, ví dụ `https://<ten-app>.vercel.app`. Thêm đúng domain với đường dẫn `/settings` vào **Redirect URLs**. Để thử local, thêm `http://localhost:3000/settings`. [URL và redirect của Supabase](https://supabase.com/docs/guides/auth/redirect-urls)

## 2. Tạo thông tin đăng nhập Google

1. Trong Google Cloud Console, tạo hoặc chọn project rồi mở **Google Auth Platform**. Điền **Branding** với tên EnVi Speak và email hỗ trợ. Ở **Audience**, chọn **External** nếu dùng Gmail cá nhân. Nếu màn hình ở chế độ Testing, thêm chính email của bạn vào **Test users**.
2. Mở **Clients → Create client → Web application**. Trong Supabase, mở **Authentication → Sign In / Providers → Google** và sao chép **Callback URL**. Thêm URL đó vào **Authorized redirect URIs** ở Google. URL thường có dạng `https://<project-ref>.supabase.co/auth/v1/callback`. Đây là callback Google → Supabase. URL `/settings` ở bước trên là redirect Supabase → app.
3. Sao chép **Client ID** và **Client secret** từ Google sang phần cấu hình Google trong Supabase. Bật provider và **Save**. Chỉ lưu Google secret trong cấu hình Supabase. [Cấu hình Google OAuth của Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

## 3. Deploy trên Vercel và lấy URL

1. Đưa thay đổi lên repo GitHub đã kết nối với Vercel. Trên Vercel, nếu chưa có project, chọn **Add New → Project**, tìm repo Envi-Speak, chọn nhánh production `main` và preset **Next.js**. Root Directory là thư mục chứa `package.json`. [Next.js trên Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)
2. Trong **Settings → Environment Variables**, thêm vào **Production**:
   - `NEXT_PUBLIC_SUPABASE_URL` lấy từ Supabase.
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` dùng publishable key hoặc legacy anon key.
   - Các biến AI và nhắc luyện trong [.env.example](../.env.example) là tùy chọn. Google OAuth không cần các biến đó. Giữ key bí mật ở server.
3. Bấm **Deploy**. Nếu sửa biến sau khi build, chọn **Deployments → Redeploy**. Bản build dùng lệnh mặc định của Next.js. Khi trạng thái **Ready**, chọn domain ở **Domains** rồi cập nhật URL Supabase ở bước 1. Từ đó chỉ mở URL HTTPS để học. [Biến môi trường Vercel](https://vercel.com/docs/environment-variables)

## 4. Tự kiểm bằng tài khoản thật

1. Mở `https://<ten-app>.vercel.app/settings`. Bấm **Đăng nhập bằng Google**, chọn email đã thêm ở Google, rồi đợi app quay về Cài đặt. Xác nhận thấy đúng email. Bấm **Đồng bộ ngay** và xem trạng thái.
2. Tạo một lượt AI Speaking hoặc đánh giá một thẻ để tạo lịch FSRS. Lưu một mục Sổ tay rồi đánh dấu **Cần ôn**. Chọn theme tối trong app và đợi trạng thái **Đã đồng bộ**.
3. Mở cửa sổ ẩn danh hoặc thiết bị khác, vào cùng URL và đăng nhập bằng đúng email. Kiểm tra Sổ tay, theme và Tiến bộ. Nếu cần, bấm **Đồng bộ ngay** rồi quay về màn học.
4. Đăng xuất và mở lại Sổ tay. Đây là hồ sơ khách của trình duyệt. Thử tài khoản Google thứ hai để xác nhận hồ sơ tách biệt nếu tài khoản đó cũng được phép thử OAuth.

Hồ sơ khách giữ ở thiết bị. Đăng nhập mở hồ sơ theo Supabase user ID. Các bản ghi âm là Blob cục bộ, còn giờ nói, lượt luyện, bản chép/phản hồi đã lưu, lịch FSRS, Sổ tay và cài đặt được đồng bộ theo tài khoản. Dữ liệu tài khoản cũ trong Dexie được đưa vào hàng đợi ở lần sync đầu. App giữ các batch PDF ngoài Git. Bản deploy từ Git cần một phương thức cấp nội dung PDF riêng để có bộ Reflex đủ 1.000 câu; các bài học công khai vẫn chạy.

## Kiểm thử của bản cập nhật

- Lint chạy được. Repo còn cảnh báo dependency hook có sẵn ở PracticeRecorder.
- TypeScript, production build và 50 unit test đạt trên Windows. Chromium đạt 7 test liên quan đến OAuth mô phỏng, phân tách hồ sơ khi đăng xuất, Flashcards và lộ trình học.
- Auth endpoint của project hiện tại phản hồi. Google provider đang tắt. Truy vấn events với quyền khách trả HTTP 401. Cần bật provider rồi tự nghiệm thu đăng nhập và đồng bộ thật trên URL Vercel.
