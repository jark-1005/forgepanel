$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "============================================================"
Write-Host "=== FORGEPANEL FILE MANAGER PHASE 2D DELETE MUTATION PATCH ==="
Write-Host "============================================================"
Write-Host ""

$ServiceFile = "modules/projects/services/project-file.service.js"
$ValidatorFile = "modules/projects/validators/project.validator.js"
$ControllerFile = "modules/projects/controllers/project.controller.js"
$RoutesFile = "modules/projects/routes/project.routes.js"

$files = @($ServiceFile,$ValidatorFile,$ControllerFile,$RoutesFile)
foreach ($file in $files) {
    if (-not (Test-Path $file)) { throw "FILE NOT FOUND: $file" }
    Copy-Item $file "$file.phase2d.bak" -Force
    Write-Host "BACKUP  $file"
}
Write-Host ""

# ---------------- SERVICE ----------------
Write-Host "=== PATCH DELETE SERVICE ==="
$content = Get-Content $ServiceFile -Raw

if (-not $content.Contains("const buildDeleteCommand =")) {
$helper = @'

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

    'TARGET_REAL=$(realpath -- "$TARGET") || exit 47',

    'case "$TARGET_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*) ;; *) exit 49 ;; esac',

    'if [ "$TARGET_REAL" = "$ROOT_REAL" ]; then exit 58; fi',

    'if [ -L "$TARGET" ]; then TYPE=symlink; rm -- "$TARGET" || exit 62; printf "%s" "$TYPE"; exit 0; fi',

    'if [ -f "$TARGET_REAL" ]; then TYPE=file; rm -- "$TARGET_REAL" || exit 62; printf "%s" "$TYPE"; exit 0; fi',

    'if [ -d "$TARGET_REAL" ]; then',
    '  if find "$TARGET_REAL" -mindepth 1 -maxdepth 1 -print -quit | grep -q .; then exit 61; fi',
    '  TYPE=directory',
    '  rmdir -- "$TARGET_REAL" || exit 62',
    '  printf "%s" "$TYPE"',
    '  exit 0',
    'fi',

    'exit 62',
  ].join("; ");
};

const mapDeleteResult = (
  result
) => {
  if (result.exitCode === 49) {
    throwProjectFileServiceError(
      "PATH_ESCAPE_DETECTED"
    );
  }

  if (result.exitCode === 58) {
    throwProjectFileServiceError(
      "ROOT_MUTATION_FORBIDDEN"
    );
  }

  if (result.exitCode === 60) {
    throwProjectFileServiceError(
      "FILE_NOT_FOUND"
    );
  }

  if (result.exitCode === 61) {
    throwProjectFileServiceError(
      "DIRECTORY_NOT_EMPTY"
    );
  }

  if (result.exitCode === 62) {
    throwProjectFileServiceError(
      "FILE_DELETE_FAILED"
    );
  }

  if (result.exitCode !== 0) {
    throwProjectFileServiceError(
      "FILE_DELETE_FAILED"
    );
  }
};
'@

    $anchor = "const mapDirectoryListResult ="
    $idx = $content.IndexOf($anchor)
    if ($idx -lt 0) { throw "SERVICE HELPER INSERT ANCHOR NOT FOUND" }
    $content = $content.Insert($idx, $helper + "`r`n")
    Write-Host "INSERTED DELETE COMMAND + RESULT MAPPER"
} else {
    Write-Host "DELETE HELPERS ALREADY PRESENT"
}

if (-not $content.Contains("async deleteProjectFile(")) {
$method = @'
  async deleteProjectFile(
    projectId,
    input = {},
    user
  ) {
    const runtimeContext =
      await projectRuntimeService
        .getRuntimeContext(
          projectId,
          user
        );

    const deploymentPath =
      runtimeContext.project
        ?.deploymentPath;

    const resolvedPath =
      resolveProjectFileMutationPath(
        deploymentPath,
        input.path
      );

    const command =
      buildDeleteCommand({
        projectRoot:
          resolvedPath.projectRoot,

        targetPath:
          resolvedPath.targetPath,
      });

    let executionResult;

    try {
      executionResult =
        await sshManager.executeStream(
          runtimeContext.server,
          command
        );
    } catch (error) {
      const result =
        normalizeExecutionResult(error);

      if (result.exitCode !== 0) {
        mapDeleteResult(result);
      }

      throwProjectFileServiceError(
        "FILE_DELETE_FAILED"
      );
    }

    const result =
      normalizeExecutionResult(
        executionResult
      );

    mapDeleteResult(result);

    const deletedType =
      result.stdout.trim();

    if (
      deletedType !== "file" &&
      deletedType !== "directory" &&
      deletedType !== "symlink"
    ) {
      throwProjectFileServiceError(
        "FILE_DELETE_FAILED"
      );
    }

    return {
      path: resolvedPath.relativePath,
      type: deletedType,
    };
  },

'@
    $end = $content.LastIndexOf("};")
    if ($end -lt 0) { throw "SERVICE EXPORT END NOT FOUND" }
    $content = $content.Insert($end, $method)
    Write-Host "INSERTED deleteProjectFile METHOD"
} else {
    Write-Host "DELETE METHOD ALREADY PRESENT"
}
Set-Content $ServiceFile $content -Encoding UTF8

# ---------------- VALIDATOR ----------------
Write-Host ""
Write-Host "=== PATCH DELETE VALIDATOR ==="
$content = Get-Content $ValidatorFile -Raw
if (-not $content.Contains("projectFileDeleteSchema")) {
$schema = @'

/* -------------------------------------------------------
 * PROJECT FILE DELETE
 * ----------------------------------------------------- */

export const projectFileDeleteSchema =
  Joi.object({
    projectId: Joi.string()
      .hex()
      .length(24)
      .required(),

    path: Joi.string()
      .max(
        projectFileConfig.maxPathLength
      )
      .required(),
  });
'@
    $content += $schema
    Set-Content $ValidatorFile $content -Encoding UTF8
    Write-Host "INSERTED projectFileDeleteSchema"
} else { Write-Host "DELETE VALIDATOR ALREADY PRESENT" }

# ---------------- CONTROLLER ----------------
Write-Host ""
Write-Host "=== PATCH DELETE CONTROLLER ==="
$content = Get-Content $ControllerFile -Raw
if (-not $content.Contains("deleteProjectFile:")) {
$method = @'
  deleteProjectFile: asyncHandler(
    async (req, res) => {
      const result =
        await projectFileService
          .deleteProjectFile(
            req.params.projectId,
            req.body,
            req.user
          );

      return sendSuccess(
        res,
        result,
        "Project file deleted successfully."
      );
    }
  ),

'@
    $end = $content.LastIndexOf("};")
    if ($end -lt 0) { throw "CONTROLLER EXPORT END NOT FOUND" }
    $content = $content.Insert($end, $method)
    Set-Content $ControllerFile $content -Encoding UTF8
    Write-Host "INSERTED deleteProjectFile CONTROLLER"
} else { Write-Host "DELETE CONTROLLER ALREADY PRESENT" }

# ---------------- ROUTES ----------------
Write-Host ""
Write-Host "=== PATCH DELETE ROUTE ==="
$content = Get-Content $RoutesFile -Raw

if (-not $content.Contains("projectFileDeleteSchema")) {
    $needle = "  projectDirectoryCreateSchema,"
    if (-not $content.Contains($needle)) { throw "ROUTE VALIDATOR IMPORT ANCHOR NOT FOUND" }
    $content = $content.Replace($needle, "$needle`r`n  projectFileDeleteSchema,")
    Write-Host "INSERTED DELETE VALIDATOR IMPORT"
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
    $needle = 'router.get(' + "`r`n" + '  "/:projectId/files",'
    $idx = $content.IndexOf($needle)
    if ($idx -lt 0) {
        $needle = 'router.get(' + "`n" + '  "/:projectId/files",'
        $idx = $content.IndexOf($needle)
    }
    if ($idx -lt 0) { throw "FILES GET ROUTE ANCHOR NOT FOUND" }
    $content = $content.Insert($idx, $route + "`r`n")
    Write-Host "INSERTED DELETE /:projectId/files ROUTE"
}
Set-Content $RoutesFile $content -Encoding UTF8

Write-Host ""
Write-Host "=== NODE SYNTAX CHECK ==="
foreach ($file in $files) {
    node --check $file
    if ($LASTEXITCODE -ne 0) { throw "NODE SYNTAX FAILED: $file" }
    Write-Host "OK  $file"
}

Write-Host ""
Write-Host "=== PHASE 2D STATIC CONTRACT AUDIT ==="
$service = Get-Content $ServiceFile -Raw
$validator = Get-Content $ValidatorFile -Raw
$controller = Get-Content $ControllerFile -Raw
$routes = Get-Content $RoutesFile -Raw

$checks = @(
    @("DELETE COMMAND", $service.Contains("const buildDeleteCommand =")),
    @("MUTATION RESOLVER", $service.Contains("async deleteProjectFile(") -and $service.Contains("resolveProjectFileMutationPath(")),
    @("REALPATH CONTAINMENT", $service.Contains('case "$TARGET_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*)')),
    @("ROOT DELETE BLOCK", $service.Contains('if [ "$TARGET_REAL" = "$ROOT_REAL" ]; then exit 58; fi')),
    @("NON EMPTY DIRECTORY BLOCK", $service.Contains("then exit 61; fi")),
    @("NO RECURSIVE DELETE", -not $service.Contains("rm -rf")),
    @("FILE DELETE", $service.Contains('rm -- "$TARGET_REAL"')),
    @("EMPTY DIRECTORY DELETE", $service.Contains('rmdir -- "$TARGET_REAL"')),
    @("DELETE VALIDATOR", $validator.Contains("projectFileDeleteSchema")),
    @("DELETE CONTROLLER", $controller.Contains("deleteProjectFile:")),
    @("DELETE ROUTE", $routes.Contains("projectController.deleteProjectFile"))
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

if ($failed -gt 0) { throw "PHASE 2D STATIC CONTRACT AUDIT FAILED" }

Write-Host "============================================================"
Write-Host "PHASE 2D SECURE DELETE MUTATION STATIC PATCH PASSED"
Write-Host "============================================================"
