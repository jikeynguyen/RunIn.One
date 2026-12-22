import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Inter } from "next/font/google";
import "./globals.css";

const be = Be_Vietnam_Pro({ subsets: ["vietnamese", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-be-vietnam", display: "swap" });
const inter = Inter({ subsets: ["vietnamese", "latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "RunIn.One · Không gian làm việc",
  description: "Không gian làm việc doanh nghiệp RunIn.One",
  icons: { icon: "/logo-icon.jpg" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${be.variable} ${inter.variable}`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
