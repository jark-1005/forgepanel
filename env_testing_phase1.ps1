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
            $params["Body"] = (
                $Body |
                ConvertTo-Json -Depth 10 -Compress
            )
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
            }
            catch {}

            try {
                $stream = $_.Exception.Response.GetResponseStream()

                if ($null -ne $stream) {
                    $reader = New-Object System.IO.StreamReader($stream)

                    $body = $reader.ReadToEnd()

                    $reader.Close()
                }
            }
            catch {}
        }

        if (
            [string]::IsNullOrWhiteSpace($body) -and
            $_.ErrorDetails.Message
        ) {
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

    $statusCheck = (
        $Result.Status -eq $ExpectedStatus
    )

    $actualBody = [string]$Result.Body

    $expectedMessageLower = (
        [string]$ExpectedMessage
    ).ToLowerInvariant()

    $actualBodyLower = (
        [string]$actualBody
    ).ToLowerInvariant()

    $messageCheck = $actualBodyLower.Contains(
        $expectedMessageLower
    )

    Write-Host "STATUS CHECK: $statusCheck"
    Write-Host "MESSAGE CHECK: $messageCheck"
    Write-Host ""

    if (
        $statusCheck -and
        $messageCheck
    ) {
        Pass-Test $Name
    }
    else {
        Fail-Test $Name
    }
}

function Get-Environment {
    return Invoke-RestMethod `
        -Method Get `
        -Uri "$BaseUrl/projects/$ProjectId/environment" `
        -Headers $Headers
}

function Get-EnvironmentRecord {
    param(
        [object]$Response,
        [string]$Key
    )

    $record = $Response.data.variables |
        Where-Object {
            $_.key -eq $Key
        } |
        Select-Object -First 1

    return $record
}

Write-Host ""
Write-Host "============================================================"
Write-Host "=== FORGEPANEL ENVIRONMENT PHASE 3A RUNTIME AUDIT ==="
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

if (
    [string]::IsNullOrWhiteSpace($Token)
) {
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

if (
    $Runtime.data.status -ne "online"
) {
    throw "BASE RUNTIME IS NOT ONLINE"
}

Write-Host "BASE RUNTIME OK"
Write-Host ""

Write-Host "=== ENVIRONMENT LISTING ==="

$Environment = $null

try {
    $Environment = Get-Environment

    $Environment.data | Format-List

    $Environment.data.variables |
        Format-Table `
            key,
            value,
            masked,
            type `
            -AutoSize

    if (
        $Environment.success -eq $true
    ) {
        Pass-Test "TEST 1 - ENVIRONMENT LISTING"
    }
    else {
        Fail-Test "TEST 1 - ENVIRONMENT LISTING"
    }
}
catch {
    Fail-Test "TEST 1 - ENVIRONMENT LISTING"

    Write-Host "ENVIRONMENT REQUEST FAILED"
    Write-Host $_

    throw
}

Write-Host ""

Write-Host "=== TEST 2 - NORMAL VALUE ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "NODE_ENV"

if (
    $null -ne $Record -and
    $Record.value -eq "production" -and
    $Record.masked -eq $false
) {
    Pass-Test "TEST 2 - NORMAL VALUE"
}
else {
    Fail-Test "TEST 2 - NORMAL VALUE"
}

Write-Host ""

Write-Host "=== TEST 3 - PORT VALUE ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "PORT"

if (
    $null -ne $Record -and
    $Record.value -eq "3012" -and
    $Record.masked -eq $false
) {
    Pass-Test "TEST 3 - PORT VALUE"
}
else {
    Fail-Test "TEST 3 - PORT VALUE"
}

Write-Host ""

Write-Host "=== TEST 4 - EMPTY VALUE ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "EMPTY"

if (
    $null -ne $Record -and
    $Record.value -eq "" -and
    $Record.masked -eq $false
) {
    Pass-Test "TEST 4 - EMPTY VALUE"
}
else {
    Fail-Test "TEST 4 - EMPTY VALUE"
}

Write-Host ""

Write-Host "=== TEST 5 - DOUBLE QUOTED VALUE ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "APP_NAME"

if (
    $null -ne $Record -and
    $Record.value -eq "ForgePanel Runtime Test" -and
    $Record.masked -eq $false
) {
    Pass-Test "TEST 5 - DOUBLE QUOTED VALUE"
}
else {
    Fail-Test "TEST 5 - DOUBLE QUOTED VALUE"
}

Write-Host ""

Write-Host "=== TEST 6 - SINGLE QUOTED VALUE ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "SINGLE_VALUE"

if (
    $null -ne $Record -and
    $Record.value -eq "hello world" -and
    $Record.masked -eq $false
) {
    Pass-Test "TEST 6 - SINGLE QUOTED VALUE"
}
else {
    Fail-Test "TEST 6 - SINGLE QUOTED VALUE"
}

Write-Host ""

Write-Host "=== TEST 7 - VALUE CONTAINING EQUALS ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "COMPLEX_VALUE"

if (
    $null -ne $Record -and
    $Record.value -eq "abc=123=xyz" -and
    $Record.masked -eq $false
) {
    Pass-Test "TEST 7 - VALUE CONTAINING EQUALS"
}
else {
    Fail-Test "TEST 7 - VALUE CONTAINING EQUALS"
}

Write-Host ""

Write-Host "=== TEST 8 - URL CONTAINING EQUALS ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "PUBLIC_URL"

if (
    $null -ne $Record -and
    $Record.value -eq "https://example.com?a=1&b=2" -and
    $Record.masked -eq $false
) {
    Pass-Test "TEST 8 - URL CONTAINING EQUALS"
}
else {
    Fail-Test "TEST 8 - URL CONTAINING EQUALS"
}

Write-Host ""

Write-Host "=== TEST 9 - EXPORT PREFIX ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "FEATURE_FLAG"

if (
    $null -ne $Record -and
    $Record.value -eq "enabled" -and
    $Record.masked -eq $false
) {
    Pass-Test "TEST 9 - EXPORT PREFIX"
}
else {
    Fail-Test "TEST 9 - EXPORT PREFIX"
}

Write-Host ""

Write-Host "=== TEST 10 - JWT SECRET MASKED ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "JWT_SECRET"

if (
    $null -ne $Record -and
    $Record.value -eq "********" -and
    $Record.masked -eq $true
) {
    Pass-Test "TEST 10 - JWT SECRET MASKED"
}
else {
    Fail-Test "TEST 10 - JWT SECRET MASKED"
}

Write-Host ""

Write-Host "=== TEST 11 - MONGO URI MASKED ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "MONGO_URI"

if (
    $null -ne $Record -and
    $Record.value -eq "********" -and
    $Record.masked -eq $true
) {
    Pass-Test "TEST 11 - MONGO URI MASKED"
}
else {
    Fail-Test "TEST 11 - MONGO URI MASKED"
}

Write-Host ""

Write-Host "=== TEST 12 - API KEY MASKED ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "API_KEY"

if (
    $null -ne $Record -and
    $Record.value -eq "********" -and
    $Record.masked -eq $true
) {
    Pass-Test "TEST 12 - API KEY MASKED"
}
else {
    Fail-Test "TEST 12 - API KEY MASKED"
}

Write-Host ""

Write-Host "=== TEST 13 - CLIENT SECRET MASKED ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "CLIENT_SECRET"

if (
    $null -ne $Record -and
    $Record.value -eq "********" -and
    $Record.masked -eq $true
) {
    Pass-Test "TEST 13 - CLIENT SECRET MASKED"
}
else {
    Fail-Test "TEST 13 - CLIENT SECRET MASKED"
}

Write-Host ""

Write-Host "=== TEST 14 - ACCESS KEY MASKED ==="

$Record = Get-EnvironmentRecord `
    -Response $Environment `
    -Key "ACCESS_KEY"

if (
    $null -ne $Record -and
    $Record.value -eq "********" -and
    $Record.masked -eq $true
) {
    Pass-Test "TEST 14 - ACCESS KEY MASKED"
}
else {
    Fail-Test "TEST 14 - ACCESS KEY MASKED"
}
Write-Host ""

Write-Host "=== TEST 15 - RAW SECRET LEAKAGE ==="

$EnvironmentJson = $Environment |
    ConvertTo-Json `
        -Depth 20 `
        -Compress

$ControlledSecrets = @(
    "forgepanel-phase3a-jwt-secret",
    "mongodb://admin:password@localhost:27017/forgepanel",
    "forgepanel-phase3a-api-key",
    "forgepanel-phase3a-client-secret",
    "forgepanel-phase3a-access-key"
)

$SecretLeakDetected = $false

foreach (
    $Secret in $ControlledSecrets
) {
    if (
        $EnvironmentJson.Contains($Secret)
    ) {
        Write-Host "SECRET LEAK DETECTED: $Secret"

        $SecretLeakDetected = $true
    }
    else {
        Write-Host "SECRET ABSENT FROM RESPONSE"
    }
}

if (-not $SecretLeakDetected) {
    Pass-Test "TEST 15 - RAW SECRET LEAKAGE"
}
else {
    Fail-Test "TEST 15 - RAW SECRET LEAKAGE"
}

Write-Host ""

Write-Host "=== TEST 16 - RECORD COUNT ==="

$VariableCount = @(
    $Environment.data.variables
).Count

Write-Host "REPORTED COUNT: $($Environment.data.count)"
Write-Host "ACTUAL COUNT:   $VariableCount"

if (
    $Environment.data.count -eq
    $VariableCount
) {
    Pass-Test "TEST 16 - RECORD COUNT"
}
else {
    Fail-Test "TEST 16 - RECORD COUNT"
}

Write-Host ""

Write-Host "=== TEST 17 - RECORD TYPE CONTRACT ==="

$InvalidTypes = @(
    $Environment.data.variables |
    Where-Object {
        $_.type -ne "variable"
    }
)

Write-Host "INVALID TYPE COUNT: $($InvalidTypes.Count)"

if (
    $InvalidTypes.Count -eq 0
) {
    Pass-Test "TEST 17 - RECORD TYPE CONTRACT"
}
else {
    Fail-Test "TEST 17 - RECORD TYPE CONTRACT"
}

Write-Host ""

Write-Host "=== TEST 18 - INVALID PROJECT ID ==="

$ErrorResult = Invoke-ApiError `
    -Method "GET" `
    -Uri "$BaseUrl/projects/not-a-project/environment" `
    -Body $null `
    -Headers $Headers

Write-Host "STATUS: $($ErrorResult.Status)"
Write-Host "BODY:"
Write-Host $ErrorResult.Body
Write-Host ""

if (
    $ErrorResult.Status -eq 400
) {
    Pass-Test "TEST 18 - INVALID PROJECT ID"
}
else {
    Fail-Test "TEST 18 - INVALID PROJECT ID"
}

Write-Host ""

Write-Host "=== TEST 19 - RUNTIME REGRESSION ==="

try {
    $RuntimeAfter = Invoke-RestMethod `
        -Method Get `
        -Uri "$BaseUrl/projects/$ProjectId/runtime" `
        -Headers $Headers

    $RuntimeAfter.data |
        Format-List

    if (
        $RuntimeAfter.data.status -eq "online" -and
        $RuntimeAfter.data.portListening -eq $true
    ) {
        Pass-Test "TEST 19 - RUNTIME REGRESSION"
    }
    else {
        Fail-Test "TEST 19 - RUNTIME REGRESSION"
    }
}
catch {
    Fail-Test "TEST 19 - RUNTIME REGRESSION"

    Write-Host $_
}

Write-Host ""

Write-Host "============================================================"
Write-Host "=== FORGEPANEL ENVIRONMENT PHASE 3A FINAL RESULT ==="
Write-Host "============================================================"
Write-Host ""

Write-Host "PASSED: $Passed"
Write-Host "FAILED: $Failed"
Write-Host "TOTAL:  $($Passed + $Failed)"
Write-Host ""

if ($Failed -eq 0) {
    Write-Host "FORGEPANEL ENVIRONMENT PHASE 3A SECURE LISTING PASSED"
    Write-Host ""

    Write-Host "PHASE 3A RESULT: $Passed PASSED / 0 FAILED"
}
else {
    Write-Host "FORGEPANEL ENVIRONMENT PHASE 3A SECURE LISTING FAILED"
}

Write-Host ""

Read-Host "Press ENTER to close"