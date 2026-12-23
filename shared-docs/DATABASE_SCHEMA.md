# Supabase Database Schema Documentation

Source of truth: [supabase_schema.sql](file:///d:/KrishiBazaar/database/supabase_schema.sql)

- **Engine**: PostgreSQL 17 (Supabase)
- **Access Pattern**: Spring Boot connects via JDBC (`Session Pooler`, port `5432`, `sslmode=require`).
- **Security**: Row Level Security (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) is enabled on all 14 `public.*` tables so PostgREST anon access stays locked down while Spring Boot mediates all access.

## Tables & Relationships

| # | Table | Primary Key | Foreign Keys | Key Constraints / Notes |
|---|---|---|---|---|
| 1 | `public.users` | `id` | — | `mobile_number` UNIQUE, `email` UNIQUE, `role IN ('FARMER', 'CUSTOMER')` |
| 2 | `public.farmers` | `id` | `user_id` → `users(id)` | `user_id` UNIQUE (1:1 with `users`) |
| 3 | `public.customers` | `id` | `user_id` → `users(id)` | `user_id` UNIQUE (1:1 with `users`) |
| 4 | `public.farmer_documents` | `id` | `farmer_id` → `farmers(id)` | KYC / land documents |
| 5 | `public.crop_categories` | `id` | — | `name` UNIQUE |
| 6 | `public.crop_listings` | `id` | `farmer_id` → `farmers(id)`, `category_id` → `crop_categories(id)` | `status` defaults to `'AVAILABLE'` |
| 7 | `public.crop_media` | `id` | `crop_listing_id` → `crop_listings(id)` | `media_type` (`IMAGE`/`VIDEO`), `is_primary` |
| 8 | `public.enquiries` | `id` | `customer_id` → `customers(id)`, `farmer_id` → `farmers(id)`, `crop_listing_id` → `crop_listings(id)` | `status` defaults to `'PENDING'` |
| 9 | `public.orders` | `id` | `customer_id` → `customers(id)`, `farmer_id` → `farmers(id)` | `status` defaults to `'PENDING'` |
| 10 | `public.order_items` | `id` | `order_id` → `orders(id)`, `crop_listing_id` → `crop_listings(id)` | Line items per order |
| 11 | `public.market_prices` | `id` | — | Mandi prices (AGMARKNET or demo fallback) |
| 12 | `public.crop_demand` | `id` | — | Search/enquiry/order demand metrics |
| 13 | `public.favourites` | `id` | `customer_id` → `customers(id)`, `crop_listing_id` → `crop_listings(id)` | `UNIQUE (customer_id, crop_listing_id)` |
| 14 | `public.voice_command_logs` | `id` | `user_id` → `users(id)` (nullable) | Text-only voice intent logs |
