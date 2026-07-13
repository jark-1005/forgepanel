$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "============================================================"
Write-Host "=== FORGEPANEL PHASE 2D DELETE RUNTIME EXECUTION FIX ==="
Write-Host "============================================================"
Write-Host ""

$File = "modules/projects/services/project-file.service.js"
if (-not (Test-Path $File)) { throw "FILE NOT FOUND: $File" }
Copy-Item $File "$File.phase2d-runtime-fix.bak" -Force
Write-Host "BACKUP  $File"

$content = Get-Content $File -Raw

Write-Host ""
Write-Host "=== PATCH DELETE COMMAND ==="

$start = $content.IndexOf("const buildDeleteCommand =")
$end = $content.IndexOf("const mapDeleteResult =", $start)
if ($start -lt 0 -or $end -lt 0) { throw "DELETE HELPER BLOCK NOT FOUND" }

$newHelper = @'
const buildDeleteCommand = ({
  projectRoot,
  targetPath,
}) => {
  const quotedProjectRoot =
    quoteShellArgument(projectRoot);

  const quotedTargetPath =
    quoteShellArgument(targetPath);

  return [
    `ROOT=${quotedProjectRoot}`,
    `TARGET=${quotedTargetPath}`,
    'ROOT_REAL=$(realpath -- "$ROOT") || exit 47',
    'if [ ! -e "$TARGET" ] && [ ! -L "$TARGET" ]; then exit 60; fi',
    'if [ -L "$TARGET" ]; then rm -- "$TARGET" || exit 62; printf "%s" "symlink"; exit 0; fi',
    'TARGET_REAL=$(realpath -- "$TARGET") || exit 47',
    'case "$TARGET_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*) ;; *) exit 49 ;; esac',
    'if [ "$TARGET_REAL" = "$ROOT_REAL" ]; then exit 58; fi',
    'if [ -f "$TARGET_REAL" ]; then rm -- "$TARGET_REAL" || exit 62; printf "%s" "file"; exit 0; fi',
    'if [ -d "$TARGET_REAL" ]; then if [ -n "$(find "$TARGET_REAL" -mindepth 1 -maxdepth 1 -print -quit)" ]; then exit 61; fi; rmdir -- "$TARGET_REAL" || exit 62; printf "%s" "directory"; exit 0; fi',
    'exit 62',
  ].join("; ");
};

'@

$content = $content.Substring(0,$start) + $newHelper + $content.Substring($end)
Set-Content $File $content -Encoding UTF8
Write-Host "REPLACED DELETE COMMAND WITH SINGLE-SHELL SAFE COMMAND"

Write-Host ""
Write-Host "=== NODE SYNTAX CHECK ==="
node --check $File
if ($LASTEXITCODE -ne 0) { throw "NODE SYNTAX FAILED" }
Write-Host "PROJECT FILE SERVICE SYNTAX OK"

Write-Host ""
Write-Host "=== DELETE COMMAND STATIC AUDIT ==="
$content = Get-Content $File -Raw
$checks = @(
  @("DELETE COMMAND", $content.Contains("const buildDeleteCommand =")),
  @("MISSING TARGET EXIT 60", $content.Contains("exit 60")),
  @("NON EMPTY EXIT 61", $content.Contains("exit 61")),
  @("DELETE FAILURE EXIT 62", $content.Contains("exit 62")),
  @("FILE RM", $content.Contains('rm -- "$TARGET_REAL"')),
  @("DIRECTORY RMDIR", $content.Contains('rmdir -- "$TARGET_REAL"')),
  @("NO RM RF", -not $content.Contains("rm -rf")),
  @("SINGLE LINE DIRECTORY BRANCH", $content.Contains('if [ -d "$TARGET_REAL" ]; then if [ -n "$(find "$TARGET_REAL" -mindepth 1 -maxdepth 1 -print -quit)" ]; then exit 61; fi; rmdir -- "$TARGET_REAL" || exit 62; printf "%s" "directory"; exit 0; fi'))
)

$passed=0
$failed=0
foreach($check in $checks){
  if($check[1]){ Write-Host ("OK    "+$check[0]); $passed++ }
  else { Write-Host ("FAIL  "+$check[0]); $failed++ }
}

Write-Host ""
Write-Host "PASSED: $passed"
Write-Host "FAILED: $failed"
Write-Host "TOTAL:  $($passed+$failed)"
Write-Host ""

if($failed -gt 0){ throw "PHASE 2D DELETE RUNTIME EXECUTION FIX FAILED" }

Write-Host "============================================================"
Write-Host "PHASE 2D DELETE RUNTIME EXECUTION FIX PASSED"
Write-Host "============================================================"
