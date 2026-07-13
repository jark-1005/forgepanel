$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "============================================================"
Write-Host "=== FORGEPANEL FILE MANAGER PHASE 2C MOVE RUNTIME AUDIT ==="
Write-Host "============================================================"
Write-Host ""

$BaseUrl = "http://localhost:5000/api"
$ProjectId = "6a4bc5b2997b97b0a772e866"
$Email = "admin@forgepanel.local"
$Password = "ForgePanel@12345"

$Passed = 0
$Failed = 0

function Pass-Test {
    param([string]$Name)
    $script:Passed++
    Write-Host ""
    Write-Host "PASS  $Name"
}

function Fail-Test {
    param([string]$Name)
    $script:Failed++
    Write-Host ""
    Write-Host "FAIL  $Name"
}

function Invoke-JsonApi {
    param(
        [string]$Method,
        [string]$Uri,
        [object]$Body = $null
    )

    $Parameters = @{
        Method      = $Method
        Uri         = $Uri
        Headers     = $Headers
        ErrorAction = "Stop"
    }

    if ($null -ne $Body) {
        $Parameters["ContentType"] = "application/json"
        $Parameters["Body"] = $Body | ConvertTo-Json -Depth 10
    }

    Invoke-RestMethod @Parameters
}

function Invoke-ExpectedFailure {
    param(
        [string]$Name,
        [string]$Method,
        [string]$Uri,
        [object]$Body,
        [int]$ExpectedStatus,
        [string]$ExpectedMessage
    )

    Write-Host ""
    Write-Host "=== $Name ==="

    try {
        $null = Invoke-JsonApi -Method $Method -Uri $Uri -Body $Body
        Write-Host "REQUEST UNEXPECTEDLY SUCCEEDED"
        Fail-Test $Name
    }
    catch {
        $Status = 0
        $ResponseBody = ""

        if ($null -ne $_.Exception.Response) {
            try {
                $Status = [int]$_.Exception.Response.StatusCode
            }
            catch {
                $Status = 0
            }
        }

        if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
            $ResponseBody = $_.ErrorDetails.Message
        }
        else {
            $ResponseBody = $_.Exception.Message
        }

        Write-Host "STATUS: $Status"
        Write-Host "BODY:"
        Write-Host $ResponseBody
        Write-Host ""
        Write-Host "EXPECTED STATUS: $ExpectedStatus"
        Write-Host "EXPECTED MESSAGE: $ExpectedMessage"

        $StatusCheck = $Status -eq $ExpectedStatus
        $MessageCheck = $ResponseBody -like "*$ExpectedMessage*"

        Write-Host ""
        Write-Host "STATUS CHECK: $StatusCheck"
        Write-Host "MESSAGE CHECK: $MessageCheck"

        if ($StatusCheck -and $MessageCheck) {
            Pass-Test $Name
        }
        else {
            Fail-Test $Name
        }
    }
}

Write-Host "=== LOGIN ==="

$LoginBody = @{
    email    = $Email
    password = $Password
} | ConvertTo-Json

$Login = Invoke-RestMethod `
    -Method POST `
    -Uri "$BaseUrl/auth/login" `
    -ContentType "application/json" `
    -Body $LoginBody

$Token = $null

if ($Login.token) {
    $Token = $Login.token
}
elseif ($Login.data.token) {
    $Token = $Login.data.token
}
elseif ($Login.data.accessToken) {
    $Token = $Login.data.accessToken
}
elseif ($Login.accessToken) {
    $Token = $Login.accessToken
}

if ([string]::IsNullOrWhiteSpace([string]$Token)) {
    throw "LOGIN TOKEN NOT FOUND"
}

$Headers = @{
    Authorization = "Bearer $Token"
}

Write-Host "LOGIN OK"

Write-Host ""
Write-Host "=== VERIFY BASE RUNTIME ==="

$Runtime = Invoke-JsonApi `
    -Method GET `
    -Uri "$BaseUrl/projects/$ProjectId/runtime"

$Runtime.data | Format-List

if (
    $Runtime.data.status -ne "online" -or
    $Runtime.data.processName -ne "forgepanel-runtime-test" -or
    -not $Runtime.data.portListening
) {
    throw "BASE RUNTIME VERIFICATION FAILED"
}

Write-Host "BASE RUNTIME OK"

$AuditId = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()

$SourceFile = "phase2c-source-$AuditId.txt"
$RenamedFile = "phase2c-renamed-$AuditId.txt"
$MoveDirectory = "phase2c-target-$AuditId"
$MovedFile = "$MoveDirectory/moved-$AuditId.txt"
$SourceDirectory = "phase2c-source-directory-$AuditId"
$RenamedDirectory = "phase2c-renamed-directory-$AuditId"
$NestedDirectory = "$RenamedDirectory/nested"
$SelfMoveDestination = "$RenamedDirectory/nested/self"
$ExistingSource = "phase2c-existing-source-$AuditId.txt"
$ExistingDestination = "phase2c-existing-destination-$AuditId.txt"
$ParentFile = "phase2c-parent-file-$AuditId.txt"
$MissingSource = "phase2c-missing-source-$AuditId.txt"
$MissingParentDestination = "phase2c-missing-parent-$AuditId/file.txt"
$ParentFileDestination = "$ParentFile/file.txt"

$MoveUrl = "$BaseUrl/projects/$ProjectId/files/move"
$FilesUrl = "$BaseUrl/projects/$ProjectId/files"
$DirectoryUrl = "$BaseUrl/projects/$ProjectId/files/directory"

Write-Host ""
Write-Host "AUDIT ID: $AuditId"
Write-Host "SOURCE FILE: $SourceFile"
Write-Host "RENAMED FILE: $RenamedFile"
Write-Host "MOVE DIRECTORY: $MoveDirectory"
Write-Host "MOVED FILE: $MovedFile"
Write-Host "SOURCE DIRECTORY: $SourceDirectory"
Write-Host "RENAMED DIRECTORY: $RenamedDirectory"

Write-Host ""
Write-Host "=== PREPARE FIXTURES ==="

$null = Invoke-JsonApi -Method POST -Uri $FilesUrl -Body @{ path = $SourceFile }
$null = Invoke-JsonApi -Method POST -Uri $DirectoryUrl -Body @{ path = $MoveDirectory }
$null = Invoke-JsonApi -Method POST -Uri $DirectoryUrl -Body @{ path = $SourceDirectory }
$null = Invoke-JsonApi -Method POST -Uri $FilesUrl -Body @{ path = $ExistingSource }
$null = Invoke-JsonApi -Method POST -Uri $FilesUrl -Body @{ path = $ExistingDestination }
$null = Invoke-JsonApi -Method POST -Uri $FilesUrl -Body @{ path = $ParentFile }

Write-Host "FIXTURES CREATED"

Write-Host ""
Write-Host "=== TEST 1 - RENAME FILE ==="

try {
    $Result = Invoke-JsonApi -Method PATCH -Uri $MoveUrl -Body @{
        sourcePath = $SourceFile
        destinationPath = $RenamedFile
    }

    $Result | Format-List

    if (
        $Result.data.sourcePath -eq $SourceFile -and
        $Result.data.destinationPath -eq $RenamedFile -and
        $Result.data.record.path -eq $RenamedFile
    ) {
        Pass-Test "TEST 1 - RENAME FILE"
    }
    else {
        Fail-Test "TEST 1 - RENAME FILE"
    }
}
catch {
    Write-Host $_.Exception.Message
    Fail-Test "TEST 1 - RENAME FILE"
}

Write-Host ""
Write-Host "=== TEST 2 - MOVE FILE INTO DIRECTORY ==="

try {
    $Result = Invoke-JsonApi -Method PATCH -Uri $MoveUrl -Body @{
        sourcePath = $RenamedFile
        destinationPath = $MovedFile
    }

    $Result | Format-List

    if (
        $Result.data.destinationPath -eq $MovedFile -and
        $Result.data.record.path -eq $MovedFile
    ) {
        Pass-Test "TEST 2 - MOVE FILE INTO DIRECTORY"
    }
    else {
        Fail-Test "TEST 2 - MOVE FILE INTO DIRECTORY"
    }
}
catch {
    Write-Host $_.Exception.Message
    Fail-Test "TEST 2 - MOVE FILE INTO DIRECTORY"
}

Write-Host ""
Write-Host "=== TEST 3 - RENAME DIRECTORY ==="

try {
    $Result = Invoke-JsonApi -Method PATCH -Uri $MoveUrl -Body @{
        sourcePath = $SourceDirectory
        destinationPath = $RenamedDirectory
    }

    $Result | Format-List

    if (
        $Result.data.destinationPath -eq $RenamedDirectory -and
        $Result.data.record.type -eq "directory"
    ) {
        Pass-Test "TEST 3 - RENAME DIRECTORY"
    }
    else {
        Fail-Test "TEST 3 - RENAME DIRECTORY"
    }
}
catch {
    Write-Host $_.Exception.Message
    Fail-Test "TEST 3 - RENAME DIRECTORY"
}

Write-Host ""
Write-Host "=== PREPARE NESTED DIRECTORY ==="

$null = Invoke-JsonApi -Method POST -Uri $DirectoryUrl -Body @{
    path = $NestedDirectory
}

Write-Host "NESTED DIRECTORY CREATED"

Invoke-ExpectedFailure `
    -Name "TEST 4 - MISSING SOURCE" `
    -Method "PATCH" `
    -Uri $MoveUrl `
    -Body @{
        sourcePath = $MissingSource
        destinationPath = "phase2c-unused-$AuditId.txt"
    } `
    -ExpectedStatus 404 `
    -ExpectedMessage "source project path was not found"

Invoke-ExpectedFailure `
    -Name "TEST 5 - DESTINATION ALREADY EXISTS" `
    -Method "PATCH" `
    -Uri $MoveUrl `
    -Body @{
        sourcePath = $ExistingSource
        destinationPath = $ExistingDestination
    } `
    -ExpectedStatus 409 `
    -ExpectedMessage "destination project path already exists"

Invoke-ExpectedFailure `
    -Name "TEST 6 - MISSING DESTINATION PARENT" `
    -Method "PATCH" `
    -Uri $MoveUrl `
    -Body @{
        sourcePath = $ExistingSource
        destinationPath = $MissingParentDestination
    } `
    -ExpectedStatus 404 `
    -ExpectedMessage "parent project directory was not found"

Invoke-ExpectedFailure `
    -Name "TEST 7 - DESTINATION PARENT IS FILE" `
    -Method "PATCH" `
    -Uri $MoveUrl `
    -Body @{
        sourcePath = $ExistingSource
        destinationPath = $ParentFileDestination
    } `
    -ExpectedStatus 400 `
    -ExpectedMessage "parent project path is not a directory"

Invoke-ExpectedFailure `
    -Name "TEST 8 - MOVE DIRECTORY INTO ITSELF" `
    -Method "PATCH" `
    -Uri $MoveUrl `
    -Body @{
        sourcePath = $RenamedDirectory
        destinationPath = $SelfMoveDestination
    } `
    -ExpectedStatus 400 `
    -ExpectedMessage "cannot be moved into itself"

Invoke-ExpectedFailure `
    -Name "TEST 9 - SOURCE ROOT MUTATION" `
    -Method "PATCH" `
    -Uri $MoveUrl `
    -Body @{
        sourcePath = "."
        destinationPath = "phase2c-root-$AuditId"
    } `
    -ExpectedStatus 400 `
    -ExpectedMessage "project deployment root"

Invoke-ExpectedFailure `
    -Name "TEST 10 - DESTINATION ROOT MUTATION" `
    -Method "PATCH" `
    -Uri $MoveUrl `
    -Body @{
        sourcePath = $ExistingSource
        destinationPath = "."
    } `
    -ExpectedStatus 400 `
    -ExpectedMessage "project deployment root"

Invoke-ExpectedFailure `
    -Name "TEST 11 - SOURCE LEXICAL TRAVERSAL" `
    -Method "PATCH" `
    -Uri $MoveUrl `
    -Body @{
        sourcePath = "../etc/passwd"
        destinationPath = "phase2c-traversal-$AuditId"
    } `
    -ExpectedStatus 400 `
    -ExpectedMessage "escapes the project deployment root"

Invoke-ExpectedFailure `
    -Name "TEST 12 - DESTINATION LEXICAL TRAVERSAL" `
    -Method "PATCH" `
    -Uri $MoveUrl `
    -Body @{
        sourcePath = $ExistingSource
        destinationPath = "../phase2c-escape-$AuditId"
    } `
    -ExpectedStatus 400 `
    -ExpectedMessage "escapes the project deployment root"

Write-Host ""
Write-Host "=== TEST 13 - VERIFY MOVED FILE LISTING ==="

try {
    $Listing = Invoke-JsonApi `
        -Method GET `
        -Uri ($FilesUrl + "?path=" + [uri]::EscapeDataString($MoveDirectory))

    $Listing.data.records | Format-Table

    $Found = $Listing.data.records | Where-Object {
        $_.path -eq $MovedFile
    }

    if ($null -ne $Found) {
        Pass-Test "TEST 13 - VERIFY MOVED FILE LISTING"
    }
    else {
        Fail-Test "TEST 13 - VERIFY MOVED FILE LISTING"
    }
}
catch {
    Write-Host $_.Exception.Message
    Fail-Test "TEST 13 - VERIFY MOVED FILE LISTING"
}

Write-Host ""
Write-Host "=== TEST 14 - VERIFY OLD FILE PATH REMOVED ==="

try {
    $RootListing = Invoke-JsonApi -Method GET -Uri $FilesUrl

    $OldFile = $RootListing.data.records | Where-Object {
        $_.path -eq $SourceFile -or
        $_.path -eq $RenamedFile
    }

    if ($null -eq $OldFile) {
        Pass-Test "TEST 14 - VERIFY OLD FILE PATH REMOVED"
    }
    else {
        Fail-Test "TEST 14 - VERIFY OLD FILE PATH REMOVED"
    }
}
catch {
    Write-Host $_.Exception.Message
    Fail-Test "TEST 14 - VERIFY OLD FILE PATH REMOVED"
}

Write-Host ""
Write-Host "=== TEST 15 - VERIFY RENAMED DIRECTORY ==="

try {
    $RootListing = Invoke-JsonApi -Method GET -Uri $FilesUrl

    $NewDirectory = $RootListing.data.records | Where-Object {
        $_.path -eq $RenamedDirectory
    }

    $OldDirectory = $RootListing.data.records | Where-Object {
        $_.path -eq $SourceDirectory
    }

    if (
        $null -ne $NewDirectory -and
        $null -eq $OldDirectory
    ) {
        Pass-Test "TEST 15 - VERIFY RENAMED DIRECTORY"
    }
    else {
        Fail-Test "TEST 15 - VERIFY RENAMED DIRECTORY"
    }
}
catch {
    Write-Host $_.Exception.Message
    Fail-Test "TEST 15 - VERIFY RENAMED DIRECTORY"
}

$Total = $Passed + $Failed

Write-Host ""
Write-Host "============================================================"
Write-Host "=== FORGEPANEL FILE MANAGER PHASE 2C FINAL RESULT ==="
Write-Host "============================================================"
Write-Host ""

Write-Host "PASSED: $Passed"
Write-Host "FAILED: $Failed"
Write-Host "TOTAL:  $Total"

Write-Host ""

if ($Failed -eq 0) {
    Write-Host "FORGEPANEL FILE MANAGER PHASE 2C MOVE / RENAME PASSED"
    Write-Host ""
    Write-Host "COMBINED PHASE 2C RESULT: 15 PASSED / 0 FAILED"
}
else {
    Write-Host "FORGEPANEL FILE MANAGER PHASE 2C MOVE / RENAME FAILED"
}

Write-Host ""
Write-Host "AUDIT ID: $AuditId"
Write-Host "MOVED FILE: $MovedFile"
Write-Host "RENAMED DIRECTORY: $RenamedDirectory"

Write-Host ""
Read-Host "Press ENTER to close"
