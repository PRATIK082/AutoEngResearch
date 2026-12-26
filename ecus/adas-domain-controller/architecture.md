# ECU-ADAS-DC Architecture

**ECU ID:** ECU-ADAS-DC  
**Scope:** Hardware/software architecture, mixed-criticality partitioning, safety/ASIL decomposition, sensor fusion and perception pipeline, network/FFI architecture, timing budgets and V-model trace.  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

This page elaborates the architecture summarised in [README.md](README.md). The operating modes, power budget and degradation concept are in [working-concept.md](working-concept.md); the requirement-to-test trace is in [requirements-trace.md](requirements-trace.md); the four software components are documented in [SWC-ADAS-PERCEPT](swcs/SWC-ADAS-PERCEPT.md), [SWC-ADAS-PLAN](swcs/SWC-ADAS-PLAN.md), [SWC-ADAS-VIF](swcs/SWC-ADAS-VIF.md) and [SWC-ADAS-DMS](swcs/SWC-ADAS-DMS.md). All numeric budgets are *(illustrative)* engineering assumptions, not sourced requirements; all ASIL allocations are illustrative pending the vehicle HARA.

## 1. Architecture Overview and Drivers

ECU-ADAS-DC is a **mixed-criticality** ADAS/AD domain controller. Three architectural drivers shape every decision:

1. **High-throughput perception and planning** need CPU, GPU, NPU and ISP resources on a high-performance SoC ([ADAS domain README](../../book/02-domains/adas/README.md) section 4). The SoC runs a rich POSIX environment (Adaptive AUTOSAR on QNX/certified POSIX) plus a QM Linux environment for logging, visualization and tooling.
2. **Deterministic, independently supervised actuation authority** must not depend on the rich SoC. An independent safety island MCU (lockstep, own clock/reset/power, AUTOSAR Classic Platform) hosts the vehicle interface, actuator firewall, request approval and fallback/MRM path. This follows the common pattern of an ASIL-D safety island/MCU supervising a higher-performance ADAS SoC (TI Jacinto 7, NXP safety processor, Qualcomm Ride Flex safety island, NVIDIA DRIVE Functional Safety Island; see references).
3. **Freedom from interference and security** must be demonstrated across partitions, guests, networks and update paths. A hypervisor isolates safety and QM VMs; the safety island and VIF firewall isolate the vehicle buses from the compute SoC; ISO 26262-9 coexistence/DFA and ISO/SAE 21434 cybersecurity engineering provide the argument structure ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25).

**Reference architecture split (illustrative).**

| Layer | Component | Runtime / technology | Owns |
|---|---|---|---|
| High-performance compute | Compute SoC | CPU clusters, GPU, NPU/AI accelerators, ISP, LPDDR, flash, HSM | Adaptive AUTOSAR applications SWC-ADAS-PERCEPT, SWC-ADAS-PLAN, SWC-ADAS-DMS; QM Linux VM |
| Partitioning | Hypervisor | Type 1 automotive hypervisor (for example QNX Hypervisor for Safety or vendor safety hypervisor; illustrative) | Spatial/temporal isolation, virtual devices, controlled inter-VM channels |
| Safety supervision and vehicle interface | Safety island MCU | Lockstep MCU + AUTOSAR Classic Platform + watchdog/PMIC + CAN FD/Ethernet PHY | Independent safety monitor, release token/fallback/MRM, SWC-ADAS-VIF, watchdog/PMIC supervision, FFI firewall |
| Security | HSM / secure element | Hardware root of trust, key storage, crypto, secure boot | Boot chain, update verification, SecOC/MAC/TLS keys, debug lock |
| Vehicle networks | Ethernet backbone + CAN FD | 1000BASE-T1/multi-GB Ethernet (SOME/IP, DDS, DoIP, gPTP), CAN FD (ISO 11898-1/2) | Sensor/backbone services, chassis/VCU/BCM signals, diagnostics |

## 2. Hardware and Mixed-Criticality Block Diagram

```mermaid
flowchart TD
    subgraph EXT["Sensors and vehicle network"]
        CAM["Cameras and DMS IR camera"]
        RAD["Radar ECUs"]
        LID["LiDAR sensors"]
        USS["Ultrasonic via parking ECU"]
        CAN["Chassis VCU BCM - CAN FD"]
        ETH["Gateway and backbone - Gigabit Ethernet"]
    end

    subgraph ECU["ECU-ADAS-DC"]
        subgraph SOC["Compute SoC - CPU GPU NPU ISP"]
            HSM["HSM - secure boot and crypto"]
            HV["Hypervisor - spatial and temporal isolation"]
            subgraph VM1["Safety VM - QNX or certified POSIX"]
                AP["Adaptive AUTOSAR runtime"]
                PER["SWC-ADAS-PERCEPT"]
                PLAN["SWC-ADAS-PLAN"]
                DMS["SWC-ADAS-DMS"]
                AP --> PER
                AP --> PLAN
                AP --> DMS
            end
            subgraph VM2["Rich VM - Linux QM"]
                QM["Logging visualization OTA staging"]
            end
            HV --> VM1
            HV --> VM2
        end
        subgraph ISL["Safety island MCU - lockstep - AUTOSAR Classic"]
            MON["Independent safety monitor and fallback"]
            VIF["SWC-ADAS-VIF"]
            WD["Watchdog and PMIC supervision"]
            MON --> VIF
            WD -.-> MON
        end
        PHY["Sensor deserialisers and CAN FD Ethernet PHYs"]
    end

    CAM --> PHY
    RAD --> PHY
    LID --> PHY
    USS --> PHY
    PHY --> PER
    PHY --> DMS
    CAN <--> PHY
    ETH <--> PHY
    PHY <--> VIF
    PLAN -->|"MotionRequest"| MON
    MON -->|"approved request"| VIF
    PER -->|"FusedEnvironmentModel"| PLAN
    DMS -->|"DriverState"| PLAN
    VIF -->|"VehicleStatusFeedback"| PLAN
```

**Hardware notes (illustrative).**

- **Compute SoC:** heterogeneous CPU clusters, GPU and NPU/AI accelerators, image signal processor, LPDDR5/5X class memory and flash. AI compute figures are vendor- and precision-dependent and are not comparable benchmarks (see vendor examples in [README.md](README.md) and [ADAS domain README](../../book/02-domains/adas/README.md) section 4). The NPU/GPU is assigned to the Safety VM under hypervisor partitioning so ML inference for perception/DMS is within the ASIL-scoped VM; QM Linux workloads cannot DMA into its buffers.
- **Safety island MCU:** lockstep CPU cores, own SRAM, timers, watchdog, error pins, CAN FD controllers and Ethernet MAC (or link to vehicle Ethernet switch), PMIC supervision and independent clock/reset/power. The safety island must be able to withdraw actuation approval, command safe defaults and run the fallback/MRM sequence even if the SoC, hypervisor or Safety VM hangs. Vendor examples (TI Jacinto 7 MCU island ASIL D, NXP safety processor as ASIL D redundant evaluator, Qualcomm Ride Flex ASIL-D safety island, NVIDIA DRIVE FSI) show the pattern; their claims do not replace the item-level safety case.
- **HSM:** secure boot, key storage, crypto accelerators, secure debug lock and update signature verification. AUTOSAR describes HSMs (often EVITA-based) as the industry baseline for robust automotive cybersecurity ([AUTOSAR Security Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-25). Exact HSM choice is a silicon/OEM sourcing decision.
- **Interfaces:** camera serial links (GMSL/coax or MIPI CSI-2) with deserialisers; DMS private camera + IR LED driver; radar via CAN FD or Ethernet; LiDAR via 1000BASE-T1; ultrasonic via parking ECU; CAN FD transceivers to chassis/VCU/BCM; Automotive Ethernet PHY/switch to gateway/backbone; all sensor and vehicle-bus access physically terminates on interfaces supervised by the safety island/VIF firewall. MIPI CSI-2 and CAN FD physical/data-link standards are referenced in [README.md](README.md) section 10.
- **Power and thermal:** KL30 permanent + KL15/wake inputs, PMIC/SBC with voltage monitoring, external watchdog and error pin between safety island and SoC; active power 15-45 W (illustrative) with thermal throttling that sheds QM workloads first. See [working-concept.md](working-concept.md).

## 3. Software Partitioning and Runtime View

### 3.1 Partitioning and deployment

| Partition / node | OS / runtime | SWCs and platform services | Safety allocation (illustrative) | Isolation boundary |
|---|---|---|---|---|
| Safety VM (compute SoC) | QNX OS for Safety or safety-certified POSIX OS + Adaptive AUTOSAR (illustrative) | SWC-ADAS-PERCEPT, SWC-ADAS-PLAN, SWC-ADAS-DMS; Adaptive Execution Management, State Management, PHM, Time Synchronization, Diagnostic Management, IAM, logging | ASIL B perception/DMS, ASIL D planning/monitor handshake (decomposed) | Hypervisor memory/CPU/interrupt/device isolation; no raw vehicle-bus access; only controlled IPC/service channel to safety island; E2E on safety services |
| Rich VM (compute SoC) | Linux (QM) | Logging/visualization, OTA staging client, fleet-data buffering, development/tooling services | QM | Hypervisor isolation; no CAN/Ethernet actuator interface; firewall whitelist and controlled service conduit only; cannot write safety-VM memory or safety buffers |
| Safety island | AUTOSAR Classic Platform on lockstep MCU (illustrative) | SWC-ADAS-VIF, independent safety monitor, release/fallback/MRM sequence, watchdog/PMIC supervision, Classic COM/CanIf/CanTp/Dcm/Dem/NvM/WdgM, E2E, SOME/IP transformer where Ethernet services are consumed | ASIL D (monitor, release, firewall, fallback) / ASIL B(D) decomposition leg | Separate clock/reset/power; no shared writable memory with SoC; controlled IPC/Ethernet channel; hardware watchdog and error pins |
| HSM | Secure element/security subsystem | Secure boot, key management, crypto, debug lock | Security support to the boot chain/safety functions | Hardware-protected key/storage; access controlled by firmware |

**Adaptive AUTOSAR functional clusters used** ([AUTOSAR AP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), accessed 2026-12-25): Communication Management (`ara::com` over SOME/IP/DDS/IPC), Execution Management and State Management (process/function-group lifecycle), Platform Health Management (deadline/supervision checkpoints), Time Synchronization (gPTP/Ethernet time base), Diagnostic Management (UDS/DTC handling), Update and Configuration Management (UCM), Identity and Access Management (IAM), Cryptography, Log and Trace. AUTOSAR notes that Adaptive Platform use does not by itself imply ISO 26262-10 compliance and that the platform is not a complete safe solution; the item-level safety case must combine OS/hypervisor, E2E, PHM, safety island and evidence ([AUTOSAR Safety Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf), accessed 2026-12-25). Deterministic execution requirements were removed from AP Execution Management in R24-11, so timing guarantees must be designed and measured outside the standard requirement set ([book middleware page](../../book/03-platform/middleware/classic-vs-adaptive.md); [AP Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), accessed 2026-12-25).

**Classic AUTOSAR on the safety island.** BSW services: OS, RTE, Com/CanIf/CanTp, Ethernet stack with SOME/IP transformer/SD where needed, E2E Library, WdgM/WdgIf, Dcm/Dem/FiM, NvM, IoHwAb, MCAL; controlled inter-processor communication to the SoC. The safety island keeps running watchdog supervision and safe-default control even when the compute SoC resets.

### 3.2 SWC interactions and service interfaces

| From -> To | Interface | Data / purpose | Cycle / timeout (illustrative) | Integrity |
|---|---|---|---|---|
| PERCEPT -> PLAN | IF-ADAS-PERCEPT-007 / IF-ADAS-PLAN-001 `FusedEnvironmentModel` | Objects, free space, lanes, covariance, confidence, ODD flags | 50 ms / 100 ms | E2E, freshness, sequence counter |
| PERCEPT -> PLAN (and VIF/HMI/diag) | IF-ADAS-PERCEPT-008 / IF-ADAS-PLAN-002 `SensorHealthStatus` | Per-sensor health, degradation level, SOTIF trigger flags | 100 ms / 300 ms | E2E/validity |
| DMS -> PLAN | IF-ADAS-DMS-004 / IF-ADAS-PLAN-003 `DriverState` | Presence, attention, drowsiness, distraction, takeover readiness, validity | 100 ms / 300 ms | E2E, validity, no raw imagery |
| PLAN -> safety-island monitor -> VIF | IF-ADAS-PLAN-006/007/010 / IF-ADAS-VIF-001 `MotionRequest` + handshake | Request ID, accel, steer/curvature, gear/park, validity; heartbeat/approval | 20 ms (request), 10 ms (handshake) / 30-60 ms | E2E + release token/sequence |
| Safety-island monitor -> VIF | IF-ADAS-VIF-002 `SafetyRelease` / `FallbackCommand` | Approved request ID, rejection reason, fallback/MRM mode | 10 ms / 30 ms | Release token/sequence |
| VIF -> PLAN/PERCEPT/monitor/HMI | IF-ADAS-VIF-007 `VehicleStatusFeedback` | Speed, steering angle, gear, door/open, power mode, actuator limits, applied request | 10 ms / 30 ms | E2E |
| VIF -> chassis/powertrain | IF-ADAS-VIF-005 `MotionRequestFrame` | Brake/decel, steering, torque, gear/park request | 20 ms | E2E on CAN FD (SOME/IP path where configured) |
| VIF -> BCM/body | IF-ADAS-VIF-006 `BodyRequest` | Warnings/telltales, hazard-for-MRM, cleaning/heating requests | 20 ms/event | E2E/authentication per body interface |
| PLAN -> HMI via VIF | IF-ADAS-PLAN-008 `FeatureStatus` / `HmiRequest` | Feature state, warning/takeover request, telltale request | 100 ms/event | Validity; HMI renders |
| DMS -> HMI via VIF | IF-ADAS-DMS-005 `DmsWarning` / `DmsStatus` | Drowsiness/distraction/DMS-unavailable warning level | Event/100 ms | Validity |
| VIF -> diagnostics | IF-ADAS-VIF-008 `DiagnosticServicePort` | UDS services over DoIP / ISO-TP | Event | Authentication 0x27/0x29 |
| Platform UCM/persistency -> PERCEPT, PLAN, DMS, VIF | IF-ADAS-PERCEPT-009, IF-ADAS-DMS-007, IF-ADAS-PLAN-011, IF-ADAS-VIF-009 | Signed calibration/model/config/FFI policy and versions | Startup/update | Signature/CRC/version check |

## 4. Safety Architecture and ASIL Decomposition

### 4.1 Scope, standards and assumptions

ISO 26262-3 HARA assigns safety goals/ASILs per hazardous event; ISO 26262-9 covers ASIL decomposition, coexistence and dependent failure analysis; ISO 26262-6 covers software methods/FFI; ISO 21448 addresses SOTIF and ISO/PAS 8800 AI safety ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html), accessed 2026-12-25). There is no standard-mandated ASIL per ADAS feature; the table below is an **illustrative reference allocation** for this ECU, not a HARA result. Public examples in the [ADAS domain README](../../book/02-domains/adas/README.md) show perception commonly developed to QM-ASIL B and decision/actuation paths treated as ASIL D, often with 2 x ASIL B(D) redundancy.

### 4.2 Illustrative safety goals and decomposition

| Safety goal (illustrative) | ASIL | Decomposition option (illustrative) | Elements and safe state |
|---|---|---|---|
| SG-ADAS-01: Avoid unintended longitudinal/lateral motion request or actuation beyond driver intent and vehicle envelope | D | ASIL B(D) + ASIL B(D) -> ASIL D, requiring demonstrated independence and DFA (ISO 26262-9) | **Element A (ASIL B(D)):** planning/request path in SWC-ADAS-PLAN on the compute safety VM, including its local envelope guard and E2E-protected request. **Element B (ASIL B(D)):** independent safety-island monitor + SWC-ADAS-VIF actuator firewall, release token, request plausibility/limit check and safe-default enforcement. **Safe state:** no motion request / zero-safe default; driver retains control; for automated modes, safety-island controlled stop/MRM; independent monitor can block requests if the SoC hangs or misbehaves. |
| SG-ADAS-02: Prevent loss of required AEB deceleration on a confirmed hazard | D | AEB planning leg + independent monitor/VIF actuator path + chassis actuator redundancy (outside ECU scope) | **Elements:** SWC-ADAS-PLAN AEB function (ASIL D or decomposed B(D) leg) + independent monitor/VIF release (B(D) leg); chassis ESC/brake-by-wire provides the redundant actuator path where fitted. **Safe state:** preserve a bounded braking request within chassis capability; if the path is unavailable, warn driver, store DTC and follow the vehicle functional safety concept; never emit unapproved or stale braking commands. |
| SG-ADAS-03: Prevent false driver-attentive state or loss of driver warning when DMS is degraded/unavailable | B (may rise if DMS gates L3 takeover) | DMS classification/validity/fallback (B) + warning path via VIF/HMI (B/QM per signal) + PLAN restriction/escalation | **Elements:** SWC-ADAS-DMS confidence/validity/fallback + SWC-ADAS-PLAN ODD/driver-state supervision. **Safe state:** `DriverState` unknown/unavailable; DMS-unavailable warning; PLAN restricts L2 or escalates takeover/MRM for automated driving. |
| SG-ADAS-04: Prevent stale/misleading perception output from reaching planning | B | PERCEPT ASIL B output/health path + PLAN input validity check + safety-island limits | **Elements:** SWC-ADAS-PERCEPT validity/health/E2E + SWC-ADAS-PLAN timeout/E2E check. **Safe state:** model invalid/unavailable; feature restriction/withdrawal; DTC; driver informed. |

**Decomposition rules and caveats (illustrative, not a compliance claim).**

- **Independence is the precondition.** The ASIL B(D)+B(D) decomposition of SG-ADAS-01 is valid only if the two elements are sufficiently independent: separate clock/reset/power domains (safety island vs SoC), no shared writable memory bypassing the controlled request/release interface, no common-cause failure through shared sensors/software libraries/power supply without analysis, independent timing supervision and watchdog, and a documented dependent failure analysis (DFA) per ISO 26262-9. If independence cannot be demonstrated, the elements must inherit a higher ASIL or the architecture must change. The illustrative decomposition must be replaced by the vehicle HARA/functional safety concept and confirmed with the safety assessor.
- **Perception ASIL vs SOTIF.** Raising ASIL does not solve functional insufficiency. Perception/DMS performance limits (fog, low sun, spray, occlusion, phantom targets, diverse drivers, out-of-distribution objects) are SOTIF/AI-safety concerns under ISO 21448 and ISO/PAS 8800, mitigated through cross-modality plausibility, health/degradation flags, ODD restriction, validation and field monitoring; ISO 26262 addresses faults (random hardware, systematic software/violations). The safety case needs both arguments and cybersecurity (ISO/SAE 21434).
- **DMS for L3.** If DMS output is used to decide takeover readiness or driver availability for L3, the ASIL and independence requirements can exceed ASIL B. Whether DMS can be a single point of failure or needs redundant indirect sensing is an open question (see [README.md](README.md) section 9 and the [ADAS domain README](../../book/02-domains/adas/README.md) section 9).
- **AUTOSAR/vendor evidence.** AUTOSAR Adaptive is not a complete safe solution by itself ([AUTOSAR Safety Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf)); QNX/Qualcomm/TI/NXP certification or safety-island claims are vendor statements about elements, not a safety case for this ECU. The integrator must produce the item safety case with OS/hypervisor/SoC safety manuals, FFI evidence, E2E coverage analysis and verification results.

### 4.3 Freedom from interference (FFI) and coexistence

- **Spatial isolation:** hypervisor stage-2 memory partitioning and IOMMU/SMMU assign memory, GPU/NPU queues and devices only to the owning VM; the Safety VM and Rich VM cannot read/write each other's memory or DMA buffers. Safety-island SRAM/registers are physically separate.
- **Temporal isolation:** CPU cores/partitions and accelerator scheduling are budgeted so QM Linux workloads cannot starve Safety VM perception/planning deadlines; PHM supervises checkpoints/deadlines; the safety island supervises SoC liveness via heartbeat and watchdog. Thermal throttling sheds QM workloads before safety functions ([working-concept.md](working-concept.md)).
- **Communication isolation:** the only accepted SoC->safety-island safety path is the controlled `MotionRequest` service with E2E and matching `SafetyRelease`; all other cross-domain traffic is whitelisted, rate-limited and logged by the VIF firewall. The Linux VM has no CAN/Ethernet actuator interface mapping.
- **Information exchange:** double-buffered snapshots with sequence counters and E2E; no unsynchronised shared-memory channels; IPC/service serialization with length/range validation; consumers treat missing/stale/invalid data as invalid and apply safe defaults.
- **Evidence:** ISO 26262-6/9 coexistence and FFI analysis, resource-starvation/memory-corruption fault injection, hypervisor configuration review, WCET/jitter measurements under QM load, and DFA for shared resources (power supply, clock, temperature, network). The repository's [hypervisor and mixed-criticality page](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md) provides background; general safety-island architecture discussion is in [arXiv:2307.11940](https://arxiv.org/abs/2307.11940) (accessed 2026-12-25).

## 5. Perception Pipeline and Sensor Fusion

### 5.1 Sensor fusion block diagram

```mermaid
flowchart LR
    CAM["Camera frames"] --> CAMD["Camera detection and classification"]
    RAD["Radar detections"] --> RADD["Radar range velocity and angle"]
    LID["LiDAR point clouds"] --> LIDD["LiDAR 3D detection and free space"]
    USS["Ultrasonic ranges"] --> USSD["Close-range obstacle detection"]
    TS["gPTP time base and timestamp alignment"] --> CAMD
    TS --> RADD
    TS --> LIDD
    TS --> USSD
    EGO["Ego-motion from VIF"] --> ASSOC
    CAMD --> ASSOC["Track association and gating"]
    RADD --> ASSOC
    LIDD --> ASSOC
    USSD --> ASSOC
    ASSOC --> KAL["Kalman filter track update - illustrative"]
    KAL --> TM["Track management confirm coast delete"]
    TM --> PLAUS["Cross-modality plausibility and health gating"]
    HLT["Sensor health calibration and SOTIF monitor"] --> PLAUS
    PLAUS --> OUT["FusedEnvironmentModel objects free space lanes covariance ODD flags"]
    TM --> PRED["Track prediction"] --> ASSOC
```

**Fusion concept (illustrative).** Camera detections provide classification, lane/road geometry and lateral position; radar provides range and radial velocity; LiDAR provides 3D geometry and free space; ultrasonic provides close-range occupancy for parking. Each sample carries a capture timestamp aligned to the controller gPTP time base (IEEE 802.1AS / AUTOSAR Time Synchronization, [IEEE 802.1AS](https://standards.ieee.org/ieee/802.1AS/7104/), [AUTOSAR Time Sync PRS](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf), accessed 2026-12-25). Ego-motion from SWC-ADAS-VIF compensates for vehicle motion. A Kalman-filter tracker (constant-velocity or constant-acceleration, illustrative) predicts and updates tracks; the algorithm family, sensor set and tuning are OEM-specific and must be validated for the ODD ([Kalman filter overview](https://en.wikipedia.org/wiki/Kalman_filter), accessed 2026-12-25). Cross-modality plausibility gates confirmed tracks; unsupported single-modality hypotheses stay low-confidence or are rejected, which is a SOTIF and anti-spoofing control ([ISO 21448:2022](https://www.iso.org/standard/77490.html), [Phantom of the ADAS](https://dl.acm.org/doi/10.1145/3372297.3423359), accessed 2026-12-25). A sensor health/SOTIF monitor tracks blockage, glare, occlusion, calibration validity and time-sync quality and drives the degradation state in SWC-ADAS-PERCEPT.

**Health and degradation (illustrative levels).**

| Degradation level | Example condition | Fused output | Planning effect (via SWC-ADAS-PLAN) |
|---|---|---|---|
| Nominal | All required modalities healthy; time sync valid; calibration valid | Full model, nominal confidence/ODD | Normal feature operation |
| Reduced | One modality degraded/blocked (for example camera glare, radar dirty) but depth/velocity still corroborated | Model with reduced confidence, affected-sensor mask, reduced ODD | Restrict speed/availability or require driver supervision; warn driver |
| No-depth / minimal | LiDAR and radar lost; camera-only or close-range only | Low-confidence/limited model or invalid for functions requiring depth | Withdraw long-range functions; parking-only if close-range valid; takeover |
| Blind / Fault | No usable modality or time sync lost beyond timeout | Model invalid; no valid output | Feature withdrawn; safety-island fallback/MRM per automation level; DTC |

### 5.2 Perception pipeline sequence diagram

```mermaid
sequenceDiagram
    autonumber
    participant S as Sensors and deserialisers
    participant T as Time sync gPTP
    participant P as SWC-ADAS-PERCEPT
    participant H as Sensor health
    participant PL as SWC-ADAS-PLAN
    participant M as Safety island monitor
    participant V as SWC-ADAS-VIF
    S->>T: Frames and detections with device timestamps
    T->>P: Aligned samples and time quality
    P->>P: Ingest validate E2E and freshness
    P->>P: Detect track fuse and evaluate plausibility
    P->>H: Sensor validity quality and anomaly indicators
    H->>P: Health score and degradation level
    P->>PL: FusedEnvironmentModel with covariance and ODD flags
    P->>PL: SensorHealthStatus and SOTIF trigger flags
    PL->>PL: Generate trajectory and check envelope
    PL->>M: MotionRequest and heartbeat
    M->>M: Independent plausibility and limit check
    M->>V: SafetyRelease and approved request
    V->>V: Arbitrate firewall and E2E framing
    V->>PL: VehicleStatusFeedback
```

The end-to-end budget from sensor exposure to actuator request is illustrative 150 ms, split across sensor/transport, perception/fusion, planning/safety check, VIF/network and chassis actuator response (section 7). Each stage has bounded buffers and explicit timeout/staleness checks; no stage silently waits for a missing source.

## 6. Network, Vehicle Interface and Gateway/FFI

```mermaid
flowchart LR
    subgraph SAFE["Safety island - trusted boundary"]
        MON["Independent safety monitor"]
        VIF["SWC-ADAS-VIF"]
        POL["Signed FFI policy"]
    end
    subgraph COMP["Compute SoC VMs"]
        SVM["Safety VM - PERCEPT PLAN DMS"]
        LVM["Linux QM VM"]
    end
    subgraph VEH["Vehicle buses"]
        CAN["CAN FD - chassis VCU BCM"]
        ETH["Ethernet - gateway HMI diagnostics"]
    end
    SVM -->|"MotionRequest with E2E"| MON
    MON -->|"SafetyRelease"| VIF
    LVM -->|"logs and telemetry only"| MON
    POL --> VIF
    VIF -->|"whitelisted E2E frames"| CAN
    VIF -->|"whitelisted services"| ETH
    CAN -->|"vehicle state and actuator feedback"| VIF
    ETH -->|"SOME/IP services"| VIF
    VIF -->|"VehicleStatusFeedback"| SVM
```

**Vehicle interface design (SWC-ADAS-VIF).**

- **CAN FD:** chassis/powertrain/body frames use the configured AUTOSAR E2E profile (CRC, alive counter, data ID); RX cycle 10 ms and timeout 30 ms, TX motion request 20 ms (illustrative). CAN FD physical/data-link per ISO 11898-1/2 and diagnostics over CAN via ISO 15765-2 where routed. Chassis/powertrain partners remain responsible for actuator arbitration, stability interventions and execution; VIF does not bypass them ([chassis README](../../book/02-domains/chassis/README.md), [powertrain README](../../book/02-domains/powertrain/README.md)).
- **Automotive Ethernet:** SOME/IP services (vehicle state, body/door/power mode, HMI, diagnostics, time sync); DDS where selected; discovery/subscription with TTL/version/timeout checks; SOME/IP protocol and service discovery per AUTOSAR ([SOME/IP PRS](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [AP Communication Management](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), accessed 2026-12-25). Time sync is gPTP/IEEE 802.1AS with AUTOSAR Time Synchronization; sync interval 125 ms (illustrative gPTP default), loss beyond 150 ms (illustrative) invalidates fusion.
- **Arbitration:** driver brake/steer and ESC/ABS interventions > AEB > ACC/LKA > parking/comfort; only one active motion-request path; higher-priority input cancels/yields the ADAS request within one 20 ms cycle (illustrative).
- **Actuator firewall / FFI:** VIF forwards a request only with matching `SafetyRelease`, valid E2E/freshness, envelope/policy flag and whitelist match; any other traffic is dropped/masked, counted, logged and reported; repeated violations latch Inhibit/Fault. The compute SoC has no raw CAN/Ethernet actuator interface mapping. This implements `REQ-ADAS-VIF-005` and `-010` and the FFI baseline `REQ-BODY-SYS-026` pattern for body-facing signals.
- **Body/BCM interface:** VIF forwards warning/telltale, hazard-for-MRM and sensor cleaning/heating requests; body owns lamp priority/execution and provides door/open state and power mode. Body-facing requirements `REQ-BODY-SYS-020` (timeout/invalid handling), `REQ-BODY-SYS-021` (E2E), `REQ-BODY-SYS-026` (FFI) and `REQ-BODY-SYS-028` (telltales) in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) are upstream constraints, not redefined here. The [body domain README](../../book/02-domains/body/README.md) lists body ECUs and power modes.
- **HMI:** ADAS sends feature status, warning/takeover requests and telltale requests to the cockpit/cluster via VIF; HMI rendering and chimes remain in the cockpit domain ([infotainment README](../../book/02-domains/infotainment/README.md)). The VIF warning path has a fallback via body telltales/safety-island path if the primary HMI service is unavailable (engineering assumption).

## 7. Timing Budgets (Illustrative)

All values below are **illustrative engineering assumptions** to be replaced by HARA/FTTI-derived budgets, measured WCET/jitter and OEM interface specifications. They show how a 150 ms sense-to-actuation target can be allocated; they are not sourced standard limits. UN R157 illustrates that detection-range/timing requirements are derived from speed/deceleration assumptions (for example 46 m at 60 km/h to 150 m at 130 km/h under its modelling assumptions), not from sensor datasheets ([UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf), accessed 2026-12-25).

### 7.1 End-to-end sense-to-actuation budget (illustrative)

| Stage | Budget (ms) | Notes |
|---|---|---|
| Sensor exposure/capture/readout | 10-30 | Camera rolling shutter/exposure, radar/LiDAR frame period; sensor-dependent |
| Deserialisation/ingest/time alignment | 5-10 | Deserialiser, DMA, timestamp alignment and wait window for synced modalities |
| Perception/detection/inference | 20-40 | GPU/NPU inference and point-cloud processing within safety-VM budget |
| Tracking/fusion/plausibility/publication | 5-10 | Kalman update, gating, cross-modality checks, E2E publication |
| Planning/trajectory + local guard | 10-20 | 50 ms cycle; result available within 20 ms of fresh model |
| Safety-island monitor check/approval | 2-5 | Independent plausibility/limit check and release token |
| VIF arbitration/firewall + CAN FD TX | 5-10 | Forwarding target <= 20 ms including queueing/jitter |
| Chassis/powertrain actuator response | 20-40 | Chassis-owned; depends on actuator/brake build-up (outside ECU scope) |
| **Total sense-to-actuation request at actuator** | **~82-165 ms** | Target **<= 150 ms** (illustrative) with margin; actual FTTI allocation must include fault-detection/reaction time |

### 7.2 Cyclic task and supervision budget (illustrative)

| Task / activity | Period | Deadline / WCET budget | Owner | Supervision |
|---|---|---|---|---|
| CAN FD RX/E2E/signal validation | 10 ms | <= 1.5 ms | Safety island (VIF) | WdgM/watchdog, E2E counters |
| Safety-monitor heartbeat / request approval | 10 ms | <= 1 ms | Safety island monitor | Safety island watchdog; challenge-response/alive counter |
| Motion request TX/arbitration/firewall | 20 ms | <= 2 ms; end-to-end forwarding <= 20 ms, jitter <= 5 ms | Safety island (VIF) | WdgM; monitor release; DTC on violation |
| Perception/fusion cycle | 50 ms | <= 50 ms (split 10 ingest + 30 inference + 8 fusion + 2 publish) | Compute Safety VM (PERCEPT) | PHM deadline supervision |
| Planning cycle | 50 ms | <= 20 ms response after fresh model | Compute Safety VM (PLAN) | PHM deadline supervision; monitor approval timeout 30 ms |
| Vehicle feedback/ego-motion | 10 ms | <= 2 ms | VIF/Safety VM | Timeout supervision 30 ms |
| Driver-state output | 100 ms | frame-to-output <= 150 ms | Compute Safety VM (DMS) | PHM deadline supervision |
| HMI/status publication | 100 ms / event | <= 5 ms | PLAN/VIF | Timeout/validity flags |
| Diagnostics/logging (QM and platform) | Event / 100 ms+ | Lower priority; must not block safety cycles | Rich VM/platform | QM; PHM load shedding |
| Time sync (gPTP) | 125 ms sync interval | Sync quality supervision; loss timeout 150 ms | Platform + Ethernet stack | PHM; PERCEPT Fault on loss |

**Scheduling principles:** fixed-priority/preemptive scheduling with rate-monotonic-style priority assignment on the safety island; budgeted CPU/GPU/NPU partitions and QM load shedding on the SoC; priority inheritance avoided in safety paths; no blocking I/O, unbounded allocation or logging in cyclic safety runnables. Timing budgets must be validated by WCET measurement and interference testing under worst-case QM/Linux load (for example stress-ng/GPU load) and thermal throttling.

## 8. Startup, Shutdown, Degradation and State Integration

- **Startup order (illustrative):** PMIC rails -> safety-island boot/BIST -> HSM secure boot verification -> hypervisor and Safety VM -> Adaptive Platform/Execution Management/State Management -> PHM and Time Sync -> sensor drivers/deserialisers and configuration/calibration load -> perception/fusion self-test -> planning/VIF monitor handshake -> DMS self-test -> feature-ready. The Rich VM boots in parallel but cannot influence safety readiness; VIF stays Inhibit until self-test/policy/valid inputs pass.
- **Shutdown order (illustrative):** feature withdrawal/standstill request -> VIF safe defaults -> persist DTC/freeze-frames/logs -> stop perception/planning/DMS -> stop IR illumination and sensor power -> Adaptive/VM shutdown -> hypervisor/safety-island standby -> arm wake sources. Interrupted shutdown is detected at next boot; no stale request is replayed.
- **Degradation and fallback:** the state machine, failure matrix (sensor loss, time sync loss, compute overload, thermal throttling, low voltage, actuator fault, network loss, driver non-response) and safe-stop/MRM sequencing are detailed in [working-concept.md](working-concept.md). The safety-island monitor remains responsible for release/fallback even if the Safety VM or hypervisor hangs; the chassis/driver retains baseline authority if ADAS is unavailable.
- **Diagnostics/event integration:** every disengagement, monitor rejection, ODD exit and fallback is reported with freeze-frame context (feature, speed, sensor health, driver state, request ID) for diagnostics and EDR/DSSAD where applicable ([ADAS domain README](../../book/02-domains/adas/README.md) sections 5.3-5.4).

## 9. Cybersecurity Architecture

- **Zones and conduits (assumption/practice informed by ISO/SAE 21434 and UNECE R155):** external/off-board via connectivity and diagnostic tester; vehicle backbone (gateway/TSN) with firewall/segmentation; ADAS controller internal boundary between Rich VM (QM, higher exposure through tooling/OTA client/logging) and Safety VM; safety island and vehicle actuation buses as the most trusted zone. The VIF firewall/FFI policy is the conduit enforcement point; HMI/cockpit services are untrusted inputs validated by schema/range/authentication.
- **Secure boot and identity:** hardware root of trust in HSM verifies boot ROM -> bootloader -> hypervisor -> VM images/safety-island firmware; debug locked in series life; keys stored/used in HSM; IAM controls Adaptive service access; AUTOSAR security overview describes HSM/SHE/TPM anchors and secure boot ([AUTOSAR Security Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-25).
- **Secure communication:** E2E detects random communication faults but does not stop a deliberate attacker who knows the CRC/data ID; authenticity requires SecOC/MAC or TLS/certificate-based mechanisms on vehicle-bus/Ethernet links where threats require it ([AUTOSAR E2E Protocol](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), [chassis domain README](../../book/02-domains/chassis/README.md) security section). Sensor links rely on integrity checks where supported plus cross-modality plausibility; GNSS/V2X inputs from connectivity are treated as advisory/untrusted unless validated.
- **Diagnostic security:** UDS 0x27 SecurityAccess or 0x29 Authentication for privileged services, routines, coding and flashing; session/security timeouts and attempt lockout; tester authentication; vehicle-state gating (no actuation routines while driving); diagnostic routes via gateway/zone controller with firewall rules ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), accessed 2026-12-25).
- **Update security:** signed software/model/map/calibration packages, anti-rollback policy, A/B slots/recovery image, power/standstill preconditions, post-update self-test, version pinning, RXSWIN/software register; consistent with UN R156/ISO 24089 ([UN R156 EUR-Lex 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25).
- **Monitoring and response:** security events (firewall violations, spoof/tamper, auth failures, unexpected sensor patterns) are logged in protected storage, rate-limited, reported via diagnostics and forwarded to the OEM CSMS/monitoring backend through connectivity; incident response and update/revocation processes follow the OEM CSMS under ISO/SAE 21434/R155 (engineering assumption). DMS privacy controls (no raw retention/export) are part of the security/privacy architecture.

## 10. Diagnostics and Update Architecture

- **Diagnostic access:** DoIP (ISO 13400-2) via the Ethernet gateway and/or UDS over CAN FD via ISO-TP; gateway routing/security and diagnostic firewall apply. Platform diagnostic management (Adaptive) serves the Safety VM services/applications; Classic Dcm/Dem serves the safety-island ECU; logical ECU addressing and DTC ownership are defined in the diagnostic specification (OEM-specific).
- **UDS services:** 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x2E, 0x2F, 0x28, 0x31, 0x34-0x37, 0x3E, 0x85 (exact set OEM-specific). Typical routines: camera/LiDAR/radar alignment and calibration, sensor self-test, blockage counter reset, safety-monitor self-test, firewall/policy self-test, DMS camera/IR self-test, DTC setting control for EOL. Calibration routines require stationary vehicle, authenticated session and post-routine validation; failed alignment keeps feature activation blocked.
- **DTC/freeze-frame:** DTCs with status, debounce, operation cycle, healing/aging and snapshot/extended data per AUTOSAR Dem/Adaptive diagnostics; freeze-frame context includes vehicle speed, supply voltage, temperature, feature state, sensor health, request ID/reason, software/model/map/calibration versions. Safety-island functional-safety faults (lockstep, ECC, watchdog, monitor mismatch) are recorded separately and mapped to DTCs where the diagnostic concept requires.
- **Logging/recording:** EDR event data and, for L3 automated driving, DSSAD recording of ADS active state and system-initiated lane changes where UN R157 applies ([UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/368227), accessed 2026-12-25); development/field logs are time-synchronized sensor/fusion/planning/actuator traces with privacy controls and retention limits; raw DMS imagery is never logged ([SWC-ADAS-DMS](swcs/SWC-ADAS-DMS.md) privacy requirements).
- **Update architecture:** UCM/V-UCM or OEM update master authenticates the campaign/package, checks compatibility/dependencies, requires safe standstill/power conditions, installs to inactive slot, activates with verification, and rolls back to the previous approved software/model/map/calibration combination on failure; RXSWIN/version records are updated where required ([AUTOSAR UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf); [ADAS domain README](../../book/02-domains/adas/README.md) section 5.4; [UN R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), accessed 2026-12-25).

## 11. V-Model Traceability and Domain Links

**V-model trace status.** The repository's Spec Kit + V-Model layer (`specs/NNN-feature/`) currently contains only body-domain features (`001-walk-away-locking`, `002-auto-light-control`, `003-anti-pinch-window`) as of 2026-12-25; **no ADAS/AD feature spec exists yet**. This ECU folder therefore provides the handbook-to-ECU trace now and defines the bridge for a future spec:

| V-model level (future spec) | Feature artifact | Handbook / ECU-side anchor | Current status |
|---|---|---|---|
| Stakeholder/domain context | `spec.md` / domain narrative | [ADAS domain README](../../book/02-domains/adas/README.md), [chassis](../../book/02-domains/chassis/README.md), [powertrain](../../book/02-domains/powertrain/README.md), [body](../../book/02-domains/body/README.md), [connectivity](../../book/02-domains/connectivity/README.md) READMEs | Domain context exists; no ADAS feature spec |
| L1 requirements | `v-model/requirements.md` `REQ-NNN` (+ NF/IF/CN) | SWC requirements `REQ-ADAS-PERCEPT-*`, `REQ-ADAS-PLAN-*`, `REQ-ADAS-VIF-*`, `REQ-ADAS-DMS-*`; trace in [requirements-trace.md](requirements-trace.md) | 50 SWC requirements defined; feature REQ not yet created |
| L1 acceptance | `v-model/acceptance-plan.md` `ATP-*` / `SCN-*` | SWC scenarios `SCN-ADAS-*` (33) and use cases `UC-ADAS-*` (16); planned tests in SWC pages | Scenarios/use cases defined; ATP/SCN pairing not yet created |
| L2 system design/test | `system-design.md` `SYS-*`, `system-test.md` `STP/STS` | SWC allocation and interface tables in this folder; safety goals SG-ADAS-01..04 (illustrative) | Pending feature spec |
| Hazard analysis | `hazard-analysis.md` `HAZ-*` | Safety goals/decomposition in section 4 and [README.md](README.md) section 6; ISO 26262-9 DFA is open | Illustrative goals only; HARA/HAZ pending |
| L3 architecture/test | `architecture-design.md` `ARCH-*`, `integration-test.md` `ITP/ITS` | This page, SWC interface definitions (36 IF IDs), [working-concept.md](working-concept.md) | Architecture defined at handbook/ECU level; ARCH/ITP pending spec |
| L4 module/test | `module-design.md` `MOD-*`, `unit-test.md` `UTP/UTS` | SWC internal submodules, state machines, error handling, planned unit/integration/HIL tests in SWC pages | MOD/UTP pending spec |
| Trace matrix | `traceability-matrix.md` | [requirements-trace.md](requirements-trace.md) and [book traceability matrix](../../book/04-requirements/traceability-matrix.md) | Handbook-level trace exists; V-model matrix pending a feature spec |

**Bridge rule.** When an ADAS feature spec is authored (for example a highway-assist or AEB or DMS feature), copy the originating `REQ-ADAS-*` IDs into the feature requirement rationale/source, decompose into `SYS`/`ARCH`/`MOD`, create paired `ATP`/`STP`/`ITP`/`UTP` tests with scenarios, and run the validators listed in the playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) section 8.1. The handbook IDs remain unique and stable; the feature-level `REQ-NNN` is independent and must not inherit meaning from the handbook number ([V-model page](../../book/06-design/v-model-and-spec-kit.md)).

**Domain links:** [ADAS domain README](../../book/02-domains/adas/README.md); [chassis domain](../../book/02-domains/chassis/README.md); [powertrain domain](../../book/02-domains/powertrain/README.md); [body domain](../../book/02-domains/body/README.md) and [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md); [connectivity domain](../../book/02-domains/connectivity/README.md); [infotainment domain](../../book/02-domains/infotainment/README.md); [E/E architecture](../../book/01-vehicle-ee-architecture/README.md); [HPC](../../book/03-platform/hpc/README.md); [OS and hypervisor](../../book/03-platform/os-and-hypervisor/README.md); [middleware](../../book/03-platform/middleware/README.md); [diagnostics](../../book/03-platform/diagnostics/README.md); [traceability matrix](../../book/04-requirements/traceability-matrix.md); [ISO 26262 roadmap](../../book/08-standards/iso-26262-roadmap.md).

## 12. Open Questions and References

**Open questions**

- Which safety goals, ASILs and decomposition does the vehicle HARA actually assign to each ADAS feature, and is the ASIL B(D)+B(D) independence between the SoC safety VM and safety island acceptable to the assessor?
- Which SoC/hypervisor/OS combination (and safety element out of context evidence) is selected, and what measured WCET/interference data supports the illustrative timing budgets?
- What is the exact L2/L3 scope (handover/MRM, redundant compute/actuation, DMS authority) and which feature spec will be authored first in `specs/`?
- How are model/map/calibration updates versioned, validated and rolled back across SoC safety VM, safety island, chassis and body partners without creating an unvalidated combination?
- Which SOME/IP vs DDS binding and TSN configuration is used per service, and how is the FFI whitelist owned, signed and kept consistent with chassis/powertrain/body interface changes?
- What is the SOTIF/AI validation and field-monitoring plan (scenario coverage, simulation/proving-ground/fleet miles, SOTIF trigger feedback, ISO/PAS 8800 evidence)?
- How are security keys/certificates and SecOC/MAC mechanisms managed across ECU variants, and how are security events exported to the OEM CSMS?

**References**

1. [ADAS/AD domain README](../../book/02-domains/adas/README.md); [chassis](../../book/02-domains/chassis/README.md), [powertrain](../../book/02-domains/powertrain/README.md), [body](../../book/02-domains/body/README.md), [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [connectivity](../../book/02-domains/connectivity/README.md), [infotainment](../../book/02-domains/infotainment/README.md) READMEs (accessed 2026-12-25).
2. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25).
3. [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25).
4. [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [UN R156 EUR-Lex 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), [UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf), [UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/368227) (accessed 2026-12-25).
5. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [Classic Platform](https://www.autosar.org/standards/classic-platform/), [AP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [AP Safety Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf), [Security Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), [Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [Platform Health Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), [E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), [SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [Time Sync Ethernet R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf) (accessed 2026-12-25).
6. [IEEE 802.1AS](https://standards.ieee.org/ieee/802.1AS/7104/), [IEEE 1588](https://standards.ieee.org/ieee/1588/6825/), [MIPI CSI-2](https://www.mipi.org/specifications/csi-2) (accessed 2026-12-25).
7. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 15765-2:2016](https://www.iso.org/standard/66574.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) (accessed 2026-12-25).
8. [TI - Jacinto 7 safety](https://www.ti.com/lit/po/sprad57/sprad57.pdf), [NXP - ADAS safety block diagram](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf), [Qualcomm Snapdragon Ride Flex](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality), [NVIDIA DRIVE OS FSI guide](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html), [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) (accessed 2026-12-25).
9. [arXiv:2307.11940 - safety islands](https://arxiv.org/abs/2307.11940), [Nassi et al., Phantom of the ADAS](https://dl.acm.org/doi/10.1145/3372297.3423359), [TUV SUD SOTIF whitepaper](https://www.tuvsud.com/-/jssmedia/global/pdf-files/whitepaper-report-e-books/tuvsud-sotif.pdf), [Kalman filter overview](https://en.wikipedia.org/wiki/Kalman_filter) (accessed 2026-12-25).
10. Repository pages: [README.md](README.md), [working-concept.md](working-concept.md), [requirements-trace.md](requirements-trace.md), SWC pages, [HPC](../../book/03-platform/hpc/README.md), [OS and hypervisor](../../book/03-platform/os-and-hypervisor/README.md), [hypervisor and mixed criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md), [middleware](../../book/03-platform/middleware/README.md), [middleware classic vs adaptive](../../book/03-platform/middleware/classic-vs-adaptive.md), [diagnostics](../../book/03-platform/diagnostics/README.md), [traceability matrix](../../book/04-requirements/traceability-matrix.md), [V-model page](../../book/06-design/v-model-and-spec-kit.md), playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) (accessed 2026-12-25).
