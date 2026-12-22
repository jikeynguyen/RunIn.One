import type { NextConfig } from "next";

const BFF = process.env.BFF_INTERNAL_URL || "http://127.0.0.1:8100";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${BFF}/api/v1/:path*` }];
  },
};

export default nextConfig;
