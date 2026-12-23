-- ============================================================================
-- Supabase PostgreSQL 17 Full Schema — Web Giao Hàng Thương Mại
-- Khớp 100% với các JPA Entities hiện có (users, product, cart, order)
-- ============================================================================

-- 1. USERS
CREATE TABLE IF NOT EXISTS public.users (
    id          uuid PRIMARY KEY,
    full_name   varchar(100) NOT NULL,
    email       varchar(150) NOT NULL UNIQUE,
    password    varchar(255) NOT NULL,
    phone       varchar(20),
    role        varchar(30) NOT NULL DEFAULT 'CUSTOMER'
                CHECK (role IN ('CUSTOMER', 'SHIPPER', 'ADMIN')),
    active      boolean NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

-- 2. CATEGORIES
CREATE TABLE IF NOT EXISTS public.categories (
    id          uuid PRIMARY KEY,
    name        varchar(120) NOT NULL,
    slug        varchar(150) NOT NULL UNIQUE,
    description varchar(500),
    active      boolean NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

-- 3. PRODUCTS
CREATE TABLE IF NOT EXISTS public.products (
    id                uuid PRIMARY KEY,
    category_id       uuid NOT NULL REFERENCES public.categories(id),
    name              varchar(200) NOT NULL,
    slug              varchar(220) NOT NULL UNIQUE,
    sku               varchar(64) NOT NULL UNIQUE,
    brand             varchar(100),
    short_description varchar(500),
    description       text,
    price             numeric(15, 2) NOT NULL CHECK (price > 0),
    stock_quantity    integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    weight_grams      integer NOT NULL DEFAULT 200 CHECK (weight_grams > 0),
    image_url         varchar(500),
    active            boolean NOT NULL DEFAULT true,
    version           bigint NOT NULL DEFAULT 0,
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category_active ON public.products (category_id, active);

-- 4. PRODUCT VARIANTS (SKU)
CREATE TABLE IF NOT EXISTS public.product_variants (
    id                uuid PRIMARY KEY,
    product_id        uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    sku               varchar(80) NOT NULL UNIQUE,
    name              varchar(150) NOT NULL,
    attributes        jsonb NOT NULL DEFAULT '{}'::jsonb,
    price             numeric(15, 2) NOT NULL CHECK (price >= 0),
    compare_at_price  numeric(15, 2) CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
    stock_quantity    integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    reserved_quantity integer NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
    weight_grams      integer NOT NULL DEFAULT 200 CHECK (weight_grams > 0),
    length_cm         numeric(8, 2),
    width_cm          numeric(8, 2),
    height_cm         numeric(8, 2),
    active            boolean NOT NULL DEFAULT true,
    version           bigint NOT NULL DEFAULT 0,
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT chk_variant_reserved_le_stock CHECK (reserved_quantity <= stock_quantity)
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON public.product_variants (product_id);

-- 5. PRODUCT IMAGES
CREATE TABLE IF NOT EXISTS public.product_images (
    id          uuid PRIMARY KEY,
    product_id  uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    variant_id  uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
    image_url   text NOT NULL,
    alt_text    varchar(255),
    is_primary  boolean NOT NULL DEFAULT false,
    sort_order  integer NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images (product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_product_images_variant_id ON public.product_images (variant_id);

-- 6. INVENTORY MOVEMENTS
CREATE TABLE IF NOT EXISTS public.inventory_movements (
    id             uuid PRIMARY KEY,
    product_id     uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    variant_id     uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
    movement_type  varchar(30) NOT NULL
                   CHECK (movement_type IN ('IMPORT', 'RESERVE', 'RELEASE', 'DEDUCT', 'RETURN', 'ADJUSTMENT')),
    quantity_delta integer NOT NULL,
    stock_after    integer NOT NULL CHECK (stock_after >= 0),
    reference_type varchar(50),
    reference_id   uuid,
    note           text,
    created_by     uuid REFERENCES public.users(id) ON DELETE SET NULL,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_product_created
    ON public.inventory_movements (product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_variant_created
    ON public.inventory_movements (variant_id, created_at DESC);

-- 7. CARTS & CART ITEMS
CREATE TABLE IF NOT EXISTS public.carts (
    id          uuid PRIMARY KEY,
    user_id     uuid NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cart_items (
    id          uuid PRIMARY KEY,
    cart_id     uuid NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
    product_id  uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    quantity    integer NOT NULL CHECK (quantity > 0),
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT uk_cart_product UNIQUE (cart_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart_id ON public.cart_items (cart_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_product_id ON public.cart_items (product_id);

-- 8. ORDERS & ORDER ITEMS
CREATE TABLE IF NOT EXISTS public.orders (
    id               uuid PRIMARY KEY,
    order_code       varchar(32) NOT NULL UNIQUE,
    user_id          uuid NOT NULL REFERENCES public.users(id),
    status           varchar(20) NOT NULL DEFAULT 'PENDING'
                     CHECK (status IN ('PENDING', 'PROCESSING', 'SHIPPING', 'DELIVERED', 'CANCELLED', 'ON_HOLD', 'RETURNED')),
    subtotal_amount  numeric(15, 2) NOT NULL CHECK (subtotal_amount >= 0),
    shipping_fee     numeric(15, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
    total_amount     numeric(15, 2) NOT NULL CHECK (total_amount >= 0),
    recipient_name   varchar(120) NOT NULL,
    recipient_phone  varchar(20) NOT NULL,
    shipping_address varchar(500) NOT NULL,
    note             varchar(500),
    created_at       timestamptz NOT NULL DEFAULT now(),
    updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_created ON public.orders (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.order_items (
    id           uuid PRIMARY KEY,
    order_id     uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id   uuid NOT NULL REFERENCES public.products(id),
    product_name varchar(200) NOT NULL,
    product_sku  varchar(64) NOT NULL,
    unit_price   numeric(15, 2) NOT NULL CHECK (unit_price >= 0),
    quantity     integer NOT NULL CHECK (quantity > 0),
    line_total   numeric(15, 2) NOT NULL CHECK (line_total >= 0),
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON public.order_items (product_id);

-- ============================================================================
-- Supabase Security Best Practice:
-- Bật RLS trên tất cả bảng trong schema public để chặn truy cập trái phép qua
-- PostgREST Data API (anon/authenticated). Spring Boot kết nối trực tiếp qua
-- role postgres nên vẫn thao tác bình thường.
-- ============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
