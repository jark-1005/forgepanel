$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "============================================================"
Write-Host "=== FORGEPANEL PHASE 2C FINAL CONTRACT MESSAGE FIX ==="
Write-Host "============================================================"
Write-Host ""

$ConstantsFile = "modules/projects/constants/project-file.constants.js"

if (-not (Test-Path $ConstantsFile)) {
    throw "CONSTANTS FILE NOT FOUND: $ConstantsFile"
}

$BackupFile = "$ConstantsFile.phase2c-contract-fix.bak"
Copy-Item $ConstantsFile $BackupFile -Force
Write-Host "BACKUP  $ConstantsFile"
Write-Host ""

$content = Get-Content $ConstantsFile -Raw

Write-Host "=== PATCH MOVE CONTRACT MESSAGES ==="

$destinationOld = @'
  DESTINATION_ALREADY_EXISTS:
    "A project file or directory already exists at the destination path.",
'@

$destinationNew = @'
  DESTINATION_ALREADY_EXISTS:
    "The destination project path already exists.",
'@

if ($content.Contains($destinationOld)) {
    $content = $content.Replace($destinationOld, $destinationNew)
    Write-Host "PATCHED DESTINATION_ALREADY_EXISTS MESSAGE"
}
elseif ($content.Contains('"The destination project path already exists."')) {
    Write-Host "DESTINATION_ALREADY_EXISTS MESSAGE ALREADY CORRECT"
}
else {
    throw "DESTINATION_ALREADY_EXISTS MESSAGE ANCHOR NOT FOUND"
}

$rootMessage = @'
  ROOT_MUTATION_FORBIDDEN:
    "The project deployment root cannot be modified by this operation.",
'@

$moveMessages = @'
  ROOT_MUTATION_FORBIDDEN:
    "The project deployment root cannot be modified by this operation.",

  MOVE_INTO_SELF_FORBIDDEN:
    "The source project directory cannot be moved into itself.",

  SOURCE_NOT_FOUND:
    "The source project path was not found.",
'@

if (
    -not $content.Contains("MOVE_INTO_SELF_FORBIDDEN:`r`n") -and
    -not $content.Contains("MOVE_INTO_SELF_FORBIDDEN:`n")
) {
    if (-not $content.Contains($rootMessage)) {
        throw "ROOT_MUTATION_FORBIDDEN MESSAGE ANCHOR NOT FOUND"
    }

    $content = $content.Replace($rootMessage, $moveMessages)
    Write-Host "INSERTED MOVE_INTO_SELF_FORBIDDEN MESSAGE"
    Write-Host "INSERTED SOURCE_NOT_FOUND MESSAGE"
}
else {
    Write-Host "MOVE-SPECIFIC MESSAGES ALREADY PRESENT"
}

Set-Content -Path $ConstantsFile -Value $content -Encoding UTF8
Write-Host "UPDATED $ConstantsFile"
Write-Host ""

Write-Host "=== NODE SYNTAX CHECK ==="
node --check $ConstantsFile

if ($LASTEXITCODE -ne 0) {
    throw "CONSTANTS NODE SYNTAX CHECK FAILED"
}

Write-Host "CONSTANTS SYNTAX OK"
Write-Host ""

Write-Host "=== PHASE 2C CONTRACT STATIC AUDIT ==="

$content = Get-Content $ConstantsFile -Raw

$checks = @(
    @{
        Name = "SOURCE_NOT_FOUND FAILURE CODE"
        Pattern = 'SOURCE_NOT_FOUND:\s*"source_not_found"'
    },
    @{
        Name = "SOURCE_NOT_FOUND STATUS"
        Pattern = 'SOURCE_NOT_FOUND:\s*404'
    },
    @{
        Name = "SOURCE_NOT_FOUND MESSAGE"
        Pattern = 'SOURCE_NOT_FOUND:\s*"The source project path was not found\."'
    },
    @{
        Name = "MOVE_INTO_SELF FAILURE CODE"
        Pattern = 'MOVE_INTO_SELF_FORBIDDEN:\s*"move_into_self_forbidden"'
    },
    @{
        Name = "MOVE_INTO_SELF STATUS"
        Pattern = 'MOVE_INTO_SELF_FORBIDDEN:\s*400'
    },
    @{
        Name = "MOVE_INTO_SELF MESSAGE"
        Pattern = 'MOVE_INTO_SELF_FORBIDDEN:\s*"The source project directory cannot be moved into itself\."'
    },
    @{
        Name = "DESTINATION MESSAGE"
        Pattern = 'DESTINATION_ALREADY_EXISTS:\s*"The destination project path already exists\."'
    }
)

$passed = 0
$failed = 0

foreach ($check in $checks) {
    if ($content -match $check.Pattern) {
        Write-Host ("OK    " + $check.Name)
        $passed++
    }
    else {
        Write-Host ("FAIL  " + $check.Name)
        $failed++
    }
}

Write-Host ""
Write-Host "PASSED: $passed"
Write-Host "FAILED: $failed"
Write-Host "TOTAL:  $($passed + $failed)"
Write-Host ""

if ($failed -gt 0) {
    throw "PHASE 2C CONTRACT STATIC AUDIT FAILED"
}

Write-Host "============================================================"
Write-Host "PHASE 2C FINAL CONTRACT MESSAGE FIX PASSED"
Write-Host "============================================================"
Write-Host ""
Write-Host "NOW RERUN:"
Write-Host 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\file-manager-phase2c-runtime.audit.ps1"'
