param(
    [switch]$SkipMatrix,
    [switch]$Quiet
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$log = Join-Path $root "verify-all.log"
if (Test-Path $log) { Remove-Item $log -Force }
function Write-Step([string]$message) {
    Write-Host $message
    Add-Content -Path $log -Value $message
}

Write-Step "== Mermaid validation =="
$out = & node scripts/validate-mermaid.mjs 2>&1 | Out-String
if (-not $Quiet) { Write-Host $out }
Add-Content -Path $log -Value $out
if ($LASTEXITCODE -ne 0) { Write-Host "FAILED: validate-mermaid.mjs" -ForegroundColor Red; exit $LASTEXITCODE }

Write-Step "== Repository links / handbook IDs =="
$out = & node scripts/check_repo.mjs 2>&1 | Out-String
if (-not $Quiet) { Write-Host $out }
Add-Content -Path $log -Value $out
if ($LASTEXITCODE -ne 0) { Write-Host "FAILED: check_repo.mjs" -ForegroundColor Red; exit $LASTEXITCODE }

Write-Step "== Research-to-engineering evidence bridge =="
$out = & node scripts/build-evidence-bridge.mjs --check 2>&1 | Out-String
if (-not $Quiet) { Write-Host $out }
Add-Content -Path $log -Value $out
if ($LASTEXITCODE -ne 0) { Write-Host "FAILED: build-evidence-bridge.mjs --check" -ForegroundColor Red; exit $LASTEXITCODE }

Write-Step "== Forbidden proprietary token check =="
$out = & node scripts/check-forbidden-tokens.mjs 2>&1 | Out-String
if (-not $Quiet) { Write-Host $out }
Add-Content -Path $log -Value $out
if ($LASTEXITCODE -ne 0) { Write-Host "FAILED: check-forbidden-tokens.mjs" -ForegroundColor Red; exit $LASTEXITCODE }

Write-Step "== Level-chain validation =="
$out = & node scripts/validate-level-chains.mjs 2>&1 | Out-String
if (-not $Quiet) { Write-Host $out }
Add-Content -Path $log -Value $out
if ($LASTEXITCODE -ne 0) { Write-Host "FAILED: validate-level-chains.mjs" -ForegroundColor Red; exit $LASTEXITCODE }

$scriptDir = Join-Path $root ".specify\extensions\v-model\scripts\powershell"
$validators = @(
    "validate-artifact-status.ps1",
    "validate-requirement-coverage.ps1",
    "validate-system-coverage.ps1",
    "validate-architecture-coverage.ps1",
    "validate-module-coverage.ps1",
    "validate-hazard-coverage.ps1"
)

$specRoot = Join-Path $root "specs"
if (Test-Path $specRoot) {
    $specs = Get-ChildItem -Path $specRoot -Directory | Sort-Object Name
    foreach ($spec in $specs) {
        $vdir = Join-Path $spec.FullName "v-model"
        if (-not (Test-Path (Join-Path $vdir "requirements.md"))) { continue }
        Write-Step "== V-Model: $($spec.Name) =="
        foreach ($validator in $validators) {
            $path = Join-Path $scriptDir $validator
            if (-not (Test-Path $path)) {
                Write-Step "SKIP missing validator $validator"
                continue
            }
            $res = & powershell -NoProfile -ExecutionPolicy Bypass -File $path $vdir 2>&1 | Out-String
            if (-not $Quiet) { Write-Host $res }
            Add-Content -Path $log -Value ("[" + $validator + "] " + $res)
            if ($LASTEXITCODE -ne 0) {
                Write-Host "FAILED: $validator for $($spec.Name) (exit $LASTEXITCODE)" -ForegroundColor Red
                exit $LASTEXITCODE
            }
        }
        if (-not $SkipMatrix) {
            # Build into a temp file so validation never rewrites committed
            # traceability matrices (which carry curated title/metadata headers).
            $matrix = Join-Path ([System.IO.Path]::GetTempPath()) ("vmodel-matrix-" + $spec.Name + ".md")
            $res = & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $scriptDir "build-matrix.ps1") $vdir -Output $matrix 2>&1 | Out-String
            if (-not $Quiet) { Write-Host $res }
            Add-Content -Path $log -Value ("[build-matrix] " + $res)
            if ($LASTEXITCODE -ne 0) {
                Write-Host "FAILED: build-matrix.ps1 for $($spec.Name) (exit $LASTEXITCODE)" -ForegroundColor Red
                exit $LASTEXITCODE
            }
        }
    }
}

Write-Step "ALL VALIDATIONS PASSED"
exit 0
