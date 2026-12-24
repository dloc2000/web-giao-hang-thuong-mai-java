-- Admin-managed assignment of an order to an active SHIPPER account.
ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS assigned_shipper_id uuid NULL
    REFERENCES public.users(id);

CREATE INDEX IF NOT EXISTS idx_orders_assigned_shipper_status_created
    ON public.orders (assigned_shipper_id, status, created_at DESC);
