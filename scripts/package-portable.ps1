<#
Builds a self-contained, double-click-to-run copy of the app for sharing
with people who don't have Node.js installed. Produces dist\ResumeApp-portable.zip.

Usage: powershell -ExecutionPolicy Bypass -File scripts\package-portable.ps1
#>

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "1/6 Building production bundle..."
npm run build
if ($LASTEXITCODE -ne 0) { throw "next build failed" }

$standalone = Join-Path $root ".next\standalone"

Write-Host "2/6 Copying static assets..."
Copy-Item (Join-Path $root ".next\static") (Join-Path $standalone ".next\static") -Recurse -Force
if (Test-Path (Join-Path $root "public")) {
    Copy-Item (Join-Path $root "public") (Join-Path $standalone "public") -Recurse -Force
}

Write-Host "3/6 Filling gaps left by Next's file tracing (dynamic imports, native deps)..."
$devOnly = Get-Content (Join-Path $PSScriptRoot "dev-only-packages.txt") | Where-Object { $_.Trim() -ne "" }
$mainPkgs = Get-ChildItem (Join-Path $root "node_modules") -Directory | ForEach-Object { $_.Name }
$tracedPkgs = Get-ChildItem (Join-Path $standalone "node_modules") -Directory | ForEach-Object { $_.Name }
$missing = $mainPkgs | Where-Object { $tracedPkgs -notcontains $_ -and $devOnly -notcontains $_ }
foreach ($pkg in $missing) {
    $src = Join-Path $root "node_modules\$pkg"
    $dst = Join-Path $standalone "node_modules\$pkg"
    Copy-Item $src $dst -Recurse -Force
}
Write-Host "   Copied $($missing.Count) additional packages."

Write-Host "3b/6 Patching Turbopack hashed-external aliases (e.g. @react-pdf/renderer-<hash>)..."
# Turbopack's standalone trace sometimes references a package under a
# synthetic hashed name (found in .next/server/**/*.nft.json) without ever
# materializing it, causing "Cannot find package X-<hash>" at runtime. Scan
# the trace manifests for this pattern and duplicate the real package under
# that exact hashed name.
$nftFiles = Get-ChildItem (Join-Path $root ".next\server") -Recurse -Filter "*.nft.json" -ErrorAction SilentlyContinue
$hashPattern = '(@[\w.-]+/[\w.-]+|[\w.-]+)-([a-f0-9]{16})(?=["/])'
$patched = 0
foreach ($file in $nftFiles) {
    $content = Get-Content $file.FullName -Raw
    foreach ($m in [regex]::Matches($content, $hashPattern)) {
        $basePkg = $m.Groups[1].Value
        $aliasName = "$basePkg-$($m.Groups[2].Value)"
        $srcPkg = Join-Path $standalone "node_modules\$basePkg"
        $aliasPath = Join-Path $standalone "node_modules\$aliasName"
        if ((Test-Path $srcPkg) -and (-not (Test-Path $aliasPath))) {
            Copy-Item $srcPkg $aliasPath -Recurse -Force
            $patched++
        }
    }
}
Write-Host "   Patched $patched hashed alias(es)."

Write-Host "4/6 Fetching portable Node.js runtime..."
$cacheDir = Join-Path $root ".cache"
New-Item -ItemType Directory -Force -Path $cacheDir | Out-Null
$nodeVersion = (node -v).TrimStart("v")
$nodeExeCache = Join-Path $cacheDir "node-v$nodeVersion.exe"
if (-not (Test-Path $nodeExeCache)) {
    $zipPath = Join-Path $cacheDir "node.zip"
    $url = "https://nodejs.org/dist/v$nodeVersion/node-v$nodeVersion-win-x64.zip"
    Invoke-WebRequest -Uri $url -OutFile $zipPath
    $extractDir = Join-Path $cacheDir "node-extract"
    Expand-Archive -Path $zipPath -DestinationPath $extractDir -Force
    Copy-Item (Join-Path $extractDir "node-v$nodeVersion-win-x64\node.exe") $nodeExeCache -Force
    Remove-Item $zipPath -Force
    Remove-Item $extractDir -Recurse -Force
}
New-Item -ItemType Directory -Force -Path (Join-Path $standalone "node") | Out-Null
Copy-Item $nodeExeCache (Join-Path $standalone "node\node.exe") -Force

Write-Host "5/6 Adding launcher and instructions..."
Copy-Item (Join-Path $root "portable-assets\Start.bat") (Join-Path $standalone "Start.bat") -Force
Copy-Item (Join-Path $root "portable-assets\README.txt") (Join-Path $standalone "README.txt") -Force

Write-Host "6/6 Zipping..."
$distDir = Join-Path $root "dist"
New-Item -ItemType Directory -Force -Path $distDir | Out-Null
$zipOut = Join-Path $distDir "ResumeApp-portable.zip"
if (Test-Path $zipOut) { Remove-Item $zipOut -Force }
Compress-Archive -Path (Join-Path $standalone "*") -DestinationPath $zipOut -CompressionLevel Optimal

Write-Host ""
Write-Host "Done: $zipOut"
