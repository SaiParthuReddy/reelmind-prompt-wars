# Browser Console and Execution Verifier
$edgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$url = "http://localhost:8080/index.html"

Write-Host "Launching Edge headless test on $url..." -ForegroundColor Cyan
$processInfo = New-Object System.Diagnostics.ProcessStartInfo
$processInfo.FileName = $edgePath
$processInfo.Arguments = "--headless --disable-gpu --virtual-time-budget=15000 --dump-dom `"$url`""
$processInfo.RedirectStandardOutput = $true
$processInfo.RedirectStandardError = $true
$processInfo.UseShellExecute = $false
$process = [System.Diagnostics.Process]::Start($processInfo)
$stdout = $process.StandardOutput.ReadToEnd()
$stderr = $process.StandardError.ReadToEnd()
$process.WaitForExit()

Write-Host "DOM Characters Loaded: $($stdout.Length)" -ForegroundColor Green

# Check for crucial rendered elements
$checks = @(
    "ReelMind",
    "Prompt Wars Edition",
    "Deep Intent Showcase",
    "Deep Intent Synthesis",
    "Naive Surface Recommendation",
    "Evidence Behind The Broader Interest",
    "CURRENT REEL:",
    "INTEREST DETECTED:",
    "RECOMMENDED TECH REEL:",
    "WHY THIS RECOMMENDATION:",
    "100% SPEC PASS"
)

$allPassed = $true
foreach ($c in $checks) {
    if ($stdout.Contains($c)) {
        Write-Host "  [OK] Rendered '$c'" -ForegroundColor Green
    } else {
        Write-Host "  [FAIL] Missing '$c' in rendered DOM!" -ForegroundColor Red
        $allPassed = $false
    }
}

if ($stdout.Contains("Engine: Gemini AI") -or $stdout.Contains("Engine: Demo Fallback")) {
    Write-Host "  [OK] Rendered Engine Status Indicator" -ForegroundColor Green
} else {
    Write-Host "  [FAIL] Missing Engine Status Indicator in rendered DOM!" -ForegroundColor Red
    $allPassed = $false
}

if (-not $allPassed) {
    exit 1
}

Write-Host "`nAll Headless Browser DOM checks passed 100%!" -ForegroundColor Green
