# Supabase Email OTP Setup & Deployment Guide (KrishiBazaar)

## 1. Database Migration
Run [`database/migrations/add_supabase_email_otp.sql`](../database/migrations/add_supabase_email_otp.sql) in **Supabase Dashboard → SQL Editor**.

What it adds:
- `public.users.supabase_user_id` (`VARCHAR(64) UNIQUE`) — stores the Supabase Auth UUID (`auth.users.id`)
- `public.users.email_verified` (`BOOLEAN NOT NULL DEFAULT FALSE`)
- `public.users.email_verified_at` (`TIMESTAMPTZ`)
- Makes `mobile_number` optional (`DROP NOT NULL`) for email-OTP signups
- Row Level Security (RLS) policies preventing users from escalating their own role to `ADMIN`
- **Zero OTP codes** are stored in PostgreSQL — Supabase Auth is the single source of truth.

## 2. Enable Email OTP Authentication in Supabase
1. Go to **Supabase Dashboard → Authentication → Providers → Email**.
2. Enable **Email**.
3. Enable **Confirm email** (so unverified accounts are restricted until verified).
4. Set **Secure email change** ON (recommended).
5. Save changes.

## 3. Configure the Branded Email OTP Template
1. Go to **Supabase Dashboard → Authentication → Email Templates**.
2. Update both **Confirm signup** and **Magic Link** templates (Supabase sends the *Magic Link* template for `signInWithOtp` and *Confirm signup* for `resend({ type: 'signup' })`):
   - **Subject**: `Verify your KrishiBazaar account`
   - **Body**: Paste the full HTML from [`docs/supabase-email-otp-template.html`](./supabase-email-otp-template.html) (uses `{{ .Token }}` to display the 6-digit OTP code).
3. Save both templates.

## 4. Configure Custom SMTP Provider (Required for Real Users)
Supabase's built-in email sender has very low hourly limits (for development only).
1. Go to **Supabase Dashboard → Authentication → SMTP Settings**.
2. Enable **Custom SMTP** and enter your provider details (e.g., Resend, Brevo, SendGrid, Postmark, or Amazon SES):
   - Sender email (e.g., `noreply@yourdomain.com`)
   - Sender name: `KrishiBazaar`
   - SMTP Host, Port (`587` or `465`), Username, Password
3. Verify SPF/DKIM DNS records on your sending domain so OTP emails reach the inbox (not spam).

## 5. Set OTP Expiry & Rate Limits
1. Go to **Supabase Dashboard → Authentication → Rate Limits**:
   - **Email OTP expiry**: Set to `600` seconds (10 minutes) or `300` seconds (5 minutes) under **Auth → Email / OTP Expiration**.
   - Keep **Email rate limit** enabled to prevent spam and brute-force abuse.
   - The frontend also enforces a **60-second resend countdown** and a cap of **5 resend attempts** per session.

## 6. Configure Redirect URLs
Go to **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL**: `https://your-krishibazaar-app.vercel.app`
- **Redirect URLs** (add all that apply):
  - `http://localhost:3000/**`
  - `https://your-krishibazaar-app.vercel.app/**`
  - `https://*.vercel.app/**` (optional, for Vercel preview deployments)

## 7. Required Environment Variables

### Vercel (Frontend — `client/`)
| Variable | Description |
|---|---|
| `VITE_API_URL` | Your Render Spring Boot backend URL (e.g., `https://krishibazaar-backend.onrender.com`) |
| `VITE_SUPABASE_URL` | `https://<your-project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Public **anon/publishable** key from Supabase → Project Settings → API (**NEVER** `service_role`!) |

### Render (Backend — `backend/`)
| Variable | Description |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `prod` |
| `DATABASE_URL` | Supabase PostgreSQL JDBC URL (Session Pooler recommended on IPv4: `jdbc:postgresql://aws-1-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=require`) |
| `DATABASE_USERNAME` | `postgres.<your-project-ref>` (pooler) or `postgres` |
| `DATABASE_PASSWORD` | Your Supabase DB password |
| `JWT_SECRET` | Random 32+ character secret (for legacy local account fallback) |
| `SUPABASE_URL` | `https://<your-project-ref>.supabase.co` (enables automatic JWKS ES256/RS256 JWT validation) |
| `SUPABASE_JWT_SECRET` | Optional legacy HS256 JWT Secret from Supabase → Project Settings → API (only needed if your project still signs HS256 JWTs) |
| `CORS_ORIGINS` | Comma-separated origins, e.g. `https://your-krishibazaar-app.vercel.app,http://localhost:3000` |

## 8. Local Development Setup
1. Copy `client/.env.example` to `client/.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (leave `VITE_API_URL=` blank so Vite's `/api` proxy hits `http://127.0.0.1:8081`).
2. Add `app.supabase.url` (and `app.supabase.jwt-secret` if using legacy HS256) to `backend/src/main/resources/application-local.yml` (or set `SUPABASE_URL` / `SUPABASE_JWT_SECRET` env vars).
3. Restart both frontend (`npm run dev -- --port 3000`) and backend (`mvn spring-boot:run`).
