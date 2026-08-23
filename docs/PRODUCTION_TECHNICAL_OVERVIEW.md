# KrishiBundle (HARVO) - Production-Grade Technical Blueprint & System Overview

This document provides a comprehensive, production-grade technical overview of the **KrishiBundle (HARVO)** codebase, architecture, business logic engines, database schema, and deployment setup. It serves as the ultimate manual for developers, architects, and technical judges to understand, maintain, or rebuild the system from scratch.

---

## 1. System Overview & Architecture

KrishiBundle is an AI-powered agricultural cooperative logistics platform. It optimizes crop transport for smallholder farmers by aggregating cargo and clustering shipments geographically. The platform supports non-literate farmers via regional voice inputs, smartphone-using farmers via a React frontend, verified drivers via a logistics bidding marketplace, and system operators via an admin panel.

### **Core Systems Architecture Map**

```text
                                +-----------------------+
                                |  Mobile Phone / IVR   |
                                +-----------+-----------+
                                            | (Twilio Call/SMS)
                                            v
+------------------------+      +-----------+-----------+      +------------------------+
|      Farmer Portal     | <--> |    FastAPI Gateway    | <--> |   Driver Dashboard     |
| (Next.js 15 Client UI) |      +-----+-----------+-----+      | (React Bidding & Maps) |
+------------------------+            |           |            +------------------------+
                                      |           |
                                      v           v
                          +-----------+---+   +---+--------------------+
                          |  Supabase DB  |   | Google Gemini 2.5 Flash|
                          | (PostgreSQL)  |   | (Multimodal STT / NLU) |
                          +---------------+   +------------------------+
```

### **1.1 Voice Processing Layer**
Allows non-literate farmers to dial a number or upload an audio clip. The audio buffer is sent directly to **Google Gemini 2.5 Flash**, bypassing separate Speech-to-Text (STT) and Natural Language Translation pipelines. Gemini outputs the raw transcript and a structured JSON schema.

### **1.2 Spatial Clustering Engine (DBSCAN)**
Instead of relying on fixed milk-run schedules, the platform runs a dynamic **Density-Based Spatial Clustering of Applications with Noise (DBSCAN)** algorithm over pending orders.
* **Mathematical Model**:
  Given a set of points representing farmer villages $P = \{p_1, p_2, \dots, p_n\}$ mapped to local Cartesian coordinates $(x_i, y_i)$:
  
  $$\text{Distance }(p_i, p_j) = \sqrt{(x_i - x_j)^2 + (y_i - y_j)^2}$$
  
  A point $p_i$ is a *core point* if at least $\text{MinSamples}$ exist within its neighborhood radius $\epsilon$ ($\text{eps} = 100.0$ in code, with $\text{MinSamples} = 1$ to prevent isolating outliers).
  
  $$\text{Neighborhood } N_{\epsilon}(p_i) = \{p_j \in P \mid \text{Distance}(p_i, p_j) \le \epsilon\}$$

### **1.3 Crop Compatibility Validator**
Prevents post-harvest spoilage inside pooled transport vehicles. For every cluster $C$ containing orders with crops $K = \{k_1, k_2, \dots, k_m\}$, the engine checks compatibility:

$$f(C) = \prod_{i=1}^{m} \prod_{j=i+1}^{m} \mathbb{I}\Big(\{k_i, k_j\} \notin \text{IncompatiblePairs}\Big)$$

Where $\text{IncompatiblePairs} = \{\{\text{Tomato}, \text{Onion}\}, \{\text{Banana}, \text{Fish}\}\}$ and $\mathbb{I}$ is the indicator function. If $f(C) = 0$, the cluster is flagged as incompatible.

---

## 2. Project Directory Structure

```text
KrishiBundle/
├── backend/                       # Python FastAPI Backend
│   ├── database/                  # Backend Database Connection Module
│   │   ├── __init__.py
│   │   └── db.py                  # Supabase Python client initializer
│   ├── models/                    # Pydantic Schemas
│   │   ├── __init__.py
│   │   └── schemas.py             # Request/Response schemas for routes
│   ├── routes/                    # API Endpoints
│   │   ├── admin.py               # Platform analytics and user verifications
│   │   ├── auction.py             # Driver bidding marketplace handlers
│   │   ├── bookings.py            # Farmer orders creation and listing
│   │   ├── drivers.py             # Driver profiles and rating management
│   │   ├── sms.py                 # Twilio SMS trigger endpoints
│   │   └── voice.py               # Audio processing, Gemini transcription, NLU
│   ├── services/                  # Business Logic Engines
│   │   ├── auction_service.py     # Live auction state and bid validations
│   │   ├── clustering_service.py  # DBSCAN clustering implementation
│   │   ├── compatibility_service.py # Crop compatibility checks
│   │   ├── context_service.py     # Normalizes spelling variations of villages/crops
│   │   ├── extraction_service.py  # Gemini 2.5 Flash prompt & backup regex NLU
│   │   ├── notification_service.py# Direct notification router
│   │   └── sms_service.py         # Twilio client integration & fallback logs
│   ├── .env                       # API keys and Supabase credentials
│   ├── main.py                    # Application root & CORS middleware config
│   ├── requirements.txt           # Python backend dependencies
│   └── settings.py                # Environment configuration manager
├── database/                      # SQL Scripts & Database Seed Utilities
│   ├── schema.sql                 # Primary PostgreSQL Table Schemas
│   └── seed_db.py                 # Mock data populating database
├── docs/                          # Technical Documentation & Specs
│   ├── presentation_tech_info.md  # Presentation summary
│   └── PITCH_PREPARATION_GUIDE.md # High-level pitch slides assistant
├── frontend/                      # Next.js 15 React Application
│   ├── app/                       # Page Router Pages
│   │   ├── admin/                 # Admin operations workspace
│   │   ├── driver/                # Driver bidding and navigation maps
│   │   ├── farmer/                # Farmer companion dashboard
│   │   ├── login/                 # Supabase session login screen
│   │   ├── register/              # User role-specific signup screen
│   │   ├── globals.css            # Stylesheets, animations, and color tokens
│   │   ├── layout.tsx             # Root layout with context wrappers
│   │   └── page.tsx               # landing portal homepage
│   ├── components/                # Modular Reusable React UI Components
│   │   ├── AdminDashboard.tsx     # Operator panel interface
│   │   ├── DriverDashboard.tsx    # Bidding and routing list interface
│   │   ├── FarmerDashboard.tsx    # Farmer analytics and booking interface
│   │   ├── TacticalMap.tsx        # Coordinates visualizer for admins/drivers
│   │   ├── VoiceCallSimulator.tsx # Regional IVR voice-call experience
│   │   ├── SavingsPanel.tsx       # Cost comparisons & Recharts panels
│   │   └── StatusPill.tsx         # Color-coded transaction status
│   ├── hooks/                     # Custom React Hooks
│   │   ├── useAuth.ts             # Auth session monitoring hook
│   │   └── useSpeechConfirmation.ts # Browser TTS feedback confirmation
│   ├── services/                  # API client handlers
│   │   ├── api.ts                 # Main REST fetch mappings
│   │   ├── sms.ts                 # Trigger SMS updates
│   │   └── supabase.ts            # Frontend Supabase initialization
│   └── package.json               # Node.js configuration
├── run_local.bat                  # One-click start dev environment script
└── vercel.json                    # Monorepo multi-service build instructions
```

---

## 3. Frontend Architecture & Design

The frontend is constructed using **Next.js 15** with React 19. It uses client-side rendering for interactive components, backed by centralized client services in `frontend/services/api.ts` to query the FastAPI backend.

### **3.1 Detailed File Roles (Components)**

* **`AdminDashboard.tsx`**: Renders the complete administrative viewport. Includes real-time metric grids (total weight, active farmers, savings) and queries the verification queue to display low-confidence transcripts. It renders the `TacticalMap` component to visual clustering boundaries.
* **`DriverDashboard.tsx`**: Provides the bid submission grid for logistics bundles. Drives active navigation by listing sequenced village stops and updates states on order completion.
* **`FarmerDashboard.tsx`**: Aggregates booking creation inputs. Includes the `SavingsPanel` comparison chart and hosts the `VoiceCallSimulator`.
* **`VoiceCallSimulator.tsx`**: Replicates a telephone keypad and IVR connection. Records audio using the browser's `MediaRecorder` API, handles speech feedback confirmations via browser text-to-speech, and POSTs raw audio payloads to `/api/voice/upload`.
* **`TacticalMap.tsx`**: Renders a custom 2D canvas depicting local coordinates ($x, y$). Coordinates are dynamically grouped by matching cluster IDs (`CL-77`, `CL-78`) and draws bounding circles demonstrating DBSCAN boundaries.
* **`SavingsPanel.tsx`**: Implements a graphical representation using `Recharts` (`ResponsiveContainer`, `BarChart`, `XAxis`, `Bar`) comparing solo truck rental pricing ($C_{solo} = 1500$) vs shared booking pricing ($C_{shared} \approx 650$).
* **`RecommendationCard.tsx`**: Implements dynamic clustering advice for admins to merge bookings or assign vehicles based on regional demands.
* **`StatusPill.tsx`**: Returns color-coded pills (`Harvest Gold` for Pending, `Field Green` for Driver Assigned, `River Teal` for In Transit) based on order states.
* **`VoiceUpload.tsx`**: Dedicated file drop-zone that uploads pre-recorded voice files from farmers directly to the backend.

### **3.2 Pages & Core Routing (`app/`)**

* **`app/layout.tsx`**: Wraps the entire Next.js application with Tailwind configurations, font mappings, and global React Context providers.
* **`app/page.tsx`**: Core system landing page presenting entry buttons for Farmer, Driver, and Admin flows.
* **`app/login/page.tsx`**: Integrates Supabase OAuth / email credential auth to sign in users and fetch corresponding profiles.
* **`app/register/page.tsx`**: Profile creator form. Handles sign-ups and inserts corresponding records into either the `farmers` or `drivers` Supabase profiles based on the user's role.
* **`app/globals.css`**: Renders global styling structures. Custom variable mappings (sand `#f7f4ee`, field green `#4f7d5a`, soil brown `#312a24`) are registered as CSS custom properties. It registers custom keyframes for pulse rings and simulated recording waves.

### **3.3 React Hooks**

* **`useAuth.ts`**: Subscribes to the Supabase client state. Resolves active user roles and fetches corresponding profiles (e.g. mapping `user_id` to get `drivers` rating).
* **`useSpeechConfirmation.ts`**: Initiates local browser TTS using `window.speechSynthesis`. Converts text confirmations to spoken feedback in selected regional languages (e.g. `ta-IN` or `hi-IN`).

---

## 4. Backend Services & Database Architecture

The backend is built with FastAPI. It handles API requests, coordinates AI transcription, maps geographical coordinates, executes DBSCAN clustering, and maintains connections to Supabase.

### **4.1 Supabase Schema (`database/schema.sql`)**

The database utilizes Postgres relational structures:

```sql
-- 1. Base Users Table
create table users (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  phone text unique not null,
  village text,
  preferred_language text default 'ta',
  role text not null check (role in ('farmer', 'driver', 'admin')),
  created_at timestamptz default now()
);

-- 2. Farmer Profiles
create table farmers (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references users(id) on delete cascade,
  village text not null,
  preferred_language text default 'ta',
  created_at timestamptz default now()
);

-- 3. Driver Profiles
create table drivers (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references users(id) on delete cascade,
  vehicle_number text not null,
  vehicle_type text not null,
  license_number text not null,
  reliability_score integer default 90,
  completed_trips integer default 0,
  rating numeric default 4.5,
  created_at timestamptz default now()
);

-- 4. Bookings / Orders Table
create table orders (
  id text primary key,
  farmer_id uuid references users(id) on delete set null,
  farmer_name text not null,
  phone text not null,
  village text not null,
  crop text not null,
  weight_kg integer not null check (weight_kg > 0),
  destination text not null,
  status text not null default 'Pending',
  individual_cost integer default 0,
  shared_cost integer default 0,
  pickup_time text,
  source text default 'Web Dashboard',
  language text default 'en',
  confidence jsonb,
  review_required boolean default false,
  transcript text,
  created_at timestamptz default now()
);

-- 5. Bundles Table
create table bundles (
  id text primary key,
  destination text not null,
  total_weight_kg integer not null,
  truck_utilization integer not null,
  estimated_savings integer not null,
  spoilage_risk text not null,
  suggested_departure_time text not null,
  created_at timestamptz default now()
);

-- 6. Bundle Orders Mapping Table
create table bundle_orders (
  bundle_id text references bundles(id) on delete cascade,
  order_id text references orders(id) on delete cascade,
  primary key (bundle_id, order_id)
);

-- 7. Bidding Table
create table bids (
  id text primary key,
  bundle_id text references bundles(id) on delete cascade,
  driver_id uuid references drivers(id) on delete set null,
  driver_name text not null,
  vehicle text not null,
  amount integer not null,
  reliability_score integer not null,
  status text not null default 'Open',
  created_at timestamptz default now()
);
```

### **4.2 Service Layer Logic & Algorithms**

#### **`extraction_service.py` (AI Transcription & Parsing)**
When an audio stream is posted to the backend, `_gemini_extraction` coordinates with the API:
```python
model = genai.GenerativeModel(
    "gemini-2.5-flash",
    system_instruction="Extract farmer logistics booking details. Return only structured JSON."
)
```
The extraction enforces the structured **Pydantic schema**:
```python
class ConfidenceScores(BaseModel):
    farmer_name: int
    village: int
    crop: int
    weight: int

class ExtractionSchema(BaseModel):
    farmer_name: str
    crop: str
    weight: int
    village: str
    confidence: ConfidenceScores
```
* **Fallback Heuristics**: If the Gemini API key is missing or calls fail, a regex-based parser scans the transcript text using defined patterns:
  * Name Pattern: `r"\bmera naam\s+([A-Za-z]+)"` or `r"\bmy name is\s+([A-Za-z]+)"`
  * Weight Pattern: `r"(\d{1,5})\s*(?:kg|kgs|kilo|bag)"` (if bags are detected, the weight is multiplied by 50).

#### **`clustering_service.py` (Spatial Bundling Logic)**
Uses DBSCAN spatial clustering to bundle pending shipments.
* **Coordinate Mapping**: Mapped coordinate vertices index local villages:
  * Melma: $(74.0, 154.0)$
  * Vallam: $(126.0, 116.0)$
  * Orikkai: $(184.0, 214.0)$
  * Walajabad: $(86.0, 228.0)$
  * Sevoor: $(145.0, 165.0)$
  * Athur: $(185.0, 80.0)$
* **DBSCAN Run**:
  ```python
  X = np.array(coords)
  db = DBSCAN(eps=100.0, min_samples=1).fit(X)
  labels = db.labels_
  ```
  Returns consolidated bundles matching clustered farmers, computing estimated logistics savings.

#### **`sms_service.py` (Twilio Communication Engine)**
Sends automated SMS updates. It initializes `twilio.rest.Client` using SID and Auth tokens. It includes a fallback mechanism: if the Twilio gateway fails (e.g. due to expired credentials or network timeout), the service catches the error, writes it to the local SQLite database, and prints warnings to prevent application failures.

---

## 5. DevOps, Environment Setup & Verification

### **5.1 Local Run Script (`run_local.bat`)**
Automates local environment deployment:
1. Navigates to `frontend`, runs `npm install`, and spawns the Next.js dev server on port `3000`.
2. Navigates to `backend`, activates the virtual environment (`.venv`), and spawns `uvicorn main:app --reload` on port `8000`.
3. Waits 6 seconds for compilation before opening Chrome to `http://localhost:3000`.

### **5.2 Environment Variables (`.env`)**
Required variables:
```bash
# Supabase Database Settings
NEXT_PUBLIC_SUPABASE_URL="https://your-supabase-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"

# Backend AI Settings
GEMINI_API_KEY="your-gemini-api-key"

# Telephony SMS settings
TWILIO_ACCOUNT_SID="your-twilio-sid"
TWILIO_AUTH_TOKEN="your-twilio-auth-token"
TWILIO_PHONE_NUMBER="+1234567890"
```

### **5.3 Vercel Deployment Schema (`vercel.json`)**
Organized as a monorepo deployment:
* **Frontend Router**: Directs base traffic `/` to the Nextjs framework configuration starting inside `/frontend`.
* **Backend Router**: Relocates requests starting with `/_/backend` directly to `backend/main.py`.
