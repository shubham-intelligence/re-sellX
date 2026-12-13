# ReSellX — AI-Powered Surplus Inventory Marketplace

**Live Demo:** Coming soon  
**Repository:** https://github.com/shubham-intelligence/re-sellX

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Python 3.12+
- Git

### Setup & Run

```bash
# 1. Clone repository
git clone https://github.com/shubham-intelligence/re-sellX.git
cd re-sellX

# 2. Setup Backend
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1  # Windows
# source .venv/bin/activate    # Mac/Linux
pip install -r requirements.txt
cp .env.example .env
python seed.py

# 3. Setup Frontend (new terminal)
cd ../frontend
npm install --legacy-peer-deps

# 4. Start Backend (Terminal 1)
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000

# 5. Start Frontend (Terminal 2)
cd frontend
npm run dev
```

**Access:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

---

## 📂 Project Structure

```
re-sellX/
├── frontend/          # React + Vite + TypeScript
│   ├── src/          # Components, services, utils
│   ├── public/       # Static assets
│   └── package.json
│
├── backend/          # FastAPI + Python
│   ├── app/         # Routes, models, services
│   ├── tests/       # API tests
│   └── requirements.txt
│
└── ai_engine/       # Pricing & matching algorithms
```

---

## 🔐 Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| **Buyer** | buyer.demo@resellx.in | Buyer@ReSellX2026 |
| **Seller** | kanke.mandi@resellx.in | Seller@ReSellX2026 |
| **Admin** | admin@resellx.in | Admin@ReSellX2026 |

---

## 💻 Tech Stack

**Frontend:** React 19, TypeScript, Vite, Tailwind CSS  
**Backend:** Python 3.12, FastAPI, SQLAlchemy  
**Database:** SQLite (dev), PostgreSQL (production)  
**Auth:** JWT + Argon2  
**AI:** Rule-based pricing & buyer matching

---

## 🧪 Testing

```bash
# Backend tests
cd backend
pytest -v tests/test_api.py

# Frontend type check
cd frontend
npm run lint

# Build frontend
npm run build
```

---

## 🌐 Deployment

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for complete deployment instructions.

**Recommended:** Vercel (Frontend) + Render (Backend)  
**Cost:** Free tier available for both

---

## 📝 Configuration

### Backend Environment (.env)
```env
DATABASE_URL=sqlite:///./resellx_dev.db
JWT_SECRET_KEY=your-secret-key-here
CORS_ORIGINS=http://localhost:3000
```

### Frontend Environment (.env.production)
```env
VITE_API_URL=https://your-backend-url.onrender.com
```

---

## 🎯 Features

- ✅ Multi-role authentication (Buyer, Seller, Admin)
- ✅ Product listing & management
- ✅ Shopping cart & checkout
- ✅ Order management
- ✅ AI-powered smart pricing
- ✅ Buyer-seller matching
- ✅ Reviews & ratings
- ✅ Image uploads
- ✅ Admin dashboard
- ✅ Multi-language support (English/Hindi)
- ✅ 5 color themes + Day/Night mode

---

## 🛠️ Development

### Backend Routes
- `/api/auth` - Authentication
- `/api/products` - Product management
- `/api/cart` - Shopping cart
- `/api/orders` - Order management
- `/api/seller` - Seller operations
- `/api/admin` - Admin functions
- `/api/ai` - AI features

### Database Models
11 tables: User, Product, Order, OrderItem, Cart, CartItem, Review, BuyerProfile, BuyerMatch, ResetToken, Wishlist

---

## 🔄 Git Workflow

```bash
# Update code
git add .
git commit -m "Your message"
git push origin main

# Pull latest changes
git pull origin main
```

---

## 🐛 Troubleshooting

**Backend won't start:**
```bash
cd backend
rm resellx_dev.db
python seed.py
```

**Frontend errors:**
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
```

**Port conflicts:**
- Backend: Change port in start command (`--port 8001`)
- Frontend: Edit `package.json` dev script (`--port 3001`)

---

## 📄 License

MIT

---

## 👥 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing`)
5. Open Pull Request

---

## 🙏 Credits

Built for Ranchi, Jharkhand's local marketplace ecosystem.

---

**For deployment instructions, see [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)**
