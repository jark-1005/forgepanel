$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "============================================================"
Write-Host "=== FORGEPANEL PHASE 2D CONTROLLER + ROUTE STRUCTURE FIX ==="
Write-Host "============================================================"
Write-Host ""

$ControllerFile = "modules/projects/controllers/project.controller.js"
$RoutesFile = "modules/projects/routes/project.routes.js"
$ValidatorFile = "modules/projects/validators/project.validator.js"
$ServiceFile = "modules/projects/services/project-file.service.js"

foreach ($file in @($ControllerFile,$RoutesFile,$ValidatorFile,$ServiceFile)) {
    if (-not (Test-Path $file)) { throw "FILE NOT FOUND: $file" }
    Copy-Item $file "$file.phase2d-fix.bak" -Force
    Write-Host "BACKUP  $file"
}

Write-Host ""
Write-Host "=== VERIFY PREVIOUS SERVICE + VALIDATOR PATCH ==="
$service = Get-Content $ServiceFile -Raw
$validator = Get-Content $ValidatorFile -Raw

if (-not $service.Contains("async deleteProjectFile(")) {
    throw "DELETE SERVICE METHOD MISSING - PREVIOUS PATCH DID NOT REACH SERVICE"
}
if (-not $validator.Contains("projectFileDeleteSchema")) {
    throw "DELETE VALIDATOR MISSING - PREVIOUS PATCH DID NOT REACH VALIDATOR"
}
Write-Host "OK  deleteProjectFile SERVICE"
Write-Host "OK  projectFileDeleteSchema"

Write-Host ""
Write-Host "=== PATCH CLASS CONTROLLER ==="
$content = Get-Content $ControllerFile -Raw

if (-not $content.Contains("async deleteProjectFile(")) {
$method = @'

  /**
   * DELETE /projects/:projectId/files
   */
  async deleteProjectFile(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectFileService
          .deleteProjectFile(
            req.params.projectId,
            req.validated,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project file deleted successfully."
      );
    } catch (error) {
      next(error);
    }
  }
'@

    $marker = "`n}`n`nexport default new ProjectController();"
    $idx = $content.LastIndexOf($marker)

    if ($idx -lt 0) {
        $marker = "`r`n}`r`n`r`nexport default new ProjectController();"
        $idx = $content.LastIndexOf($marker)
    }

    if ($idx -lt 0) {
        throw "PROJECT CONTROLLER CLASS END NOT FOUND"
    }

    $content = $content.Insert($idx, $method)
    Set-Content $ControllerFile $content -Encoding UTF8
    Write-Host "INSERTED deleteProjectFile CLASS METHOD"
} else {
    Write-Host "deleteProjectFile CONTROLLER ALREADY PRESENT"
}

Write-Host ""
Write-Host "=== PATCH DELETE ROUTE ==="
$content = Get-Content $RoutesFile -Raw

if (-not $content.Contains("projectFileDeleteSchema")) {
    $needle = "  projectDirectoryCreateSchema,"
    if (-not $content.Contains($needle)) {
        throw "ROUTE VALIDATOR IMPORT ANCHOR NOT FOUND"
    }
    $content = $content.Replace(
        $needle,
        "$needle`r`n  projectFileDeleteSchema,"
    )
    Write-Host "INSERTED projectFileDeleteSchema IMPORT"
} else {
    Write-Host "DELETE VALIDATOR IMPORT ALREADY PRESENT"
}

if (-not $content.Contains("projectController.deleteProjectFile")) {
$route = @'

router.delete(
  "/:projectId/files",
  auth,
  validate(projectFileDeleteSchema),
  projectController.deleteProjectFile
);

'@

    $marker = "router.get(`r`n  `"/:projectId/files`","
    $idx = $content.IndexOf($marker)

    if ($idx -lt 0) {
        $marker = "router.get(`n  `"/:projectId/files`","
        $idx = $content.IndexOf($marker)
    }

    if ($idx -lt 0) {
        throw "PROJECT FILE LIST ROUTE ANCHOR NOT FOUND"
    }

    $content = $content.Insert($idx, $route)
    Write-Host "INSERTED DELETE /:projectId/files ROUTE"
} else {
    Write-Host "DELETE ROUTE ALREADY PRESENT"
}

Set-Content $RoutesFile $content -Encoding UTF8

Write-Host ""
Write-Host "=== NODE SYNTAX CHECK ==="
foreach ($file in @($ServiceFile,$ValidatorFile,$ControllerFile,$RoutesFile)) {
    node --check $file
    if ($LASTEXITCODE -ne 0) {
        throw "NODE SYNTAX FAILED: $file"
    }
    Write-Host "OK  $file"
}

Write-Host ""
Write-Host "=== PHASE 2D COMPLETE STATIC CONTRACT AUDIT ==="

$service = Get-Content $ServiceFile -Raw
$validator = Get-Content $ValidatorFile -Raw
$controller = Get-Content $ControllerFile -Raw
$routes = Get-Content $RoutesFile -Raw

$checks = @(
    @("DELETE COMMAND", $service.Contains("const buildDeleteCommand =")),
    @("DELETE RESULT MAPPER", $service.Contains("const mapDeleteResult =")),
    @("DELETE SERVICE METHOD", $service.Contains("async deleteProjectFile(")),
    @("MUTATION RESOLVER", $service.Contains("resolveProjectFileMutationPath(")),
    @("REALPATH CONTAINMENT", $service.Contains('case "$TARGET_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*)')),
    @("ROOT DELETE BLOCK", $service.Contains('if [ "$TARGET_REAL" = "$ROOT_REAL" ]; then exit 58; fi')),
    @("NON EMPTY DIRECTORY BLOCK", $service.Contains("exit 61")),
    @("NO RECURSIVE DELETE", -not $service.Contains("rm -rf")),
    @("FILE DELETE", $service.Contains('rm -- "$TARGET_REAL"')),
    @("EMPTY DIRECTORY DELETE", $service.Contains('rmdir -- "$TARGET_REAL"')),
    @("DELETE VALIDATOR", $validator.Contains("projectFileDeleteSchema")),
    @("DELETE CONTROLLER", $controller.Contains("async deleteProjectFile(")),
    @("DELETE ROUTE VALIDATOR IMPORT", $routes.Contains("projectFileDeleteSchema")),
    @("DELETE HTTP ROUTE", $routes.Contains("projectController.deleteProjectFile"))
)

$passed = 0
$failed = 0

foreach ($check in $checks) {
    if ($check[1]) {
        Write-Host ("OK    " + $check[0])
        $passed++
    } else {
        Write-Host ("FAIL  " + $check[0])
        $failed++
    }
}

Write-Host ""
Write-Host "PASSED: $passed"
Write-Host "FAILED: $failed"
Write-Host "TOTAL:  $($passed + $failed)"
Write-Host ""

if ($failed -gt 0) {
    throw "PHASE 2D COMPLETE STATIC CONTRACT AUDIT FAILED"
}

Write-Host "============================================================"
Write-Host "PHASE 2D SECURE DELETE MUTATION STATIC PATCH PASSED"
Write-Host "============================================================"
