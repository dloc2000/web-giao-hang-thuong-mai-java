import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import { ChatWidget } from "@/components/support/ChatWidget";
import { ToastProvider } from "@/components/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "GiaoHang UI — Thương mại & Giao vận",
  description: "Hệ thống quản lý sản phẩm, giỏ hàng và giao hàng thương mại.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-canvas text-ink antialiased">
        <ToastProvider>
          {children}
          <ChatWidget />
        </ToastProvider>
      </body>
    </html>
  );
}
