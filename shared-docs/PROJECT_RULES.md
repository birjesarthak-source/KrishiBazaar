# Project Rules & Git Workflow

## Git Branching Rules
- `main` is always kept stable and deployable (Render + Vercel).
- Each team works on its dedicated feature branch:
  - `feature/customer`
  - `feature/farmer`
  - `feature/analytics`
- Merge to `main` via Pull Request after verifying:
  - `cd client && npm run build` passes
  - `cd backend && mvn test-compile` passes

## Coding & Architecture Rules
1. **Single Spring Boot App**: All modules run inside `com.agribazaar.KrishiBazaarApplication`.
2. **Single Auth System**: Reuse `auth/` + `JwtAuthenticationFilter` + `useAuth.jsx`. Never build separate auth.
3. **Single Database**: Use the existing Supabase PostgreSQL database. Never create duplicate tables.
4. **No Secrets in Git**: Keep credentials in `application-local.yml` (gitignored) or Render/Vercel Environment Variables.
5. **Standard Responses**: Backend controllers must return `ApiResponse<T>`.
