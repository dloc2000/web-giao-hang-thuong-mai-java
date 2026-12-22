-- ============================================================================
-- PostgreSQL 17 Schema: Product Management Module
-- Tables: categories, products, product_variants, product_images, inventory_movements
-- ============================================================================

CREATE TABLE IF NOT EXISTS categories (
    id          uuid PRIMARY KEY,
    parent_id   uuid REFERENCES categories(id) ON DELETE SET NULL,
    name        varchar(120) NOT NULL,
    slug        varchar(150) NOT NULL UNIQUE,
    description text,
    image_url   text,
    sort_order  integer NOT NULL DEFAULT 0,
    active      boolean NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories (parent_id);

CREATE TABLE IF NOT EXISTS products (
    id                uuid PRIMARY KEY,
    category_id       uuid NOT NULL REFERENCES categories(id),
    name              varchar(255) NOT NULL,
    slug              varchar(255) NOT NULL UNIQUE,
    short_description text,
    description       text,
    brand             varchar(100),
    status            varchar(30) NOT NULL DEFAULT 'DRAFT'
                      CHECK (status IN ('DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED')),
    rating_avg        numeric(3, 2) NOT NULL DEFAULT 0.00,
    rating_count      integer NOT NULL DEFAULT 0,
    sold_count        integer NOT NULL DEFAULT 0,
    deleted_at        timestamptz,
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category_status
    ON products (category_id, status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_status_created
    ON products (status, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS product_variants (
    id                uuid PRIMARY KEY,
    product_id        uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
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

CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON product_variants (product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_active
    ON product_variants (product_id, active) WHERE active = true;

CREATE TABLE IF NOT EXISTS product_images (
    id          uuid PRIMARY KEY,
    product_id  uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id  uuid REFERENCES product_variants(id) ON DELETE SET NULL,
    image_url   text NOT NULL,
    alt_text    varchar(255),
    is_primary  boolean NOT NULL DEFAULT false,
    sort_order  integer NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON product_images (product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_product_images_variant_id ON product_images (variant_id);

CREATE TABLE IF NOT EXISTS inventory_movements (
    id             uuid PRIMARY KEY,
    variant_id     uuid NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    movement_type  varchar(30) NOT NULL
                   CHECK (movement_type IN ('IMPORT', 'RESERVE', 'RELEASE', 'DEDUCT', 'RETURN', 'ADJUSTMENT')),
    quantity_delta integer NOT NULL,
    stock_after    integer NOT NULL CHECK (stock_after >= 0),
    reference_type varchar(50),
    reference_id   uuid,
    note           text,
    created_by     uuid REFERENCES users(id) ON DELETE SET NULL,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_variant_created
    ON inventory_movements (variant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_reference
    ON inventory_movements (reference_type, reference_id);
