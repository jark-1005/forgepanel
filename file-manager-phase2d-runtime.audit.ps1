$ErrorActionPreference = "Stop"

$BaseUrl = "http://localhost:5000/api"
$ProjectId = "6a4bc5b2997b97b0a772e866"
$Email = "admin@forgepanel.local"
$Password = "ForgePanel@12345"

$Passed = 0
$Failed = 0

function Pass-Test([string]$Name) {
    $script:Passed++
    Write-Host "PASS  $Name"
}

function Fail-Test([string]$Name) {
    $script:Failed++
    Write-Host "FAIL  $Name"
}

function Invoke-ApiError {
    param(
        [string]$Method,
        [string]$Uri,
        [object]$Body,
        [hashtable]$Headers
    )

    try {
        $params = @{
            Method = $Method
            Uri = $Uri
            Headers = $Headers
            UseBasicParsing = $true
        }

        if ($null -ne $Body) {
            $params["ContentType"] = "application/json"
            $params["Body"] = ($Body | ConvertTo-Json -Depth 10 -Compress)
        }

        $response = Invoke-WebRequest @params
        return @{
            Status = [int]$response.StatusCode
            Body = [string]$response.Content
        }
    }
    catch {
        $status = 0
        $body = ""

        if ($null -ne $_.Exception.Response) {
            try {
                $status = [int]$_.Exception.Response.StatusCode
            } catch {}

            try {
                $stream = $_.Exception.Response.GetResponseStream()
                if ($null -ne $stream) {
                    $reader = New-Object System.IO.StreamReader($stream)
                    $body = $reader.ReadToEnd()
                    $reader.Close()
                }
            } catch {}
        }

        if ([string]::IsNullOrWhiteSpace($body) -and $_.ErrorDetails.Message) {
            $body = [string]$_.ErrorDetails.Message
        }

        return @{
            Status = $status
            Body = $body
        }
    }
}

function Assert-ErrorContract {
    param(
        [string]$Name,
        [hashtable]$Result,
        [int]$ExpectedStatus,
        [string]$ExpectedMessage
    )

    Write-Host "STATUS: $($Result.Status)"
    Write-Host "BODY:"
    Write-Host $Result.Body
    Write-Host ""
    Write-Host "EXPECTED STATUS: $ExpectedStatus"
    Write-Host "EXPECTED MESSAGE: $ExpectedMessage"
    Write-Host ""

    $statusCheck = $Result.Status -eq $ExpectedStatus
    $messageCheck = $Result.Body.ToLowerInvariant().Contains(
        $ExpectedMessage.ToLowerInvariant()
    )

    Write-Host "STATUS CHECK: $statusCheck"
    Write-Host "MESSAGE CHECK: $messageCheck"
    Write-Host ""

    if ($statusCheck -and $messageCheck) {
        Pass-Test $Name
    } else {
        Fail-Test $Name
    }
}

Write-Host ""
Write-Host "============================================================"
Write-Host "=== FORGEPANEL FILE MANAGER PHASE 2D DELETE RUNTIME AUDIT ==="
Write-Host "============================================================"
Write-Host ""

Write-Host "=== LOGIN ==="
$LoginBody = @{
    email = $Email
    password = $Password
} | ConvertTo-Json -Compress

$Login = Invoke-RestMethod `
    -Method Post `
    -Uri "$BaseUrl/auth/login" `
    -ContentType "application/json" `
    -Body $LoginBody

$Token = $Login.data.accessToken
if ([string]::IsNullOrWhiteSpace($Token)) {
    throw "LOGIN TOKEN MISSING"
}

$Headers = @{
    Authorization = "Bearer $Token"
}

Write-Host "LOGIN OK"
Write-Host ""

Write-Host "=== VERIFY BASE RUNTIME ==="
$Runtime = Invoke-RestMethod `
    -Method Get `
    -Uri "$BaseUrl/projects/$ProjectId/runtime" `
    -Headers $Headers

$Runtime.data | Format-List
if ($Runtime.data.status -ne "online") {
    throw "BASE RUNTIME IS NOT ONLINE"
}
Write-Host "BASE RUNTIME OK"
Write-Host ""

$AuditId = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$FilePath = "phase2d-delete-$AuditId.txt"
$EmptyDirectory = "phase2d-empty-$AuditId"
$NonEmptyDirectory = "phase2d-nonempty-$AuditId"
$NestedFile = "$NonEmptyDirectory/nested.txt"
$MissingPath = "phase2d-missing-$AuditId.txt"

Write-Host "AUDIT ID: $AuditId"
Write-Host "FILE: $FilePath"
Write-Host "EMPTY DIRECTORY: $EmptyDirectory"
Write-Host "NON-EMPTY DIRECTORY: $NonEmptyDirectory"
Write-Host "NESTED FILE: $NestedFile"
Write-Host ""

Write-Host "=== PREPARE FIXTURES ==="
Invoke-RestMethod -Method Post -Uri "$BaseUrl/projects/$ProjectId/files" -Headers $Headers -ContentType "application/json" -Body (@{path=$FilePath}|ConvertTo-Json -Compress) | Out-Null
Invoke-RestMethod -Method Post -Uri "$BaseUrl/projects/$ProjectId/files/directory" -Headers $Headers -ContentType "application/json" -Body (@{path=$EmptyDirectory}|ConvertTo-Json -Compress) | Out-Null
Invoke-RestMethod -Method Post -Uri "$BaseUrl/projects/$ProjectId/files/directory" -Headers $Headers -ContentType "application/json" -Body (@{path=$NonEmptyDirectory}|ConvertTo-Json -Compress) | Out-Null
Invoke-RestMethod -Method Post -Uri "$BaseUrl/projects/$ProjectId/files" -Headers $Headers -ContentType "application/json" -Body (@{path=$NestedFile}|ConvertTo-Json -Compress) | Out-Null
Write-Host "FIXTURES CREATED"
Write-Host ""

Write-Host "=== TEST 1 - DELETE REGULAR FILE ==="
try {
    $Result = Invoke-RestMethod -Method Delete -Uri "$BaseUrl/projects/$ProjectId/files" -Headers $Headers -ContentType "application/json" -Body (@{path=$FilePath}|ConvertTo-Json -Compress)
    $Result | Format-List
    if ($Result.success -eq $true) { Pass-Test "TEST 1 - DELETE REGULAR FILE" } else { Fail-Test "TEST 1 - DELETE REGULAR FILE" }
} catch { Fail-Test "TEST 1 - DELETE REGULAR FILE"; Write-Host $_ }
Write-Host ""

Write-Host "=== TEST 2 - DELETE EMPTY DIRECTORY ==="
try {
    $Result = Invoke-RestMethod -Method Delete -Uri "$BaseUrl/projects/$ProjectId/files" -Headers $Headers -ContentType "application/json" -Body (@{path=$EmptyDirectory}|ConvertTo-Json -Compress)
    $Result | Format-List
    if ($Result.success -eq $true) { Pass-Test "TEST 2 - DELETE EMPTY DIRECTORY" } else { Fail-Test "TEST 2 - DELETE EMPTY DIRECTORY" }
} catch { Fail-Test "TEST 2 - DELETE EMPTY DIRECTORY"; Write-Host $_ }
Write-Host ""

Write-Host "=== TEST 3 - DELETE MISSING TARGET ==="
$ErrorResult = Invoke-ApiError -Method "DELETE" -Uri "$BaseUrl/projects/$ProjectId/files" -Body @{path=$MissingPath} -Headers $Headers
Assert-ErrorContract "TEST 3 - DELETE MISSING TARGET" $ErrorResult 404 "project file was not found"
Write-Host ""

Write-Host "=== TEST 4 - REJECT NON-EMPTY DIRECTORY ==="
$ErrorResult = Invoke-ApiError -Method "DELETE" -Uri "$BaseUrl/projects/$ProjectId/files" -Body @{path=$NonEmptyDirectory} -Headers $Headers
Assert-ErrorContract "TEST 4 - REJECT NON-EMPTY DIRECTORY" $ErrorResult 409 "directory is not empty"
Write-Host ""

Write-Host "=== TEST 5 - ROOT MUTATION DOT PATH ==="
$ErrorResult = Invoke-ApiError -Method "DELETE" -Uri "$BaseUrl/projects/$ProjectId/files" -Body @{path="."} -Headers $Headers
Assert-ErrorContract "TEST 5 - ROOT MUTATION DOT PATH" $ErrorResult 400 "project deployment root"
Write-Host ""

Write-Host "=== TEST 6 - LEXICAL PATH TRAVERSAL ==="
$ErrorResult = Invoke-ApiError -Method "DELETE" -Uri "$BaseUrl/projects/$ProjectId/files" -Body @{path="../etc/passwd"} -Headers $Headers
Assert-ErrorContract "TEST 6 - LEXICAL PATH TRAVERSAL" $ErrorResult 400 "escapes the project deployment root"
Write-Host ""

Write-Host "=== TEST 7 - VERIFY DELETED FILE REMOVED ==="
$Listing = Invoke-RestMethod -Method Get -Uri "$BaseUrl/projects/$ProjectId/files?path=" -Headers $Headers
$Found = @($Listing.data.records | Where-Object { $_.path -eq $FilePath }).Count -gt 0
if (-not $Found) { Pass-Test "TEST 7 - VERIFY DELETED FILE REMOVED" } else { Fail-Test "TEST 7 - VERIFY DELETED FILE REMOVED" }
Write-Host ""

Write-Host "=== TEST 8 - VERIFY EMPTY DIRECTORY REMOVED ==="
$Found = @($Listing.data.records | Where-Object { $_.path -eq $EmptyDirectory }).Count -gt 0
if (-not $Found) { Pass-Test "TEST 8 - VERIFY EMPTY DIRECTORY REMOVED" } else { Fail-Test "TEST 8 - VERIFY EMPTY DIRECTORY REMOVED" }
Write-Host ""

Write-Host "=== TEST 9 - VERIFY NON-EMPTY DIRECTORY PRESERVED ==="
$Found = @($Listing.data.records | Where-Object { $_.path -eq $NonEmptyDirectory }).Count -gt 0
if ($Found) { Pass-Test "TEST 9 - VERIFY NON-EMPTY DIRECTORY PRESERVED" } else { Fail-Test "TEST 9 - VERIFY NON-EMPTY DIRECTORY PRESERVED" }
Write-Host ""

Write-Host "=== TEST 10 - VERIFY NESTED FILE PRESERVED ==="
try {
    $NestedListing = Invoke-RestMethod -Method Get -Uri "$BaseUrl/projects/$ProjectId/files?path=$([uri]::EscapeDataString($NonEmptyDirectory))" -Headers $Headers
    $Found = @($NestedListing.data.records | Where-Object { $_.path -eq $NestedFile }).Count -gt 0
    if ($Found) { Pass-Test "TEST 10 - VERIFY NESTED FILE PRESERVED" } else { Fail-Test "TEST 10 - VERIFY NESTED FILE PRESERVED" }
} catch { Fail-Test "TEST 10 - VERIFY NESTED FILE PRESERVED"; Write-Host $_ }
Write-Host ""

Write-Host "============================================================"
Write-Host "=== FORGEPANEL FILE MANAGER PHASE 2D FINAL RESULT ==="
Write-Host "============================================================"
Write-Host ""
Write-Host "PASSED: $Passed"
Write-Host "FAILED: $Failed"
Write-Host "TOTAL:  $($Passed + $Failed)"
Write-Host ""

if ($Failed -eq 0) {
    Write-Host "FORGEPANEL FILE MANAGER PHASE 2D SECURE DELETE PASSED"
    Write-Host ""
    Write-Host "COMBINED PHASE 2D RESULT: 10 PASSED / 0 FAILED"
} else {
    Write-Host "FORGEPANEL FILE MANAGER PHASE 2D SECURE DELETE FAILED"
}

Write-Host ""
Write-Host "AUDIT ID: $AuditId"
Write-Host "PRESERVED NON-EMPTY DIRECTORY: $NonEmptyDirectory"
Write-Host "PRESERVED NESTED FILE: $NestedFile"
Write-Host ""
Read-Host "Press ENTER to close"
