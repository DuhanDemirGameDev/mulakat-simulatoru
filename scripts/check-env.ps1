# Gerekli programları ve yerel ayarları denetler. Hiçbir şey kurmaz veya değiştirmez.
# Çalıştırma: powershell -ExecutionPolicy Bypass -File scripts\check-env.ps1

$repo = Split-Path -Parent $PSScriptRoot
$script:missing = 0

function Write-Check([string]$Name, [bool]$Ok, [string]$Detail, [bool]$Required = $true) {
    if ($Ok) { Write-Host "[ TAMAM ] $Name  $Detail" -ForegroundColor Green }
    elseif ($Required) { $script:missing++; Write-Host "[ EKSİK ] $Name  $Detail" -ForegroundColor Red }
    else { Write-Host "[ BİLGİ ] $Name  $Detail" -ForegroundColor Yellow }
}

function Get-ToolVersion([string]$Command, [string[]]$Arguments) {
    if (-not (Get-Command $Command -ErrorAction SilentlyContinue)) { return $null }
    $text = (& $Command @Arguments | Out-String)
    if ($text -match '(\d+)\.(\d+)(\.\d+)?') { return $Matches[0] }
    return $null
}

$tools = @(
    @{ Name = 'Git';     Command = 'git';    Arguments = @('--version');      Pattern = '^2\.';  Fix = 'winget install Git.Git' },
    @{ Name = 'Git LFS'; Command = 'git';    Arguments = @('lfs', 'version'); Pattern = '^3\.';  Fix = 'winget install GitHub.GitLFS' },
    @{ Name = 'Node.js'; Command = 'node';   Arguments = @('--version');      Pattern = '^26\.'; Fix = 'winget install OpenJS.NodeJS.LTS  (26.x gerekli)' },
    @{ Name = 'pnpm';    Command = 'pnpm';   Arguments = @('--version');      Pattern = '^11\.'; Fix = 'npm install -g pnpm@11.21.0' },
    @{ Name = 'uv';      Command = 'uv';     Arguments = @('--version');      Pattern = '^0\.(1[4-9]|[2-9]\d)'; Fix = 'winget install astral-sh.uv' },
    @{ Name = 'Docker';  Command = 'docker'; Arguments = @('--version');      Pattern = '^\d';   Fix = 'winget install Docker.DockerDesktop' }
)
foreach ($tool in $tools) {
    $version = Get-ToolVersion $tool.Command $tool.Arguments
    if ($version -and $version -match $tool.Pattern) { Write-Check $tool.Name $true $version }
    elseif ($version) { Write-Check $tool.Name $false "$version uygun değil. Çözüm: $($tool.Fix)" }
    else { Write-Check $tool.Name $false "Çözüm: $($tool.Fix)" }
}

if (Get-Command docker -ErrorAction SilentlyContinue) {
    $server = docker info --format '{{.ServerVersion}}' 2>$null
    if ($server) { Write-Check 'Docker motoru' $true $server }
    else { Write-Check 'Docker motoru' $false 'Docker Desktop uygulamasını açın' }
}

if (Test-Path (Join-Path $repo '.env')) { Write-Check '.env dosyası' $true '' }
else { Write-Check '.env dosyası' $false 'Çözüm: Copy-Item .env.example .env' }

foreach ($entry in @(@{ Port = 8000; Use = 'API' }, @{ Port = 5173; Use = 'web' })) {
    if (Get-NetTCPConnection -LocalPort $entry.Port -State Listen -ErrorAction SilentlyContinue) {
        Write-Check "Port $($entry.Port)" $false "$($entry.Use) portu dolu; proje zaten çalışıyor olabilir" $false
    }
}

$unity = Get-ChildItem 'C:\Program Files\Unity\Hub\Editor' -Directory -Filter '6000.3.*' -ErrorAction SilentlyContinue |
    Where-Object { Test-Path (Join-Path $_.FullName 'Editor\Data\PlaybackEngines\WebGLSupport') } |
    Select-Object -First 1
if ($unity) { Write-Check 'Unity 6.3 LTS + Web' $true $unity.Name }
else { Write-Check 'Unity 6.3 LTS + Web' $false 'şimdilik gerekmez; docs/kurulum.md bölüm 6' $false }

Write-Host ''
if ($script:missing) { Write-Host "$($script:missing) eksik var." -ForegroundColor Red; exit 1 }
Write-Host 'Ortam hazır.' -ForegroundColor Green
exit 0
