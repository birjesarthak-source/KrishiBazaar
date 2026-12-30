-- ============================================================================
-- Migration: Government Retail Price History & Price Synchronization Logs
-- Non-destructive / idempotent. Reuses existing market_prices, price_sources,
-- price_estimates, price_history, and market_sync_locks tables.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.retail_price_history (
    id BIGSERIAL PRIMARY KEY,
    commodity VARCHAR(120) NOT NULL,
    state VARCHAR(80) NOT NULL,
    centre VARCHAR(120) NOT NULL,
    district VARCHAR(80),
    retail_price NUMERIC(12, 2) NOT NULL CHECK (retail_price > 0),
    wholesale_price NUMERIC(12, 2) CHECK (wholesale_price IS NULL OR wholesale_price > 0),
    unit VARCHAR(20) NOT NULL DEFAULT 'kg',
    report_date DATE NOT NULL,
    geographic_scope VARCHAR(20) NOT NULL DEFAULT 'CENTRE'
        CHECK (geographic_scope IN ('CENTRE', 'DISTRICT', 'STATE', 'ALL_INDIA')),
    source_name VARCHAR(120) NOT NULL DEFAULT 'DOCA_PMS_IMPORT',
    source_url VARCHAR(500),
    data_type VARCHAR(30) NOT NULL DEFAULT 'ACTUAL_GOVERNMENT'
        CHECK (data_type IN ('ACTUAL_GOVERNMENT', 'ESTIMATED')),
    validation_status VARCHAR(30) NOT NULL DEFAULT 'VALID',
    retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_retail_price_record
        UNIQUE (commodity, state, centre, report_date, source_name)
);

CREATE INDEX IF NOT EXISTS idx_retail_price_lookup
    ON public.retail_price_history (LOWER(commodity), LOWER(state), report_date DESC);

CREATE INDEX IF NOT EXISTS idx_retail_price_district
    ON public.retail_price_history (LOWER(district), report_date DESC);

CREATE TABLE IF NOT EXISTS public.price_sync_logs (
    id BIGSERIAL PRIMARY KEY,
    source_name VARCHAR(80) NOT NULL,
    trigger_type VARCHAR(40) NOT NULL,
    status VARCHAR(40) NOT NULL,
    records_fetched INTEGER NOT NULL DEFAULT 0,
    records_saved INTEGER NOT NULL DEFAULT 0,
    records_skipped INTEGER NOT NULL DEFAULT 0,
    source_report_date DATE,
    error_message TEXT,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_price_sync_logs_source_started
    ON public.price_sync_logs (source_name, started_at DESC);
