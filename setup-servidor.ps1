# ============================================================
# JOYA COLONIAL ERP - Instalador Automático para Windows Server
# ============================================================
$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $RootDir

Write-Host "=== 1. Verificando requisitos (Docker, Node.js, Supabase CLI) ===" -ForegroundColor Cyan

# Verificar Docker
try {
    docker info | Out-Null
} catch {
    Write-Host "ERROR: Docker Desktop no esta corriendo. Abre Docker Desktop e intenta de nuevo." -ForegroundColor Red
    exit 1
}

# Verificar Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: Node.js no esta instalado. Instala Node.js 20+ e intenta de nuevo." -ForegroundColor Red
    exit 1
}

# Instalar Supabase CLI si falta
if (-not (Get-Command supabase -ErrorAction SilentlyContinue)) {
    Write-Host "Instalando Supabase CLI globalmente..." -ForegroundColor Yellow
    npm install -g supabase
}

Write-Host "=== 2. Levantando Supabase local (puerto DB: 54422, Studio: 54423) ===" -ForegroundColor Cyan
supabase start

Write-Host "=== 3. Restaurando base de datos desde backend/prisma/backup_joya.sql ===" -ForegroundColor Cyan
$BackupFile = Join-Path $RootDir "backend\prisma\backup_joya.sql"
if (Test-Path $BackupFile) {
    Get-Content $BackupFile -Raw | docker exec -i supabase_db_bd_joya psql -U postgres -d postgres
    Write-Host "Base de datos restaurada correctamente." -ForegroundColor Green
} else {
    Write-Host "AVISO: No se encontro $BackupFile. Se usara prisma db push." -ForegroundColor Yellow
}

Write-Host "=== 4. Configurando backend/.env ===" -ForegroundColor Cyan
$EnvPath = Join-Path $RootDir "backend\.env"
if (-not (Test-Path $EnvPath)) {
    @"
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:54422/postgres?schema=public"
JWT_SECRET="joya_colonial_jwt_secret_2026_innova_group_ca"
JWT_REFRESH_SECRET="joya_colonial_refresh_secret_2026_innova_group_ca"
PORT=3001
UPLOAD_DIR="./uploads"
FRONTEND_URL="http://localhost:3000,https://edsondesignervzla.github.io"
"@ | Set-Content -Path $EnvPath -Encoding UTF8
    Write-Host "Archivo backend/.env creado." -ForegroundColor Green
} else {
    Write-Host "backend/.env ya existe, se conserva." -ForegroundColor Yellow
}

Write-Host "=== 5. Instalando dependencias y compilando Backend ===" -ForegroundColor Cyan
Set-Location (Join-Path $RootDir "backend")
npm install
npx prisma generate
npm run build

Write-Host "=== 6. Instalando dependencias y compilando Frontend ===" -ForegroundColor Cyan
Set-Location (Join-Path $RootDir "frontend")
if (-not (Test-Path ".env.local")) {
    Copy-Item ".env.example" ".env.local"
}
npm install
npm run build

Set-Location $RootDir
Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host " INSTALACION COMPLETADA EN WINDOWS SERVER" -ForegroundColor Green
Write-Host " - Supabase Studio: http://127.0.0.1:54423" -ForegroundColor White
Write-Host " - Base de Datos:   postgresql://postgres:postgres@127.0.0.1:54422/postgres" -ForegroundColor White
Write-Host " - Para iniciar el sistema ejecuta: .\iniciar-servidor.ps1" -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Green
