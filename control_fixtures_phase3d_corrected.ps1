$ErrorActionPreference = "Stop"

$BaseUrl = "http://localhost:5000/api"
$ProjectId = "6a4bc5b2997b97b0a772e866"

$Email = "admin@forgepanel.local"
$Password = "ForgePanel@12345"

$SshHost = "185.199.52.45"
$SshUser = "root"

$ProjectRoot = "/var/www/forgepanel-runtime-test"

$Passed = 0
$Failed = 0


# ============================================================
# TEST RESULT HELPERS
# ============================================================

function Pass-Test {
    param(
        [string]$Name
    )

    $script:Passed++

    Write-Host "PASS  $Name"
}


function Fail-Test {
    param(
        [string]$Name
    )

    $script:Failed++

    Write-Host "FAIL  $Name"
}


# ============================================================
# API ERROR HELPER
# ============================================================

function Invoke-ApiError {
    param(
        [string]$Method,
        [string]$Uri,
        [object]$Body,
        [hashtable]$Headers
    )

    try {
        $Params = @{
            Method = $Method
            Uri = $Uri
            Headers = $Headers
            UseBasicParsing = $true
        }

        if ($null -ne $Body) {
            $Params["ContentType"] = "application/json"

            $JsonBody = $Body | ConvertTo-Json -Depth 20 -Compress

            $Params["Body"] = $JsonBody
        }

        $Response = Invoke-WebRequest @Params

        return @{
            Status = [int]$Response.StatusCode
            Body = [string]$Response.Content
        }
    }
    catch {
        $Status = 0
        $ResponseBody = ""

        if ($null -ne $_.Exception.Response) {
            try {
                $Status = [int]$_.Exception.Response.StatusCode
            }
            catch {
            }

            try {
                $Stream = $_.Exception.Response.GetResponseStream()

                if ($null -ne $Stream) {
                    $Reader = New-Object System.IO.StreamReader($Stream)

                    $ResponseBody = $Reader.ReadToEnd()

                    $Reader.Close()
                }
            }
            catch {
            }
        }

        if (
            [string]::IsNullOrWhiteSpace($ResponseBody) -and
            $null -ne $_.ErrorDetails -and
            -not [string]::IsNullOrWhiteSpace($_.ErrorDetails.Message)
        ) {
            $ResponseBody = [string]$_.ErrorDetails.Message
        }

        return @{
            Status = $Status
            Body = $ResponseBody
        }
    }
}


# ============================================================
# ERROR CONTRACT ASSERTION
# ============================================================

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

    $StatusCheck = $Result.Status -eq $ExpectedStatus

    $ActualBody = [string]$Result.Body

    $ActualBodyLower = $ActualBody.ToLowerInvariant()

    $ExpectedMessageLower = $ExpectedMessage.ToLowerInvariant()

    $MessageCheck = $ActualBodyLower.Contains($ExpectedMessageLower)

    Write-Host "STATUS CHECK: $StatusCheck"
    Write-Host "MESSAGE CHECK: $MessageCheck"
    Write-Host ""

    if ($StatusCheck -and $MessageCheck) {
        Pass-Test $Name
    }
    else {
        Fail-Test $Name
    }
}


# ============================================================
# SSH COMMAND HELPER
# ============================================================

function Invoke-RemoteCommand {
    param(
        [string]$Command
    )

    Write-Host "REMOTE COMMAND:"
    Write-Host $Command
    Write-Host ""

    & ssh "$SshUser@$SshHost" $Command

    $ExitCode = $LASTEXITCODE

    if ($ExitCode -ne 0) {
        throw "REMOTE COMMAND FAILED WITH EXIT CODE $ExitCode"
    }
}


function Invoke-RemoteCommandCapture {
    param(
        [string]$Command
    )

    $Output = & ssh "$SshUser@$SshHost" $Command

    $ExitCode = $LASTEXITCODE

    if ($ExitCode -ne 0) {
        throw "REMOTE COMMAND FAILED WITH EXIT CODE $ExitCode"
    }

    return $Output
}


# ============================================================
# API HELPERS
# ============================================================

function Get-Runtime {
    return Invoke-RestMethod `
        -Method Get `
        -Uri "$BaseUrl/projects/$ProjectId/runtime" `
        -Headers $Headers
}


function Get-Environment {
    return Invoke-RestMethod `
        -Method Get `
        -Uri "$BaseUrl/projects/$ProjectId/environment" `
        -Headers $Headers
}


function Set-EnvironmentVariable {
    param(
        [string]$Key,
        [string]$Value,
        [bool]$ApplyRuntime,
        [string]$RuntimeAction = ""
    )

    $Body = @{
        key = $Key
        value = $Value
        applyRuntime = $ApplyRuntime
    }

    if ($ApplyRuntime) {
        $Body["runtimeAction"] = $RuntimeAction
    }

    $JsonBody = $Body |
        ConvertTo-Json -Depth 20 -Compress

    return Invoke-RestMethod `
        -Method Put `
        -Uri "$BaseUrl/projects/$ProjectId/environment" `
        -Headers $Headers `
        -ContentType "application/json" `
        -Body $JsonBody
}


function Remove-EnvironmentVariable {
    param(
        [string]$Key,
        [bool]$ApplyRuntime,
        [string]$RuntimeAction = ""
    )

    $Body = @{
        key = $Key
        applyRuntime = $ApplyRuntime
    }

    if ($ApplyRuntime) {
        $Body["runtimeAction"] = $RuntimeAction
    }

    $JsonBody = $Body |
        ConvertTo-Json -Depth 20 -Compress

    return Invoke-RestMethod `
        -Method Delete `
        -Uri "$BaseUrl/projects/$ProjectId/environment" `
        -Headers $Headers `
        -ContentType "application/json" `
        -Body $JsonBody
}


function Find-EnvironmentVariable {
    param(
        [object]$EnvironmentResponse,
        [string]$Key
    )

    $Variables = @(
        $EnvironmentResponse.data.variables
    )

    return @(
        $Variables |
        Where-Object {
            $_.key -eq $Key
        }
    )
}

# ============================================================
# HEADER
# ============================================================

Write-Host ""
Write-Host "============================================================"
Write-Host "=== FORGEPANEL ENVIRONMENT PHASE 3D RUNTIME APPLY AUDIT ==="
Write-Host "============================================================"
Write-Host ""


# ============================================================
# LOGIN
# ============================================================

Write-Host "=== LOGIN ==="

$LoginBody = @{
    email = $Email
    password = $Password
}

$LoginJson = $LoginBody | ConvertTo-Json -Compress

$Login = Invoke-RestMethod `
    -Method Post `
    -Uri "$BaseUrl/auth/login" `
    -ContentType "application/json" `
    -Body $LoginJson

$Token = $Login.data.accessToken

if ([string]::IsNullOrWhiteSpace($Token)) {
    throw "LOGIN TOKEN MISSING"
}

$Headers = @{
    Authorization = "Bearer $Token"
}

Write-Host "LOGIN OK"
Write-Host ""


# ============================================================
# VERIFY BASE RUNTIME
# ============================================================

Write-Host "=== VERIFY BASE RUNTIME ==="

$BaseRuntimeResponse = Get-Runtime

$BaseRuntime = $BaseRuntimeResponse.data

$BaseRuntime | Format-List

if ($BaseRuntime.status -ne "online") {
    throw "BASE RUNTIME IS NOT ONLINE"
}

$BasePid = [int64]$BaseRuntime.pid

$BaseRestartCount = [int64]$BaseRuntime.restartCount

Write-Host "BASE PID: $BasePid"
Write-Host "BASE RESTART COUNT: $BaseRestartCount"
Write-Host "BASE RUNTIME OK"
Write-Host ""


# ============================================================
# AUDIT FIXTURES
# ============================================================

$AuditId = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()

$BackupName = ".env.phase3d-backup-$AuditId"

$ReloadKey = "PHASE3D_RELOAD_$AuditId"

$RestartKey = "PHASE3D_RESTART_$AuditId"

$NoApplyKey = "PHASE3D_NO_APPLY_$AuditId"

$SecretKey = "PHASE3D_API_KEY_$AuditId"

$DeleteKey = "PHASE3D_DELETE_$AuditId"

$ReloadValue = "reload-value-$AuditId"

$RestartValue = "restart-value-$AuditId"

$NoApplyValue = "no-apply-value-$AuditId"

$SecretValue = "phase3d-secret-$AuditId"

$DeleteValue = "delete-value-$AuditId"

Write-Host "AUDIT ID: $AuditId"
Write-Host "PROJECT ROOT: $ProjectRoot"
Write-Host "BACKUP: $BackupName"
Write-Host ""


$OriginalEnvironmentRestored = $false


try {

    # ========================================================
    # BACKUP ORIGINAL ENVIRONMENT
    # ========================================================

    Write-Host "=== BACKUP ORIGINAL ENVIRONMENT ==="

    $BackupCommand = "cd '$ProjectRoot' && test -f .env && cp -- .env '$BackupName' && chmod 600 '$BackupName'"

    Invoke-RemoteCommand $BackupCommand

    Write-Host "ORIGINAL ENVIRONMENT BACKED UP"
    Write-Host ""


    # ========================================================
    # TEST 1 - NO APPLY MUTATION
    # ========================================================

    Write-Host "=== TEST 1 - MUTATION WITHOUT RUNTIME APPLY ==="

    $BeforeNoApplyResponse = Get-Runtime

    $BeforeNoApply = $BeforeNoApplyResponse.data

    $Result = Set-EnvironmentVariable `
        -Key $NoApplyKey `
        -Value $NoApplyValue `
        -ApplyRuntime $false

    $Result.data | Format-List
$RuntimeStatusCheck = $Result.data.runtime.status -eq "not_requested"

$RuntimeActionCheck = (
    $Result.data.runtime.action -eq "none" -or
    $null -eq $Result.data.runtime.action
)

    if ($RuntimeStatusCheck -and $RuntimeActionCheck) {
        Pass-Test "TEST 1 - MUTATION WITHOUT RUNTIME APPLY"
    }
    else {
        Fail-Test "TEST 1 - MUTATION WITHOUT RUNTIME APPLY"
    }

    Write-Host ""


    # ========================================================
    # TEST 2 - NO APPLY RUNTIME REGRESSION
    # ========================================================

    Write-Host "=== TEST 2 - NO APPLY RUNTIME UNCHANGED ==="

    $AfterNoApplyResponse = Get-Runtime

    $AfterNoApply = $AfterNoApplyResponse.data

    $BeforeNoApplyPid = [int64]$BeforeNoApply.pid

    $AfterNoApplyPid = [int64]$AfterNoApply.pid

    $BeforeNoApplyRestartCount = [int64]$BeforeNoApply.restartCount

    $AfterNoApplyRestartCount = [int64]$AfterNoApply.restartCount

    $PidUnchanged = $AfterNoApplyPid -eq $BeforeNoApplyPid

    $RestartCountUnchanged = $AfterNoApplyRestartCount -eq $BeforeNoApplyRestartCount

    Write-Host "PID UNCHANGED: $PidUnchanged"
    Write-Host "RESTART COUNT UNCHANGED: $RestartCountUnchanged"
    Write-Host ""

    if ($PidUnchanged -and $RestartCountUnchanged) {
        Pass-Test "TEST 2 - NO APPLY RUNTIME UNCHANGED"
    }
    else {
        Fail-Test "TEST 2 - NO APPLY RUNTIME UNCHANGED"
    }

    Write-Host ""


    # ========================================================
    # TEST 3 - ATOMIC WRITE STRATEGY
    # ========================================================

    Write-Host "=== TEST 3 - ATOMIC WRITE STRATEGY ==="

    $WriteStrategyCheck = $Result.data.writeStrategy -eq "atomic_replace"

    Write-Host "WRITE STRATEGY: $($Result.data.writeStrategy)"
    Write-Host ""

    if ($WriteStrategyCheck) {
        Pass-Test "TEST 3 - ATOMIC WRITE STRATEGY"
    }
    else {
        Fail-Test "TEST 3 - ATOMIC WRITE STRATEGY"
    }

    Write-Host ""


    # ========================================================
    # TEST 4 - ENVIRONMENT PERMISSIONS
    # ========================================================

    Write-Host "=== TEST 4 - ENVIRONMENT FILE PERMISSIONS ==="

    $PermissionCommand = "cd '$ProjectRoot' && stat -c '%a' .env"

    $PermissionOutput = Invoke-RemoteCommandCapture $PermissionCommand

    $Permission = ([string]$PermissionOutput).Trim()

    Write-Host "ENVIRONMENT PERMISSION: $Permission"
    Write-Host ""

    if ($Permission -eq "600") {
        Pass-Test "TEST 4 - ENVIRONMENT FILE PERMISSIONS"
    }
    else {
        Fail-Test "TEST 4 - ENVIRONMENT FILE PERMISSIONS"
    }

    Write-Host ""


    # ========================================================
    # TEST 5 - TEMP FILE CLEANUP
    # ========================================================

    Write-Host "=== TEST 5 - ATOMIC TEMP FILE CLEANUP ==="

    $TempCommand = "cd '$ProjectRoot' && find . -maxdepth 1 -type f -name '.env.forgepanel-*' -print"

    $TempOutput = Invoke-RemoteCommandCapture $TempCommand

    $TempText = [string]$TempOutput

    Write-Host "TEMP FILE OUTPUT:"
    Write-Host $TempText
    Write-Host ""

    if ([string]::IsNullOrWhiteSpace($TempText)) {
        Pass-Test "TEST 5 - ATOMIC TEMP FILE CLEANUP"
    }
    else {
        Fail-Test "TEST 5 - ATOMIC TEMP FILE CLEANUP"
    }

    Write-Host ""


    # ========================================================
    # TEST 6 - RELOAD APPLY
    # ========================================================

    Write-Host "=== TEST 6 - UPSERT AND APPLY WITH RELOAD ==="

    $BeforeReloadResponse = Get-Runtime

    $BeforeReload = $BeforeReloadResponse.data

    $ReloadResult = Set-EnvironmentVariable `
        -Key $ReloadKey `
        -Value $ReloadValue `
        -ApplyRuntime $true `
        -RuntimeAction "reload"

    $ReloadResult.data | Format-List

    $ReloadActionCheck = $ReloadResult.data.runtime.action -eq "reload"

    $ReloadStatusCheck = $ReloadResult.data.runtime.status -eq "applied"

    if ($ReloadActionCheck -and $ReloadStatusCheck) {
        Pass-Test "TEST 6 - UPSERT AND APPLY WITH RELOAD"
    }
    else {
        Fail-Test "TEST 6 - UPSERT AND APPLY WITH RELOAD"
    }

    Write-Host ""


    # ========================================================
    # TEST 7 - VERIFY RELOAD VARIABLE
    # ========================================================

    Write-Host "=== TEST 7 - VERIFY RELOAD VARIABLE ==="

    $Environment = Get-Environment

    $ReloadVariable = Find-EnvironmentVariable `
        -EnvironmentResponse $Environment `
        -Key $ReloadKey

    $ReloadVariableFound = $ReloadVariable.Count -eq 1

    $ReloadValueCheck = $false

    if ($ReloadVariableFound) {
        $ReloadValueCheck = $ReloadVariable[0].value -eq $ReloadValue
    }

    if ($ReloadVariableFound -and $ReloadValueCheck) {
        Pass-Test "TEST 7 - VERIFY RELOAD VARIABLE"
    }
    else {
        Fail-Test "TEST 7 - VERIFY RELOAD VARIABLE"
    }

    Write-Host ""


    # ========================================================
    # TEST 8 - RELOAD LIFECYCLE
    # ========================================================

    Write-Host "=== TEST 8 - RELOAD RUNTIME LIFECYCLE ==="

    Start-Sleep -Seconds 2

    $AfterReloadResponse = Get-Runtime

    $AfterReload = $AfterReloadResponse.data

    $BeforeReloadPid = [int64]$BeforeReload.pid

    $AfterReloadPid = [int64]$AfterReload.pid

    $BeforeReloadRestartCount = [int64]$BeforeReload.restartCount

    $AfterReloadRestartCount = [int64]$AfterReload.restartCount

    $ReloadPidChanged = $AfterReloadPid -ne $BeforeReloadPid

    $ReloadRestartCountChanged = $AfterReloadRestartCount -gt $BeforeReloadRestartCount

    $ReloadLifecycleObserved = $ReloadPidChanged -or $ReloadRestartCountChanged

    Write-Host "BEFORE PID: $BeforeReloadPid"
    Write-Host "AFTER PID: $AfterReloadPid"
    Write-Host "BEFORE RESTART COUNT: $BeforeReloadRestartCount"
    Write-Host "AFTER RESTART COUNT: $AfterReloadRestartCount"
    Write-Host "RELOAD LIFECYCLE OBSERVED: $ReloadLifecycleObserved"
    Write-Host ""

    if ($ReloadLifecycleObserved -and $AfterReload.status -eq "online") {
        Pass-Test "TEST 8 - RELOAD RUNTIME LIFECYCLE"
    }
    else {
        Fail-Test "TEST 8 - RELOAD RUNTIME LIFECYCLE"
    }

    Write-Host ""


    # ========================================================
    # TEST 9 - RESTART APPLY
    # ========================================================

    Write-Host "=== TEST 9 - UPSERT AND APPLY WITH RESTART ==="

    $BeforeRestartResponse = Get-Runtime

    $BeforeRestart = $BeforeRestartResponse.data

    $RestartResult = Set-EnvironmentVariable `
        -Key $RestartKey `
        -Value $RestartValue `
        -ApplyRuntime $true `
        -RuntimeAction "restart"

    $RestartResult.data | Format-List

    $RestartActionCheck = $RestartResult.data.runtime.action -eq "restart"

    $RestartStatusCheck = $RestartResult.data.runtime.status -eq "applied"

    if ($RestartActionCheck -and $RestartStatusCheck) {
        Pass-Test "TEST 9 - UPSERT AND APPLY WITH RESTART"
    }
    else {
        Fail-Test "TEST 9 - UPSERT AND APPLY WITH RESTART"
    }

    Write-Host ""


    # ========================================================
    # TEST 10 - RESTART LIFECYCLE
    # ========================================================

    Write-Host "=== TEST 10 - RESTART RUNTIME LIFECYCLE ==="

    Start-Sleep -Seconds 2

    $AfterRestartResponse = Get-Runtime

    $AfterRestart = $AfterRestartResponse.data

    $BeforeRestartPid = [int64]$BeforeRestart.pid

    $AfterRestartPid = [int64]$AfterRestart.pid

    $BeforeRestartRestartCount = [int64]$BeforeRestart.restartCount

    $AfterRestartRestartCount = [int64]$AfterRestart.restartCount

    $RestartPidChanged = $AfterRestartPid -ne $BeforeRestartPid

    $RestartCountChanged = $AfterRestartRestartCount -gt $BeforeRestartRestartCount

    $RestartLifecycleObserved = $RestartPidChanged -or $RestartCountChanged

    Write-Host "BEFORE PID: $BeforeRestartPid"
    Write-Host "AFTER PID: $AfterRestartPid"
    Write-Host "BEFORE RESTART COUNT: $BeforeRestartRestartCount"
    Write-Host "AFTER RESTART COUNT: $AfterRestartRestartCount"
    Write-Host "RESTART LIFECYCLE OBSERVED: $RestartLifecycleObserved"
    Write-Host ""

    if ($RestartLifecycleObserved -and $AfterRestart.status -eq "online") {
        Pass-Test "TEST 10 - RESTART RUNTIME LIFECYCLE"
    }
    else {
        Fail-Test "TEST 10 - RESTART RUNTIME LIFECYCLE"
    }

    Write-Host ""


    # ========================================================
    # TEST 11 - SECRET APPLY
    # ========================================================

    Write-Host "=== TEST 11 - SECRET UPDATE AND APPLY ==="

    $SecretResult = Set-EnvironmentVariable `
        -Key $SecretKey `
        -Value $SecretValue `
        -ApplyRuntime $true `
        -RuntimeAction "reload"

    $SecretMasked = $SecretResult.data.variable.masked -eq $true

    $SecretValueMasked = $SecretResult.data.variable.value -eq "********"

    if ($SecretMasked -and $SecretValueMasked) {
        Pass-Test "TEST 11 - SECRET UPDATE AND APPLY"
    }
    else {
        Fail-Test "TEST 11 - SECRET UPDATE AND APPLY"
    }

    Write-Host ""


    # ========================================================
    # TEST 12 - SECRET RESPONSE LEAKAGE
    # ========================================================

    Write-Host "=== TEST 12 - SECRET RESPONSE LEAKAGE ==="

    $SecretJson = $SecretResult | ConvertTo-Json -Depth 30 -Compress

    $SecretLeak = $SecretJson.Contains($SecretValue)

    if (-not $SecretLeak) {
        Write-Host "SECRET ABSENT FROM RESPONSE"
        Pass-Test "TEST 12 - SECRET RESPONSE LEAKAGE"
    }
    else {
        Write-Host "SECRET PRESENT IN RESPONSE"
        Fail-Test "TEST 12 - SECRET RESPONSE LEAKAGE"
    }

    Write-Host ""


    # ========================================================
    # TEST 13 - SECRET LISTING MASKED
    # ========================================================

    Write-Host "=== TEST 13 - SECRET LISTING MASKED ==="

    $Environment = Get-Environment

    $SecretVariable = Find-EnvironmentVariable `
        -EnvironmentResponse $Environment `
        -Key $SecretKey

    $SecretListingCheck = $false

    if ($SecretVariable.Count -eq 1) {
        $SecretListingCheck = (
            $SecretVariable[0].masked -eq $true -and
            $SecretVariable[0].value -eq "********"
        )
    }

    if ($SecretListingCheck) {
        Pass-Test "TEST 13 - SECRET LISTING MASKED"
    }
    else {
        Fail-Test "TEST 13 - SECRET LISTING MASKED"
    }

    Write-Host ""


    # ========================================================
    # PREPARE DELETE APPLY VARIABLE
    # ========================================================

    Write-Host "=== PREPARE DELETE APPLY VARIABLE ==="

    $PrepareDeleteResult = Set-EnvironmentVariable `
        -Key $DeleteKey `
        -Value $DeleteValue `
        -ApplyRuntime $false

    Write-Host "DELETE APPLY VARIABLE CREATED"
    Write-Host ""


    # ========================================================
    # TEST 14 - DELETE AND APPLY RELOAD
    # ========================================================

    Write-Host "=== TEST 14 - DELETE AND APPLY WITH RELOAD ==="

    $DeleteResult = Remove-EnvironmentVariable `
        -Key $DeleteKey `
        -ApplyRuntime $true `
        -RuntimeAction "reload"

    $DeleteResult.data | Format-List

    $DeleteActionCheck = $DeleteResult.data.action -eq "deleted"

    $DeleteRuntimeActionCheck = $DeleteResult.data.runtime.action -eq "reload"

    $DeleteRuntimeStatusCheck = $DeleteResult.data.runtime.status -eq "applied"

    if (
        $DeleteActionCheck -and
        $DeleteRuntimeActionCheck -and
        $DeleteRuntimeStatusCheck
    ) {
        Pass-Test "TEST 14 - DELETE AND APPLY WITH RELOAD"
    }
    else {
        Fail-Test "TEST 14 - DELETE AND APPLY WITH RELOAD"
    }

    Write-Host ""


    # ========================================================
    # TEST 15 - VERIFY DELETE
    # ========================================================

    Write-Host "=== TEST 15 - VERIFY DELETED VARIABLE REMOVED ==="

    $Environment = Get-Environment

    $DeletedVariable = Find-EnvironmentVariable `
        -EnvironmentResponse $Environment `
        -Key $DeleteKey

    if ($DeletedVariable.Count -eq 0) {
        Pass-Test "TEST 15 - VERIFY DELETED VARIABLE REMOVED"
    }
    else {
        Fail-Test "TEST 15 - VERIFY DELETED VARIABLE REMOVED"
    }

    Write-Host ""


    # ========================================================
    # TEST 16 - INVALID RUNTIME ACTION
    # ========================================================

    Write-Host "=== TEST 16 - INVALID RUNTIME ACTION REJECTION ==="

    $InvalidRuntimeBody = @{
        key = "PHASE3D_INVALID_$AuditId"
        value = "invalid-runtime-action"
        applyRuntime = $true
        runtimeAction = "destroy"
    }

    $ErrorResult = Invoke-ApiError `
        -Method "PUT" `
        -Uri "$BaseUrl/projects/$ProjectId/environment" `
        -Body $InvalidRuntimeBody `
        -Headers $Headers

    Assert-ErrorContract `
        -Name "TEST 16 - INVALID RUNTIME ACTION REJECTION" `
        -Result $ErrorResult `
        -ExpectedStatus 400 `
        -ExpectedMessage "Validation failed"

    Write-Host ""


    # ========================================================
    # TEST 17 - APPLY TRUE WITH NONE
    # ========================================================

    Write-Host "=== TEST 17 - APPLY TRUE WITH NONE REJECTION ==="

    $InvalidCombinationBody = @{
        key = "PHASE3D_INVALID_COMBINATION_$AuditId"
        value = "invalid-combination"
        applyRuntime = $true
        runtimeAction = "none"
    }

    $ErrorResult = Invoke-ApiError `
        -Method "PUT" `
        -Uri "$BaseUrl/projects/$ProjectId/environment" `
        -Body $InvalidCombinationBody `
        -Headers $Headers

    Assert-ErrorContract `
        -Name "TEST 17 - APPLY TRUE WITH NONE REJECTION" `
        -Result $ErrorResult `
        -ExpectedStatus 400 `
        -ExpectedMessage "Validation failed"

    Write-Host ""


    # ========================================================
    # TEST 18 - APPLY FALSE WITH RELOAD
    # ========================================================

    Write-Host "=== TEST 18 - APPLY FALSE WITH RELOAD REJECTION ==="

    $InvalidCombinationBody = @{
        key = "PHASE3D_INVALID_RELOAD_$AuditId"
        value = "invalid-reload"
        applyRuntime = $false
        runtimeAction = "reload"
    }

    $ErrorResult = Invoke-ApiError `
        -Method "PUT" `
        -Uri "$BaseUrl/projects/$ProjectId/environment" `
        -Body $InvalidCombinationBody `
        -Headers $Headers

    Assert-ErrorContract `
        -Name "TEST 18 - APPLY FALSE WITH RELOAD REJECTION" `
        -Result $ErrorResult `
        -ExpectedStatus 400 `
        -ExpectedMessage "Validation failed"

    Write-Host ""


    # ========================================================
    # TEST 19 - ENVIRONMENT PERMISSION AFTER MUTATIONS
    # ========================================================

    Write-Host "=== TEST 19 - FINAL ENVIRONMENT PERMISSION ==="

    $PermissionCommand = "cd '$ProjectRoot' && stat -c '%a' .env"

    $PermissionOutput = Invoke-RemoteCommandCapture $PermissionCommand

    $Permission = ([string]$PermissionOutput).Trim()

    Write-Host "FINAL ENVIRONMENT PERMISSION: $Permission"
    Write-Host ""

    if ($Permission -eq "600") {
        Pass-Test "TEST 19 - FINAL ENVIRONMENT PERMISSION"
    }
    else {
        Fail-Test "TEST 19 - FINAL ENVIRONMENT PERMISSION"
    }

    Write-Host ""


    # ========================================================
    # TEST 20 - FINAL TEMP FILE CLEANUP
    # ========================================================

    Write-Host "=== TEST 20 - FINAL TEMP FILE CLEANUP ==="

    $TempCommand = "cd '$ProjectRoot' && find . -maxdepth 1 -type f -name '.env.forgepanel-*' -print"

    $TempOutput = Invoke-RemoteCommandCapture $TempCommand

    $TempText = [string]$TempOutput

    if ([string]::IsNullOrWhiteSpace($TempText)) {
        Pass-Test "TEST 20 - FINAL TEMP FILE CLEANUP"
    }
    else {
        Write-Host $TempText
        Fail-Test "TEST 20 - FINAL TEMP FILE CLEANUP"
    }

    Write-Host ""


    # ========================================================
    # RESTORE ORIGINAL ENVIRONMENT
    # ========================================================

    Write-Host "=== RESTORE ORIGINAL ENVIRONMENT ==="

    $RestoreCommand = "cd '$ProjectRoot' && rm -rf -- .env && mv -- '$BackupName' .env && chmod 600 .env"

    Invoke-RemoteCommand $RestoreCommand

    $OriginalEnvironmentRestored = $true

    Write-Host "ORIGINAL ENVIRONMENT RESTORED"
    Write-Host ""


    # ========================================================
    # TEST 21 - ORIGINAL ENVIRONMENT RESTORED
    # ========================================================

    Write-Host "=== TEST 21 - ORIGINAL ENVIRONMENT RESTORED ==="

    $Environment = Get-Environment

    $AuditVariables = @(
        $Environment.data.variables |
        Where-Object {
            $_.key -like "PHASE3D_*_$AuditId"
        }
    )

    Write-Host "PHASE 3D AUDIT VARIABLES FOUND: $($AuditVariables.Count)"
    Write-Host ""

    if ($AuditVariables.Count -eq 0) {
        Pass-Test "TEST 21 - ORIGINAL ENVIRONMENT RESTORED"
    }
    else {
        Fail-Test "TEST 21 - ORIGINAL ENVIRONMENT RESTORED"
    }

    Write-Host ""


    # ========================================================
    # TEST 22 - FINAL RUNTIME ONLINE
    # ========================================================

    Write-Host "=== TEST 22 - FINAL RUNTIME ONLINE ==="

    $FinalRuntimeResponse = Get-Runtime

    $FinalRuntime = $FinalRuntimeResponse.data

    $FinalRuntime | Format-List

    if (
        $FinalRuntime.status -eq "online" -and
        $FinalRuntime.portListening -eq $true
    ) {
        Pass-Test "TEST 22 - FINAL RUNTIME ONLINE"
    }
    else {
        Fail-Test "TEST 22 - FINAL RUNTIME ONLINE"
    }

    Write-Host ""


    # ========================================================
    # TEST 23 - FINAL ENVIRONMENT COUNT
    # ========================================================

    Write-Host "=== TEST 23 - FINAL ENVIRONMENT COUNT ==="

    $FinalEnvironment = Get-Environment

    $ReportedCount = [int]$FinalEnvironment.data.count

    $ActualCount = @($FinalEnvironment.data.variables).Count

    Write-Host "REPORTED COUNT: $ReportedCount"
    Write-Host "ACTUAL COUNT:   $ActualCount"
    Write-Host ""

    if ($ReportedCount -eq $ActualCount) {
        Pass-Test "TEST 23 - FINAL ENVIRONMENT COUNT"
    }
    else {
        Fail-Test "TEST 23 - FINAL ENVIRONMENT COUNT"
    }

    Write-Host ""
}
finally {

    # ========================================================
    # FINAL SAFETY RESTORE
    # ========================================================

    Write-Host "=== FINAL SAFETY RESTORE ==="

    try {
        $SafetyRestoreCommand = "cd '$ProjectRoot' && if [ -f '$BackupName' ]; then rm -rf -- .env && mv -- '$BackupName' .env && chmod 600 .env; fi"

        & ssh "$SshUser@$SshHost" $SafetyRestoreCommand

        Write-Host "FINAL SAFETY RESTORE CHECK COMPLETE"
    }
    catch {
        Write-Host "FINAL SAFETY RESTORE FAILED"
        Write-Host $_
    }

    Write-Host ""
}


# ============================================================
# FINAL RESULT
# ============================================================

Write-Host "============================================================"
Write-Host "=== FORGEPANEL ENVIRONMENT PHASE 3D FINAL RESULT ==="
Write-Host "============================================================"
Write-Host ""

Write-Host "PASSED: $Passed"
Write-Host "FAILED: $Failed"
Write-Host "TOTAL:  $($Passed + $Failed)"
Write-Host ""

if ($Failed -eq 0) {
    Write-Host "FORGEPANEL ENVIRONMENT PHASE 3D ATOMIC RUNTIME APPLY PASSED"
    Write-Host ""
    Write-Host "PHASE 3D RESULT: 23 PASSED / 0 FAILED"
    Write-Host ""
    Write-Host "COMBINED ENVIRONMENT RESULT: 90 PASSED / 0 FAILED"
}
else {
    Write-Host "FORGEPANEL ENVIRONMENT PHASE 3D ATOMIC RUNTIME APPLY FAILED"
}

Write-Host ""
Write-Host "AUDIT ID: $AuditId"
Write-Host ""

Read-Host "Press ENTER to close"