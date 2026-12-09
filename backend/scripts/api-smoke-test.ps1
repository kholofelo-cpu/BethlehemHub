
$baseUrl = "http://localhost:5000"

$tests = @(
    @{ Name = "API health"; Method = "GET"; Path = "/" },
    @{ Name = "Businesses"; Method = "GET"; Path = "/api/businesses" },
    @{ Name = "Events"; Method = "GET"; Path = "/api/events" },
    @{ Name = "Jobs"; Method = "GET"; Path = "/api/jobs" },
    @{ Name = "Properties"; Method = "GET"; Path = "/api/properties" },
    @{ Name = "News"; Method = "GET"; Path = "/api/news" },
    @{ Name = "Churches"; Method = "GET"; Path = "/api/churches" },
    @{ Name = "Schools"; Method = "GET"; Path = "/api/schools" },
    @{ Name = "Advertisements"; Method = "GET"; Path = "/api/ads" }
)

$passed = 0
$failed = 0

Write-Host "`nBethlehem Hub API Smoke Tests" -ForegroundColor Cyan
Write-Host "================================"

foreach ($test in $tests) {
    try {
        $response = Invoke-WebRequest `
            -Uri "$baseUrl$($test.Path)" `
            -Method $test.Method `
            -UseBasicParsing

        if ($response.StatusCode -eq 200) {
            Write-Host "[PASS] $($test.Name)" -ForegroundColor Green
            $passed++
        }
        else {
            Write-Host "[FAIL] $($test.Name) - HTTP $($response.StatusCode)" -ForegroundColor Red
            $failed++
        }
    }
    catch {
        Write-Host "[FAIL] $($test.Name) - $($_.Exception.Message)" -ForegroundColor Red
        $failed++
    }
}

Write-Host "`n================================"
Write-Host "Passed: $passed" -ForegroundColor Green
Write-Host "Failed: $failed" -ForegroundColor Red
Write-Host "Total:  $($tests.Count)"

if ($failed -gt 0) {
    exit 1
}

Write-Host "`nAll API smoke tests passed!" -ForegroundColor Green
