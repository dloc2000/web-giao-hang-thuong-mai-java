import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "GiaoHang Commerce — Quản lý Sản phẩm",
  description: "Hệ thống quản trị sản phẩm, biến thể SKU, danh mục và tồn kho hiện đại",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={plusJakarta.variable}>
      <body className="font-sans min-h-screen">{children}</body>
    </html>
  );
}
