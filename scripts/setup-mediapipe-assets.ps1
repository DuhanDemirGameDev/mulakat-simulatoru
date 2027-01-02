$ErrorActionPreference = 'Stop'

$repo = Split-Path -Parent $PSScriptRoot
$frontend = Join-Path $repo 'frontend'
$package = Join-Path $frontend 'node_modules/@mediapipe/tasks-vision'
$installedManifest = Join-Path $package 'package.json'
$wasmSource = Join-Path $package 'wasm'
$assetRoot = Join-Path $frontend 'public/mediapipe'
$wasmTarget = Join-Path $assetRoot 'wasm'
$model = Join-Path $assetRoot 'face_landmarker.task'
$modelUrl = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

$frontendManifest = Get-Content -LiteralPath (Join-Path $frontend 'package.json') -Raw | ConvertFrom-Json
$expectedVersion = $frontendManifest.dependencies.'@mediapipe/tasks-vision'
if (-not (Test-Path -LiteralPath $installedManifest -PathType Leaf)) {
    throw 'Run pnpm --dir frontend install --frozen-lockfile first.'
}
$installedVersion = (Get-Content -LiteralPath $installedManifest -Raw | ConvertFrom-Json).version
if ($installedVersion -ne $expectedVersion) {
    throw 'The installed MediaPipe package must match the exact frontend pin.'
}
$wasmFiles = Get-Item -LiteralPath @(
    (Join-Path $wasmSource 'vision_wasm_internal.js'),
    (Join-Path $wasmSource 'vision_wasm_internal.wasm')
)

$sources = Get-Content -LiteralPath (Join-Path $repo 'ml/configs/ravdess_sources.json') -Raw | ConvertFrom-Json
$expectedHash = $sources.sha256.'face_landmarker.task'
New-Item -ItemType Directory -Force -Path $wasmTarget | Out-Null

if (-not (Test-Path -LiteralPath $model -PathType Leaf)) {
    $download = Join-Path $assetRoot ('.download-' + [guid]::NewGuid() + '.task')
    try {
        Invoke-WebRequest -UseBasicParsing -Uri $modelUrl -OutFile $download
        if ((Get-FileHash -LiteralPath $download -Algorithm SHA256).Hash -ne $expectedHash) {
            throw 'Downloaded Face Landmarker model does not match the RAVDESS checksum.'
        }
        Move-Item -LiteralPath $download -Destination $model
    } finally {
        if (Test-Path -LiteralPath $download) { Remove-Item -LiteralPath $download }
    }
}

if ((Get-FileHash -LiteralPath $model -Algorithm SHA256).Hash -ne $expectedHash) {
    throw 'Existing frontend model does not match the RAVDESS checksum. Move it aside and rerun setup.'
}

$wasmFiles | Copy-Item -Destination $wasmTarget -Force
Write-Output "MediaPipe $installedVersion assets ready. Face Landmarker SHA-256 $expectedHash"
