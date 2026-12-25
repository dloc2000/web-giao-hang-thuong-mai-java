import type { Metadata } from "next";
import { ChatWidget } from "@/components/support/ChatWidget";
import { NoelBackdrop } from "@/components/theme/NoelBackdrop";
import { ToastProvider } from "@/components/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "GiaoHang UI — Thương mại & Giao vận",
  description: "Hệ thống quản lý sản phẩm, giỏ hàng và giao hàng thương mại.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-canvas text-ink antialiased overflow-x-hidden">
        <NoelBackdrop />
        <ToastProvider>
          <div className="relative z-10 min-h-screen">{children}</div>
          <ChatWidget />
        </ToastProvider>
      </body>
    </html>
  );
}
