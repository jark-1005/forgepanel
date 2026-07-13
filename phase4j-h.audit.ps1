# ForgePanel Phase 4I Python Toolchain Audit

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

# ============================================================
# PHASE 4J-H ONE-REQUEST DEPLOYMENT E2E
# ============================================================

Write-Host ""
Write-Host "============================================================"
Write-Host "=== PHASE 4J-H ONE-REQUEST DEPLOYMENT E2E AUDIT ==="
Write-Host "============================================================"

$PHASE4JH_ID =
    [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()

$PHASE4JH_ROOT =
    "/var/www/forgepanel-phase4j-h-$PHASE4JH_ID"

$NODE_REMOTE =
    "$PHASE4JH_ROOT/node-remote.git"

$NODE_SEED =
    "$PHASE4JH_ROOT/node-seed"

$NODE_PROJECT =
    "$PHASE4JH_ROOT/node-project"

$PYTHON_REMOTE =
    "$PHASE4JH_ROOT/python-remote.git"

$PYTHON_SEED =
    "$PHASE4JH_ROOT/python-seed"

$PYTHON_PROJECT =
    "$PHASE4JH_ROOT/python-project"

function Assert-Phase4JH {
    param(
        [bool]$Condition,
        [string]$Message
    )

    if (-not $Condition) {
        throw $Message
    }

    Write-Host ("PASS: " + $Message)
}

function Assert-Phase4JHStepOrder {
    param(
        $Deployment
    )

    $Expected = @(
        "PREFLIGHT",
        "SOURCE_UPDATE",
        "STRATEGY_RESOLUTION",
        "DEPENDENCIES",
        "BUILD"
    )

    $Received = @(
        $Deployment.steps |
            ForEach-Object {
                [string]$_.name
            }
    )

    Assert-Phase4JH `
        (($Received -join ",") -eq ($Expected -join ",")) `
        "Deployment step order is correct"
}

function Invoke-ProjectDeployment {
    return Invoke-Api `
        -Method "POST" `
        -Uri "$BASE_URL/projects/$PROJECT_ID/deployments"
}

Write-Host ""
Write-Host "=== LOAD ORIGINAL PROJECT ==="

$Project = Get-Project

$ORIGINAL_DEPLOYMENT_PATH =
    [string]$Project.deploymentPath

$ORIGINAL_WORKING_DIRECTORY =
    [string]$Project.workingDirectory

Write-Host (
    "ORIGINAL DEPLOYMENT PATH: " +
    $ORIGINAL_DEPLOYMENT_PATH
)

Write-Host (
    "ORIGINAL WORKING DIRECTORY: " +
    $ORIGINAL_WORKING_DIRECTORY
)

Write-Host ""
Write-Host ("AUDIT ID: " + $PHASE4JH_ID)
Write-Host ("PROJECT ROOT: " + $PHASE4JH_ROOT)

try {
    Write-Host ""
    Write-Host "=== CREATE TRACKED GIT FIXTURES ==="

    $CreateFixturesCommand = @"
set -e

rm -rf $(Escape-BashSingleQuote $PHASE4JH_ROOT)
mkdir -p $(Escape-BashSingleQuote $PHASE4JH_ROOT)

git init --bare $(Escape-BashSingleQuote $NODE_REMOTE)
git init $(Escape-BashSingleQuote $NODE_SEED)

cd $(Escape-BashSingleQuote $NODE_SEED)

git config user.name "ForgePanel Audit"
git config user.email "audit@forgepanel.local"

git checkout -b main

printf '%s\n' \
'{' \
'  "name": "forgepanel-phase4j-h-node",' \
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
    "phase4j-h.txt"
  ),
  "forgepanel-phase4j-h-node-success"
);

console.log(
  "forgepanel-phase4j-h-node-build-success"
);
EOF

git add package.json package-lock.json build.js
git commit -m "Phase 4J-H Node fixture"

git remote add origin $(Escape-BashSingleQuote $NODE_REMOTE)
git push -u origin main

git --git-dir=$(Escape-BashSingleQuote $NODE_REMOTE) symbolic-ref HEAD refs/heads/main

git clone \
    $(Escape-BashSingleQuote $NODE_REMOTE) \
    $(Escape-BashSingleQuote $NODE_PROJECT)

cd $(Escape-BashSingleQuote $NODE_SEED)

printf '%s\n' \
'phase4j-h-node-remote-update' \
> remote-update.txt

git add remote-update.txt
git commit -m "Phase 4J-H Node remote update"
git push origin main

printf 'PHASE4J_H_NODE_REMOTE_UPDATE_READY'


git init --bare $(Escape-BashSingleQuote $PYTHON_REMOTE)
git init $(Escape-BashSingleQuote $PYTHON_SEED)

cd $(Escape-BashSingleQuote $PYTHON_SEED)

git config user.name "ForgePanel Audit"
git config user.email "audit@forgepanel.local"

git checkout -b main

printf '%s\n' \
'idna==3.7' \
> requirements.txt

cat > app.py <<'EOF'
import idna

print(
    "forgepanel-phase4j-h-python-success"
)
EOF

git add requirements.txt app.py
git commit -m "Phase 4J-H Python fixture"

git remote add origin $(Escape-BashSingleQuote $PYTHON_REMOTE)
git push -u origin main

git --git-dir=$(Escape-BashSingleQuote $PYTHON_REMOTE) symbolic-ref HEAD refs/heads/main

git clone \
    $(Escape-BashSingleQuote $PYTHON_REMOTE) \
    $(Escape-BashSingleQuote $PYTHON_PROJECT)

cd $(Escape-BashSingleQuote $PYTHON_SEED)

printf '%s\n' \
'phase4j-h-python-remote-update' \
> remote-update.txt

git add remote-update.txt
git commit -m "Phase 4J-H Python remote update"
git push origin main

printf 'PHASE4J_H_PYTHON_REMOTE_UPDATE_READY'


printf 'PHASE4J_H_FIXTURES_READY'
"@

    Invoke-ControlledSsh `
        -Command $CreateFixturesCommand

    Write-Host "TRACKED GIT FIXTURES CREATED"

    Write-Host ""
    Write-Host "============================================================"
    Write-Host "=== NODE ONE-REQUEST DEPLOYMENT ==="
    Write-Host "============================================================"

    Set-ProjectPaths `
        -DeploymentPath $NODE_PROJECT `
        -WorkingDirectory $NODE_PROJECT |
        Out-Null

    $NodePreflight =
        Get-DeploymentPreflight

    Write-Host ""
    Write-Host "=== NODE PREFLIGHT FULL RESPONSE ==="

    $NodePreflight |
        ConvertTo-Json -Depth 100

    Write-Host ""
    Write-Host "=== NODE PREFLIGHT DATA ==="

    $NodePreflight.data |
        ConvertTo-Json -Depth 100

    Write-Host ""
    Write-Host "=== NODE PREFLIGHT BLOCKERS ==="

    if ($null -eq $NodePreflight.data.blockers) {
        Write-Host "BLOCKERS: NULL"
    }
    else {
        $NodePreflight.data.blockers |
            ConvertTo-Json -Depth 100
    }


    Assert-Phase4JH `
        ([bool]$NodePreflight.data.ready) `
        "Node fixture passes deployment preflight"

    $NodeResponse =
        Invoke-ProjectDeployment

    $NodeDeployment =
        $NodeResponse.data

    # PHASE4K_A_RUNTIME_SANITIZATION
    Write-Host ""
    Write-Host "=== NODE RUNTIME SANITIZATION AUDIT ==="

    $NodeStrategyStep =
        $NodeDeployment.steps |
        Where-Object {
            $_.name -eq "STRATEGY_RESOLUTION"
        } |
        Select-Object -First 1

    Assert-Phase4JH `
        ($null -ne $NodeStrategyStep) `
        "Node strategy resolution step exists"

    Write-Host "NODE STRATEGY RECORDED RESULT:"

    $NodeStrategyStep.result |
        ConvertTo-Json -Depth 100

    Assert-Phase4JH `
        ([string]$NodeStrategyStep.result.strategy -eq "node") `
        "Node recorded strategy name is safe"

    Assert-Phase4JH `
        ([string]$NodeStrategyStep.result.projectPath -eq $NODE_PROJECT) `
        "Node recorded project path is preserved"

    $NodeStrategyJson =
        $NodeStrategyStep.result |
        ConvertTo-Json -Depth 100 -Compress

    $NodeDeploymentJson =
        $NodeDeployment |
        ConvertTo-Json -Depth 100 -Compress

    $SensitivePatterns = @(
        "encryptedPassword",
        "encryptedPassphrase",
        "privateKey",
        "passphrase"
    )

    foreach ($SensitivePattern in $SensitivePatterns) {
        Assert-Phase4JH `
            (-not $NodeStrategyJson.Contains($SensitivePattern)) `
            ("Node strategy result excludes " + $SensitivePattern)

        Assert-Phase4JH `
            (-not $NodeDeploymentJson.Contains($SensitivePattern)) `
            ("Node deployment response excludes " + $SensitivePattern)
    }

    Assert-Phase4JH `
        ($null -eq $NodeStrategyStep.result.server) `
        "Node recorded strategy result excludes server object"

    Assert-Phase4JH `
        ($null -eq $NodeStrategyStep.result.context) `
        "Node recorded strategy result excludes raw context"


    $NodeDeployment |
        ConvertTo-Json -Depth 100

    Assert-Phase4JH `
        ([string]$NodeDeployment.status -eq "success") `
        "Node deployment reports success"

    Assert-Phase4JH `
        ([string]$NodeDeployment.strategy -eq "node") `
        "Node strategy selected"

    Assert-Phase4JHStepOrder `
        -Deployment $NodeDeployment

    $NodeBuildStep =
        $NodeDeployment.steps |
        Where-Object {
            $_.name -eq "BUILD"
        } |
        Select-Object -First 1

    Assert-Phase4JH `
        ([string]$NodeBuildStep.status -eq "success") `
        "Node BUILD step reports success"

    $NodeProof =
        Invoke-ControlledSshOutput `
            -Command @"
set -e

test -f $(Escape-BashSingleQuote "$NODE_PROJECT/dist/phase4j-h.txt")

cat $(Escape-BashSingleQuote "$NODE_PROJECT/dist/phase4j-h.txt")
"@

    Assert-Phase4JH `
        ($NodeProof -eq "forgepanel-phase4j-h-node-success") `
        "Node physical build artifact exists"

    Write-Host ""
    Write-Host "============================================================"
    Write-Host "=== PYTHON ONE-REQUEST DEPLOYMENT ==="
    Write-Host "============================================================"

    Set-ProjectPaths `
        -DeploymentPath $PYTHON_PROJECT `
        -WorkingDirectory $PYTHON_PROJECT |
        Out-Null

    $PythonPreflight =
        Get-DeploymentPreflight

    Assert-Phase4JH `
        ([bool]$PythonPreflight.data.ready) `
        "Python fixture passes deployment preflight"

    $PythonResponse =
        Invoke-ProjectDeployment

    $PythonDeployment =
        $PythonResponse.data

    Write-Host ""
    Write-Host "=== PYTHON RUNTIME SANITIZATION AUDIT ==="

    $PythonStrategyStep =
        $PythonDeployment.steps |
        Where-Object {
            $_.name -eq "STRATEGY_RESOLUTION"
        } |
        Select-Object -First 1

    Assert-Phase4JH `
        ($null -ne $PythonStrategyStep) `
        "Python strategy resolution step exists"

    Write-Host "PYTHON STRATEGY RECORDED RESULT:"

    $PythonStrategyStep.result |
        ConvertTo-Json -Depth 100

    Assert-Phase4JH `
        ([string]$PythonStrategyStep.result.strategy -eq "python") `
        "Python recorded strategy name is safe"

    Assert-Phase4JH `
        ([string]$PythonStrategyStep.result.projectPath -eq $PYTHON_PROJECT) `
        "Python recorded project path is preserved"

    $PythonStrategyJson =
        $PythonStrategyStep.result |
        ConvertTo-Json -Depth 100 -Compress

    $PythonDeploymentJson =
        $PythonDeployment |
        ConvertTo-Json -Depth 100 -Compress

    foreach ($SensitivePattern in $SensitivePatterns) {
        Assert-Phase4JH `
            (-not $PythonStrategyJson.Contains($SensitivePattern)) `
            ("Python strategy result excludes " + $SensitivePattern)

        Assert-Phase4JH `
            (-not $PythonDeploymentJson.Contains($SensitivePattern)) `
            ("Python deployment response excludes " + $SensitivePattern)
    }

    Assert-Phase4JH `
        ($null -eq $PythonStrategyStep.result.server) `
        "Python recorded strategy result excludes server object"

    Assert-Phase4JH `
        ($null -eq $PythonStrategyStep.result.context) `
        "Python recorded strategy result excludes raw context"


    $PythonDeployment |
        ConvertTo-Json -Depth 100

    Assert-Phase4JH `
        ([string]$PythonDeployment.status -eq "success") `
        "Python deployment reports success"

    Assert-Phase4JH `
        ([string]$PythonDeployment.strategy -eq "python") `
        "Python strategy selected"

    Assert-Phase4JHStepOrder `
        -Deployment $PythonDeployment

    $PythonDependencyStep =
        $PythonDeployment.steps |
        Where-Object {
            $_.name -eq "DEPENDENCIES"
        } |
        Select-Object -First 1

    Assert-Phase4JH `
        ([string]$PythonDependencyStep.status -eq "success") `
        "Python DEPENDENCIES step reports success"

    $PythonBuildStep =
        $PythonDeployment.steps |
        Where-Object {
            $_.name -eq "BUILD"
        } |
        Select-Object -First 1

    Assert-Phase4JH `
        ([string]$PythonBuildStep.status -eq "success") `
        "Python BUILD step reports success"

    Assert-Phase4JH `
        ([bool]$PythonBuildStep.result.skipped) `
        "Python no-build skipped contract preserved"

    $PythonProof =
        Invoke-ControlledSshOutput `
            -Command @"
set -e

test -d $(Escape-BashSingleQuote "$PYTHON_PROJECT/.venv")
test -x $(Escape-BashSingleQuote "$PYTHON_PROJECT/.venv/bin/python")

$(Escape-BashSingleQuote "$PYTHON_PROJECT/.venv/bin/python") -c 'import idna'

printf 'PHASE4J_H_PYTHON_READY'
"@

    Assert-Phase4JH `
        ($PythonProof -eq "PHASE4J_H_PYTHON_READY") `
        "Python virtual environment and dependency are operational"

    Write-Host ""
    Write-Host "============================================================"
    Write-Host "=== PHASE 4J-H ONE-REQUEST DEPLOYMENT E2E PASSED ==="
    Write-Host "============================================================"
}
finally {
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
    Write-Host "=== CLEAN PHASE 4J-H FIXTURES ==="

    try {
        Invoke-ControlledSsh `
            -Command @"
set -e

rm -rf $(Escape-BashSingleQuote $PHASE4JH_ROOT)

printf 'PHASE4J_H_FIXTURES_CLEANED'
"@

        Write-Host "PHASE 4J-H FIXTURES CLEANED"
    }
    catch {
        Write-Host "WARNING: PHASE 4J-H FIXTURE CLEANUP FAILED"
        Write-Host $_.Exception.Message
    }
}
