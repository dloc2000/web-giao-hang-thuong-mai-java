import { AdminTicketsManager } from "./AdminTicketsManager";

export const metadata = {
  title: "Ticket / Khiếu nại — GIAOHANG.ADMIN",
  description: "Quản lý và xử lý các yêu cầu hỗ trợ gắn với đơn hàng.",
};

export default function AdminTicketsPage() {
  return <AdminTicketsManager />;
}
