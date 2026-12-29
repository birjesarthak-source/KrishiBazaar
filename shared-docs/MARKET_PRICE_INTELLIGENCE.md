# Market price intelligence

KrishiBazaar keeps AGMARKNET through the official data.gov.in resource as the active provider. The backend paginates the feed, validates modal prices, preserves source metadata, and deduplicates observations by crop, market, and reporting date.

## Source availability

| Source | Status | Access decision |
| --- | --- | --- |
| AGMARKNET / data.gov.in | Active when `DATAGOV_API_KEY` is set | Official API integration in `DataGovMandiService` |
| e-NAM | Unavailable | Official dashboard trade-data/market-price URLs returned 404 during feasibility check; no permitted official API verified |
| CEDA | Unavailable | Public historical Agri-Market Data dashboard visible, but no permitted API/download method verified |

e-NAM and CEDA are represented in `price_sources` as unavailable. Their observations are never fabricated or counted as independent confirmation.

## APIs

- `GET /api/analytics/market/prices` returns normalized estimates and source status.
- `GET /api/analytics/market/prices/estimates` returns representative prices with confidence, observation count, source count, reporting date, and calculation method.
- `GET /api/analytics/market/prices/compare` compares available markets for a commodity and state.
- `GET /api/analytics/market/prices/history?commodity=Tomato` returns persisted estimate history.
- `GET /api/analytics/market/prices/sources` returns provider health and access status.
- `GET /api/analytics/market/prices/predictions?commodity=Tomato&horizonDays=7` returns a baseline prediction only when at least seven validated history points exist.
- `POST /api/market/prices/sync` runs an authorized sync and persists estimates and history.

## Aggregation

Rows are filtered for valid positive quintal prices, grouped by commodity, market, and state, and deduplicated by source identity. A weighted median is used for the representative value. Confidence combines freshness, observation count, and independent source count. A single-source observation is labelled as reported and remains visibly distinct from a calculated estimate.

## Configuration

- `DATAGOV_API_KEY` enables AGMARKNET.
- `MANDI_SCHEDULED_SYNC_ENABLED=true` enables the daily scheduled sync.
- `MANDI_SYNC_CRON` controls the Spring cron expression and defaults to `0 15 6 * * *`.
- Apply `database/migrations/20261229_multi_source_market_intelligence.sql` to an existing Supabase PostgreSQL database before deploying with `JPA_DDL_AUTO=none`.
