# EnVi Speak

- **Mục tiêu:** Luyện nói tiếng Anh hướng tới B2; local-first PWA cho web và mobile.
- **Trạng thái:** P0 hoàn thành; P1 tiếp theo. Chưa có app học hoàn chỉnh.

## Thiết lập local

Trong PowerShell tại thư mục repo, nếu chưa có `.env.local`:

```powershell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Điền `GROQ_API_KEY`, `GEMINI_API_KEY` và `OPENROUTER_API_KEY` trong `.env.local`. Không chia sẻ file này và không commit file này. Các model mặc định được pin trong `.env.example` và `config/ai.json`.

Trang thử mic P0:

```powershell
python -m http.server 3000
```

Mở `http://localhost:3000/dev/mic-test/`.

Probe hạn mức AI (Node.js 18+):

```powershell
node .\scripts\measure-ai-limits.mjs
```

## Quy tắc phase

Đọc toàn bộ [`docs/MASTER_PROMPT.md`](docs/MASTER_PROMPT.md) trước khi bắt đầu bất kỳ phase nào; chỉ thực hiện phase được giao.

## Cấu trúc

- `docs/` — Master Prompt, báo cáo P0 và screenshot kiểm thử.
- `dev/mic-test/` — trang thử mic tạm thời của P0.
- `scripts/` — công cụ probe hạn mức AI.
- `config/` — cấu hình model AI đã pin.
