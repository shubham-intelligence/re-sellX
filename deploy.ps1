# ReSellX Deployment Script
# This script prepares and deploys the application

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  ReSellX Deployment Preparation" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if git is initialized
if (-not (Test-Path .git)) {
    Write-Host "Git repository not initialized. Initializing..." -ForegroundColor Yellow
    git init
    git add .
    git commit -m "Initial commit - ReSellX marketplace"
    Write-Host "✓ Git initialized" -ForegroundColor Green
} else {
    Write-Host "✓ Git repository exists" -ForegroundColor Green
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Pre-Deployment Checks" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if frontend builds successfully
Write-Host "Building frontend..." -ForegroundColor Yellow
Set-Location frontend
$buildResult = npm run build 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Frontend build successful" -ForegroundColor Green
} else {
    Write-Host "✗ Frontend build failed" -ForegroundColor Red
    Write-Host $buildResult
    Set-Location ..
    exit 1
}
Set-Location ..

# Check if backend tests pass
Write-Host ""
Write-Host "Running backend tests..." -ForegroundColor Yellow
Set-Location backend
$testResult = .\.venv\Scripts\python.exe -m pytest tests/test_api.py -v 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Backend tests passed" -ForegroundColor Green
} else {
    Write-Host "✗ Backend tests failed" -ForegroundColor Red
    Write-Host $testResult
    Set-Location ..
    exit 1
}
Set-Location ..

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Deployment Preparation Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

Write-Host "Next Steps:" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Push to GitHub:" -ForegroundColor White
Write-Host "   git remote add origin https://github.com/YOUR_USERNAME/resellx.git" -ForegroundColor Gray
Write-Host "   git branch -M main" -ForegroundColor Gray
Write-Host "   git push -u origin main" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Deploy Backend to Render:" -ForegroundColor White
Write-Host "   - Go to https://dashboard.render.com" -ForegroundColor Gray
Write-Host "   - Click 'New +' → 'Web Service'" -ForegroundColor Gray
Write-Host "   - Connect your GitHub repository" -ForegroundColor Gray
Write-Host "   - Root Directory: backend" -ForegroundColor Gray
Write-Host "   - Build Command: pip install -r requirements.txt" -ForegroundColor Gray
Write-Host "   - Start Command: uvicorn app.main:app --host 0.0.0.0 --port `$PORT" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Deploy Frontend to Vercel:" -ForegroundColor White
Write-Host "   - Install Vercel CLI: npm install -g vercel" -ForegroundColor Gray
Write-Host "   - cd frontend" -ForegroundColor Gray
Write-Host "   - vercel" -ForegroundColor Gray
Write-Host "   - vercel --prod" -ForegroundColor Gray
Write-Host ""
Write-Host "Or see DEPLOYMENT_GUIDE.md for detailed instructions" -ForegroundColor Yellow
Write-Host ""
