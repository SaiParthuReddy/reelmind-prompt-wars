# ReelMind Local PowerShell HTTP Server & Server-Side Gemini AI Gateway
param(
    [int]$Port = 8080
)

$baseDir = $PSScriptRoot
if (-not $baseDir) { $baseDir = Get-Location }

# Load .env file if present in the workspace
$envFilePath = Join-Path $baseDir ".env"
if (Test-Path $envFilePath) {
    Get-Content $envFilePath | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line -match "^([A-Za-z0-9_]+)\s*=\s*(.*)$") {
            $name = $matches[1].Trim()
            $val = $matches[2].Trim().Trim('"').Trim("'")
            [System.Environment]::SetEnvironmentVariable($name, $val, "Process")
        }
    }
}

# Load System Prompt from prompt_spec.txt
$specPath = Join-Path $baseDir "prompt_spec.txt"
$SYSTEM_INSTRUCTION = if (Test-Path $specPath) { [System.IO.File]::ReadAllText($specPath, [System.Text.Encoding]::UTF8) } else { "Act as an AI Recommendation Agent." }

$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)

try {
    $listener.Start()
} catch {
    Write-Warning "Port $Port may be in use, trying next port..."
    $Port++
    $prefix = "http://localhost:$Port/"
    $listener = New-Object System.Net.HttpListener
    $listener.Prefixes.Add($prefix)
    $listener.Start()
}

$hasGeminiEnv = -not [string]::IsNullOrWhiteSpace($env:GEMINI_API_KEY)

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   [ReelMind] Server-Side Gemini AI Gateway & Mentor  " -ForegroundColor Magenta
Write-Host "   [Server] Running at: $prefix                         " -ForegroundColor Green
Write-Host "   [KEY] GEMINI_API_KEY Status: $(if ($hasGeminiEnv) { 'CONFIGURED (Active)' } else { 'NOT SET (Demo Fallback Ready)' })" -ForegroundColor $(if ($hasGeminiEnv) { 'Green' } else { 'Yellow' })
Write-Host "   [App] Prompt Wars Edition - Strict Template Compliant    " -ForegroundColor Yellow
Write-Host "   Press Ctrl+C in this terminal to stop the server      " -ForegroundColor DarkGray
Write-Host "==========================================================" -ForegroundColor Cyan

function Get-MimeType($filePath) {
    $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
    switch ($ext) {
        ".html" { return "text/html; charset=utf-8" }
        ".css"  { return "text/css; charset=utf-8" }
        ".js"   { return "application/javascript; charset=utf-8" }
        ".json" { return "application/json; charset=utf-8" }
        ".png"  { return "image/png" }
        ".jpg"  { return "image/jpeg" }
        ".svg"  { return "image/svg+xml" }
        ".ico"  { return "image/x-icon" }
        default { return "text/plain; charset=utf-8" }
    }
}

function Parse-PlainText-Response($text) {
    $res = @{}
    $lines = $text.Split([string[]]@("`r`n", "`n", "`r"), [System.StringSplitOptions]::None)
    $currentKey = $null
    foreach ($line in $lines) {
        if ($line -match "^([A-Z\s]+):\s*(.*)$") {
            $key = $matches[1].Trim()
            $val = $matches[2].Trim()
            switch ($key) {
                "CURRENT REEL" { $res["currentReel"] = $val }
                "INTEREST DETECTED" { $res["interestDetected"] = $val }
                "WHY" { $res["why"] = $val }
                "RECOMMENDED TECH REEL" { $res["recommendedTechReel"] = $val }
                "CATEGORY" { $res["category"] = $val }
                "WHY THIS RECOMMENDATION" { $res["whyThisRecommendation"] = $val }
                "DIFFICULTY" { $res["difficulty"] = $val }
                "CONFIDENCE" { $res["confidence"] = $val }
            }
            $currentKey = $key
        } elseif ($currentKey) {
            if ($currentKey -eq "WHY") {
                $res["why"] = ($res["why"] + " " + $line.Trim()).Trim()
            } elseif ($currentKey -eq "WHY THIS RECOMMENDATION") {
                $res["whyThisRecommendation"] = ($res["whyThisRecommendation"] + " " + $line.Trim()).Trim()
            }
        }
    }
    return $res
}

function Invoke-Gemini-Analysis($reels, $apiKey, $modelName = "gemini-3.6-flash") {
    $payloadJson = $reels | ConvertTo-Json -Depth 6
    $nl = [System.Environment]::NewLine
    $userPrompt = "Here is the student's watched reel session log:" + $nl + $nl + $payloadJson + $nl + $nl + "Analyze this multi-Reel session history, infer latent technical interests beyond surface keywords, detect negative signals/low completion, apply anti-hype filters, and produce the exact template output block."

    $endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + $modelName + ":generateContent?key=" + $apiKey
    $bodyObj = @{
        systemInstruction = @{
            parts = @(@{ text = $SYSTEM_INSTRUCTION })
        }
        contents = @(
            @{
                role = "user"
                parts = @(@{ text = $userPrompt })
            }
        )
        generationConfig = @{
            temperature = 0.2
            topP = 0.8
            maxOutputTokens = 1024
        }
    }
    $body = $bodyObj | ConvertTo-Json -Depth 8

    $response = Invoke-RestMethod -Uri $endpoint -Method Post -Body $body -ContentType "application/json" -TimeoutSec 15
    if ($response.candidates -and $response.candidates.Count -gt 0 -and $response.candidates[0].content.parts -and $response.candidates[0].content.parts.Count -gt 0) {
        $rawText = $response.candidates[0].content.parts[0].text
        return $rawText.Trim()
    }
    throw "Empty response received from Gemini API"
}

while ($listener.IsListening) {
    try {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        # Enable CORS
        $response.AddHeader("Access-Control-Allow-Origin", "*")
        $response.AddHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        $response.AddHeader("Access-Control-Allow-Headers", "Content-Type, Authorization")

        if ($request.HttpMethod -eq "OPTIONS") {
            $response.StatusCode = 200
            $response.Close()
            continue
        }

        $urlPath = $request.Url.LocalPath.TrimStart('/')
        if ([string]::IsNullOrWhiteSpace($urlPath)) {
            $urlPath = "index.html"
        }

        # API Endpoint: Health Check
        if ($urlPath -eq "api/health") {
            $hasEnvKey = -not [string]::IsNullOrWhiteSpace($env:GEMINI_API_KEY)
            $healthObj = @{
                status = "ok"
                app = "ReelMind"
                version = "1.0.0"
                engine = "PromptWars-Compliant"
                geminiConfigured = $hasEnvKey
                activeEngine = if ($hasEnvKey) { "Gemini AI" } else { "Demo Fallback" }
            }
            $json = $healthObj | ConvertTo-Json -Compress
            $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
            $response.Close()
            continue
        }

        # API Endpoint: Configure Server-Side Gemini API Key
        if ($urlPath -eq "api/config" -and $request.HttpMethod -eq "POST") {
            $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
            $reqBody = $reader.ReadToEnd()
            $reader.Close()

            $parsedReq = $null
            try { $parsedReq = $reqBody | ConvertFrom-Json } catch { $parsedReq = $null }

            $newKey = if ($parsedReq -and $parsedReq.apiKey) { $parsedReq.apiKey.Trim() } else { "" }
            if (-not [string]::IsNullOrWhiteSpace($newKey)) {
                [System.Environment]::SetEnvironmentVariable("GEMINI_API_KEY", $newKey, "Process")
                $envContent = "GEMINI_API_KEY=" + $newKey
                [System.IO.File]::WriteAllText((Join-Path $baseDir ".env"), $envContent, [System.Text.Encoding]::UTF8)
                Write-Host "  [KEY] Server-side GEMINI_API_KEY configured and persisted to .env" -ForegroundColor Green
                $resObj = @{
                    status = "ok"
                    geminiConfigured = $true
                    message = "Gemini API key configured securely on the server."
                }
            } else {
                $resObj = @{
                    status = "ok"
                    geminiConfigured = (-not [string]::IsNullOrWhiteSpace($env:GEMINI_API_KEY))
                    message = "No change made."
                }
            }

            $json = $resObj | ConvertTo-Json -Compress
            $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
            $response.Close()
            continue
        }

        # API Endpoint: Analyze Reel Session
        if ($urlPath -eq "api/analyze" -and $request.HttpMethod -eq "POST") {
            $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
            $reqBody = $reader.ReadToEnd()
            $reader.Close()

            $parsedReq = $null
            try {
                $parsedReq = $reqBody | ConvertFrom-Json
            } catch {
                $parsedReq = $null
            }

            $reels = if ($parsedReq -and $parsedReq.reels) { $parsedReq.reels } else { @() }
            $apiKey = if (-not [string]::IsNullOrWhiteSpace($env:GEMINI_API_KEY)) { $env:GEMINI_API_KEY } elseif ($parsedReq -and $parsedReq.apiKey) { $parsedReq.apiKey } else { "" }
            $model = if ($parsedReq -and $parsedReq.model) { $parsedReq.model } else { "gemini-3.6-flash" }

            $result = @{}
            $usedSource = "fallback"
            $geminiError = $null

            if (-not [string]::IsNullOrWhiteSpace($apiKey) -and $reels.Count -gt 0) {
                try {
                    $rawGeminiText = Invoke-Gemini-Analysis -reels $reels -apiKey $apiKey -modelName $model
                    if (-not [string]::IsNullOrWhiteSpace($rawGeminiText)) {
                        $parsedFields = Parse-PlainText-Response $rawGeminiText
                        $result = @{
                            status = "success"
                            source = "gemini"
                            model = $model
                            plainText = $rawGeminiText
                            structured = $parsedFields
                        }
                        $usedSource = "gemini"
                        Write-Host "  [AI] Gemini recommendation generated successfully ($model)" -ForegroundColor Green
                    }
                } catch {
                    $geminiError = $_.Exception.Message
                    Write-Warning "Gemini API call failed: $geminiError. Failing over to deterministic fallback engine."
                    $usedSource = "fallback"
                }
            }

            if ($usedSource -eq "fallback") {
                $result = @{
                    status = if ($geminiError) { "error" } else { "fallback" }
                    source = "fallback"
                    model = "deterministic-fallback"
                    error = $geminiError
                    message = if ($geminiError) { "Gemini API call failed: " + $geminiError + ". Showing Demo Fallback recommendation." } elseif ([string]::IsNullOrWhiteSpace($apiKey)) { "GEMINI_API_KEY environment variable not configured. Running in Demo Fallback mode." } else { "Fallback mode active." }
                }
            }

            $json = $result | ConvertTo-Json -Depth 6
            $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
            $response.Close()
            continue
        }

        # Static File Resolution
        $localPath = Join-Path $baseDir $urlPath
        if (Test-Path $localPath -PathType Leaf) {
            $buffer = [System.IO.File]::ReadAllBytes($localPath)
            $response.ContentType = Get-MimeType $localPath
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
        } else {
            $response.StatusCode = 404
            $msg = "404 Not Found: " + $urlPath
            $buffer = [System.Text.Encoding]::UTF8.GetBytes($msg)
            $response.ContentType = "text/plain; charset=utf-8"
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
        }
        $response.Close()
    } catch {
        break
    }
}
