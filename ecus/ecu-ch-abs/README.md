# ECU-CH-ABS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-abs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-abs.md).

# ECU-CH-ABS — ABS Control Module: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-ABS` — ABS Control Module (input `USER-11`) · **Domain SWC ancestors:** `SWC-CH-ABS-WSS`, `SWC-CH-ABS-SLIP`, `SWC-CH-ABS-MOD`, `SWC-CH-ABS-DIA`  
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, track and HIL sign-off *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-ABS` is the ASIL-D safety-island controller that performs anti-lock wheel-slip regulation on four independently sensed wheels. It acquires wheel-speed pulse trains from inductive or Hall sensors, plausibilises them against vehicle acceleration and pedal demand, estimates slip ratio and wheel angular acceleration, and commands inlet hold, outlet dump and inlet build phases on the hydraulic modulator solenoids plus the return pump. Its regulatory identity is fixed by **UN R13-H 02 series Annex 6** (consolidated as EU 2026/502, 02 series in force 12 June 2025): "full cycling" means repeated modulation preventing directly controlled wheels from locking, and a brake application with only one modulation does **not** qualify (Annex 6 §2.7); adhesion utilisation must satisfy **epsilon >= 0.75** on low-adhesion (~0.3) and high-adhesion (~0.8) surfaces (§5.2.1–5.2.5); any electrical failure or sensor anomaly affecting ABS must activate the **specific yellow optical warning** (§4.1); sensor anomalies undetectable statically must be detected by **10 km/h**, or **15 km/h** where non-rotation of a wheel delays verification (§4.1.1); a single electrical failure affecting only ABS must still deliver **>= 80 % of Type-0 performance**, i.e. mean fully developed deceleration **>= 5.15 m/s²** and stopping distance `0.1 v + 0.0075 v²` (§4.2); ABS operation must not be adversely affected by magnetic or electrical fields and must demonstrate **UN R10** compliance (§4.3); no manual device may disconnect or change the ABS control mode (§4.4); energy-consumption tests require sustained full cycling followed by four stationary full actuations with secondary braking still available on the fifth (§5.1). ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), [UNECE R013Hr4am6e](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), accessed 2026-12-26).

**Working concept in one sentence:** acquire four wheel-speed channels -> plausibilise and detect sensor anomaly -> compute slip and wheel acceleration -> classify build/hold/dump phases under a priority arbiter -> gate every solenoid and pump drive through an independent safety monitor -> fail-silent to conventional hydraulic service braking with the regulated yellow warning inside the FTTI.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-ABS` — ABS Control Module | Master catalogue §3 `USER-11` |
| Host | `SAFETY-ISLAND` — physically separate ASIL-D ECU mounted adjacent to the hydraulic modulator in the splash-protected engine-bay / underbody zone | Master catalogue §3; D2 `G1` |
| SoC class | AURIX TC3x-class 32-bit safety MCU with lockstep core pair, hardware safety monitor, HSM, current-mode wheel-speed input cells and timestringed PWM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS, COM/CAN FD, E2E Profile 5 (wheel-speed and pedal PDUs), Dem/Dcm/FiM/NvM/WdgM/Csm/SecOC, HSM secure boot | Protocol §2; [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | `SG-CH-01`: prevent unintended loss of service braking; `SG-CH-02`: prevent unintended yaw torque *(OEM HARA pending)*. ASIL-D hardware reference targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; `REQ-CH-SAF-001` |
| FTTI / cycle | Per-safety-goal FTTI 10–20 ms *(illustrative, not HARA-derived)*; 1 ms wheel-speed pulse ISR and 2–5 ms ABS modulation task *(illustrative)*; UN R13-H worst-axle brake response <= 0.6 s (sourced) | `REQ-CH-PERF-001`, `REQ-CH-PERF-003`; [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply, 9–16 V full performance *(assumption)*, cold-crank dip to 6 V *(illustrative)*, ISO 16750 / LV 124 load dump *(qualification target)*; pump peak 20–30 A for <= 3 s *(illustrative)*; critical rail independent of comfort shedding | `REQ-CH-ENV-002`, `REQ-CH-ENV-003` |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; -40 to +85 C ambient with pump duty derate above 105 C board temperature *(illustrative)*; thermal shutdown never disables passive hydraulic service braking | `REQ-CH-ENV-004` |
| Compute / memory budget | 20–30 % CPU load at 5 ms modulation task, 1–2 MB Flash, 128–256 KB RAM, 32 KB NvM calibration and DTC freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): regen cut-out on ABS intervention via `ECU-PT-VCU` while hydraulic fallback stays available. `VAR-PSUV-001` (premium SDV/ADS): ADS brake request is accepted only through `ECU-CH-VDC` authority gate with E2E + SecOC. `VAR-CVAN-001` (commercial van): UN R13 Annex 13 ABS categories 1/2/3. `ABS`+`ESC`+`TCS`+`HSA` packaging merges into `ECU-CH-EBCM` while `ECU-CH-ABS` functional ID, DTC ownership and `Implements` traces remain intact | `REQ-CH-VAR-001..004`; D2 §6 consolidation note |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-ABS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-silent actuator loop | **PASS — binding** | Retain `SAFETY-ISLAND` / `EDGE`; no Ethernet or ZCU in the closed ABS loop |
| `G2` | Regional I/O, high channel count, local power switching | Not primary (four wheel-speed inputs and modulator drivers are local to the brake ECU) | Wheel-speed and solenoid drivers remain on the ABS / EBCM board |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | Prediction and MRM planning on `ECU-CH-CA` / `HPC-ADAS`; pressure authority gate stays in D2 |
| `G4` | Safety redundancy / variant portability | Conditional | Independent rail, clock and CAN FD channel for ADS safety traffic; E2E P05 for wheel-speed PDUs |
| `G5` | Certified legacy ABS algorithm reuse | Conditional | In `VAR-CEV-001` / `VAR-CVAN-001`, merge into `ECU-CH-EBCM` with signed variant coding; never drop ASIL-D DTC ownership |

```mermaid
flowchart TD
  START["Candidate function ABS wheel slip regulation"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH ABS"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS planning only"]
  ISLAND --> G4{"G4 redundancy or variant portability"}
  G4 -->|"YES"| IND["Add independent rail clock and CAN FD"]
  G4 -->|"NO"| DED["Dedicated single island ECU"]
  IND --> G5{"G5 certified legacy algorithm reuse"}
  DED --> G5
  G5 -->|"YES VAR CEV or CVAN"| EBCM["Package merge into ECU CH EBCM keeping ASIL D traces"]
  G5 -->|"NO"| KEEP["Keep ECU CH ABS functional ID"]
```

```mermaid
flowchart LR
  subgraph SENS["Wheel sensing and demand"]
    WSS["4 inductive or Hall wheel speed sensors"]
    PED["ECU CH PED dual brake demand"]
    IMU["Longitudinal accel and yaw rate IMU"]
    VCU["ECU PT VCU regen status"]
    VDC["ECU CH VDC authority coordinator"]
  end
  subgraph ECU["ECU CH ABS SAFETY ISLAND"]
    WSSSWC["SWC CH ABS WSS"]
    SLIPSWC["SWC CH ABS SLIP"]
    MODSWC["SWC CH ABS MOD"]
    DIASWC["SWC CH ABS DIA"]
    RTE["AUTOSAR CP RTE E2E Transformer"]
  end
  subgraph ACT["Hydraulic modulator"]
    INV["4 inlet solenoid valves"]
    OUTV["4 outlet solenoid valves"]
    PUMP["Return pump motor"]
    PRS["Master and wheel circuit pressure sensors"]
  end
  WSS -->|"1 ms pulse integration"| WSSSWC
  PED -->|"Dual demand E2E P05"| DIASWC
  IMU -->|"E2E P04"| DIASWC
  VCU -->|"Regen availability"| DIASWC
  VDC -->|"Authority arbitration"| DIASWC
  DIASWC <--> RTE
  RTE <--> WSSSWC
  RTE <--> SLIPSWC
  RTE <--> MODSWC
  WSSSWC -->|"omega and wheel accel"| SLIPSWC
  SLIPSWC -->|"slip lambda and reference speed"| MODSWC
  MODSWC -->|"raw valve and pump request"| DIASWC
  DIASWC -->|"guarded drive enable"| INV
  DIASWC -->|"guarded drive enable"| OUTV
  DIASWC -->|"guarded drive enable"| PUMP
  PRS -->|"Pressure feedback"| WSSSWC
  PRS -->|"Pressure feedback"| MODSWC
```

```mermaid
flowchart LR
  subgraph PWR["Critical and comfort power domains"]
    BAT["12 V battery and alternator"]
    EF1["Critical eFuse PWR LV CRITICAL"]
    EF2["Comfort eFuse shedding domain"]
    CAP["Pump local bulk capacitance"]
  end
  subgraph SUP["ABS supply supervision"]
    MON["Supply and lockstep monitor"]
    ISO["Galvanically isolated wheel speed inputs"]
    DRV["Solenoid and pump driver ASIC"]
  end
  BAT --> EF1
  BAT --> EF2
  EF1 --> MON
  EF1 --> ISO
  EF1 --> DRV
  EF2 -->|"Sheddable non safety loads"| CAP
  MON -->|"Guarded enable and dual inverted word"| DRV
  ISO -->|"Current mode open short detection"| MON
  DRV -->|"Current feedback"| MON
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-ABS-001` | Straight-line ABS full cycling on low-adhesion surface | Driver | IG_ON, `ARMED`, brake demand > 0, wheel slip above ABS ceiling on ~0.3 surface | Slip estimator -> repeated inlet hold / outlet dump / inlet build -> epsilon >= 0.75, no wheel lock | ASIL-D | `UC-CH-001`, `REQ-CH-FUN-001`, `ECU-CH-ABS` |
| `UC-ABS-002` | Split-mu braking with select-low / select-high control | Driver + road | Left/right surface friction ratio >= 2 *(illustrative test condition per Annex 6 §5.3.2)* | Individual wheel pressure modulation -> yaw moment bounded -> vehicle remains stable | ASIL-D | `UC-CH-001`, `UC-CH-002`, `ECU-CH-ABS`, `ECU-CH-VDC` |
| `UC-ABS-003` | ABS energy consumption endurance and reserve | Driver | Sustained full application from >= 50 km/h on <= 0.3 surface for Annex 6 §5.1 test duration t >= 15 s | Repeated full cycling with pump thermal derate -> supply cut -> four stationary full actuations -> fifth delivers secondary braking | ASIL-D | `REQ-CH-PERF-004`, `ECU-CH-ABS` |
| `UC-ABS-004` | Sensor anomaly detection and yellow warning | Driver / workshop | Wheel-speed sensor open, short, tooth gap or diameter mismatch | Detection by 10 km/h (15 km/h when non-rotation delays verification) -> yellow ABS warning -> exclude affected wheel -> >= 5.15 m/s² service braking | ASIL-D | `UC-CH-001`, `REQ-CH-DIA-002`, `ECU-CH-ABS` |
| `UC-ABS-005` | Regen cut-out and hydraulic handback | Driver + BEV | ABS intervention while `ECU-PT-VCU` regen active | E2E regen inhibit request -> friction torque replaces regen -> uninterrupted slip modulation | ASIL-D | `UC-CH-002`, `REQ-CH-VAR-001`, `ECU-CH-ABS`, `ECU-PT-VCU` |
| `UC-ABS-006` | Authenticated workshop diagnostics and coding | Workshop | UDS session via DoIP gateway, standstill, no active intervention | `0x27`/`0x29` authentication -> `0x19` DTC/freeze frame, `0x2E` signed coding, `0x31` valve self-test with safing interlock | ASIL-D / SEC | `UC-CH-012`, `REQ-CH-DIA-001..003`, `ECU-CH-ABS` |

```mermaid
flowchart TD
  IN["Plausibilised wheel speeds pedal demand and IMU"] --> CYC{"ABS full cycling active"}
  CYC -->|"NO"| BASE["Graduated base hydraulic braking"]
  CYC -->|"YES"| SEL{"Select low or select high by variant"}
  SEL -->|"Select low"| LOW["Lowest wheel speed on axle sets pressure ceiling"]
  SEL -->|"Select high"| HIGH["Per wheel direct control and indirect pair"]
  LOW --> PHASE{"Wheel slip and acceleration trend"}
  HIGH --> PHASE
  PHASE -->|"Slip rising"| DUMP["Outlet open inlet closed DUMP"]
  PHASE -->|"Slip near target"| HOLD["Both valves closed HOLD"]
  PHASE -->|"Slip falling"| BUILD["Inlet open outlet closed BUILD"]
  DUMP --> PUMP{"Accumulator low"}
  HOLD --> PUMP
  BUILD --> PUMP
  PUMP -->|"YES"| PUMPON["Return pump within thermal duty"]
  PUMP -->|"NO"| PUMPOFF["Pump off"]
  PUMPON --> GATE{"Safety monitor gate pass"}
  PUMPOFF --> GATE
  GATE -->|"YES"| HYD["Guarded solenoid PWM"]
  GATE -->|"NO"| SAFE["De energise valves yellow warning and passive hydraulic braking"]
```

---

## 3. Mandatory Requirement Types (8 Types, 30 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-FUN-001` | SYS.1 / SWE.1 | Convert pedal demand into graduated service braking with repeated ABS full cycling on directly controlled wheels, never single-pulse modulation | UN R13-H Annex 6 §2.7 and §5.1 | ASIL-D / P0 | `REQ-CH-FUN-001`, `UC-CH-001` | `ATP-ABS-001` Annex 6 track; `STP-ABS-001` HIL low-mu | `UC-ABS-001` |
| `REQ-ABS-FUN-002` | SWE.1 / SWE.3 | Achieve adhesion utilisation epsilon >= 0.75 on surfaces of about 0.3 and 0.8 at 50 km/h, laden and unladen, for category 1 or 2 ABS | UN R13-H Annex 6 §5.2.1–5.2.5 (sourced) | ASIL-D / P0 | `REQ-CH-FUN-001` | `ATP-ABS-002` adhesion utilisation test | `UC-ABS-001` |
| `REQ-ABS-FUN-003` | SYS.1 / SWE.3 | Control directly controlled wheels so they do not lock on sudden full force at 40 km/h and high speed <= 120 km/h, and on high-to-low adhesion transitions | UN R13-H Annex 6 §5.3.1–5.3.2 | ASIL-D / P0 | `REQ-CH-FUN-001`, `UC-CH-001` | `ATP-ABS-003` split-mu and mu-jump track | `UC-ABS-002` |
| `REQ-ABS-FUN-004` | SWE.1 | Inhibit regenerative braking via `ECU-PT-VCU` during ABS cycling and hand back to friction without deceleration discontinuity | `REQ-CH-VAR-001`; regen interaction note in Annex 6 §5.2.5 footnote 6 | ASIL-D / P1 | `REQ-CH-VAR-001` | `ITP-ABS-004` BEV HIL blend | `UC-ABS-005` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-PERF-001` | SYS.1 | Deliver Type-0 M1 mean fully developed deceleration >= 6.43 m/s² at 100 km/h and worst-axle brake response <= 0.6 s | UN R13-H Annex 3 / §3.1.1 (sourced) | ASIL-D / P0 | `REQ-CH-FUN-001`, `REQ-CH-PERF-001` | `ATP-ABS-001` track and dyno | `UC-ABS-001` |
| `REQ-ABS-PERF-002` | SYS.2 / SWE.2 | Run wheel-speed pulse ISR at 1 ms and ABS phase control at 2–5 ms with bounded jitter and no task overrun *(illustrative)* | 10–20 ms FTTI budget *(illustrative)* | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-ABS-002` OS timing trace; `STP-ABS-002` CPU load injection | `UC-ABS-001` |
| `REQ-ABS-PERF-003` | SYS.1 / SWE.1 | Detect sensor anomaly not later than 10 km/h, or 15 km/h where non-rotation of a wheel delays verification | UN R13-H Annex 6 §4.1.1 (sourced) | ASIL-D / P0 | `REQ-CH-DIA-002` | `ATP-ABS-004` sensor-anomaly drive test | `UC-ABS-004` |
| `REQ-ABS-PERF-004` | SYS.1 | Maintain ABS performance during Annex 6 §5.1 full cycling, then four stationary full actuations, with secondary braking available on the fifth | UN R13-H Annex 6 §5.1.1–5.1.2 (sourced) | ASIL-D / P0 | `REQ-CH-PERF-004` | `ATP-ABS-005` energy-consumption bench and track | `UC-ABS-003` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-SAF-001` | SYS.1 | `SG-CH-01` prevent unintended loss of service braking; FTTI 10–20 ms *(illustrative)*; safe state = de-energise modulation solenoids, retain passive hydraulic braking, illuminate yellow warning | HARA pending; `REQ-CH-SAF-001` | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-CH-001` | `ATP-ABS-006`, `STP-ABS-003` | `UC-ABS-004` |
| `REQ-ABS-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware reference targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % with lockstep core pair, dual-rail monitoring, current-mode wheel inputs and solenoid current feedback | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; decomposition `B(D)+B(D)` only with proven independence | ASIL-D / P0 | `REQ-CH-SAF-001`, `REQ-CH-PERF-005` | `STP-ABS-004` FMEDA and fault injection | `UC-ABS-004` |
| `REQ-ABS-SAF-003` | SWE.1 / SWE.3 | Gate every solenoid and pump drive on dual-inverted enable words, E2E CRC/counter verdict, wheel plausibility and current feedback; never permit a manual ABS disconnect device | UN R13-H Annex 6 §4.4 (sourced); ISO 26262-6 defensive pattern | ASIL-D / P0 | `REQ-CH-SAF-003`, `MOD-CH-001` | `UTP-ABS-MOD-001`, `ITP-ABS-003` | `UC-ABS-001`, `UC-ABS-004` |
| `REQ-ABS-SAF-004` | SYS.2 | Under a single electrical failure affecting only ABS, preserve >= 80 % Type-0 performance (5.15 m/s² and `0.1 v + 0.0075 v²`) and pair it with the specific yellow optical warning | UN R13-H Annex 6 §4.1 and §4.2 (sourced) | ASIL-D / P0 | `REQ-CH-SAF-001` | `ATP-ABS-007` single-failure braking run | `UC-ABS-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images and rollback protection before enabling modulation solenoids | UN R155 / ISO/SAE 21434 against malicious ABS calibration | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-ABS-005` signed/unsigned image test | `UC-ABS-006` |
| `REQ-ABS-SEC-002` | SYS.2 / SWE.2 | Protect wheel-speed and pedal PDUs with AUTOSAR E2E P05 and VDC/ADS PDUs with P04 + SecOC MAC and freshness at the gateway boundary | `REQ-CH-SEC-002`; spoofing/replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-ABS-005` replay and CRC fault injection | `UC-ABS-005`, `UC-ABS-006` |
| `REQ-ABS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` calibration writes and `0x31` actuator routines unless UDS `0x27`/`0x29` authentication passes and vehicle is at standstill with no ABS active | `REQ-CH-SEC-004`; workshop safing *(assumption)* | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-ABS-006` negative response test | `UC-ABS-006` |
| `REQ-ABS-SEC-004` | SYS.2 | Block OTA activation while `ABS_ACTIVE` is set; log integrity failures to `ECU-SY-EDR` / IDS and inhibit unauthenticated bus flooding from affecting the ABS task | `REQ-CH-SEC-003`, `REQ-CH-SEC-005`; UN R156 safe-state gate | ASIL-D / SEC-P1 | `REQ-CH-SEC-003`, `REQ-CH-SEC-005` | `ATP-ABS-008` OTA inhibition; `STP-ABS-006` bus-off test | `UC-ABS-006` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-ABS-006` UDS conformance | `UC-ABS-006` |
| `REQ-ABS-DIA-002` | SWE.1 | Latch DTC plus freeze frame and drive the yellow ABS warning for wheel-speed open/short and plausibility, valve electrical faults, pump stall or over-temperature, E2E/SecOC loss and lost communication | UN R13-H Annex 6 §4.1 (sourced); `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-ABS-003` fault-injection matrix | `UC-ABS-004` |
| `REQ-ABS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for inlet/outlet valve self-test and pump prime only under authenticated standstill safing *(all hex DTC families illustrative pending OEM matrix)* | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-ABS-007` routine and abort test | `UC-ABS-006` |
| `REQ-ABS-DIA-004` | SYS.2 | Report RXSWIN, part number and signed calibration-signature DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified braking software | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-ABS-008` RXSWIN check | `UC-ABS-006` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, coordinate regen-to-friction cut-out with `ECU-PT-VCU` and dual `ECU-CH-PED` demand while retaining hydraulic ABS | `REQ-CH-VAR-001` | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-ABS-009` BEV regen handback | `UC-ABS-005` |
| `REQ-ABS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, accept ADS deceleration requests only via `ECU-CH-VDC` with E2E P04 + SecOC, and cancel on ODD or confidence loss | `REQ-CH-VAR-002`, ISO 21448:2022 | ASIL-D / P0 | `REQ-CH-VAR-002` | `STP-ABS-007` SOTIF trigger injection | `UC-ABS-002` |
| `REQ-ABS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, select UN R13 Annex 13 ABS category 1/2/3 parameters through signed variant coding | `REQ-CH-VAR-003`; [UN R13 Rev.9](https://unece.org/sites/default/files/2024-03/R013r9e.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-ABS-010` heavy-vehicle ABS test | `UC-ABS-001` |
| `REQ-ABS-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so packaging merge into `ECU-CH-EBCM` never drops safety goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004` | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-ABS-008` variant-matrix audit | `UC-ABS-006` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-IF-001` | SYS.2 / SWE.2 | Protect wheel-speed and pedal PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID, 3-byte overhead) and IMU/VDC PDUs with Profile 4 (CRC-32P4 poly 0x1F4ACFB13, 16-bit counter, 16-bit length, 32-bit explicit Data ID, 12-byte overhead), little-endian encoding | [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; `REQ-CH-IF-001` | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-ABS-005` CRC/counter/timeout injection | `UC-ABS-001`, `UC-ABS-005` |
| `REQ-ABS-IF-002` | SWE.1 | Supervise dual pedal channels `CH_PED_Demand_a/b` (m/s²) with independent E2E Data IDs; divergence > 10 % for > 30 ms *(illustrative)* sets plausibility fault and degrades to conservative demand | `REQ-CH-IF-002` | ASIL-D / P0 | `REQ-CH-IF-002` | `UTP-ABS-WSS-003`, `STP-ABS-003` | `UC-ABS-001`, `UC-ABS-004` |
| `REQ-ABS-IF-003` | SWE.2 | Publish `CH_WSS_1..4` (rad/s), `CH_ABS_Slip_1..4` (ratio), `CH_ABS_ValveCmd` (duty %), `CH_ABS_Active` (bool) and `CH_ABS_RegenInhibit` (bool) with explicit units, scaling and timeout supervision | D2 §6 `ECU-CH-ABS` signal list | ASIL-D / P0 | `REQ-CH-IF-003` | `ITP-ABS-002` signal matrix audit | `UC-ABS-001`, `UC-ABS-005` |
| `REQ-ABS-IF-004` | SWE.1 | Accept VDC / ADS pressure requests only with valid E2E + SecOC and heartbeat <= 100 ms *(illustrative)*; on timeout cancel external request without cancelling driver braking | `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-ABS-007` heartbeat loss | `UC-ABS-002` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so magnetic or electrical fields cannot cause unintended solenoid actuation or loss of wheel-speed sensing | UN R13-H Annex 6 §4.3 (sourced); `REQ-CH-ENV-001` | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-ABS-008` EMC chamber with live valves | `UC-ABS-004` |
| `REQ-ABS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without corrupting NvM calibration or entering unsafe valve state | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-ABS-009` supply transient bench | `UC-ABS-004` |
| `REQ-ABS-ENV-003` | SYS.2 / HWE | Feed ABS critical rail from `PWR-LV-CRITICAL` independent of comfort shedding; a single eFuse trip shall never remove both ABS modulation and the passive hydraulic service brake path | `REQ-CH-ENV-003` | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-ABS-004` power fault injection | `UC-ABS-003`, `UC-ABS-004` |
| `REQ-ABS-ENV-004` | HWE / SWE.1 | Thermally derate pump duty above 105 C board temperature *(illustrative)* while prioritising driver braking over ADS comfort; pump shutdown shall never disable passive hydraulic braking | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-ABS-011` thermal soak | `UC-ABS-003` |

---

## 4. V-Model Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-ABS-*` has an `ATP-ABS-*` acceptance criterion at SYS.1; every `SYS-ABS-*` / `HAZ-ABS-*` has an `STP-ABS-*` system or fault-injection test; every `ARCH-ABS-*` has an `ITP-ABS-*` target-bus integration test; every `MOD-ABS-*` has a `UTP-ABS-*` unit test. All gates are *target* `**Status**: Approved` pending OEM HARA and HIL sign-off *(assumption)*. No `Implements` directive may skip from `DOM`/`SYS.1` directly to `MOD` without `SYS.2`/`SWE.1`/`SWE.2`.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | Objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder requirements | `DOM-ABS-001` | `ATP-ABS-DOM-001` | UN R13-H 02 Annex 6 / UN R13 Annex 13 acceptance envelope and `VAR-*` applicability | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; HARA | `REQ-ABS-SYS1-001` | `ATP-ABS-SYS1-001` | Type-0 6.43 m/s², <= 0.6 s, epsilon >= 0.75, 10/15 km/h anomaly detection, 5.15 m/s² single-failure floor | **Status**: Approved *(target)* |
| `HAZ` | ISO 26262-3 HARA and Safety Goals | `HAZ-ABS-001` | `STP-ABS-HAZ-001` | `SG-CH-01` / `SG-CH-02` ASIL-D allocation, per-goal FTTI and safe state *(assumption)* | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, FFI, safe state | `SYS-ABS-002` | `STP-ABS-SYS2-001` | Allocation to four SWCs, FTTI 10–20 ms *(illustrative)*, yellow warning, FFI and DFA boundary | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms | `HWE-ABS-001` | `STP-ABS-HWE-001` | Lockstep, current-mode WSS, valve current sense, dual rail, UN R10 / LV 124 qualification | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-ABS-SWE1-001` | `ITP-ABS-SWE1-001` | SSR slip thresholds, E2E P04/P05 verdict gating, sensor anomaly timing, Dem behaviour | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB | `ARCH-ABS-002` | `ITP-ABS-SWE2-001` | Four-SWC partitioning, scheduling, port interfaces, AUTOSAR CP layers | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-ABS-003` | `UTP-ABS-SWE3-001` | Runnables, phase state machine, debounce, dual-inverted safety storage | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-ABS-CODE-004` | `UTP-ABS-SWE4-001` | MISRA C:2025 / CERT C, static allocation, guarded actuation | **Status**: Approved *(target)* |

### 4.1 Status Gates and `Implements`-Directive Trace

- `DOM-ABS-001`: **Status**: Approved *(target)*; paired `ATP-ABS-DOM-001`; **Implements**: `REQ-CH-FUN-001`, `REQ-CH-SAF-001`.
- `REQ-ABS-SYS1-001`: **Status**: Approved *(target)*; paired `ATP-ABS-SYS1-001`; **Implements**: `DOM-ABS-001`.
- `HAZ-ABS-001`: **Status**: Approved *(target)*; paired `STP-ABS-HAZ-001`; **Implements**: `REQ-ABS-SYS1-001`.
- `SYS-ABS-002`: **Status**: Approved *(target)*; paired `STP-ABS-SYS2-001`; **Implements**: `HAZ-ABS-001`, `REQ-ABS-SYS1-001`.
- `HWE-ABS-001`: **Status**: Approved *(target)*; paired `STP-ABS-HWE-001`; **Implements**: `SYS-ABS-002`.
- `REQ-ABS-SWE1-001`: **Status**: Approved *(target)*; paired `ITP-ABS-SWE1-001`; **Implements**: `SYS-ABS-002`, `HWE-ABS-001`.
- `ARCH-ABS-002`: **Status**: Approved *(target)*; paired `ITP-ABS-SWE2-001`; **Implements**: `REQ-ABS-SWE1-001`.
- `MOD-ABS-003`: **Status**: Approved *(target)*; paired `UTP-ABS-SWE3-001`, `UTP-ABS-WSS-003`, `UTP-ABS-SLIP-001`, `UTP-ABS-MOD-001`; **Implements**: `ARCH-ABS-002`.
- `MOD-ABS-CODE-004`: **Status**: Approved *(target)*; paired `UTP-ABS-SWE4-001`; **Implements**: `MOD-ABS-003`.

### 4.2 Paired Test Plan Matrix and `Implements`-Directive Guard

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-ABS-001`..`ATP-ABS-011` | `DOM-ABS-001`, `REQ-ABS-SYS1-001` | `REQ-ABS-FUN-*`, `REQ-ABS-PERF-*`, `REQ-ABS-SAF-001/004` | `**Status**: Approved` on `SYS.1` | UN R13-H Annex 6 track, adhesion, energy and single-failure runs pass |
| System | `STP-ABS-001`..`STP-ABS-009` | `HAZ-ABS-001`, `SYS-ABS-002`, `HWE-ABS-001` | `HAZ-ABS-001`, `SYS-ABS-002`, `HWE-ABS-001` | `**Status**: Approved` on `HWE` | HIL fault injection, FMEDA, EMC and supply transient pass |
| Integration | `ITP-ABS-001`..`ITP-ABS-008` | `REQ-ABS-SWE1-001`, `ARCH-ABS-002` | `REQ-ABS-SWE1-001`, `ARCH-ABS-002` | `**Status**: Approved` on `SWE.2` | E2E P04/P05, SecOC, UDS/DoIP, signal matrix and variant coding pass |
| Unit | `UTP-ABS-001`..`UTP-ABS-004` | `MOD-ABS-003`, `MOD-ABS-CODE-004` | `MOD-ABS-003`, `MOD-ABS-CODE-004` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, MC/DC on safety guards *(assumption: 100 % ASIL-D)* |

```mermaid
flowchart LR
  DOM["DOM ABS 001"] -->|"Implements"| S1["SYS 1 REQ ABS SYS1 001"]
  S1 -->|"Implements"| HAZ["HAZ HAZ ABS 001"]
  HAZ -->|"Implements"| S2["SYS 2 SYS ABS 002"]
  S2 -->|"Implements"| HW["HWE HWE ABS 001"]
  HW -->|"Implements"| SW1["SWE 1 REQ ABS SWE1 001"]
  SW1 -->|"Implements"| SW2["SWE 2 ARCH ABS 002"]
  SW2 -->|"Implements"| SW3["SWE 3 MOD ABS 003"]
  SW3 -->|"Implements"| SW4["SWE 4 MOD ABS CODE 004"]
  ATP["ATP ABS 001"] -.->|"Verifies"| S1
  STP["STP ABS 003"] -.->|"Verifies"| S2
  ITP["ITP ABS 005"] -.->|"Verifies"| SW2
  UTP["UTP ABS 001"] -.->|"Verifies"| SW4
```

### 4.3 Functional / Safety / Interface Chains

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-ABS-001` | Vehicle shall achieve ABS full cycling, epsilon >= 0.75 and single-failure 5.15 m/s² | `REQ-CH-FUN-001`, `REQ-ABS-FUN-001` | `ATP-ABS-001`, `ATP-ABS-007` |
| `SYS.2` | `SYS2-ABS-001` | Allocate slip estimation to `SWC-CH-ABS-SLIP` and guarded valve phase gating to `SWC-CH-ABS-DIA` | `REQ-ABS-FUN-002`, `REQ-ABS-SAF-003` | `STP-ABS-SYS2-001` |
| `SWE.1` | `SWE1-ABS-001` | Compute lambda = (v_ref - omega R)/v_ref, wheel acceleration and sensor anomaly debounce | `REQ-ABS-FUN-001`, `REQ-ABS-PERF-003` | `ITP-ABS-SWE1-001` |
| `SWE.3` | `SWE3-ABS-001` | Implement select-low/select-high and build/hold/dump phase state machine with dual-inverted enable | `MOD-CH-001`, `ALG-CH-001` | `UTP-ABS-SLIP-001` |
| `SWE.4` | `SWE4-ABS-001` | Saturated fixed-point arithmetic, static arrays, bounded CRC loops, guarded PWM write | `REQ-ABS-SAF-003` | `UTP-ABS-SWE4-001` |

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-ABS-SAF-001` | `SG-CH-01` prevent unintended loss of service braking | ASIL-D / 10–20 ms *(illustrative)* | `REQ-CH-SAF-001`, `HAZ-CH-001` | `ATP-ABS-SYS1-001`, `STP-ABS-HAZ-001` |
| `SYS.2` | `SYS2-ABS-SAF-001` | TSR: independent monitor core, current feedback, passive hydraulic fallback and yellow warning | ASIL-D / 10–20 ms *(illustrative)* | `REQ-ABS-SAF-001`, `REQ-ABS-SAF-002` | `STP-ABS-003`, `STP-ABS-004` |
| `SWE.1` | `SWE1-ABS-SAF-001` | SSR: E2E P04/P05, dual pedal plausibility, sensor anomaly by 10/15 km/h, no manual disable | ASIL-D / 5 ms *(illustrative)* | `REQ-ABS-SAF-003`, `REQ-ABS-PERF-003` | `ITP-ABS-003` |
| `SWE.3` | `SWE3-ABS-SAF-001` | Dual-inverted `enable`/`enable_inv`, independent monitor runnable, Dem and lamp drive | ASIL-D / 5 ms *(illustrative)* | `MOD-CH-001` | `UTP-ABS-MOD-001` |
| `SWE.4` | `SWE4-ABS-SAF-001` | Guarded actuation only when `(enable == 0xA55A) && (enable_inv == 0x5AA5) && E2E_OK` | ASIL-D | `REQ-ABS-SAF-003` | `UTP-ABS-SWE4-001` |

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (WSS pulse/current driver, solenoid/pump driver, pressure ADC) -> Microcontroller Drivers (ADC, PWM, SPI, CAN FD, GPT). Four ASIL-D SWCs derive directly from the D2 ancestor names.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    WSS["SWC CH ABS WSS wheel speed acquisition and plausibility"]
    SLIP["SWC CH ABS SLIP slip reference and mu estimation"]
    MOD["SWC CH ABS MOD phase arbitration and guarded drive"]
    DIA["SWC CH ABS DIA E2E diagnostics and calibration"]
  end
  subgraph RTE["RTE and VFB"]
    E2E["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM signed calibration and coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    WSSD["Wheel speed current mode driver"]
    SOL["Solenoid and pump driver with current sense"]
    PRSD["Pressure sensor ADC"]
    CANFD["CAN FD driver"]
  end
  DIA <--> E2E
  E2E <--> SECOC
  SECOC <--> VFB
  VFB <--> WSS
  VFB <--> SLIP
  VFB <--> MOD
  VFB <--> DIA
  WSS -->|"omega and sensor state"| SLIP
  SLIP -->|"slip lambda and v ref"| MOD
  MOD -->|"raw valve and pump request"| DIA
  DIA -->|"guarded enable and PWM"| SOL
  WSSD --> WSS
  PRSD --> SLIP
  CANFD --> DIA
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> DIA
  WDG --> DIA
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-ABS-WSS` | Four wheel-speed pulse integration, open/short detection, tooth debounce and anomaly timing | `SWC-CH-ABS-WSS` | ASIL-D | `Task_WSS` 5 ms + pulse ISR 1 ms | 0.9 ms |
| `SWC-CH-ABS-SLIP` | Reference-speed selection, wheel acceleration, slip ratio and adhesion estimate | `SWC-CH-ABS-SLIP` | ASIL-D | `Task_Slip` 5 ms | 1.1 ms |
| `SWC-CH-ABS-MOD` | Build/hold/dump phase arbitration, select-low/select-high allocation, energy management | `SWC-CH-ABS-MOD` | ASIL-D | `Task_Ctrl` 2–5 ms | 1.4 ms |
| `SWC-CH-ABS-DIA` | Independent safety monitor with dual-inverted enable, E2E/SecOC, UDS/DoIP, Dem, calibration and coded variants | `SWC-CH-ABS-DIA` | ASIL-D / SEC | `Task_Mon` 5 ms on monitor core + event UDS | 0.9 ms |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-CH-ABS-WSS` — Wheel-Speed Acquisition and Plausibility

**Purpose:** convert four wheel-speed pulse trains into angular velocities, detect open/short/tooth-gap faults within the UN R13-H Annex 6 §4.1.1 detection window (10 km/h, or 15 km/h when non-rotation delays verification), and publish a sensor-state bitfield. *(illustrative)* debounce values require calibration on target sensors.

```mermaid
flowchart LR
  P1["WSS FL pulse train"] --> F1["Period and tooth gap debounce"]
  P2["WSS FR pulse train"] --> F1
  P3["WSS RL pulse train"] --> F1
  P4["WSS RR pulse train"] --> F1
  F1 --> OMEGA["Four wheel omega rad/s"]
  OMEGA --> PLAUS["Wheel plausibility and open short current check"]
  PLAUS --> ACC["Wheel angular acceleration"]
  IMU["IMU longitudinal accel"] --> ACC
  ACC --> OUT1["Port CH_WSS_1..4 and CH_ABS_WheelAccel"]
  PLAUS --> OUT2["Port CH_ABS_SensorState"]
```

```mermaid
flowchart TD
  START["1 ms pulse ISR and 5 ms runnable"] --> GAP{"Tooth period within maximum gap"}
  GAP -->|"NO"| OPEN["Open or short suspect start debounce"]
  OPEN --> DB{"Fault persistent over calibrated debounce"}
  DB -->|"YES"| DTC["Set wheel speed DTC and exclude wheel"]
  DB -->|"NO"| START
  GAP -->|"YES"| OMEGA["Compute omega and wheel accel"]
  OMEGA --> SPD{"Vehicle speed above 10 km/h or 15 km/h delayed"}
  SPD -->|"NO"| START
  SPD -->|"YES"| PLAUS{"Cross wheel and IMU plausibility pass"}
  PLAUS -->|"NO"| DTC
  PLAUS -->|"YES"| PUB["Publish valid wheel set"]
  DTC --> SAFEOUT["Publish degraded sensor state to SLIP and DIA"]
  PUB --> SAFEOUT
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_WSS_Pulse_1..4` | Inductive/Hall pulse period, 1 ms ISR *(illustrative)* | Current-mode open/short detection | 1 ms *(illustrative)* |
| In | `CH_IMU_Ax`, `CH_PED_Demand_a/b` | m/s² | E2E P04 / P05 via `SWC-CH-ABS-DIA` | 5 ms *(illustrative)* |
| Out | `CH_WSS_1..4`, `CH_ABS_WheelAccel_1..4` | rad/s, rad/s² | Internal ASIL-D VFB | 5 ms *(illustrative)* |
| Out | `CH_ABS_SensorState` | 8-bit bitfield | Internal VFB -> `SLIP` / `DIA` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_WSS` 5 ms *(illustrative)*, WCET 0.9 ms *(illustrative)*; calibration: pole tooth count, wheel radius `R_w` (m), maximum tooth gap, open-circuit current threshold, sensor-anomaly debounce, 10/15 km/h statutory detection bounds *(sourced)*, tyre-diameter mismatch threshold *(illustrative)*; stored in NvM with signature and variant binding.

**Failure modes and DTC / UDS** *(hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Wheel-speed sensor open or short | Pulse timeout / current out of window | Exclude wheel, degrade ABS to remaining wheels, yellow warning | `C0035`–`C0050` per corner, `0x19` freeze frame |
| Wheel-speed plausibility / tyre diameter mismatch | Reference speed divergence > 20 % *(illustrative)* for > 100 ms *(illustrative)* | Disable ABS on suspect axle, retain base braking | `C0055`, `U0300` coding mismatch |
| Sensor anomaly not detectable at standstill | Unvalidated channel at 10 km/h (15 km/h delayed) | Latch yellow warning per Annex 6 §4.1.1 | `C0040` / `C0042`, `0x19` |

### 6.2 `SWC-CH-ABS-SLIP` — Reference Speed and Slip Estimation

**Purpose:** compute a plausibilised reference vehicle speed, per-wheel slip ratio and wheel deceleration/acceleration trends, plus an adhesion estimate used by the phase controller to satisfy epsilon >= 0.75.

```mermaid
flowchart TD
  OMEGA["Four wheel omega"] --> REF{"All four wheels plausible"}
  REF -->|"YES"| SEL["Reference speed = highest wheel speed"]
  REF -->|"NO"| FALL["Reference speed = IMU accel integration plus remaining wheels"]
  SEL --> SLIP["Slip lambda and wheel acceleration per wheel"]
  FALL --> SLIP
  SLIP --> MU["Low adhesion high adhesion classifier"]
  MU --> OUT["Port CH_ABS_Slip_1..4 CH_ABS_RefSpeed CH_ABS_MuEst"]
```

```mermaid
sequenceDiagram
  autonumber
  participant ISR as WSS pulse ISR
  participant WSS as SWC CH ABS WSS
  participant SLIP as SWC CH ABS SLIP
  participant MOD as SWC CH ABS MOD
  participant DIA as SWC CH ABS DIA
  ISR->>WSS: Capture four wheel pulse timestamps
  WSS->>WSS: Compute omega and sensor state
  WSS->>SLIP: CH_WSS_1..4 CH_ABS_SensorState
  DIA->>SLIP: Validated IMU Ax and pedal demand
  SLIP->>SLIP: Select reference speed and slip lambda
  SLIP->>MOD: CH_ABS_Slip_1..4 CH_ABS_RefSpeed CH_ABS_MuEst
  Note over ISR,MOD: Inject rear right wheel open circuit at 30 km/h
  ISR-->>WSS: Zero pulse train exceeds debounce
  WSS->>DIA: Dem event C0050 and freeze frame
  WSS->>SLIP: Sensor state marks RR invalid
  SLIP->>MOD: Reference speed from IMU plus three wheels
  MOD->>DIA: Yellow ABS warning and degraded ABS request
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_WSS_1..4`, `CH_ABS_SensorState`, `CH_IMU_Ax` | rad/s, bitfield, m/s² | Internal VFB / E2E P04 | 5 ms *(illustrative)* |
| Out | `CH_ABS_Slip_1..4`, `CH_ABS_RefSpeed`, `CH_ABS_MuEst` | ratio, m/s, ratio | Internal ASIL-D VFB -> `MOD` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Slip` 5 ms *(illustrative)*, WCET 1.1 ms *(illustrative)*; calibration: slip trigger lambda_T, wheel deceleration trigger, IMU reference-speed blend gain, low-mu classifier bounds; epsilon >= 0.75 is a sourced acceptance outcome, not a calibration constant.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Reference speed implausible | IMU integration and wheel set divergence | Inhibit ABS cycling, retain passive hydraulic braking | `C0055`, `C1A00` *(illustrative)* |
| Wheel deceleration spike without pressure change | Wheel accel vs pressure sensor mismatch | Flag sensor plausibility, exclude affected wheel | `C0040`–`C0050`, `0x19` |

### 6.3 `SWC-CH-ABS-MOD` — ABS Phase Arbitration and Energy Management

**Purpose:** arbitrate driver pressure, VDC stability demands and ABS slip ceilings; select select-low or select-high per coded variant; run repeated build/hold/dump full cycling; supervise pump duty so Annex 6 §5.1 energy consumption and thermal endurance are preserved.

```mermaid
flowchart LR
  PED["PED demand m/s2"] --> ARB["Pressure demand arbiter"]
  SLIP["Wheel slip and mu"] --> ABS["ABS slip controller"]
  VDC["VDC differential pressure"] --> ARB
  ABS --> ARB
  ARB --> SEL{"Coded modulation mode"}
  SEL -->|"Select low"| SLOW["Axle minimum speed sets pressure ceiling"]
  SEL -->|"Select high"| SHIGH["Direct and indirect per wheel control"]
  SLOW --> PHASE["Build hold dump phase allocator"]
  SHIGH --> PHASE
  PHASE --> PUMP["Return pump duty and thermal limit"]
  PHASE --> RAW["Raw valve and pump request"]
  PUMP --> RAW
```

```mermaid
flowchart TD
  EN["2 to 5 ms phase runnable"] --> ARM{"ABS enabled and speed above low speed inhibit"}
  ARM -->|"NO"| BASE["Graduated service pressure only"]
  ARM -->|"YES"| SLIPCHK{"Any wheel slip above ABS ceiling"}
  SLIPCHK -->|"YES"| TREND{"Slip and wheel accel trend"}
  TREND -->|"Rising slip"| DUMP["Outlet open inlet closed DUMP"]
  TREND -->|"Near target"| HOLD["Both valves closed HOLD"]
  TREND -->|"Falling slip"| BUILD["Inlet open outlet closed BUILD"]
  SLIPCHK -->|"NO"| VDCCHK{"VDC pressure demand present"}
  VDCCHK -->|"YES"| DIFF["Differential pressure within ABS ceiling"]
  VDCCHK -->|"NO"| NORM["Normal graduated BUILD"]
  DUMP --> PUMPCHK{"Pump accumulator low"}
  HOLD --> PUMPCHK
  BUILD --> PUMPCHK
  DIFF --> PUMPCHK
  NORM --> PUMPCHK
  PUMPCHK -->|"YES"| PUMPON["Pump on within thermal duty"]
  PUMPCHK -->|"NO"| PUMPOFF["Pump off"]
  PUMPON --> GATE["Request guarded enable from DIA"]
  PUMPOFF --> GATE
  BASE --> GATE
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_ABS_Slip_1..4`, `CH_ABS_RefSpeed`, `CH_ABS_MuEst` | ratio, m/s, ratio | Internal VFB from `SLIP` | 5 ms *(illustrative)* |
| In | `CH_PED_Demand_a/b`, `CH_VDC_PressureCmd`, `CH_ABS_RegenAvailable` | m/s², bar, bool | E2E P05 / P04 + SecOC via `DIA` | 5 ms *(illustrative)* |
| Out | `CH_ABS_RawValveReq_1..8`, `CH_ABS_PumpReq` | duty %, bool | Internal VFB -> `DIA` | 2–5 ms *(illustrative)* |
| Out | `CH_ABS_ValveCmd`, `CH_ABS_Active`, `CH_ABS_RegenInhibit` | duty %, bool, bool | E2E P05 via `DIA` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Ctrl` 2–5 ms *(illustrative)*, WCET 1.4 ms *(illustrative)*; calibration: ABS slip ceiling lambda_T, build/dump pressure gradients (bar/ms), select-low/select-high mode, pump thermal derate table above 105 C *(illustrative)*, low-speed inhibit threshold *(illustrative)*. Type-0 6.43 m/s², <= 0.6 s response and epsilon >= 0.75 are sourced acceptance targets.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Inlet/outlet valve stuck or current deviation | Current feedback vs commanded duty and pressure sensor | Disable ABS on affected circuit, conventional braking, yellow warning | `C1070`–`C1099` circuit-specific, `0x31` valve self-test |
| Pump motor stall or overcurrent | Current sense and pressure rise | Pump off, restrict repeated cycling, retain base braking | `C1095`, `0x19` freeze frame |
| Energy reserve below Annex 6 §5.1 requirement | Pump duty and accumulator pressure supervision | Limit ABS duty cycle, preserve secondary braking on fifth actuation | `C1095`, `ATP-ABS-005` |

### 6.4 `SWC-CH-ABS-DIA` — Safety Gate, E2E, Diagnostics and Calibration

**Purpose:** execute an independent monitor runnable on the lockstep/monitor core, verify E2E/SecOC and supply health, write dual-inverted enable words before guarded PWM release, drive the mandated yellow warning, and terminate UDS/DoIP, Dem/FiM, NvM coding and RXSWIN reporting.

```mermaid
flowchart LR
  WSS["WSS sensor state"] --> CHK["Independent plausibility checks"]
  SLIP["SLIP slip and mu"] --> CHK
  MOD["MOD raw valve and pump request"] --> CHK
  E2E["E2E P04 P05 and SecOC status"] --> CHK
  WDG["WdgM and lockstep status"] --> CHK
  CUR["Valve and pump current feedback"] --> CHK
  CHK --> DEC{"All ASIL D gates pass"}
  DEC -->|"YES"| DUAL["Dual inverted enable words 0xA55A and 0x5AA5"]
  DEC -->|"NO"| SAFE["Clear both enable words and de energise valves"]
  DUAL --> DRV["Guarded PWM output enable"]
  SAFE --> FALL["Passive hydraulic service braking retained"]
  SAFE --> WARN["Yellow ABS warning and Dem freeze frame"]
  FALL --> DRV
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester
  participant GW as DoIP gateway
  participant DIA as SWC CH ABS DIA
  participant MON as Independent monitor core
  participant NVM as NvM and HSM
  TST->>GW: UDS 0x22 read RXSWIN and calibration signature
  GW->>DIA: Routed UDS request
  DIA->>NVM: Read signed RXSWIN DID
  DIA-->>TST: Positive response
  TST->>DIA: UDS 0x2E write coding dataset
  DIA->>MON: Query ABS_ACTIVE and standstill
  MON-->>DIA: No active modulation and standstill confirmed
  DIA->>NVM: Verify HSM signature and variant binding
  alt Signature valid and safing satisfied
    DIA->>NVM: Commit signed variant coding slot
    DIA-->>TST: 0x2E positive response
  else Signature invalid or ABS active
    DIA-->>TST: NRC 0x33 securityAccessDenied or 0x22 conditionsNotCorrect
    DIA->>MON: Log security event to EDR snapshot
  end
  TST->>DIA: UDS 0x31 valve self test
  DIA->>MON: Request guarded isolated valve test
  MON-->>DIA: Current feedback pass or abort
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD PDUs from `WSS`, `IMU`, `PED`, `VCU`, `VDC` | AUTOSAR PDU, little-endian | E2E P04/P05 + SecOC MAC/freshness | 2–10 ms *(illustrative)* |
| In | UDS `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` | ISO 14229-1 | `0x27`/`0x29` auth + safing interlock | Event |
| Out | `CH_ABS_Enable`, `CH_ABS_EnableInv`, `CH_ABS_PWM_1..8` | 0xA55A / 0x5AA5, duty % | Dual-inverted storage + hardware monitor | 2–5 ms *(illustrative)* |
| Out | `CH_ABS_WarningLamp`, `CH_ABS_SafeState`, `CH_Dem_EventReq`, `CH_RXSWIN` | bool, enum, event, string | To `MON`, `ECU-SY-EDR`, gateway | Event / on request |

**Scheduling & calibration:** `Task_Mon` 5 ms on monitor core *(illustrative)*, WCET 0.9 ms *(illustrative)*; watchdog alive/timeout 10–20 ms *(illustrative)*; E2E MaxDeltaCounter per PDU *(illustrative, bound to bus cycle)*; yellow warning obeys UN R13-H Annex 6 §4.1 and is never defeated by a manual switch (§4.4).

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Monitor core / lockstep mismatch | Hardware lockstep and WdgM | Reset, valves de-energised, passive hydraulic braking, yellow warning | `B1342` ECU internal fault |
| E2E CRC/counter or SecOC failure | AUTOSAR E2E / SecOC verdict | Discard PDU, degrade affected function, cancel external demand | `U0100`, `U0121`, `U1A00` *(illustrative)* |
| Unsigned coding / calibration | HSM signature at boot | Refuse modulation enable, passive braking | `U0300`, NRC `0x33` / `0x22` |

---

## 7. Operating Modes and End-to-End Fault Injection

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARMED: Power on self test and sensor plausibility pass
  INIT --> DEGRADED: Self test failure
  ARMED --> BASE_BRAKE: Pedal demand above zero
  BASE_BRAKE --> FULL_CYCLING: Slip above ABS ceiling
  FULL_CYCLING --> BASE_BRAKE: Slip cleared
  FULL_CYCLING --> THERMAL_DERATE: Pump duty thermal limit reached
  THERMAL_DERATE --> FULL_CYCLING: Temperature recovered
  ARMED --> DEGRADED: Single wheel sensor fault confirmed
  DEGRADED --> BASE_BRAKE: Yellow warning on and reduced ABS retained
  DEGRADED --> SAFE_PASSIVE: Second independent fault or monitor mismatch
  FULL_CYCLING --> SAFE_PASSIVE: Monitor gate denied
  SAFE_PASSIVE --> SERVICE: Fault latched and workshop repair
  SERVICE --> INIT: Authenticated repair and ignition cycle
```

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant PED as ECU CH PED
  participant WSS as SWC CH ABS WSS
  participant SLIP as SWC CH ABS SLIP
  participant MOD as SWC CH ABS MOD
  participant DIA as SWC CH ABS DIA
  participant HYD as Hydraulic modulator
  DRV->>PED: Apply full brake pedal demand
  PED->>DIA: Dual demand E2E P05
  DIA->>WSS: Validated pedal and IMU status
  WSS->>SLIP: Four wheel omega and sensor state
  SLIP->>MOD: Slip lambda and reference speed
  MOD->>DIA: Raw valve and pump request
  DIA->>HYD: Dual inverted enable plus guarded PWM
  Note over WSS,HYD: Inject RR wheel speed open circuit plus IMU E2E CRC fault
  WSS->>DIA: Dem C0050 after calibrated debounce
  DIA->>MOD: E2E FAIL on IMU P04
  MOD->>DIA: Request safe state
  DIA->>HYD: Clear enable words and de energise valves within FTTI
  DIA-->>DRV: Yellow ABS warning lamp via cluster gateway
  HYD-->>DRV: Passive hydraulic braking at or above 5.15 m/s2
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`ABS_Mon_Gate`):** ports `RawValveReq[8]`, `SensorStateBitfield`, `E2EStatus`, `ValveCurrent[8]`; runnable `RE_AbsMonGate_5ms`; internal data `uint16 enable_word`, `uint16 enable_inv_word`, `uint16 dem_bitmask`; return codes `ABS_OK (0)`, `ABS_NOT_OK (1)`, `ABS_DEGRADED (2)`; error handling = clear both enable words, request Dem event, set safe-state flag; no dynamic allocation and all loops bounded by compile-time `ABS_NUM_VALVES`.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, dual-inverted safety storage and E2E/Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Abs_Types.h"

#define ABS_NUM_VALVES       (8U)
#define ABS_ENABLE_MAGIC     (0xA55AU)
#define ABS_ENABLE_INVERSE   (0x5AA5U)
#define ABS_OK               (0U)
#define ABS_NOT_OK           (1U)
#define ABS_DEGRADED         (2U)

static uint16 Abs_EnableWord;
static uint16 Abs_EnableInvWord;

static void Abs_ClearEnable(void)
{
    Abs_EnableWord = 0U;
    Abs_EnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Abs_MonGate_5ms(const Abs_RawReqType *req,
                      const uint16 sensor_state,
                      uint16 e2e_status,
                      const uint16 valve_current[ABS_NUM_VALVES])
{
    uint8 idx;
    uint8 ret = ABS_OK;

    if ((req == NULL_PTR) || (valve_current == NULL_PTR)) {
        Abs_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ABS_B1342, DEM_EVENT_STATUS_FAILED);
        return ABS_NOT_OK;
    }
    if (e2e_status != E2E_OK) {
        Abs_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ABS_E2E, DEM_EVENT_STATUS_FAILED);
        return ABS_NOT_OK;
    }
    if (sensor_state != ABS_SENSORS_OK) {
        Abs_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ABS_SENSOR, DEM_EVENT_STATUS_FAILED);
        return ABS_DEGRADED;
    }
    for (idx = 0U; idx < ABS_NUM_VALVES; ++idx) {
        if ((req->ValveDuty[idx] > ABS_DUTY_MAX) ||
            (valve_current[idx] > ABS_CURRENT_MAX)) {
            ret = ABS_NOT_OK;
            break;
        }
    }
    if (ret == ABS_OK) {
        Abs_EnableWord = ABS_ENABLE_MAGIC;
        Abs_EnableInvWord = ABS_ENABLE_INVERSE;
    } else {
        Abs_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ABS_VALVE, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **Annex 6 of UN R13-H 02 series is the authoritative ABS source, not Annex 4 or Annex 9.** Annex 6 §2.7 defines "full cycling" as repeated modulation excluding single-modulation stops, §5.2.1 sets epsilon >= 0.75, §4.1/§4.1.1 set the yellow warning and 10/15 km/h anomaly detection, §4.2 sets the single-electrical-failure 5.15 m/s² and `0.1 v + 0.0075 v²` floor, §4.3 requires UN R10 EMC, §4.4 prohibits a manual ABS disconnect, and §5.1 sets the energy-consumption sequence ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), [UNECE R013Hr4am6e](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), accessed 2026-12-26).
- **ABS is a functional ID in a consolidated production module.** Production passenger cars collapse ABS/TCS/ESC/HSA into one electronic brake control module (`ECU-CH-EBCM`), so `ECU-CH-ABS` must be treated as a functional/vECU allocation with explicit `VAR-*` packaging traces rather than a guaranteed discrete metal box ([D2 web evidence §4 G1](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26).
- **ASIL-D numbers are item-level targets, not automatic decomposition credit.** ISO 26262-9:2018 Table 1 permits only `D(D)+QM(D)`, `C(D)+A(D)` or `B(D)+B(D)` and Clause 7 requires dependent-failure analysis for independence; lockstep, dual-rail and independent monitor credit require FMEDA and fault-injection evidence, not architecture diagrams alone ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26).
- **E2E is detection-only.** AUTOSAR E2E P04/P05 must be paired with consumer timeout and MaxDeltaCounter reactions; P04 adds a 12-byte header to 2–5 ms CAN FD frames, so P05 (3-byte header) is preferred for wheel-speed/pedal PDUs where the quantitative safety case permits ([AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; D2 gap `G9`).
- **A blanket 10–20 ms FTTI is an assumption.** FTTI must be derived per safety goal from HARA plus FDTI/FRTI allocation and HIL measurement (D2 gap `G11`); the sourced statutory brake-response bound is <= 0.6 s worst axle.

## References

1. UN Regulation No. 13-H, 02 series of amendments (EU 2026/502; Annex 6 ABS §§2.7, 4.1, 4.1.1, 4.2, 4.3, 4.4, 5.1, 5.2; Type-0 6.43 m/s², <= 0.6 s) — [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
2. UNECE E/ECE/324/Rev.2/Add.12H/Rev.4/Amend.5, UN R13-H 02 series (in force 12 June 2025) — [unece.org R013Hr4am6e.pdf](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf) — accessed 2026-12-26.
3. UN Regulation No. 13 Rev.9 (Annex 13 ABS categories 1/2/3 and full cycling for heavy vehicles) — [unece.org R013r9e.pdf](https://unece.org/sites/default/files/2024-03/R013r9e.pdf) — accessed 2026-12-26.
4. ISO 26262-5:2018 — Functional safety, Part 5: hardware-level development (PMHF, SPFM, LFM) — [iso.org](https://www.iso.org/standard/68387.html) — accessed 2026-12-26.
5. ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses (Table 1 decomposition, Clause 6 coexistence, Clause 7 dependent failures) — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. AUTOSAR FO R24-11 — E2E Protocol Specification (Profile 4 and Profile 5 CRC polynomials, counters, Data ID, byte order) — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — Cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UN R155 / UN R156 (SUMS, RXSWIN, safe-state update gating) — [unece.org vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
8. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, item-level safety goals and per-goal FTTI / FDTI / FRTI are not public: ASIL-D classification, 10–20 ms FTTI and any `B(D)+B(D)` independence claim are *(illustrative)* / *(assumption)* pending sign-off.
- All DTC hex families, E2E Data IDs, SecOC freshness values, calibration thresholds (slip lambda, wheel-acceleration trigger, sensor debounce, tyre-diameter mismatch, pump thermal derate above 105 C, low-speed inhibit) and power/current/memory figures are *(illustrative)* / *(assumption)*.
- Exact P04 vs P05 assignment per CAN FD PDU, DoIP gateway routing, `ECU-CH-EBCM` packaging merge trace boundaries and ADS request authority split with `ECU-CH-VDC` require D2 system-level integration agreement.

