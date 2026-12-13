# ReSellX Project Structure

## 📁 Directory Organization

```
ReSellX/
│
├── 📂 frontend/                    # React + Vite Frontend Application
│   ├── 📂 src/
│   │   ├── 📂 components/         # React Components
│   │   │   ├── AdminDashboard.tsx           # Admin control panel
│   │   │   ├── BuyerModals.tsx              # Buyer-specific modals
│   │   │   ├── BuyerStorefront.tsx          # Main buyer interface
│   │   │   ├── DoodleBackground.tsx         # Animated background
│   │   │   ├── EntryAuthScreen.tsx          # Login/Register screen
│   │   │   ├── ForgotPasswordModal.tsx      # Password recovery
│   │   │   ├── LandingPage.tsx              # Home page
│   │   │   ├── Logo.tsx                     # ReSellX logo component
│   │   │   ├── PasswordResetModal.tsx       # Reset password form
│   │   │   ├── ProductDetailModal.tsx       # Product details view
│   │   │   ├── SellerCommandDashboard.tsx   # Seller interface
│   │   │   └── SellerModals.tsx             # Seller-specific modals
│   │   │
│   │   ├── 📂 services/           # API Services
│   │   │   ├── api.js             # Test contract helper
│   │   │   └── backendApi.ts      # Main API client + JWT management
│   │   │
│   │   ├── 📂 utils/              # Utilities
│   │   │   ├── pricingAndRules.test.ts    # Unit tests
│   │   │   ├── pricingAndRules.ts         # Pricing logic
│   │   │   └── ranchiData.ts              # Ranchi location data
│   │   │
│   │   ├── App.tsx                # Main app component
│   │   └── main.tsx               # Application entry point
│   │
│   ├── 📂 public/                 # Static Assets
│   │   └── 📂 assets/
│   │       └── 📂 aistudio/
│   │           ├── resell_logo_8a8873f2.webp
│   │           └── ui_design_13f0132a.webp
│   │
│   ├── 📂 scripts/                # Build Scripts
│   │   └── start-dev.mjs
│   │
│   ├── index.html                 # HTML entry point
│   ├── vite.config.ts             # Vite configuration
│   ├── tsconfig.json              # TypeScript configuration
│   ├── package.json               # Frontend dependencies
│   └── package-lock.json          # Locked dependency versions
│
├── 📂 backend/                    # FastAPI Backend Application
│   ├── 📂 app/
│   │   ├── 📂 core/               # Core Configuration
│   │   │   ├── config.py          # Settings & environment variables
│   │   │   ├── security.py        # JWT & Argon2 security
│   │   │   └── __init__.py
│   │   │
│   │   ├── 📂 database/           # Database Configuration
│   │   │   ├── session.py         # SQLAlchemy session management
│   │   │   └── __init__.py
│   │   │
│   │   ├── 📂 models/             # Database Models
│   │   │   ├── models.py          # 11 SQLAlchemy models
│   │   │   └── __init__.py
│   │   │
│   │   ├── 📂 routes/             # API Endpoints
│   │   │   ├── admin.py           # Admin operations
│   │   │   ├── ai.py              # AI features & chat
│   │   │   ├── auth.py            # Authentication
│   │   │   ├── cart_orders.py     # Cart & order management
│   │   │   ├── products.py        # Product CRUD
│   │   │   ├── reviews_uploads.py # Reviews & file uploads
│   │   │   ├── seller.py          # Seller operations
│   │   │   └── __init__.py
│   │   │
│   │   ├── 📂 schemas/            # Pydantic Schemas
│   │   │   ├── schemas.py         # Request/response models
│   │   │   └── __init__.py
│   │   │
│   │   ├── 📂 services/           # Business Logic
│   │   │   ├── ai_service.py      # AI integration
│   │   │   ├── seed.py            # Database seeding
│   │   │   ├── serializers.py     # Data serialization
│   │   │   ├── validation.py      # Input validation
│   │   │   └── __init__.py
│   │   │
│   │   ├── main.py                # FastAPI app entry point
│   │   └── __init__.py
│   │
│   ├── 📂 alembic/                # Database Migrations
│   │   ├── 📂 versions/
│   │   │   ├── .gitkeep
│   │   │   ├── 59439c792516_initial_schema.py
│   │   │   └── 8f2c1d4e7a10_listing_expiration_and_invoices.py
│   │   ├── env.py                 # Migration environment
│   │   └── script.py.mako         # Migration template
│   │
│   ├── 📂 tests/                  # Backend Tests
│   │   └── test_api.py            # API integration tests
│   │
│   ├── 📂 uploads/                # File Upload Directory
│   │   └── .gitkeep
│   │
│   ├── .venv/                     # Python virtual environment
│   ├── .env                       # Environment variables (not in git)
│   ├── .env.example               # Environment template
│   ├── .gitignore                 # Backend git ignore
│   ├── alembic.ini                # Alembic configuration
│   ├── requirements.txt           # Python dependencies
│   ├── seed.py                    # Database seeding script
│   └── resellx_dev.db            # SQLite database (development)
│
├── 📂 ai_engine/                  # AI Algorithms
│   ├── buyer_matching.py          # Weighted buyer-seller matching
│   ├── sample_data.py             # Synthetic demo data
│   ├── smart_pricing.py           # Rule-based pricing engine
│   └── __init__.py
│
├── 📂 docs/                       # Documentation
│   ├── api_documentation.md       # API reference
│   └── architecture.md            # System architecture
│
├── .env.example                   # Root environment template
├── .gitignore                     # Root git ignore
├── metadata.json                  # Project metadata
├── package.json                   # Root workspace scripts
├── README.md                      # Main documentation
├── PROJECT_STRUCTURE.md           # This file
├── setup.ps1                      # Windows setup script
└── start.ps1                      # Windows start script
```

---

## 🔑 Key Files Explained

### Frontend

**`frontend/src/App.tsx`**
- Main application component
- Handles routing and global state
- Manages authentication context

**`frontend/src/services/backendApi.ts`**
- Centralized API client
- JWT token management
- Axios interceptors for auth

**`frontend/vite.config.ts`**
- Vite build configuration
- Proxy setup for `/api` and `/uploads`
- Tailwind CSS plugin integration

**`frontend/package.json`**
- Frontend dependencies
- Scripts: `dev`, `build`, `preview`, `lint`

### Backend

**`backend/app/main.py`**
- FastAPI application initialization
- CORS middleware configuration
- Route registration
- Startup/shutdown lifecycle (database seeding, expiration scheduler)

**`backend/app/core/config.py`**
- Environment variable management with Pydantic
- Database URL configuration
- JWT settings
- CORS origins

**`backend/app/core/security.py`**
- Argon2 password hashing
- JWT token creation and verification
- Password validation

**`backend/app/models/models.py`**
- SQLAlchemy ORM models
- 11 tables: User, Product, Order, OrderItem, Review, Cart, CartItem, BuyerProfile, ResetToken, Wishlist, BuyerMatch

**`backend/app/routes/`**
- API endpoint definitions
- Request/response handling
- Authentication guards

**`backend/requirements.txt`**
- Python dependencies
- FastAPI, SQLAlchemy, Pydantic, etc.

**`backend/.env`**
- Environment-specific configuration
- Database credentials
- JWT secrets
- CORS origins

### AI Engine

**`ai_engine/smart_pricing.py`**
- Rule-based pricing algorithm
- Safety floor clamping
- Transparent pricing logic

**`ai_engine/buyer_matching.py`**
- Weighted scoring: 40% category + 30% location + 20% quantity + 10% price
- Buyer-seller matching engine

**`ai_engine/sample_data.py`**
- Synthetic Ranchi demo profiles
- Pre-seeded seller and buyer data

---

## 🗄️ Database Schema (11 Tables)

### Core Tables

1. **users** - User accounts (buyers, sellers, admin)
2. **products** - Product listings
3. **orders** - Order records
4. **order_items** - Individual items in orders
5. **cart** - Shopping cart sessions
6. **cart_items** - Items in cart

### Extended Tables

7. **reviews** - Product reviews and ratings
8. **buyer_profiles** - Extended buyer information
9. **buyer_matches** - AI-generated buyer-seller matches
10. **reset_tokens** - Password reset tokens
11. **wishlist** - Saved products for buyers

---

## 🔄 Data Flow

### Authentication Flow
```
Frontend (EntryAuthScreen)
  → POST /api/auth/register or /api/auth/login
  → Backend (routes/auth.py)
  → JWT token generation (core/security.py)
  → Token stored in localStorage
  → Axios interceptor adds token to requests
```

### Product Listing Flow
```
Frontend (SellerCommandDashboard)
  → POST /api/seller/product
  → Backend (routes/seller.py)
  → Validation (services/validation.py)
  → Database insert (models/models.py)
  → AI pricing suggestion (ai_engine/smart_pricing.py)
```

### Order Flow
```
Frontend (BuyerStorefront)
  → Add to Cart → POST /api/cart/add
  → Checkout → POST /api/orders/create
  → Backend locks stock
  → Order created with "pending" status
  → Email notification (simulated in dev)
```

---

## 🚀 Starting the Application

### Method 1: Automated (Recommended)

```powershell
# Setup (first time only)
.\setup.ps1

# Start both servers
.\start.ps1
```

### Method 2: Manual

**Terminal 1 - Backend:**
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --port 8000
```

**Terminal 2 - Frontend:**
```powershell
cd frontend
npm run dev
```

### Method 3: Root Scripts

```powershell
# From project root
npm run dev:backend    # Start backend only
npm run dev:frontend   # Start frontend only
```

---

## 🧪 Testing

### Backend Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v tests/test_api.py
```

### Frontend Type Check
```powershell
cd frontend
npm run lint
```

---

## 📦 Dependencies

### Frontend (22 packages)
- Core: react, react-dom, vite
- Styling: tailwindcss, @tailwindcss/vite
- Icons: lucide-react
- Animation: motion
- Google AI: @google/genai
- Dev: typescript, @types/react, tsx

### Backend (44 packages)
- Framework: fastapi, uvicorn
- ORM: sqlalchemy, alembic
- Database: psycopg (PostgreSQL), sqlite (dev)
- Validation: pydantic, pydantic-settings
- Security: argon2-cffi, pyjwt
- Testing: pytest, httpx
- Utilities: python-dotenv, python-multipart, email-validator, reportlab

### AI Engine
- No external dependencies (uses standard library)

---

## 🔐 Security Features

1. **Password Hashing:** Argon2 (industry standard)
2. **Authentication:** JWT tokens with expiration
3. **Authorization:** Role-based access control (buyer, seller, admin)
4. **Input Validation:** Pydantic schemas
5. **SQL Injection Protection:** SQLAlchemy ORM
6. **CORS:** Configured for localhost:3000
7. **File Upload Validation:** Type and size limits

---

## 🌐 API Endpoints

### Authentication (`/api/auth`)
- POST `/register` - Register new user
- POST `/login` - Login user
- GET `/profile` - Get user profile
- PUT `/profile` - Update profile
- POST `/forgot-password` - Request password reset
- POST `/reset-password` - Reset password

### Products (`/api/products`)
- GET `/` - List products (with filters)
- GET `/{id}` - Get product details
- GET `/search` - Search products

### Seller (`/api/seller`)
- POST `/product` - Create product
- PUT `/product/{id}` - Update product
- DELETE `/product/{id}` - Delete product
- GET `/orders` - Seller's orders
- PUT `/orders/{id}/status` - Update order status

### Cart & Orders (`/api/cart`, `/api/orders`)
- POST `/cart/add` - Add to cart
- GET `/cart` - View cart
- DELETE `/cart/item/{id}` - Remove from cart
- POST `/orders/create` - Create order
- GET `/orders` - List orders
- GET `/orders/{id}` - Order details
- PUT `/orders/{id}/cancel` - Cancel order

### Admin (`/api/admin`)
- GET `/sellers/pending` - Pending seller verifications
- PUT `/sellers/{id}/verify` - Verify seller
- GET `/analytics` - System analytics
- GET `/products/moderate` - Products needing moderation

### AI (`/api/ai`)
- POST `/price-suggestion` - Get pricing suggestion
- GET `/buyer-matches` - Get buyer-seller matches
- POST `/chat` - AI chat interface

### Reviews & Uploads (`/api/reviews`, `/api/uploads`)
- POST `/reviews` - Submit review
- GET `/products/{id}/reviews` - Product reviews
- POST `/upload` - Upload file

---

## 📊 Configuration

### Backend Environment Variables

```env
# App
APP_NAME=ReSellX API
APP_ENV=development
API_PREFIX=/api

# Database
DATABASE_URL=sqlite:///./resellx_dev.db

# JWT
JWT_SECRET_KEY=your-secret-key
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=1440

# CORS
CORS_ORIGINS=http://localhost:3000

# Uploads
UPLOAD_DIR=uploads
MAX_UPLOAD_SIZE_MB=5

# Admin Seed
SEED_ADMIN_EMAIL=admin@resellx.in
SEED_ADMIN_PASSWORD=Admin@ReSellX2026
```

### Frontend Configuration

Vite configuration handles:
- Port: 3000
- Proxy: `/api` → `http://127.0.0.1:8000`
- Proxy: `/uploads` → `http://127.0.0.1:8000`

---

## 🎯 Development Workflow

1. **Backend Development:**
   - Modify code in `backend/app/`
   - Uvicorn auto-reloads on file changes
   - Test with `pytest`

2. **Frontend Development:**
   - Modify code in `frontend/src/`
   - Vite HMR updates instantly
   - Type-check with `npm run lint`

3. **Database Changes:**
   - Update models in `backend/app/models/models.py`
   - Create migration: `alembic revision --autogenerate -m "description"`
   - Apply migration: `alembic upgrade head`

4. **Testing:**
   - Backend: `pytest -v tests/test_api.py`
   - Frontend: `npm run lint` and manual browser testing

---

## 📝 Notes

- **Development Database:** SQLite (`resellx_dev.db`)
- **Production Database:** Configure PostgreSQL in `.env`
- **File Uploads:** Stored in `backend/uploads/`
- **Demo Data:** Pre-seeded with 8 sellers, 26 products
- **Hot Reload:** Both servers support auto-reload
- **Port Configuration:** Backend (8000), Frontend (3000)

---

This structure separates concerns clearly while maintaining tight integration between frontend and backend through the API layer and shared AI engine.
