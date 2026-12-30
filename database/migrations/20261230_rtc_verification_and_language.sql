-- ============================================================================
-- Migration: RTC Document Verification, History, Admin Comments & Language Prefs
-- Non-destructive. Links cleanly to existing farmers & users tables with RLS.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.rtc_verification (
    id BIGSERIAL PRIMARY KEY,
    farmer_id BIGINT NOT NULL REFERENCES public.farmers(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    document_url VARCHAR(500) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100),
    file_size_bytes BIGINT,
    ocr_raw_text TEXT,
    ocr_extracted_json TEXT,
    farmer_confirmed_json TEXT,
    farmer_name VARCHAR(150),
    father_name VARCHAR(150),
    rtc_number VARCHAR(100),
    survey_number VARCHAR(100),
    hissa_number VARCHAR(60),
    village VARCHAR(120),
    hobli VARCHAR(120),
    taluk VARCHAR(120),
    district VARCHAR(120),
    land_extent VARCHAR(120),
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED')),
    version_no INTEGER NOT NULL DEFAULT 1,
    admin_id BIGINT REFERENCES public.users(id),
    admin_comments TEXT,
    rejection_reason VARCHAR(255),
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    verified_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rtc_verification_farmer
    ON public.rtc_verification (farmer_id, version_no DESC);

CREATE INDEX IF NOT EXISTS idx_rtc_verification_status
    ON public.rtc_verification (status, submitted_at DESC);

CREATE TABLE IF NOT EXISTS public.rtc_verification_history (
    id BIGSERIAL PRIMARY KEY,
    rtc_verification_id BIGINT NOT NULL REFERENCES public.rtc_verification(id) ON DELETE CASCADE,
    farmer_id BIGINT NOT NULL REFERENCES public.farmers(id) ON DELETE CASCADE,
    version_no INTEGER NOT NULL,
    status VARCHAR(30) NOT NULL,
    document_url VARCHAR(500) NOT NULL,
    ocr_extracted_json TEXT,
    farmer_confirmed_json TEXT,
    actor_user_id BIGINT REFERENCES public.users(id),
    actor_role VARCHAR(30) NOT NULL,
    comments TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rtc_history_farmer
    ON public.rtc_verification_history (farmer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.rtc_admin_comments (
    id BIGSERIAL PRIMARY KEY,
    rtc_verification_id BIGINT NOT NULL REFERENCES public.rtc_verification(id) ON DELETE CASCADE,
    admin_user_id BIGINT NOT NULL REFERENCES public.users(id),
    decision VARCHAR(30) NOT NULL,
    reason_code VARCHAR(120),
    comment TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_language_preferences (
    user_id BIGINT PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    preferred_language VARCHAR(10) NOT NULL DEFAULT 'en'
        CHECK (preferred_language IN ('en', 'kn')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security (Supabase clients restricted to own rows; Spring Boot connects as postgres)
ALTER TABLE public.rtc_verification ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rtc_verification_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rtc_admin_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_language_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Farmers read own RTC verification" ON public.rtc_verification;
CREATE POLICY "Farmers read own RTC verification"
    ON public.rtc_verification
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.users u
            WHERE u.id = rtc_verification.user_id
              AND u.supabase_user_id = auth.uid()::text
        )
    );

DROP POLICY IF EXISTS "Users manage own language preference" ON public.user_language_preferences;
CREATE POLICY "Users manage own language preference"
    ON public.user_language_preferences
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.users u
            WHERE u.id = user_language_preferences.user_id
              AND u.supabase_user_id = auth.uid()::text
        )
    );
