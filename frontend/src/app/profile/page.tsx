import type { Metadata } from "next";
import { ProfileView } from "./ProfileView";

export const metadata: Metadata = {
  title: "Hồ sơ tài khoản | GiaoHang.vn",
  description: "Xem thông tin hồ sơ tài khoản GiaoHang.vn.",
};

export default function ProfilePage() {
  return <ProfileView />;
}
