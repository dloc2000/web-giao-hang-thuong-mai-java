import type { Metadata } from "next";
import { PasswordChangeView } from "./PasswordChangeView";

export const metadata: Metadata = {
  title: "Đổi mật khẩu | GiaoHang.vn",
  description: "Giao diện đổi mật khẩu và xác minh OTP cho tài khoản GiaoHang.vn.",
};

export default function ProfileSecurityPage() {
  return <PasswordChangeView />;
}
