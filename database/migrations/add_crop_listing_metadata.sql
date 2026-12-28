-- Migration: Add extended crop listing metadata & demo listing flag
-- Matches live Supabase migration 20261228123634 on project nxrvcyxvhyylrvcddnfg

ALTER TABLE public.crop_listings
    ADD COLUMN IF NOT EXISTS quality_grade VARCHAR(30) DEFAULT 'Grade A',
    ADD COLUMN IF NOT EXISTS packaging_type VARCHAR(40) NULL,
    ADD COLUMN IF NOT EXISTS min_order_qty NUMERIC(12, 2) NULL,
    ADD COLUMN IF NOT EXISTS shelf_life_days INTEGER NULL,
    ADD COLUMN IF NOT EXISTS moisture_percent NUMERIC(5, 2) NULL,
    ADD COLUMN IF NOT EXISTS is_demo_listing BOOLEAN NOT NULL DEFAULT FALSE;
