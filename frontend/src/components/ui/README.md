# GiaoHang Base UI Kit (`@/components/ui`)

Bộ base component dùng chung cho toàn bộ `frontend/`, xây dựng bằng **Pure Tailwind CSS v4** (không phụ thuộc thư viện UI bên ngoài) với hệ màu **Forest / Emerald** và hình khối sắc nét (`2px`–`4px`).

## Cách sử dụng

Import mọi component từ một entry point duy nhất:

```tsx
import { Button, Input, Select, Badge, Card, Modal, useToast } from "@/components/ui";
```

## Xem trực tiếp toàn bộ component

Chạy dev server rồi mở `http://localhost:3000/ui-kit`:

```bash
cd frontend
npm install
npm run dev
```

## Design Tokens

Định nghĩa tại [src/app/globals.css](../../app/globals.css) trong block `@theme`:
- Brand scale: `brand-50` → `brand-950` (chủ đạo `brand-600: #0f6b4a`, `brand-700: #0b4d36`)
- Surface / border / text: `canvas`, `surface`, `surface-muted`, `border`, `border-strong`, `ink`, `ink-secondary`, `ink-muted`
- Trạng thái: `success`, `warning`, `danger`, `info` (mỗi loại có biến `-bg` và `-border`)
