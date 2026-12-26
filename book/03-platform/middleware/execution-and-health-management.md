# Execution, State, Health Management, and Update

This page explains how software starts, runs, is supervised, recovers from faults, and is updated on Classic and Adaptive AUTOSAR ECUs. It covers Execution Management, State Management, Platform Health Management (PHM), the watchdog supervision chain, the Classic counterparts EcuM, BswM, and WdgM, and the update path from UCM/V-UCM to an over-the-air (OTA) campaign.

**Release baseline.** This page cites primarily Adaptive Platform R24-11 and R25-11 specifications, including the update split between `ucm` and `vucm` introduced in R23-11, and Classic Platform R24-11 and R25-11 specifications. Verify against the target release.

**Evidence notation:** Normative = AUTOSAR/ISO/UNECE specification; Vendor/industry = supplier or industry publication; Assumption = engineering estimate of this handbook, labelled *(assumption)* or *(illustrative)*.

## 1. Scope and Boundaries

**In scope**

- Execution lifecycle: from OS hand-off to process start, state transitions, shutdown, and restart.
- State coordination: Machine State, Function Group States, network states, Classic ECU states and modes.
- Health supervision: alive, deadline, and logical supervision on both platforms.
- Watchdog chain: supervision result, watchdog servicing, hardware watchdog, reset.
- Update: UCM package management and activation, rollback, V-UCM campaign orchestration, and the Classic UDS reprogramming baseline.
- How update, diagnostics, and functional safety interact.

**Out of scope**

- UDS and SOVD service details beyond their role in update and diagnostics (see [service-oriented-communication.md](service-oriented-communication.md)).
- Hypervisor and OS internals (`book/03-platform/os-and-hypervisor/`).
- OTA backend service design, fleet targeting, and user notification (`book/03-platform/ota/`, UNECE R156 requirements are summarized here).
- Application-level degradation strategies of specific vehicle functions (`book/02-domains/`).

**Two lifecycle models in one sentence**

- **Adaptive**: a manifest-driven, state-managed process lifecycle in which State Management decides the state, Execution Management performs it, and PHM supervises timing and control flow ([AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf), [AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).
- **Classic**: a statically configured lifecycle in which EcuM sequences startup and shutdown, BswM arbitrates modes, the AUTOSAR OS schedules fixed tasks, and WdgM supervises checkpoints and services the watchdog ([CP SWS EcuM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf), [CP SWS BswM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_BSWModeManager.pdf), [CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf)).

## 2. Components and Interfaces

| Concern | Adaptive AUTOSAR component and interface | Classic AUTOSAR component and interface | Source |
|---|---|---|---|
| Execution | Execution Management (`ara::exec`); Execution Manager daemon; ExecutionClient; StateClient; Machine Manifest and Execution Manifest | AUTOSAR OS tasks and ISRs; RTE; no standard dynamic process model | [AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [CP SWS OS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_OS.pdf) |
| State | State Management (`ara::sm`); Machine State, Function Group State, NetworkHandle; optional StateMachine configuration; `StateMachineService` and `UpdateRequest` service interfaces | EcuM for ECU startup, shutdown, sleep, and wakeup; BswM for mode arbitration and actions | [AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf), [CP SWS EcuM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf), [CP SWS BswM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_BSWModeManager.pdf) |
| Health | Platform Health Management (`ara::phm`); `ara::phm::SupervisedEntity::ReportCheckpoint`; watchdog interface | Watchdog Manager (WdgM); `WdgM_CheckpointReached`; WdgIf; watchdog driver (Wdg) | [AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [AP EXP Interfaces Guidelines R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_InterfacesGuidelines.pdf), [CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) |
| Update | UCM (`ara::ucm`) PackageManagement and transfer/activation services; V-UCM (`ara::vucm`) vehicle campaign orchestration | UDS programming services through Dcm and a bootloader; flash driver through MCAL and ECU abstraction | [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) |
| Fault storage | Diagnostics DM (`ara::diag`) with DEM and DCM blocks | Dem and FiM, Dcm for readout | [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [CP SWS Dem R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) |

## 3. Core Functions and Mechanisms

### 3.1 Execution Management and process lifecycle

**Adaptive.**

- Execution Management is the **first process started by the operating system**. It initializes the platform and starts, configures, and stops modelled processes according to manifests, in cooperation with the OS scheduler ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).
- When ready, Execution Management itself initiates the Machine State transition from `Off` (the default state before EM starts) to `Startup`, starting the processes configured for the Startup state. After the Startup transition completes it reports the result to State Management and does not initiate further Machine or Function Group State changes; subsequent changes are requested by State Management ([AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).
- Execution Management does **not decide which application should run or when**. That decision belongs to State Management; EM executes the requested Function Group State changes ([AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).
- Execution Management also does **not perform machine shutdown or restart by itself**. A project-specific actor, for example a standalone process started during the transition to `Shutdown` or `Restart`, performs the clean shutdown or restart, keeping timing and behaviour project-controlled ([AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).
- Each process is described by an Execution Manifest: executable, arguments, environment variables, signal mask, startup dependencies, startup timeout, resource group, resource consumption budgets, and the Function Group States in which it runs ([AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).
- Applications report a successful start with the ExecutionClient, for example `ExecutionState::Running`. State Management uses the StateClient to trigger transitions and read errors when a Function Group enters an undefined state ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)).
- The mandatory Machine States in **MachineFG** are `Off`, `Verify`, `Startup`, `Shutdown`, and `Restart` ([AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).
- Execution Management provides state reporting to PHM for supervision synchronization. A process that starts before PHM is ready is handled by the supervision of pre-PHM processes defined in the PHM specification ([AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf)).
- **Determinism:** the requirements for deterministic execution were set to obsolete in R23-11 and removed from Execution Management in R24-11. Timing guarantees therefore have to be designed and measured outside that requirement set ([AP SWS Execution Management R23-11](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).

**Classic.**

- There is no dynamic process creation. Runnable entities are statically mapped to OS tasks; the RTE and OS configuration determine execution order, priorities, and periods ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf)).
- EcuM runs the defined startup, shutdown, sleep, and wakeup sequences. In startup it initializes drivers and BSW, starts the OS, and hands over to the RTE; in shutdown it runs the reverse sequence ([CP SWS EcuM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf)).
- WdgM supervision provides the runtime health monitoring that PHM provides on Adaptive ([CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf)).

### 3.2 State Management

**Adaptive State Management (`ara::sm`)**

- State Management determines the desired target state of the Adaptive Machine and requests the active set of Function Group States from Execution Management ([AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf)).
- It handles three kinds of state: **Machine State** (a Function Group named MachineFG), **Function Group State** for application groups, and **NetworkHandle** state for networks ([AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf)).
- State Management is project-specific. It receives vehicle-wide events and requests, evaluates them in one or more state machines, and prioritizes them ([AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).
- The startup sequence from the initial `Startup` state to an initial running state such as `Driving` is an example; `Driving` is not a mandatory Function Group State ([AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf)).
- As of R24-11, an optional configurable StateMachine can perform actions on state entry: request Function Group States, set partial networks to FullCom or NoCom, and start or stop state machines ([AP EXP Interfaces Guidelines R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_InterfacesGuidelines.pdf)).
- State Management receives supervisions failures from PHM and execution errors from EM, then selects a recovery action, up to and including a machine restart or reset ([AUTOSAR FO EXP Software Architectural Decisions R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SWArchitecturalDecisions.pdf)).
- For updates, State Management exposes the `UpdateRequest` service interface with methods such as `PrepareUpdate`, `VerifyUpdate`, and `PrepareRollback`, which UCM calls during activation and rollback ([AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf)).

**Classic ECU state and mode management**

- EcuM covers the lifecycle states STARTUP, SHUTDOWN, SLEEP, and wakeup, and handles wakeup sources and driver/BSW initialization order ([CP SWS EcuM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf)).
- BswM arbitrates mode requests through configured rules in a mode processing cycle, executes triggered and conditional action lists, and supports waiting functionality before entering certain modes ([CP SWS BswM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_BSWModeManager.pdf)).

| MachineFG state (Adaptive, as of R24-11) | Purpose |
|---|---|
| Off | Initial Function Group State of every Function Group, including MachineFG; has no modelled processes and cannot be entered by a State Management request for MachineFG |
| Verify | Listed as a mandatory MachineFG state in the R24-11 constraint; the SWS describes the normal initial transition as Off to Startup, so the use of Verify is project- or platform-defined |
| Startup | Target of the initial self-initiated transition by EM; processes configured for Startup start, and Function Group States stay active while the machine remains in Startup |
| Shutdown | Requested through State Management; EM starts processes configured for Shutdown, and a project-specific actor shuts the machine down |
| Restart | Requested through State Management; EM starts processes configured for Restart, and a project-specific actor restarts the machine |

Source: [AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf).

### 3.3 Health management and Platform Health Management

**What is supervised**

PHM performs three independent kinds of supervision on supervised entities (processes or groups of processes) using **checkpoints** that the software reports at chosen points in its control flow ([AP EXP Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [AUTOSAR FO EXP System Health Monitoring R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_EXP_SystemHealthMonitoring.pdf)):

| Supervision | Question it answers | Typical fault detected |
|---|---|---|
| Alive supervision | Is the entity reporting checkpoints at the expected frequency within margins? | Task stalled, cyclic function not running, or running too often |
| Deadline supervision | Did the transition from a start checkpoint to an end checkpoint complete between configured minimum and maximum times? | Step too slow, too fast, or end checkpoint never reached |
| Logical supervision | Did checkpoints occur in an allowed sequence (control-flow graph)? | Skipped step, wrong branch, corrupted control flow |

Sources: [AP EXP Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [AUTOSAR FO EXP System Health Monitoring R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_EXP_SystemHealthMonitoring.pdf).

**How supervision is configured and evaluated**

- The software developer places `ara::phm::SupervisedEntity::ReportCheckpoint` calls in the code and models checkpoints and timing constraints in manifests ([AP EXP Interfaces Guidelines R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_InterfacesGuidelines.pdf), [AP TPS Manifest Specification R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TPS_ManifestSpecification.pdf)).
- PHM supports supervision modes; the elementary supervision status of each supervision and the global supervision status are evaluated, and failures are notified to State Management ([AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).
- PHM controls the watchdog and is itself supervised by the hardware watchdog; a failure in PHM, State Management, or Execution Management typically means the watchdog stops being serviced ([AUTOSAR FO EXP Software Architectural Decisions R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SWArchitecturalDecisions.pdf)).
- When PHM reports a failure, State Management decides the recovery action. Recovery can be a Function Group State switch, an application-defined recovery behaviour, or as a last resort a hardware reset advised by PHM ([AUTOSAR FO EXP Software Architectural Decisions R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SWArchitecturalDecisions.pdf), [AP EXP Interfaces Guidelines R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_InterfacesGuidelines.pdf)).
- Known release limitations in R24-11: changing supervision configuration or enabling and disabling supervision dynamically while a process keeps running across Function Group State changes is not supported; the configuration of the state in which the process started applies until the process terminates ([AP Release Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf)).

**Classic counterpart: Watchdog Manager (WdgM)**

- WdgM monitors supervised entities with **alive supervision** (expected checkpoint indications within min/max margins over a supervision reference cycle), **deadline supervision** (minimum and maximum time between start and end checkpoints, including detection of missing end checkpoints), and **logical supervision** (allowed transitions between checkpoints) ([CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), [CP SWS WdgM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf)).
- WdgM keeps a local supervision status for each supervised entity and derives a global supervision status. Supervision behaviour depends on the active WdgM mode (for example normal operation or debug modes) ([CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), [CP SWS WdgM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf)).
- Alive supervision is configured with an expected number of indications, minimum and maximum margins, and a supervision reference cycle; deadline supervision uses minimum and maximum deadline values and an OS counter as time base ([CP SWS WdgM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf)).
- Checkpoint placement and supervision design must start from the fault hypothesis (which failure must be detected?) rather than from a uniform distribution of checkpoints; the R25-11 overview notes restrictions such as unsupported nested deadline supervision and unclear semantics for more than one alive checkpoint per entity ([CP Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf)).
- WdgM inherits at least the highest ASIL of the software components it supervises ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).

**Checkpoints are not a proof of correctness.** Alive supervision checks frequency, logical supervision checks only the configured transitions, and deadline supervision checks the configured time windows. Errors inside a step between checkpoints, or a checkpoint placed at a task entry while the body is skipped, can remain undetected ([automorphsw, Watchdog supervision](https://automorphsw.com/blog/autosar-watchdog-supervision), [CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf)).

### 3.4 Watchdog supervision chain

```text
Application checkpoints -> WdgM (Classic) or PHM (Adaptive)
  -> WdgIf and Wdg driver (Classic) or watchdog interface (Adaptive)
  -> hardware watchdog (on-chip or external SBC or PMIC watchdog)
  -> reset or safe-state reaction
```

| Element | Classic | Adaptive |
|---|---|---|
| Checkpoint reporting | `WdgM_CheckpointReached` from supervised entities | `ara::phm::SupervisedEntity::ReportCheckpoint` |
| Supervision logic | WdgM alive, deadline, and logical supervision; local and global status; modes | PHM alive, deadline, and logical supervision; supervision modes; elementary and global status |
| Watchdog access | WdgM triggers watchdog through WdgIf to the Wdg driver | PHM controls the watchdog through the platform watchdog interface |
| External watchdog | Supported through external device drivers in the ECU abstraction layer, for example an SBC watchdog, accessed through MCAL drivers | Hardware watchdog of the SoC or board; vendor-specific driver below the PHM watchdog interface |
| Failure reaction | WdgM supervises its own execution; the watchdog is serviced only while supervision passes; expiry triggers a reset or configured reaction | PHM reports failures to State Management; if recovery fails, watchdog expires and resets the machine |

Sources: [CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [AP EXP Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [AUTOSAR FO EXP Software Architectural Decisions R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SWArchitecturalDecisions.pdf).

**Engineering rules for the watchdog** *(assumption unless cited)*

- The supervision window and watchdog timeout are safety requirements derived from the fault tolerant time interval of the function, not arbitrary defaults.
- Watchdog expiry should be the last line of defence; first recovery attempts should be as local as possible (restart the process or switch Function Group State) and the reset reaction must be justified by the safety concept.
- During debug or calibration, WdgM modes and PHM supervision modes must be configured so that the watchdog is still serviced or deliberately suspended under controlled conditions; test coverage must prove that the safety configuration is restored in production.
- On multi-core or virtualized SoCs, the watchdog path must remain independent of the failing core or guest; otherwise a hung guest could also stop watchdog servicing.

### 3.5 UCM, V-UCM, and OTA

**UCM responsibilities (Adaptive)**

As of R24-11, UCM is responsible for ([AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)):

- reporting the versions of software present on the Adaptive Platform;
- receiving and buffering software updates;
- checking that enough resources are available for the update;
- performing software updates and providing log messages and progress information;
- validating the outcome of the update;
- providing rollback to restore a known functional state after a failure.

**Activation and rollback flow**

1. UCM transfers and processes software packages through the PackageManagement service (transfer start, transfer data, transfer exit, processing, activation, finish) ([AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)).
2. On activation, UCM requests an **update session** from State Management and asks State Management to stop the processes of the outdated Software Clusters. It then makes the updated Software Clusters available and requests verification. When `Finish` is called, UCM cleans up and returns to preparing. When `Rollback` is called, UCM enters the rolling-back state and asks State Management to reactivate the previous versions, which may require a machine reset ([AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).
3. Rollback is applied for A/B partitions or any other implementation that maintains backups of updated or removed software packages ([AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)). After a failed machine restart during update, UCM continues the update or triggers rollback based on the reset-machine notification ([AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)).
4. UCM state names observed in the R24-11 specification include `kPreparing`, `kActivating`, `kActivated`, `kRollingBack`, `kRolledBack`, and `kCleaningUp`; UCM rejects further processing requests while an activation is unresolved ([AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).

**V-UCM campaign orchestration**

- V-UCM coordinates an update campaign within the vehicle. It identifies Software Clusters that can be updated, installed, or removed; authenticates the vehicle package; confirms dependencies between Software Clusters; informs the backend of needed packages, receives them, and dispatches them to targeted ECUs; and interacts with a vehicle state manager for safety conditions ([AP RS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_VehicleUpdateAndConfigurationManagement.pdf), [AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- On entering the activating state, V-UCM asks the participating UCMs to activate their software. In the vehicle-checking state it can commit with `Finish` on all UCMs when the vehicle check passes. On cancellation it calls `Rollback` and `RevertProcessedSwPackages` for the UCMs in the campaign ([AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).

**Classic update path**

- Classic ECUs are reprogrammed through UDS programming services handled by Dcm and a flash bootloader: session switch to programming, SecurityAccess, erase routine, RequestDownload, TransferData, RequestTransferExit, integrity and dependency routines, and ECUReset ([CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf)).
- The Classic platform does not define a standard campaign manager equivalent to V-UCM or per-application UCM; OTA orchestration across Classic ECUs is implemented by an OEM or supplier update master that invokes the UDS flow, possibly together with an Adaptive V-UCM for the Adaptive part *(observation from the reviewed specifications; integration is OEM-specific)*.

**Regulatory constraints (UNECE R156)**

- The vehicle manufacturer must ensure the vehicle can restore the previous software version after a failed or interrupted update, or be placed into a safe state ([UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf)).
- The vehicle must have enough power to complete the update, including a possible recovery to the previous version or transition to a safe state ([UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf)).
- Update authenticity and integrity must be protected, update compatibility with the vehicle configuration confirmed before issuing, and the user informed before execution ([UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf)).

## 4. Platform Choices

| Choice | Options | Evidence / notes |
|---|---|---|
| Update granularity | Adaptive: per Software Cluster through UCM; Classic: per ECU or memory region through bootloader | [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) |
| Backup strategy | A/B slots, or in-place update with a recovery mechanism and sufficient power; UCM supports rollback when a backup exists | [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) |
| Campaign architecture | V-UCM for Adaptive ECUs, plus an OEM-specific update master or gateway integration for Classic ECUs | [AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) |
| Watchdog hardware | On-chip watchdog; external window watchdog in an SBC or power management IC for independent supervision | [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) |
| Supervision architecture | Classic: WdgM in each ECU. Adaptive: PHM as daemon supervising processes and other clusters; in mixed-criticality SoCs, a safety-certified OS and hypervisor host PHM and the supervised processes | [AP EXP Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [SYSGO](https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive) |
| Backend interface | OEM-specific HTTPS/API for package upload and campaign control; V-UCM handles vehicle-side orchestration | [AP RS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_VehicleUpdateAndConfigurationManagement.pdf) |

## 5. Safety, Security, Diagnostics, and Update Concerns

**Safety**

- Execution Management must be implemented at least at the highest integrity level of any process it supports. The OS must isolate processes so one process cannot corrupt another's memory. PHM, SM, and EM form the safety backbone whose failure stops watchdog servicing ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf), [AUTOSAR FO EXP Software Architectural Decisions R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SWArchitecturalDecisions.pdf)).
- On Classic, WdgM inherits the highest ASIL of the supervised components, and the OS provides memory and timing protection ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).
- Common-mode risks to review: shared clock or reset lines, shared power supply, a single watchdog servicing path, and an update that replaces the safety configuration without verification *(assumption / engineering check)*.
- Update must be safe: a failed update must not leave the vehicle in an undefined state, and vehicle-level safety conditions during the update must be enforced by State Management and the vehicle state manager ([AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf), [AP RS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_VehicleUpdateAndConfigurationManagement.pdf), [UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf)).

**Security**

- Package authenticity and integrity are prerequisites for safe update. V-UCM authenticates the vehicle package, and UCM package handling defines authentication failure errors ([AP RS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_VehicleUpdateAndConfigurationManagement.pdf), [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)).
- Secure boot, key storage in an HSM, and rollback protection against downgrade to vulnerable versions are typical platform and OEM requirements; AUTOSAR provides `ara::crypto` on Adaptive and a Crypto stack on Classic as building blocks ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf)).
- Regulatory context: UNECE R155 requires a Cyber Security Management System and UNECE R156 requires a Software Update Management System ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update)).

**Diagnostics interaction**

- Diagnostic communication during and after update depends on state: in the Classic flash sequence the tester uses programming sessions and may disable DTC setting and normal communication on other ECUs with `0x85` and `0x28` ([UDS flashing sequence reference](https://dbcutility.com/blog/uds-ecu-flashing-sequence/), [CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf)).
- On Adaptive, DM provides one diagnostic server per Software Cluster. A failed update or supervision failure can be reported through diagnostic events, and UCM reports update-related errors and logs ([AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)).
- After an update campaign, diagnostic readiness and version reporting must be verified; UCM provides version information ([AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)).

## 6. Key Requirement Categories

IDs are proposed handbook IDs local to this middleware section; they are not AUTOSAR requirement identifiers.

| Category | What belongs here | Example proposed IDs |
|---|---|---|
| Functional | Machine startup and shutdown, Function Group transitions, process supervision, UCM transfer and activation, V-UCM campaign flow | REQ-MW-EHM-001, REQ-MW-EHM-002 |
| Performance and timing | Startup time, Function Group switch time, supervision cycle, watchdog window, update duration budget *(illustrative values per project)* | REQ-MW-EHM-010, REQ-MW-EHM-011 |
| Safety | Supervision coverage, checkpoint placement, recovery actions, watchdog reaction, EM and PHM integrity, freedom from interference | REQ-MW-EHM-020, REQ-MW-EHM-021 |
| Security | Package signature, encryption, anti-rollback, HSM key use, update session authorization, secure boot | REQ-MW-EHM-030, REQ-MW-EHM-031 |
| Diagnostics and configuration | DTC for update or supervision failure, manifest configuration, diagnostic address per Software Cluster, log and trace | REQ-MW-EHM-040 |
| Interface | Manifest parameters, `ara::exec` and `ara::phm` interfaces, `UpdateRequest` interaction with State Management, PackageManagement API | REQ-MW-EHM-050 |
| Update | Power precondition, A/B or in-place strategy, rollback trigger, post-update verification, version reporting | REQ-MW-EHM-060, REQ-MW-EHM-061 |
| Environmental | Supply voltage and temperature limits during update, storage endurance of flash or eMMC, power-fail durability | REQ-MW-EHM-070 |

## 7. Key Scenario Categories

| Scenario class | Example | Expected behaviour |
|---|---|---|
| Normal startup | Adaptive machine powers on | EM starts first, machine reaches Startup, SM activates Function Group States, applications report Running |
| Normal startup | Classic ECU wakes on ignition | EcuM runs startup, OS starts, BswM applies modes, cyclic tasks begin |
| Boundary | Process startup exceeds its configured timeout | EM reports startup failure to SM; SM selects a recovery state or restart |
| Health failure | Supervised application stops reporting checkpoints | PHM or WdgM detects the miss; on Adaptive SM applies recovery; on Classic WdgM global status changes and watchdog reaction follows |
| Watchdog failure | EM or SM hangs on Adaptive | Watchdog stops being serviced; hardware watchdog resets the machine |
| Recovery | Process crashes repeatedly | SM switches Function Group State or restarts the machine; failure is recorded for diagnostics |
| Update success | V-UCM campaign activates a new Software Cluster set | UCMs stop affected groups, activate, verify, vehicle check passes, Finish commits, cleanup completes |
| Update failure | New software fails verification or machine fails to restart | UCM rolls back to previous version; previous version reactivates or machine resets into recovery |
| Update interruption | Power loss during transfer or activation | Update does not commit; vehicle restores previous version or safe state (R156 expectation) |
| Network loss during OTA | Backend connection drops mid-campaign | Transfer resumes or restarts; vehicle remains drivable or safely parked according to campaign rules |
| Diagnostics | Tester reads update state and faults after a failed campaign | DM returns DTCs and version or state information; log and trace data available |

## 8. Lifecycle and Supervision Diagrams

### 8.1 Adaptive Machine State lifecycle

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Startup: EM ready and self-initiates transition
    Startup --> Shutdown: SM requests Shutdown
    Startup --> Restart: SM requests Restart
    Shutdown --> [*]: project-specific actor shuts machine down
    Restart --> [*]: project-specific actor restarts machine
    note right of Startup
        Function Group States are active while the machine stays in Startup
        Verify is also a mandatory MachineFG state with project-defined use
    end note
```

The five mandatory states of MachineFG as of R24-11 are Off, Verify, Startup, Shutdown, and Restart. The normal startup clause defines the self-initiated transition from Off to Startup; State Management requests later transitions such as Shutdown or Restart ([AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)). Function Group States are switched by State Management through Execution Management without leaving the machine state.

### 8.2 Startup and supervision failure handling

```mermaid
sequenceDiagram
    participant EM as Execution Management
    participant SM as State Management
    participant PHM as Platform Health Management
    participant APP as Supervised Application
    participant WD as Hardware watchdog
    EM->>APP: Start process per Execution Manifest
    APP->>EM: Report ExecutionState Running
    EM-->>SM: Function Group State active
    loop Each supervision cycle
        APP->>PHM: ReportCheckpoint
        PHM->>WD: Service watchdog while supervision passes
    end
    APP--xPHM: Missed alive or deadline checkpoint
    PHM->>SM: Report supervision failure
    SM->>EM: Request recovery transition or rollback
    alt Recovery succeeds
        EM->>APP: Restart process or switch Function Group State
        APP->>PHM: Resume checkpoint reporting
    else Recovery fails or watchdog expires
        PHM->>WD: Stop servicing watchdog
        WD-->>EM: Hardware reset of the machine
    end
```

### 8.3 UCM activation and rollback

```mermaid
sequenceDiagram
    participant V as V-UCM or update client
    participant U as UCM
    participant SM as State Management
    participant EM as Execution Management
    participant S as Storage and boot slots
    V->>U: Transfer software package
    U->>U: Verify package and check resources
    V->>U: Activate update
    U->>SM: Request update session and stop affected Function Groups
    SM->>EM: Set affected Function Groups to Off
    U->>S: Install into inactive slot or Software Cluster area
    U->>SM: Request verification of updated Function Groups
    alt Vehicle check passes and Finish is called
        SM->>EM: Start updated software
        U->>U: Clean up temporary data and commit
    else Verification or vehicle check fails
        V->>U: Rollback
        U->>SM: PrepareRollback for affected Function Groups
        SM->>EM: Reactivate previous software version
        U->>U: Enter rolled-back state
    end
```

### 8.4 Watchdog supervision chains

```mermaid
flowchart TB
    subgraph CP["Classic watchdog chain"]
        SE["Supervised entities"] --> WDGM["WdgM: alive, deadline, logical supervision"]
        WDGM --> WDGIF["WdgIf"]
        WDGIF --> WDGDRV["Wdg driver"]
        WDGDRV --> HWCP["On-chip or external SBC watchdog"]
        HWCP --> MCU["MCU reset or configured reaction"]
    end
    subgraph AP["Adaptive watchdog chain"]
        APP["Supervised processes and clusters"] --> PHM["PHM: alive, deadline, logical supervision"]
        PHM --> WDI["Watchdog interface"]
        WDI --> HWAP["Hardware watchdog"]
        HWAP --> SOC["SoC reset"]
        PHM -.->|"Failure notification"| SM["State Management"]
    end
```

## 9. Open Questions and Research Gaps

- **Watchdog and supervision timing evidence** - public sources describe the mechanisms but rarely publish timing budgets, supervision cycle choices, or measured detection latency; these must be derived per safety goal.
- **Dynamic supervision reconfiguration** - R24-11 explicitly limits changing supervision configuration and enabling or disabling supervision while a process continues across Function Group State changes; how projects structure process lifecycles to avoid this limitation needs practical guidance ([AP Release Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf)).
- **Unified campaign management across Classic and Adaptive** - V-UCM coordinates UCMs; flashing Classic ECUs through UDS in the same vehicle-level campaign is OEM-specific and not standardized in the documents reviewed.
- **Rollback without A/B storage** - in-place update with recovery requires a power-fail-safe strategy; public evidence on in-place update robustness on Adaptive HPC storage is limited.
- **PHM fault containment on virtualized SoCs** - how PHM and the watchdog interface behave when the failure is in the hypervisor, a shared interconnect, or a device assigned to another guest is a project-specific safety argument.
- **Release-specific state and supervision details** - state enums and UCM methods evolve between releases; always re-check the target release SWS.

## 10. Related Pages and Links

- [Middleware overview](README.md)
- [Classic AUTOSAR Platform](classic-autosar.md)
- [Adaptive AUTOSAR Platform](adaptive-autosar.md)
- [Classic vs Adaptive AUTOSAR](classic-vs-adaptive.md)
- [Service-Oriented Communication](service-oriented-communication.md)
- [Coexistence in Zonal and Central-HPC Architectures](coexistence-in-zonal.md)
- Spec Kit + V-Model Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| Adaptive startup is manifest-driven: EM is the first process, State Management decides Function Group States, and MachineFG has mandatory states Off, Verify, Startup, Shutdown, Restart | [AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf), [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform) | Normative plus official overview; accessed 2026-12-25 |
| PHM performs alive, deadline, and logical supervision, reports failures to State Management, and controls the watchdog; WdgM provides equivalent supervision classes on Classic | [AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), [AUTOSAR FO EXP System Health Monitoring R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_EXP_SystemHealthMonitoring.pdf), [automorphsw](https://automorphsw.com/blog/autosar-watchdog-supervision) | Normative plus independent explanatory source; accessed 2026-12-25 |
| Checkpoint supervision does not prove full software correctness; checkpoint placement must follow the fault hypothesis | [automorphsw](https://automorphsw.com/blog/autosar-watchdog-supervision), [CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), [CP SWS WdgM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) | Industry analysis agrees with the specification's mechanism limits; accessed 2026-12-25 |
| UCM activates and rolls back Software Clusters through State Management, and V-UCM orchestrates a vehicle campaign with vehicle check, commit, and cancellation rollback | [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf) | Normative; accessed 2026-12-25 |
| UNECE R156 requires safe recovery from failed updates, sufficient power, and update authenticity and integrity | [UNECE R156 revision text](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf), [UNECE R156 regulation page](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) | Normative regulation; accessed 2026-12-25 |
| Classic reprogramming uses UDS services through Dcm and a bootloader with erase, download, transfer exit, verification, and reset; routines and security are OEM-specific | [CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [UDS flashing sequence reference](https://dbcutility.com/blog/uds-ecu-flashing-sequence/), [KopherBit UDS reflash sequence](https://kopherbit.com/en/knowledge/uds-reflash-sequence-0x34-0x36-0x37/) | Normative plus independent industry descriptions; accessed 2026-12-25 |

## References

1. AUTOSAR, *Adaptive Platform* - https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-25)
2. AUTOSAR, *Classic Platform* - https://www.autosar.org/standards/classic-platform (accessed 2026-12-25)
3. AUTOSAR, *Specification of Execution Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf (accessed 2026-12-25)
4. AUTOSAR, *Specification of Execution Management R23-11* - https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf (accessed 2026-12-25)
5. AUTOSAR, *Specification of State Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf (accessed 2026-12-25)
6. AUTOSAR, *Specification of Platform Health Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf (accessed 2026-12-25)
7. AUTOSAR, *Specification of Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
8. AUTOSAR, *Specification of Vehicle Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
9. AUTOSAR, *Requirements on Vehicle Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_VehicleUpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
10. AUTOSAR, *Specification of Diagnostics R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf (accessed 2026-12-25)
11. AUTOSAR, *Explanation of Adaptive Platform Design R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf (accessed 2026-12-25)
12. AUTOSAR, *Explanation of Adaptive Platform Software Architecture R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf (accessed 2026-12-25)
13. AUTOSAR, *Guidelines for using Adaptive Platform Interfaces R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_InterfacesGuidelines.pdf (accessed 2026-12-25)
14. AUTOSAR, *Specification of Manifest R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TPS_ManifestSpecification.pdf (accessed 2026-12-25)
15. AUTOSAR, *Adaptive Platform Release Overview R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
16. AUTOSAR, *Specification of Operating System R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_OS.pdf (accessed 2026-12-25)
17. AUTOSAR, *Specification of ECU State Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf (accessed 2026-12-25)
18. AUTOSAR, *Specification of Basic Software Mode Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_BSWModeManager.pdf (accessed 2026-12-25)
19. AUTOSAR, *Specification of Watchdog Manager R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf (accessed 2026-12-25)
20. AUTOSAR, *Specification of Watchdog Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf (accessed 2026-12-25)
21. AUTOSAR, *Classic Platform Release Overview R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
22. AUTOSAR, *Specification of Diagnostic Communication Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-25)
23. AUTOSAR, *Specification of Diagnostic Event Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-25)
24. AUTOSAR, *Layered Software Architecture R26-11* - https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-25)
25. AUTOSAR, *Safety Requirements for AUTOSAR Adaptive Platform and AUTOSAR Classic Platform R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-25)
26. AUTOSAR, *Explanation of Adaptive and Classic Platform Software Architectural Decisions R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SWArchitecturalDecisions.pdf (accessed 2026-12-25)
27. AUTOSAR, *Explanation of System Health Monitoring R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_EXP_SystemHealthMonitoring.pdf (accessed 2026-12-25)
28. UNECE, *UN Regulation No. 155* - https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security (accessed 2026-12-25)
29. UNECE, *UN Regulation No. 156* - https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update (accessed 2026-12-25)
30. UNECE, *R156 revision text* - https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf (accessed 2026-12-25)
31. automorphsw, *How AUTOSAR Watchdog monitors program execution* - https://automorphsw.com/blog/autosar-watchdog-supervision (accessed 2026-12-25)
32. DBC Utility, *How ECU flashing works over UDS* - https://dbcutility.com/blog/uds-ecu-flashing-sequence/ (accessed 2026-12-25)
33. KopherBit, *UDS Reflash Sequence* - https://kopherbit.com/en/knowledge/uds-reflash-sequence-0x34-0x36-0x37/ (accessed 2026-12-25)
34. SYSGO, *Tackling Mixed-Criticality for Automotive* - https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive (accessed 2026-12-25)
