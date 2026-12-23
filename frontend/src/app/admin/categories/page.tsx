import { CategoriesManager } from "./CategoriesManager";

export const metadata = {
  title: "Quản lý danh mục — GiaoHang",
  description: "Thêm, sửa, ẩn và tìm kiếm danh mục sản phẩm.",
};

export default function CategoriesPage() {
  return <CategoriesManager />;
}
