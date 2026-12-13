# ReSellX Deployment - Step by Step

## PART 1: Backend Deployment (Render)

### Step 1: Sign Up for Render
1. Go to: https://dashboard.render.com/register
2. Click "GitHub" to sign up with GitHub
3. Authorize Render to access your GitHub
4. Complete registration

### Step 2: Create PostgreSQL Database

1. In Render Dashboard, click **"New +"** (top right)
2. Select **"PostgreSQL"**
3. Fill in details:
   - **Name:** `resellx-db`
   - **Database:** `resellx`
   - **User:** `resellx`
   - **Region:** Choose closest to you (e.g., Oregon, Singapore)
   - **PostgreSQL Version:** 15 (or latest)
   - **Plan:** **Free**
4. Click **"Create Database"**
5. Wait 2-3 minutes for database to provision
6. Once ready, click on the database name
7. Scroll down to **"Connections"** section
8. Copy the **"Internal Database URL"** - Save this, you'll need it!
   - Should look like: `postgresql://resellx:***@dpg-***-a.oregon-postgres.render.com/resellx`

### Step 3: Deploy Backend Web Service

1. In Render Dashboard, click **"New +"** again
2. Select **"Web Service"**
3. Click **"Build and deploy from a Git repository"**
4. Click **"Connect GitHub"** if not already connected
5. Find your repository: `shubham-intelligence/re-sellX`
   - If you don't see it, click "Configure GitHub" and grant access
6. Click **"Connect"**

### Step 4: Configure Backend Service

Fill in the form:

**Basic Settings:**
- **Name:** `resellx-backend` (or any name you prefer)
- **Region:** Same as your database (e.g., Oregon)
- **Branch:** `main`
- **Root Directory:** `backend` (IMPORTANT!)
- **Runtime:** `Python 3`

**Build & Deploy:**
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

**Plan:**
- Select **"Free"** plan

### Step 5: Add Environment Variables

Scroll down to **"Environment Variables"** section.

Click **"Add Environment Variable"** for each of these:

1. **DATABASE_URL**
   - Value: Paste the Internal Database URL you copied in Step 2

2. **JWT_SECRET_KEY**
   - Value: Generate a random 32+ character string
   - Example: `your-super-secret-key-change-this-in-production-32chars`
   - Or use: https://randomkeygen.com/ (CodeIgniter Encryption Keys)

3. **JWT_ALGORITHM**
   - Value: `HS256`

4. **JWT_ACCESS_TOKEN_EXPIRE_MINUTES**
   - Value: `1440`

5. **CORS_ORIGINS**
   - Value: `https://resellx.vercel.app,https://resellx-frontend.vercel.app`
   - (We'll update this with your actual Vercel URL later)

6. **SEED_ADMIN_EMAIL**
   - Value: `admin@resellx.in`

7. **SEED_ADMIN_PASSWORD**
   - Value: `Admin@ReSellX2026`
   - (Change this to something secure!)

8. **UPLOAD_DIR**
   - Value: `uploads`

9. **MAX_UPLOAD_SIZE_MB**
   - Value: `5`

10. **APP_NAME**
    - Value: `ReSellX API`

11. **API_PREFIX**
    - Value: `/api`

12. **PASSWORD_RESET_MODE**
    - Value: `development`

### Step 6: Deploy Backend

1. Click **"Create Web Service"** at the bottom
2. Wait 5-10 minutes for deployment to complete
3. You'll see logs scrolling - this is normal
4. Wait until you see: **"Your service is live 🎉"**

### Step 7: Seed the Database

1. Once deployed, go to your service page
2. Click on **"Shell"** tab (top menu)
3. Wait for shell to connect
4. Run this command:
   ```bash
   python seed.py
   ```
5. Wait for completion - should see: "ReSellX database seeded successfully"
6. Type `exit` to close shell

### Step 8: Test Backend

1. Go back to service page
2. At the top, you'll see your service URL (e.g., `https://resellx-backend.onrender.com`)
3. Click on the URL or copy it
4. Add `/api/health` to the end
5. Visit: `https://YOUR-SERVICE-URL.onrender.com/api/health`
6. Should see: `{"status":"ok","service":"ReSellX API",...}`

**✅ Backend is LIVE! Save your backend URL!**

Example: `https://resellx-backend-xyz.onrender.com`

---

## PART 2: Frontend Deployment (Vercel)

### Step 9: Update Frontend Configuration

**IMPORTANT:** We need to update the frontend to use your backend URL.

In your local project:

1. Open `frontend/.env.production`
2. Replace with YOUR actual backend URL:
   ```env
   VITE_API_URL=https://YOUR-BACKEND-URL.onrender.com
   ```
   Example: `VITE_API_URL=https://resellx-backend-xyz.onrender.com`

3. Save the file
4. Commit and push:
   ```bash
   git add frontend/.env.production
   git commit -m "Update frontend with backend URL"
   git push origin main
   ```

### Step 10: Install Vercel CLI

Open PowerShell in your project root:

```powershell
npm install -g vercel
```

Wait for installation to complete.

### Step 11: Deploy Frontend to Vercel

```powershell
cd frontend
vercel
```

You'll be asked several questions:

**Question 1:** "Set up and deploy?"
- Answer: **Y** (Yes)

**Question 2:** "Which scope?"
- Select your account (use arrow keys, press Enter)

**Question 3:** "Link to existing project?"
- Answer: **N** (No)

**Question 4:** "What's your project's name?"
- Enter: **resellx** (or any name you like)

**Question 5:** "In which directory is your code located?"
- Press Enter (it will use current directory `./`)

**Question 6:** "Want to override the settings?"
- Answer: **N** (No)

Wait 2-3 minutes for deployment...

### Step 12: Deploy to Production

After preview deployment succeeds, run:

```powershell
vercel --prod
```

This deploys to production. Wait 2-3 minutes.

You'll get a URL like: `https://resellx.vercel.app`

**✅ Frontend is LIVE! Save your frontend URL!**

---

## PART 3: Connect Frontend & Backend

### Step 13: Update Backend CORS

Now we need to tell the backend to accept requests from your frontend.

1. Go back to Render Dashboard
2. Go to your backend service
3. Click **"Environment"** tab (left sidebar)
4. Find **CORS_ORIGINS** variable
5. Click **"Edit"**
6. Update value to include YOUR actual Vercel URL:
   ```
   https://YOUR-FRONTEND-URL.vercel.app
   ```
   Example: `https://resellx-abc123.vercel.app`

7. Click **"Save Changes"**
8. Service will automatically redeploy (wait 2-3 minutes)

---

## PART 4: Test Your Live Application

### Step 14: Visit Your Application

1. Open browser
2. Go to your Vercel URL: `https://YOUR-FRONTEND-URL.vercel.app`
3. You should see the ReSellX landing page!

### Step 15: Test Login

Try logging in with demo account:

**Buyer Account:**
- Email: `buyer.demo@resellx.in`
- Password: `Buyer@ReSellX2026`

**Seller Account:**
- Email: `kanke.mandi@resellx.in`
- Password: `Seller@ReSellX2026`

**Admin Account:**
- Email: `admin@resellx.in`
- Password: `Admin@ReSellX2026`

### Step 16: Test Features

- ✅ Browse products (should see 26 items)
- ✅ Add to cart
- ✅ Create order
- ✅ View seller dashboard
- ✅ View admin dashboard

---

## 🎉 YOUR LIVE LINKS

**Frontend (User App):** https://YOUR-FRONTEND-URL.vercel.app
**Backend (API):** https://YOUR-BACKEND-URL.onrender.com
**API Documentation:** https://YOUR-BACKEND-URL.onrender.com/docs

---

## 🐛 Troubleshooting

### Frontend shows "Cannot connect to server"
- Check backend CORS_ORIGINS includes your frontend URL
- Check frontend .env.production has correct backend URL
- Wait 30 seconds for Render cold start (free tier)

### Backend 404 or 503 errors
- Wait 30-60 seconds (cold start on free tier)
- Check Render logs for errors
- Verify all environment variables are set

### Database connection errors
- Verify DATABASE_URL is correct
- Check PostgreSQL instance is running in Render
- Run `python seed.py` again in Shell

### Images not loading
- Images are stored locally on Render (free tier has limited storage)
- For production, consider using Cloudinary or AWS S3

---

## 📝 Important Notes

### Free Tier Limitations

**Render Free Tier:**
- Spins down after 15 minutes of inactivity
- First request after sleep takes 30-60 seconds (cold start)
- 750 hours/month (always-on if only service)
- 100 GB bandwidth/month

**Vercel Free Tier:**
- Always fast (no cold starts)
- 100 GB bandwidth/month
- Unlimited deployments

### Upgrading

When you need better performance:
- Render Starter: $7/month (always-on, no cold starts)
- Vercel Pro: $20/month (more bandwidth, team features)

---

## ✅ Deployment Checklist

- [ ] Render account created
- [ ] PostgreSQL database created
- [ ] Backend service deployed to Render
- [ ] Database seeded successfully
- [ ] Backend health check passes
- [ ] Frontend .env.production updated
- [ ] Frontend deployed to Vercel
- [ ] CORS updated with Vercel URL
- [ ] Can access frontend URL
- [ ] Can login with demo accounts
- [ ] Can browse products
- [ ] All features working

---

## 🎊 Congratulations!

Your ReSellX marketplace is now LIVE and accessible worldwide!

Share your links:
- **App:** https://YOUR-FRONTEND-URL.vercel.app
- **API Docs:** https://YOUR-BACKEND-URL.onrender.com/docs

---

**Next Steps:**
- Share with users for testing
- Gather feedback
- Monitor Render logs for errors
- Check Vercel analytics for usage
- Plan for scaling when needed
