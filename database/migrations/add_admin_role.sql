-- Allow the existing backend's ADMIN role in Supabase/PostgreSQL.
ALTER TABLE public.users
    DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE public.users
    ADD CONSTRAINT users_role_check
    CHECK (role IN ('FARMER', 'CUSTOMER', 'ADMIN'));

-- Seed the demo administrator used by the login page.
INSERT INTO public.users (
    full_name,
    mobile_number,
    email,
    password_hash,
    role,
    is_active,
    created_at,
    updated_at
)
VALUES (
    'KrishiBazaar Admin',
    '9000000000',
    'admin@krishibazaar.in',
    '$2a$10$iteNFhoAtZpF0nnuiI83he0IWc8ZIps0eVyQl5fnqsZbT6PNSUwG2',
    'ADMIN',
    TRUE,
    NOW(),
    NOW()
)
ON CONFLICT (mobile_number) DO UPDATE
SET email = EXCLUDED.email,
    password_hash = EXCLUDED.password_hash,
    role = EXCLUDED.role,
    is_active = TRUE,
    full_name = EXCLUDED.full_name,
    updated_at = NOW();
