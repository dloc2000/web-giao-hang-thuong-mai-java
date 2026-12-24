CREATE TABLE IF NOT EXISTS public.delivery_addresses (
    id              uuid PRIMARY KEY,
    user_id         uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    label           varchar(50) NOT NULL,
    recipient_name  varchar(100) NOT NULL,
    recipient_phone varchar(20) NOT NULL,
    province        varchar(100) NOT NULL,
    district        varchar(100),
    ward            varchar(100) NOT NULL,
    street_address  varchar(255) NOT NULL,
    is_default      boolean NOT NULL DEFAULT false,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_delivery_addresses_user_id
    ON public.delivery_addresses (user_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_delivery_addresses_one_default_per_user
    ON public.delivery_addresses (user_id)
    WHERE is_default = true;

ALTER TABLE public.delivery_addresses
    ALTER COLUMN district DROP NOT NULL;
