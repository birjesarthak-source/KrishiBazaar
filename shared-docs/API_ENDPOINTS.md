# API Endpoints & Ownership

All endpoints are served from the single Spring Boot application (`com.agribazaar.KrishiBazaarApplication`) and return `ApiResponse<T>` (`{ success, message, data }`).

## Shared / Authentication (`shared`)
- `POST /api/auth/register/farmer` — Register farmer account
- `POST /api/auth/register/customer` — Register customer account
- `POST /api/auth/login` — Login (returns JWT + user role)
- `POST /api/auth/forgot-password` — Password reset
- `GET /api/crops` — Public crop listing browse/search/filter
- `GET /api/crops/{id}` — Public crop details
- `GET /api/crops/categories` — Crop categories
- `POST /api/voice/log` — Voice command logging

## Customer Module (`customer`)
- `GET /api/customers/profile` — Get customer profile
- `PUT /api/customers/profile` — Update customer profile
- `GET /api/customers/favourites` — List favourite crops
- `POST /api/customers/favourites/{cropId}` — Toggle favourite
- `POST /api/orders` — Place order
- `GET /api/orders/customer` — Customer order history & status
- `POST /api/orders/enquiries` — Send enquiry to farmer
- `GET /api/orders/enquiries/customer` — Customer enquiries

## Farmer Module (`farmer`)
- `GET /api/farmers/profile` — Get farmer profile & GPS location
- `PUT /api/farmers/profile` — Update farmer profile & GPS location
- `POST /api/farmers/documents` — Upload KYC/land documents
- `POST /api/crops` — Add crop listing
- `PUT /api/crops/{id}` — Edit crop listing / quantity / price / availability
- `DELETE /api/crops/{id}` — Delete crop listing
- `POST /api/crops/{id}/media` — Upload crop images/videos
- `GET /api/orders/farmer` — Incoming farmer orders
- `PATCH /api/orders/{id}/status` — Update order status
- `GET /api/orders/enquiries/farmer` — Incoming enquiries

## Analytics Module (`analytics`)
- `GET /api/analytics/dashboard` — Farmer/market analytics dashboard
- `GET /api/analytics/market-prices` — Live AGMARKNET / fallback mandi prices
- `GET /api/analytics/demand` — Crop demand & cultivation recommendations
