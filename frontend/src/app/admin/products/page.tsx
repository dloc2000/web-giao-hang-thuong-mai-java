import { ProductsManager } from "./ProductsManager";

export const metadata = {
  title: "Quản lý sản phẩm — GiaoHang",
  description: "Tìm kiếm, lọc, thêm, sửa và ẩn sản phẩm kết nối API backend Java.",
};

export default function ProductsPage() {
  return <ProductsManager />;
}
