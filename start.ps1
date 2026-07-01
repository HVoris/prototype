param([switch]$NoFrontend)

Write-Host ""
Write-Host "  Ava - Business Advisor AI" -ForegroundColor Cyan
Write-Host "  " -ForegroundColor Cyan
Write-Host ""

$backendDir = Join-Path $PSScriptRoot "backend"
$frontendDir = Join-Path $PSScriptRoot "frontend"

Write-Host "  [1/2] Starting backend..." -ForegroundColor Yellow
$job1 = Start-Job -Name "ava-backend" -ScriptBlock {
    param($dir)
    Set-Location $dir
    & "venv\Scripts\python.exe" -m uvicorn main:app --host 127.0.0.1 --port 8000
} -ArgumentList $backendDir

Start-Sleep -Seconds 4
try {
    $null = Invoke-WebRequest -Uri "http://127.0.0.1:8000/health" -UseBasicParsing -TimeoutSec 3
    Write-Host "  [OK] Backend running on http://127.0.0.1:8000" -ForegroundColor Green
} catch {
    Write-Host "  [FAIL] Backend didn't start. Run manually from backend/ folder:" -ForegroundColor Red
    Write-Host "         venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000" -ForegroundColor Gray
}

if (-not $NoFrontend) {
    Write-Host "  [2/2] Starting frontend..." -ForegroundColor Yellow
    $job2 = Start-Job -Name "ava-frontend" -ScriptBlock {
        param($dir)
        Set-Location $dir
        npx vite
    } -ArgumentList $frontendDir
    Start-Sleep -Seconds 3
    Write-Host "  [OK] Open http://localhost:5173 in your browser" -ForegroundColor Green
}

Write-Host ""
Write-Host "  Press Ctrl+C to stop all servers" -ForegroundColor Gray
Write-Host ""

try {
    while ($true) { Start-Sleep -Seconds 1 }
} finally {
    Get-Job -Name "ava-backend", "ava-frontend" -ErrorAction SilentlyContinue | Stop-Job | Remove-Job
}
