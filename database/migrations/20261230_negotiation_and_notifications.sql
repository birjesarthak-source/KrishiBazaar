-- ============================================================================
-- Migration: Negotiation Counteroffers, Expiry, History & Notifications
-- Non-destructive / idempotent. Reuses existing enquiries & orders tables.
-- ============================================================================

ALTER TABLE public.enquiries
    ADD COLUMN IF NOT EXISTS counter_price_per_unit NUMERIC(12, 2),
    ADD COLUMN IF NOT EXISTS last_actor_role VARCHAR(20),
    ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS public.negotiation_events (
    id BIGSERIAL PRIMARY KEY,
    enquiry_id BIGINT NOT NULL REFERENCES public.enquiries(id) ON DELETE CASCADE,
    actor_user_id BIGINT NOT NULL REFERENCES public.users(id),
    actor_role VARCHAR(20) NOT NULL,
    action VARCHAR(30) NOT NULL,
    offered_price_per_unit NUMERIC(12, 2),
    quantity NUMERIC(12, 2),
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_negotiation_events_enquiry
    ON public.negotiation_events (enquiry_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    type VARCHAR(40) NOT NULL,
    title VARCHAR(160) NOT NULL,
    message TEXT NOT NULL,
    reference_id BIGINT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
    ON public.notifications (user_id, is_read, created_at DESC);
