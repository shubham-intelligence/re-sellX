# 🚀 ReSellX Deployment Checklist

## ✅ Pre-Deployment (Do This First)

### Local Testing
- [ ] All backend tests pass: `cd backend && pytest -v tests/`
- [ ] Frontend builds successfully: `cd frontend && npm run build`
- [ ] TypeScript compiles: `cd frontend && npm run lint`
- [ ] Both servers work locally: Backend (8000) + Frontend (3000)
- [ ] Can login with demo accounts
- [ ] Can browse products
- [ ] Can add to cart and checkout
- [ ] Images load correctly

### Code Preparation
- [ ] No sensitive data in code (passwords, API keys)
- [ ] `.env` files in `.gitignore`
- [ ] All secrets use environment variables
- [ ] Backend `.env.example` is up to date
- [ ] Frontend `.env.production` created
- [ ] Database migrations are up to date
- [ ] README.md updated with deployment info

### Git Repository
- [ ] Git initialized: `git init`
- [ ] All files committed: `git add . && git commit -m "Ready for deployment"`
- [ ] GitHub repository created
- [ ] Remote added: `git remote add origin <URL>`
- [ ] Code pushed: `git push -u origin main`

---

## 🔧 Backend Deployment (Render)

### Step 1: Create Render Account
- [ ] Sign up at https://render.com
- [ ] Verify email
- [ ] Connect GitHub account

### Step 2: Deploy Backend Service
- [ ] Click "New +" → "Web Service"
- [ ] Select your GitHub repo
- [ ] Configure settings:
  - [ ] Name: `resellx-backend`
  - [ ] Region: Choose closest
  - [ ] Branch: `main`
  - [ ] Root Directory: `backend`
  - [ ] Runtime: `Python 3`
  - [ ] Build Command: `pip install -r requirements.txt`
  - [ ] Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
  - [ ] Plan: `Free`

### Step 3: Add PostgreSQL Database
- [ ] Click "New +" → "PostgreSQL"
- [ ] Configure:
  - [ ] Name: `resellx-db`
  - [ ] Database: `resellx`
  - [ ] Region: Same as backend
  - [ ] Plan: `Free`
- [ ] Copy "Internal Database URL"

### Step 4: Configure Environment Variables
Go to backend service → Environment tab:

- [ ] `DATABASE_URL` = (paste PostgreSQL URL from above)
- [ ] `JWT_SECRET_KEY` = (generate 32+ random characters)
- [ ] `JWT_ALGORITHM` = `HS256`
- [ ] `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` = `1440`
- [ ] `CORS_ORIGINS` = `https://resellx.vercel.app` (update after frontend deploy)
- [ ] `SEED_ADMIN_EMAIL` = `admin@resellx.in`
- [ ] `SEED_ADMIN_PASSWORD` = `Admin@ReSellX2026` (change this!)
- [ ] `UPLOAD_DIR` = `uploads`
- [ ] `MAX_UPLOAD_SIZE_MB` = `5`
- [ ] `APP_NAME` = `ReSellX API`
- [ ] `API_PREFIX` = `/api`

### Step 5: Wait for Deployment
- [ ] Check "Events" tab for deployment progress
- [ ] Wait for "Live" status (5-10 minutes)
- [ ] Copy the service URL (e.g., `https://resellx-backend.onrender.com`)

### Step 6: Seed Database
- [ ] Go to "Shell" tab in backend service
- [ ] Run: `python seed.py`
- [ ] Verify success message

### Step 7: Test Backend
- [ ] Visit: `https://YOUR-SERVICE.onrender.com/api/health`
- [ ] Should return: `{"status":"ok",...}`
- [ ] Visit: `https://YOUR-SERVICE.onrender.com/docs`
- [ ] Should show API documentation
- [ ] Try login endpoint with demo account

---

## 🎨 Frontend Deployment (Vercel)

### Step 1: Update Frontend Config
- [ ] Update `frontend/.env.production`:
  ```
  VITE_API_URL=https://YOUR-BACKEND-URL.onrender.com
  ```
- [ ] Commit and push changes

### Step 2: Install Vercel CLI (Option A)
```powershell
# Install globally
npm install -g vercel

# Navigate to frontend
cd frontend

# Deploy
vercel

# Follow prompts:
# - Set up and deploy? Yes
# - Which scope? Your account  
# - Link to existing project? No
# - Project name? resellx
# - Directory? ./
# - Override settings? No

# Deploy to production
vercel --prod
```

### Step 3: Vercel Dashboard (Option B)
- [ ] Go to https://vercel.com/dashboard
- [ ] Click "Add New..." → "Project"
- [ ] Import your GitHub repository
- [ ] Configure:
  - [ ] Framework Preset: `Vite`
  - [ ] Root Directory: `frontend`
  - [ ] Build Command: `npm run build`
  - [ ] Output Directory: `dist`
  - [ ] Install Command: `npm install --legacy-peer-deps`
- [ ] Add Environment Variable:
  - [ ] `VITE_API_URL` = `https://YOUR-BACKEND-URL.onrender.com`
- [ ] Click "Deploy"

### Step 4: Wait for Deployment
- [ ] Check deployment progress (2-5 minutes)
- [ ] Copy the deployment URL (e.g., `https://resellx.vercel.app`)

### Step 5: Update Backend CORS
- [ ] Go back to Render backend service
- [ ] Go to Environment tab
- [ ] Update `CORS_ORIGINS`:
  ```
  https://resellx.vercel.app,https://YOUR-CUSTOM-DOMAIN.com
  ```
- [ ] Save (service will auto-restart)

### Step 6: Test Frontend
- [ ] Visit: `https://YOUR-APP.vercel.app`
- [ ] Check: Page loads correctly
- [ ] Check: Images load
- [ ] Try: Register new account
- [ ] Try: Login with demo account
- [ ] Try: Browse products
- [ ] Try: Add to cart
- [ ] Try: Checkout

---

## 🔄 Post-Deployment

### Verification
- [ ] Frontend loads successfully
- [ ] Backend API responds
- [ ] API documentation accessible
- [ ] Can register new account
- [ ] Can login with demo accounts
- [ ] Can browse products
- [ ] Images display correctly
- [ ] Can add products to cart
- [ ] Can create orders
- [ ] Admin dashboard works
- [ ] Seller dashboard works

### Configuration
- [ ] Update `README.md` with live URLs
- [ ] Document environment variables
- [ ] Add deployment badges (optional)
- [ ] Set up custom domain (optional)

### Monitoring
- [ ] Check Render logs for errors
- [ ] Check Vercel analytics
- [ ] Set up UptimeRobot (optional)
- [ ] Configure error tracking (Sentry, optional)

### Security
- [ ] Change default admin password
- [ ] Generate new JWT secret
- [ ] Review CORS settings
- [ ] Check database backups enabled
- [ ] Verify HTTPS works

---

## 📝 URLs to Document

After deployment, save these URLs:

### Production URLs
- Frontend: `https://_____________________.vercel.app`
- Backend: `https://_____________________.onrender.com`
- API Docs: `https://_____________________.onrender.com/docs`
- Database: (Render dashboard internal URL)

### Demo Accounts
- **Buyer:** buyer.demo@resellx.in / Buyer@ReSellX2026
- **Seller:** kanke.mandi@resellx.in / Seller@ReSellX2026
- **Admin:** admin@resellx.in / Admin@ReSellX2026

---

## 🐛 Troubleshooting

### Backend Issues

**Build fails:**
- [ ] Check Render logs
- [ ] Verify `requirements.txt` is correct
- [ ] Check Python version compatibility

**Service won't start:**
- [ ] Check start command is correct
- [ ] Verify DATABASE_URL is set
- [ ] Check all env vars are configured
- [ ] Review service logs

**Database connection errors:**
- [ ] Verify DATABASE_URL format
- [ ] Check PostgreSQL instance is running
- [ ] Ensure database is created

**CORS errors:**
- [ ] Add frontend URL to CORS_ORIGINS
- [ ] Check no trailing slashes in URLs
- [ ] Verify backend is accepting requests

### Frontend Issues

**Build fails:**
- [ ] Check Vercel build logs
- [ ] Verify `package.json` scripts
- [ ] Check TypeScript errors
- [ ] Verify all dependencies install

**Blank page:**
- [ ] Check browser console for errors
- [ ] Verify API URL is correct
- [ ] Check VITE_API_URL env var
- [ ] Review Vercel function logs

**API calls fail:**
- [ ] Verify backend URL in .env.production
- [ ] Check backend is running
- [ ] Verify CORS is configured
- [ ] Check network tab in browser

**Images don't load:**
- [ ] Check image paths are correct
- [ ] Verify upload directory exists
- [ ] Consider using Cloudinary/S3 for production

---

## 🎯 Success Criteria

Your deployment is successful when:

✅ Both frontend and backend are accessible
✅ Can login with demo accounts
✅ Can browse all 26 pre-seeded products
✅ Can add products to cart
✅ Can complete checkout process
✅ Admin can verify sellers
✅ Sellers can create products
✅ No console errors in browser
✅ No errors in backend logs
✅ HTTPS works on both frontend and backend

---

## 📱 Optional: Custom Domain

### Vercel Custom Domain
1. Go to Project Settings → Domains
2. Add your domain
3. Update DNS records as instructed
4. Wait for DNS propagation (up to 48 hours)

### Render Custom Domain
1. Go to Service Settings → Custom Domain
2. Add your domain
3. Update DNS records as instructed
4. Wait for verification

### Update CORS After Custom Domain
- [ ] Update backend CORS_ORIGINS with new domain
- [ ] Redeploy backend service

---

## 🔄 Continuous Deployment

Both Vercel and Render auto-deploy when you push to GitHub:

```bash
# Make changes locally
git add .
git commit -m "Update feature X"
git push origin main

# Automatic:
# 1. Vercel rebuilds frontend (2-3 min)
# 2. Render rebuilds backend (5-7 min)
# 3. Changes are live!
```

---

## 💰 Cost Tracking

### Free Tier Limits

**Vercel:**
- Bandwidth: 100 GB/month
- Build time: 6000 minutes/month
- Serverless: 100 GB-hours/month

**Render:**
- Hours: 750 hours/month
- Bandwidth: 100 GB/month
- Database: 1 GB storage

**When to Upgrade:**
- Backend cold starts affecting UX
- Need more database storage
- Exceeding bandwidth limits
- Need better performance

---

## 📚 Reference Links

- **DEPLOYMENT_GUIDE.md** - Detailed deployment instructions
- **Vercel Docs:** https://vercel.com/docs
- **Render Docs:** https://render.com/docs
- **FastAPI on Render:** https://render.com/docs/deploy-fastapi
- **Vite on Vercel:** https://vercel.com/docs/frameworks/vite

---

## ✅ Final Checklist

Before sharing with users:

- [ ] All items above completed
- [ ] Live URLs documented
- [ ] Demo accounts work
- [ ] All features tested
- [ ] No errors in production
- [ ] Performance acceptable
- [ ] Mobile responsive
- [ ] README updated
- [ ] Deployment guide updated
- [ ] Environment variables documented

---

## 🎉 Congratulations!

Your ReSellX marketplace is now live and accessible to the world!

**Share your links:**
- 🌍 App: https://resellx.vercel.app
- 📚 API: https://resellx-backend.onrender.com/docs

**Next steps:**
- Share with beta users
- Gather feedback
- Iterate and improve
- Monitor usage and performance
- Plan for scaling when needed

---

**Last Updated:** $(Get-Date -Format "yyyy-MM-dd HH:mm")
