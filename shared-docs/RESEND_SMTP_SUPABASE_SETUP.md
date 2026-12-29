# Resend SMTP + Supabase Email OTP Setup Guide (KrishiBazaar)

## Architecture Overview

```text
React Frontend (client/) → Supabase Auth → Resend SMTP → User Email Inbox
```

- **Supabase Auth** generates, stores, expires, and validates all 6-digit Email OTP tokens and manages authenticated sessions.
- **Resend SMTP** is used solely as the transactional email delivery transport.
- **Spring Boot Backend (`backend/`)** validates Supabase JWTs (`SupabaseJwtService`) and never generates or stores plain-text OTPs.
- **Frontend (`client/`)** never contains Resend API keys or SMTP credentials.

---

## 1. Create a Resend Account

1. Go to [resend.com](https://resend.com) and sign up.
2. Verify your Resend account email address.

## 2. Verify a Sending Domain & Configure DNS Records

1. In the Resend Dashboard, open **Domains** → **Add Domain**.
2. Enter your sending domain (e.g., `mail.krishibazaar.in` or `krishibazaar.in`).
3. Add the DNS records provided by Resend to your DNS provider (Cloudflare, Namecheap, Route 53, GoDaddy, etc.):
   - **SPF** (`TXT` record)
   - **DKIM** (`TXT` / `CNAME` records)
   - **DMARC** (`TXT` record, recommended: `v=DMARC1; p=none;`)
4. Click **Verify DNS Records** in Resend and wait until the domain status shows **Verified**.

## 3. Generate a Resend API Key

1. In the Resend Dashboard, open **API Keys** → **Create API Key**.
2. Name it `krishibazaar-supabase-smtp` and grant **Sending access** (scoped to your verified domain).
3. Copy the generated key (`re_...`). Store it securely — never commit it to Git or expose it in `client/`.

## 4. Configure Supabase Custom SMTP

1. Open the **Supabase Dashboard** → select project `nxrvcyxvhyylrvcddnfg`.
2. Go to **Authentication** → **SMTP Settings** (or **Project Settings** → **Authentication** → **SMTP Settings**).
3. Enable **Custom SMTP** and enter:
   - **Sender email**: `[VERIFIED_SENDER_EMAIL]` (e.g., `noreply@mail.krishibazaar.in`)
   - **Sender name**: `KrishiBazaar`
   - **Host**: `smtp.resend.com`
   - **Port number**: `465` (SSL) or `587` (STARTTLS)
   - **Username**: `resend`
   - **Password**: `[RESEND_API_KEY]`
4. Save the settings.

## 5. Configure Supabase Email OTP Template

1. In the Supabase Dashboard, go to **Authentication** → **Email Templates**.
2. Select **Confirm signup** (and **Magic Link** if used for passwordless OTP login).
3. Set **Subject** to:
   ```text
   Verify your KrishiBazaar account
   ```
4. Paste the contents of [`database/templates/supabase_confirm_signup_otp.html`](../database/templates/supabase_confirm_signup_otp.html) into the template body.
   - Uses `{{ .Token }}` for the 6-digit OTP.
   - Does **not** use `{{ .ConfirmationURL }}`.
5. Save the template.

## 6. Testing Email Delivery

1. Register a new **Customer** or **Farmer** in the KrishiBazaar frontend.
2. Confirm the 6-digit OTP email arrives in the inbox (and check **Resend Dashboard → Emails** for delivery status).
3. Verify:
   - Correct 6-digit OTP completes registration and redirects by role.
   - Incorrect OTP shows an invalid code error.
   - Expired OTP shows an expired code error.
   - **Resend OTP** respects the 60-second cooldown and delivers a fresh code.
   - Existing verified users can log in via Email OTP and maintain session persistence.
