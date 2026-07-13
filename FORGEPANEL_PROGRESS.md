# ForgePanel Engineering Progress & Architecture Ledger

**Company:** JARK TECHNOLOGIES\
**Project:** ForgePanel\
**Document type:** Living engineering progress ledger\
**Current verified milestone:** Phase 4H --- Strategy-Driven Deployment
Execution\
**Last updated:** 8 July 2026

------------------------------------------------------------------------

## 1. Purpose of this document

This file is the single progress reference for ForgePanel. It records
what has already been built, which audits passed, where the architecture
currently stands, and what should be built next.

**Rule:** completed systems are not rebuilt. New phases must extend the
existing architecture and preserve previous regression boundaries.

------------------------------------------------------------------------

## 2. Product direction

ForgePanel is being built as a multi-tenant infrastructure, project,
deployment, runtime, domain, and operations control platform.

``` text
JARK TECHNOLOGIES
│
├── TEAM
│   ├── Jai        → OWNER
│   ├── Ajith      → ADMIN
│   └── Developer  → DEVELOPER
│
├── CLIENT: SYNC HOLIDAYS
│   ├── Production Server
│   ├── Sync Holidays Frontend
│   └── Sync Holidays Backend
│
├── CLIENT: LEGALFLOW
│   ├── Production Server
│   ├── LegalFlow Frontend
│   ├── LegalFlow Backend
│   └── RAG Service
│
└── INTERNAL PROJECTS
    ├── Vibex
    └── ForgePanel
```

Target management hierarchy:

``` text
Organization
    ↓
Workspace / Client
    ↓
Servers + Projects
    ↓
Deployment / Runtime / Domain
    ↓
Monitoring / Activity / Audit
```

A workspace owns the management boundary. Projects reference servers.
Multiple projects may run on one server.

------------------------------------------------------------------------

## 3. Current architecture

``` text
FORGEPANEL
│
├── CONTROL PLANE
│   ├── Authentication
│   ├── Server Management
│   ├── Project Management
│   ├── Deployment Records
│   ├── Domain Management
│   └── Future Organization / Workspace / RBAC
│
└── EXECUTION PLANE
    ├── SSH Manager + Pool
    ├── Runtime Management
    ├── Project Health
    ├── File Manager
    ├── Environment Manager
    ├── Git Deployment Safety
    ├── Deployment Strategy Kernel
    ├── Deployment / Rollback Workers
    ├── Backup Operations
    ├── Nginx / Domain Runtime
    ├── DNS / SSL
    └── Metrics / Drift / Repair
```

------------------------------------------------------------------------

## 4. Step-by-step engineering progress

  ----------------------------------------------------------------------------------
  Step / Phase      System              Main capability            Status
  ----------------- ------------------- -------------------------- -----------------
  Foundation        Authentication      Login and protected        BUILT
                                        backend access             

  Foundation        Server Management   Server CRUD and server     BUILT
                                        association                

  Foundation        SSH Engine          Pool, execute,             ADVANCED
                                        executeMany, stream,       
                                        upload, download, shell    

  Foundation        Server Monitoring   CPU, RAM, disk, processes, BUILT
                                        server information         

  Foundation        Project Management  Project CRUD, server       BUILT
                                        assignment, deployment     
                                        path, working directory    

  Runtime           PM2 Runtime         Inspect, start, stop,      BUILT
                                        restart, reload            

  Runtime           Runtime Logs        Application/runtime log    BUILT
                                        access                     

  Health            HTTP Health         PM2, port, HTTP status,    PASSED
                    Diagnosis           latency and failure        
                                        diagnosis                  

  Health            Health History /    Health history and summary BUILT / ADVANCED
                    Summary             architecture               

  Deployment Base   Deployment          Deployment records and     BUILT
                    execution           worker flow                

  Deployment Base   Deployment          Sequenced logs, historical BUILT
                    real-time logs      replay, live status/log    
                                        events                     

  Deployment Base   Deployment          Cancel execution           BUILT
                    cancellation                                   

  Deployment Base   Deployment locking  Protect deployment         BUILT
                                        execution boundaries       

  Deployment Base   Rollback            Recovery-aware rollback    BUILT / TESTED
                                        worker                     

  Backup            Backup Operations   Create, checksum, verify,  BUILT
                                        restore, delete            

  Domain            Domain Lifecycle    Domain management          BUILT
                                        lifecycle                  

  Domain            Nginx Runtime       Nginx runtime operations   BUILT

  Domain            Concurrency Lock    Prevent conflicting domain BUILT
                                        operations                 

  Domain            Domain Rollback     Roll back domain           BUILT
                                        operations                 

  Domain            DNS Verification    Verify DNS state           BUILT

  Domain            SSL / ACME          Certificate issue and      BUILT
                                        integration                

  Domain            SSL Auto-Renewal    Automated certificate      BUILT
                                        renewal                    

  Domain            SSL Health          Reconcile certificate      BUILT
                    Reconciliation      state                      

  Domain            Runtime Health      Domain runtime health      BUILT
                                        checks                     

  Domain            Runtime Drift       Detect runtime/Nginx drift BUILT

  Domain            Runtime Repair      Repair detected drift      BUILT

  Domain            Activity / Audit    Domain operation history   BUILT
                    History                                        

  Domain Metrics    Traffic Statistics  Requests, bandwidth,       BUILT / ADVANCED
                                        latency, errors, status    
                                        groups, methods, timeline, 
                                        top routes                 

  Domain Metrics    Persistence         Checkpointing, rotation    BUILT
                                        protection and retention   

  Phase 2A--2D      File Manager        List, read, edit, create,  PASSED
                                        directory, move, delete    

  Phase 3A--3D      Environment         Read, upsert, delete and   PASSED
                    Management          runtime apply              

  Phase 4A          Git Inspection      Repository and Git-state   PASSED
                                        inspection                 

  Phase 4B          Git Update          Fetch, upstream and        PASSED
                    Detection           ahead/behind state         

  Phase 4C          Deployment          Dirty tree and deployment  PASSED
                    Preflight           blockers                   

  Phase 4D          Source Update       Controlled Git source      PASSED
                                        update                     

  Phase 4E          Dependency Manager  Lockfile/package-manager   PASSED
                                        detection and dependency   
                                        installation               

  Phase 4F          Build Manager       Build-script detection and PASSED
                                        build execution            

  Phase 4G          Strategy            DeploymentContext,         PASSED
                    Architecture        registry, composition,     
                                        detector and Node strategy 

  **Phase 4H**      **Strategy-Driven   **Service delegates        **CURRENT ---
                    Execution**         install/build through      PASSED**
                                        selected strategy**        
  ----------------------------------------------------------------------------------

------------------------------------------------------------------------

## 5. Phase 4 deployment kernel history

### Phase 4A --- Git Inspection

Built controlled repository inspection.

``` text
Project
    ↓
Deployment Context
    ↓
Git inspection
    ↓
Repository state
```

### Phase 4B --- Git Update Detection

Added fetch and upstream tracking logic.

``` text
Local commit
    ↕
Upstream commit
    ↓
Ahead / Behind / Diverged
```

### Phase 4C --- Deployment Preflight

Added deployment blockers including repository state, upstream state,
dirty working tree, missing commits, tracking failures, local-ahead and
divergence conditions.

### Phase 4D --- Source Update

Added controlled source update after preflight approval.

### Phase 4E --- Dependency Manager

Added supported lockfile detection, ambiguous lockfile protection,
package-manager availability checks and dependency installation.

### Phase 4F --- Build Manager

Added package manifest validation, build-script detection, controlled
build execution and build diagnostics.

### Phase 4G --- Deployment Strategy Architecture

Created the deployment plugin kernel:

``` text
project-deployment.service.js
        ↓
DeploymentContext
        ↓
ProjectDetectorManager
        ↓
DeploymentStrategyRegistry
        ↓
Selected Strategy
```

Core strategy contract:

``` text
getName()
detect()
inspect()
installDependencies()
build()
```

The first installed adapter is `NodeDeploymentStrategy`.

### Phase 4H --- Strategy-Driven Execution

Moved dependency and build execution behind the selected strategy.

Verified architecture:

-   Detector exposes generic strategy resolution.
-   Detector contains no runtime equality/switch dispatch.
-   Deployment service has no direct package-manager dependency.
-   Deployment service has no direct build-manager dependency.
-   Deployment service contains no Node-specific execution dispatch.
-   Node strategy owns package-manager integration.
-   Node strategy owns build-manager integration.
-   Generic strategy execution errors preserve existing API behavior.
-   Missing lockfile returns the existing controlled 400 boundary.
-   Ambiguous lockfiles return the existing controlled 409 boundary.
-   Missing build script returns the existing controlled 400 boundary.
-   Failed builds preserve exit code, timeout state, stdout and stderr.
-   Phase 4A--4F regression boundaries remain stable.

Current deployment kernel:

``` text
Deployment Request
        ↓
ProjectDeploymentService
        ↓
DeploymentContext
        ↓
ProjectDetectorManager.resolve()
        ↓
Strategy Registry
        ↓
Selected Deployment Strategy
        ↓
installDependencies() / build()
```

------------------------------------------------------------------------

## 6. Multi-runtime readiness

### Architecture status

**READY**

### Installed deployment adapters

  Runtime / Project family               Strategy status
  -------------------------------------- ---------------------
  Node.js / npm / pnpm / yarn projects   IMPLEMENTED
  Python                                 NOT YET IMPLEMENTED
  PHP                                    NOT YET IMPLEMENTED
  Java                                   NOT YET IMPLEMENTED
  Go                                     NOT YET IMPLEMENTED
  .NET                                   NOT YET IMPLEMENTED

The architecture is multi-runtime, but actual runtime support exists
only where a strategy plugin is installed.

Target plugin structure:

``` text
integrations/
└── deployment/
    └── strategies/
        ├── node/
        │   └── node.deployment.strategy.js
        ├── python/
        │   └── python.deployment.strategy.js
        ├── php/
        │   └── php.deployment.strategy.js
        ├── java/
        │   └── java.deployment.strategy.js
        ├── go/
        │   └── go.deployment.strategy.js
        └── dotnet/
            └── dotnet.deployment.strategy.js
```

Architectural proof required for every new adapter:

``` text
Add new strategy
        ↓
Update deployment-strategies.js
        ↓
ProjectDetectorManager      ZERO runtime-specific changes
ProjectDeploymentService    ZERO runtime-specific changes
Controller                  ZERO changes
Routes                      ZERO changes
```

------------------------------------------------------------------------

## 7. Existing systems that must NOT be rebuilt

The following capabilities already exist and should be integrated or
generalized, not recreated:

-   PM2 runtime inspection and lifecycle operations.
-   Runtime logs.
-   Project HTTP health diagnosis.
-   Health history/summary work.
-   Deployment execution records/workers.
-   Deployment real-time logs and socket/event flow.
-   Deployment cancellation.
-   Deployment locking.
-   Rollback worker and recovery semantics.
-   Backup create/verify/restore/delete flow.
-   Domain lifecycle.
-   Nginx runtime operations.
-   Domain concurrency lock.
-   Domain rollback.
-   DNS verification.
-   SSL/ACME.
-   SSL automatic renewal.
-   SSL health reconciliation.
-   Domain runtime health.
-   Runtime drift detection.
-   Runtime repair.
-   Domain activity/audit history.
-   Domain traffic metrics and persistence.
-   File manager.
-   Environment management.
-   Phase 4A--4H deployment kernel.

------------------------------------------------------------------------

## 8. Current position

``` text
Authentication / Servers / SSH          DONE
Server Monitoring                       DONE
Projects                                DONE
PM2 Runtime + Logs                      DONE
Project Health                          DONE / ADVANCED
Deployment + Rollback Base              DONE / TESTED
Backups                                 DONE
Domain / Nginx / DNS / SSL              DONE
Domain Health / Drift / Repair          DONE
Domain Metrics                          DONE / ADVANCED
File Manager                            DONE
Environment Management                  DONE
Git Safety 4A–4D                        PASSED
Dependency + Build 4E–4F                PASSED
Strategy Architecture 4G                PASSED
Strategy-Driven Execution 4H            PASSED  ← CURRENT
```

**Estimated backend raw capability:** approximately **85--89%**.

This percentage is an engineering estimate, not an audit-derived
mathematical metric. The remaining work is concentrated in architecture
integration, multi-runtime adapters, organization/workspace/team
scoping, and V1 hardening.

------------------------------------------------------------------------

## 9. Correct roadmap from the current point

  --------------------------------------------------------------------------------
                  Order Next milestone   Work                     Status
  --------------------- ---------------- ------------------------ ----------------
                      1 Phase 4I ---     Python project           NEXT
                        Python Strategy  detection, inspection,   
                                         dependency/build         
                                         contract                 

                      2 Phase 4J --- PHP Composer/PHP deployment  PLANNED
                        Strategy         adapter                  

                      3 Phase 4K ---     Prove Node + Python +    PLANNED
                        Multi-Runtime    PHP use the same         
                        Audit            deployment kernel        

                      4 Deployment       Connect Phase 4A--4H     PLANNED
                        Kernel           with existing            
                        Reconciliation   deployment/rollback      
                                         workers                  

                      5 Generic          Existing deployment flow PLANNED
                        Orchestrator     calls selected           
                        Integration      deployment strategy      

                      6 Release          Decide and implement     PLANNED
                        Architecture     release/current/shared   
                        Review           model where required     

                      7 Runtime Adapter  Separate deployment      PLANNED
                        Architecture     strategy from runtime    
                                         process adapter          

                      8 PM2 Adapter      Wrap existing PM2 work;  PLANNED
                        Migration        do not rebuild PM2       

                      9 Static/Nginx     Use existing Nginx       PLANNED
                        Runtime Adapter  infrastructure for       
                                         static builds            

                     10 Systemd Runtime  Generic Linux service    PLANNED
                        Adapter          runtime                  

                     11 Organization     JARK TECHNOLOGIES        PLANNED
                        Model            organization boundary    

                     12 Workspace /      Sync Holidays,           PLANNED
                        Client Model     LegalFlow, Internal      

                     13 Team Membership  OWNER, ADMIN, DEVELOPER, PLANNED
                        / RBAC           VIEWER                   

                     14 Workspace and    Scope members to         PLANNED
                        Project          clients/projects         
                        Assignment                                

                     15 Organization     Cross-system             PLANNED
                        Activity / Audit actor/action history     

                     16 Operations       Organization → workspace PLANNED
                        Dashboard        → server/project         
                                         operational view         

                     17 Frontend         Surface completed        PLANNED
                        Integration      backend systems          
                                         coherently               

                     18 ForgePanel V1    Security, regressions,   PLANNED
                        Hardening        API polish and release   
                                         audit                    
  --------------------------------------------------------------------------------

------------------------------------------------------------------------

## 10. Runtime strategy and runtime adapter are different

This separation must be preserved.

``` text
Deployment Strategy
    ↓
How the source is inspected, dependencies are installed and the project is built

Runtime Adapter
    ↓
How the built application is started, stopped, reloaded and monitored
```

Examples:

``` text
Express API
├── Deployment Strategy → Node
└── Runtime Adapter     → PM2

React / Vite
├── Deployment Strategy → Node
└── Runtime Adapter     → Static / Nginx

Django
├── Deployment Strategy → Python
└── Runtime Adapter     → Gunicorn / systemd

PHP application
├── Deployment Strategy → PHP
└── Runtime Adapter     → PHP-FPM / Nginx
```

The existing PM2 code should later be wrapped by a PM2 runtime adapter
rather than rewritten.

------------------------------------------------------------------------

## 11. Target organization/workspace architecture

``` text
JARK TECHNOLOGIES
│
├── TEAM
│   ├── Jai        → OWNER
│   ├── Ajith      → ADMIN
│   └── Developer  → DEVELOPER
│
├── WORKSPACE: SYNC HOLIDAYS
│   ├── Members
│   ├── Servers
│   │   └── Production Server
│   ├── Projects
│   │   ├── Sync Holidays Frontend
│   │   └── Sync Holidays Backend
│   ├── Domains
│   ├── Deployments
│   └── Activity
│
├── WORKSPACE: LEGALFLOW
│   ├── Members
│   ├── Servers
│   │   ├── Production Server
│   │   └── AI Server
│   ├── Projects
│   │   ├── LegalFlow Frontend
│   │   ├── LegalFlow Backend
│   │   └── RAG Service
│   ├── Domains
│   ├── Deployments
│   └── Activity
│
└── WORKSPACE: JARK INTERNAL
    ├── Servers
    ├── Projects
    │   ├── Vibex
    │   └── ForgePanel
    └── Activity
```

Recommended management relation:

``` text
Organization
├── Workspaces
└── Organization Members

Workspace
├── Workspace Members
├── Servers
├── Projects
├── Domains
└── Activity

Project
├── Server reference
├── Deployment configuration
├── Environment
├── Runtime
├── Deployments
└── Health
```

------------------------------------------------------------------------

## 12. Progress update procedure

After every controlled audit:

1.  Update `Current verified milestone`.
2.  Change the phase status from `PLANNED` or `IN PROGRESS` to `PASSED`.
3.  Add the audit's architectural proofs to the phase section.
4.  Record regression boundaries that were re-tested.
5.  Update `Current position`.
6.  Move the roadmap pointer to the next phase.
7.  Do not delete previous phase history.
8.  Do not mark a feature complete only because architecture exists;
    distinguish `ARCHITECTURE READY` from `IMPLEMENTED` and
    `AUDIT PASSED`.

Use these status labels consistently:

  -----------------------------------------------------------------------
  Status                              Meaning
  ----------------------------------- -----------------------------------
  PLANNED                             Not implemented

  IN PROGRESS                         Active coding

  BUILT                               Implemented but not represented as
                                      a phase audit pass

  ADVANCED                            Significant capability exists;
                                      further integration may remain

  ARCHITECTURE READY                  Generic design exists but
                                      adapter/capability is not installed

  TESTED                              Runtime behavior has been exercised

  PASSED                              Controlled audit passed

  CURRENT --- PASSED                  Latest verified milestone
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 13. Immediate next engineering task

**Phase 4I --- Python Deployment Strategy**

Goal:

``` text
Python strategy added
        ↓
deployment-strategies.js updated
        ↓
Node strategy unchanged
ProjectDetectorManager unchanged
ProjectDeploymentService unchanged
Controller unchanged
Routes unchanged
```

The Python strategy should eventually own Python-specific knowledge such
as project markers and dependency tooling. Exact marker precedence,
supported package managers, install commands, build semantics and
controlled errors must be designed and audited before calling Python
deployment support complete.

------------------------------------------------------------------------

## 14. ForgePanel engineering rule

> Preserve passed boundaries. Extend through contracts. Runtime-specific
> knowledge belongs in adapters, not generic services.

This document should remain in the ForgePanel repository and be updated
after each major controlled audit.
