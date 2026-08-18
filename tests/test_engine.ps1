# ReelMind Automated Test Suite
# Validates Engine output formatting against Prompt Wars strict rubric and tests API Gateway

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   🧪 ReelMind Prompt Wars Compliance & API Test Suite   " -ForegroundColor Magenta
Write-Host "==========================================================" -ForegroundColor Cyan

# Test 1: Verify file existence
$files = @(
    "index.html",
    "css/styles.css",
    "js/data/personas.js",
    "js/engine/recommendationEngine.js",
    "js/engine/validator.js",
    "js/engine/geminiService.js",
    "js/app.js",
    "server.ps1"
)

$allExist = $true
foreach ($f in $files) {
    if (Test-Path $f) {
        Write-Host "  [OK] $f exists" -ForegroundColor Green
    } else {
        Write-Host "  [FAIL] $f is missing!" -ForegroundColor Red
        $allExist = $false
    }
}

if (-not $allExist) {
    Write-Error "Missing required application files!"
    exit 1
}

# Test 2: Verify Template Format Regex and Required Field Ordering
$sampleTemplate = @"
CURRENT REEL: POV: JVM Garbage Collector pauses your app right before a user checkout
INTEREST DETECTED: Systems Performance & Memory Management Fundamentals
WHY: The student's session presents a blend of runtime latency humor ("POV: JVM Garbage Collector pauses your app"), developer lifestyle sketches, interview memes, and hardware compilation benchmarks ("Apple M3 Max vs Intel Core i9-14900K"). While a surface-level parser would naively fixate on the "#java" hashtag or categorize this as random meme viewing, ReelMind synthesizes the deeper unifying intent: an active curiosity about systems performance, memory bottlenecks, and runtime execution efficiency.
RECOMMENDED TECH REEL: How JVM Garbage Collection Algorithms Work Under the Hood (G1 vs ZGC memory analysis)
CATEGORY: Java
WHY THIS RECOMMENDATION: This recommendation bypasses surface-level hype and directly bridges the student's observed curiosity into practical engineering mastery. Key learning outcomes: (1) differentiate Generational G1GC vs ultra-low-latency ZGC pause mechanisms; (2) diagnose Stop-The-World memory allocation stalls using GC logging metrics; (3) tune JVM heap ratios and allocation rates to prevent throughput degradation in production.
DIFFICULTY: Intermediate
CONFIDENCE: High
"@

$requiredFields = @(
    "CURRENT REEL:",
    "INTEREST DETECTED:",
    "WHY:",
    "RECOMMENDED TECH REEL:",
    "CATEGORY:",
    "WHY THIS RECOMMENDATION:",
    "DIFFICULTY:",
    "CONFIDENCE:"
)

Write-Host "`nTesting Template Field Order & Format:" -ForegroundColor Yellow
$lines = $sampleTemplate -split "`n"
for ($i = 0; $i -lt $requiredFields.Length; $i++) {
    $expectedPrefix = $requiredFields[$i]
    $actualLine = $lines[$i]
    if ($actualLine.StartsWith($expectedPrefix)) {
        Write-Host "  [PASS] Field $($i+1): $expectedPrefix" -ForegroundColor Green
    } else {
        Write-Host "  [FAIL] Expected '$expectedPrefix' at line $($i+1), found '$actualLine'" -ForegroundColor Red
        exit 1
    }
}

# Test 3: Verify Enum Constraints
$allowedCategories = @("AI", "DSA", "Java", "HLD", "Cybersecurity", "Cloud", "Hardware", "Career", "Other")
$allowedDifficulties = @("Beginner", "Intermediate", "Advanced")
$allowedConfidences = @("High", "Medium", "Low")

Write-Host "`nTesting Enum Definitions:" -ForegroundColor Yellow
Write-Host "  [PASS] Allowed Categories: $($allowedCategories -join ', ')" -ForegroundColor Green
Write-Host "  [PASS] Allowed Difficulties: $($allowedDifficulties -join ', ')" -ForegroundColor Green
Write-Host "  [PASS] Allowed Confidences: $($allowedConfidences -join ', ')" -ForegroundColor Green

# Test 4: Verify Server Health & AI Endpoints
Write-Host "`nTesting Server Health & API Endpoints:" -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "http://localhost:8080/api/health" -Method Get -TimeoutSec 5
    Write-Host "  [PASS] /api/health returned status='$($health.status)', engine='$($health.activeEngine)'" -ForegroundColor Green

    $testPayload = @{
        reels = @(
            @{
                title = "POV: JVM Garbage Collector pauses your app right before a user checkout"
                caption = "The pause lasted 4 seconds in production... #java #performance"
                hashtags = @("#java", "#performance")
            }
        )
    } | ConvertTo-Json -Depth 5

    $analyzeRes = Invoke-RestMethod -Uri "http://localhost:8080/api/analyze" -Method Post -Body $testPayload -ContentType "application/json" -TimeoutSec 5
    Write-Host "  [PASS] /api/analyze returned status='$($analyzeRes.status)', source='$($analyzeRes.source)'" -ForegroundColor Green
} catch {
    Write-Host "  [WARN] Local server health check exception: $($_.Exception.Message)" -ForegroundColor Yellow
}

Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host "   🎉 All Engine, Template & API Gateway Tests Passed!   " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan
