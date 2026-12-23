# Team Responsibilities

The repository is divided into 3 independent feature modules plus a coordinated `shared` layer.

## Module 1: Customer Team (`feature/customer`)
- **Frontend**: `client/src/customer/`
- **Backend**: `backend/src/main/java/com/agribazaar/customer/` (and customer order/enquiry flows in `order/`)
- **Owns**: Customer profile, marketplace browse/search/filter, crop details, favourites, placing orders, order history.

## Module 2: Farmer Team (`feature/farmer`)
- **Frontend**: `client/src/farmer/`
- **Backend**: `backend/src/main/java/com/agribazaar/farmer/` (and farmer crop/media management in `crop/` & `order/`)
- **Owns**: Farmer profile, GPS location, KYC documents, add/edit/delete crops, media uploads, incoming orders.

## Module 3: Analytics Team (`feature/analytics`)
- **Frontend**: `client/src/analytics/`
- **Backend**: `backend/src/main/java/com/agribazaar/analytics/`
- **Owns**: Analytics dashboard, mandi market prices (`DataGovMandiService`), crop demand analysis, crop growth recommendations.

## Shared / Coordinated (`main` / PR review required)
- **Frontend**: `client/src/shared/` (`auth/`, `components/`, `hooks/`, `pages/`, `services/`, `voice/`), `client/src/App.jsx`, `client/src/main.jsx`
- **Backend**: `backend/src/main/java/com/agribazaar/auth/`, `config/`, `common/`, `KrishiBazaarApplication.java`
- **Database & Infra**: `database/supabase_schema.sql`, `render.yaml`, `backend/Dockerfile`, `shared-docs/`
- **Rule**: Do not modify `shared/` files without coordinating with the other two teams.
