# ECU-CH-EPB ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-epb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-epb.md).

# ECU-CH-EPB — Electronic Parking Brake ECU: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-EPB` — Electronic Parking Brake ECU (input `USER-20`) · **Domain SWC ancestors:** `SWC-CH-EPB-CTRL`, `SWC-CH-EPB-CLAMP`, `SWC-CH-EPB-SAFETY`  
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, caliper dyno and ZCU partition sign-off *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) · [D2 architecture engineering detail](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII with no HTML line-break tags; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-EPB` is the ASIL-D parking-brake supervision and dual-rear-caliper drive function hosted in a **hardware-isolated ASIL-D partition of `ZCU-RL`** (gates `G2+G4`). It receives driver park-switch, auto-hold and post-crash standstill hold requests over E2E-protected CAN FD, drives two independent rear motor-on-caliper H-bridges with motor-current and position feedback, infers clamp force from motor current through a temperature/ageing compensated model, and holds the clamps mechanically without current via a self-locking spindle. Release is interlocked to driver intent, service-brake availability, drive torque and an authenticated workshop safing state.

**Working concept in one sentence:** validate park/hold request and standstill -> drive dual rear caliper motors to target current-derived clamp -> verify holding force margin on the regulated 20 % gradient -> latch self-locking spindle and supervise independent `PWR-LV-CRITICAL` hold supply -> on clamp loss, supply loss or partition FFI violation re-apply or request `ECU-CH-BBW` hold and warn the driver.

Regulatory anchor: UN R13-H Annex 3 requires the parking brake to hold the vehicle stationary on a **20 % up and down gradient**, and UN R13-H 02 (EU 2026/502) adds an ETBS energy-reserve ladder (8 full applications then 9th secondary, red warning, acoustic signal no later than 60 s, low-energy emergency function to <= 20 km/h within 60 s) that makes EPB the final standstill hold after low-energy deceleration ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26). Production reality: motor-on-caliper EPBs mostly have **no clamp-load sensor**; clamp is inferred from motor current and cold grease raises gear friction enough to cut inferred clamp by about **30 % at -25 C** with no sensor fault ([EPB clamp-force worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26).

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-EPB` — Electronic Parking Brake ECU | Master catalogue §3 `USER-20` |
| Host | `ZCU-RL` hardware-isolated ASIL-D partition; dual caliper H-bridge power stage on independent `PWR-LV-CRITICAL` CRIT-2 feed; no HPC or comfort task in the clamp loop | Master catalogue §3; D2 `G2+G4`; [web-evidence G4](../web-evidence/02-chassis-braking-dynamics.md) |
| SoC class | S32K3-class 32-bit safety MCU with lockstep core, Memory Protection Unit (MPU), hardware safety monitor and HSM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS with timing protection and MPU-backed ASIL-D partition, COM/CAN FD, LIN for local caliper/switch I/F, E2E Profile 5 (park request, clamp status) and Profile 4 (VDC/EDS safety status), Dem/Dcm, FiM, NvM, WdgM, Csm/SecOC | Protocol §2; [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D *(illustrative pending OEM HARA)*; item-level reference PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 %; coexistence with QM zonal tasks permitted **only** with MPU/timing/communication FFI evidence | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-6:2018 7.4.8–7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26 |
| FTTI / cycle | **Hazard-derived** FTTI, not a blanket 100 ms: loss-of-hold rollback on 20 % gradient and unintended-release hazards derive FDTI/FRTI from grade, vehicle mass and caliper release dynamics *(illustrative 100–300 ms for supervision; mechanical self-lock retains clamp without power)*; 10 ms EPB control cycle, 5 ms VDC safety status *(illustrative)* | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply; 9–16 V full performance *(assumption)*; cold-crank dip to 6 V *(illustrative)*; dual rear motor peak 20–30 A each during apply *(illustrative)*; independent `PWR-LV-CRITICAL` CRIT-2 hold supply; one eFuse trip shall not remove both primary `BBW` and EPB hold | `REQ-CH-ENV-002`, `REQ-CH-ENV-003`; ISO 16750 / LV 124 qualification target |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; -40 to +85 C operating ambient; current-to-clamp model must cover cold grease at -25 C where ~30 % clamp loss occurs at unchanged current cut-off ([worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26) | `REQ-CH-ENV-004`, [web-evidence G5](../web-evidence/02-chassis-braking-dynamics.md) |
| Compute / memory budget | ~10–15 % CPU in isolated partition, 256–512 KB Flash, 64–128 KB RAM, 16 KB NvM clamp-map calibration + DTC freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): EPB hold after UN R13-H 02 low-energy emergency stop and regen-unavailable standstill; `VAR-PSUV-001`: ADS/MRM post-stop hold on SecOC command; `VAR-CVAN-001`: heavy derivative with trailer grade-hold margin *(assumption)*; in integrated BBW variants EPB control may be packaged inside the brake module while retaining `ECU-CH-EPB` IDs and `Implements` traces | `REQ-CH-VAR-001..004`; [web-evidence G1](../web-evidence/02-chassis-braking-dynamics.md) |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-EPB` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, hazard-derived FTTI, fail-safe clamp actuator loop | **PASS — binding for partition** | No Ethernet/HPC/ZCU QM task in hold or release loop |
| `G2` | Regional rear I/O, dual caliper motors, local power switching | **PASS — hosting gate** | Host in `ZCU-RL` with local high-current rear H-bridges |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration | Delegated | `ECU-CH-VDC` and `ECU-CH-BBW` provide vehicle intent; EPB executes |
| `G4` | Safety redundancy / ASIL-D coexistence with QM zonal tasks | **PASS — conditional** | MPU-backed hardware isolation, FFI evidence per ISO 26262-6/-9, independent CRIT-2 hold rail |
| `G5` | Certified legacy algorithm or integrated brake packaging | Conditional | May merge into BBW/EBCM controller only with signed coding and retained DTC ownership |

```mermaid
flowchart TD
  START["Candidate function EPB rear clamp hold"] --> G1{"G1 ASIL D and fail safe actuator"}
  G1 -->|"YES"| SAFE["Bind ASIL D safety partition"]
  G1 -->|"NO"| G2{"G2 regional rear I O"}
  G2 -->|"YES"| ZCU["Host in ZCU RL"]
  G2 -->|"NO"| EDGE["Retain dedicated edge ECU"]
  SAFE --> G2
  ZCU --> G4{"G4 MPU isolation and independent hold rail"}
  EDGE --> G4
  G4 -->|"YES"| PART["ZCU RL hardware isolated ASIL D partition plus CRIT 2"]
  G4 -->|"NO"| REP["Reparent to safety island or add MPU evidence"]
  PART --> G5{"G5 integrated brake packaging"}
  REP --> G5
  G5 -->|"YES"| MERGE["Merge into brake controller keeping EPB IDs"]
  G5 -->|"NO"| KEEP["Keep ECU CH EPB ZCU RL partition"]
```

```mermaid
flowchart LR
  subgraph INP["Demand and sensing"]
    SW["Driver park switch and auto hold"]
    VDC["ECU CH VDC hold authority"]
    BBW["ECU CH BBW service brake status"]
    SRS["ECU CH SRS crash and post crash flag"]
    WSS["Wheel speed and standstill"]
    TEMP["Caliper temperature and supply voltage"]
  end
  subgraph ECU["ECU CH EPB ASIL D ZCU RL partition"]
    CTRL["SWC CH EPB CTRL"]
    CLAMP["SWC CH EPB CLAMP"]
    SAFETY["SWC CH EPB SAFETY"]
    DIA["SWC CH EPB DIA"]
    RTE["AUTOSAR CP RTE MPU and E2E Transformer"]
  end
  subgraph ACT["Dual rear caliper actuators"]
    HBL["Left rear H bridge and motor"]
    HBR["Right rear H bridge and motor"]
    CURL["Left current and position feedback"]
    CURR["Right current and position feedback"]
  end
  SW -->|"LIN or CAN FD E2E P05"| DIA
  VDC -->|"Hold authority E2E P04"| DIA
  BBW -->|"Service status E2E P05"| DIA
  SRS -->|"Crash flag E2E P04 and SecOC"| DIA
  WSS --> DIA
  TEMP --> CLAMP
  DIA --> RTE
  RTE --> CTRL
  RTE --> SAFETY
  CTRL -->|"Apply release target clamp"| CLAMP
  SAFETY -->|"Dual inverted drive enable"| HBL
  SAFETY -->|"Dual inverted drive enable"| HBR
  CLAMP -->|"Left and right duty"| HBL
  CLAMP -->|"Left and right duty"| HBR
  CURL --> CLAMP
  CURR --> CLAMP
  CURL --> SAFETY
  CURR --> SAFETY
  SAFETY -->|"Hold state and warning"| DIA
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-EPB-001` | Driver park apply and gradient hold | Driver | Park switch active, standstill confirmed | Dual caliper motor apply -> current-derived clamp reaches target for 20 % grade -> self-locking spindle holds without current -> yellow/red park tell-tale | ASIL-D *(illustrative)* | `UC-CH-007`, `REQ-CH-FUN-005`, `ECU-CH-EPB` |
| `UC-EPB-002` | Interlocked park release | Driver | Park switch release, service brake pressure available, drive torque below creep threshold, door/occupancy safing *(assumption)* | Verify interlocks -> unwind motors -> confirm residual drag < 1 Nm *(illustrative portfolio figure)* -> report released | ASIL-D *(illustrative)* | `UC-CH-007`, `REQ-CH-FUN-005`, `ECU-CH-EPB`, `ECU-CH-BBW` |
| `UC-EPB-003` | Auto-hold at traffic stop | Driver + `ECU-CH-VDC` | `VAR-CEV-001`/`VAR-PSUV-001`, standstill after service braking | VDC hold authority -> EPB clamps -> release on drive torque above hysteresis | ASIL-D *(illustrative)* | `UC-CH-007`, `REQ-CH-VAR-001`, `ECU-CH-EPB`, `ECU-CH-VDC` |
| `UC-EPB-004` | Post-crash or low-energy emergency standstill hold | `ECU-CH-SRS` / `ECU-CH-BBW` | Crash confirmed + safing, or UN R13-H 02 low-energy emergency function reduces speed to <= 20 km/h | Apply EPB at standstill on independent CRIT-2 feed -> hold even if primary BBW energy reserve depleted | ASIL-D *(illustrative)* | `UC-CH-006`, `UC-CH-012`, `REQ-CH-FUN-005`, `ECU-CH-EPB` |
| `UC-EPB-005` | Diagnostic clamp-model learn and fault degradation | Workshop / driver | UDS `0x31` clamp learn or motor H-bridge fault / cold-grease drift / rail loss | Authenticated `0x27`/`0x29` + standstill safing; on fault re-apply opposite caliper, request `BBW` hold, latch DTC and warn | ASIL-D / SEC *(illustrative)* | `UC-CH-012`, `REQ-CH-DIA-001..003`, `ECU-CH-EPB` |

```mermaid
flowchart TD
  REQ["Park auto hold or post crash hold request"] --> GATE{"E2E SecOC and safing valid"}
  GATE -->|"NO"| SAFE["Fail safe: keep current clamp state, request BBW hold and warn"]
  GATE -->|"YES"| STAND{"Standstill confirmed"}
  STAND -->|"NO"| SAFE
  STAND -->|"YES"| APPLY{"Apply requested"}
  APPLY -->|"YES"| DRIVE["Dual caliper apply with current to clamp model"]
  APPLY -->|"NO"| RELCHK{"Release interlocks satisfied"}
  RELCHK -->|"NO"| SAFE
  RELCHK -->|"YES"| UNWIND["Controlled release and residual drag check"]
  DRIVE --> VER{"Clamp margin for 20 percent grade"}
  VER -->|"NO"| SAFE
  VER -->|"YES"| LOCK["Self locking hold and CRIT 2 supervision"]
  UNWIND --> DONE["Released status and freeze frame"]
  LOCK --> DONE
```

```mermaid
stateDiagram-v2
  [*] --> BOOT_SELF_TEST
  BOOT_SELF_TEST --> RELEASED: MPU FFI and CRIT 2 self test pass
  BOOT_SELF_TEST --> LOCKOUT: Fatal partition or supply fault
  RELEASED --> APPLYING: Park auto hold or post crash hold request
  RELEASED --> RELEASE_INHIBIT: Release interlock conflict
  APPLYING --> HOLD_LOCKED: Target clamp reached plus grade margin
  APPLYING --> DEGRADED: Motor H bridge or clamp deviation fault
  HOLD_LOCKED --> RELEASING: Authenticated release interlocks pass
  HOLD_LOCKED --> DEGRADED: CRIT 2 loss or FFI violation
  RELEASING --> RELEASED: Residual drag check pass
  RELEASE_INHIBIT --> HOLD_LOCKED: Clamp re applied for safety
  DEGRADED --> HOLD_LOCKED: Healthy caliper re applied and BBW hold requested
  DEGRADED --> LOCKOUT: Persistent fault and ignition cycle
  LOCKOUT --> BOOT_SELF_TEST: Authenticated service reset
```

---

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-FUN-001` | SYS.1 / SWE.1 | Apply, hold and release both rear parking clamps with self-locking spindles and hold on a 20 % up/down gradient without supply current | UN R13-H Annex 3 parking hold; [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-005`, `UC-CH-007` | `ATP-EPB-001` 20 % grade hold; `STP-EPB-001` HIL | `UC-EPB-001` |
| `REQ-EPB-FUN-002` | SWE.1 / SWE.3 | Infer clamp force from motor current using a temperature, voltage and ageing compensated map, and drive dual H-bridges to target clamp without a mandatory clamp-load sensor | [EPB clamp-force worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26; [web-evidence G5](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-005` | `UTP-EPB-CLAMP-001`, `ATP-EPB-002` cold dyno | `UC-EPB-001`, `UC-EPB-005` |
| `REQ-EPB-FUN-003` | SWE.1 / SWE.3 | Interlock park release to driver command, `ECU-CH-BBW` service-brake availability, drive torque and standstill safing *(assumptions pending OEM calibration)* | [Design and Control of an Electric Park Brake](https://www.researchgate.net/publication/296664252_Design_and_Control_of_an_Electric_Park_Brake), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-005`, `REQ-CH-IF-003` | `ITP-EPB-003` interlock matrix | `UC-EPB-002` |
| `REQ-EPB-FUN-004` | SYS.2 / SWE.1 | On crash or UN R13-H 02 low-energy emergency stop, apply and hold EPB on independent CRIT-2 supply even if primary `BBW` reserve is depleted | [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26; [web-evidence G3](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `REQ-CH-PERF-004` | `ATP-EPB-005` 8+1 + emergency stop | `UC-EPB-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-PERF-001` | SYS.1 | Achieve 20 % up/down gradient hold with a current-derived clamp margin that tolerates -25 C cold-grease efficiency loss *(illustrative worked example ~30 % clamp loss at unchanged current)* | [EPB clamp-force worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-FUN-005`, `REQ-CH-ENV-004` | `ATP-EPB-002` cold/hot grade hold | `UC-EPB-001` |
| `REQ-EPB-PERF-002` | SYS.2 | Apply time 0.3–0.8 s and post-crash hold for 12 V window *(assumption pending caliper dyno and supply sizing)* | [web-evidence §3](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | ASIL-D / P1 *(assumption)* | `REQ-CH-PERF-001` | `ATP-EPB-003` apply-time dyno | `UC-EPB-001`, `UC-EPB-004` |
| `REQ-EPB-PERF-003` | SYS.2 / SWE.2 | Detect and react to clamp-loss, rail-loss or partition FFI faults within a **hazard-derived FTTI** *(illustrative 100–300 ms supervision budget; self-locking spindle provides mechanical hold endurance)* | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-001`, `REQ-CH-SAF-005` | `STP-EPB-003` fault-injection timing | `UC-EPB-005` |
| `REQ-EPB-PERF-004` | SWE.2 | Run EPB control at 10 ms and VDC safety status supervision at 5 ms *(illustrative)* with bounded jitter and WCET under ZCU bus load | `REQ-CH-PERF-003` | ASIL-D / P0 *(illustrative)* | `REQ-CH-PERF-003` | `ITP-EPB-002` timing trace | `UC-EPB-001`, `UC-EPB-004` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-SAF-001` | SYS.1 / HAZ | `HAZ-EPB-001` unintended park release on gradient; `HAZ-EPB-002` unintended clamp apply while moving; mapped to `SG-CH-01/05` *(OEM HARA pending)* | HARA of loss of parking hold and unintended deceleration | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-005`, `REQ-CH-SAF-001` | `ATP-EPB-SYS1-001`, `STP-EPB-003` | `UC-EPB-001`, `UC-EPB-005` |
| `REQ-EPB-SAF-002` | SYS.2 / HWE | Demonstrate MPU-backed ASIL-D / QM coexistence and FFI (memory, timing, communication, DMA) per ISO 26262-6/-9; otherwise EPB inherits the highest ASIL of the ZCU | [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26; [web-evidence G4](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 | `REQ-CH-SAF-005`, `G4` | `STP-EPB-004` MPU/WCET/FFI proof | `UC-EPB-005` |
| `REQ-EPB-SAF-003` | SWE.1 / SWE.3 | Dual-inverted motor-drive enable storage, dual H-bridge current feedback, independent CRIT-2 hold supply monitor and E2E verdict gate before any motor energisation | Defensive SSR pattern | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-003`, `SWE-CH-001` | `UTP-EPB-SAFETY-001`, `ITP-EPB-003` | `UC-EPB-005` |
| `REQ-EPB-SAF-004` | SYS.2 | Safe state on single caliper or partition fault = re-apply healthy caliper, request `ECU-CH-BBW` hydraulic hold, latch DTC and warn; never release both clamps on a single fault | [web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `REQ-CH-ENV-003` | `STP-EPB-003` dual-fault matrix | `UC-EPB-004`, `UC-EPB-005` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-SEC-001` | SYS.2 / HWE | HSM-rooted secure boot with signed A/B rollback-protected images on the ZCU-RL ASIL-D partition before enabling caliper drives | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-EPB-006` tampered image test | `UC-EPB-005` |
| `REQ-EPB-SEC-002` | SWE.2 | Protect park/hold requests and crash/post-crash flags with AUTOSAR E2E P04/P05 and SecOC MAC + freshness at the zonal gateway; protect Ethernet status with MACsec | [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-SEC-003` | `ITP-EPB-005` replay/forgery rejection | `UC-EPB-004`, `UC-EPB-005` |
| `REQ-EPB-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` clamp-map calibration writes and `0x31` release/learn routines unless UDS `0x27` SecurityAccess or `0x29` Authentication passes *and* standstill + service-brake safing holds *(assumption)* | `REQ-CH-SEC-004`; ISO 14229-1:2026 distinguishes `0x27` from `0x29` | ASIL-D / SEC-P0 | `REQ-CH-SEC-004` | `ITP-EPB-006` negative-response test | `UC-EPB-005` |
| `REQ-EPB-SEC-004` | SYS.2 | Block OTA activation while `EPB_APPLYING`, `EPB_HOLD` or post-crash hold is active; log security events to `ECU-SY-EDR` / IDS | [UN R156 01 series](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-D / SEC-P1 | `REQ-CH-SEC-003` | `ATP-EPB-006` OTA inhibition | `UC-EPB-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 | `REQ-CH-DIA-001`; ISO 14229-1:2026 `0x27` + `0x29` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-EPB-006` UDS conformance | `UC-EPB-005` |
| `REQ-EPB-DIA-002` | SWE.1 | Latch DTC + freeze frame for motor H-bridge open/short, current-to-clamp deviation, cold-map mismatch, CRIT-2 supply loss, partition FFI violation, E2E/SecOC loss and release-interlock fault; drive park warning lamp | `REQ-CH-DIA-002`; D2 baseline `C1A10` / `U0121` *(illustrative)* | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-EPB-003` fault injection | `UC-EPB-005` |
| `REQ-EPB-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for clamp-current learn, spindle travel learn and release-drag check only under authenticated standstill safing | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-EPB-007` routine abort on motion | `UC-EPB-005` |
| `REQ-EPB-DIA-004` | SYS.2 | Report RXSWIN, part-number and calibration-signature DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified parking software | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-EPB-006` RXSWIN check | `UC-EPB-005` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable auto-hold and UN R13-H 02 low-energy emergency standstill hold after regen/friction blend | [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-VAR-001` | `ATP-EPB-005` BEV emergency hold | `UC-EPB-003`, `UC-EPB-004` |
| `REQ-EPB-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, accept ADS/MRM standstill hold only with SecOC and ISO 21448 ODD validity; cancel on confidence loss | [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-VAR-002` | `STP-EPB-007` SOTIF trigger injection | `UC-EPB-004` |
| `REQ-EPB-VAR-003` | SYS.2 | In `VAR-CVAN-001`, select heavy-vehicle clamp target and trailer grade margin via signed variant coding *(assumption)* | `REQ-CH-VAR-003` | ASIL-D / P1 *(illustrative)* | `REQ-CH-VAR-003` | `ATP-EPB-007` heavy grade hold | `UC-EPB-001` |
| `REQ-EPB-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so any packaging merge into a brake controller never drops ASIL-D goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004`, [web-evidence G1](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-EPB-008` variant-matrix audit | `UC-EPB-005` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-IF-001` | SYS.2 / SWE.2 | Protect EPB CAN FD PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 (CRC-32P4, 16-bit counter, length, 32-bit Data ID), little-endian encoding on zonal bus | [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-IF-001`, `REQ-CH-IF-005` | `ITP-EPB-005` CRC/counter injection | `UC-EPB-001`, `UC-EPB-004` |
| `REQ-EPB-IF-002` | SWE.1 | Accept `CH_EPB_ApplyReq` only with valid E2E (+ SecOC for ADS/SRS paths) and heartbeat <= 100 ms *(illustrative)*; on timeout keep current clamp state and request `ECU-CH-BBW` hold | `REQ-CH-IF-004`, `REQ-CH-IF-005` | ASIL-D / P0 | `REQ-CH-IF-004`, `REQ-CH-IF-005` | `STP-EPB-005` timeout injection | `UC-EPB-004` |
| `REQ-EPB-IF-003` | SWE.2 | Publish `CH_EPB_ClampAct` (kN), `CH_EPB_HoldState` (enum), `CH_EPB_ReleaseOk` (bool), `CH_EPB_Health` (bitfield) and `CH_EPB_GradeMargin` (ratio) with explicit units and scaling | D2 §6 `ECU-CH-EPB` signal list | ASIL-D / P0 | `REQ-CH-IF-005`, D2 §6 | `ITP-EPB-002` signal matrix check | `UC-EPB-001`, `UC-EPB-002` |
| `REQ-EPB-IF-004` | HWE / SWE.1 | Supervise LIN park switch and dual rear motor H-bridge current/position feedback with open/short detection and timeout; passive self-locking spindle retains clamp on bus or logic loss | `REQ-CH-IF-005` | ASIL-D / P0 | `REQ-CH-IF-005`, `HWE-CH-002` | `STP-EPB-008` pin-level fault injection | `UC-EPB-001`, `UC-EPB-005` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot release clamps or drive motors unintentionally; TPMS/RF coexistence in `ZCU-RR`/`ZCU-RL` | `REQ-CH-ENV-001`; [UN R10 family](https://unece.org/transport/vehicle-regulations), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-EPB-009` EMC chamber | `UC-EPB-005` |
| `REQ-EPB-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without unintended clamp release or calibration loss | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-EPB-010` supply transient bench | `UC-EPB-005` |
| `REQ-EPB-ENV-003` | SYS.2 / HWE | Feed EPB hold from `PWR-LV-CRITICAL` CRIT-2 independent of comfort shedding; common-cause eFuse / 12 V / 48 V DC/DC FMEA shall prove one trip cannot remove both EPB hold and `BBW` braking | `REQ-CH-ENV-003`; [web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 | `REQ-CH-ENV-003`, `HWE-CH-003` | `STP-EPB-004` supply FMEA + injection | `UC-EPB-004` |
| `REQ-EPB-ENV-004` | HWE / SWE.1 | Qualify current-to-clamp model from -40 to +85 C including cold grease (-25 C ~30 % loss example) and voltage sag; thermally derate motor duty without dropping 20 % grade hold margin | [EPB clamp-force worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-ENV-004`, `REQ-CH-ENV-005` | `ATP-EPB-002` thermal/cold soak | `UC-EPB-001` |

---

## 4. V-Model Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-EPB-*` has an `ATP-EPB-*` acceptance criterion at SYS.1; every `SYS-EPB-*` / `HAZ-EPB-*` has an `STP-EPB-*` system or fault-injection test; every `ARCH-EPB-*` has an `ITP-EPB-*` target-bus integration test; every `MOD-EPB-*` has a `UTP-EPB-*` unit test. All gates are *target* `**Status**: Approved` pending OEM HARA, caliper dyno and ZCU FFI sign-off *(assumption)*.

**Implements**: `REQ-CH-FUN-005`, `REQ-CH-PERF-001`, `REQ-CH-SAF-001`, `REQ-CH-SAF-005`, `REQ-CH-DIA-001..003`, `REQ-CH-VAR-001..004`, `REQ-CH-IF-001..005`, `REQ-CH-ENV-001..005` at their respective ASPICE 4.1 / ISO 26262 levels.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | Objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder requirements | `DOM-EPB-001` | `ATP-EPB-DOM-001` | UN R13-H 20 % parking hold, ETBS low-energy hold, UN R155/R156 | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; HARA and Hazards `HAZ-EPB-001/002` | `REQ-EPB-SYS1-001` | `ATP-EPB-SYS1-001` | 20 % grade hold, no unintended apply/release, 0.3–0.8 s apply *(assumption)* | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, hazard-derived FTTI, safe state, FFI | `SYS-EPB-002` | `STP-EPB-SYS2-001` | ZCU-RL MPU partition, CRIT-2 rail, FDTI/FRTI, dual-caliper safe state | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms | `HWE-EPB-001` | `STP-EPB-HWE-001` | Dual H-bridge current sense, MPU, lockstep, CRIT-2 eFuse, UN R10 / LV 124 | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-EPB-SWE1-001` | `ITP-EPB-SWE1-001` | Current-to-clamp plausibility, E2E/SecOC interlocks, Dem and safe state | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB | `ARCH-EPB-002` | `ITP-EPB-SWE2-001` | 4-SWC partitioning, 10 ms cycle, MPU memory map, RTE/VFB ports | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-EPB-003` | `UTP-EPB-SWE3-001` | Runnables, clamp-map interpolation, dual-inverted enable, state machine | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-EPB-CODE-004` | `UTP-EPB-SWE4-001` | MISRA C:2025 / CERT C, static allocation, guarded motor enable | **Status**: Approved *(target)* |

```mermaid
flowchart LR
  DOM["DOM REQ EPB DOM 001"] -->|"ATP EPB DOM 001"| S1["SYS 1 REQ EPB SYS1 001"]
  S1 -->|"ATP EPB SYS1 001"| S2["SYS 2 SYS EPB 002"]
  S2 -->|"STP EPB SYS2 001"| HW["HWE HWE EPB 001"]
  HW -->|"STP EPB HWE 001"| SW1["SWE 1 REQ EPB SWE1 001"]
  SW1 -->|"ITP EPB SWE1 001"| SW2["SWE 2 ARCH EPB 002"]
  SW2 -->|"ITP EPB SWE2 001"| SW3["SWE 3 MOD EPB 003"]
  SW3 -->|"UTP EPB SWE3 001"| SW4["SWE 4 MOD EPB CODE 004"]
  SW4 -->|"UTP EPB SWE4 001"| REL["Release gate and trace closure"]
```

### 4.1 Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-EPB-001` | Apply, hold and release dual rear clamps on 20 % gradient; no unintended motion while moving | `REQ-CH-FUN-005`, `REQ-CH-FUN-001` | `ATP-EPB-SYS1-001` |
| `SYS.2` | `SYS2-EPB-001` | Allocate clamp estimation to `SWC-CH-EPB-CLAMP`, interlocks to `SWC-CH-EPB-CTRL`, drive gating to `SWC-CH-EPB-SAFETY` | `REQ-CH-FUN-005` | `STP-EPB-SYS2-001` |
| `SWE.1` | `SWE1-EPB-001` | Current-to-clamp map `F_clamp = f(I_motor, T_caliper, V_supply, age)` with grade-margin check | `REQ-EPB-FUN-002` | `ITP-EPB-SWE1-001` |
| `SWE.3` | `SWE3-EPB-001` | Piecewise-linear interpolated clamp map, motor current PI law, release interlock state machine and spindle travel learn | `REQ-EPB-FUN-003` | `UTP-EPB-CLAMP-001` |
| `SWE.4` | `SWE4-EPB-001` | Static const calibration tables, bounded interpolation indices, dual-inverted drive-enable word | `REQ-EPB-SAF-003` | `UTP-EPB-SWE4-001` |

### 4.2 Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-EPB-SAF-001` | `HAZ-EPB-001` loss of parking hold; `HAZ-EPB-002` unintended clamp apply while moving | ASIL-D / hazard-derived *(illustrative 100–300 ms)* | `REQ-EPB-SAF-001` | `ATP-EPB-SYS1-001` |
| `SYS.2` | `SYS2-EPB-SAF-001` | TSR: MPU FFI evidence, CRIT-2 independent rail, self-lock retention, dual-caliper safe state | ASIL-D / hazard-derived | `REQ-EPB-SAF-002`, `REQ-EPB-SAF-004` | `STP-EPB-003`, `STP-EPB-004` |
| `SWE.1` | `SWE1-EPB-SAF-001` | SSR: E2E P04/P05 + SecOC, release interlock, current/clamp divergence, CRIT-2 health before drive | ASIL-D / 10 ms *(illustrative)* | `REQ-EPB-SAF-003` | `ITP-EPB-003` |
| `SWE.3` | `SWE3-EPB-SAF-001` | Dual-inverted `drive_enable` / `drive_enable_inv`, independent monitor task, Dem event and park warning | ASIL-D / 10 ms *(illustrative)* | `MOD-EPB-003` | `UTP-EPB-SAFETY-001` |
| `SWE.4` | `SWE4-EPB-SAF-001` | Guarded drive: `if ((enable == MAGIC) && (enable_inv == INVERSE) && E2E_OK && CRIT2_OK)` | ASIL-D | `REQ-EPB-SAF-003` | `UTP-EPB-SWE4-001` |

### 4.3 Non-Functional / Interface Chain

| Level | ID | Timing / interface / resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-EPB-NFR-001` | 20 % gradient hold; -25 C cold-grease margin; 0.3–0.8 s apply *(assumption)* | `REQ-EPB-PERF-001`, `REQ-EPB-PERF-002` | `ATP-EPB-001`, `ATP-EPB-002` |
| `SYS.2` | `SYS2-EPB-IF-001` | CAN FD E2E P04/P05 + SecOC, LIN switch supervision, MPU-backed memory/timing/communication FFI | `REQ-EPB-IF-001`, `REQ-EPB-SAF-002` | `STP-EPB-004`, `ITP-EPB-005` |
| `SWE.1` | `SWE1-EPB-NFR-001` | 10 ms EPB task, 5 ms VDC status *(illustrative)*, 10–15 % CPU *(illustrative)* | `REQ-EPB-PERF-004` | `ITP-EPB-002` |
| `SWE.3` | `SWE3-EPB-IF-001` | RTE/VFB scaling, SI units, little-endian byte order, timeout and E2E verdict per PDU | `REQ-EPB-IF-003` | `UTP-EPB-DIA-001` |
| `SWE.4` | `SWE4-EPB-NFR-001` | No heap, bounded map interpolation, const tables, explicit init of inverted flags | `REQ-EPB-SAF-003` | `UTP-EPB-SWE4-001` |

### 4.4 Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| `DOM` | `DOM-EPB-001` | UN R13-H 20 % parking hold, 02-series ETBS emergency hold, ISO 26262 partitioning and UN R155/R156 | `REQ-CH-FUN-001`, `REQ-CH-FUN-005` | `ATP-EPB-DOM-001` |
| `SYS.1` | `SYS1-EPB-HW-001` | `ZCU-RL` hardware-isolated ASIL-D partition with dual rear H-bridges and CRIT-2 hold rail | `G2`, `G4`, `ECU-CH-EPB` | `ATP-EPB-SYS1-001` |
| `SYS.2` | `SYS2-EPB-HW-001` | HW/SW allocation: current-sense ADC, position sensor, MPU, lockstep core, HSM, eFuse | `REQ-EPB-SAF-002`, `REQ-EPB-ENV-003` | `STP-EPB-HWE-001` |
| `HWE.1` | `HWE1-EPB-001` | LIN park switch with open/short detection, dual motor phase current and position feedback | `REQ-EPB-IF-004` | `STP-EPB-008` |
| `HWE.2` | `HWE2-EPB-001` | Dual H-bridge with flyback clamp, CRIT-2 independent feed, MPU, lockstep and watchdog | `REQ-EPB-SAF-002`, `REQ-EPB-ENV-002` | `STP-EPB-004`, `STP-EPB-010` |
| `HWE.3` | `HWE3-EPB-001` | UN R10 EMC layout, cold-temperature current-to-clamp calibration and self-locking spindle retention | `REQ-EPB-ENV-001`, `REQ-EPB-ENV-004` | `STP-EPB-009`, `ATP-EPB-002` |

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture in the `ZCU-RL` ASIL-D partition: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (motor H-bridge, current/position, LIN switch drivers) -> MCAL with MPU and timing protection.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP ASIL D ZCU RL Partition"]
    CTRL["SWC CH EPB CTRL apply release state and interlocks"]
    CLAMP["SWC CH EPB CLAMP current to clamp model and motor control"]
    SAFETY["SWC CH EPB SAFETY dual inverted gate and partition monitor"]
    DIA["SWC CH EPB DIA E2E diagnostics and calibration"]
  end
  subgraph RTE["RTE and VFB with MPU FFI"]
    E2ET["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM clamp map and signed variant coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    HBD["Dual H bridge current and position drivers"]
    LIND["LIN park switch driver"]
    CANFD["CAN FD driver"]
  end
  DIA <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> CTRL
  VFB <--> CLAMP
  VFB <--> SAFETY
  VFB <--> DIA
  CTRL -->|"target clamp and mode"| CLAMP
  CLAMP -->|"raw left and right duty"| SAFETY
  SAFETY -->|"guarded motor enable"| HBD
  LIND --> CTRL
  HBD --> CLAMP
  HBD --> SAFETY
  CANFD --> DIA
  DEM <--> SAFETY
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> CLAMP
  NVM <--> DIA
  WDG --> SAFETY
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-EPB-CTRL` | Apply/release state machine, driver/ADS/post-crash interlocks, grade-margin target | `SWC-CH-EPB-CTRL` | ASIL-D | `Task_EpbCtrl` 10 ms | 0.8 ms |
| `SWC-CH-EPB-CLAMP` | Current-to-clamp model, cold/temperature compensation, dual motor PI control | `SWC-CH-EPB-CLAMP` | ASIL-D | `Task_EpbClamp` 10 ms | 1.1 ms |
| `SWC-CH-EPB-SAFETY` | Dual-inverted drive enable, CRIT-2/MPU/FFI monitor, safe state and warning | `SWC-CH-EPB-SAFETY` | ASIL-D | `Task_EpbMon` 10 ms on monitor core | 0.6 ms |
| `SWC-CH-EPB-DIA` | E2E/SecOC, UDS/DoIP, Dem, clamp-map calibration and signed variant coding | Derived from `SWE-CH-001/002` | ASIL-D / SEC | `Task_Dia` 10 ms + event UDS | 0.6 ms |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-CH-EPB-CTRL` — Apply/Release State and Interlocks

**Purpose:** arbitrate driver park switch, auto-hold, VDC hold authority and SRS post-crash flags; enforce release interlocks and compute target clamp force for the regulated 20 % gradient with cold-temperature margin. **Implements**: `REQ-EPB-FUN-001`, `REQ-EPB-FUN-003`, `REQ-EPB-FUN-004`.

```mermaid
flowchart LR
  SW["Park switch and auto hold"] --> REQ["Request arbiter"]
  VDC["VDC hold authority"] --> REQ
  SRS["SRS crash and low energy flags"] --> REQ
  WSS["Standstill and grade"] --> GRADE["20 percent grade clamp target"]
  GRADE --> MARGIN["Cold grease and voltage margin"]
  REQ --> MODE{"Apply or release"}
  MARGIN --> MODE
  MODE -->|"APPLY"| TGT["Target clamp kN to CLAMP"]
  MODE -->|"RELEASE"| INT{"Interlocks: driver command, BBW pressure, drive torque, standstill safing"}
  INT -->|"PASS"| REL["Target zero clamp to CLAMP"]
  INT -->|"FAIL"| SAFE["Keep current clamp and request BBW hold"]
```

```mermaid
flowchart TD
  START["10 ms EPB state machine runnable"] --> E2E{"E2E and SecOC verdict OK"}
  E2E -->|"NO"| SAFE["Fail safe: keep clamp if applied, request BBW hold, Dem U0121"]
  E2E -->|"YES"| STAND{"Standstill confirmed"}
  STAND -->|"NO"| APPLYCHK{"Apply requested while moving"}
  APPLYCHK -->|"YES"| SAFE
  APPLYCHK -->|"NO"| INH["Motion interlock: no apply no release"]
  STAND -->|"YES"| MODE{"Apply or release requested"}
  MODE -->|"APPLY"| TGT["Compute grade clamp target plus cold margin"]
  MODE -->|"RELEASE"| INT{"Release interlocks satisfied"}
  INT -->|"NO"| SAFE
  INT -->|"YES"| REL["Command controlled release"]
  TGT --> SAFETY["Forward to CLAMP and SAFETY gate"]
  REL --> SAFETY
  SAFE --> DIA["Dem and warning"]
  INH --> DIA
```

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant SWI as Park switch over LIN
  participant CTRL as SWC CH EPB CTRL
  participant CLAMP as SWC CH EPB CLAMP
  participant SAFETY as SWC CH EPB SAFETY
  participant BBW as ECU CH BBW
  DRV->>SWI: Pull park switch at standstill
  SWI->>CTRL: Park apply request E2E P05
  CTRL->>CTRL: Check standstill and 20 percent grade target
  CTRL->>CLAMP: Target clamp kN plus cold margin
  CLAMP->>SAFETY: Raw dual motor duty
  SAFETY->>CLAMP: Guarded drive enable and motors apply
  Note over DRV,BBW: Inject release request while drive torque active
  DRV->>SWI: Release park switch
  SWI->>CTRL: Release request
  CTRL->>BBW: Query service brake availability
  BBW-->>CTRL: Drive torque above creep threshold
  CTRL->>SAFETY: Inhibit release and keep clamp
  CTRL->>CTRL: Report release interlock fault if persistent
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_EPB_ApplyReq`, `CH_VDC_HoldAuth`, `CH_SRS_CrashFlag`, `CH_WSS_1..4` | bool, enum, bool, rad/s | E2E P04/P05 + SecOC on crash/ADS | 5–10 ms *(illustrative)* |
| In | `CH_BBW_BrakePressure`, `CH_VCU_DriveTorqueAct` | bar, Nm | E2E P05 | 10 ms *(illustrative)* |
| Out | `CH_EPB_TargetClamp`, `CH_EPB_Mode`, `CH_EPB_ReleaseOk` | kN, enum, bool | Internal ASIL-D VFB -> `CLAMP`, `SAFETY` | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_EpbCtrl` 10 ms *(illustrative)*, WCET 0.8 ms *(illustrative)*; calibration: grade clamp target map for 20 % gradient, cold margin *(-25 C ~30 % clamp loss worked example)*, creep torque threshold, release debounce 300 ms *(illustrative)*; signed NvM calibration.

**Failure modes and DTC / UDS** *(all hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Release interlock conflict | Drive torque or missing BBW pressure at release | Keep clamp, request BBW hold, warn | `C1A10` *(illustrative)* |
| Apply request while moving | Standstill false and apply bit set | Inhibit apply, latch diagnostic event | `C1A10`, `0x19` freeze frame |
| Stale hold request | E2E timeout > 100 ms *(illustrative)* | Keep current clamp state, cancel ADS hold | `U0121`, `U0293` |

### 6.2 `SWC-CH-EPB-CLAMP` — Current-to-Clamp Model and Motor Control

**Purpose:** infer clamp force from motor current using a temperature, voltage and ageing compensated map, drive left/right rear caliper motors to the commanded target, and detect current-to-clamp deviation without a clamp-load sensor. **Implements**: `REQ-EPB-FUN-002`, `REQ-EPB-PERF-001`.

```mermaid
flowchart LR
  TGT["CH_EPB_TargetClamp kN"] --> PI["Dual motor current PI control"]
  CUR["Left and right motor current"] --> MAP["Current to clamp compensated map"]
  TEMP["Caliper temp and supply voltage"] --> MAP
  AGE["NvM ageing learn factor"] --> MAP
  MAP --> DEV{"Estimated clamp deviation within tolerance"}
  DEV -->|"NO"| FAULT["Report clamp deviation and re apply or hold"]
  DEV -->|"YES"| DUTY["Left and right duty to SAFETY gate"]
  POS["Spindle travel feedback"] --> PI
  PI --> DUTY
```

```mermaid
flowchart TD
  START["10 ms clamp control runnable"] --> INV{"Dual inverted drive enable valid"}
  INV -->|"NO"| SAFE["Fail safe: zero motor duty, keep self locked clamp, Dem B1342"]
  INV -->|"YES"| CUR{"Motor current and position plausible"}
  CUR -->|"NO"| SAFE
  CUR -->|"YES"| MAP["Estimate clamp from compensated current map"]
  MAP --> DEV{"Estimated clamp meets target plus grade margin"}
  DEV -->|"NO"| REDRIVE["Extend apply within duty and thermal limits"]
  DEV -->|"YES"| HOLD["Stop motors, self locking spindle holds"]
  REDRIVE --> THERM{"Thermal and duty budget OK"}
  THERM -->|"NO"| SAFE
  THERM -->|"YES"| DUTY["Publish guarded duty to SAFETY"]
  HOLD --> DUTY
  SAFE --> DIA["Dem C1A10 and yellow park warning"]
```

```mermaid
sequenceDiagram
  autonumber
  participant CTRL as SWC CH EPB CTRL
  participant CLAMP as SWC CH EPB CLAMP
  participant NVM as NvM clamp map
  participant SAFETY as SWC CH EPB SAFETY
  participant CAL as Rear calipers
  CTRL->>CLAMP: Target clamp kN for 20 percent grade
  CLAMP->>NVM: Read temperature compensated map and ageing factor
  CLAMP->>SAFETY: Raw left and right motor duty
  SAFETY->>CAL: Guarded H bridge drive
  CAL-->>CLAMP: Motor current and spindle travel
  CLAMP->>CLAMP: Estimate clamp force and grade margin
  Note over CAL,CLAMP: Park at -25 C with unchanged 9 A current cut off
  CAL-->>CLAMP: Cold grease reduces gear efficiency giving about 30 percent clamp loss example
  CLAMP->>CTRL: Clamp margin insufficient, extend apply or request BBW hold
  CLAMP->>SAFETY: Duty within thermal budget and force limit
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_EPB_TargetClamp` | kN | Internal ASIL-D VFB | 10 ms *(illustrative)* |
| In | `CH_EPB_Current_L/R`, `CH_EPB_Travel_L/R`, `CH_EPB_CaliperTemp` | A, mm, C | ADC current sense / position / open-short detection | 10 ms *(illustrative)* |
| Out | `CH_EPB_ClampEst_L/R`, `CH_EPB_RawDuty_L/R`, `CH_EPB_Health` | kN, %, bitfield | Internal ASIL-D VFB -> `SAFETY` | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_EpbClamp` 10 ms *(illustrative)*, WCET 1.1 ms *(illustrative)*; calibration: piecewise-linear current-to-clamp table over -40 to +85 C, voltage sag compensation, ageing learn factor, duty/thermal ceiling; production portfolio context 13.5–25 kN and 17 +/- 2 kN design example with 0.15 g dynamic hold ([web-evidence §1.4](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26).

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| H-bridge open/short or stall | Current out of range / travel timeout | Re-apply healthy caliper, request `BBW` hold | `C1A10` |
| Cold-grease / ageing current drift | Estimated clamp below grade margin | Extend apply with limited duty; if still low warn and request `BBW` | `C1A10` freeze frame |
| Residual drag after release | Travel or current offset | Re-run release learn, report warning | `C1A10` |

### 6.3 `SWC-CH-EPB-SAFETY` — Dual-Inverted Gate and Partition Monitor

**Purpose:** independently verify E2E verdicts, MPU/FFI status, CRIT-2 hold supply and dual H-bridge current feedback, and hold the dual-inverted motor drive enable words. Any violation clears both enable words, preserving self-locked clamp and requesting service-brake hold. **Implements**: `REQ-EPB-SAF-002`, `REQ-EPB-SAF-003`, `REQ-EPB-SAF-004`.

```mermaid
flowchart LR
  DUTY["Raw left and right motor duty"] --> INV["Dual inverted enable AND gate"]
  E2E["E2E SecOC verdict"] --> INV
  CRIT["CRIT 2 supply and eFuse status"] --> INV
  FFI["MPU WdgM and timing FFI status"] --> INV
  CUR["H bridge current feedback"] --> INV
  INV -->|"PASS"| OUT["Guarded H bridge drive enable"]
  INV -->|"FAIL"| SAFE["Clear both enable words, zero duty, request BBW hold and warn"]
```

```mermaid
flowchart TD
  START["10 ms independent safety monitor"] --> INV{"Enable and enable_inv match inverted magic"}
  INV -->|"NO"| SAFE["Fail safe: zero duty, clear enables, Dem B1342"]
  INV -->|"YES"| SUP{"CRIT 2 hold supply and eFuse healthy"}
  SUP -->|"NO"| SAFE
  SUP -->|"YES"| FFI{"MPU WdgM timing and DMA FFI pass"}
  FFI -->|"NO"| SAFE
  FFI -->|"YES"| E2E{"E2E and SecOC verdicts OK"}
  E2E -->|"NO"| SAFE
  E2E -->|"YES"| CUR{"H bridge current within window"}
  CUR -->|"NO"| SAFE
  CUR -->|"YES"| PASS["Publish guarded enable and health"]
  SAFE --> BBW["Request ECU CH BBW hold and yellow park lamp"]
  PASS --> END["Report health to DIA"]
  BBW --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant CLAMP as SWC CH EPB CLAMP
  participant SAFETY as SWC CH EPB SAFETY
  participant MPU as MPU and WdgM
  participant HBD as Dual H bridge
  participant BBW as ECU CH BBW
  participant DIA as SWC CH EPB DIA
  CLAMP->>SAFETY: Raw motor duty plus current feedback
  MPU->>SAFETY: FFI and deadline status OK
  SAFETY->>HBD: Guarded drive enable with dual inverted words
  Note over MPU,HBD: Inject QM zonal task overrun and CRIT 2 eFuse trip
  MPU-->>SAFETY: Timing protection violation
  SAFETY->>HBD: Clear enable words and zero duty immediately
  SAFETY->>BBW: Hold request on service brake path
  SAFETY->>DIA: Dem C1A10 plus freeze frame and warning
  HBD-->>DIA: Self locked spindle retains clamp without power
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_EPB_RawDuty_L/R`, `CH_EPB_Current_L/R`, `E2EStatus`, `CRIT2_Health`, `FFI_Status` | %, A, enum, bool, bitfield | Independent monitor core | 10 ms *(illustrative)* |
| Out | `CH_EPB_DriveEnable`, `CH_EPB_BBW_HoldReq`, `CH_EPB_WarnReq` | bool, bool, bool | Guarded VFB / CAN FD E2E P05 | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_EpbMon` 10 ms *(illustrative)* on lockstep monitor core, WCET 0.6 ms *(illustrative)*; calibration: H-bridge current window, FFI watchdog deadlines, eFuse trip debounce.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Dual-inverted enable corruption | `enable != MAGIC` or `enable_inv != INVERSE` | Zero duty, retain self-locked clamp, request `BBW` | `B1342` |
| CRIT-2 loss or common eFuse trip | Supply/eFuse monitor | Zero duty, request `BBW` hold, warn | `C1A10`, `U0121` |
| MPU / timing FFI violation | Hardware MPU fault or WdgM deadline miss | Inhibit EPB release, Dem and safe state | `U0121`, `0x19` |

### 6.4 `SWC-CH-EPB-DIA` — E2E, Diagnostics and Calibration Gateway

**Purpose:** supervise CAN FD/DoIP E2E + SecOC, implement UDS services with authenticated workshop safing, latch Dem events/freeze frames, publish RXSWIN DIDs and manage signed variant coding and clamp-map NvM. **Implements**: `REQ-EPB-DIA-001..004`, `REQ-EPB-SEC-003/004`, `REQ-EPB-VAR-004`.

```mermaid
flowchart LR
  CAN["CAN FD and DoIP"] --> DCM["Dcm UDS server"]
  DCM --> AUTH{"0x27 or 0x29 plus standstill safing"}
  AUTH -->|"PASS"| RW["0x2E clamp map and 0x31 learn routines"]
  AUTH -->|"FAIL"| NRC["NRC 0x33 or 0x34 and security log"]
  CAN --> E2E["E2E P04 P05 and SecOC checks"]
  E2E -->|"PASS"| VFB["Validated VFB ports"]
  E2E -->|"FAIL"| DEM["Dem event plus warning"]
  NVM["Signed NvM clamp map and variant coding"] --> RW
  DEM --> LAMP["Park warning tell tale"]
```

```mermaid
flowchart TD
  START["UDS request or E2E supervision"] --> E2E{"CRC counter timeout and MAC valid"}
  E2E -->|"NO"| SAFE["Fail safe: E2E FAIL to SAFETY and CTRL, keep clamp state, Dem U0121"]
  E2E -->|"YES"| SVC{"Service is 0x2E or 0x31"}
  SVC -->|"NO"| OK["0x10 0x19 0x22 and RXSWIN DID"]
  SVC -->|"YES"| AUTH{"0x27 or 0x29 authenticated and standstill safing"}
  AUTH -->|"NO"| NRC["NRC 0x33 or 0x34, log event"]
  AUTH -->|"YES"| EXEC["Clamp learn or release check with abort on motion"]
  SAFE --> END["Freeze frame and lamp"]
  NRC --> END
  OK --> END
  EXEC --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester over DoIP
  participant DIA as SWC CH EPB DIA
  participant SAFETY as SWC CH EPB SAFETY
  participant NVM as NvM and HSM
  TST->>DIA: 0x31 RoutineControl clamp current learn
  DIA->>DIA: Check standstill and service brake safing
  DIA-->>TST: NRC 0x34 without 0x27 or 0x29 authentication
  TST->>DIA: 0x29 Authentication then 0x31 routine
  DIA->>SAFETY: Request release inhibit and self lock confirmation
  SAFETY-->>DIA: Safing granted at standstill
  DIA->>NVM: Verify calibration signature and store learn point
  DIA-->>TST: Positive response and RXSWIN DID
  Note over TST,NVM: Inject wheel motion during routine
  DIA->>SAFETY: Abort routine and restore guarded clamp hold
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD / DoIP PDUs, Dem events, `CH_EPB_HoldState` | PDU, event, enum | E2E P04/P05 + SecOC + `0x27`/`0x29` | Event / 10 ms |
| Out | Validated VFB ports, park warning request, RXSWIN DIDs | bool, string | Internal ASIL-D VFB + UDS | Event |

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E / SecOC loss | CRC/counter/MAC/freshness fail | Keep clamp state, cancel ADS release | `U0121`, `U0293` |
| Unauthenticated calibration or routine | `0x2E`/`0x31` without `0x27`/`0x29` | NRC `0x33`/`0x34`, log security event | Security DID |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant PED as ECU CH PED
  participant CTRL as SWC CH EPB CTRL
  participant CLAMP as SWC CH EPB CLAMP
  participant SAFETY as SWC CH EPB SAFETY
  participant DIA as SWC CH EPB DIA
  participant BBW as ECU CH BBW
  DRV->>PED: Stop on 20 percent grade and pull park switch
  PED->>DIA: Standstill and service pressure E2E P05
  DIA->>CTRL: Validated park request plus standstill
  CTRL->>CLAMP: Target clamp plus -25 C cold margin
  CLAMP->>SAFETY: Raw left and right motor duty
  SAFETY->>CLAMP: Guarded drive enable and clamps apply
  Note over PED,BBW: Inject right H bridge open plus CRIT 2 eFuse trip
  CLAMP->>DIA: Dem C1A10 with freeze frame
  SAFETY->>SAFETY: Clear dual inverted enable words
  SAFETY->>BBW: Hold request on service brake path
  SAFETY->>DIA: Yellow park warning plus EDR event
  DIA-->>DRV: Park warning tell tale via cluster
  BBW-->>DRV: Service braking remains available
  Note over CTRL,DIA: Ignition cycle and authenticated workshop repair
  DIA->>CTRL: Calibration signature and supply healthy
  CTRL->>CLAMP: Re compute grade clamp target
  SAFETY->>CLAMP: Re enable guarded drive after self test
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`EPB_ReleaseInterlock`):** ports `ParkRequest`, `StandstillValid`, `GradePct`, `ClampEst_L/R`, `BBW_Pressure`, `DriveTorqueAct`, `E2EStatus`, `CRIT2_Health`; runnable `RE_EpbInterlock_10ms`; internal data `uint16 drive_enable`, `uint16 drive_enable_inv`, `uint16 dem_bitmask`; return codes `EPB_OK (0)`, `EPB_NOT_OK (1)`, `EPB_HOLD_REQ (2)`; error handling = clear both enable words, return `EPB_HOLD_REQ`, request `ECU-CH-BBW` hold and report Dem; no dynamic allocation.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, dual-inverted motor enable, E2E and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Epb_Types.h"

#define EPB_ENABLE_MAGIC        (0xA55AU)
#define EPB_ENABLE_INVERSE      (0x5AA5U)
#define EPB_OK                  (0U)
#define EPB_NOT_OK              (1U)
#define EPB_HOLD_REQ            (2U)
#define EPB_MIN_GRADE_PCT       (20U)    /* sourced UN R13-H Annex 3 */

static uint16 Epb_DriveEnable;
static uint16 Epb_DriveEnableInv;

static void Epb_ClearEnable(void)
{
    Epb_DriveEnable = 0U;
    Epb_DriveEnableInv = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Epb_ReleaseInterlock_10ms(const Epb_InputType *in,
                                uint16 e2e_status,
                                uint8 crit2_health,
                                const uint16 clamp_est[2U],
                                uint16 * const target_clamp)
{
    uint8 ret = EPB_OK;

    if ((in == NULL_PTR) || (target_clamp == NULL_PTR) || (clamp_est == NULL_PTR)) {
        Epb_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_EPB_B1342, DEM_EVENT_STATUS_FAILED);
        return EPB_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (crit2_health == 0U)) {
        Epb_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_EPB_U0121, DEM_EVENT_STATUS_FAILED);
        return EPB_HOLD_REQ;
    }
    if ((Epb_DriveEnable != EPB_ENABLE_MAGIC) ||
        (Epb_DriveEnableInv != EPB_ENABLE_INVERSE)) {
        return EPB_NOT_OK;
    }
    if (in->StandstillValid == 0U) {
        Epb_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_EPB_C1A10, DEM_EVENT_STATUS_FAILED);
        return EPB_HOLD_REQ;
    }
    if (in->ReleaseRequest != 0U) {
        if ((in->DriverReleaseOk == 0U) ||
            (in->BbwPressureOK == 0U) ||
            (in->DriveTorqueBelowCreep == 0U)) {
            Epb_ClearEnable();
            *target_clamp = in->GradeHoldClampCmd;
            (void)Dem_ReportErrorStatus(DEM_EVENT_EPB_C1A10, DEM_EVENT_STATUS_FAILED);
            ret = EPB_HOLD_REQ;
        } else {
            *target_clamp = 0U;
        }
    } else {
        *target_clamp = in->GradeHoldClampCmd;
        if (clamp_est[0U] < in->MinClampCmd || clamp_est[1U] < in->MinClampCmd) {
            (void)Dem_ReportErrorStatus(DEM_EVENT_EPB_C1A10, DEM_EVENT_STATUS_FAILED);
            ret = EPB_HOLD_REQ;
        }
    }
    return ret;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **ZCU-hosted ASIL-D EPB is an evidence burden, not a free placement (G4).** ISO 26262-9:2018 Clause 6 defaults to inheriting the highest ASIL unless freedom from interference is evidenced, and ISO 26262-6:2018 7.4.9 requires MPU-equivalent hardware plus integration verification for ASIL-D software partitioning ([ISO 26262-6 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), [ISO 26262-9](https://www.iso.org/standard/68391.html), accessed 2026-12-26). The WCET bound must include high-rate wheel interrupts and DMA activity from QM zonal tasks ([web-evidence G4 and checklist 10](../web-evidence/02-chassis-braking-dynamics.md)).
- **No clamp-load sensor in most production EPBs (G5).** Motor-on-caliper designs use a self-locking spindle that holds position without current, inferring clamp force from motor current; cold grease at -25 C reduced gear efficiency from 0.75 to 0.525 in a published worked example, turning 11 kN into about 7.7 kN (~30 % loss) with no sensor fault ([EPB clamp-force worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26). Any safety argument that assumes a measured clamp force or a single cold current cut-off is invalid.
- **Hazard-derived FTTI and mechanical hold endurance (G-11).** EPB is a parking hold with a self-locking mechanical stage, so a 100 ms or 20 ms watchdog timeout does not itself release the clamp; the FDTI/FRTI must instead bound unintended release/apply dynamics on a 20 % grade and be validated by caliper dyno and HIL ([web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26).
- **Supply common cause across 12 V logic and 48 V active chassis (G13).** Active chassis axle controllers draw 12 V Terminal 30 logic and 48 V Terminal 40 power; a shared 12 V eFuse fault can affect both logic and backup ([web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). EPB CRIT-2 hold supply must therefore be included in the supply FMEA together with `PWR-LV-CRITICAL` and `ECU-CH-BBW`.
- **ETBS end-of-energy hold is a regulated role.** UN R13-H 02 (EU 2026/502) requires electrical storage to support 8 full applications with the 9th still achieving secondary braking, a red warning, an acoustic signal <= 60 s later and a low-energy emergency function reducing speed to <= 20 km/h within 60 s ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26); EPB is the standstill hold at the end of that ladder, not a substitute for service-brake energy reserves.

## References

1. UN Regulation No. 13-H 02 series (EU 2026/502) — 20 % gradient parking hold, ETBS 8+1 applications, red/acoustic warning ladder and low-energy emergency function — [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
2. ISO 26262-4:2018 6.4.2 — FTTI, FHTI and emergency operation tolerance time interval — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf) — accessed 2026-12-26.
3. ISO 26262-5:2018 — Hardware-level safety metrics PMHF, SPFM, LFM — [iso.org](https://www.iso.org/standard/68387.html), [ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf) — accessed 2026-12-26.
4. ISO 26262-6:2018 7.4.8–7.4.9 — Software coexistence, MPU-backed ASIL-D partitioning and integration evidence — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) — accessed 2026-12-26.
5. ISO 26262-9:2018 Clauses 5–7 — ASIL decomposition, coexistence and dependent failure analysis — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. AUTOSAR FO E2E Protocol Specification R24-11 — Profiles 4 and 5 control fields and byte order — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
7. AUTOSAR FO Security Overview R24-11 — SecOC MAC + freshness — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
8. ISO/SAE 21434:2021 — Cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UNECE UN R156 — [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
9. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
10. Electric Parking Brake Safety: The Force Nobody Measures — self-locking spindle, current-to-clamp inference and -25 C cold-grease worked example — [iso26262.academy](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate) — accessed 2026-12-26.
11. Design and Control of an Electric Park Brake — 17 +/- 2 kN clamp design, 100,000 cycles and 0.15 g dynamic hold — [researchgate.net](https://www.researchgate.net/publication/296664252_Design_and_Control_of_an_Electric_Park_Brake) — accessed 2026-12-26.
12. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web-evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, `HAZ-EPB-001/002`, ZCU-RL MPU/WCET/FFI sign-off and item-level ASIL-D/FTTI derivation are not public: ASIL-D, 100–300 ms supervision budget and FFI claims are *(illustrative)* / *(assumption)* pending evidence.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, clamp-current map coefficients, ageing factors, apply time 0.3–0.8 s, CRIT-2 hold window and power/thermal figures are *(illustrative)* / *(assumption)*.
- Production EPB packaging varies between standalone ZCU-RL partition, integrated brake controller and hydraulic-fallback BBW; exact release interlocks, 48 V/12 V supply FMEA boundary and `ECU-CH-EPB` trace retention under merge require D2 domain owner agreement.

