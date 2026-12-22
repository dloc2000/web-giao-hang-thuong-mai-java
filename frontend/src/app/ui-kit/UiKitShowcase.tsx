"use client";

import { useState } from "react";
import { Bell, PackageOpen, Plus, Search, Trash2, Truck } from "lucide-react";
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  useToast,
} from "@/components/ui";
import { formatCurrencyVND } from "@/lib/format";

const BRAND_SWATCHES = [
  { token: "brand-50", hex: "#effaf4", light: true },
  { token: "brand-100", hex: "#d7f2e3", light: true },
  { token: "brand-200", hex: "#b2e5ca", light: true },
  { token: "brand-300", hex: "#7dd1a7", light: true },
  { token: "brand-400", hex: "#42b57f", light: false },
  { token: "brand-500", hex: "#1b945e", light: false },
  { token: "brand-600", hex: "#0f6b4a", light: false },
  { token: "brand-700", hex: "#0b4d36", light: false },
  { token: "brand-800", hex: "#093d2b", light: false },
  { token: "brand-900", hex: "#073123", light: false },
  { token: "brand-950", hex: "#041d15", light: false },
];

const SAMPLE_PRODUCTS = [
  {
    sku: "IP16-CASE",
    name: "Ốp lưng chống sốc iPhone 16",
    category: "Phụ kiện điện thoại",
    price: 199000,
    stock: 48,
    status: "success" as const,
    statusLabel: "Đang bán",
  },
  {
    sku: "CHG-65W",
    name: "Củ sạc nhanh GaN 65W",
    category: "Thiết bị sạc",
    price: 590000,
    stock: 5,
    status: "warning" as const,
    statusLabel: "Sắp hết hàng",
  },
  {
    sku: "CAB-USBC",
    name: "Cáp bọc dù USB-C 2m",
    category: "Phụ kiện điện thoại",
    price: 129000,
    stock: 0,
    status: "danger" as const,
    statusLabel: "Tạm ngưng",
  },
];

export function UiKitShowcase() {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [showAlert, setShowAlert] = useState(true);
  const [inStockOnly, setInStockOnly] = useState(true);

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-xs bg-brand-700 text-white">
              <Truck className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-bold tracking-[-0.02em] text-ink">
              GIAOHANG<span className="text-brand-600">.UI</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Bell className="h-3.5 w-3.5" />}
              onClick={() =>
                toast.push({
                  variant: "success",
                  title: "Đã thêm vào giỏ hàng",
                  description: "Củ sạc nhanh GaN 65W × 1",
                })
              }
            >
              Thử Toast
            </Button>
            <Button
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => setModalOpen(true)}
            >
              Mở Modal
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
        <div className="space-y-3 border-b border-border pb-6">
          <Breadcrumb
            items={[
              { label: "Trang chủ", href: "/" },
              { label: "UI Kit" },
            ]}
          />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-[-0.025em] text-ink">
                Forest / Emerald UI Kit
              </h1>
              <p className="mt-1 text-sm text-ink-secondary">
                Pure Tailwind CSS v4 · Sharp geometry (2–4px) · Import từ{" "}
                <code className="font-mono text-xs text-brand-700">@/components/ui</code>
              </p>
            </div>
            <Badge variant="brand" dot>
              v1.0 · Ready to share
            </Badge>
          </div>
        </div>

        {/* Color Tokens */}
        <section id="tokens" className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">1. Bảng màu thương hiệu (Brand Tokens)</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11">
            {BRAND_SWATCHES.map((swatch) => (
              <div
                key={swatch.token}
                className="overflow-hidden rounded-sm border border-border bg-surface"
              >
                <div
                  className="h-14 w-full"
                  style={{ backgroundColor: swatch.hex }}
                  aria-label={`${swatch.token} ${swatch.hex}`}
                />
                <div className="px-2 py-1.5">
                  <p className="font-mono text-[10px] font-semibold text-ink">
                    {swatch.token.replace("brand-", "")}
                  </p>
                  <p className="font-mono text-[10px] text-ink-muted uppercase">{swatch.hex}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Buttons & Badges */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">2. Button &amp; Badge</h2>
          <Card>
            <CardContent className="space-y-6">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-[0.05em] text-ink-muted">
                  Variants
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button variant="primary">Primary</Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="danger" leftIcon={<Trash2 className="h-4 w-4" />}>
                    Xóa sản phẩm
                  </Button>
                  <Button loading>Đang lưu...</Button>
                  <Button disabled>Disabled</Button>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-border pt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.05em] text-ink-muted">
                  Sizes
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button size="sm">Nhỏ (sm)</Button>
                  <Button size="md">Mặc định (md)</Button>
                  <Button size="lg">Lớn (lg)</Button>
                  <Button size="icon" variant="outline" aria-label="Tìm kiếm">
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-border pt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.05em] text-ink-muted">
                  Status Badges
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="brand" dot>
                    PROCESSING
                  </Badge>
                  <Badge variant="info" dot>
                    SHIPPING
                  </Badge>
                  <Badge variant="success" dot>
                    DELIVERED
                  </Badge>
                  <Badge variant="warning" dot>
                    PENDING
                  </Badge>
                  <Badge variant="danger" dot>
                    CANCELLED
                  </Badge>
                  <Badge variant="neutral">DRAFT</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Form Controls */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">3. Form Controls</h2>
          <Card accent>
            <CardHeader>
              <CardTitle>Tạo / chỉnh sửa sản phẩm</CardTitle>
              <CardDescription>
                Minh họa Input, Select, Textarea, Checkbox dùng chung cho CRUD Admin.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input
                  label="Tên sản phẩm"
                  placeholder="Ví dụ: Củ sạc nhanh GaN 65W"
                  required
                  helperText="Slug sẽ tự động tạo từ tên nếu bỏ trống."
                />
                <Input
                  label="Mã SKU"
                  placeholder="CHG-65W"
                  required
                  className="font-mono uppercase"
                  error="Mã SKU này đã tồn tại trên hệ thống"
                />
                <Input
                  label="Tìm kiếm nhanh"
                  placeholder="Nhập tên hoặc mã SKU..."
                  leftIcon={<Search className="h-4 w-4" />}
                />
                <Select
                  label="Danh mục"
                  placeholder="Chọn danh mục sản phẩm"
                  defaultValue="accessories"
                  options={[
                    { label: "Phụ kiện điện thoại", value: "accessories" },
                    { label: "Thiết bị sạc", value: "chargers" },
                    { label: "Tai nghe & âm thanh", value: "audio" },
                  ]}
                />
              </div>

              <Textarea
                label="Mô tả sản phẩm"
                placeholder="Nhập thông số kỹ thuật, bảo hành..."
                rows={3}
              />

              <Checkbox
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                label="Hiển thị sản phẩm ngay sau khi tạo"
                description="Bỏ chọn để lưu nháp (active = false)."
              />
            </CardContent>
            <CardFooter>
              <span className="text-xs text-ink-muted">Các trường * là bắt buộc</span>
              <div className="flex gap-2">
                <Button variant="outline">Hủy</Button>
                <Button
                  onClick={() =>
                    toast.push({
                      variant: "success",
                      title: "Đã lưu bản nháp",
                      description: "Form hợp lệ và sẵn sàng gọi API POST /api/v1/products.",
                    })
                  }
                >
                  Lưu sản phẩm
                </Button>
              </div>
            </CardFooter>
          </Card>
        </section>

        {/* Alerts & Toast triggers */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">4. Alert &amp; Toast</h2>
          <div className="space-y-2.5">
            {showAlert && (
              <Alert variant="success" title="Cập nhật tồn kho thành công" onClose={() => setShowAlert(false)}>
                Số lượng sản phẩm IP16-CASE đã được đồng bộ với cơ sở dữ liệu.
              </Alert>
            )}
            <Alert variant="warning" title="Sắp hết hàng">
              Có 1 sản phẩm dưới ngưỡng tồn kho an toàn (dưới 10 đơn vị).
            </Alert>
            <Alert variant="danger" title="Không thể ẩn danh mục">
              Danh mục đang chứa sản phẩm hoạt động (CATEGORY_HAS_PRODUCTS).
            </Alert>
            <Alert variant="info">
              Bấm các nút bên dưới để kiểm tra thông báo nổi (Toast) ở góc dưới bên phải.
            </Alert>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast.push({ variant: "success", title: "Thành công!" })}
              >
                Toast Success
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  toast.push({
                    variant: "error",
                    title: "Lỗi kết nối",
                    description: "Không thể gọi tới backend /api/v1/products.",
                  })
                }
              >
                Toast Error
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast.push({ variant: "warning", title: "Cảnh báo tồn kho thấp" })}
              >
                Toast Warning
              </Button>
            </div>
          </div>
        </section>

        {/* Table & Pagination */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">5. Table &amp; Pagination</h2>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead className="text-right">Đơn giá</TableHead>
                  <TableHead className="text-right">Tồn kho</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {SAMPLE_PRODUCTS.map((item) => (
                  <TableRow key={item.sku}>
                    <TableCell className="font-mono text-xs text-brand-700 font-medium">
                      {item.sku}
                    </TableCell>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="text-ink-secondary">{item.category}</TableCell>
                    <TableCell className="text-right font-mono">
                      {formatCurrencyVND(item.price)}
                    </TableCell>
                    <TableCell className="text-right font-mono">{item.stock}</TableCell>
                    <TableCell>
                      <Badge variant={item.status} dot>
                        {item.statusLabel}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Pagination page={page} totalPages={5} totalElements={92} onPageChange={setPage} />
        </section>

        {/* Skeleton & EmptyState */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">6. Skeleton &amp; EmptyState</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Đang tải dữ liệu (Skeleton)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <div className="flex gap-2 pt-2">
                  <Skeleton className="h-9 w-24" />
                  <Skeleton className="h-9 w-20" />
                </div>
              </CardContent>
            </Card>

            <EmptyState
              icon={<PackageOpen className="h-5 w-5" aria-hidden="true" />}
              title="Giỏ hàng của bạn đang trống"
              description="Khám phá danh mục sản phẩm và thêm mặt hàng đầu tiên vào giỏ."
              action={<Button size="sm">Xem sản phẩm</Button>}
            />
          </div>
        </section>
      </main>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Xác nhận ẩn sản phẩm"
        description="Sản phẩm sẽ được chuyển sang trạng thái active = false (soft delete)."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setModalOpen(false);
                toast.push({
                  variant: "warning",
                  title: "Đã ẩn sản phẩm",
                  description: "Dữ liệu đơn hàng cũ vẫn được bảo toàn.",
                });
              }}
            >
              Xác nhận ẩn
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-secondary leading-6">
          Bạn có chắc chắn muốn ẩn sản phẩm{" "}
          <span className="font-semibold text-ink">Cáp bọc dù USB-C 2m</span> (
          <code className="font-mono text-xs text-brand-700">CAB-USBC</code>) khỏi cửa hàng?
        </p>
      </Modal>
    </div>
  );
}
