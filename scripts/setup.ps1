# VenturePilot AI — Windows Setup Script
# Run from the repository root: .\scripts\setup.ps1

param(
    [switch]$SkipFrontend,
    [switch]$SkipBackend,
    [switch]$SkipDb
)

Write-Host "=== VenturePilot AI Setup ===" -ForegroundColor Cyan

# Check prerequisites
function Check-Tool($name, $cmd) {
    try { & $cmd --version 2>&1 | Out-Null; Write-Host "  ✓ $name" -ForegroundColor Green }
    catch { Write-Host "  ✗ $name not found" -ForegroundColor Red; exit 1 }
}

Write-Host "`nChecking prerequisites..."
Check-Tool "Node.js" "node"
Check-Tool "pnpm" "pnpm"
Check-Tool "Python" "python"
Check-Tool "Git" "git"

# Copy .env if not exists
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "`n.env created from .env.example. Please configure your credentials." -ForegroundColor Yellow
    Write-Host "Required: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY"
    Write-Host "Required: ANTHROPIC_API_KEY (or OPENAI_API_KEY)"
}

# Frontend
if (-not $SkipFrontend) {
    Write-Host "`nInstalling frontend dependencies..."
    Set-Location apps/web
    pnpm install
    Set-Location ../..
}

# Backend
if (-not $SkipBackend) {
    Write-Host "`nInstalling backend dependencies..."
    Set-Location services/api
    python -m pip install -r requirements.txt
    Set-Location ../..
}

Write-Host "`n=== Setup complete ===" -ForegroundColor Green
Write-Host @"
Next steps:
  1. Edit .env with your credentials
  2. Run: psql `$DATABASE_URL -f infrastructure/migrations/initial_schema.sql
  3. Start frontend: cd apps/web && pnpm dev
  4. Start API: cd services/api && uvicorn main:app --reload
  5. Start worker: cd services/worker && python worker.py
  6. Open http://localhost:3000
"@
