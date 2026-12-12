# RunIn.One

**AI for Business Operations** — Nền tảng điều phối AI hợp nhất 6 phần mềm doanh nghiệp hiện hữu (MISA AMIS, eShop, Zalo OA, Zalo cá nhân, Cổng Đấu thầu, OneOffice HRM) trên nền tảng NocoBase & MCP.

## Chạy phát triển cục bộ

```bash
npm install
npm run dev
```

## Build & chạy Production với PM2

```bash
npm ci
npm run build
pm2 start ecosystem.config.cjs
pm2 save
```

Mặc định ứng dụng lắng nghe tại `127.0.0.1:4173` để Nginx reverse proxy ra cổng `80/443`.
