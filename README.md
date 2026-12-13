# ReSellX — AI-Powered B2B + B2C Surplus Inventory Marketplace

**Tagline:** *Give Surplus a Second Chance.*

ReSellX is a full-stack local surplus and resale marketplace tailored for **Ranchi, Jharkhand** (with full English and Hindi UI support, 5 color themes, Day/Night mode, Buyer Storefront, Seller Command Dashboard, and Admin Command Center).

---

## 📁 Project Structure

```
ReSellX/
├── frontend/              # React + Vite + TypeScript Frontend
│   ├── src/              # React components & services
│   ├── public/           # Static assets
│   ├── index.html        # HTML entry point
│   ├── vite.config.ts    # Vite configuration
│   ├── tsconfig.json     # TypeScript configuration
│   └── package.json      # Frontend dependencies
│
├── backend/              # Python FastAPI Backend
│   ├── app/             # FastAPI application
│   │   ├── routes/      # API endpoints
│   │   ├── models/      # Database models
│   │   ├── services/    # Business logic
│   │   ├── core/        # Security & config
│   │   └── main.py      # App entry point
│   ├── alembic/         # Database migrations
│   ├── tests/           # Backend tests
│   ├── uploads/         # File uploads directory
│   ├── requirements.txt # Python dependencies
│   ├── .env             # Environment configuration
│   └── seed.py          # Database seeding script
│
├── ai_engine/           # AI Pricing & Matching Algorithms
│   ├── smart_pricing.py      # Rule-based pricing
│   ├── buyer_matching.py     # Buyer-seller matching
│   └── sample_data.py        # Demo data
│
├── docs/                # Documentation
│   ├── architecture.md
│   └── api_documentation.md
│
├── package.json         # Root workspace scripts
└── README.md           # This file
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.12+ (Python 3.15 also works)
- **PostgreSQL** 15+ (optional, SQLite fallback available)

### One-Command Setup

```bash
npm run setup
```

This will:
1. Install all frontend dependencies
2. Install all backend dependencies
3. Seed the database with demo data

### Start Development Servers

**Option 1: Start Both Servers (Recommended)**
```bash
npm run dev
```

**Option 2: Start Individually**

Terminal 1 - Backend:
```bash
npm run dev:backend
```

Terminal 2 - Frontend:
```bash
npm run dev:frontend
```

### Access the Application

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/api/health

---

## 🔐 Demo Accounts (Pre-seeded)

### Buyer Account
- **Email:** `buyer.demo@resellx.in` or **Mobile:** `9835100001`
- **Password:** `Buyer@ReSellX2026`
- **Location:** Lalpur, Ranchi

### Verified Sellers
- **Email:** `kanke.mandi@resellx.in` or **Mobile:** `9431124501`
- **Password:** `Seller@ReSellX2026`
- **Business:** Kanke Kisan Mandi & Organics

- **Email:** `upperbazar.textile@resellx.in` or **Mobile:** `9934133409`
- **Password:** `Seller@ReSellX2026`
- **Business:** Upper Bazar Textile & Garment House

### Admin Account
- **Email:** `admin@resellx.in`
- **Password:** `Admin@ReSellX2026`

---

## 🧪 Running Tests

### Backend Tests (Pytest)
```bash
npm run test:backend
```

### Frontend TypeScript Check
```bash
npm run test:frontend
```

### Build Frontend for Production
```bash
npm run build:frontend
```

---

## 💻 Tech Stack

### Frontend
- **Framework:** React 19
- **Language:** TypeScript
- **Build Tool:** Vite
- **Styling:** Tailwind CSS v4
- **Icons:** Lucide Icons
- **Animations:** Motion (Framer Motion)

### Backend
- **Framework:** FastAPI
- **Language:** Python 3.12+
- **Server:** Uvicorn
- **ORM:** SQLAlchemy 2.1
- **Migrations:** Alembic
- **Database:** PostgreSQL / SQLite
- **Authentication:** JWT + Argon2
- **Validation:** Pydantic v2

### AI Engine
- **Smart Pricing:** Rule-based formula with safety floors
- **Buyer Matching:** Weighted scoring (40% category + 30% location + 20% quantity + 10% price)

---

## 🛠️ Manual Setup (Alternative)

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment
# Windows:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your settings

# Seed database
python seed.py

# Start backend server
python -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install --legacy-peer-deps

# Start development server
npm run dev
```

---

## 🌍 Environment Configuration

### Backend (.env)

Create `backend/.env` from `backend/.env.example`:

```env
# Database (SQLite for development, PostgreSQL for production)
DATABASE_URL=sqlite:///./resellx_dev.db

# JWT Secret (change in production!)
JWT_SECRET_KEY=your-secret-key-here

# CORS Origins
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000

# Admin Credentials
SEED_ADMIN_EMAIL=admin@resellx.in
SEED_ADMIN_PASSWORD=Admin@ReSellX2026
```

---

## 📦 Available Scripts

### Root Level
- `npm run setup` - Install all dependencies and seed database
- `npm run dev` - Start both frontend and backend
- `npm run dev:frontend` - Start frontend only
- `npm run dev:backend` - Start backend only
- `npm run build:frontend` - Build frontend for production
- `npm run test:backend` - Run backend tests
- `npm run test:frontend` - Check TypeScript types
- `npm run seed` - Seed database with demo data

### Frontend (in frontend/ directory)
- `npm run dev` - Start Vite dev server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Type check with TypeScript

### Backend (in backend/ directory)
- `python -m uvicorn app.main:app --reload` - Start development server
- `python -m pytest -v tests/test_api.py` - Run tests
- `python seed.py` - Seed database
- `python -m alembic upgrade head` - Run migrations

---

## 🎯 Features

### ✅ Implemented
- Multi-role authentication (Buyer, Seller, Admin)
- Product listing and management
- Shopping cart and checkout
- Order management and tracking
- AI-powered smart pricing
- Intelligent buyer-seller matching
- Product reviews and ratings
- Image uploads
- Advanced search and filters
- Admin dashboard
- Seller verification workflow
- Multi-language support (English/Hindi)
- 5 color themes + Day/Night mode
- FSSAI compliance validation for food items
- Real-time inventory management
- Order cancellation workflow

### 📋 Data Pre-seeded
- 1 Admin user
- 1 Demo buyer (Lalpur, Ranchi)
- 8 Verified sellers (various locations in Ranchi)
- 26 Surplus products (textiles, produce, electronics, etc.)
- Sample orders and reviews

---

## 🔧 Troubleshooting

### Backend Issues

**Import Errors:**
```bash
cd backend
.\.venv\Scripts\python.exe -m pip install --upgrade -r requirements.txt
```

**Database Issues:**
```bash
cd backend
rm resellx_dev.db  # Delete old database
python seed.py     # Reseed
```

### Frontend Issues

**Module Not Found:**
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
```

**Port Already in Use:**
Change port in `frontend/package.json`:
```json
"dev": "vite --port=3001 --host=0.0.0.0"
```

---

## 📚 Documentation

- **API Documentation:** http://localhost:8000/docs (Swagger UI)
- **Alternative API Docs:** http://localhost:8000/redoc (ReDoc)
- **Architecture:** See `docs/architecture.md`
- **API Reference:** See `docs/api_documentation.md`

---

## 🧪 Testing

### Backend Test Coverage
- Health check and seeded products
- User registration and authentication
- Seller onboarding and verification
- Product lifecycle management
- Cart and order workflows
- Search and filtering
- Reviews and moderation
- AI chat functionality

### Test Results
```bash
7/7 backend tests passing ✅
TypeScript compilation clean ✅
```

---

## 🔐 Security Notes

- Passwords hashed with Argon2
- JWT tokens for authentication
- Role-based access control (RBAC)
- Input validation with Pydantic
- SQL injection protection via SQLAlchemy ORM
- CORS configured for local development

---

## 📝 Compliance

- **Food Safety:** Automatic expiry validation for perishables
- **FSSAI Notice:** Displayed for food items (compliance verification required before launch)
- **Payments:** MVP uses "Cash on Pickup" simulation only

---

## 🤝 Contributing

This is a demo marketplace project. For production deployment:
1. Configure PostgreSQL database
2. Update JWT secret keys
3. Configure real payment gateway
4. Set up SMTP for email notifications
5. Obtain FSSAI registration for food items
6. Deploy to production servers

---

## 📄 License

MIT License

---

## 🎉 Support

For issues or questions, refer to the documentation in the `docs/` folder or check the API documentation at http://localhost:8000/docs when the backend is running.

---

**Built with ❤️ for Ranchi's local marketplace ecosystem**
