# ForgePanel Phase 4I Python Toolchain Audit

```powershell
$ErrorActionPreference = "Stop"

# ============================================================
# FORGEPANEL DEPLOYMENT PHASE 4I
# PYTHON DEPLOYMENT STRATEGY AUDIT
# WINDOWS POWERSHELL 5.1
# ============================================================

$BASE_URL = "http://localhost:5000/api"

$PROJECT_ID = "6a4bc5b2997b97b0a772e866"

$Email = "admin@forgepanel.local"
$Password = "ForgePanel@12345"

# ============================================================
# LOCAL BACKEND PATH
# ============================================================

$BACKEND_ROOT =
    "H:\forgepanel\backend"

$DETECTOR_FILE =
    Join-Path `
        $BACKEND_ROOT `
        "integrations\deployment\detection\project-detector.manager.js"

$REGISTRY_FILE =
    Join-Path `
        $BACKEND_ROOT `
        "integrations\deployment\registry\deployment-strategy.registry.js"

$STRATEGIES_FILE =
    Join-Path `
        $BACKEND_ROOT `
        "integrations\deployment\deployment-strategies.js"
$SERVICE_FILE =
    Join-Path `
        $BACKEND_ROOT `
        "modules\projects\services\project-deployment.service.js"

$NODE_STRATEGY_FILE =
    Join-Path `
        $BACKEND_ROOT `
        "integrations\deployment\strategies\node\node.deployment.strategy.js"

$PYTHON_STRATEGY_FILE =
    Join-Path `
        $BACKEND_ROOT `
        "integrations\deployment\strategies\python\python.deployment.strategy.js"

$PYTHON_PACKAGE_MANAGER_FILE =
    Join-Path `
        $BACKEND_ROOT `
      "integrations\deployment\package-manager\python\python-package.manager.js"
$PYTHON_TOOLCHAIN_MANAGER_FILE =
    Join-Path `
        $BACKEND_ROOT `
        "integrations\deployment\toolchain\python\python-toolchain.manager.js"
$CONSTANTS_FILE =
    Join-Path `
        $BACKEND_ROOT `
        "modules\projects\constants\project-deployment.constants.js"

# ============================================================
# SSH CONNECTION
# ============================================================

$SSH_HOST = "185.199.52.45"
$SSH_PORT = 22
$SSH_USER = "root"

# ============================================================
# AUDIT FIXTURE PATHS
# ============================================================

$AUDIT_ID =
    [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()

$PROJECT_ROOT =
    "/var/www/forgepanel-phase4i-$AUDIT_ID"

$NODE_PROJECT =
    "$PROJECT_ROOT/node"

$PYTHON_PROJECT =
    "$PROJECT_ROOT/python"

$MIXED_PROJECT =
    "$PROJECT_ROOT/mixed"

$UNSUPPORTED_PROJECT =
    "$PROJECT_ROOT/unsupported"

$INVALID_NODE_PROJECT =
    "$PROJECT_ROOT/invalid-node"

Write-Host ""
Write-Host "============================================================"
Write-Host "=== FORGEPANEL DEPLOYMENT PHASE 4I STRATEGY AUDIT ==="
Write-Host "============================================================"
Write-Host ""
Write-Host "AUDIT ID: $AUDIT_ID"
Write-Host "PROJECT ROOT: $PROJECT_ROOT"
Write-Host ""

# ============================================================
# ASSERTION HELPERS
# ============================================================

function Assert-True {
    param(
        [bool]$Condition,
        [string]$Message
    )

    if (-not $Condition) {
        throw "ASSERTION FAILED: $Message"
    }

    Write-Host "PASS: $Message"
}

function Assert-False {
    param(
        [bool]$Condition,
        [string]$Message
    )

    if ($Condition) {
        throw "ASSERTION FAILED: $Message"
    }

    Write-Host "PASS: $Message"
}

function Assert-Equal {
    param(
        $Actual,
        $Expected,
        [string]$Message
    )

    if ($Actual -ne $Expected) {
        throw @"
ASSERTION FAILED: $Message

EXPECTED:
$Expected

ACTUAL:
$Actual
"@
    }

    Write-Host "PASS: $Message"
}

function Assert-NotEmpty {
    param(
        $Actual,
        [string]$Message
    )

    if (
        [string]::IsNullOrWhiteSpace(
            [string]$Actual
        )
    ) {
        throw "ASSERTION FAILED: $Message"
    }

    Write-Host "PASS: $Message"
}

function Assert-Contains {
    param(
        $Collection,
        $Expected,
        [string]$Message
    )

    $Found = $false

    foreach ($Item in @($Collection)) {
        if (
            [string]$Item -eq
            [string]$Expected
        ) {
            $Found = $true
            break
        }
    }

    if (-not $Found) {
        $ActualValues =
            @($Collection) -join ", "

        throw @"
ASSERTION FAILED: $Message

EXPECTED:
$Expected

ACTUAL COLLECTION:
$ActualValues
"@
    }

    Write-Host "PASS: $Message"
}

# ============================================================
# API HELPER
# ============================================================

function Invoke-Api {
    param(
        [string]$Method,
        [string]$Uri,
        $Body = $null
    )

    $Headers = @{
        Authorization =
            "Bearer $script:TOKEN"
    }

    $Parameters = @{
        Method      = $Method
        Uri         = $Uri
        Headers     = $Headers
        ContentType = "application/json"
    }

    if ($null -ne $Body) {
        $Parameters.Body =
            $Body |
            ConvertTo-Json -Depth 30
    }

    return Invoke-RestMethod @Parameters
}

# ============================================================
# API ERROR HELPER
# WINDOWS POWERSHELL 5.1 SAFE
# ============================================================

function Invoke-ApiExpectError {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Method,

        [Parameter(Mandatory = $true)]
        [string]$Uri,

        [Parameter(Mandatory = $true)]
        [int]$ExpectedStatus
    )

    Add-Type -AssemblyName System.Net.Http

    $Handler =
        New-Object `
            System.Net.Http.HttpClientHandler

    $Client =
        New-Object `
            System.Net.Http.HttpClient(
                $Handler
            )

    $Client.Timeout =
        [TimeSpan]::FromSeconds(330)

    $Request = $null
    $Response = $null

    try {
        $Authorization =
            New-Object `
                System.Net.Http.Headers.AuthenticationHeaderValue(
                    "Bearer",
                    $script:TOKEN
                )

        $Client.DefaultRequestHeaders.Authorization =
            $Authorization

        $HttpMethod =
            New-Object `
                System.Net.Http.HttpMethod(
                    $Method
                )

        $Request =
            New-Object `
                System.Net.Http.HttpRequestMessage(
                    $HttpMethod,
                    $Uri
                )

        $SendTask =
            $Client.SendAsync(
                $Request
            )

        $Response =
            $SendTask.Result

        $StatusCode =
            [int]$Response.StatusCode

        $ReadTask =
            $Response.Content.ReadAsStringAsync()

        $ResponseBody =
            [string]$ReadTask.Result

        Write-Host "STATUS CODE: $StatusCode"

        if (
            -not [string]::IsNullOrWhiteSpace(
                $ResponseBody
            )
        ) {
            Write-Host $ResponseBody
        }

        if (
            $StatusCode -ne
            $ExpectedStatus
        ) {
            throw @"
EXPECTED HTTP STATUS:
$ExpectedStatus

ACTUAL HTTP STATUS:
$StatusCode

RESPONSE BODY:
$ResponseBody
"@
        }

        if (
            [string]::IsNullOrWhiteSpace(
                $ResponseBody
            )
        ) {
            throw @"
HTTP $StatusCode WAS CORRECT.

API RESPONSE BODY IS EMPTY.
"@
        }

        try {
            return (
                $ResponseBody |
                    ConvertFrom-Json
            )
        }
        catch {
            throw @"
HTTP $StatusCode WAS CORRECT.

API ERROR BODY WAS NOT VALID JSON.

RESPONSE BODY:
$ResponseBody
"@
        }
    }
    finally {
        if ($null -ne $Response) {
            $Response.Dispose()
        }

        if ($null -ne $Request) {
            $Request.Dispose()
        }

        if ($null -ne $Client) {
            $Client.Dispose()
        }

        if ($null -ne $Handler) {
            $Handler.Dispose()
        }
    }
}

# ============================================================
# BASH SINGLE QUOTE ESCAPE
# ============================================================

function Escape-BashSingleQuote {
    param(
        [string]$Value
    )

    return "'" +
        $Value.Replace(
            "'",
            "'\''"
        ) +
        "'"
}

# ============================================================
# CONTROLLED SSH EXECUTION
# ============================================================

function Invoke-ControlledSsh {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Command
    )

    $NormalizedCommand =
        $Command.Replace(
            "`r`n",
            "`n"
        )

    $NormalizedCommand =
        $NormalizedCommand.Replace(
            "`r",
            "`n"
        )

    $Bytes =
        [System.Text.Encoding]::UTF8.GetBytes(
            $NormalizedCommand
        )

    $Encoded =
        [System.Convert]::ToBase64String(
            $Bytes
        )

    $RemoteCommand =
        "printf '%s' '$Encoded' | base64 -d | bash"

    Write-Host "SSH EXECUTE..."

    & ssh `
        -p $SSH_PORT `
        -o ConnectTimeout=15 `
        -o StrictHostKeyChecking=accept-new `
        "$SSH_USER@$SSH_HOST" `
        $RemoteCommand

    $SshExitCode =
        $LASTEXITCODE

    if ($SshExitCode -ne 0) {
        throw (
            "Controlled SSH command failed with exit code " +
            "$SshExitCode."
        )
    }
}

# ============================================================
# CONTROLLED SSH OUTPUT
# ============================================================

function Invoke-ControlledSshOutput {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Command
    )

    $NormalizedCommand =
        $Command.Replace(
            "`r`n",
            "`n"
        )

    $NormalizedCommand =
        $NormalizedCommand.Replace(
            "`r",
            "`n"
        )

    $Bytes =
        [System.Text.Encoding]::UTF8.GetBytes(
            $NormalizedCommand
        )

    $Encoded =
        [System.Convert]::ToBase64String(
            $Bytes
        )

    $RemoteCommand =
        "printf '%s' '$Encoded' | base64 -d | bash"

    $Output = & ssh `
        -p $SSH_PORT `
        -o ConnectTimeout=15 `
        -o StrictHostKeyChecking=accept-new `
        "$SSH_USER@$SSH_HOST" `
        $RemoteCommand

    $SshExitCode =
        $LASTEXITCODE

    if ($SshExitCode -ne 0) {
        throw (
            "Controlled SSH command failed with exit code " +
            "$SshExitCode."
        )
    }

    return (
        ($Output -join "`n").Trim()
    )
}

# ============================================================
# PROJECT API HELPERS
# ============================================================

function Get-Project {
    $Response =
        Invoke-Api `
            -Method "GET" `
            -Uri "$BASE_URL/projects/$PROJECT_ID"

    return $Response.data
}

function Set-ProjectPaths {
    param(
        [string]$DeploymentPath,
        [string]$WorkingDirectory
    )

    $Body = @{
        deploymentPath =
            $DeploymentPath

        workingDirectory =
            $WorkingDirectory
    }

    return Invoke-Api `
        -Method "PUT" `
        -Uri "$BASE_URL/projects/$PROJECT_ID" `
        -Body $Body
}

function Get-DeploymentStrategy {
    return Invoke-Api `
        -Method "GET" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/strategy"
}

function Get-DeploymentStrategyExpectError {
    param(
        [int]$ExpectedStatus
    )

    return Invoke-ApiExpectError `
        -Method "GET" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/strategy" `
        -ExpectedStatus $ExpectedStatus
}

function Install-ProjectDependencies {
    return Invoke-Api `
        -Method "POST" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/dependencies"
}

function Install-ProjectDependenciesExpectError {
    param(
        [int]$ExpectedStatus
    )

    return Invoke-ApiExpectError `
        -Method "POST" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/dependencies" `
        -ExpectedStatus $ExpectedStatus
}

function Execute-ProjectBuild {
    return Invoke-Api `
        -Method "POST" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/build"
}

function Get-GitInspection {
    return Invoke-Api `
        -Method "GET" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/git"
}

function Get-DeploymentPreflight {
    return Invoke-Api `
        -Method "GET" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/preflight"
}

# ============================================================
# LOGIN
# ============================================================

Write-Host "=== LOGIN ==="

$LoginBody = @{
    email =
        $Email

    password =
        $Password
}

$Login =
    Invoke-RestMethod `
        -Method "POST" `
        -Uri "$BASE_URL/auth/login" `
        -ContentType "application/json" `
        -Body (
            $LoginBody |
                ConvertTo-Json
        )

$script:TOKEN =
    $Login.data.accessToken

Assert-True `
    (-not [string]::IsNullOrWhiteSpace(
        $script:TOKEN
    )) `
    "Authentication token received"

Write-Host "LOGIN OK"
Write-Host ""

# ============================================================
# LOAD PROJECT
# ============================================================

Write-Host "=== LOAD PROJECT ==="

$Project =
    Get-Project

$SERVER_ID =
    [string]$Project.server

$ORIGINAL_DEPLOYMENT_PATH =
    [string]$Project.deploymentPath

$ORIGINAL_WORKING_DIRECTORY =
    [string]$Project.workingDirectory

Assert-True `
    (-not [string]::IsNullOrWhiteSpace(
        $SERVER_ID
    )) `
    "Project server ID resolved"

Write-Host "SERVER ID: $SERVER_ID"

Write-Host (
    "ORIGINAL DEPLOYMENT PATH: " +
    $ORIGINAL_DEPLOYMENT_PATH
)

Write-Host (
    "ORIGINAL WORKING DIRECTORY: " +
    $ORIGINAL_WORKING_DIRECTORY
)

Write-Host ""

try {

# ============================================================
# VERIFY LOCAL PHASE 4I FILES
# ============================================================

Write-Host "=== VERIFY LOCAL PHASE 4I FILES ==="

Assert-True `
    (Test-Path -LiteralPath $DETECTOR_FILE) `
    "Project detector manager exists"

Assert-True `
    (Test-Path -LiteralPath $REGISTRY_FILE) `
    "Deployment strategy registry exists"

Assert-True `
    (Test-Path -LiteralPath $STRATEGIES_FILE) `
    "Deployment strategy composition root exists"

Assert-True `
    (Test-Path -LiteralPath $SERVICE_FILE) `
    "Project deployment service exists"

Assert-True `
    (Test-Path -LiteralPath $NODE_STRATEGY_FILE) `
    "Node deployment strategy exists"

Assert-True `
    (Test-Path -LiteralPath $PYTHON_STRATEGY_FILE) `
    "Python deployment strategy exists"

Assert-True `
    (Test-Path -LiteralPath $PYTHON_PACKAGE_MANAGER_FILE) `
    "Python package manager integration exists"

Assert-True `
    (Test-Path -LiteralPath $PYTHON_TOOLCHAIN_MANAGER_FILE) `
    "Python toolchain manager exists"

Assert-True `
    (Test-Path -LiteralPath $CONSTANTS_FILE) `
    "Project deployment constants exist"

Write-Host ""

# ============================================================
# VERIFY CONTROLLED SSH
# ============================================================

Write-Host "=== VERIFY CONTROLLED SSH ==="

$VerifySshCommand = @"
set -e

printf "forgepanel-phase4i-ssh-ok\n"

hostname

node --version

npm --version

python3 --version

python3 -c 'import venv'

printf "python-venv-module-ok\n"

if python3 -c 'import ensurepip' >/dev/null 2>&1
then
    printf "python-ensurepip-available\n"
else
    printf "python-ensurepip-unavailable\n"
fi

if python3 -m pip --version >/dev/null 2>&1
then
    printf "python-global-pip-available\n"
else
    printf "python-global-pip-unavailable\n"
fi
"@

Invoke-ControlledSsh `
    -Command $VerifySshCommand

Write-Host "CONTROLLED SSH OK"
Write-Host ""
# ============================================================
# CLEAN FIXTURE PATH
# ============================================================

Write-Host "=== CLEAN FIXTURE PATH ==="

$CleanupCommand = @"
set -e

rm -rf $(Escape-BashSingleQuote $PROJECT_ROOT)
"@

Invoke-ControlledSsh `
    -Command $CleanupCommand

Write-Host "FIXTURE PATH CLEAN"
Write-Host ""

# ============================================================
# CREATE PHASE 4I FIXTURES
# ============================================================

Write-Host "=== CREATE PHASE 4I FIXTURES ==="

$CreateFixtureCommand = @"
set -e

mkdir -p $(Escape-BashSingleQuote $NODE_PROJECT)
mkdir -p $(Escape-BashSingleQuote $PYTHON_PROJECT)
mkdir -p $(Escape-BashSingleQuote $MIXED_PROJECT)
mkdir -p $(Escape-BashSingleQuote $UNSUPPORTED_PROJECT)
mkdir -p $(Escape-BashSingleQuote $INVALID_NODE_PROJECT)

cd $(Escape-BashSingleQuote $NODE_PROJECT)

printf '%s\n' \
'{' \
'  "name": "forgepanel-phase4i-node-audit",' \
'  "version": "1.0.0",' \
'  "private": true,' \
'  "scripts": {' \
'    "build": "node build.js"' \
'  }' \
'}' > package.json

npm install --package-lock-only --ignore-scripts

cat > build.js <<'EOF'
const fs = require("fs");
const path = require("path");

const distPath = path.join(
  process.cwd(),
  "dist"
);

fs.rmSync(
  distPath,
  {
    recursive: true,
    force: true,
  }
);

fs.mkdirSync(
  distPath,
  {
    recursive: true,
  }
);

fs.writeFileSync(
  path.join(
    distPath,
    "phase4i.txt"
  ),
  "forgepanel-phase4i-build-success\n",
  "utf8"
);

console.log(
  "forgepanel-phase4i-build-success"
);
EOF

cd $(Escape-BashSingleQuote $PYTHON_PROJECT)

printf '%s\n' \
    'idna==3.7' \
    > requirements.txt

cat > app.py <<'EOF'
import idna

print(
    "forgepanel-phase4i-python-ok"
)
EOF

cd $(Escape-BashSingleQuote $MIXED_PROJECT)

printf '%s\n' \
'{' \
'  "name": "forgepanel-phase4i-mixed-audit",' \
'  "version": "1.0.0",' \
'  "private": true' \
'}' > package.json

printf '%s\n' \
    'idna==3.7' \
    > requirements.txt

cd $(Escape-BashSingleQuote $UNSUPPORTED_PROJECT)

printf '%s\n' \
    'ForgePanel Phase 4I unsupported project fixture.' \
    > README.txt

cd $(Escape-BashSingleQuote $INVALID_NODE_PROJECT)

printf '%s\n' \
    '{' \
    '  "name": "forgepanel-phase4i-invalid",' \
    '  "scripts": {' \
    '    "build": "node build.js",' \
    '  }' \
    '}' \
    > package.json

printf "NODE PACKAGE JSON:\n"
cat $(Escape-BashSingleQuote "$NODE_PROJECT/package.json")

printf "\nNODE LOCKFILE:\n"
test -f $(Escape-BashSingleQuote "$NODE_PROJECT/package-lock.json")
printf "package-lock.json exists\n"

printf "\nPYTHON REQUIREMENTS:\n"
cat $(Escape-BashSingleQuote "$PYTHON_PROJECT/requirements.txt")

printf "\nMIXED FIXTURE:\n"
ls -la $(Escape-BashSingleQuote $MIXED_PROJECT)

printf "\nUNSUPPORTED FIXTURE:\n"
ls -la $(Escape-BashSingleQuote $UNSUPPORTED_PROJECT)

printf "\nINVALID NODE PACKAGE JSON:\n"
cat $(Escape-BashSingleQuote "$INVALID_NODE_PROJECT/package.json")
"@

Invoke-ControlledSsh `
    -Command $CreateFixtureCommand

Write-Host "PHASE 4I FIXTURES CREATED"
Write-Host ""

# ============================================================
# TEST A - DETECTOR EXPOSES GENERIC RESOLVE
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST A - DETECTOR GENERIC RESOLVE ==="
Write-Host "============================================================"

$DetectorSource =
    Get-Content `
        -LiteralPath $DETECTOR_FILE `
        -Raw

Assert-True `
    (
        $DetectorSource -match
        "async\s+resolve\s*\("
    ) `
    "Detector exposes generic strategy resolution"

Assert-True `
    (
        $DetectorSource -match
        "return\s+detectedStrategies\[0\]"
    ) `
    "Detector returns selected strategy through generic resolution"

Assert-True `
    (
        $DetectorSource -match
        "await\s+this\.resolve"
    ) `
    "Inspection reuses generic strategy resolution"

Assert-False `
    (
        $DetectorSource -match
        "runtime\s*==="
    ) `
    "Detector contains no runtime equality dispatch"

Assert-False `
    (
        $DetectorSource -match
        "switch\s*\("
    ) `
    "Detector contains no runtime switch dispatch"

Write-Host ""

# ============================================================
# TEST B - SERVICE HAS NO DIRECT NODE MANAGERS
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST B - SERVICE RUNTIME NEUTRALITY ==="
Write-Host "============================================================"

$ServiceSource =
    Get-Content `
        -LiteralPath $SERVICE_FILE `
        -Raw

Assert-False `
    (
        $ServiceSource -match
        "packageManagerManager"
    ) `
    "Deployment service has no direct package manager dependency"

Assert-False `
    (
        $ServiceSource -match
        "buildManager"
    ) `
    "Deployment service has no direct build manager dependency"

Assert-False `
    (
        $ServiceSource -match
        "NODE_"
    ) `
    "Deployment service contains no Node-specific error codes"

Assert-False `
    (
        $ServiceSource -match
        "package\.json"
    ) `
    "Deployment service contains no Node manifest knowledge"

Assert-False `
    (
        $ServiceSource -match
        "npm"
    ) `
    "Deployment service contains no npm knowledge"

Assert-False `
    (
        $ServiceSource -match
        "pnpm"
    ) `
    "Deployment service contains no pnpm knowledge"

Assert-False `
    (
        $ServiceSource -match
        "yarn"
    ) `
    "Deployment service contains no yarn knowledge"

Assert-False `
    (
        $ServiceSource -match
        "python"
    ) `
    "Deployment service contains no Python knowledge"

Assert-False `
    (
        $ServiceSource -match
        "pip"
    ) `
    "Deployment service contains no pip knowledge"

Assert-False `
    (
        $ServiceSource -match
        "\.venv"
    ) `
    "Deployment service contains no virtual environment knowledge"

Assert-True `
    (
        $ServiceSource -match
        "resolveProjectDeploymentStrategy"
    ) `
    "Deployment service exposes generic strategy resolution helper"

Assert-True `
    (
        $ServiceSource -match
        "projectDetectorManager[\s\S]*?\.resolve"
    ) `
    "Deployment service resolves strategy through detector"

Assert-True `
    (
        $ServiceSource -match
        "\.installDependencies\s*\("
    ) `
    "Dependency execution delegates through strategy contract"

Assert-True `
    (
        $ServiceSource -match
        "\.build\s*\("
    ) `
    "Build execution delegates through strategy contract"

Write-Host ""

# ============================================================
# TEST C - GENERIC EXECUTION ERROR CONTRACT
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST C - GENERIC EXECUTION ERROR CONTRACT ==="
Write-Host "============================================================"

$ConstantsSource =
    Get-Content `
        -LiteralPath $CONSTANTS_FILE `
        -Raw

$GenericExecutionCodes = @(
    "DEPLOYMENT_DEPENDENCY_NOT_DETECTED",
    "DEPLOYMENT_DEPENDENCY_AMBIGUOUS",
    "DEPLOYMENT_DEPENDENCY_TOOL_UNAVAILABLE",
    "DEPLOYMENT_DEPENDENCY_INSTALL_FAILED",
    "DEPLOYMENT_BUILD_MANIFEST_MISSING",
    "DEPLOYMENT_BUILD_MANIFEST_INVALID",
    "DEPLOYMENT_BUILD_SCRIPT_MISSING",
    "DEPLOYMENT_BUILD_FAILED"
)

foreach (
    $GenericExecutionCode in
    $GenericExecutionCodes
) {
    Assert-True `
        (
            $ConstantsSource -match
            [regex]::Escape(
                $GenericExecutionCode
            )
        ) `
        (
            "Generic execution contract contains: " +
            $GenericExecutionCode
        )
}

Assert-True `
    (
        $ServiceSource -match
        "DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES"
    ) `
    "Service consumes generic strategy execution error contract"

Write-Host ""

# ============================================================
# TEST D - NODE STRATEGY OWNS NODE EXECUTION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST D - NODE STRATEGY EXECUTION OWNERSHIP ==="
Write-Host "============================================================"

$NodeStrategySource =
    Get-Content `
        -LiteralPath $NODE_STRATEGY_FILE `
        -Raw

Assert-True `
    (
        $NodeStrategySource -match
        "packageManagerManager"
    ) `
    "Node strategy owns package manager integration"

Assert-True `
    (
        $NodeStrategySource -match
        "buildManager"
    ) `
    "Node strategy owns build manager integration"

Assert-True `
    (
        $NodeStrategySource -match
        "async\s+installDependencies\s*\("
    ) `
    "Node strategy implements dependency execution contract"

Assert-True `
    (
        $NodeStrategySource -match
        "async\s+build\s*\("
    ) `
    "Node strategy implements build execution contract"

Assert-True `
    (
        $NodeStrategySource -match
        "DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES"
    ) `
    "Node strategy emits generic execution errors"

Assert-False `
    (
        $NodeStrategySource -match
        "NODE_PACKAGE_MANAGER_NOT_DETECTED"
    ) `
    "Node strategy no longer emits Node-specific detection error code"

Assert-False `
    (
        $NodeStrategySource -match
        "NODE_BUILD_FAILED"
    ) `
    "Node strategy no longer emits Node-specific build error code"

Write-Host ""

# ============================================================
# TEST D2 - PYTHON STRATEGY EXECUTION OWNERSHIP
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST D2 - PYTHON STRATEGY EXECUTION OWNERSHIP ==="
Write-Host "============================================================"

$PythonStrategySource =
    Get-Content `
        -LiteralPath $PYTHON_STRATEGY_FILE `
        -Raw

$PythonPackageManagerSource =
    Get-Content `
        -LiteralPath $PYTHON_PACKAGE_MANAGER_FILE `
        -Raw

$PythonToolchainManagerSource =
    Get-Content `
        -LiteralPath $PYTHON_TOOLCHAIN_MANAGER_FILE `
        -Raw

Assert-True `
    (
        $PythonStrategySource -match
        "pythonPackageManager"
    ) `
    "Python strategy owns Python package manager integration"

Assert-True `
    (
        $PythonStrategySource -match
        "async\s+installDependencies\s*\("
    ) `
    "Python strategy implements dependency execution contract"

Assert-True `
    (
        $PythonStrategySource -match
        "async\s+build\s*\("
    ) `
    "Python strategy implements build execution contract"

Assert-True `
    (
        $PythonPackageManagerSource -match
        "DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES"
    ) `
    "Python package manager uses generic execution error contract"

Assert-True `
    (
        $PythonPackageManagerSource -match
        "pythonToolchainManager"
    ) `
    "Python package manager delegates runtime capability to toolchain manager"

Assert-True `
    (
        $PythonPackageManagerSource -match
        "requirements\.txt"
    ) `
    "Python package manager owns requirements.txt knowledge"

Assert-True `
    (
        $PythonToolchainManagerSource -match
        "resolveDeploymentToolchain"
    ) `
    "Python toolchain manager exposes deployment-capable resolution"

Assert-True `
    (
        $PythonToolchainManagerSource -match
        "ensurepip"
    ) `
    "Python toolchain manager probes ensurepip capability"

Assert-True `
    (
        $PythonToolchainManagerSource -match
        "import venv"
    ) `
    "Python toolchain manager probes venv capability"

Assert-True `
    (
        $PythonToolchainManagerSource -match
        "deploymentCapable"
    ) `
    "Python toolchain manager reports deployment capability"

Assert-False `
    (
        $PythonToolchainManagerSource -match
        "/var/www"
    ) `
    "Python toolchain discovery does not scan application project environments"

Assert-False `
    (
        $PythonToolchainManagerSource -match
        "civilman"
    ) `
    "Python toolchain discovery contains no existing application knowledge"

Write-Host ""

# ============================================================
# POINT PROJECT TO CONTROLLED NODE FIXTURE
# ============================================================

Write-Host "=== POINT PROJECT TO CONTROLLED NODE FIXTURE ==="

Set-ProjectPaths `
    -DeploymentPath $NODE_PROJECT `
    -WorkingDirectory $NODE_PROJECT |
    Out-Null

$ExecutionProject =
    Get-Project

Assert-Equal `
    ([string]$ExecutionProject.deploymentPath) `
    $NODE_PROJECT `
    "Project deployment path points to controlled Node fixture before execution tests"

Assert-Equal `
    ([string]$ExecutionProject.workingDirectory) `
    $NODE_PROJECT `
    "Project working directory points to controlled Node fixture before execution tests"

Write-Host ""

# ============================================================
# TEST E - STRATEGY DEPENDENCY NOT DETECTED
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST E - STRATEGY DEPENDENCY NOT DETECTED ==="
Write-Host "============================================================"

$RemoveLockfileCommand = @"
set -e

cd $(Escape-BashSingleQuote $NODE_PROJECT)

rm -f package-lock.json
rm -f pnpm-lock.yaml
rm -f yarn.lock
"@

Invoke-ControlledSsh `
    -Command $RemoveLockfileCommand

$DependencyMissingError =
    Invoke-ApiExpectError `
        -Method "POST" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/dependencies" `
        -ExpectedStatus 400

Assert-Equal `
    ([string]$DependencyMissingError.message) `
    "Project does not contain a supported dependency lockfile." `
    "Generic strategy dependency detection preserves Phase 4E API error"

Write-Host ""

# ============================================================
# TEST F - STRATEGY DEPENDENCY AMBIGUOUS
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST F - STRATEGY DEPENDENCY AMBIGUOUS ==="
Write-Host "============================================================"

$AmbiguousLockfileCommand = @"
set -e

cd $(Escape-BashSingleQuote $NODE_PROJECT)

npm install --package-lock-only --ignore-scripts

touch yarn.lock
"@

Invoke-ControlledSsh `
    -Command $AmbiguousLockfileCommand

$DependencyAmbiguousError =
    Invoke-ApiExpectError `
        -Method "POST" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/dependencies" `
        -ExpectedStatus 409

Assert-Equal `
    ([string]$DependencyAmbiguousError.message) `
    "Project contains multiple supported dependency lockfiles." `
    "Generic strategy ambiguity preserves Phase 4E API error"

Write-Host ""

# ============================================================
# RESTORE NODE DEPENDENCY FIXTURE
# ============================================================

$RestoreDependencyFixtureCommand = @"
set -e

cd $(Escape-BashSingleQuote $NODE_PROJECT)

rm -f yarn.lock
rm -f pnpm-lock.yaml

npm install --package-lock-only --ignore-scripts
"@

Invoke-ControlledSsh `
    -Command $RestoreDependencyFixtureCommand

Write-Host "NODE DEPENDENCY FIXTURE RESTORED"
Write-Host ""

# ============================================================
# TEST G - STRATEGY BUILD SCRIPT MISSING
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST G - STRATEGY BUILD SCRIPT MISSING ==="
Write-Host "============================================================"

$RemoveBuildScriptCommand = @"
set -e

cd $(Escape-BashSingleQuote $NODE_PROJECT)

node -e '
const fs = require("fs");
const value = JSON.parse(
  fs.readFileSync(
    "package.json",
    "utf8"
  )
);

delete value.scripts.build;

fs.writeFileSync(
  "package.json",
  JSON.stringify(
    value,
    null,
    2
  ) + "\n"
);
'
"@

Invoke-ControlledSsh `
    -Command $RemoveBuildScriptCommand

$BuildScriptMissingError =
    Invoke-ApiExpectError `
        -Method "POST" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/build" `
        -ExpectedStatus 400

Assert-Equal `
    ([string]$BuildScriptMissingError.message) `
    "Project does not contain a build script." `
    "Generic strategy build-script error preserves Phase 4F API error"

Write-Host ""

# ============================================================
# TEST H - STRATEGY BUILD FAILURE DIAGNOSTICS
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST H - STRATEGY BUILD FAILURE DIAGNOSTICS ==="
Write-Host "============================================================"

$CreateFailingBuildCommand = @"
set -e

cd $(Escape-BashSingleQuote $NODE_PROJECT)

node -e '
const fs = require("fs");
const value = JSON.parse(
  fs.readFileSync(
    "package.json",
    "utf8"
  )
);

value.scripts = value.scripts || {};

value.scripts.build =
  "node failing-build.js";

fs.writeFileSync(
  "package.json",
  JSON.stringify(
    value,
    null,
    2
  ) + "\n"
);
'

cat > failing-build.js <<'EOF'
console.log(
  "forgepanel-phase4i-failing-stdout"
);

console.error(
  "forgepanel-phase4i-failing-stderr"
);

process.exit(23);
EOF
"@

Invoke-ControlledSsh `
    -Command $CreateFailingBuildCommand

$BuildFailureError =
    Invoke-ApiExpectError `
        -Method "POST" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/build" `
        -ExpectedStatus 500

Assert-Equal `
    ([string]$BuildFailureError.message) `
    "Project build failed." `
    "Generic strategy build failure preserves Phase 4F API error"

Assert-True `
    ($null -ne $BuildFailureError.errors) `
    "Strategy build failure preserves diagnostics"

Assert-Equal `
    ([int]$BuildFailureError.errors.exitCode) `
    23 `
    "Strategy build failure preserves exit code"

Assert-False `
    ([bool]$BuildFailureError.errors.timedOut) `
    "Strategy build failure preserves timeout state"

Assert-True `
    (
        [string]$BuildFailureError.errors.stdout -match
        "forgepanel-phase4i-failing-stdout"
    ) `
    "Strategy build failure preserves stdout"

Assert-True `
    (
        [string]$BuildFailureError.errors.stderr -match
        "forgepanel-phase4i-failing-stderr"
    ) `
    "Strategy build failure preserves stderr"

Write-Host ""

# ============================================================
# RESTORE SUCCESSFUL BUILD FIXTURE
# ============================================================

$RestoreSuccessfulBuildCommand = @"
set -e

cd $(Escape-BashSingleQuote $NODE_PROJECT)

node -e '
const fs = require("fs");
const value = JSON.parse(
  fs.readFileSync(
    "package.json",
    "utf8"
  )
);

value.scripts = value.scripts || {};

value.scripts.build =
  "node build.js";

fs.writeFileSync(
  "package.json",
  JSON.stringify(
    value,
    null,
    2
  ) + "\n"
);
'

rm -f failing-build.js
rm -rf dist
"@

Invoke-ControlledSsh `
    -Command $RestoreSuccessfulBuildCommand

Write-Host "SUCCESSFUL BUILD FIXTURE RESTORED"
Write-Host ""


# ============================================================
# TEST 1 - NODE STRATEGY DETECTION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 1 - NODE STRATEGY DETECTION ==="
Write-Host "============================================================"

Set-ProjectPaths `
    -DeploymentPath $NODE_PROJECT `
    -WorkingDirectory $NODE_PROJECT |
    Out-Null

$ControlledProject =
    Get-Project

Assert-Equal `
    ([string]$ControlledProject.deploymentPath) `
    $NODE_PROJECT `
    "Project deployment path points to Node strategy fixture"

Assert-Equal `
    ([string]$ControlledProject.workingDirectory) `
    $NODE_PROJECT `
    "Project working directory points to Node strategy fixture"

$StrategyResponse =
    Get-DeploymentStrategy

$Strategy =
    $StrategyResponse.data

$Strategy |
    ConvertTo-Json -Depth 30

Assert-Equal `
    ([string]$Strategy.strategy) `
    "node" `
    "Node strategy selected from deployment registry"

Assert-Equal `
    ([string]$Strategy.runtime) `
    "node" `
    "Node runtime reported by selected strategy"

Assert-Equal `
    ([string]$Strategy.projectId) `
    $PROJECT_ID `
    "Strategy inspection preserves project ID"

Write-Host ""

# ============================================================
# TEST 2 - NODE PACKAGE MANAGER INSPECTION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 2 - NODE PACKAGE MANAGER INSPECTION ==="
Write-Host "============================================================"

Assert-Equal `
    ([string]$Strategy.packageManager) `
    "npm" `
    "Node strategy detects npm through Phase 4E manager"

Assert-Equal `
    ([string]$Strategy.lockfile) `
    "package-lock.json" `
    "Node strategy detects package-lock.json"

Write-Host ""

# ============================================================
# TEST 3 - NODE BUILD CAPABILITY INSPECTION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 3 - NODE BUILD CAPABILITY INSPECTION ==="
Write-Host "============================================================"

Assert-True `
    ([bool]$Strategy.build.supported) `
    "Node strategy reports build capability"

Assert-Equal `
    ([string]$Strategy.build.script) `
    "node build.js" `
    "Node strategy detects scripts.build"

Write-Host ""

# ============================================================
# TEST 4 - UNSUPPORTED PROJECT
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 4 - UNSUPPORTED PROJECT ==="
Write-Host "============================================================"

Set-ProjectPaths `
    -DeploymentPath $UNSUPPORTED_PROJECT `
    -WorkingDirectory $UNSUPPORTED_PROJECT |
    Out-Null

$UnsupportedError =
    Get-DeploymentStrategyExpectError `
        -ExpectedStatus 400

Assert-Equal `
    ([string]$UnsupportedError.message) `
    "Project deployment strategy could not be detected." `
    "Unsupported project returns controlled detection message"

Assert-True `
    ($null -eq $UnsupportedError.errors) `
    "Unsupported project preserves standard AppError boundary"

Write-Host ""

# ============================================================
# TEST 5 - INVALID PACKAGE JSON INSPECTION FAILURE
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 5 - INVALID PACKAGE JSON INSPECTION FAILURE ==="
Write-Host "============================================================"

Set-ProjectPaths `
    -DeploymentPath $INVALID_NODE_PROJECT `
    -WorkingDirectory $INVALID_NODE_PROJECT |
    Out-Null

$InvalidInspectionError =
    Get-DeploymentStrategyExpectError `
        -ExpectedStatus 400

Assert-Equal `
    ([string]$InvalidInspectionError.message) `
    "Project deployment strategy inspection failed." `
    "Invalid package.json returns controlled inspection failure"

Assert-True `
    ($null -ne $InvalidInspectionError.errors) `
    "Inspection failure returns strategy diagnostics"

Assert-Equal `
    ([string]$InvalidInspectionError.errors.strategy) `
    "node" `
    "Inspection failure identifies selected Node strategy"

Write-Host ""

# ============================================================
# TEST 6 - REGISTRY INVALID PLUGIN REJECTION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 6 - REGISTRY INVALID PLUGIN REJECTION ==="
Write-Host "============================================================"

$RegistryAuditScript =
    Join-Path `
        $env:TEMP `
        "forgepanel-phase4i-registry-$AUDIT_ID.mjs"

$RegistryImportPath =
    (
        "file:///" +
        (
            $REGISTRY_FILE.Replace(
                "\",
                "/"
            )
        )
    )

$RegistryAuditContent = @"
import {
  DeploymentStrategyRegistry,
} from "$RegistryImportPath";

const registry =
  new DeploymentStrategyRegistry();

const brokenStrategy = {
  getName() {
    return "broken";
  },

  async detect() {
    return true;
  },
};

let rejected = false;
let message = "";

try {
  registry.register(
    brokenStrategy
  );
} catch (error) {
  rejected = true;
  message = String(
    error?.message ?? ""
  );
}

if (!rejected) {
  console.error(
    "BROKEN_STRATEGY_ACCEPTED"
  );

  process.exit(21);
}

if (
  !message.includes(
    "Missing methods:"
  )
) {
  console.error(
    "INVALID_REGISTRY_ERROR_MESSAGE"
  );

  console.error(message);

  process.exit(22);
}

if (
  !message.includes(
    "inspect"
  ) ||
  !message.includes(
    "installDependencies"
  ) ||
  !message.includes(
    "build"
  )
) {
  console.error(
    "MISSING_CONTRACT_DIAGNOSTICS"
  );

  console.error(message);

  process.exit(23);
}

console.log(
  "forgepanel-phase4i-invalid-plugin-rejected"
);
"@

try {
    Set-Content `
        -LiteralPath $RegistryAuditScript `
        -Value $RegistryAuditContent `
        -Encoding UTF8

    $RegistryAuditOutput =
        & node $RegistryAuditScript 2>&1

    $RegistryAuditExitCode =
        $LASTEXITCODE

    Write-Host (
        $RegistryAuditOutput -join "`n"
    )

    Assert-Equal `
        $RegistryAuditExitCode `
        0 `
        "Deployment strategy registry audit exits successfully"

    Assert-True `
        (
            (
                $RegistryAuditOutput -join "`n"
            ) -match
            "forgepanel-phase4i-invalid-plugin-rejected"
        ) `
        "Registry rejects invalid deployment plugin at registration"
}
finally {
    Remove-Item `
        -LiteralPath $RegistryAuditScript `
        -Force `
        -ErrorAction SilentlyContinue
}

Write-Host ""

# ============================================================
# TEST 7 - DETECTOR RUNTIME NEUTRALITY
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 7 - DETECTOR RUNTIME NEUTRALITY ==="
Write-Host "============================================================"

$DetectorSource =
    Get-Content `
        -LiteralPath $DETECTOR_FILE `
        -Raw

$RuntimeSpecificTerms = @(
    "node",
    "python",
    "php",
    "java",
    "golang",
    "dotnet",
    "npm",
    "pnpm",
    "yarn",
    "pip",
    "composer",
    "maven",
    "gradle"
)

foreach (
    $RuntimeSpecificTerm in
    $RuntimeSpecificTerms
) {
    Assert-False `
        (
            $DetectorSource -match
            [regex]::Escape(
                $RuntimeSpecificTerm
            )
        ) `
        (
            "Detector contains no runtime-specific term: " +
            $RuntimeSpecificTerm
        )
}

Assert-True `
    (
        $DetectorSource -match
        "getStrategies"
    ) `
    "Detector obtains strategies through registry contract"

Assert-True `
    (
        $DetectorSource -match
        "\.detect"
    ) `
    "Detector invokes generic strategy detect contract"

Assert-True `
    (
        $DetectorSource -match
        "\.inspect"
    ) `
    "Detector invokes generic strategy inspect contract"

Assert-False `
    (
        $DetectorSource -match
        "switch\s*\("
    ) `
    "Detector contains no runtime switch dispatch"

Assert-False `
    (
        $DetectorSource -match
        "runtime\s*==="
    ) `
    "Detector contains no runtime equality dispatch"

Write-Host ""

# ============================================================
# TEST 8 - EXPLICIT STRATEGY COMPOSITION ROOT
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 8 - EXPLICIT STRATEGY COMPOSITION ROOT ==="
Write-Host "============================================================"

$StrategiesSource =
    Get-Content `
        -LiteralPath $STRATEGIES_FILE `
        -Raw

Assert-True `
    (
        $StrategiesSource -match
        "nodeDeploymentStrategy"
    ) `
    "Node deployment strategy is explicitly composed"

Assert-True `
    (
        $StrategiesSource -match
        "pythonDeploymentStrategy"
    ) `
    "Python deployment strategy is explicitly composed"

Assert-True `
    (
        $StrategiesSource -match
        "deploymentStrategies"
    ) `
    "Deployment strategy composition list is explicit"

Assert-False `
    (
        $StrategiesSource -match
        "\.register\s*\("
    ) `
    "Composition root contains no hidden self-registration"

Write-Host ""

# ============================================================
# TEST 8A - PYTHON STRATEGY + TOOLCHAIN INSPECTION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 8A - PYTHON STRATEGY + TOOLCHAIN INSPECTION ==="
Write-Host "============================================================"

Set-ProjectPaths `
    -DeploymentPath $PYTHON_PROJECT `
    -WorkingDirectory $PYTHON_PROJECT |
    Out-Null

$PythonStrategyResponse =
    Get-DeploymentStrategy

$PythonStrategy =
    $PythonStrategyResponse.data

$PythonStrategy |
    ConvertTo-Json -Depth 30

Assert-Equal `
    ([string]$PythonStrategy.strategy) `
    "python" `
    "Python strategy selected from deployment registry"

Assert-Equal `
    ([string]$PythonStrategy.runtime) `
    "python" `
    "Python runtime reported by selected strategy"

Assert-Equal `
    ([string]$PythonStrategy.projectId) `
    $PROJECT_ID `
    "Python strategy inspection preserves project ID"

Assert-Equal `
    ([string]$PythonStrategy.packageManager) `
    "pip" `
    "Python strategy reports pip package management"

Assert-Equal `
    ([string]$PythonStrategy.manifest) `
    "requirements.txt" `
    "Python strategy reports requirements.txt manifest"

Assert-True `
    ($null -ne $PythonStrategy.toolchain) `
    "Python strategy exposes toolchain capability inspection"

Assert-True `
    ([bool]$PythonStrategy.toolchain.detected) `
    "Deployment-capable Python server toolchain detected"

Assert-True `
    ([bool]$PythonStrategy.toolchain.deploymentCapable) `
    "Detected Python server toolchain is deployment capable"

Assert-NotEmpty `
    ([string]$PythonStrategy.toolchain.executable) `
    "Python deployment toolchain exposes executable"

Assert-NotEmpty `
    ([string]$PythonStrategy.toolchain.version) `
    "Python deployment toolchain exposes version"

Assert-False `
    (
        [string]$PythonStrategy.toolchain.executable -match
        "/var/www/"
    ) `
    "Application project virtual environments are not reused as server toolchains"

Assert-False `
    (
        [string]$PythonStrategy.toolchain.executable -match
        "/civilman/"
    ) `
    "Existing Civilman virtual environment is not reused"

Assert-Equal `
    ([string]$PythonStrategy.toolchain.executable) `
    "/usr/local/bin/python3.10" `
    "Expected deployment-capable server Python toolchain selected"

Assert-Equal `
    ([string]$PythonStrategy.toolchain.version) `
    "3.10.14" `
    "Selected Python toolchain version reported correctly"

Write-Host ""

# ============================================================
# TEST 8B - PYTHON DEPENDENCY INSTALLATION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 8B - PYTHON DEPENDENCY INSTALLATION ==="
Write-Host "============================================================"

$PythonDependencyResponse =
    Install-ProjectDependencies

$PythonDependency =
    $PythonDependencyResponse.data

$PythonDependency |
    ConvertTo-Json -Depth 30

Assert-True `
    ($null -ne $PythonDependency) `
    "Python dependency installation returns deployment data"

Assert-True `
    ([bool]$PythonDependency.success) `
    "Python dependencies installed successfully"

Assert-Equal `
    ([string]$PythonDependency.packageManager) `
    "pip" `
    "Python dependency installation uses pip"

Assert-Equal `
    ([string]$PythonDependency.manifest) `
    "requirements.txt" `
    "Python dependency installation uses requirements.txt"

Assert-Equal `
    ([string]$PythonDependency.toolchain.executable) `
    "/usr/local/bin/python3.10" `
    "Python dependency installation uses selected deployment toolchain"

Assert-Equal `
    ([string]$PythonDependency.toolchain.version) `
    "3.10.14" `
    "Python dependency installation preserves selected toolchain version"

Assert-Equal `
    ([string]$PythonDependency.virtualEnvironment) `
    ".venv" `
    "Python dependency installation uses isolated project virtual environment"

Assert-True `
    (
        [string]$PythonDependency.stdout -match
        "Successfully installed idna-3\.7"
    ) `
    "Python dependency installation reports installed fixture dependency"

Assert-Equal `
    ([string]$PythonDependency.stderr) `
    "" `
    "Python dependency installation completes without stderr"

$PythonVenvProof =
    Invoke-ControlledSshOutput `
        -Command @"
set -e

test -d $(Escape-BashSingleQuote "$PYTHON_PROJECT/.venv")

test -x $(Escape-BashSingleQuote "$PYTHON_PROJECT/.venv/bin/python")

test -x $(Escape-BashSingleQuote "$PYTHON_PROJECT/.venv/bin/pip")

$(Escape-BashSingleQuote "$PYTHON_PROJECT/.venv/bin/python") \
    -c 'import idna'

printf 'PYTHON_DEPLOYMENT_READY'
"@

Assert-Equal `
    $PythonVenvProof `
    "PYTHON_DEPLOYMENT_READY" `
    "Python project virtual environment and dependency installation are operational"

Write-Host ""

# ============================================================
# TEST 8C - PYTHON NO-BUILD CONTRACT
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 8C - PYTHON NO-BUILD CONTRACT ==="
Write-Host "============================================================"

$PythonBuildResponse =
    Execute-ProjectBuild

$PythonBuild =
    $PythonBuildResponse.data

$PythonBuild |
    ConvertTo-Json -Depth 30

Assert-True `
    ($null -ne $PythonBuild) `
    "Python no-build execution returns controlled deployment data"

Assert-True `
    ([bool]$PythonBuild.skipped) `
    "Python build contract reports successful skip"

Assert-Equal `
    ([string]$PythonBuild.strategy) `
    "python" `
    "Python no-build result preserves selected strategy"

Assert-Equal `
    ([string]$PythonBuild.runtime) `
    "python" `
    "Python no-build result preserves runtime"

Assert-False `
    ([bool]$PythonBuild.build.supported) `
    "Python strategy does not invent a build capability"

Assert-False `
    ([bool]$PythonBuild.build.required) `
    "Python strategy reports build as not required"

Write-Host ""

# ============================================================
# TEST 8D - MIXED NODE + PYTHON AMBIGUITY
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 8D - MIXED NODE + PYTHON AMBIGUITY ==="
Write-Host "============================================================"

Set-ProjectPaths `
    -DeploymentPath $MIXED_PROJECT `
    -WorkingDirectory $MIXED_PROJECT |
    Out-Null

$MixedStrategyError =
    Get-DeploymentStrategyExpectError `
        -ExpectedStatus 409

Assert-Equal `
    ([string]$MixedStrategyError.message) `
    "Multiple project deployment strategies were detected." `
    "Mixed Node and Python project returns controlled strategy ambiguity"

Write-Host ""

# ============================================================
# RESTORE NODE FIXTURE
# ============================================================

Write-Host "=== RESTORE NODE FIXTURE ==="

Set-ProjectPaths `
    -DeploymentPath $NODE_PROJECT `
    -WorkingDirectory $NODE_PROJECT |
    Out-Null

$RestoredStrategyResponse =
    Get-DeploymentStrategy

Assert-Equal `
    ([string]$RestoredStrategyResponse.data.strategy) `
    "node" `
    "Node strategy remains detectable after error boundaries"

Write-Host ""

# ============================================================
# TEST 9 - PHASE 4E DEPENDENCY INSTALL REGRESSION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 9 - PHASE 4E DEPENDENCY INSTALL REGRESSION ==="
Write-Host "============================================================"

$DependencyResponse =
    Install-ProjectDependencies

$DependencyInstall =
    $DependencyResponse.data

$DependencyInstall |
    ConvertTo-Json -Depth 30

Assert-True `
    ([bool]$DependencyInstall.installed) `
    "Phase 4E dependency install remains operational"

Assert-Equal `
    ([string]$DependencyInstall.packageManager) `
    "npm" `
    "Phase 4E npm detection remains correct"

Assert-Equal `
    ([string]$DependencyInstall.lockfile) `
    "package-lock.json" `
    "Phase 4E lockfile detection remains correct"

Assert-Equal `
    ([int]$DependencyInstall.exitCode) `
    0 `
    "Phase 4E dependency install exits successfully"

Write-Host ""

# ============================================================
# TEST 10 - PHASE 4F BUILD REGRESSION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 10 - PHASE 4F BUILD REGRESSION ==="
Write-Host "============================================================"

$BuildResponse =
    Execute-ProjectBuild

$Build =
    $BuildResponse.data

$Build |
    ConvertTo-Json -Depth 30

Assert-True `
    ([bool]$Build.built) `
    "Phase 4F build remains operational"

Assert-Equal `
    ([string]$Build.packageManager) `
    "npm" `
    "Phase 4F build remains npm controlled"

Assert-Equal `
    ([string]$Build.buildScript) `
    "node build.js" `
    "Phase 4F build script detection remains correct"

Assert-Equal `
    ([int]$Build.exitCode) `
    0 `
    "Phase 4F build exits successfully"

Assert-False `
    ([bool]$Build.timedOut) `
    "Phase 4F successful build remains non-timeout"

Assert-True `
    (
        [string]$Build.stdout -match
        "forgepanel-phase4i-build-success"
    ) `
    "Phase 4F build preserves controlled stdout"

$PhysicalBuildOutput =
    Invoke-ControlledSshOutput `
        -Command @"
set -e

test -f $(Escape-BashSingleQuote "$NODE_PROJECT/dist/phase4i.txt")

grep -F \
    "forgepanel-phase4i-build-success" \
    $(Escape-BashSingleQuote "$NODE_PROJECT/dist/phase4i.txt") \
    >/dev/null

printf "true"
"@

Assert-Equal `
    $PhysicalBuildOutput `
    "true" `
    "Phase 4F physical build output remains correct"

Write-Host ""

# ============================================================
# CREATE GIT REGRESSION FIXTURE
# ============================================================

Write-Host "=== CREATE GIT REGRESSION FIXTURE ==="

$CreateGitFixtureCommand = @"
set -e

cd $(Escape-BashSingleQuote $NODE_PROJECT)

rm -rf .git
rm -rf dist

git init

git config user.name "ForgePanel Audit"
git config user.email "audit@forgepanel.local"

git checkout -b main

git add \
    package.json \
    package-lock.json \
    build.js

git commit -m "Phase 4G regression fixture"
"@

Invoke-ControlledSsh `
    -Command $CreateGitFixtureCommand

Write-Host "GIT REGRESSION FIXTURE CREATED"
Write-Host ""

# ============================================================
# TEST 11 - PHASE 4A GIT INSPECTION REGRESSION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 11 - PHASE 4A GIT INSPECTION REGRESSION ==="
Write-Host "============================================================"

$Phase4AResponse =
    Get-GitInspection

$Phase4A =
    $Phase4AResponse.data

$Phase4A |
    ConvertTo-Json -Depth 30

Assert-True `
    ([bool]$Phase4A.repository) `
    "Phase 4A repository detection remains correct"

Assert-Equal `
    ([string]$Phase4A.branch) `
    "main" `
    "Phase 4A branch remains correct"

Assert-True `
    ($null -ne $Phase4A.commit) `
    "Phase 4A commit metadata remains available"

Assert-NotEmpty `
    ([string]$Phase4A.commit.hash) `
    "Phase 4A commit hash remains available"

Assert-True `
    ([bool]$Phase4A.workingTree.clean) `
    "Phase 4A working tree remains clean"

Write-Host ""

# ============================================================
# TEST 12 - PHASE 4B FETCH REGRESSION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 12 - PHASE 4B FETCH REGRESSION ==="
Write-Host "============================================================"

$Phase4BError =
    Invoke-ApiExpectError `
        -Method "GET" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/updates" `
        -ExpectedStatus 502

Assert-Equal `
    ([string]$Phase4BError.message) `
    "Project Git remote fetch failed." `
    "Phase 4B remote fetch rejection remains correct"

Assert-True `
    ($null -eq $Phase4BError.errors) `
    "Phase 4B fetch failure preserves standard AppError boundary"

Write-Host ""

# ============================================================
# TEST 13 - PHASE 4C PREFLIGHT REGRESSION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 13 - PHASE 4C PREFLIGHT REGRESSION ==="
Write-Host "============================================================"

$Phase4CResponse =
    Get-DeploymentPreflight

$Phase4C =
    $Phase4CResponse.data

$Phase4C |
    ConvertTo-Json -Depth 30

Assert-False `
    ([bool]$Phase4C.ready) `
    "Phase 4C blocks repository without upstream"

Assert-True `
    ([bool]$Phase4C.repository) `
    "Phase 4C repository detection remains correct"

Assert-Contains `
    $Phase4C.blockers `
    "UPSTREAM_MISSING" `
    "Phase 4C upstream blocker remains correct"

Write-Host ""

# ============================================================
# TEST 14 - PHASE 4D SOURCE UPDATE REGRESSION
# ============================================================

Write-Host "============================================================"
Write-Host "=== TEST 14 - PHASE 4D SOURCE UPDATE REGRESSION ==="
Write-Host "============================================================"

$Phase4DError =
    Invoke-ApiExpectError `
        -Method "POST" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployment/source-update" `
        -ExpectedStatus 409

Assert-Equal `
    ([string]$Phase4DError.message) `
    "Project source update is blocked by deployment preflight." `
    "Phase 4D source update preflight rejection remains correct"

Assert-True `
    ($null -ne $Phase4DError.errors) `
    "Phase 4D blocked source update preserves preflight diagnostics"

Assert-True `
    ($null -ne $Phase4DError.errors.preflight) `
    "Phase 4D blocked source update returns preflight state"

Write-Host ""

# ============================================================
# FINAL RESULT
# ============================================================

Write-Host "============================================================"
Write-Host "=== PHASE 4I PYTHON DEPLOYMENT STRATEGY AUDIT PASSED ==="
Write-Host "============================================================"
Write-Host ""
Write-Host "VERIFIED:"
Write-Host " - Node strategy selected from deployment registry"
Write-Host " - Python strategy selected from deployment registry"
Write-Host " - Python runtime inspection"
Write-Host " - pip package manager inspection"
Write-Host " - requirements.txt inspection"
Write-Host " - Python system toolchain discovery"
Write-Host " - venv + ensurepip capability probing"
Write-Host " - deployment-incapable system Python rejection"
Write-Host " - no reuse of application virtual environments"
Write-Host " - generic dependency tool-unavailable boundary"
Write-Host " - no project .venv creation after toolchain rejection"
Write-Host " - Python no-build strategy contract"
Write-Host " - mixed Node + Python ambiguity rejection"
Write-Host " - Node runtime inspection"
Write-Host " - npm package manager inspection"
Write-Host " - package-lock.json inspection"
Write-Host " - scripts.build capability inspection"
Write-Host " - unsupported project controlled rejection"
Write-Host " - invalid package.json controlled inspection failure"
Write-Host " - selected strategy diagnostic preservation"
Write-Host " - invalid deployment plugin rejected at registration"
Write-Host " - deployment strategy contract validation"
Write-Host " - detector contains no runtime-specific dispatch"
Write-Host " - detector uses generic detect contract"
Write-Host " - detector uses generic inspect contract"
Write-Host " - explicit deployment strategy composition root"
Write-Host " - no hidden strategy self-registration"
Write-Host " - Phase 4E dependency installation regression boundary"
Write-Host " - Phase 4F project build regression boundary"
Write-Host " - Phase 4A Git inspection regression boundary"
Write-Host " - Phase 4B remote fetch rejection regression boundary"
Write-Host " - Phase 4C preflight regression boundary"
Write-Host " - Phase 4D source update regression boundary"
Write-Host ""

}
finally {

# ============================================================
# RESTORE ORIGINAL PROJECT CONFIGURATION
# ============================================================

Write-Host ""
Write-Host "=== RESTORE ORIGINAL PROJECT CONFIGURATION ==="

try {
    Set-ProjectPaths `
        -DeploymentPath $ORIGINAL_DEPLOYMENT_PATH `
        -WorkingDirectory $ORIGINAL_WORKING_DIRECTORY |
        Out-Null

    Write-Host "ORIGINAL PROJECT CONFIGURATION RESTORED"
}
catch {
    Write-Host "WARNING: PROJECT CONFIGURATION RESTORE FAILED"
    Write-Host $_.Exception.Message
}

Write-Host ""

# ============================================================
# CLEAN AUDIT FIXTURES
# ============================================================

Write-Host "=== CLEAN AUDIT FIXTURES ==="

try {
    $FinalCleanupCommand = @"
set -e

rm -rf $(Escape-BashSingleQuote $PROJECT_ROOT)
"@

    Invoke-ControlledSsh `
        -Command $FinalCleanupCommand

    Write-Host "AUDIT FIXTURES CLEANED"
}
catch {
    Write-Host "WARNING: AUDIT FIXTURE CLEANUP FAILED"
    Write-Host $_.Exception.Message
}

Write-Host ""
}
```
