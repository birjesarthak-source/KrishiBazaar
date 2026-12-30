-- ============================================================================
-- Migration: Add Grade & Historical Performance Indexes to `public.market_prices`
-- Non-destructive / preserves all existing historical market price records.
-- ============================================================================

ALTER TABLE public.market_prices
    ADD COLUMN IF NOT EXISTS grade VARCHAR(60);

CREATE INDEX IF NOT EXISTS idx_market_prices_state_crop_date
    ON public.market_prices (LOWER(state), LOWER(crop_name), price_date DESC);

CREATE INDEX IF NOT EXISTS idx_market_prices_date
    ON public.market_prices (price_date DESC);
