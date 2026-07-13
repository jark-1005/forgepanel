$ErrorActionPreference = "Stop"

Write-Host "============================================================"
Write-Host "=== FORGEPANEL PHASE 4M TO 4Q FINAL ARCHITECTURE AUDIT ==="
Write-Host "============================================================"

$BaseUrl = "http://localhost:5000"

Write-Host ""
Write-Host "=== FORGEPANEL LOGIN ==="
Write-Host ""

$Email = Read-Host "Enter ForgePanel login email"

$SecurePassword = Read-Host "Enter ForgePanel login password" -AsSecureString

$PasswordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR(
    $SecurePassword
)

try {
    $Password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR(
        $PasswordPointer
    )
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR(
        $PasswordPointer
    )
}

$LoginBody = @{
    email = $Email
    password = $Password
} | ConvertTo-Json

$Password = $null
$SecurePassword = $null

try {
    $LoginResponse = Invoke-RestMethod `
        -Uri "$BaseUrl/api/auth/login" `
        -Method Post `
        -ContentType "application/json" `
        -Body $LoginBody
}
catch {
    Write-Host "FAIL: ForgePanel login request failed"
    Write-Host $_.Exception.Message
    throw
}

$Token = $null

if ($LoginResponse.token) {
    $Token = $LoginResponse.token
}
elseif ($LoginResponse.data -and $LoginResponse.data.token) {
    $Token = $LoginResponse.data.token
}
elseif (
    $LoginResponse.data -and
    $LoginResponse.data.accessToken
) {
    $Token = $LoginResponse.data.accessToken
}
elseif ($LoginResponse.accessToken) {
    $Token = $LoginResponse.accessToken
}

if (-not $Token) {
    Write-Host "FAIL: Authentication token was not found in login response"
    $LoginResponse | ConvertTo-Json -Depth 10
    throw "ForgePanel authentication token resolution failed."
}

Write-Host "PASS: ForgePanel authentication completed"
Write-Host "PASS: Authentication token resolved"

$Headers = @{
    Authorization = "Bearer $Token"
}

Write-Host ""
Write-Host "=== RUNNING STATIC AND CONTRACT AUDIT ==="
Write-Host ""

@'
import fs from "fs";
import path from "path";

console.log(
  "============================================================"
);

console.log(
  "=== FORGEPANEL PHASE 4M TO 4Q ARCHITECTURE AUDIT ==="
);

console.log(
  "============================================================"
);

function assert(
  condition,
  message
) {
  if (!condition) {
    throw new Error(
      `FAIL: ${message}`
    );
  }

  console.log(
    `PASS: ${message}`
  );
}

function resolveFile(
  candidates
) {
  for (
    const candidate of
    candidates
  ) {
    const absolutePath =
      path.resolve(
        process.cwd(),
        candidate
      );

    if (
      fs.existsSync(
        absolutePath
      )
    ) {
      return absolutePath;
    }
  }

  return null;
}

function readFile(
  filePath
) {
  return fs.readFileSync(
    filePath,
    "utf8"
  );
}

/* -------------------------------------------------------
 * RESOLVE CORE FILES
 * ----------------------------------------------------- */

const deploymentModelPath =
  resolveFile([
    "./models/Deployment.js",
  ]);

const backupModelPath =
  resolveFile([
    "./models/Backup.js",
  ]);

const deploymentQueuePath =
  resolveFile([
    "./modules/deployments/queue/deployment.queue.js",
  ]);

const deploymentWorkerPath =
  resolveFile([
    "./modules/deployments/queue/deployment.worker.js",
  ]);

const rollbackWorkerPath =
  resolveFile([
    "./modules/deployments/queue/rollback.worker.js",
  ]);

const deploymentServicePath =
  resolveFile([
    "./modules/deployments/services/deployments.service.js",
  ]);

const deploymentRepositoryPath =
  resolveFile([
    "./modules/deployments/repositories/deployments.repository.js",
  ]);

const reconciliationPath =
  resolveFile([
    "./modules/deployments/services/deployment-reconciliation.service.js",
  ]);

const deploymentBootstrapPath =
  resolveFile([
    "./modules/deployments/deployment.bootstrap.js",
  ]);

const backupsServicePath =
  resolveFile([
    "./modules/backups/services/backups.service.js",
  ]);

const backupRepositoryPath =
  resolveFile([
    "./modules/backups/repositories/backups.repository.js",
  ]);

const projectRepositoryPath =
  resolveFile([
    "./modules/projects/repositories/project.repository.js",
  ]);

const orchestratorPath =
  resolveFile([
    "./integrations/deployment/orchestration/deployment-orchestrator.js",
  ]);

/* -------------------------------------------------------
 * FILE EXISTENCE
 * ----------------------------------------------------- */

assert(
  deploymentModelPath,
  "Deployment model file exists"
);

assert(
  backupModelPath,
  "Backup model file exists"
);

assert(
  deploymentQueuePath,
  "Deployment queue file exists"
);

assert(
  deploymentWorkerPath,
  "Deployment worker file exists"
);

assert(
  rollbackWorkerPath,
  "Rollback worker file exists"
);

assert(
  deploymentServicePath,
  "Deployment service file exists"
);

assert(
  deploymentRepositoryPath,
  "Deployment repository file exists"
);

assert(
  reconciliationPath,
  "Deployment reconciliation file exists"
);

assert(
  deploymentBootstrapPath,
  "Deployment bootstrap file exists"
);

assert(
  backupsServicePath,
  "Backups service file exists"
);

assert(
  backupRepositoryPath,
  "Backup repository file exists"
);

assert(
  projectRepositoryPath,
  "Project repository file exists"
);

assert(
  orchestratorPath,
  "Deployment orchestrator file exists"
);

/* -------------------------------------------------------
 * READ FILES
 * ----------------------------------------------------- */

const deploymentModel =
  readFile(
    deploymentModelPath
  );

const backupModel =
  readFile(
    backupModelPath
  );

const deploymentQueue =
  readFile(
    deploymentQueuePath
  );

const deploymentWorker =
  readFile(
    deploymentWorkerPath
  );

const rollbackWorker =
  readFile(
    rollbackWorkerPath
  );

const deploymentService =
  readFile(
    deploymentServicePath
  );

const deploymentRepository =
  readFile(
    deploymentRepositoryPath
  );

const reconciliation =
  readFile(
    reconciliationPath
  );

const deploymentBootstrap =
  readFile(
    deploymentBootstrapPath
  );

const backupsService =
  readFile(
    backupsServicePath
  );

const backupRepository =
  readFile(
    backupRepositoryPath
  );

const projectRepository =
  readFile(
    projectRepositoryPath
  );

const orchestrator =
  readFile(
    orchestratorPath
  );

/* -------------------------------------------------------
 * PHASE 4M
 * DEPLOYMENT RELEASE STATE
 * ----------------------------------------------------- */

console.log(
  "------------------------------------------------------------"
);

console.log(
  "=== PHASE 4M RELEASE STATE ==="
);

console.log(
  "------------------------------------------------------------"
);

assert(
  deploymentModel.includes(
    "previousDeployment"
  ),
  "Previous deployment relationship exists"
);

assert(
  deploymentModel.includes(
    "isCurrent"
  ),
  "Current deployment state exists"
);

assert(
  deploymentModel.includes(
    "preDeploymentBackup"
  ),
  "Pre-deployment backup relationship exists"
);

assert(
  deploymentModel.includes(
    "releaseBackup"
  ),
  "Release backup relationship exists"
);

assert(
  deploymentModel.includes(
    "buildDirectory"
  ),
  "Build directory state exists"
);

assert(
  deploymentModel.includes(
    "publishDirectory"
  ),
  "Publish directory state exists"
);

assert(
  deploymentModel.includes(
    "unique_current_deployment_per_project"
  ),
  "Single current deployment index exists"
);

/* -------------------------------------------------------
 * PHASE 4N
 * BACKUP COORDINATION
 * ----------------------------------------------------- */

console.log(
  "------------------------------------------------------------"
);

console.log(
  "=== PHASE 4N BACKUP COORDINATION ==="
);

console.log(
  "------------------------------------------------------------"
);

assert(
  backupModel.includes(
    '"before-deployment"'
  ),
  "Before-deployment backup method exists"
);

assert(
  backupModel.includes(
    '"release-snapshot"'
  ),
  "Release snapshot backup method exists"
);

assert(
  backupsService.includes(
    "createAndWait"
  ),
  "Synchronous backup execution contract exists"
);

assert(
  backupsService.includes(
    "queue: false"
  ),
  "Synchronous backup bypasses queue"
);

assert(
  backupsService.includes(
    "backupsWorker.execute"
  ),
  "Synchronous backup executes real worker"
);

assert(
  backupRepository.includes(
    "findLatestCompletedProjectBackup"
  ),
  "Latest completed deployment backup lookup exists"
);

/* -------------------------------------------------------
 * PHASE 4O
 * DEPLOYMENT CONCURRENCY
 * ----------------------------------------------------- */

console.log(
  "------------------------------------------------------------"
);

console.log(
  "=== PHASE 4O DEPLOYMENT CONCURRENCY ==="
);

console.log(
  "------------------------------------------------------------"
);

assert(
  deploymentQueue.includes(
    "runningProjects"
  ),
  "Project concurrency state exists"
);

assert(
  deploymentQueue.includes(
    "runningDeployments"
  ),
  "Deployment concurrency state exists"
);

assert(
  deploymentQueue.includes(
    "Deployment is already queued or running."
  ),
  "Duplicate deployment protection exists"
);

assert(
  deploymentQueue.includes(
    "!this.runningProjects.has"
  ),
  "Concurrent project scheduler exists"
);

assert(
  deploymentQueue.includes(
    "this.runningProjects.add"
  ),
  "Project execution lock is registered"
);

assert(
  deploymentQueue.includes(
    "this.runningProjects.delete"
  ),
  "Project execution lock is released"
);

assert(
  projectRepository.includes(
    "acquireDeploymentLock"
  ),
  "Atomic deployment lock acquisition exists"
);

assert(
  projectRepository.includes(
    "deploymentLocked: false"
  ),
  "Deployment lock acquisition requires unlocked project"
);

assert(
  projectRepository.includes(
    "releaseDeploymentLock"
  ),
  "Deployment lock release exists"
);

/* -------------------------------------------------------
 * PHASE 4P
 * FAILURE AND RECOVERY STATE
 * ----------------------------------------------------- */

console.log(
  "------------------------------------------------------------"
);

console.log(
  "=== PHASE 4P FAILURE AND RECOVERY ==="
);

console.log(
  "------------------------------------------------------------"
);

assert(
  deploymentModel.includes(
    "recoveryAttempted"
  ),
  "Recovery attempted state exists"
);

assert(
  deploymentModel.includes(
    "recoverySuccessful"
  ),
  "Recovery successful state exists"
);

assert(
  deploymentModel.includes(
    "recoveryErrorMessage"
  ),
  "Recovery error state exists"
);

assert(
  deploymentModel.includes(
    "recoveryStartedAt"
  ),
  "Recovery start timestamp exists"
);

assert(
  deploymentModel.includes(
    "recoveryFinishedAt"
  ),
  "Recovery finish timestamp exists"
);

assert(
  deploymentModel.includes(
    "recoveryDuration"
  ),
  "Recovery duration exists"
);

assert(
  rollbackWorker.includes(
    "recoveryAttempted"
  ),
  "Rollback worker persists recovery attempt"
);

assert(
  rollbackWorker.includes(
    "recoverySuccessful"
  ),
  "Rollback worker persists recovery result"
);

assert(
  rollbackWorker.includes(
    "recoveryErrorMessage"
  ),
  "Rollback worker persists recovery error"
);

assert(
  rollbackWorker.includes(
    "recoveryStartedAt"
  ),
  "Rollback worker persists recovery start timestamp"
);

assert(
  rollbackWorker.includes(
    "recoveryFinishedAt"
  ),
  "Rollback worker persists recovery finish timestamp"
);

assert(
  rollbackWorker.includes(
    "recoveryDuration"
  ),
  "Rollback worker persists recovery duration"
);

/* -------------------------------------------------------
 * PHASE 4Q
 * STARTUP AND RECONCILIATION
 * ----------------------------------------------------- */

console.log(
  "------------------------------------------------------------"
);

console.log(
  "=== PHASE 4Q STARTUP AND RECONCILIATION ==="
);

console.log(
  "------------------------------------------------------------"
);

assert(
  reconciliation.includes(
    "reconcileAll"
  ),
  "Global deployment reconciliation exists"
);

assert(
  reconciliation.includes(
    "this.running"
  ),
  "Reconciliation concurrency guard exists"
);

assert(
  reconciliation.includes(
    "findByIdWithCredentials"
  ),
  "Reconciliation explicitly loads SSH credentials"
);

assert(
  deploymentBootstrap.includes(
    "deploymentReconciliationService"
  ),
  "Bootstrap integrates deployment reconciliation"
);

assert(
  deploymentBootstrap.includes(
    "deploymentQueue"
  ),
  "Bootstrap integrates deployment queue"
);

assert(
  deploymentBootstrap.includes(
    "deploymentQueue.process"
  ),
  "Bootstrap starts deployment queue processing"
);

assert(
  deploymentBootstrap.includes(
    "deploymentQueue.getStats"
  ),
  "Bootstrap captures deployment queue state"
);

/* -------------------------------------------------------
 * ORCHESTRATION INTEGRITY
 * ----------------------------------------------------- */

console.log(
  "------------------------------------------------------------"
);

console.log(
  "=== ORCHESTRATION INTEGRITY ==="
);

console.log(
  "------------------------------------------------------------"
);

assert(
  orchestrator.includes(
    "DeploymentExecution"
  ),
  "Deployment execution contract integrated"
);

assert(
  orchestrator.includes(
    "deploymentStepRunner"
  ),
  "Deployment step runner integrated"
);

assert(
  orchestrator.includes(
    '"PREFLIGHT"'
  ),
  "Preflight orchestration step exists"
);

assert(
  orchestrator.includes(
    '"SOURCE_UPDATE"'
  ),
  "Source update orchestration step exists"
);

assert(
  orchestrator.includes(
    '"STRATEGY_RESOLUTION"'
  ),
  "Strategy resolution orchestration step exists"
);

assert(
  orchestrator.includes(
    '"DEPENDENCIES"'
  ),
  "Dependency orchestration step exists"
);

assert(
  orchestrator.includes(
    '"BUILD"'
  ),
  "Build orchestration step exists"
);

assert(
  orchestrator.includes(
    "execution.markSuccess"
  ),
  "Deployment execution success lifecycle exists"
);

assert(
  orchestrator.includes(
    "execution.markFailed"
  ),
  "Deployment execution failure lifecycle exists"
);

assert(
  orchestrator.includes(
    "deploymentExecution"
  ),
  "Failed deployment carries execution diagnostics"
);

/* -------------------------------------------------------
 * WORKER INTEGRITY
 * ----------------------------------------------------- */

console.log(
  "------------------------------------------------------------"
);

console.log(
  "=== DEPLOYMENT WORKER INTEGRITY ==="
);

console.log(
  "------------------------------------------------------------"
);

assert(
  deploymentWorker.includes(
    "deploymentRepository"
  ),
  "Deployment worker integrates repository"
);

assert(
  deploymentWorker.includes(
    "deploymentEvents"
  ),
  "Deployment worker integrates deployment events"
);

assert(
  rollbackWorker.includes(
    "deploymentExecutionPersistence"
  ),
  "Rollback worker integrates execution persistence"
);

/* -------------------------------------------------------
 * FINAL RESULT
 * ----------------------------------------------------- */

console.log(
  "============================================================"
);

console.log(
  "PASS: Phase 4M deployment release state"
);

console.log(
  "PASS: Phase 4N deployment backup coordination"
);

console.log(
  "PASS: Phase 4O deployment concurrency control"
);

console.log(
  "PASS: Phase 4P deployment failure and recovery state"
);

console.log(
  "PASS: Phase 4Q startup reconciliation and queue integration"
);

console.log(
  "============================================================"
);

console.log(
  "=== PHASE 4M TO 4Q FINAL ARCHITECTURE AUDIT PASSED ==="
);

console.log(
  "============================================================"
);
'@ | node --input-type=module

Write-Host ""
Write-Host "=== AUTHENTICATED DEPLOYMENT API AUDIT ==="
Write-Host ""

try {
    $Deployments = Invoke-RestMethod `
        -Uri "$BaseUrl/deployments" `
        -Method Get `
        -Headers $Headers

    Write-Host "PASS: Authenticated deployment API reachable"
}
catch {
    Write-Host "FAIL: Authenticated deployment API request failed"
    Write-Host $_.Exception.Message
    throw
}

Write-Host ""
Write-Host "============================================================"
Write-Host "=== FORGEPANEL PHASE 4M TO 4Q COMBINED AUDIT COMPLETE ==="
Write-Host "============================================================"

$Token = $null
$Headers = $null
$LoginBody = $null
$LoginResponse = $null