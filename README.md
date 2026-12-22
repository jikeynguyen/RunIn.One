# RunIn.One Platform

Nền tảng điều hành doanh nghiệp và AI trợ lý theo quyền, đa đơn vị (Multi-Tenant):
- **Frontend:** Next.js 15 App Router (`apps/workspace-web`, port `3100`)
- **BFF Gateway:** FastAPI (`services/bff-gateway`, port `8100`)
- **MCP Gateway:** Node 22 Cloudflare Code Mode Read-Only Sandbox (`services/mcp-gateway`, port `8200`)
- **Hạ tầng Docker:** PostgreSQL 16 + pgvector (`5439`), Valkey (`6389`), RustFS S3 (`9000`), LiteLLM (`4000`)

## Khởi chạy local

1. Sao chép `.env.example` thành `.env` và điền `JWT_SECRET`, `LITELLM_MASTER_KEY`, `OPENAI_API_KEY`.
2. Khởi chạy backend & hạ tầng:
   ```bash
   cd infra
   docker compose --env-file ../.env up -d --build
   curl -sf http://127.0.0.1:8100/api/v1/health
   ```
3. Khởi chạy giao diện web:
   ```bash
   cd apps/workspace-web
   npm install
   npm run build && npm run start
   ```

## Tài khoản kiểm thử (mật khẩu `RunIn@2026`)
- `minh@thh.vn` — Chuyên viên Kinh doanh (`staff`, THH Holdings)
- `lan@thh.vn` — Trưởng phòng Kinh doanh (`lead`, THH Holdings)
- `dang@thh.vn` — Giám đốc điều hành (`ceo` THH Holdings + `admin` UBND phường Tam Bình)
- `admin@thh.vn` — Quản trị Hệ thống (`admin`, THH Holdings)

## Kiểm thử tự động ($0 OpenAI)
```bash
cd infra
docker compose --env-file ../.env exec -T bff-gateway pytest -q
```

## Checklist triển khai Staging (`72.60.208.224`)
1. Xoay/cấp mới `OPENAI_API_KEY` production trong `.env` (không dùng key tạm).
2. Bật `COOKIE_SECURE=true` và cập nhật `CORS_ORIGINS=https://workspace.runin.one` trong `infra/docker-compose.yml`.
3. Cài đặt cấu hình Nginx từ `infra/nginx/workspace.runin.one.conf` vào `/etc/nginx/sites-available/` và cấp chứng chỉ TLS qua Certbot.
4. Chạy `workspace-web` bằng PM2 trên cổng `3100` và kiểm tra `/api/v1/health` trả toàn bộ `ok`.
