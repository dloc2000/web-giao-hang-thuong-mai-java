import type { Metadata } from "next";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Đăng nhập | GiaoHang.vn",
  description: "Đăng nhập để mua sắm và theo dõi đơn hàng tại GiaoHang.vn.",
};

export default function LoginPage() {
  return <LoginForm />;
}
