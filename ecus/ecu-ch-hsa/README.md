# ECU-CH-HSA ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hsa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hsa.md).

# ECU-CH-HSA — Hill Start Assist ECU: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-HSA` — Hill Start Assist ECU (input `USER-19`) · **Domain SWC ancestors:** `SWC-CH-HSA-GRADE`, `SWC-CH-HSA-HOLD`, `SWC-CH-HSA-REL`  
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, grade-bench and HIL sign-off *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) · [D2 architecture engineering detail](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII with no HTML line-break tags; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-HSA` is the ASIL-D hill-launch supervision function that prevents uncontrolled rearward rollback when a driver transitions from a standstill on an inclined road from the service brake to the drive pedal. It is a **functional vECU** in the 153-ID catalogue: production passenger cars normally implement hill-hold inside the consolidated `ECU-CH-EBCM` / `ECU-CH-ESC` hydraulic modulator rather than as a discrete metal box ([web-evidence §1.1 and G1](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). The canonical ID is retained for V-Model traceability of the grade-estimate, hold-arbitration and launch-release safety requirements.

**Working concept in one sentence:** sense grade, standstill and brake/drive demand -> decide hold eligibility -> command ESC/EBCM hydraulic pressure hold while the brake pedal is released -> release progressively once drive torque exceeds the grade-dependent launch hysteresis, or immediately release fail-safe on any plausibility or E2E fault so that brake-drive fighting and unintended hold never persist.

Regulatory anchor: parking brake hold on a **20 % gradient** (up and down) per UN R13-H Annex 3, and Type-0 service braking **6.43 m/s²** with worst-axle response **<= 0.6 s** ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26); HSA itself is a comfort/safety launch function whose acceptance criterion is bounded rollback *(illustrative 0.05 m on 20 % grade from `REQ-CH-FUN-003`)* and absence of drive/brake conflict. Functional-safety classification is ASIL-D *(illustrative pending OEM HARA)* because an unintended persistent hold can produce unintended deceleration or loss of drivability, and an unintended early release on a steep gradient creates a rollback hazard.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-HSA` — Hill Start Assist ECU | Master catalogue §3 `USER-19` |
| Host | `EDGE-LOCAL`, functionally merged into `SAFETY-ISLAND` `ECU-CH-ESC` / `ECU-CH-EBCM` hydraulic modulator; no ZCU or HPC in the hold/release loop | Master catalogue §3; D2 `G1`, `G5`; [web-evidence G1](../web-evidence/02-chassis-braking-dynamics.md) |
| SoC class | AURIX TC3x-class 32-bit safety MCU with lockstep core pair, hardware safety monitor and HSM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS, COM/CAN FD, E2E Profile 5 (pedal, grade, wheel-speed PDUs), Profile 4 for high-integrity IMU/ADAS PDUs, Dem/Dcm, FiM, NvM, WdgM, Csm/SecOC, HSM secure boot | Protocol §2; [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D *(illustrative)*, Safety Goal `SG-CH-01/02` inherited from D2 HARA; item-level random hardware target PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % *(ASIL-D reference targets, OEM HARA pending)* | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf), accessed 2026-12-26; `REQ-CH-SAF-001` |
| FTTI / cycle | **Hazard-derived** FTTI, not a blanket 20 ms: unintended-hold / rollback FTTI budgeted from grade, vehicle mass and driveline response *(illustrative 40–80 ms)*, with FDTI/FRTI split and ESC hydraulic build <= 0.6 s (sourced UN R13-H); 10 ms HSA supervision cycle and 2–5 ms ESC pressure loop *(illustrative)* | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply; 9–16 V full performance *(assumption)*; cold-crank dip to 6 V *(illustrative)*; fed from `PWR-LV-CRITICAL` independent of comfort shedding; HSA hold never inhibits the direct pedal-to-hydraulic fallback path | `REQ-CH-ENV-002`, `REQ-CH-ENV-003`; ISO 16750 / LV 124 qualification target |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; -40 to +85 C operating ambient with derate above 105 C board temperature *(illustrative)* | `REQ-CH-ENV-004` |
| Compute / memory budget | ~8–12 % CPU in the merged ESC/EBCM task set, 128–256 KB Flash, 32–64 KB RAM, 8 KB NvM calibration and freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): grade-dependent launch torque from `ECU-PT-VCU` / `ECU-PT-EAXLE` with regen-to-friction blend; `VAR-PSUV-001`: ADS/MRM standstill hold requests gated by `ECU-CH-VDC`; `VAR-CVAN-001`: heavy derivative with 20 % grade and trailer-mass hysteresis *(assumption)*; all variants merge HSA into `ECU-CH-EBCM` while preserving `ECU-CH-HSA` IDs and `Implements` traces | `REQ-CH-VAR-001..004`; D2 §6 consolidation note |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-HSA` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, hazard-derived FTTI and direct hydraulic hold actuator loop | **PASS — binding** | Retain `EDGE-LOCAL` inside `SAFETY-ISLAND` `ECU-CH-ESC`/`ECU-CH-EBCM`; no ZCU/Ethernet dependency |
| `G2` | Regional I/O, high channel count, local power switching | Not primary (hydraulic valves local to brake ECU) | No separate zonal HSA box |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration | Delegated | `ECU-CH-VDC` supplies grade-aware stability envelope; HSA executes |
| `G4` | Safety redundancy / variant portability | Conditional | Independent `PWR-LV-CRITICAL` feed and dual-inverted hold-enable storage |
| `G5` | Certified legacy ABS/ESC/HSA algorithm reuse | **PASS — packaging merge** | Merge into `ECU-CH-EBCM` with signed variant coding; never drop ASIL-D DTC ownership |

```mermaid
flowchart TD
  START["Candidate function HSA hill launch hold"] --> G1{"G1 ASIL D and hydraulic loop"}
  G1 -->|"YES"| ISLAND["Retain EDGE LOCAL SAFETY ISLAND"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC supervisor only"]
  ISLAND --> G4{"G4 redundancy or variant portability"}
  G4 -->|"YES"| IND["Add independent critical rail and dual inverted enable"]
  G4 -->|"NO"| DED["Dedicated single island ECU"]
  IND --> G5{"G5 certified legacy algorithm reuse"}
  DED --> G5
  G5 -->|"YES"| EBCM["Package merge into ECU CH EBCM keeping ASIL D traces"]
  G5 -->|"NO"| KEEP["Keep ECU CH HSA functional ID"]
```

```mermaid
flowchart LR
  subgraph SENS["Sensors and demand inputs"]
    WSS["4 wheel speed sensors from ESC"]
    IMU["IMU longitudinal accel and pitch"]
    PED["ECU CH PED dual brake demand"]
    VCU["ECU PT VCU drive torque actual"]
    VDC["ECU CH VDC stability and grade envelope"]
    SW["Driver park and drive selector"]
  end
  subgraph ECU["ECU CH HSA ASIL D functional island"]
    GRADE["SWC CH HSA GRADE"]
    HOLD["SWC CH HSA HOLD"]
    REL["SWC CH HSA REL"]
    DIA["SWC CH HSA DIA"]
    RTE["AUTOSAR CP RTE and E2E Transformer"]
  end
  subgraph ACT["Hydraulic modulator shared with ESC"]
    VALVES["Inlet and outlet solenoid valves"]
    PRESS["Wheel circuit pressure sensors"]
  end
  WSS -->|"E2E P05 internal"| DIA
  IMU -->|"E2E P04 internal"| DIA
  PED -->|"Dual demand E2E P05"| DIA
  VCU -->|"Drive torque E2E P05"| DIA
  VDC -->|"Grade and launch authority E2E P04"| DIA
  SW --> DIA
  DIA --> RTE
  RTE --> GRADE
  RTE --> REL
  GRADE -->|"Grade pct standstill and mass estimate"| HOLD
  REL -->|"Launch torque release hysteresis"| HOLD
  DIA -->|"Plausibility and E2E verdict"| HOLD
  HOLD -->|"Guarded hold pressure request"| VALVES
  PRESS -->|"Pressure feedback"| GRADE
  PRESS -->|"Pressure feedback"| HOLD
  HOLD -->|"Hold state and warning"| DIA
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-HSA-001` | Uphill launch without rollback | Driver | IG_ON, `ARMED`, grade > threshold *(illustrative 3 %)*, v ~ 0, service brake applied, drive selected | Grade estimate + standstill confirmed -> hold pressure on brake release -> drive torque exceeds hysteresis -> smooth pressure ramp -> zero rollback > 0.05 m *(illustrative)* | ASIL-D *(illustrative)* | `UC-CH-003`, `REQ-CH-FUN-003`, `ECU-CH-HSA`, `ECU-CH-ESC` |
| `UC-HSA-002` | Downhill launch hold and gentle release | Driver | Negative grade, standstill, service brake released before drive torque builds | Reverse-direction rollback prevention; hold maintained up to calibrated torque threshold; release before drive/brake fighting | ASIL-D *(illustrated)* | `UC-CH-003`, `REQ-CH-FUN-003`, `ECU-CH-HSA`, `ECU-CH-EBCM` |
| `UC-HSA-003` | Flat-ground inhibit | Driver | Grade within deadband *(illustrative +/-1.5 %)* | HSA inhibits; conventional service brake release without hold pressure | ASIL-D *(illustrative)* | `REQ-CH-FUN-003`, `ECU-CH-HSA` |
| `UC-HSA-004` | Fault-triggered fail-safe release and warning | Driver / workshop | Grade implausible, wheel-speed divergence, E2E loss, pressure sensor fault or watchdog trip | Clear dual-inverted hold-enable words, release HSA hold within hazard-derived FTTI, retain normal service braking, latch DTC + yellow warning | ASIL-D *(illustrative)* | `UC-CH-012`, `REQ-CH-DIA-001..003`, `ECU-CH-HSA` |
| `UC-HSA-005` | ADS/MRM standstill hold handover | `ECU-CH-VDC` / ADS | `VAR-PSUV-001`, ADS standstill command on grade | E2E + SecOC validation -> HSA requests EPB/ESC hold -> release only on authenticated driver takeover or MRM completion | ASIL-D + SOTIF *(assumption)* | `UC-CH-005`, `REQ-CH-SAF-004`, `ECU-CH-HSA`, `ECU-CH-EPB` |

```mermaid
flowchart TD
  IN["Grade standstill pedal and drive torque plausibilised"] --> ELIG{"Grade above deadband and standstill"}
  ELIG -->|"NO"| INH["HSA inhibit normal brake release"]
  ELIG -->|"YES"| PED{"Brake pedal still applied"}
  PED -->|"YES"| ARMH["Arm hold pressure on ESC EBCM"]
  PED -->|"NO"| TORQ{"Drive torque above grade hysteresis"}
  ARMH --> TORQ
  TORQ -->|"NO"| HOLD["Maintain hold and monitor rollback"]
  HOLD --> TORQ
  TORQ -->|"YES"| RAMP["Progressive pressure ramp release"]
  IN --> GATE{"MON safety gate and dual inverted enable pass"}
  GATE -->|"NO"| SAFE["Fail safe release HSA hold keep service brake and yellow warning"]
  RAMP --> DONE["HSA inactive status and freeze frame"]
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARMED: Grade standstill and E2E healthy
  INIT --> DEGRADED: Self test or sensor fault
  ARMED --> HOLD_ACTIVE: Grade above deadband and brake pedal released
  ARMED --> INHIBIT: Flat ground or standstill not confirmed
  HOLD_ACTIVE --> RELEASING: Drive torque above grade hysteresis
  HOLD_ACTIVE --> FAIL_SAFE: Sensor E2E or stuck hold fault
  RELEASING --> ARMED: Pressure ramp complete
  INHIBIT --> ARMED: Grade and standstill valid again
  DEGRADED --> FAIL_SAFE: Hold was active at fault detection
  DEGRADED --> ARMED: Authenticated repair and self test pass
  FAIL_SAFE --> SERVICE: Ignition cycle with persisted fault
  ARMED --> OFF: IG_OFF and quiescent timer
  OFF --> INIT: IG_ON
```

---

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-FUN-001` | SYS.1 / SWE.1 | Hold service brake pressure at grade standstill when driver releases brake pedal before drive torque is established | `UC-CH-003` rollback prevention | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-003`, `UC-CH-003` | `ATP-HSA-001` 20 % grade track; `STP-HSA-001` HIL | `UC-HSA-001`, `UC-HSA-002` |
| `REQ-HSA-FUN-002` | SWE.1 / SWE.3 | Compute gradient estimate from longitudinal acceleration, wheel-speed derivative and ESC pressure feedback, and inhibit HSA within calibrated flat-ground deadband | Avoid nuisance hold on level road | ASIL-D / P1 *(illustrative)* | `REQ-CH-FUN-003` | `UTP-HSA-GRADE-001`, `ITP-HSA-001` | `UC-HSA-003` |
| `REQ-HSA-FUN-003` | SWE.1 / SWE.3 | Release hold progressively once drive torque exceeds grade-dependent launch hysteresis, with bounded ramp rate to avoid brake-drive fighting or rollback | `UC-CH-003` launch smoothness | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-003`, `REQ-CH-IF-003` | `ATP-HSA-002` grade launch; `UTP-HSA-REL-001` | `UC-HSA-001` |
| `REQ-HSA-FUN-004` | SYS.2 / SWE.1 | On any safety-relevant fault, immediately release HSA hold and preserve normal service braking and `ECU-CH-EPB` parking hold availability | Fail-safe to conventional braking | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `REQ-CH-FUN-005` | `STP-HSA-003` fault injection | `UC-HSA-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-PERF-001` | SYS.1 | Limit standstill rollback to <= 0.05 m on a 20 % gradient during brake-to-drive transition *(illustrative target pending OEM calibration)* | `REQ-CH-FUN-003` acceptance criterion | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-003` | `ATP-HSA-001` grade instrumented run | `UC-HSA-001`, `UC-HSA-002` |
| `REQ-HSA-PERF-002` | SYS.2 / SWE.2 | Detect and react to a safety-relevant HSA fault within a **hazard-derived FTTI** *(illustrative 40–80 ms from grade and driveline response)* with FDTI/FRTI allocation, not a blanket 20 ms budget | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-001`, `REQ-CH-PERF-003` | `STP-HSA-003` HIL fault injection timing | `UC-HSA-004` |
| `REQ-HSA-PERF-003` | SWE.2 | Run HSA supervision at 10 ms and delegate valve commands to the 2–5 ms ESC pressure loop *(illustrative)*; no task overrun under 80 % bus load *(illustrative)* | Bounded jitter inside ESC/EBCM task set | ASIL-D / P0 *(illustrative)* | `REQ-CH-PERF-003` | `ITP-HSA-002` OS trace and bus load | `UC-HSA-001`, `UC-HSA-004` |
| `REQ-HSA-PERF-004` | SYS.1 | Preserve UN R13-H Type-0 6.43 m/s² and <= 0.6 s worst-axle service brake response whenever HSA hold is active or released | [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-PERF-001` | `ATP-HSA-003` mixed HSA + service braking run | `UC-HSA-001`, `UC-HSA-004` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-SAF-001` | SYS.1 / HAZ | `HAZ-HSA-001` unintended persistent hold causes unintended deceleration/drivability loss; `HAZ-HSA-002` premature release on grade causes rollback; map to `SG-CH-01/02` *(OEM HARA pending)* | HARA of grade launch | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `HAZ-CH-001` | `ATP-HSA-SYS1-001`, `STP-HSA-003` | `UC-HSA-001`, `UC-HSA-004` |
| `REQ-HSA-SAF-002` | SYS.2 / HWE | Dual-inverted hold-enable storage, independent watchdog and ESC pressure feedback plausibility; ASIL-D hardware reference targets PMHF < 10 FIT, SPFM >= 99 %, LFM >= 90 % *(item-level, not automatic decomposition credit)* | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-002`, `HWE-CH-001` | `STP-HSA-HWE-001` FMEDA + bit-flip injection | `UC-HSA-004` |
| `REQ-HSA-SAF-003` | SWE.1 / SWE.3 | Reject hold arming when grade estimate, standstill flag, dual pedal channels or pressure feedback are implausible; fail-safe branch clears both enable words and reports Dem | Defensive SSR pattern | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `SWE-CH-001` | `UTP-HSA-HOLD-001`, `ITP-HSA-003` | `UC-HSA-004` |
| `REQ-HSA-SAF-004` | SYS.2 | Freedom from interference from QM comfort tasks and zonal bus flooding through hardware-isolated `SAFETY-ISLAND` tasks and E2E timeout supervision | [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-005`, `G1` | `STP-HSA-005` interference test | `UC-HSA-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-SEC-001` | SYS.2 / HWE | HSM-rooted secure boot with signed A/B images and rollback protection on the host ESC/EBCM partition before enabling HSA hold | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-HSA-006` tampered image negative test | `UC-HSA-004` |
| `REQ-HSA-SEC-002` | SWE.2 | Protect grade, wheel-speed, pedal and drive-torque PDUs with AUTOSAR E2E P04/P05; protect ADS standstill hold requests with SecOC MAC + freshness at gateway boundary | [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-HSA-005` replay and CRC fault injection | `UC-HSA-005` |
| `REQ-HSA-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` HSA calibration writes and `0x31` hold tests unless UDS `0x27` SecurityAccess or `0x29` Authentication passes *and* vehicle is at standstill with park brake applied *(assumption)* | `REQ-CH-SEC-004`; workshop safing; ISO 14229-1:2026 distinguishes `0x27` from `0x29` | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-HSA-006` negative-response test | `UC-HSA-004` |
| `REQ-HSA-SEC-004` | SYS.2 | Block OTA activation while `HSA_HOLD` or `ABS_ACTIVE`/`ESC_ACTIVE` is set; log cyber events to `ECU-SY-EDR` / IDS | [UN R156 01 series](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-D / SEC-P1 | `REQ-CH-SEC-003` | `ATP-HSA-004` OTA inhibition test | `UC-HSA-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001`; ISO 14229-1:2026 `0x27` + `0x29` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-HSA-006` UDS conformance | `UC-HSA-004` |
| `REQ-HSA-DIA-002` | SWE.1 | Latch DTC + freeze frame for grade/IMU implausibility, wheel-speed divergence, pressure-sensor fault, E2E loss and stuck-hold timeout; drive yellow HSA/ESC warning lamp | `REQ-CH-DIA-002`; `UC-CH-012` | ASIL-D / P0 *(illustrative)* | `REQ-CH-DIA-002` | `STP-HSA-003` fault injection matrix | `UC-HSA-004` |
| `REQ-HSA-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for grade-offset learn and hold-release hysteresis verification only under authenticated standstill safing | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-HSA-007` routine abort on motion | `UC-HSA-004` |
| `REQ-HSA-DIA-004` | SYS.2 | Report RXSWIN, part-number and calibration-signature DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified brake software | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-HSA-004` RXSWIN check | `UC-HSA-004` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, use `ECU-PT-VCU` / `ECU-PT-EAXLE` actual drive torque and regen availability for grade-dependent launch hysteresis | `REQ-CH-VAR-001` | ASIL-D / P0 *(illustrative)* | `REQ-CH-VAR-001` | `ATP-HSA-005` BEV grade launch | `UC-HSA-001` |
| `REQ-HSA-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, gate ADS standstill hold requests with SecOC + SOTIF ODD validity and cancel on low confidence | `REQ-CH-VAR-002`, [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-VAR-002` | `STP-HSA-007` SOTIF trigger injection | `UC-HSA-005` |
| `REQ-HSA-VAR-003` | SYS.2 | In `VAR-CVAN-001`, parameterise grade hysteresis for heavy vehicle mass and trailer load via signed variant coding *(assumption)* | `REQ-CH-VAR-003` | ASIL-D / P1 *(illustrative)* | `REQ-CH-VAR-003` | `ATP-HSA-006` heavy grade test | `UC-HSA-001` |
| `REQ-HSA-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so the `ECU-CH-EBCM` packaging merge never drops HSA safety goals, DTCs or `Implements` traces | `REQ-CH-VAR-004`, [web-evidence G1](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-HSA-008` variant-matrix audit | `UC-HSA-004` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-IF-001` | SYS.2 / SWE.2 | Protect HSA-relevant CAN FD PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 (CRC-32P4, 16-bit counter, length, 32-bit Data ID), little-endian encoding on the ESC internal bus | [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-HSA-005` CRC/counter injection | `UC-HSA-001`, `UC-HSA-005` |
| `REQ-HSA-IF-002` | SWE.1 | Supervise dual pedal channels `CH_PED_Demand_a/b` (m/s²) with independent Data IDs; divergence > 10 % for > 30 ms *(illustrative)* inhibits electronic hold arming | `REQ-CH-IF-002` | ASIL-D / P0 | `REQ-CH-IF-002` | `UTP-HSA-HOLD-002` | `UC-HSA-004` |
| `REQ-HSA-IF-003` | SWE.2 | Publish `CH_HSA_GradeEst` (%), `CH_HSA_HoldCmd` (bar), `CH_HSA_ReleaseOk` (bool) and `CH_HSA_State` (enum) with explicit units, integer scaling and timeout supervision | D2 §6 `ECU-CH-HSA` signal list | ASIL-D / P0 | `REQ-CH-IF-005`, D2 §6 | `ITP-HSA-002` signal matrix check | `UC-HSA-001`, `UC-HSA-003` |
| `REQ-HSA-IF-004` | SWE.1 | Accept `CH_VCU_DriveTorqueAct` (Nm) and ADS standstill requests only with valid E2E (+ SecOC for ADS) and heartbeat <= 100 ms *(illustrative)*; on timeout cancel hold arming without cancelling driver braking | `REQ-CH-IF-003`, `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-003`, `REQ-CH-IF-004` | `STP-HSA-007` heartbeat loss | `UC-HSA-005` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so conducted/radiated disturbance cannot cause unintended hold pressure or early release | UN R13-H Annex 6 §4.3 EMC requirement; `REQ-CH-ENV-001` | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-HSA-008` EMC chamber | `UC-HSA-004` |
| `REQ-HSA-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without unsafe valve state or NvM calibration loss | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-HSA-009` supply transient bench | `UC-HSA-004` |
| `REQ-HSA-ENV-003` | SYS.2 / HWE | Feed the merged ESC/EBCM HSA function from `PWR-LV-CRITICAL` independent of comfort shedding; one eFuse trip shall never remove both HSA hold and direct service braking | `REQ-CH-ENV-003` | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-HSA-004` eFuse fault injection | `UC-HSA-004` |
| `REQ-HSA-ENV-004` | HWE / SWE.1 | Thermally derate pump duty above 105 C board temperature *(illustrative)* while prioritising service braking and HSA safety over comfort; thermal shutdown never disables passive hydraulic braking | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-HSA-007` thermal soak | `UC-HSA-001`, `UC-HSA-004` |

---

## 4. V-Model Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-HSA-*` has an `ATP-HSA-*` acceptance criterion at SYS.1; every `SYS-HSA-*` / `HAZ-HSA-*` has an `STP-HSA-*` system or fault-injection test; every `ARCH-HSA-*` has an `ITP-HSA-*` target-bus integration test; every `MOD-HSA-*` has a `UTP-HSA-*` unit test. All gates are *target* `**Status**: Approved` pending OEM HARA, grade track and HIL sign-off *(assumption)*.

**Implements**: `REQ-CH-FUN-003`, `REQ-CH-PERF-001`, `REQ-CH-SAF-001`, `REQ-CH-DIA-001..003`, `REQ-CH-VAR-001..004`, `REQ-CH-IF-001..005`, `REQ-CH-ENV-001..004` at their respective ASPICE 4.1 / ISO 26262 levels.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | Objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder requirements | `DOM-HSA-001` | `ATP-HSA-DOM-001` | UN R13-H 20 % grade hold, Type-0 service braking and roll-back acceptance envelope | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; HARA and Hazards `HAZ-HSA-001/002` | `REQ-HSA-SYS1-001` | `ATP-HSA-SYS1-001` | Rollback <= 0.05 m *(illustrative)*, 6.43 m/s², <= 0.6 s, no drive/brake fighting | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, hazard-derived FTTI, safe state, FFI | `SYS-HSA-002` | `STP-HSA-SYS2-001` | Allocation to `ECU-CH-HSA` inside ESC/EBCM, FDTI/FRTI split, dual-inverted hold gate | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms | `HWE-HSA-001` | `STP-HSA-HWE-001` | Lockstep, dual rail, pressure sensing, watchdog, UN R10 / LV 124 | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-HSA-SWE1-001` | `ITP-HSA-SWE1-001` | Grade/standstill plausibility, E2E, Dem and fail-safe-release behaviour | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB | `ARCH-HSA-002` | `ITP-HSA-SWE2-001` | 4-SWC partitioning, 10 ms supervision, RTE/VFB ports, AUTOSAR CP layers | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-HSA-003` | `UTP-HSA-SWE3-001` | Runnables, grade filter, hysteresis, state machine, dual-inverted storage | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-HSA-CODE-004` | `UTP-HSA-SWE4-001` | MISRA C:2025 / CERT C, static allocation, guarded hold enable | **Status**: Approved *(target)* |

```mermaid
flowchart LR
  DOM["DOM REQ HSA DOM 001"] -->|"ATP HSA DOM 001"| S1["SYS 1 REQ HSA SYS1 001"]
  S1 -->|"ATP HSA SYS1 001"| S2["SYS 2 SYS HSA 002"]
  S2 -->|"STP HSA SYS2 001"| HW["HWE HWE HSA 001"]
  HW -->|"STP HSA HWE 001"| SW1["SWE 1 REQ HSA SWE1 001"]
  SW1 -->|"ITP HSA SWE1 001"| SW2["SWE 2 ARCH HSA 002"]
  SW2 -->|"ITP HSA SWE2 001"| SW3["SWE 3 MOD HSA 003"]
  SW3 -->|"UTP HSA SWE3 001"| SW4["SWE 4 MOD HSA CODE 004"]
  SW4 -->|"UTP HSA SWE4 001"| REL["Release gate and trace closure"]
```

### 4.1 Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-HSA-001` | Hold brake pressure at grade standstill and release without rollback > 0.05 m *(illustrative)* | `REQ-CH-FUN-003`, `UC-HSA-001` | `ATP-HSA-SYS1-001` |
| `SYS.2` | `SYS2-HSA-001` | Allocate grade estimation to `SWC-CH-HSA-GRADE`, hold arbitration to `SWC-CH-HSA-HOLD`, launch transition to `SWC-CH-HSA-REL` | `REQ-CH-FUN-003` | `STP-HSA-SYS2-001` |
| `SWE.1` | `SWE1-HSA-001` | Compute grade theta from `IMU_Ax`, wheel acceleration and pressure feedback with standstill debounce | `REQ-HSA-FUN-002` | `ITP-HSA-SWE1-001` |
| `SWE.3` | `SWE3-HSA-001` | Launch hysteresis `T_launch = m * g * sin(theta) * R_w / eta + margin` *(illustrative model)* and bounded pressure ramp | `REQ-HSA-FUN-003` | `UTP-HSA-REL-001` |
| `SWE.4` | `SWE4-HSA-001` | Fixed-point grade filter, bounded loops, dual-inverted hold-enable word, Dem guards | `REQ-HSA-SAF-003` | `UTP-HSA-SWE4-001` |

### 4.2 Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-HSA-SAF-001` | `HAZ-HSA-001` unintended persistent hold; `HAZ-HSA-002` premature release/rollback | ASIL-D / hazard-derived *(illustrative 40–80 ms)* | `REQ-HSA-SAF-001` | `ATP-HSA-SYS1-001` |
| `SYS.2` | `SYS2-HSA-SAF-001` | TSR: FDTI/FRTI allocation, independent pressure plausibility, safe state = release HSA hold and keep service brake | ASIL-D / hazard-derived | `REQ-HSA-SAF-002`, `REQ-HSA-SAF-004` | `STP-HSA-003`, `STP-HSA-005` |
| `SWE.1` | `SWE1-HSA-SAF-001` | SSR: E2E P04/P05, dual pedal divergence, grade plausibility, drive-torque range check before arming | ASIL-D / 10 ms *(illustrative)* | `REQ-HSA-SAF-003` | `ITP-HSA-003` |
| `SWE.3` | `SWE3-HSA-SAF-001` | Dual-inverted `hold_enable` / `hold_enable_inv`, independent monitor task, Dem event and yellow warning | ASIL-D / 10 ms *(illustrative)* | `MOD-HSA-003` | `UTP-HSA-HOLD-001` |
| `SWE.4` | `SWE4-HSA-SAF-001` | Guarded arming: `if ((hold_enable == MAGIC) && (hold_enable_inv == INVERSE) && E2E_OK && GRADE_OK)` | ASIL-D | `REQ-HSA-SAF-003` | `UTP-HSA-SWE4-001` |

### 4.3 Non-Functional / Interface Chain

| Level | ID | Timing / interface / resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-HSA-NFR-001` | Rollback <= 0.05 m *(illustrative)*; preserve Type-0 6.43 m/s² and <= 0.6 s | `REQ-HSA-PERF-001`, `REQ-HSA-PERF-004` | `ATP-HSA-001`, `ATP-HSA-003` |
| `SYS.2` | `SYS2-HSA-IF-001` | CAN FD E2E P04/P05 + SecOC on ADS standstill channel; critical rail separation | `REQ-HSA-IF-001`, `REQ-HSA-SEC-002` | `STP-HSA-005`, `ITP-HSA-005` |
| `SWE.1` | `SWE1-HSA-NFR-001` | 10 ms HSA supervision, 2–5 ms ESC valve loop *(illustrative)*, 8–12 % CPU *(illustrative)* | `REQ-HSA-PERF-003` | `ITP-HSA-002` |
| `SWE.3` | `SWE3-HSA-IF-001` | RTE/VFB scaling, SI units, little-endian byte order, timeout and E2E verdict per PDU | `REQ-HSA-IF-003` | `UTP-HSA-DIA-001` |
| `SWE.4` | `SWE4-HSA-IF-001` | No dynamic allocation, const grade/hysteresis lookup, bounded CRC loop | `REQ-HSA-IF-001` | `UTP-HSA-SWE4-001` |

### 4.4 Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| `DOM` | `DOM-HSA-001` | UN R13-H 20 % parking hold, ISO 26262 HARA and UN R155/R156 governance | `REQ-CH-FUN-001`, `REQ-CH-FUN-005` | `ATP-HSA-DOM-001` |
| `SYS.1` | `SYS1-HSA-HW-001` | HSA hosted inside `EDGE-LOCAL` ESC/EBCM hydraulic modulator; no ZCU in hold loop | `G1`, `G5`, `ECU-CH-HSA` | `ATP-HSA-SYS1-001` |
| `SYS.2` | `SYS2-HSA-HW-001` | HW/SW allocation: IMU SPI, WSS inputs, solenoid drivers, pressure ADC, HSM, watchdog | `REQ-HSA-SAF-002`, `REQ-HSA-ENV-003` | `STP-HSA-HWE-001` |
| `HWE.1` | `HWE1-HSA-001` | WSS current-mode open/short detection and dual pressure sensor ADC | `REQ-HSA-ENV-001` | `STP-HSA-008`, `STP-HSA-003` |
| `HWE.2` | `HWE2-HSA-001` | Dual-rail power, eFuse isolation, load-dump clamp, lockstep core, independent watchdog | `REQ-HSA-SAF-002`, `REQ-HSA-ENV-002` | `STP-HSA-009` |
| `HWE.3` | `HWE3-HSA-001` | UN R10 layout, thermal derate sensor and passive hydraulic fallback preservation | `REQ-HSA-ENV-001`, `REQ-HSA-ENV-004` | `ATP-HSA-007` |

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture inside the merged ESC/EBCM host: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (IMU/WSS/pressure/solenoid drivers) -> MCAL. Four ASIL-D SWCs derived from the D2 ancestors are shown below.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    GRADE["SWC CH HSA GRADE grade and standstill estimator"]
    HOLD["SWC CH HSA HOLD hold state and guarded arbitration"]
    REL["SWC CH HSA REL launch hysteresis and release ramp"]
    DIA["SWC CH HSA DIA E2E diagnostics and calibration"]
  end
  subgraph RTE["RTE and VFB"]
    E2ET["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM calibration and variant coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    PRESSD["Wheel pressure and WSS drivers"]
    SOL["Inlet and outlet solenoid drivers"]
    IMUD["IMU SPI and CAN FD driver"]
  end
  DIA <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> GRADE
  VFB <--> HOLD
  VFB <--> REL
  VFB <--> DIA
  GRADE -->|"grade and standstill"| HOLD
  REL -->|"launch torque release"| HOLD
  DIA -->|"E2E verdict and drive torque"| GRADE
  DIA -->|"E2E verdict"| HOLD
  HOLD -->|"guarded hold pressure"| SOL
  PRESSD --> GRADE
  PRESSD --> HOLD
  IMUD --> DIA
  DEM <--> HOLD
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> DIA
  WDG --> HOLD
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-HSA-GRADE` | Grade, standstill, vehicle-mass proxy and pressure plausibility estimation | `SWC-CH-HSA-GRADE` | ASIL-D | `Task_HsaEst` 10 ms | 0.6 ms |
| `SWC-CH-HSA-HOLD` | Hold eligibility, dual-inverted enable gate, safe-state release and warning | `SWC-CH-HSA-HOLD` | ASIL-D | `Task_HsaMon` 10 ms on monitor core | 0.5 ms |
| `SWC-CH-HSA-REL` | Launch-torque hysteresis, rollback observer and bounded pressure ramp | `SWC-CH-HSA-REL` | ASIL-D | `Task_HsaRel` 10 ms | 0.7 ms |
| `SWC-CH-HSA-DIA` | E2E/SecOC port supervision, UDS/DoIP, Dem events, calibration and signed variant coding | Derived from `SWE-CH-001/002` | ASIL-D / SEC | `Task_Dia` 10 ms + event-triggered UDS | 0.5 ms |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-CH-HSA-GRADE` — Grade and Standstill Estimation

**Purpose:** estimate road gradient, confirm true standstill (zero wheel rotation, brake pressure applied, no driveline creep), cross-check IMU longitudinal acceleration against wheel-speed derivative and publish `CH_HSA_GradeEst` with a validity bitfield. **Implements**: `REQ-HSA-FUN-002`, `REQ-HSA-IF-003`.

```mermaid
flowchart LR
  IMU["IMU longitudinal accel E2E P04"] --> FILT["Low pass and bias offset compensation"]
  WSS["Four wheel speeds"] --> VREF["Reference speed and standstill detector"]
  PRESS["Wheel and master pressure"] --> PCHK["Pressure hold plausibility"]
  VREF --> GRADE["Grade theta estimate from Ax while stationary"]
  FILT --> GRADE
  GRADE --> DEAD["Flat ground deadband inhibit"]
  PCHK --> VALID["Grade validity bitfield"]
  DEAD --> OUT1["Port CH_HSA_GradeEst percent"]
  VALID --> OUT2["Port CH_HSA_StandstillValid"]
```

```mermaid
flowchart TD
  START["10 ms grade estimation runnable"] --> E2E{"IMU and WSS E2E OK"}
  E2E -->|"NO"| SAFE["Fail safe: grade invalid, inhibit hold arming, Dem U0100 or C0040"]
  E2E -->|"YES"| STAND{"All wheel speeds near zero and brake pressure above threshold"}
  STAND -->|"NO"| INH["Clear standstill, allow normal release"]
  STAND -->|"YES"| BIAS{"IMU accel vs wheel derivative consistent"}
  BIAS -->|"NO"| SAFE
  BIAS -->|"YES"| DEAD{"Abs grade above flat deadband"}
  DEAD -->|"NO"| INH
  DEAD -->|"YES"| PUB["Publish grade and standstill valid"]
  SAFE --> OUT["Publish degraded state to HOLD and DIA"]
  INH --> OUT
  PUB --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant IMU as IMU sensor over SPI
  participant DIA as SWC CH HSA DIA
  participant GRADE as SWC CH HSA GRADE
  participant HOLD as SWC CH HSA HOLD
  participant REL as SWC CH HSA REL
  IMU->>DIA: Longitudinal accel P04 E2E frame
  DIA->>GRADE: Validated accel plus WSS and pressure
  GRADE->>GRADE: Standstill debounce and grade estimate
  GRADE->>HOLD: CH_HSA_GradeEst and StandstillValid
  GRADE->>REL: Grade for launch hysteresis calculation
  Note over IMU,HOLD: Inject IMU E2E CRC fault at standstill on grade
  DIA-->>GRADE: E2E FAIL on IMU P04
  GRADE->>HOLD: GradeValid false
  GRADE->>DIA: Dem C0040 plus freeze frame
  HOLD->>HOLD: Clear dual-inverted hold enable and release any hold
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_IMU_Ax`, `CH_WSS_1..4` | m/s², rad/s | E2E P04 via `SWC-CH-HSA-DIA` | 10 ms *(illustrative)* |
| In | `CH_ESC_PressAct`, `CH_PED_Demand_a/b` | bar, m/s² | Internal ASIL-D VFB + E2E P05 | 5–10 ms *(illustrative)* |
| Out | `CH_HSA_GradeEst`, `CH_HSA_StandstillValid` | %, bool | Internal ASIL-D VFB -> `HOLD`, `REL` | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_HsaEst` 10 ms *(illustrative)*, WCET 0.6 ms *(illustrative)*; calibration: standstill speed threshold 0.1 m/s *(illustrative)*, IMU offset learn window, grade deadband +/-1.5 % *(illustrative)*, standstill debounce 200 ms *(illustrative)*; NvM with signature and variant binding.

**Failure modes and DTC / UDS** *(all hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| IMU bias / E2E failure | CRC/counter fail or accel divergence | Grade invalid, inhibit HSA hold | `C0040`, `U0100`, `0x19` freeze frame |
| Wheel-speed implausibility | Divergence > 20 % *(illustrative)* for > 100 ms | Standstill invalid, release hold | `C0035`–`C0050` |
| Brake pressure sensor drift | Master vs wheel pressure mismatch | Inhibit hold arming, retain service brake | `C1095` |

### 6.2 `SWC-CH-HSA-HOLD` — Hold State and Guarded Arbitration

**Purpose:** own the HSA operating mode, verify all arming preconditions and E2E verdicts, maintain dual-inverted hold-enable storage and command ESC/EBCM valve isolation for pressure hold. Any plausibility loss immediately takes the fail-safe release branch. **Implements**: `REQ-HSA-FUN-001`, `REQ-HSA-SAF-003`, `REQ-HSA-SAF-004`.

```mermaid
flowchart LR
  GRADE["Grade and standstill valid"] --> ELIG["Hold eligibility AND gate"]
  PED["Dual pedal demand and selector"] --> ELIG
  E2E["E2E and SecOC verdicts"] --> ELIG
  REL["ReleaseOk from SWC CH HSA REL"] --> ELIG
  ELIG --> INV["Dual inverted enable gate"]
  INV --> CMD["Guarded CH_HSA_HoldCmd bar"]
  INV -->|"FAIL"| SAFE["Fail safe release hold keep service brake"]
  CMD --> VALVES["ESC EBCM inlet and outlet valves"]
  WDG["WdgM supervision"] --> INV
```

```mermaid
flowchart TD
  START["10 ms hold arbitration runnable"] --> INV{"Dual inverted hold enable words valid"}
  INV -->|"NO"| SAFE["Fail safe: zero hold command, service brake normal, yellow warning"]
  INV -->|"YES"| E2E{"All input E2E and SecOC verdicts OK"}
  E2E -->|"NO"| SAFE
  E2E -->|"YES"| ELIG{"Grade above deadband and standstill confirmed"}
  ELIG -->|"NO"| NOHOLD["Hold not armed"]
  ELIG -->|"YES"| PED{"Brake pedal released and drive selected"}
  PED -->|"NO"| ARM["Arm hold pressure request"]
  PED -->|"YES"| RELCHK{"ReleaseOk from SWC CH HSA REL"}
  ARM --> RELCHK
  RELCHK -->|"NO"| HOLD["Maintain guarded hold"]
  RELCHK -->|"YES"| RAMP["Request bounded release ramp"]
  SAFE --> DIA["Dem event and lamp via SWC CH HSA DIA"]
  NOHOLD --> DIA
  HOLD --> DIA
  RAMP --> DIA
```

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant PED as ECU CH PED
  participant HOLD as SWC CH HSA HOLD
  participant REL as SWC CH HSA REL
  participant ESC as ESC EBCM hydraulic valves
  participant DIA as SWC CH HSA DIA
  DRV->>PED: Release brake pedal on upgrade
  PED->>HOLD: Dual demand drop E2E P05
  HOLD->>HOLD: Check dual-inverted enable and grade validity
  HOLD->>ESC: Guarded CH_HSA_HoldCmd isolation pressure
  REL->>HOLD: Launch torque below hysteresis, ReleaseOk false
  Note over PED,ESC: Inject pressure sensor plausibility fault
  DIA-->>HOLD: SensorState DEGRADED
  HOLD->>ESC: Clear both enable words and zero hold command
  HOLD->>DIA: Dem C1095 plus yellow HSA warning request
  ESC-->>DRV: Conventional service braking retained
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_HSA_GradeEst`, `CH_HSA_StandstillValid` | %, bool | Internal ASIL-D VFB | 10 ms *(illustrative)* |
| In | `CH_PED_Demand_a/b`, `CH_VCU_DriveTorqueAct`, `CH_HSA_ReleaseOk` | m/s², Nm, bool | E2E P05 + internal VFB | 10 ms *(illustrative)* |
| Out | `CH_HSA_HoldCmd`, `CH_HSA_State`, `CH_HSA_WarnReq` | bar, enum, bool | Guarded VFB -> ESC valve driver and `DIA` | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_HsaMon` 10 ms *(illustrative)* on independent monitor core, WCET 0.5 ms *(illustrative)*; calibration: hold pressure ceiling, stuck-hold timeout 3 s *(illustrative)*, yellow-warning debounce 500 ms *(illustrative)*.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Stuck hold / release timeout | `HOLD` active > 3 s after ReleaseOk *(illustrative)* | Clear enable words, release hold, warn | `C1095`, `0x19` freeze frame |
| Dual-inverted enable mismatch | `enable != MAGIC` or `enable_inv != INVERSE` | Force zero hold command, Dem report | `B1342` *(illustrative)* |
| Watchdog / task overrun | WdgM deadline miss | Fail-silent release, ESC base braking retained | `U0100`, `0x19` |

### 6.3 `SWC-CH-HSA-REL` — Launch Hysteresis and Release Ramp

**Purpose:** compute the grade-dependent drive-torque release threshold, observe actual rearward motion during the transition and command a bounded pressure release ramp that avoids rollback and drive/brake fighting. **Implements**: `REQ-HSA-FUN-003`, `REQ-HSA-PERF-001`.

```mermaid
flowchart LR
  GRADE["CH_HSA_GradeEst percent"] --> HYST["Grade torque hysteresis model"]
  VCU["CH_VCU_DriveTorqueAct Nm"] --> CMP{"Drive torque above hysteresis"}
  HYST --> CMP
  WSS["Wheel speed and accel"] --> OBS["Rollback observer"]
  CMP -->|"YES"| RAMP["Bounded pressure release ramp"]
  CMP -->|"NO"| KEEP["Hold pressure"]
  OBS -->|"Rollback above limit"| RAMP
  RAMP --> OUT["Port CH_HSA_ReleaseOk and ramp rate"]
  KEEP --> OUT
```

```mermaid
flowchart TD
  START["10 ms launch release runnable"] --> GVALID{"Grade estimate valid"}
  GVALID -->|"NO"| SAFE["Fail safe: ReleaseOk false, HOLD clears enable and releases"]
  GVALID -->|"YES"| TORQ{"Drive torque above m g sin theta plus margin"}
  TORQ -->|"NO"| ROLL{"Observed rollback beyond calibrated threshold"}
  ROLL -->|"YES"| SAFE
  ROLL -->|"NO"| KEEP["ReleaseOk false: maintain hold"]
  TORQ -->|"YES"| RATE{"Ramp rate within calibrated limit"}
  RATE -->|"NO"| CLIP["Clip ramp to limit and continue"]
  RATE -->|"YES"| REL["ReleaseOk true: progressive release"]
  CLIP --> REL
  SAFE --> DONE["Report state and Dem if persistent"]
  KEEP --> DONE
  REL --> DONE
```

```mermaid
sequenceDiagram
  autonumber
  participant VCU as ECU PT VCU
  participant GRADE as SWC CH HSA GRADE
  participant REL as SWC CH HSA REL
  participant HOLD as SWC CH HSA HOLD
  participant ESC as ESC EBCM pressure loop
  VCU->>REL: CH_VCU_DriveTorqueAct Nm E2E P05
  GRADE->>REL: Grade 15 percent valid
  REL->>REL: Compute hysteresis torque plus rollback margin
  REL->>HOLD: ReleaseOk false while torque below threshold
  HOLD->>ESC: Maintain hold pressure
  VCU->>REL: Drive torque crosses hysteresis
  REL->>HOLD: ReleaseOk true plus bounded ramp rate
  HOLD->>ESC: Progressive valve release
  ESC-->>REL: Wheel pressure feedback and zero rollback
  Note over VCU,ESC: Inject stale drive-torque E2E timeout
  REL->>HOLD: Torque invalid, ReleaseOk false with safe release request
  HOLD->>ESC: Clear hold enable and preserve driver service braking
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_VCU_DriveTorqueAct`, `CH_HSA_GradeEst` | Nm, % | E2E P05 + internal VFB | 10 ms *(illustrative)* |
| In | `CH_WSS_1..4`, `CH_ESC_PressAct` | rad/s, bar | Internal ASIL-D VFB | 5–10 ms *(illustrative)* |
| Out | `CH_HSA_ReleaseOk`, `CH_HSA_RampRate` | bool, bar/s | Internal ASIL-D VFB -> `HOLD` | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_HsaRel` 10 ms *(illustrative)*, WCET 0.7 ms *(illustrative)*; calibration: mass proxy *(assumption)*, driveline efficiency eta, torque margin, pressure ramp bar/s, rollback threshold m *(illustrative)*; NvM signed and variant bound.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Stale drive torque | E2E timeout > 100 ms *(illustrative)* | ReleaseOk false and safe release branch | `U0293` |
| Rollback observer threshold exceed | Rearward speed > 0.2 m/s *(illustrative)* | Escalate release or cancel hold with warning | `C0040` |

### 6.4 `SWC-CH-HSA-DIA` — E2E, Diagnostics and Calibration Gateway

**Purpose:** supervise external PDU E2E/SecOC, implement UDS/DoIP services, report Dem events with freeze frames, publish RXSWIN DIDs and enforce authenticated workshop safing. **Implements**: `REQ-HSA-DIA-001..004`, `REQ-HSA-SEC-003/004`, `REQ-HSA-VAR-004`.

```mermaid
flowchart LR
  CAN["CAN FD and DoIP"] --> DCM["Dcm UDS server"]
  DCM --> AUTH{"0x27 or 0x29 and standstill safing"}
  AUTH -->|"PASS"| RW["0x2E calibration and 0x31 routines"]
  AUTH -->|"FAIL"| NRC["NRC 0x33 or 0x34 and security event"]
  CAN --> E2E["E2E P04 P05 and SecOC checks"]
  E2E -->|"PASS"| VFB["Validated VFB ports"]
  E2E -->|"FAIL"| DEM["Dem event and E2E state FAIL"]
  DEM --> LAMP["Yellow HSA ESC lamp via cluster"]
  NVM["NvM signed variant coding"] --> RW
```

```mermaid
flowchart TD
  START["UDS request or periodic E2E check"] --> E2E{"CRC counter timeout and MAC valid"}
  E2E -->|"NO"| SAFE["Fail safe: E2E FAIL to HOLD, Dem U0100, yellow warning"]
  E2E -->|"YES"| SVC{"Service is 0x2E or 0x31"}
  SVC -->|"NO"| OK["Read 0x22 0x19 or session 0x10"]
  SVC -->|"YES"| AUTH{"0x27 or 0x29 authenticated and standstill safing"}
  AUTH -->|"NO"| NRC["Send NRC 0x33 or 0x34, log security event"]
  AUTH -->|"YES"| EXEC["Execute signed calibration or routine with abort on motion"]
  SAFE --> END["Update Dem and freeze frame"]
  NRC --> END
  OK --> END
  EXEC --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester over DoIP
  participant DIA as SWC CH HSA DIA
  participant HOLD as SWC CH HSA HOLD
  participant NVM as NvM and HSM
  TST->>DIA: 0x31 RoutineControl grade learn
  DIA->>DIA: Check session and standstill safing
  DIA-->>TST: NRC 0x34 without 0x27 or 0x29 authentication
  TST->>DIA: 0x29 Authentication plus 0x31 routine
  DIA->>HOLD: Request hold inhibit during routine
  HOLD-->>DIA: Inhibit granted at standstill
  DIA->>NVM: Verify calibration signature and store learned offset
  DIA-->>TST: Positive response and RXSWIN DID
  Note over TST,NVM: Inject vehicle motion during routine
  DIA->>HOLD: Abort routine and restore guarded hold
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD / DoIP PDUs, `CH_HSA_State`, Dem events | PDU, enum, event | E2E P04/P05 + SecOC + `0x27`/`0x29` | Event / 10 ms |
| Out | Validated VFB ports, warning request, RXSWIN DIDs | bool, string | Internal ASIL-D VFB + UDS | Event |

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E / SecOC loss | CRC/counter/MAC/freshness fail | E2E FAIL to `HOLD`, cancel ADS hold | `U0100`, `U0293` |
| Unauthenticated calibration write | `0x2E`/`0x31` without `0x27`/`0x29` | Reject with NRC `0x33`/`0x34`, log event | Security DID |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant PED as ECU CH PED
  participant GRADE as SWC CH HSA GRADE
  participant HOLD as SWC CH HSA HOLD
  participant REL as SWC CH HSA REL
  participant DIA as SWC CH HSA DIA
  participant ESC as ESC EBCM hydraulic valves
  DRV->>PED: Stop on 15 percent grade and release brake pedal
  PED->>DIA: Dual demand E2E P05
  DIA->>GRADE: Validated IMU WSS pressure
  GRADE->>HOLD: Grade 15 percent and standstill valid
  HOLD->>ESC: Guarded hold pressure request
  REL->>HOLD: ReleaseOk false until launch torque crosses hysteresis
  Note over PED,ESC: Inject wheel-speed sensor open plus IMU E2E CRC fault
  GRADE->>DIA: Dem C0035 after debounce threshold illustrative
  DIA->>HOLD: E2E FAIL on IMU P04 and sensor degraded
  HOLD->>ESC: Clear both enable words and release hold within hazard derived FTTI
  HOLD->>DIA: Request yellow HSA ESC warning and freeze frame
  DIA-->>DRV: Yellow warning lamp via cluster gateway
  ESC-->>DRV: Conventional hydraulic service braking retained
  Note over HOLD,DIA: Ignition cycle and authenticated workshop repair
  DIA->>GRADE: E2E healthy and sensor replaced confirmation
  GRADE->>HOLD: Grade and standstill plausibility restored
  HOLD->>ESC: Re enable guarded hold after self test
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`HSA_HoldGate`):** ports `GradePct`, `StandstillValid`, `PedalDemand_a/b`, `E2EStatus`, `ReleaseOk`, `HoldPressureActual`; runnable `RE_HsaHoldGate_10ms`; internal data `uint16 hold_enable`, `uint16 hold_enable_inv`, `uint16 dem_bitmask`, `uint16 hold_timeout_ms`; return codes `HSA_OK (0)`, `HSA_NOT_OK (1)`, `HSA_RELEASED (2)`; error handling = clear both enable words, zero hold command, report Dem, keep conventional hydraulic braking; static allocation and bounded loops only.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, dual-inverted safety storage, E2E and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Hsa_Types.h"

#define HSA_ENABLE_MAGIC        (0xA55AU)
#define HSA_ENABLE_INVERSE      (0x5AA5U)
#define HSA_OK                  (0U)
#define HSA_NOT_OK              (1U)
#define HSA_RELEASED            (2U)
#define HSA_HOLD_TIMEOUT_MS     (3000U)  /* illustrative */
#define HSA_TASK_PERIOD_MS      (10U)    /* illustrative */

static uint16 Hsa_HoldEnable;
static uint16 Hsa_HoldEnableInv;
static uint16 Hsa_HoldTimeoutMs;

static void Hsa_ClearEnable(void)
{
    Hsa_HoldEnable = 0U;
    Hsa_HoldEnableInv = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Hsa_HoldGate_10ms(const Hsa_GradeType *grade,
                        uint16 e2e_status,
                        uint8 release_ok,
                        uint16 pedal_valid,
                        uint8 * const hold_cmd)
{
    uint8 ret = HSA_OK;

    if ((grade == NULL_PTR) || (hold_cmd == NULL_PTR)) {
        Hsa_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_HSA_B1342, DEM_EVENT_STATUS_FAILED);
        return HSA_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (pedal_valid == 0U)) {
        Hsa_ClearEnable();
        *hold_cmd = 0U;
        (void)Dem_ReportErrorStatus(DEM_EVENT_HSA_E2E, DEM_EVENT_STATUS_FAILED);
        return HSA_NOT_OK;
    }
    if ((grade->StandstillValid == 0U) || (grade->GradeValid == 0U)) {
        Hsa_ClearEnable();
        *hold_cmd = 0U;
        (void)Dem_ReportErrorStatus(DEM_EVENT_HSA_C0040, DEM_EVENT_STATUS_FAILED);
        return HSA_NOT_OK;
    }
    if ((Hsa_HoldEnable != HSA_ENABLE_MAGIC) ||
        (Hsa_HoldEnableInv != HSA_ENABLE_INVERSE)) {
        *hold_cmd = 0U;
        return HSA_NOT_OK;
    }
    if (release_ok != 0U) {
        Hsa_ClearEnable();
        Hsa_HoldTimeoutMs = 0U;
        *hold_cmd = 0U;
        ret = HSA_RELEASED;
    } else {
        Hsa_HoldTimeoutMs += HSA_TASK_PERIOD_MS;
        if (Hsa_HoldTimeoutMs > HSA_HOLD_TIMEOUT_MS) {
            Hsa_ClearEnable();
            *hold_cmd = 0U;
            (void)Dem_ReportErrorStatus(DEM_EVENT_HSA_C1095, DEM_EVENT_STATUS_FAILED);
            ret = HSA_NOT_OK;
        } else {
            *hold_cmd = grade->HoldPressureCmd;
        }
    }
    return ret;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **`ECU-CH-HSA` is a functional vECU, not a separate production ECU.** Production consolidates ABS, TCS, ESC and hill-hold into one electronic brake control module, so `ECU-CH-HSA` must be implemented as an ASIL-D function inside `ECU-CH-ESC` / `ECU-CH-EBCM` with explicit signed variant coding and preserved `Implements` traces ([web-evidence G1](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). A standalone hill-hold box inserted between pedal and hydraulic modulator would add latency and a new common-cause failure point.
- **Hazard-derived FTTI replaces the blanket 20 ms budget (G-11).** The parent web-evidence explicitly rejects a single 10–20 ms FTTI for all chassis functions: published RWS ASIL-D work derives a **113 ms** combined reaction budget (13 ms actuator at rated rotation speed + 100 ms ESP FTT) from [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), while EPS unwanted steering is "in the order of milliseconds" ([web-evidence §3 and G11](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). HSA rollback depends on grade, mass and driveline torque rise, so its FDTI/FRTI must be derived per safety goal and validated by HIL/track, with ISO 26262-4:2018 6.4.2 emergency-operation tolerance documented where the safe state is supply-dependent ([ISO 26262-4 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26).
- **20 % gradient is a regulated parking-hold anchor, not an HSA calibration value.** UN R13-H Annex 3 requires parking brake hold on a 20 % up/down gradient and service Type-0 6.43 m/s² with <= 0.6 s worst-axle response ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26); the 0.05 m roll-back allowance in `REQ-CH-FUN-003` is an *(illustrative)* OEM acceptance target, not a regulatory threshold.
- **Do not build the safety case on a clamp-load sensor.** Production motor-on-caliper EPBs generally infer clamp force from motor current; cold grease at -25 C can cut inferred clamp by about 30 % with no sensor fault ([EPB clamp-force worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26). HSA handover to `ECU-CH-EPB` at standstill therefore needs temperature/ageing compensated current-to-force calibration and a grade margin, not a perfect-force assumption.
- **E2E is detection only.** AUTOSAR E2E Profile 4 (12-byte header, CRC-32P4, 16-bit counter, 32-bit Data ID) and Profile 5 (3-byte header, CRC-16 0x1021, 8-bit counter, implicit 16-bit Data ID) require consumer-side MaxDeltaCounter, timeout and fail-safe reaction ([AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26). Selecting P05 for 10 ms chassis cycles reduces bus load but still needs a quantitative residual-error argument for ASIL-D.

## References

1. ISO 26262-4:2018 — Road vehicles, functional safety, Part 4: Product development at the system level (6.4.2 FTTI, FHTI and emergency operation tolerance time interval) — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf) — accessed 2026-12-26.
2. ISO 26262-5:2018 — Part 5: Product development at the hardware level (PMHF, SPFM, LFM targets) — [iso.org](https://www.iso.org/standard/68387.html), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf) — accessed 2026-12-26.
3. ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses (Clauses 5–7, decomposition and coexistence) — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
4. UN Regulation No. 13-H 02 series (EU 2026/502) — Type-0 6.43 m/s², <= 0.6 s response, 20 % gradient parking hold, ETBS and EMC — [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
5. AUTOSAR FO E2E Protocol Specification R24-11 — Profiles 4 and 5 header cost, CRC polynomials, counters, Data ID, little-endian encoding — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
6. AUTOSAR FO Security Overview R24-11 — SecOC MAC + freshness and E2E complementarity — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — Cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UNECE UN R156 (SUMS) — [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
8. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
9. EP2999614A1 — Rear wheel steering control (hazard-derived 113 ms FTTI method) — [patents.google.com](https://patents.google.com/patent/EP2999614A1/en) — accessed 2026-12-26.
10. EPB clamp force from motor current at low temperature (worked cold-grease example) — [iso26262.academy](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate) — accessed 2026-12-26.
11. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web-evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, `HAZ-HSA-001/002` and item-level ASIL-D/FTTI derivation are not public: ASIL-D, hazard-derived FTTI 40–80 ms, 0.05 m rollback allowance and `B(D)+B(D)`-style independence claims are *(illustrative)* / *(assumption)* pending sign-off.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, hold hysteresis torque margin, ramp rate, stuck-hold timeout 3 s, grade deadband +/-1.5 % and power/memory figures are *(illustrative)* / *(assumption)*.
- Exact E2E profile assignment per merged ESC/EBCM PDU, ADS standstill hold authorization policy, heavy-vehicle mass/trailer estimator and `ECU-CH-EBCM` merge trace-boundary conditions require system-level integration agreement with the D2 domain owner.

