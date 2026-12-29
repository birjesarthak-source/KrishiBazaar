-- ============================================================================
-- Migration: Add Supabase Auth Email OTP Linking to `public.users`
-- Run this in Supabase Dashboard -> SQL Editor (idempotent / safe to re-run).
-- NOTE: OTP codes are NEVER stored in PostgreSQL — Supabase Auth is the
--       single source of truth for Email OTP generation & verification.
-- ============================================================================

ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS supabase_user_id VARCHAR(64),
    ADD COLUMN IF NOT EXISTS email_verified BOOLEAN,
    ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;

ALTER TABLE public.users
    ALTER COLUMN email_verified SET DEFAULT FALSE;

UPDATE public.users
SET email_verified = FALSE
WHERE email_verified IS NULL;

ALTER TABLE public.users
    ALTER COLUMN email_verified SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'users_supabase_user_id_key'
          AND conrelid = 'public.users'::regclass
    ) THEN
        ALTER TABLE public.users
            ADD CONSTRAINT users_supabase_user_id_key UNIQUE (supabase_user_id);
    END IF;
END $$;

-- Allow mobile_number to be optional for Email OTP registrations
ALTER TABLE public.users
    ALTER COLUMN mobile_number DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_users_supabase_uid ON public.users(supabase_user_id);
CREATE INDEX IF NOT EXISTS idx_users_email_lower ON public.users(LOWER(email));

-- Ensure users can never hold unauthorized roles
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'users_role_check'
    ) THEN
        ALTER TABLE public.users
            ADD CONSTRAINT users_role_check CHECK (role IN ('FARMER', 'CUSTOMER'));
    END IF;
END $$;

-- Row Level Security (RLS) policies:
-- Backend JDBC connects as postgres/service role; authenticated Supabase clients may only read
-- their own profile row and NEVER escalate their own role to ADMIN.
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
CREATE POLICY "Users can view own profile"
    ON public.users
    FOR SELECT
    TO authenticated
    USING (supabase_user_id = auth.uid()::text);

DROP POLICY IF EXISTS "Users cannot escalate role" ON public.users;
CREATE POLICY "Users cannot escalate role"
    ON public.users
    FOR UPDATE
    TO authenticated
    USING (supabase_user_id = auth.uid()::text)
    WITH CHECK (
        supabase_user_id = auth.uid()::text
        AND role = (SELECT u.role FROM public.users u WHERE u.supabase_user_id = auth.uid()::text)
    );
