# Deploy và vận hành EnVi Speak

Theo mục 7 của [master prompt](MASTER_PROMPT.md). Các thao tác dưới đây dành cho chủ dự án khi bản Next.js sẵn sàng.

## 1. Đưa Next.js lên Vercel Hobby

1. Đẩy mã app và lockfile lên repository GitHub. Kiểm tra repository có `package.json` và chỉ có file mẫu cho biến môi trường. Giữ `.env.local` trên máy.
2. Đăng nhập Vercel bằng GitHub, chọn tài khoản cá nhân **Hobby** cho dự án học cá nhân. Chọn **Add New → Project** rồi bấm **Import** ở repository EnVi Speak. Nếu chưa thấy repo, cấp quyền cho tích hợp Vercel vào đúng repository GitHub. [Vercel Hobby](https://vercel.com/docs/plans/hobby).
3. Ở màn cấu hình dự án, kiểm tra **Framework Preset = Next.js**. Chọn **Root Directory** là thư mục chứa `package.json` của app. Giữ mặc định build của Next.js nếu repo dùng cấu hình chuẩn. [Next.js trên Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs).
4. Thêm biến cần cho bản build theo phần kế tiếp, rồi bấm **Deploy**. Trong **Deployments**, đợi trạng thái **Ready**, mở URL HTTPS và kiểm tra màn Hôm nay. Nếu build thất bại, mở log deployment và tìm lỗi đầu tiên.

## 2. Cấu hình biến môi trường và Auth

1. Mở Supabase Dashboard, chọn project đã cài [schema](database_schema.sql). Trong **Connect** hoặc **Settings → API Keys**, lấy Project URL và publishable key. Hai giá trị này dùng cho browser client cùng RLS. [Supabase API Keys](https://supabase.com/docs/guides/getting-started/api-keys).
2. Mở Vercel → project → **Settings → Environment Variables → Add New**. Tên biến phải khớp mã app của bản deploy. Khi AI1 nối Supabase, dùng `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` nếu app đọc hai tên này. Đây là tên đề xuất vì `.env.example` hiện khai báo biến probe AI. Chọn **Production** cho bản chính và chỉ thêm **Preview** khi bản xem thử cần kết nối project được chỉ định.
3. Khi P3 bật Router, thêm các tên server theo `.env.example`: `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY` cho provider đã được xác minh và bật. Giữ secret phía server, dùng loại nhạy cảm trên Vercel nếu có. Prefix `NEXT_PUBLIC_` dành cho giá trị công khai. Model runtime lấy từ `config/ai.json`. [Vercel Environment Variables](https://vercel.com/docs/environment-variables).
4. Sau khi lưu, vào **Deployments → … → Redeploy**. Mở URL của deployment mới và kiểm tra bản build dùng đúng môi trường.
5. Khi sync dùng Supabase Auth, mở **Authentication → URL Configuration**. Đặt **Site URL** là URL production và thêm **Redirect URLs** đúng đường dẫn callback mà app gửi. Thử đăng nhập từ URL HTTPS và kiểm tra quay về app, rồi thử đồng bộ bằng tài khoản QA. [Supabase Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).

## 3. GitHub Actions kiểm tra Supabase mỗi 5 ngày

Supabase có thể tạm dừng Free project ít hoạt động trong 7 ngày. Workflow kiểm tra được kết nối qua một câu SQL nhẹ và giảm khoảng cách giữa các lần kiểm tra; Supabase không công bố bảo đảm rằng lần ping này đủ để duy trì trạng thái active. [Supabase Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing).

### Tạo endpoint kiểm tra tối thiểu

Trong Supabase Dashboard, chọn **SQL Editor → New query**, dán và bấm **Run**. RPC chỉ trả giá trị cố định, chạy dưới vai trò gọi và không cần đọc bảng dữ liệu người học.

```sql
begin;

create or replace function public.envi_healthcheck()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
    select 1;
$$;

revoke all on function public.envi_healthcheck() from public, anon, authenticated;
grant usage on schema public to anon;
grant execute on function public.envi_healthcheck() to anon;

commit;

select public.envi_healthcheck();
```

SQL Editor phải trả `1`. Để kiểm tra từ GitHub, project cần bật Data API và expose schema `public`. Quyền RPC chỉ áp dụng cho hàm này. [Supabase Securing your API](https://supabase.com/docs/guides/api/securing-your-api).

### Tạo workflow và chạy thử

1. Mở GitHub repository → **Settings → Secrets and variables → Actions → Secrets → New repository secret**. Thêm `SUPABASE_URL` và `SUPABASE_PUBLISHABLE_KEY` từ project. Dùng publishable key cho RPC.
2. Vào **Code → Add file → Create new file**, đặt tên `.github/workflows/supabase-health.yml`, dán mẫu sau rồi **Commit changes** vào nhánh mặc định qua quy trình GitHub của repo.

```yaml
name: Supabase health check

on:
  schedule:
    - cron: '17 2 * * *'
  workflow_dispatch:

permissions: {}

jobs:
  ping:
    runs-on: ubuntu-latest
    timeout-minutes: 2
    steps:
      - name: Check Supabase RPC every five UTC days
        shell: bash
        env:
          EVENT_NAME: ${{ github.event_name }}
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_PUBLISHABLE_KEY: ${{ secrets.SUPABASE_PUBLISHABLE_KEY }}
        run: |
          utc_day=$(( $(date -u +%s) / 86400 ))
          if [[ "$EVENT_NAME" == schedule ]] && (( utc_day % 5 != 0 )); then
            echo "Outside the five-day interval"
            exit 0
          fi

          result=$(curl --fail --silent --show-error --max-time 15 \
            --retry 2 --retry-max-time 45 \
            --request POST "${SUPABASE_URL%/}/rest/v1/rpc/envi_healthcheck" \
            --header "apikey: $SUPABASE_PUBLISHABLE_KEY" \
            --header 'Content-Type: application/json' \
            --data '{}')
          [[ "$result" == 1 ]]
          echo "Supabase RPC OK"
```

3. Vào **Actions → Supabase health check → Run workflow**. Mở log và xác nhận có **Supabase RPC OK**. Nếu gặp 401/403, kiểm tra publishable key và quyền RPC. Nếu dashboard báo **Paused**, dùng **Restore project** rồi chạy lại.
4. Cron khởi động mỗi ngày lúc 09:17 giờ Việt Nam. Bước shell chỉ ping khi chỉ số ngày UTC chia hết cho 5, giữ chu kỳ xuyên tháng. Bấm chạy tay để kiểm tra ngay. Xem lịch sử **Actions** nếu thiếu lượt chạy. GitHub có thể trì hoãn lịch và có thể tự tắt lịch của repo công khai sau thời gian repo không hoạt động. [GitHub Actions schedule](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).
