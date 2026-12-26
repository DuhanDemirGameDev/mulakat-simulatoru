# CI'daki denetimleri yerelde çalıştırır. Docker'da veritabanı açık olmalıdır.
# Çalıştırma: powershell -ExecutionPolicy Bypass -File scripts\test.ps1

$repo = Split-Path -Parent $PSScriptRoot
$failed = @()
Push-Location $repo
try {
    $steps = [ordered]@{
        'Python lint'       = { uv run ruff check . }
        'Python biçim'      = { uv run ruff format --check . }
        'Backend ve ML'     = { uv run pytest -q }
        'Frontend lint'     = { pnpm --dir frontend run lint }
        'Frontend testleri' = { pnpm --dir frontend run test }
        'Frontend derleme'  = { pnpm --dir frontend run build }
        'Uçtan uca'         = { pnpm --dir frontend run e2e }
    }
    foreach ($name in $steps.Keys) {
        Write-Host "`n=== $name ===" -ForegroundColor Cyan
        & $steps[$name]
        if ($LASTEXITCODE -ne 0) { $failed += $name }
    }
}
finally { Pop-Location }

Write-Host ''
if ($failed) { Write-Host "BAŞARISIZ: $($failed -join ', ')" -ForegroundColor Red; exit 1 }
Write-Host 'Bütün denetimler başarılı.' -ForegroundColor Green
exit 0
