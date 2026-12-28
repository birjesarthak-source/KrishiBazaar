# KrishiBazaar
### Direct Farmer-to-Customer Agricultural Marketplace with Voice Assistance and Market Analytics

KrishiBazaar connects Indian farmers directly with customers to reduce middlemen, coordinate farm-gate pickups, provide market supply/demand/price analytics, and offer rule-based voice navigation via the browser's Web Speech API.

---

## 1. Repository Structure

```text
KrishiBazaar/
├── database/
│   └── schema.sql               # Normalized MySQL 8.0 schema (14 tables)
├── backend/                     # Java 17 + Spring Boot 3.2.5 (com.agribazaar)
│   ├── pom.xml
│   └── src/main/java/com/agribazaar/
│       ├── config/              # SecurityConfig, JwtUtil, JwtAuthenticationFilter, WebConfig, DataSeeder
│       ├── common/              # ApiResponse, GlobalExceptionHandler, FileStorageService, DocumentValidationService
│       ├── auth/                # User, AuthController, AuthService, DTOs
│       ├── farmer/              # Farmer, FarmerDocument, FarmerController, FarmerService, DTOs
│       ├── customer/            # Customer, Favourite, CustomerController, CustomerService, DTOs
│       ├── crop/                # CropCategory, CropListing, CropMedia, CropController, CropService, DTOs
│       ├── order/               # Enquiry, Order, OrderItem, OrderController, OrderService, DTOs
│       ├── analytics/           # MarketPrice, CropDemand, AnalyticsController, AnalyticsService
│       └── voice/               # VoiceCommandLog, VoiceController
├── client/                      # React 18 + Vite + React Router + Axios + Recharts + Tailwind
│   └── src/
│       ├── auth/                # LoginPage, FarmerRegisterPage, CustomerRegisterPage
│       ├── farmer/              # FarmerDashboardPage, AddCropPage, ManageCropsPage
│       ├── customer/            # MarketplacePage, CropDetailsPage, CustomerDashboardPage
│       ├── analytics/           # AnalyticsDashboardPage (Recharts Supply/Demand/Prices/Recommendations)
│       ├── voice/               # VoiceAssistant, commandParser (Web Speech + Speech Synthesis)
│       ├── components/          # Navbar, Footer, CropCard, SearchBar, FilterPanel, FarmMap, ProtectedRoute, etc.
│       ├── services/            # Axios API clients (api.js, authService, farmerService, customerService, cropService, analyticsService, voiceService)
│       ├── hooks/               # useAuth, useGeolocation
│       └── pages/               # HomePage
└── server/                      # Previous FastAPI + SQLite prototype (kept untouched as backup)
```

---

## 2. Database Setup (MySQL 8.0 or Supabase Cloud PostgreSQL)

### Option A: Local MySQL 8.0 + MySQL Workbench
1. Open **MySQL Workbench** and connect to your local MySQL 8.0 instance (`localhost:3306`).
2. Open and execute `database/schema.sql` to create the `krishibazaar` database and all 14 normalized tables (`users`, `farmers`, `customers`, `farmer_documents`, `crop_categories`, `crop_listings`, `crop_media`, `enquiries`, `orders`, `order_items`, `market_prices`, `crop_demand`, `favourites`, `voice_command_logs`).
3. Configure credentials via environment variables (`MYSQL_URL`, `MYSQL_USER`, `MYSQL_PASSWORD`).

### Option B: Supabase Cloud Database (PostgreSQL)
1. Create a free project on [Supabase](https://supabase.com/).
2. Open **SQL Editor** in your Supabase Dashboard, paste `database/supabase_schema.sql`, and click **Run**.
3. Copy your Supabase PostgreSQL JDBC connection details (`Project Settings → Database → Connection String`) into `backend/src/main/resources/application-local.yml` (see `application-local.yml.example`) or set `SUPABASE_DB_URL`, `SUPABASE_DB_USER`, `SUPABASE_DB_PASSWORD`.
4. Start the backend with `-Dspring-boot.run.profiles=supabase`.

---

## 3. Live Mandi API Key (`data.gov.in` AGMARKNET)

Users never enter an API key in the frontend. Paste your free `data.gov.in` API key into the gitignored backend file `backend/src/main/resources/application-local.yml`:

```yaml
app:
  mandi:
    datagov-api-key: "YOUR_DATA_GOV_IN_API_KEY"
```

When configured, the backend automatically syncs live daily mandi prices on startup and renders them directly in **Analytics → Market Prices & Trends**.

---

## 3. Running the Spring Boot Backend (`backend/`)

Requires **Java 17** and **Maven 3.9+**.

```bash
cd backend
mvn spring-boot:run
```

If you want to run immediately without configuring local MySQL credentials, use the built-in `dev` profile (file-backed H2 in MySQL compatibility mode):

```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

- Runs on `http://localhost:8081`.
- On startup, `DataSeeder` populates starter crop categories, sample demo accounts, sample crops, and clearly tagged demonstration market prices (`isDemoData = true`) if tables are empty.
  - **Demo Farmer Login:** `9876543210` / `farmer123`
  - **Demo Customer Login:** `9123456780` / `customer123`
  - **Demo Admin Login:** `9000000000` / `admin123`

---

## 4. Running the React Frontend (`client/`)

Requires **Node.js 18+**.

```bash
cd client
npm install
npm run dev -- --port 3000
```

- Runs on `http://localhost:3000` and proxies `/api` and `/uploads` requests to `http://127.0.0.1:8081`.

---

## 5. Voice Assistant Commands (Rule-Based)

Click **Voice Assistant** in the navigation bar to use the Web Speech API (or type a command in the fallback box):
- Navigation: `"Open customer marketplace"`, `"Open analytics dashboard"`, `"Open farmer registration"`
- Crop Search: `"Show tomatoes"`, `"Find Red Onion sellers in Maharashtra"`
- Price Enquiry: `"What is the price of Tomato?"`
- Analytics: `"Show crop demand"`, `"Which crops have the highest enquiries?"`
- Form Assistance: `"Fill state Karnataka"` (requires manual confirmation before filling; never auto-submits)

---

## 6. Three-Member Team Git Workflow

Use one common repository with protected `main` and feature branches:
- `feature/farmer-module` (Member 1: `farmer/`, `FarmerDashboardPage`, `AddCropPage`, `ManageCropsPage`)
- `feature/customer-module` (Member 2: `customer/`, `order/`, `MarketplacePage`, `CropDetailsPage`, `CustomerDashboardPage`)
- `feature/analytics-module` (Member 3: `analytics/`, `AnalyticsDashboardPage`)
- Coordinate changes to shared `database/schema.sql`, `auth/`, `voice/`, and `App.jsx` via Pull Requests.
