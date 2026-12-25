# OTA Update Lifecycle

This page is the companion to the [OTA platform page](README.md). It describes how a software update campaign moves from release planning to closed evidence, maps the phases to UNECE R156 and ISO 24089:2023, and aligns the on-vehicle states with AUTOSAR V-UCM and Classic FOTA. Evidence labels follow [Notation and conventions](../../00-front-matter/notation-and-conventions.md).

## 1. Lifecycle at a Glance

An OTA campaign is a chain of gated phases. Build and release happen off-board; distribution crosses the connectivity path; installation and activation happen on the vehicle; reporting closes the loop into the software register and SUMS records.

```mermaid
flowchart LR
    subgraph BUILD["Build and release"]
        PLAN["Plan campaign and update scope"]
        PKG["Build packages, delta and manifest"]
        VAL["Validate on bench, HIL and vehicle"]
        SIGN["Approve, sign and register versions"]
    end
    subgraph DIST["Distribute and offer"]
        TARGET["Select target vehicles by config"]
        OFFER["Offer update and inform user"]
        DL["Download resumable package"]
        VERIFY["Verify signature and compatibility"]
    end
    subgraph INSTALL["Install and activate"]
        STAGE["Stage to target inactive slot or flash"]
        GATE["Check power, standstill and approval"]
        ACT["Activate and run health checks"]
        COMMIT["Commit or roll back"]
    end
    subgraph CLOSE["Close and learn"]
        REPORT["Report result and update register"]
        MON["Monitor field and security signals"]
    end
    PLAN --> PKG --> VAL --> SIGN --> TARGET --> OFFER --> DL --> VERIFY --> STAGE --> GATE --> ACT --> COMMIT --> REPORT --> MON
```

**Where the standards attach.**

- **R156 (00 series, OJ 2021/388; 01 series in force 4 June 2026).** The manufacturer's SUMS covers the whole chain: documented processes and records (7.1.1, 7.1.2), protection against manipulation (7.1.3), additional OTA requirements (7.1.4 in the 00 series, renumbered 7.1.5 in the 01 series), and vehicle-type requirements for updates, RXSWIN and OTA execution (7.2.1, 7.2.2) ([EUR-Lex R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng); [C.N.237.2026](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf)).
- **ISO 24089:2023.** The standard addresses software update engineering at organisational and project level; at project level it covers the infrastructure, the vehicle and its systems, the assembly of a software update package and the software update campaign, including campaign preparation, execution and completion ([TÜV SÜD](https://www.tuvsud.com/en/knowledge-hub/technical-updates/automotive-essentials/an-interview-with-christa-budke-about-the-new-standard-iso-24089); [ISO 24089:2023](https://www.iso.org/standard/77796.html)). It is voluntary and is not named as mandatory in R156; UNECE interpretation guidance says the standards it references are examples, not mandatory, and that ISO 24089:2023 "can be very supportive" for the SUMS ([ECE/TRANS/WP.29/2026/46](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf), 2.1).
- **UNECE guidance mapping.** The interpretation document maps R156 vehicle requirements to ISO 24089:2023 clauses as shown below. This is guidance for evidence, not regulation text ([ECE/TRANS/WP.29/2026/46](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf)).

| R156 provision | ISO 24089:2023 clause | Topic |
|---|---|---|
| 7.2.2.1.1 | 7.3.4.10 | Restore the previous version or reach a safe state after a failed or interrupted update |
| 7.2.2.1.2 | 7.3.4.3 | Sufficient power to complete the update including recovery |
| 7.2.2.1.3 | 7.3.4.9 | Safe execution state |
| 7.2.2.2 | 7.3.3.1 | Informing the vehicle user about the update |
| 7.2.2.3 | 7.3.4.9 | Execution while driving |

## 2. Stage Details and Evidence

| Stage | Key activities | Exit criteria and evidence | R156 / ISO 24089 hooks | Typical failure modes |
|---|---|---|---|---|
| 1. Plan campaign and update scope | Define purpose, affected systems and functions, type-approval relevance, safety and security classification, target configurations, timing, rollback plan | Campaign plan, update purpose and impact assessment, rollback strategy, target list criteria | R156 7.1.1 processes, 7.1.2.5 documentation; ISO 24089 campaign preparation | Wrong scope; missed dependency; type-approval impact missed |
| 2. Build packages, manifests and delta | Freeze sources, build reproducibly, generate manifest (IDs, versions, hashes, dependencies, sizes, durations, delta base, approval flag), generate delta packages, sign with keys in HSM | Versioned artifacts, manifest, delta metadata, SBOM or dependency record, signature | R156 7.1.1.2 (unique identification with integrity data), 7.1.3.1, 7.2.1.1; ISO 24089 package level | Manifest error; delta base mismatch; signature applied to wrong artifact |
| 3. Validate | Bench, HIL and vehicle tests; fault injection for power loss, network loss and interrupted flash; tampered-package and downgrade tests; safety regression; rollback and resume tests; HMI and notice review | Test reports, V&V confirmation, safety impact analysis, cybersecurity test evidence, rollback test evidence | R156 7.1.2.5(i), 7.1.3.3; ISO 26262 impact analysis; ISO/SAE 21434 validation | Untested variant; rollback path untested; wrong precondition threshold; missed regression |
| 4. Approve, sign and release | Release decision, type-approval impact confirmation, signature generation, release notes, RXSWIN update if needed, records entry | Signed release, approval record, updated RXSWIN register entry where applicable, release notes | R156 7.1.2, 7.2.1.2.1, 7.2.1.2.2; ISO 24089 package release | Missing type-approval extension; key or certificate problem; incomplete release notes |
| 5. Target vehicles and configure rollout | Select VINs by last known hardware and software configuration; define rollout waves, pause and abort thresholds; confirm compatibility | Target list, compatibility assessment per target, wave plan, monitoring plan | R156 7.1.1 processes (target identification, compatibility), 7.1.1.6-7.1.1.8 of the 00 series; ISO 24089 campaign preparation | Incompatible vehicle targeted; stale inventory; missing market variant; wave too broad |
| 6. Offer, inform and schedule | Notify user through HMI or app; show purpose, criticality including recall, safety or security, changes, expected time, unavailable functions, instructions; request approval or schedule | Notice text, approval record, schedule and consent log | R156 7.2.2.2; 7.1.4.2 of the 00 series (7.1.5.2 in the 01 series) for skilled actions; ISO 24089 7.3.3.1 | Unclear notice; forced install at a bad time; recall-critical update deferred without escalation |
| 7. Download and verify | Offer download over Wi-Fi or cellular; resume after interruption; authenticate package and manifest; check compatibility, dependency and delta base | Download log, verification result, rejection records | R156 7.1.4.1 of the 00 series (7.1.5.1 in the 01 series) for download while driving; 7.2.1.1; ISO 24089 vehicle and package levels | Corruption; certificate or clock error; storage full; silent fallback to full package |
| 8. Stage on targets | Transfer or stream packages to UCMs or flashing adapters; write inactive slot or flash; verify on target; keep the active software running | Per-target staging status, verified image metadata, installed versions | R156 7.2.1.1; AUTOSAR UCM and V-UCM; ISO 24089 vehicle level | Flash write error; interrupted transfer; version conflict; bus timeouts |
| 9. Precondition gate and approval | Evaluate energy including recovery reserve, standstill, park brake, user approval, safety conditions from Vehicle State Manager, blocking vehicle modes | Gate decision record with inputs and timestamp; deferred state with reason | R156 7.2.2.1.2, 7.2.2.1.3, 7.2.2.5; ISO 24089 7.3.4.3, 7.3.4.9 | Precondition evaluated too early; battery threshold too low; approval bypassed by schedule |
| 10. Activate and health-check | Block driving and safety-relevant functions where required; activate in a safe state; reboot or switch slot; run post-activation checks | Activation event, health-check results, user block and release log | R156 7.2.2.1.3, 7.2.2.3; AUTOSAR V-UCM activation state, Classic FOTA safe state | Activation mid-drive; health check missing; one target fails to boot; user confusion |
| 11. Commit or roll back | Mark boot successful, call Finish to commit, or cancel and roll back the consistency set or enter a safe state; report failure | Commit record, rollback record with restored versions, DTC if failed | R156 7.2.2.1.1, 7.2.2.4; AUTOSAR V-UCM rollback rules; ISO 24089 7.3.4.10 | Partial commit; rollback failure (`kRollingBackFailed`); user data not restored |
| 12. Report, close and monitor | Notify user of success or failure and changes; report to backend; update software register and RXSWIN; monitor field failures and security signals; feed lessons into the next campaign | Per-vehicle results, campaign report, register update, monitoring records, post-campaign review | R156 7.1.2.3, 7.2.2.4; R155 7.2.2.4 and 7.4.1; ISO 24089 campaign completion | Missing telemetry; orphaned vehicles; late notice of field regression |

**Release gate checklist (recommended practice).**

- Type-approval impact assessed; RXSWIN updates or approvals requested where needed.
- Safety impact analysis done for any changed ASIL-rated or SOTIF-relevant software.
- Rollback, power-loss and interrupted-update tests passed on every target class and variant.
- Package and manifest signatures verified in the exact production verification path.
- Preconditions and thresholds validated on vehicle (battery age, temperature, charging state).
- Campaign targeting rules tested against mismatched configurations.
- User notice text reviewed; recall, safety and security criticality flagged correctly.
- Support and service readiness confirmed (dealer information, DTC handling, escalation path).

## 3. Campaign and Vehicle State Machines

### 3.1 AUTOSAR V-UCM campaign states

AUTOSAR Adaptive Platform R26-11 defines the V-UCM campaign states `kIdle`, `kSyncing`, `kVehiclePackageTransferring`, `kSoftwarePackage_Transferring`, `kProcessing`, `kActivating`, `kVehicleChecking`, `kCancelling` and `kRollingBackFailed` ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)). On entering `kCancelling`, V-UCM shall roll back activated or verifying Software Clusters and revert processed packages on the participating UCMs; `kRollingBackFailed` indicates that at least one UCM failed to revert changes.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Syncing: campaign start
    Syncing --> VPTransfer: send vehicle package
    VPTransfer --> SWTransfer: vehicle package authenticated
    VPTransfer --> Idle: manifest invalid or signature failed
    SWTransfer --> Processing: packages transferred
    Processing --> Activating: packages processed, approval and safety conditions met
    Activating --> VehicleChecking: activation performed
    VehicleChecking --> Idle: checks pass, campaign finished
    Processing --> Cancelling: error or cancel request
    Activating --> Cancelling: verification failed or cancel request
    VehicleChecking --> Cancelling: vehicle check failed
    Cancelling --> Idle: rollback and revert completed
    Cancelling --> RollbackFailed: one UCM failed to revert
    RollbackFailed --> Idle: service intervention
```

*Diagram is a simplified view. State names in the diagram are readable aliases: VPTransfer = `kVehiclePackageTransferring`, SWTransfer = `kSoftwarePackage_Transferring`, RollbackFailed = `kRollingBackFailed`. Commit happens through the UCM `Finish` call in the vehicle-checking phase.*

### 3.2 Per-vehicle conceptual states

These states are a platform-neutral summary that can be mapped to AUTOSAR V-UCM, Classic FOTA or an OEM agent.

| State | Meaning | Typical next states | Evidence or signal |
|---|---|---|---|
| Offered | Backend has offered a compatible vehicle package; user has not yet approved or scheduled | Downloading, Deferred, Declined | Offer record, user decision log |
| Deferred | Waiting for a schedule, energy, network or vehicle condition | Offered, Downloading, Declined | Deferral reason code (low energy, not parked, blocking mode) |
| Downloading | Packages are transferring; resumable after interruption | Staged, Offered on failure | Byte progress, retry count |
| Staged | Packages verified and written to inactive slot, flash buffer or cache | Gated, Offered on cancellation | Hash and signature result, slot state |
| Gated | Preconditions and approval are being checked or waited on | Installing, Deferred, Cancelled | Gate inputs and timestamps |
| Installing | Target is writing or activating the new software | Verifying, RolledBack, Failed | Per-target transfer and write status |
| Verifying | Post-activation health checks are running | Committed, RolledBack, Failed | Health-check report, DTCs |
| Committed | New software is active and marked successful; boot-success marker set | Closed | Version report, boot-success marker |
| RolledBack | Previous software restored after failure or cancellation | Closed, Failed | Restored versions, rollback record |
| Failed | Update failed and could not complete or roll back automatically | Closed, Service | DTC, error code, escalation flag |

## 4. Multi-ECU Update Coordination in Practice

```mermaid
sequenceDiagram
    autonumber
    participant BE as Backend
    participant VU as V-UCM or OTA master
    participant H as HPC UCM
    participant F as Flashing adapter and Classic ECU
    participant VSM as Vehicle State Manager
    participant DR as Driver HMI
    BE->>VU: Vehicle package offer
    VU->>VU: Authenticate manifest and resolve dependencies
    VU->>VSM: Subscribe to safety conditions
    VU->>DR: Request approval if required
    DR-->>VU: Approval and schedule
    VU->>BE: Pull software packages
    BE-->>VU: Stream packages
    VU->>H: Transfer Software Package via UCM interface
    VU->>F: Transfer package for Classic target
    H->>H: Process and verify in inactive slot
    F->>F: Write inactive partition and verify
    VU->>VSM: Wait for safe conditions
    VSM-->>VU: Vehicle safe state reached
    VU->>H: Activate
    VU->>F: Activate via UDS routine
    H-->>VU: Activation and health result
    F-->>VU: Activation and health result
    alt All targets healthy
        VU->>H: Finish commit
        VU->>F: Finish commit
        VU->>BE: Report success and versions
    else Any target failed
        VU->>H: Rollback and revert packages
        VU->>F: Rollback via UDS routine
        VU->>BE: Report failure and rollback result
    end
```

**Coordination rules.**

- **Define the consistency set first.** List which ECUs and Software Clusters must be compatible after the campaign; R156 requires the SUMS to identify interdependencies of the updated system with other systems (7.1.1 processes). V-UCM checks vehicle package dependencies and can resolve dependencies in V-UCM or in the backend ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- **Install and activate are different steps.** Installation may run in the background during driving (AUTOSAR Classic FOTA writes over several driving cycles while the old software runs; A/B writes the inactive slot); activation requires a safe vehicle state ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf); [AOSP A/B](https://source.android.com/docs/core/ota/ab)).
- **One V-UCM per vehicle.** V-UCM uniqueness is a constraint in the specification; the campaign is serialised through the Vehicle Package and campaign state ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- **Vehicle, not backend, owns the final go/no-go.** The backend decides what is offered; the vehicle decides when it is safe, using live state from the Vehicle State Manager and driver approval when `ApprovalRequired` is set.
- **Rollback covers the set, not only the failing ECU.** V-UCM rolls back activated or verifying Software Clusters and reverts processed packages on all participating UCMs when the campaign enters `kCancelling`; Classic FOTA Master triggers rollback when an error or incompatibility is detected ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf); [AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 5.2.1.4).
- **Commit only after all checks pass.** Report per-target activation, health and versions; update the software register and RXSWIN records before closing the campaign.

| Detection point | Likely state | Automated action | Manual or escalation |
|---|---|---|---|
| Package or manifest invalid at V-UCM | `kVehiclePackageTransferring` or `kSoftwarePackage_Transferring` | Reject with error, stop campaign, keep current software | Fix package or targeting; re-offer |
| Target cannot accept package (version, storage, dependency) | `kSoftwarePackage_Transferring` or `kProcessing` | Cancel campaign; revert processed packages | Review target configuration and package metadata |
| Target write or verify fails during staging | `kProcessing` | Stop processing; keep old slot; retry or cancel | Investigate ECU or bus fault |
| Precondition lost before activation | `kProcessing` or `kActivating` | Wait or cancel; never activate while unsafe | Notify user; reschedule |
| One target fails activation or health check | `kActivating` or `kVehicleChecking` | `kCancelling`; roll back the consistency set; report failure | If `kRollingBackFailed`, enter safe state and arrange service |
| Network loss during download | Downloading | Resume with range request; keep verified chunks | No manual action unless repeated failures |
| User cancels before activation | Staged or Gated | Invalidate staged partitions; report cancelled | Re-offer later |

## 5. Preconditions, Power and User Experience

| Condition to verify before execution | Likely owner | Typical pass criterion | Source | Test evidence |
|---|---|---|---|---|
| Vehicle at standstill, parked, engine off, park brake applied for activation | Vehicle State Manager, brake and stability system, BCM, engine management | Safe state signals stable long enough to finish activation | R156 7.2.2.1.3, 7.2.2.5; AUTOSAR CP FOTA safe-state example | Vehicle test on flat and slope; signal-loss test |
| Energy sufficient for full update including recovery | 12 V battery sensor and battery management, BMS, DC/DC converter | State of charge and health above calibrated thresholds; recovery reserve held | R156 7.2.2.1.2; Tesla 10% energy example and 12 V battery note | Low-battery test; battery-age and cold-temperature test |
| No blocking vehicle mode (charging pause, climate-hold, pet or camp mode) | BMS, OBC, climate and body functions | Blocking modes cleared or update deferred | Vendor practice (Tesla manual) | Mode-conflict test |
| User informed and approval or schedule recorded when required | HMI, mobile app | Required content displayed; approval stored with timestamp | R156 7.2.2.2; V-UCM driver notification and approval | HMI review; notice-content test |
| Post-update skilled action available | HMI, service process | Skilled person present or in control before update proceeds | R156 7.1.4.2 of the 00 series (7.1.5.2 in the 01 series) | Process audit; update blocked when no skilled person |
| Target compatibility and dependencies confirmed | Backend, V-UCM, UCM | Version and dependency rules satisfied | R156 7.1.1 processes; V-UCM dependency check | Negative tests with mismatched versions |
| Network and staging capacity | Connectivity, OTA master | Enough space and a network profile allowed by policy | R156 7.2.2.5; OEM practice | Storage-full test; handover test |

**Power budget method (engineering practice).**

1. Estimate the worst-case energy for download (if not done while driving or charging), verification, staging writes, activation, post-activation checks and a recovery reserve.
2. Gate installation and activation on measured energy, not only on voltage; a degraded 12 V battery can fail later in the process even if voltage looks acceptable at the start (the Tesla service bulletin shows 12 V battery health gating updates as a real field condition: [NHTSA SB-20-00-001](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172384-9999.pdf)).
3. During the update, hold the keep-awake state and inhibit sleep for the maximum duration declared in the Vehicle Package; abort cleanly before a destructive step if energy drops below the reserve.
4. Make thresholds calibratable and validate them over battery age, temperature and HV state of charge. Thresholds not taken from a public source are engineering assumptions and must be labelled as such in requirements.

**User journey checklist.**

- Before execution: purpose and criticality (recall, safety, security), changes, expected duration, functions unavailable during execution, instructions (R156 7.2.2.2).
- Scheduling: allow the user to choose a time or defer; update that needs a reboot can be scheduled overnight (Ford Power-Up) and Tesla's scheduled automatic install runs at 2 a.m. at Home above 10% energy ([Ford Media Center](https://media.ford.com/content/fordmedia/feu/de/de/news/2021/05/140/_ford-power-up_--over-the-air-updates-fuer-die-kontinuierliche-a.html); [Tesla Model 3 Owner's Manual](https://www.tesla.com/ownersmanual/model3/en_us/GUID-A5A60CB3-7659-4B08-B2FD-AFD12C2D6EE1.html)).
- During execution: show progress; warn that the vehicle cannot be driven or charged where applicable (Tesla stops charging during installation: [Tesla Software Updates](https://www.tesla.com/support/software-updates)).
- After execution: report success or failure and the changes, and update the manual reference if applicable (R156 7.2.2.4).

## 6. Rollback, Recovery and Failure Handling

R156 7.2.2.1.1 requires the vehicle to be able to restore systems to their previous version after a failed or interrupted update or to be placed into a safe state. The mechanisms differ by platform but must cover the same failure classes.

| Failure class | Detection | Recovery mechanism | Platform mapping | Residual risk |
|---|---|---|---|---|
| Download interrupted | Missing chunks or checksum mismatch | Resume transfer; re-verify complete package | OTA master downloader; V-UCM transfer handling | Update delayed |
| Corrupt or tampered package | Signature or hash mismatch | Discard package, log security event, keep current software | V-UCM `kAuthenticationFailed` or `kPackageInconsistent`; bootloader CRC or signature check | Possible key compromise must be handled by CSMS |
| Energy lost before destructive step | Battery state below reserve | Defer or abort before write; keep active slot | Precondition gate; Vehicle State Manager | Negative user experience |
| Power loss during flash or slot write | Bootloader or slot state shows incomplete update | Resume transfer or re-flash; old slot remains bootable | Classic FOTA resume; Vector bootloader can be restarted; A/B fallback | Vehicle unavailable until recovery completes |
| New slot fails to boot or verify | Bootloader retry count exhausted or dm-verity failure | Boot previous slot; mark new slot failed | A/B slot switch; AOSP `update_verifier` marks success only after verification | User must be notified; repeated failures need service |
| Post-activation health check fails | Self-test, DTC, V-UCM vehicle check | Roll back the consistency set; revert processed packages | V-UCM `kCancelling` with `Rollback()` and `RevertProcessedSwPackages()` | Mixed versions during rollback; may need workshop |
| Rollback fails on one UCM | `kRollingBackFailed` or bootloader rollback error | Stop campaign, place vehicle in safe state per R156, escalate | V-UCM `kRollingBackFailed`; master-triggered rollback in Classic FOTA | Vehicle may remain on some new and some old software until serviced |
| Defect found after commit | Field monitoring, DTC, customer report | Halt campaign; issue forward-fix campaign or coverage plan; consider rollback only if safety and anti-rollback rules allow | Backend campaign control; security update path per R155 | Fleet exposure until fix reaches vehicles |

**Policy points.**

- **Pre-commit rollback is not the same as post-commit downgrade.** Before commit, rollback means restoring the previous image or slot. After commit, sending older software is a new update that must pass authenticity, compatibility and anti-rollback rules; AOSP verified boot records the most recent version and refuses to boot lower versions without an authorised path ([AOSP Verify boot](https://source.android.com/docs/security/features/verifiedboot/verified-boot)). The security policy must define the authorised recovery mechanism for safety rollback and make it consistent with the TARA.
- **Rollback restores data too where claimed.** AUTOSAR CP FOTA requires ECU and user data to be restored so that, after rollback, software and user data match the pre-update state ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 5.2.1.4).
- **A failed campaign is a first-class outcome.** Record rollback reason, versions before and after, affected VINs and remediation; this is SUMS evidence and feeds the next campaign. Under R155, cyber threats requiring manufacturer response must be mitigated within a reasonable timeframe (R155 7.2.2.3) ([EUR-Lex R155](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng)).

## 7. Roles and Evidence

Recommended RACI-style split (organisational practice, not a standard prescription).

| Activity | SUMS and type-approval owner | OTA platform and release | Cybersecurity (CSMS) | ECU engineering and suppliers | Service and dealer | Vehicle user |
|---|---|---|---|---|---|---|
| Campaign scope and type-approval impact | Accountable | Consulted | Consulted | Consulted | Informed | - |
| Package build, manifest and signing | Consulted | Accountable | Consulted (key management) | Responsible for ECU image | - | - |
| Safety and security validation | Consulted | Responsible | Responsible for security testing | Responsible for ECU tests | - | - |
| Target selection and rollout waves | Consulted | Accountable | Consulted | - | Informed | - |
| User notice, approval and scheduling | Consulted | Accountable | - | - | Informed | Responsible for consent or deferral |
| Precondition gate and activation | Informed | Accountable | - | Consulted (safe state design) | - | Informed |
| Rollback and incident handling | Informed | Responsible | Responsible for security incidents | Consulted | Responsible | Informed |
| Campaign evidence and reporting | Accountable | Responsible | Consulted | - | Informed | - |

## 8. Metrics and Continuous Improvement

Track metrics per campaign and per vehicle class; thresholds for pausing a campaign are OEM decisions and should be calibrated from pilot waves and field data (thresholds not cited from a source are engineering assumptions).

| Metric | Definition | Use |
|---|---|---|
| Offer to install conversion | Vehicles that install after being offered | Detect unclear notice, bad scheduling or user friction |
| Download success and resume rate | Completed downloads divided by started downloads, with resume counts | Network policy, package size and delta strategy |
| Staging success rate | Targets that verify a staged image on the first attempt | Flash layout, bus capacity and package quality |
| Activation and commit rate | Campaigns that reach commit divided by those that enter activation | Health-check quality and precondition accuracy |
| Rollback rate and rollback failure count | Campaigns rolled back, and rollbacks that could not be completed | Safety of the update mechanism; `kRollingBackFailed` events |
| Precondition deferral reasons | Counts by reason (energy, parked, blocking mode, approval) | Threshold calibration and user experience |
| Campaign reach | Targeted vehicles that reached a final state | Detection of orphaned or offline vehicles |
| Time from security disclosure to fleet coverage | Days from vulnerability report to a defined fleet coverage level | R155 mitigation within a reasonable timeframe (R155 7.2.2.3); annual reporting input (R155 7.4.1) |
| Field regression rate | Updates followed by a fix or rollback within a defined window | Release quality and validation coverage |

**Learning loop.** After each campaign or wave: compare actual duration and energy use with the Vehicle Package estimates, review deferred and failed cases, feed DTC and telemetry into the next release gate, and record the outcome as SUMS and CSMS evidence. ISO 24089 campaign records and R156 7.1.2 records both need the campaign result, not only the package.

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| R156 requires the vehicle to restore the previous version or enter a safe state after a failed or interrupted update, and to ensure sufficient power including recovery | [EUR-Lex R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), 7.2.2.1.1, 7.2.2.1.2 | accessed 2026-12-25 |
| Safe execution must be demonstrated for safety-affecting updates; where execution while driving may be unsafe the vehicle must not be drivable and safety functions must be unavailable | [EUR-Lex R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), 7.2.2.1.3, 7.2.2.3 | accessed 2026-12-25 |
| UNECE guidance maps R156 7.2.2.1.1 to ISO 24089 7.3.4.10, 7.2.2.1.2 to 7.3.4.3, 7.2.2.1.3 to 7.3.4.9 and 7.2.2.2 to 7.3.3.1; standards referenced are examples, not mandatory | [ECE/TRANS/WP.29/2026/46](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf), 2.1 and mapping table | accessed 2026-12-25 |
| ISO 24089:2023 addresses organisational and project level, including infrastructure, vehicle, software update package and software update campaign with preparation, execution and completion | [TÜV SÜD](https://www.tuvsud.com/en/knowledge-hub/technical-updates/automotive-essentials/an-interview-with-christa-budke-about-the-new-standard-iso-24089); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | accessed 2026-12-25 |
| AUTOSAR V-UCM R26-11 states include `kIdle`, `kSyncing`, `kVehiclePackageTransferring`, `kSoftwarePackage_Transferring`, `kProcessing`, `kActivating`, `kVehicleChecking`, `kCancelling`, `kRollingBackFailed`; on `kCancelling` it rolls back activated or verifying Software Clusters and reverts processed packages | [AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) | accessed 2026-12-25 |
| V-UCM checks dependencies, subscribes to vehicle safety state and waits for driver approval when required; it reports updated Software Cluster information to the backend after the campaign | [AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) | accessed 2026-12-25 |
| AUTOSAR Classic FOTA installs in the background during driving, activates only in a vehicle safe state, and restores ECU and user data on rollback; the FOTA Master sits in the Adaptive Platform | [AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 1, 2.2, 5.2.1.4 | accessed 2026-12-25 |
| AOSP A/B marks a slot successful only after the post-reboot integrity check; virtual A/B merges after a successful boot and rolls back if the new OS fails to boot | [AOSP A/B](https://source.android.com/docs/core/ota/ab); [AOSP virtual A/B](https://source.android.com/docs/core/ota/virtual_ab) | accessed 2026-12-25 |
| Tesla requires the vehicle to be parked during installation, runs scheduled auto-install at 2 a.m. at Home above 10% energy, and a Tesla service bulletin lists at least 10% state of charge and a healthy 12 V battery as prerequisites | [Tesla Software Updates](https://www.tesla.com/support/software-updates); [Tesla Model 3 Owner's Manual](https://www.tesla.com/ownersmanual/model3/en_us/GUID-A5A60CB3-7659-4B08-B2FD-AFD12C2D6EE1.html); [NHTSA SB-20-00-001](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172384-9999.pdf) | accessed 2026-12-25 |
| R155 requires cyber threats that need a manufacturer response to be mitigated within a reasonable timeframe and requires at least annual reporting of monitoring outcomes | [EUR-Lex R155](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), 7.2.2.3, 7.4.1 | accessed 2026-12-25 |
| R156 01 series entered into force on 4 June 2026 and adds RXSWIN assignment and update-gating requirements with transition dates in 2028 and 2030 | [C.N.237.2026](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf); [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) | accessed 2026-12-25 |

## References

1. EUR-Lex, "UN Regulation No 156 - Uniform provisions concerning the approval of vehicles with regards to software update and software update management system [2021/388]" - <https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng> (accessed 2026-12-25)
2. UNECE, "UN Regulation No. 156 - Software update and software update management system" - <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> (accessed 2026-12-25)
3. UNECE, "Proposal for a new 01 series of amendments to UN Regulation No. 156", ECE/TRANS/WP.29/2025/142 - <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> (accessed 2026-12-25)
4. United Nations Treaty Collection, depositary notification C.N.237.2026, 12 June 2026 - <https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf> (accessed 2026-12-25)
5. UNECE, "Proposal for amendments to the Interpretation Document for UN Regulation No. 156", ECE/TRANS/WP.29/2026/46, 15 April 2026 - <https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf> (accessed 2026-12-25)
6. EUR-Lex, "UN Regulation No 155 - ... [2025/5]", Supplement 3, in force 10 January 2025 - <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> (accessed 2026-12-25)
7. ISO, "ISO 24089:2023 Road vehicles - Software update engineering" - <https://www.iso.org/standard/77796.html> (accessed 2026-12-25)
8. ISO, "ISO 24089:2023/Amd 1:2024" - <https://www.iso.org/standard/87522.html> (accessed 2026-12-25)
9. TÜV SÜD, "ISO 24089 explained: interview with Christa Budke" - <https://www.tuvsud.com/en/knowledge-hub/technical-updates/automotive-essentials/an-interview-with-christa-budke-about-the-new-standard-iso-24089> (accessed 2026-12-25)
10. ISO, "ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering" - <https://www.iso.org/standard/70918.html> (accessed 2026-12-25)
11. ISO, "ISO 26262-1:2018 Road vehicles - Functional safety - Part 1: Vocabulary" - <https://www.iso.org/standard/68383.html> (accessed 2026-12-25)
12. AUTOSAR, "Specification of Vehicle Update and Configuration Management", AUTOSAR AP R26-11 (UID 1090) - <https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf> (accessed 2026-12-25)
13. AUTOSAR, "Requirements on Update and Configuration Management", AUTOSAR AP R26-11 (UID 887) - <https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf> (accessed 2026-12-25)
14. AUTOSAR, "Explanation of Firmware Over-The-Air", AUTOSAR CP R25-11 (Document ID 945) - <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf> (accessed 2026-12-25)
15. Vector, "Flash Bootloader - Product Information" - <https://cdn.vector.com/cms/content/products/Flash_Bootloader/Docs/FlashBootloader_ProductInformation_EN.pdf> (accessed 2026-12-25)
16. Android Open Source Project, "A/B (seamless) system updates" - <https://source.android.com/docs/core/ota/ab> (accessed 2026-12-25)
17. Android Open Source Project, "Virtual A/B updates" - <https://source.android.com/docs/core/ota/virtual_ab> (accessed 2026-12-25)
18. Android Open Source Project, "Verify boot - Rollback protection" - <https://source.android.com/docs/security/features/verifiedboot/verified-boot> (accessed 2026-12-25)
19. Tesla, "Software Updates" support page - <https://www.tesla.com/support/software-updates> (accessed 2026-12-25)
20. Tesla, "Model 3 Owner's Manual - Software Updates" - <https://www.tesla.com/ownersmanual/model3/en_us/GUID-A5A60CB3-7659-4B08-B2FD-AFD12C2D6EE1.html> (accessed 2026-12-25)
21. NHTSA, Tesla Service Bulletin SB-20-00-001, February 2020 - <https://static.nhtsa.gov/odi/tsbs/2020/MC-10172384-9999.pdf> (accessed 2026-12-25)
22. BMW Group, "Upgrades for half a million BMW vehicles - quick and easy to install, like on a smartphone", 8 May 2020 - <https://www.bmwgroup.com/en/news/general/2020/upgrades.html> (accessed 2026-12-25)
23. BMW Group, "BMW Group Innovation Workshop at IAA Mobility 2021", 7 September 2021 - <https://newsroom.bmwgroup.com/global/bmw-group-innovations-from-bmw-idrive-to-the-new-driving-simulation-centre/> (accessed 2026-12-25)
24. Ford Media Center, "Ford Power-Up: Over-the-air updates for continuous improvement", 14 May 2021 - <https://media.ford.com/content/fordmedia/feu/de/de/news/2021/05/140/_ford-power-up_--over-the-air-updates-fuer-die-kontinuierliche-a.html> (accessed 2026-12-25)
25. Volkswagen Newsroom, "Cloud-based and with swarm intelligence: new software generation 3.0 ...", 21 March 2022 - <https://www.volkswagen-newsroom.com/en/press-releases/cloud-based-and-with-swarm-intelligence-new-software-generation-30-with-additional-innovative-boost-for-the-id-family-7813> (accessed 2026-12-25)
