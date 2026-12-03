# ============================================================
# JOYA COLONIAL ERP - Arranque rapido en Windows Server
# ============================================================
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $RootDir

Write-Host "Iniciando Supabase local..." -ForegroundColor Cyan
supabase start

Write-Host "Iniciando Backend NestJS en puerto 3001..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RootDir\backend'; node --env-file=.env dist/main.js"

Write-Host "Iniciando Frontend Next.js en puerto 3000..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RootDir\frontend'; npm run start"

if (Get-Command cloudflared -ErrorAction SilentlyContinue) {
    if (Test-Path "$env:USERPROFILE\.cloudflared\config.yml") {
        Write-Host "Iniciando tunel fijo Cloudflare (api-joya.signummotorven.com)..." -ForegroundColor Cyan
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "cloudflared tunnel run joya-api"
    } else {
        Write-Host "Iniciando tunel rapido Cloudflare hacia puerto 3001..." -ForegroundColor Cyan
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "cloudflared tunnel --url http://127.0.0.1:3001 --no-autoupdate"
    }
}

Write-Host "Servicios iniciados en ventanas separadas." -ForegroundColor Green
