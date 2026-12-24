import { AdminOrdersManager } from "./AdminOrdersManager";

export const metadata = {
  title: "Quản lý đơn hàng — GIAOHANG.ADMIN",
  description: "Theo dõi đơn hàng và lịch sử đặt hàng của người dùng.",
};

export default function AdminOrdersPage() {
  return <AdminOrdersManager />;
}
