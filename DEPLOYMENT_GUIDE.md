# ReSellX Deployment Guide

## 🎯 Recommended Deployment Strategy

**Frontend:** Vercel (Free Tier)
**Backend:** Render (Free Tier)
**Database:** PostgreSQL on Render (Free Tier)

---

## 📋 Prerequisites

1. GitHub account
2. Vercel account (sign up at https://vercel.com)
3. Render account (sign up at https://render.com)

---

## 🔧 Step 1: Prepare Your Project

### 1.1 Push to GitHub

```powershell
# Initialize git (if not already done)
git init
git add .
git commit -m "Initial commit - ReSellX marketplace"

# Create a new repository on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/resellx.git
git branch -M main
git push -u origin main
```

### 1.2 Update Backend for Production

The backend is already production-ready, but let's verify the configuration.

---

## 🌐 Step 2: Deploy Backend to Render

### 2.1 Create `render.yaml` (Optional - for automatic setup)

Already created at root level. This will auto-configure everything.

### 2.2 Manual Deployment Steps

1. **Go to Render Dashboard** (https://dashboard.render.com)
2. **Click "New +"** → **"Web Service"**
3. **Connect GitHub** repository
4. **Configure:**
   - **Name:** `resellx-backend`
   - **Region:** Choose closest to you
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Plan:** Free

5. **Environment Variables** (click "Environment" tab):
   ```
   DATABASE_URL=<will be provided by Render PostgreSQL>
   JWT_SECRET_KEY=<generate a secure 32-char random string>
   JWT_ALGORITHM=HS256
   JWT_ACCESS_TOKEN_EXPIRE_MINUTES=1440
   CORS_ORIGINS=https://your-app.vercel.app,https://resellx.vercel.app
   SEED_ADMIN_EMAIL=admin@resellx.in
   SEED_ADMIN_PASSWORD=Admin@ReSellX2026
   UPLOAD_DIR=uploads
   MAX_UPLOAD_SIZE_MB=5
   ```

6. **Click "Create Web Service"**

### 2.3 Add PostgreSQL Database

1. In Render Dashboard, click **"New +"** → **"PostgreSQL"**
2. **Configure:**
   - **Name:** `resellx-db`
   - **Database:** `resellx`
   - **User:** `resellx`
   - **Region:** Same as backend
   - **Plan:** Free

3. **Copy Internal Database URL**
4. **Go back to backend service** → **Environment** → Update `DATABASE_URL`

### 2.4 Seed Database

After deployment, go to backend service → **Shell** tab:
```bash
python seed.py
```

Your backend will be live at: `https://resellx-backend.onrender.com`

---

## 🎨 Step 3: Deploy Frontend to Vercel

### 3.1 Update Frontend Configuration

Update `frontend/src/services/backendApi.ts` to use production backend:

```typescript
const API_BASE_URL = import.meta.env.PROD 
  ? 'https://resellx-backend.onrender.com'
  : 'http://localhost:8000';
```

Create `frontend/.env.production`:
```env
VITE_API_URL=https://resellx-backend.onrender.com
```

### 3.2 Deploy to Vercel

**Option A: Vercel CLI (Recommended)**

```powershell
# Install Vercel CLI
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

**Option B: Vercel Dashboard**

1. **Go to Vercel Dashboard** (https://vercel.com/dashboard)
2. **Click "Add New..."** → **"Project"**
3. **Import Git Repository** (connect GitHub)
4. **Configure:**
   - **Framework Preset:** Vite
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install --legacy-peer-deps`

5. **Environment Variables:**
   ```
   VITE_API_URL=https://resellx-backend.onrender.com
   ```

6. **Click "Deploy"**

Your frontend will be live at: `https://resellx.vercel.app`

---

## 🔄 Step 4: Update CORS Settings

After frontend is deployed, update backend environment variables:

1. Go to Render → Your backend service → Environment
2. Update `CORS_ORIGINS`:
   ```
   CORS_ORIGINS=https://resellx.vercel.app,https://your-custom-domain.com
   ```
3. Save changes (service will auto-redeploy)

---

## ✅ Step 5: Verify Deployment

### Backend Health Check
Visit: `https://resellx-backend.onrender.com/api/health`

Should return:
```json
{
  "status": "ok",
  "service": "ReSellX API",
  "databaseBackend": "postgresql"
}
```

### Frontend Check
Visit: `https://resellx.vercel.app`

Try logging in with demo account:
- Email: `buyer.demo@resellx.in`
- Password: `Buyer@ReSellX2026`

---

## 🔧 Step 6: Post-Deployment Configuration

### 6.1 Custom Domain (Optional)

**Vercel:**
1. Go to Project Settings → Domains
2. Add your domain
3. Update DNS records as instructed

**Render:**
1. Go to Service Settings → Custom Domain
2. Add your domain
3. Update DNS records as instructed

### 6.2 Enable Automatic Deployments

Both Vercel and Render automatically deploy when you push to GitHub.

**To disable auto-deploy:**
- **Vercel:** Project Settings → Git → Disable
- **Render:** Service Settings → Auto-Deploy → Disable

---

## 📊 Monitoring & Logs

### View Backend Logs
Render Dashboard → Your service → Logs

### View Frontend Logs
Vercel Dashboard → Your project → Deployments → View logs

### View Database
Render Dashboard → PostgreSQL → Connect (use provided credentials)

---

## 💰 Cost Breakdown (Free Tier)

| Service | Free Tier | Limits |
|---------|-----------|--------|
| **Vercel** | ✅ Free Forever | 100 GB bandwidth/month, Unlimited deploys |
| **Render** | ✅ Free Forever | 750 hours/month (always-on), 100 GB bandwidth |
| **Render PostgreSQL** | ✅ Free Forever | 1 GB storage, 90-day data retention |

**Total Cost:** $0/month for prototype! 🎉

---

## ⚙️ Environment Variables Reference

### Backend (Render)
```env
DATABASE_URL=postgresql://user:pass@host:5432/resellx
JWT_SECRET_KEY=your-32-char-secret-key-here-change-this
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=1440
CORS_ORIGINS=https://resellx.vercel.app
SEED_ADMIN_EMAIL=admin@resellx.in
SEED_ADMIN_PASSWORD=Admin@ReSellX2026
UPLOAD_DIR=uploads
MAX_UPLOAD_SIZE_MB=5
PASSWORD_RESET_MODE=development
```

### Frontend (Vercel)
```env
VITE_API_URL=https://resellx-backend.onrender.com
```

---

## 🔄 Deployment Workflow

```
Local Development
      ↓
   git push
      ↓
   GitHub
   ↙     ↘
Vercel   Render
(Frontend) (Backend)
      ↓
  Production
```

---

## 🐛 Troubleshooting

### Backend not starting
1. Check Render logs for errors
2. Verify all environment variables are set
3. Check database connection
4. Run migrations: `alembic upgrade head`

### Frontend 404 errors
1. Verify build directory is `dist`
2. Check Vercel build logs
3. Ensure `vite.config.ts` is correct

### CORS errors
1. Verify backend `CORS_ORIGINS` includes frontend URL
2. Check frontend is using correct backend URL
3. Ensure URLs don't have trailing slashes

### Database connection failed
1. Verify `DATABASE_URL` in backend environment
2. Check PostgreSQL instance is running
3. Ensure database is seeded

### Images not loading
1. Check uploads directory exists
2. Verify file permissions
3. Consider using cloud storage (Cloudinary, S3) for production

---

## 🚀 Alternative Deployment Options

### Option 2: Railway (All-in-One)
- **Frontend + Backend** in one platform
- **Free Tier:** $5 credit/month
- **Pros:** Simpler, one platform
- **Cons:** Need credit card, limited free tier

### Option 3: Heroku
- **Status:** No longer has free tier
- **Cost:** $7/month minimum
- **Not recommended** for prototypes

### Option 4: DigitalOcean App Platform
- **Free Tier:** 3 static sites
- **Cost:** $5/month for backend
- **Good for:** Small production apps

### Option 5: AWS Amplify + Lambda
- **Free Tier:** 1000 build minutes/month
- **Pros:** AWS ecosystem
- **Cons:** Complex setup, steep learning curve

---

## 📱 Mobile/PWA Deployment (Future)

To make ReSellX a Progressive Web App:

1. Add `frontend/public/manifest.json`
2. Add service worker
3. Update `index.html` with manifest link
4. Users can "Add to Home Screen"

---

## 🔐 Security Checklist

Before going to production:

- [ ] Change all default passwords
- [ ] Generate secure JWT secret (32+ characters)
- [ ] Enable HTTPS (automatic on Vercel/Render)
- [ ] Set up proper CORS origins
- [ ] Configure rate limiting
- [ ] Set up monitoring/alerts
- [ ] Enable database backups
- [ ] Review and update .gitignore
- [ ] Remove debug logs
- [ ] Set up proper error handling

---

## 📈 Scaling Considerations

When you outgrow free tier:

1. **Vercel Pro:** $20/month
   - Better performance
   - More bandwidth
   - Team collaboration

2. **Render Starter:** $7/month
   - Always-on backend
   - Better performance
   - More resources

3. **Database Upgrade:** $7/month
   - 10 GB storage
   - Better performance
   - Daily backups

4. **CDN for Images:** Cloudinary/Imgix
   - Better image delivery
   - Automatic optimization
   - Transformations

---

## 🎓 Next Steps

After deployment:

1. **Custom Domain:** Get a `.com` domain
2. **Email Service:** Set up SendGrid/Mailgun
3. **Payment Gateway:** Integrate Stripe/Razorpay
4. **Analytics:** Add Google Analytics
5. **Error Tracking:** Set up Sentry
6. **Monitoring:** Use UptimeRobot
7. **CI/CD:** Set up automated testing
8. **Documentation:** API documentation with Swagger

---

## 💡 Tips for Successful Deployment

1. **Test locally first** with production settings
2. **Use environment variables** for all secrets
3. **Never commit** `.env` files
4. **Monitor logs** after deployment
5. **Set up alerts** for downtime
6. **Keep dependencies** up to date
7. **Document everything** in README
8. **Use version tags** for releases

---

## 📞 Support Resources

- **Vercel Docs:** https://vercel.com/docs
- **Render Docs:** https://render.com/docs
- **Vercel Community:** https://github.com/vercel/vercel/discussions
- **Render Community:** https://community.render.com

---

**🎉 Your ReSellX marketplace is ready to go live!**
