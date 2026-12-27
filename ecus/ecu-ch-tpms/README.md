# ECU-CH-TPMS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tpms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tpms.md).

# ECU-CH-TPMS — Tire Pressure Monitoring ECU: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-TPMS` — Tire Pressure Monitoring ECU (input `WEB-A16`) · **Domain SWC ancestors:** `SWC-CH-TPMS-RF`, `SWC-CH-TPMS-PRES`, `SWC-CH-TPMS-BATT`, `SWC-CH-TPMS-RELEARN`  
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM dual-market type approval and HIL sign-off *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) · [D2 architecture engineering detail](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII with no HTML line-break tags; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-TPMS` is the direct tire-pressure monitoring receiver, dual-market warning evaluator and wheel-ID registry hosted in `ZCU-RR` (with RF receiver front-end and LF wake coils). Wheel-mounted pressure/temperature transmitters report on a regionally type-approved UHF RF band after LF wake; the receiver correlates wheel IDs (auto-location or workshop relearn), latches low-pressure and malfunction tell-tales per the applicable market regime, supervises transmitter battery health, and exposes `CH_TPMS_Press_1..4` (kPa), `CH_TPMS_Temp` and a wheel-ID / tire-radius-correction DID to `ECU-CH-ESC` / `ECU-CH-VDC`.

**Working concept in one sentence:** receive authenticated/counter-checked RF pressure frames -> correlate wheel ID and reject stale or replayed frames -> evaluate market-specific pressure, diffusion and malfunction warning windows -> drive low-pressure/malfunction tell-tales and publish wheel pressure/radius correction with a bounded timeout to chassis consumers.

Primary regulatory anchors (all accessed 2026-12-26):
- **US FMVSS 138 (49 CFR 571.138 S4.2):** low-pressure tell-tale within **20 minutes** after pressure falls to **25 % below cold placard pressure** or the Table 1 minimum activation pressure (MAP), whichever is higher: **140 kPa (20 psi)** P-metric Standard Load, **160 kPa (23 psi)** Extra Load, **200 kPa (29 psi)** Load Range C, **240 kPa (35 psi)** Load Ranges D and E; stowed spare not required ([eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), accessed 2026-12-26).
- **UN R64 (02 series):** warning within **10 minutes** for a puncture of **20 % or 150 kPa** (whichever is higher), within **60 minutes cumulative driving** for diffusion loss of **20 %**, and within **10 minutes** for a malfunction affecting generation/transmission of control or response signals; operation required from **40 km/h or below** up to maximum design speed; UN R10 EMC applies ([EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), accessed 2026-12-26).
- **UN R141 (2021/1463):** tightens to **10 minutes** for 20 % loss with minimum **150 kPa** for C1 tyres and **220 kPa** for C2 tyres ([EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng), accessed 2026-12-26).

Safety classification is **QM with regulated warning lamp in typical production (G6)**; the canonical catalogue lists **ASIL-B *(illustrative pending OEM HARA)*** because `ECU-CH-TPMS` publishes tire-radius correction into the `ECU-CH-ESC` / `ECU-CH-VDC` slip and yaw models. This dossier splits the QM direct RF/warning supervision from the safety-relevant radius-correction publication, with a bounded staleness timeout and default radius factor of 1.0 on loss *(assumption)*. Hazard-derived timing here is **minutes-scale regulatory warning windows**, plus a milliseconds-to-seconds staleness bound for the radius-correction signal — not a blanket 10–20 ms chassis FTTI (G-11).

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-TPMS` — Tire Pressure Monitoring ECU | Master catalogue §3 `WEB-A16` |
| Host | `ZCU-RR` receiver and wheel-ID registry; wheel transmitters inside tyres; LF wake coils and UHF RF front-end local to rear/body harness | Master catalogue §3; D2 `G2`; [web-evidence G10](../web-evidence/02-chassis-braking-dynamics.md) |
| SoC class | S32K3-class 32-bit MCU + UHF RF receiver and LF wake driver *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: COM/CAN FD, LIN for RF receiver module I/F, E2E Profile 5 (pressure/status PDUs), Dem/Dcm, FiM, NvM, WdgM, Csm/SecOC on gateway boundary, HSM secure boot | Protocol §2; [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | QM / ASIL-B *(illustrative pending OEM HARA)*; split between QM RF/warning supervision and ASIL-B *(illustrative)* wheel-ID/radius-correction publication to `ECU-CH-ESC` / `ECU-CH-VDC`; safe state = default radius correction 1.0 + regulated tell-tale | [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26 |
| FTTI / cycle | **Regulatory window, not ms FTTI:** FMVSS 138 <= 20 min; UN R64 puncture/malfunction <= 10 min, diffusion <= 60 min cumulative; UN R141 <= 10 min. Wheel-ID / radius-correction staleness to ESC/VDC bounded *(illustrative 1 s publication, 5 s timeout)*; RF frame debounce 2–10 s *(illustrative)* | [eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), [EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), [EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng), [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply; 9–16 V full performance *(assumption)*; cold-crank dip to 6 V *(illustrative)*; quiescent current low enough that TPMS stays alive in `OFF` mode per `REQ-CH-ENV-005` *(exact limit illustrative pending OEM spec)*; wheel transmitter battery life >= 5–10 years *(assumption)* | `REQ-CH-ENV-002`, `REQ-CH-ENV-005` |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; wheel transmitters rated for -40 to +125 C ambient *(illustrative)*; RF threshold compensation over temperature | `REQ-CH-ENV-004` |
| Compute / memory budget | ~3–6 % CPU, 128–256 KB Flash, 32–64 KB RAM, 8 KB NvM wheel-ID registry and dual-market calibration *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001`: regional RF band 315/433 MHz and EV-specific wheel-load pressure map *(assumption)*; `VAR-PSUV-001`: auto-location plus winter/wheel-set relearn profiles; `VAR-CVAN-001`: Load Range C/D/E MAP table 200/240 kPa per FMVSS 138 and C2 220 kPa per UN R141; stowed spare policy per market | [eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), [EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng), [web-evidence G10](../web-evidence/02-chassis-braking-dynamics.md) |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-TPMS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | **FAIL — no braking/steering closed loop** | No safety-island placement required; no actuator command authority |
| `G2` | Regional rear I/O, RF receiver aggregation, local bus | **PASS — hosting gate** | Host receiver/registry in `ZCU-RR`; wheel transmitters stay local to wheels |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration | Delegated | Cluster gateway displays tell-tale; `ECU-SY-VHM` gates updates |
| `G4` | Safety redundancy / variant portability | Conditional | MPU/coexistence evidence if radius-correction path is claimed ASIL-B; default radius 1.0 on timeout |
| `G5` | Certified legacy algorithm reuse | Conditional | Auto-location and relearn algorithms may be reused as SEooC with FFI evidence |

```mermaid
flowchart TD
  START["Candidate function TPMS pressure monitoring"] --> G1{"G1 ASIL D sub 20 ms loop"}
  G1 -->|"YES"| ISLAND["SAFETY ISLAND not required"]
  G1 -->|"NO"| G2{"G2 rear regional RF I O"}
  G2 -->|"YES"| ZRR["Host receiver in ZCU RR"]
  G2 -->|"NO"| EDGE["Dedicated TPMS ECU"]
  ZRR --> G3{"G3 display and OTA delegation"}
  EDGE --> G3
  G3 -->|"YES"| GATE["Cluster tell tale and VHM update gate"]
  GATE --> G4{"G4 radius correction ASIL B FFI"}
  G4 -->|"YES"| PART["MPU partition plus default radius 1.0 on timeout"]
  G4 -->|"NO"| QM["QM warning only no radius correction"]
  PART --> G5{"G5 SEooC relearn reuse"}
  QM --> G5
  G5 -->|"YES"| REUSE["Reuse certified relearn with FFI evidence"]
  G5 -->|"NO"| KEEP["Keep ECU CH TPMS ZCU RR"]
```

```mermaid
flowchart LR
  subgraph WHEELS["Wheel mounted transmitters"]
    TX1["FL pressure temp RF ID"]
    TX2["FR pressure temp RF ID"]
    TX3["RL pressure temp RF ID"]
    TX4["RR pressure temp RF ID"]
    LF["LF wake coils"]
  end
  subgraph ECU["ECU CH TPMS ZCU RR"]
    RF["SWC CH TPMS RF"]
    PRES["SWC CH TPMS PRES"]
    BATT["SWC CH TPMS BATT"]
    REL["SWC CH TPMS RELEARN"]
    DIA["Interface and diagnostics adapter"]
  end
  subgraph CONSUMERS["Vehicle consumers"]
    CLUS["Cluster low pressure and malfunction tell tale"]
    ESC["ECU CH ESC and VDC radius correction"]
    DIAG["Workshop UDS 0x31 and DID"]
  end
  LF --> TX1
  LF --> TX2
  LF --> TX3
  LF --> TX4
  TX1 -->|"UHF RF 315 or 433 MHz variant"| RF
  TX2 --> RF
  TX3 --> RF
  TX4 --> RF
  RF -->|"Counter CRC and wheel ID"| PRES
  RF --> BATT
  RF --> REL
  PRES -->|"Warning window state"| DIA
  BATT -->|"Battery and RF health"| DIA
  REL -->|"Wheel ID registry and radius factor"| ESC
  DIA --> CLUS
  DIA --> DIAG
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-TPMS-001` | Puncture low-pressure warning (UN market) | Driver / road | Pressure drops 20 % or >= 150 kPa below reference | UHF RF frame with valid counter/CRC -> correlate wheel ID -> 10 min puncture window -> low-pressure tell-tale + DTC + freeze frame | QM / ASIL-B *(illustrative)* | `UC-CH-010`, `REQ-CH-DIA-003`, `REQ-CH-IF-005`, `ECU-CH-TPMS` |
| `UC-TPMS-002` | Slow diffusion warning (UN) / 25 % underinflation (US) | Driver | Pressure decays gradually over days | Accumulate low-pressure drive time against 60 min cumulative (UN diffusion) or 20 min (FMVSS 138 25 % / MAP) -> warn | QM / ASIL-B *(illustrative)* | `REQ-CH-DIA-003`, `ECU-CH-TPMS` |
| `UC-TPMS-003` | Malfunction tell-tale | Driver / workshop | Missing RF frames, transmitter battery low, RF receiver fault or wheel-ID mismatch | Detect within 10 min (UN R64) / FMVSS 138 malfunction window -> malfunction tell-tale + DTC `C0750`–`C0765` / `U0121` | QM / ASIL-B *(illustrative)* | `UC-CH-012`, `REQ-CH-DIA-001..003` |
| `UC-TPMS-004` | Wheel-ID relearn and auto-location | Workshop / driver | Tyre rotation, winter-wheel set or new transmitter | Authenticated `0x31` RoutineControl (`0x27`/`0x29` + standstill) or auto-location by RF strength/wheel-speed signature -> update registry and publish radius correction | QM / ASIL-B *(illustrative)* | `UC-CH-010`, `REQ-CH-DIA-003`, `ECU-CH-TPMS` |
| `UC-TPMS-005` | Stale radius-correction fail-safe to ESC/VDC | `ECU-CH-ESC` / `ECU-CH-VDC` | Wheel-ID registry stale or RF frames lost beyond bounded timeout *(illustrative 5 s)* | Publish default radius factor 1.0 and `WheelIdValid = false`; ESC/VDC falls back to learned/reference tire radius without erroneous slip bias | ASIL-B *(illustrative)* | `REQ-CH-IF-005`, `ECU-CH-TPMS`, `ECU-CH-ESC` |

```mermaid
flowchart TD
  RF["RF pressure frame with ID counter and CRC"] --> AUTH{"Counter CRC and ID valid"}
  AUTH -->|"NO"| MAL["Increment malfunction timer and reject frame"]
  AUTH -->|"YES"| CORR["Correlate wheel ID to corner"]
  CORR --> LOOK{"Wheel ID known"}
  LOOK -->|"NO"| RELEARN["Request relearn or auto location and default radius"]
  LOOK -->|"YES"| PRES["Evaluate dual market pressure thresholds"]
  PRES --> LOW{"Below low pressure threshold"}
  LOW -->|"YES"| TIMER["Accumulate market warning window"]
  LOW -->|"NO"| NORM["Clear low pressure timer"]
  TIMER --> WARN{"Window elapsed"}
  WARN -->|"YES"| LAMP["Low pressure tell tale and DTC"]
  WARN -->|"NO"| PUB["Publish pressure temp and radius correction"]
  MAL --> MALCHK{"Malfunction window elapsed"}
  MALCHK -->|"YES"| MLAMP["Malfunction tell tale and DTC"]
  MALCHK -->|"NO"| PUB
  NORM --> PUB
  RELEARN --> PUB
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> MONITORING: RF receiver self test and market coding signature pass
  INIT --> MALFUNCTION: Receiver fault or invalid market coding
  MONITORING --> LOW_PRESSURE_TIMER: Pressure below market threshold
  MONITORING --> RELEARN: Authenticated wheel ID relearn at standstill
  MONITORING --> MALFUNCTION: Sustained RF loss or CRC failures
  LOW_PRESSURE_TIMER --> LOW_PRESSURE_WARN: FMVSS 138 20 min or UN R64 10 min elapsed
  LOW_PRESSURE_TIMER --> MONITORING: Pressure restored before window elapsed
  LOW_PRESSURE_WARN --> MONITORING: Pressure restored and warning cleared
  RELEARN --> MONITORING: Signed wheel ID registry updated
  MALFUNCTION --> MALFUNCTION_WARN: 10 min malfunction window elapsed
  MALFUNCTION_WARN --> MONITORING: Sensors replaced and authenticated reset
  MONITORING --> DEFAULT_RADIUS: Wheel ID staleness timeout exceeded
  DEFAULT_RADIUS --> MONITORING: Fresh wheel IDs restored
```

---

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-FUN-001` | SYS.1 / SWE.1 | Receive wheel pressure and temperature UHF RF frames, correlate wheel IDs to corners and publish `CH_TPMS_Press_1..4` (kPa) and `CH_TPMS_Temp` | `UC-CH-010`; [web-evidence §1.6](../web-evidence/02-chassis-braking-dynamics.md) | QM / ASIL-B *(illustrative)* | `REQ-CH-DIA-003`, `REQ-CH-IF-005` | `ATP-TPMS-001` RF chamber; `STP-TPMS-001` HIL | `UC-TPMS-001`, `UC-TPMS-004` |
| `REQ-TPMS-FUN-002` | SYS.1 / SWE.1 | Evaluate market-selected low-pressure warning: FMVSS 138 25 % under cold placard or Table 1 MAP within 20 min; UN R64 20 % or 150 kPa puncture within 10 min and 20 % diffusion within 60 min cumulative; UN R141 20 % within 10 min with 150/220 kPa floor | [eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), [EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), [EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng), accessed 2026-12-26 | QM / P0 | `REQ-CH-DIA-003` | `ATP-TPMS-002` dual-market pressure ramp | `UC-TPMS-001`, `UC-TPMS-002` |
| `REQ-TPMS-FUN-003` | SWE.1 / SWE.3 | Detect malfunction affecting generation/transmission of control or response signals and illuminate the malfunction tell-tale within 10 min (UN R64) or FMVSS 138 window | [EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), accessed 2026-12-26 | QM / ASIL-B *(illustrative)* | `REQ-CH-DIA-002` | `STP-TPMS-003` RF loss injection | `UC-TPMS-003` |
| `REQ-TPMS-FUN-004` | SWE.1 / SWE.3 | Publish wheel-ID registry and tire-radius correction factor to `ECU-CH-ESC` / `ECU-CH-VDC`, defaulting to radius factor 1.0 and valid=false when registry is stale | `REQ-CH-IF-005`; [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P0 *(illustrative)* | `REQ-CH-IF-005`, `REQ-CH-FUN-002` | `ITP-TPMS-003` ESC/VDC integration; `STP-TPMS-004` | `UC-TPMS-005` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-PERF-001` | SYS.1 | FMVSS 138: low-pressure tell-tale within <= 20 min at 25 % under cold placard or MAP 140/160/200/240 kPa by tyre class | [eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), accessed 2026-12-26 | QM / P0 | `REQ-CH-DIA-003` | `ATP-TPMS-002` US ramp test | `UC-TPMS-002` |
| `REQ-TPMS-PERF-002` | SYS.1 | UN R64 / R141: puncture warning <= 10 min at 20 % or 150 kPa (C1) / 220 kPa (C2), diffusion <= 60 min cumulative at 20 %, malfunction <= 10 min; active from <= 40 km/h up to max design speed | [EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), [EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng), accessed 2026-12-26 | QM / P0 | `REQ-CH-DIA-003` | `ATP-TPMS-003` UN ramp and drive-cycle test | `UC-TPMS-001`, `UC-TPMS-003` |
| `REQ-TPMS-PERF-003` | SYS.2 / SWE.2 | Publish pressure/radius status on CAN FD at <= 1 s and bound wheel-ID registry staleness to <= 5 s *(illustrative; regulatory warning windows are minutes, not ms)* | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-IF-005`, `REQ-CH-PERF-003` | `ITP-TPMS-002` timing trace; `STP-TPMS-004` | `UC-TPMS-005` |
| `REQ-TPMS-PERF-004` | SWE.2 | Supervise wheel transmitter RF frame counter and debounce *(illustrative 2–10 s)* so single missed frames do not trigger nuisance warnings while sustained loss meets the 10 min malfunction window | [EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), accessed 2026-12-26 | QM / P1 *(illustrative)* | `REQ-CH-DIA-003` | `UTP-TPMS-RF-001`, `STP-TPMS-003` | `UC-TPMS-003` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-SAF-001` | SYS.1 / HAZ | `HAZ-TPMS-001` erroneous tire-radius correction biases ESC slip and VDC yaw models; `HAZ-TPMS-002` missing low-pressure warning increases tyre failure risk; **QM vs ASIL-B split pending OEM HARA (G6)** | [web-evidence G6 and G11](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | QM / ASIL-B / P0 *(illustrative)* | `REQ-CH-SAF-001`, `REQ-CH-IF-005` | `ATP-TPMS-SYS1-001`, `STP-TPMS-004` | `UC-TPMS-005` |
| `REQ-TPMS-SAF-002` | SYS.2 / HWE | If ASIL-B radius-correction path is claimed on `ZCU-RR`, provide MPU-backed coexistence evidence with QM zonal tasks; otherwise restrict TPMS output to QM warning only and keep ESC/VDC radius correction internal | [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-SAF-005`, `G4` | `STP-TPMS-005` MPU/FFI proof | `UC-TPMS-005` |
| `REQ-TPMS-SAF-003` | SWE.1 / SWE.3 | Enforce RF frame CRC, rolling counter and wheel-ID plausibility; on timeout or mismatch publish radius factor 1.0 with valid=false and report Dem | Defensive SSR pattern | ASIL-B / P0 *(illustrative)* | `REQ-CH-IF-005`, `SWE-CH-001` | `UTP-TPMS-RF-001`, `ITP-TPMS-003` | `UC-TPMS-003`, `UC-TPMS-005` |
| `REQ-TPMS-SAF-004` | SYS.2 | No direct braking/steering actuation authority; failure or cyber incident shall never modify ESC/VDC pressure or steering commands, only warning lamps and radius-correction validity | `G1`, `REQ-CH-SAF-005` | ASIL-B / P0 *(illustrative)* | `REQ-CH-SAF-005` | `STP-TPMS-004` fault/cyber injection | `UC-TPMS-005` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-SEC-001` | SYS.2 / HWE | HSM-rooted secure boot with signed rollback-protected images on `ZCU-RR` before publishing wheel-ID registry or radius correction | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-B / SEC-P0 | `REQ-CH-SEC-001` | `STP-TPMS-006` tampered image test | `UC-TPMS-004` |
| `REQ-TPMS-SEC-002` | SYS.2 / SWE.2 | Protect RF wheel frames with rolling counter/CRC and transmitter-specific ID; protect CAN FD pressure/wheel-ID PDUs with AUTOSAR E2E P05 and SecOC MAC + freshness at zonal gateway | [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26 | ASIL-B / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-TPMS-005` replay/spoof injection | `UC-TPMS-004`, `UC-TPMS-005` |
| `REQ-TPMS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` wheel-ID registry writes and `0x31` relearn routines unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is at standstill *(assumption)* | `REQ-CH-SEC-004`; ISO 14229-1:2026 `0x27` vs `0x29` | ASIL-B / SEC-P0 | `REQ-CH-SEC-004` | `ITP-TPMS-006` negative-response test | `UC-TPMS-004` |
| `REQ-TPMS-SEC-004` | SYS.2 | Block OTA activation while TPMS warning or wheel-ID relearn is active; log security events to `ECU-SY-EDR` / IDS | [UN R156 01 series](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | SEC-P1 | `REQ-CH-SEC-003` | `ATP-TPMS-004` OTA inhibition | `UC-TPMS-004` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 | `REQ-CH-DIA-001`; ISO 14229-1:2026 `0x27` + `0x29` | QM / ASIL-B / P1 | `REQ-CH-DIA-001` | `ITP-TPMS-006` UDS conformance | `UC-TPMS-004` |
| `REQ-TPMS-DIA-002` | SWE.1 | Latch DTC + freeze frame for missing RF ID, low pressure, transmitter battery low, wheel-ID mismatch and lost communication with `C0750`–`C0765` / `U0121` families *(illustrative)*; drive low-pressure and malfunction tell-tales | `REQ-CH-DIA-002`; D2 §6 | QM / ASIL-B / P0 | `REQ-CH-DIA-002` | `STP-TPMS-003` fault injection | `UC-TPMS-003` |
| `REQ-TPMS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for wheel-ID relearn, sensor auto-location and pressure-offset learn only under authenticated standstill safing; expose wheel-ID DID | `REQ-CH-DIA-003` | QM / ASIL-B / P1 | `REQ-CH-DIA-003` | `ITP-TPMS-007` relearn routine | `UC-TPMS-004` |
| `REQ-TPMS-DIA-004` | SYS.2 | Report RXSWIN, part-number and market-coding DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified TPMS software and regional variant coding | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | QM / P1 | `REQ-CH-DIA-005` | `ATP-TPMS-004` RXSWIN check | `UC-TPMS-004` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, select regional RF band (315/433 MHz *(illustrative)*) and EV tyre-load pressure map via signed coding without altering ESC/VDC braking core | [web-evidence G10](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | QM / ASIL-B / P1 | `REQ-CH-VAR-001`, `REQ-CH-VAR-005` | `STP-TPMS-007` market variant regression | `UC-TPMS-001` |
| `REQ-TPMS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable wheel-set profiles (summer/winter) and auto-location with authenticated relearn | `REQ-CH-VAR-002`, `REQ-CH-VAR-005` | QM / ASIL-B / P1 | `REQ-CH-VAR-002` | `ATP-TPMS-005` wheel-set relearn | `UC-TPMS-004` |
| `REQ-TPMS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, load FMVSS 138 Load Range C/D/E MAP 200/240 kPa and UN R141 C2 220 kPa thresholds plus stowed-spare policy per market | [eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), [EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng) | QM / P0 | `REQ-CH-VAR-003`, `REQ-CH-VAR-005` | `ATP-TPMS-006` heavy/market threshold test | `UC-TPMS-002` |
| `REQ-TPMS-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth for RF band, market regime and spare policy so regional variants never alter the ASIL-B radius-correction fallback | `REQ-CH-VAR-004` | ASIL-B / P0 *(illustrative)* | `REQ-CH-VAR-004` | `ITP-TPMS-008` variant-matrix audit | `UC-TPMS-005` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-IF-001` | SYS.2 / SWE.2 | Protect CAN FD TPMS PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID), little-endian byte order and explicit MaxDeltaCounter | [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-B / P0 | `REQ-CH-IF-001`, `REQ-CH-IF-005` | `ITP-TPMS-005` CRC/counter injection | `UC-TPMS-001`, `UC-TPMS-005` |
| `REQ-TPMS-IF-002` | HWE / SWE.1 | Wheel transmitter frames shall carry transmitter ID, rolling counter and CRC over regionally type-approved UHF band (315/433 MHz *(illustrative)*) with LF wake; reject replayed, duplicated or unknown-ID frames | [web-evidence §1.6 and G10](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | QM / ASIL-B / P0 | `REQ-CH-IF-005` | `UTP-TPMS-RF-001`, `ITP-TPMS-005` | `UC-TPMS-003` |
| `REQ-TPMS-IF-003` | SWE.2 | Publish `CH_TPMS_Press_1..4` (kPa), `CH_TPMS_Temp` (C), `CH_TPMS_WarnState` (enum), `CH_TPMS_RadiusFactor` (ratio) and `CH_TPMS_WheelIdValid` (bool) with explicit units, scaling and timeout supervision | D2 §6 `ECU-CH-TPMS` signal list | ASIL-B / P0 | `REQ-CH-IF-005`, D2 §6 | `ITP-TPMS-002` signal matrix check | `UC-TPMS-001`, `UC-TPMS-005` |
| `REQ-TPMS-IF-004` | SYS.2 / SWE.2 | Expose wheel-ID registry via UDS DID and service to `ECU-CH-ESC` / `ECU-CH-VDC`; on E2E timeout publish radius factor 1.0 and valid=false | `REQ-CH-IF-005` | ASIL-B / P0 *(illustrative)* | `REQ-CH-IF-005` | `ITP-TPMS-003` ESC/VDC integration | `UC-TPMS-005` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions for receiver and wheel transmitters so RF disturbance cannot suppress warnings or create false pressure readings; UN R64 requires UN R10 compliance | [EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), accessed 2026-12-26 | QM / ASIL-B / P0 | `REQ-CH-ENV-001` | `STP-TPMS-008` EMC chamber | `UC-TPMS-003` |
| `REQ-TPMS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without losing wheel-ID registry or NvM warning timers | `REQ-CH-ENV-002` | QM / ASIL-B / P0 | `REQ-CH-ENV-002` | `STP-TPMS-009` supply transient bench | `UC-TPMS-003` |
| `REQ-TPMS-ENV-003` | SYS.2 / HWE | Feed `ZCU-RR` TPMS receiver from zonal supply independent of `PWR-LV-CRITICAL`; TPMS loss shall never affect safety-island braking or steering | `REQ-CH-ENV-003`, `G1` | QM / ASIL-B / P0 | `REQ-CH-ENV-003` | `STP-TPMS-004` supply loss test | `UC-TPMS-005` |
| `REQ-TPMS-ENV-004` | HWE / SWE.1 | Qualify wheel transmitters from -40 to +125 C *(illustrative)* with temperature-compensated pressure threshold and transmitter battery supervision; maintain alive status in `OFF` mode per `REQ-CH-ENV-005` | `REQ-CH-ENV-004`, `REQ-CH-ENV-005` | QM / ASIL-B / P1 | `REQ-CH-ENV-004`, `REQ-CH-ENV-005` | `ATP-TPMS-007` thermal soak + quiescent test | `UC-TPMS-003` |

---

## 4. V-Model Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-TPMS-*` has an `ATP-TPMS-*` acceptance criterion at SYS.1; every `SYS-TPMS-*` / `HAZ-TPMS-*` has an `STP-TPMS-*` system or fault-injection test; every `ARCH-TPMS-*` has an `ITP-TPMS-*` target-bus integration test; every `MOD-TPMS-*` has a `UTP-TPMS-*` unit test. All gates are *target* `**Status**: Approved` pending OEM dual-market type approval and HARA sign-off *(assumption)*.

**Implements**: `REQ-CH-DIA-002`, `REQ-CH-DIA-003`, `REQ-CH-DIA-005`, `REQ-CH-IF-001`, `REQ-CH-IF-005`, `REQ-CH-VAR-001..005`, `REQ-CH-ENV-001..005` at their respective ASPICE 4.1 / ISO 26262 levels.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | Objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder requirements | `DOM-TPMS-001` | `ATP-TPMS-DOM-001` | FMVSS 138, UN R64 (02), UN R141, UN R10, UN R155/R156 | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; HARA and Hazards `HAZ-TPMS-001/002` | `REQ-TPMS-SYS1-001` | `ATP-TPMS-SYS1-001` | 10/20/60 min warning windows, MAP floors, radius-correction safe state | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, QM/ASIL-B split, FFI, staleness timeout | `SYS-TPMS-002` | `STP-TPMS-SYS2-001` | `ZCU-RR` hosting, default radius 1.0 on timeout, RF band variant | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms | `HWE-TPMS-001` | `STP-TPMS-HWE-001` | UHF receiver, LF wake, MPU, E2E/SecOC gateway, UN R10 / LV 124 | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-TPMS-SWE1-001` | `ITP-TPMS-SWE1-001` | RF counter/CRC, dual-market thresholds, malfunction and radius fallback | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB | `ARCH-TPMS-002` | `ITP-TPMS-SWE2-001` | 4-SWC partitioning, 1 s publication, RTE/VFB ports, AUTOSAR CP layers | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-TPMS-003` | `UTP-TPMS-SWE3-001` | Runnables, warning timers, auto-location state machine, invalidation flag | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-TPMS-CODE-004` | `UTP-TPMS-SWE4-001` | MISRA C:2025 / CERT C, static allocation, guarded radius-factor publication | **Status**: Approved *(target)* |

```mermaid
flowchart LR
  DOM["DOM REQ TPMS DOM 001"] -->|"ATP TPMS DOM 001"| S1["SYS 1 REQ TPMS SYS1 001"]
  S1 -->|"ATP TPMS SYS1 001"| S2["SYS 2 SYS TPMS 002"]
  S2 -->|"STP TPMS SYS2 001"| HW["HWE HWE TPMS 001"]
  HW -->|"STP TPMS HWE 001"| SW1["SWE 1 REQ TPMS SWE1 001"]
  SW1 -->|"ITP TPMS SWE1 001"| SW2["SWE 2 ARCH TPMS 002"]
  SW2 -->|"ITP TPMS SWE2 001"| SW3["SWE 3 MOD TPMS 003"]
  SW3 -->|"UTP TPMS SWE3 001"| SW4["SWE 4 MOD TPMS CODE 004"]
  SW4 -->|"UTP TPMS SWE4 001"| REL["Release gate and trace closure"]
```

### 4.1 Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-TPMS-001` | Direct TPMS low-pressure and malfunction tell-tales per FMVSS 138 and UN R64/R141 | `REQ-CH-DIA-003`, `REQ-CH-IF-005` | `ATP-TPMS-SYS1-001` |
| `SYS.2` | `SYS2-TPMS-001` | Allocate RF parsing to `SWC-CH-TPMS-RF`, threshold windows to `SWC-CH-TPMS-PRES`, battery to `SWC-CH-TPMS-BATT`, registry to `SWC-CH-TPMS-RELEARN` | `REQ-CH-DIA-003` | `STP-TPMS-SYS2-001` |
| `SWE.1` | `SWE1-TPMS-001` | Market threshold selection (MAP 140/160/200/240 kPa; 20 % / 150 / 220 kPa) and cumulative ignition-cycle drive timers | `REQ-TPMS-FUN-002` | `ITP-TPMS-SWE1-001` |
| `SWE.3` | `SWE3-TPMS-001` | RF counter/CRC validation, wheel-ID auto-location and radius-factor invalidation state machine | `REQ-TPMS-FUN-004` | `UTP-TPMS-RELEARN-001` |
| `SWE.4` | `SWE4-TPMS-001` | Fixed-point pressure comparison, bounded timer increments, static wheel-ID table, guarded radius publication | `REQ-TPMS-SAF-003` | `UTP-TPMS-SWE4-001` |

### 4.2 Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-TPMS-SAF-001` | `HAZ-TPMS-001` erroneous radius correction biases ESC/VDC; `HAZ-TPMS-002` missing pressure warning; QM/ASIL-B split pending HARA (G6) | QM / ASIL-B / 10–60 min regulatory + <= 5 s *(illustrative)* staleness | `REQ-TPMS-SAF-001` | `ATP-TPMS-SYS1-001`, `STP-TPMS-004` |
| `SYS.2` | `SYS2-TPMS-SAF-001` | TSR: MPU coexistence for ASIL-B path or QM-only warning restriction, default radius 1.0 on timeout, no actuation authority | QM / ASIL-B | `REQ-TPMS-SAF-002`, `REQ-TPMS-SAF-004` | `STP-TPMS-004`, `STP-TPMS-005` |
| `SWE.1` | `SWE1-TPMS-SAF-001` | SSR: RF CRC/counter/ID check, CAN FD E2E P05 + SecOC, staleness timer and Dem reporting | ASIL-B / 1 s publication *(illustrative)* | `REQ-TPMS-SAF-003` | `ITP-TPMS-003` |
| `SWE.3` | `SWE3-TPMS-SAF-001` | Dual-inverted publication enable, valid=false and radius factor 1.0 fallback, Dem DTC and tell-tale | ASIL-B / <= 5 s *(illustrative)* | `MOD-TPMS-003` | `UTP-TPMS-RF-001` |
| `SWE.4` | `SWE4-TPMS-SAF-001` | Guarded publication: `if ((enable == MAGIC) && (enable_inv == INVERSE) && E2E_OK && IdValid)` | ASIL-B | `REQ-TPMS-SAF-003` | `UTP-TPMS-SWE4-001` |

### 4.3 Non-Functional / Interface Chain

| Level | ID | Timing / interface / resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-TPMS-NFR-001` | FMVSS 138 <= 20 min; UN R64 <= 10 min puncture/malfunction, <= 60 min diffusion; UN R141 <= 10 min | `REQ-TPMS-PERF-001`, `REQ-TPMS-PERF-002` | `ATP-TPMS-002`, `ATP-TPMS-003` |
| `SYS.2` | `SYS2-TPMS-IF-001` | UHF RF + LF wake variant band; CAN FD E2E P05 + SecOC; wheel-ID DID | `REQ-TPMS-IF-001`, `REQ-TPMS-IF-002` | `ITP-TPMS-005`, `STP-TPMS-008` |
| `SWE.1` | `SWE1-TPMS-NFR-001` | 1 s publication, <= 5 s staleness *(illustrative)*, 3–6 % CPU *(illustrative)* | `REQ-TPMS-PERF-003` | `ITP-TPMS-002` |
| `SWE.3` | `SWE3-TPMS-IF-001` | RTE/VFB scaling, SI units (kPa, C), little-endian byte order, timeout and E2E verdict per PDU | `REQ-TPMS-IF-003` | `UTP-TPMS-DIA-001` |
| `SWE.4` | `SWE4-TPMS-NFR-001` | No heap, static four-wheel arrays, bounded CRC and timer loops | `REQ-TPMS-IF-001` | `UTP-TPMS-SWE4-001` |

### 4.4 Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| `DOM` | `DOM-TPMS-001` | FMVSS 138, UN R64 (02), UN R141, UN R10, UN R155/R156 and regional RF spectrum allocation | `REQ-CH-DIA-003`, `REQ-CH-VAR-005` | `ATP-TPMS-DOM-001` |
| `SYS.1` | `SYS1-TPMS-HW-001` | `ZCU-RR` receiver with LF wake coils and four wheel transmitters; no direct actuation path | `G2`, `ECU-CH-TPMS` | `ATP-TPMS-SYS1-001` |
| `SYS.2` | `SYS2-TPMS-HW-001` | HW/SW allocation: UHF receiver, LF wake driver, MPU, lockstep, HSM, zonal rail separate from critical rail | `REQ-TPMS-SAF-002`, `REQ-TPMS-ENV-003` | `STP-TPMS-HWE-001` |
| `HWE.1` | `HWE1-TPMS-001` | Wheel pressure/temperature/RF transmitter with counter and CRC, battery monitor and LF wake receiver | `REQ-TPMS-IF-002` | `STP-TPMS-003` |
| `HWE.2` | `HWE2-TPMS-001` | UHF receiver front-end, MPU, lockstep, watchdog, HSM and zonal eFuse | `REQ-TPMS-SAF-002`, `REQ-TPMS-ENV-002` | `STP-TPMS-009` |
| `HWE.3` | `HWE3-TPMS-001` | UN R10 EMC layout, region-specific RF band filtering and low-quiescent OFF-mode operation | `REQ-TPMS-ENV-001`, `REQ-TPMS-ENV-004` | `STP-TPMS-008`, `ATP-TPMS-007` |

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture in `ZCU-RR`: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (UHF receiver, LF wake, LIN/CAN FD drivers) -> MCAL, with MPU partition for the ASIL-B radius-correction publication path.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP ZCU RR Application Layer"]
    RF["SWC CH TPMS RF frame parsing and counter CRC"]
    PRES["SWC CH TPMS PRES dual market warning windows"]
    BATT["SWC CH TPMS BATT transmitter battery and RF health"]
    REL["SWC CH TPMS RELEARN wheel ID registry and radius factor"]
  end
  subgraph RTE["RTE and VFB with MPU FFI"]
    E2ET["E2E Transformer P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM wheel ID registry and market coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    UHF["UHF receiver and LF wake driver"]
    CANFD["CAN FD and LIN driver"]
  end
  RF <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> RF
  VFB <--> PRES
  VFB <--> BATT
  VFB <--> REL
  RF -->|"validated pressure temp and ID"| PRES
  RF -->|"frame health"| BATT
  RF -->|"ID and signal strength"| REL
  BATT -->|"malfunction state"| PRES
  REL -->|"radius factor and validity"| E2ET
  UHF --> RF
  CANFD --> E2ET
  DEM <--> PRES
  DEM <--> BATT
  DCM <--> REL
  NVM <--> REL
  WDG --> PRES
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-TPMS-RF` | UHF frame demodulation, transmitter ID, rolling counter/CRC and replay rejection | `SWC-CH-TPMS-RF` | QM / ASIL-B *(illustrative)* | `Task_TpmsRf` event + 100 ms | 0.4 ms |
| `SWC-CH-TPMS-PRES` | Dual-market low-pressure and malfunction warning windows, tell-tale and DTC reporting | `SWC-CH-TPMS-PRES` | QM *(illustrative)* | `Task_TpmsPres` 1 s *(illustrative)* | 0.5 ms |
| `SWC-CH-TPMS-BATT` | Transmitter battery low, RF signal strength and receiver health supervision | `SWC-CH-TPMS-BATT` | QM *(illustrative)* | `Task_TpmsBatt` 10 s *(illustrative)* | 0.2 ms |
| `SWC-CH-TPMS-RELEARN` | Wheel-ID registry, auto-location, authenticated `0x31` relearn and radius-factor publication | `SWC-CH-TPMS-RELEARN` | ASIL-B *(illustrative)* | `Task_TpmsRel` 1 s + event UDS | 0.4 ms |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-CH-TPMS-RF` — RF Frame Parsing, Counter and CRC

**Purpose:** demodulate UHF wheel transmitter frames, validate transmitter ID, rolling counter and CRC, reject replay/duplicate frames and publish validated pressure/temperature/ID tuples. **Implements**: `REQ-TPMS-FUN-001`, `REQ-TPMS-IF-002`, `REQ-TPMS-SAF-003`.

```mermaid
flowchart LR
  UHF["UHF receiver burst"] --> ID["Transmitter ID lookup"]
  ID --> CNT{"Rolling counter strictly increasing"}
  CNT -->|"NO"| REJ["Reject replay duplicate or out of order"]
  CNT -->|"YES"| CRC{"CRC valid"}
  CRC -->|"NO"| REJ
  CRC -->|"YES"| PRESS["Decode pressure kPa and temp C"]
  PRESS --> OUT["Validated frame to PRES BATT and RELEARN"]
  REJ --> MAL["Malfunction counter increment"]
```

```mermaid
flowchart TD
  START["RF frame event runnable"] --> ID{"Known transmitter ID"}
  ID -->|"NO"| UNK["Queue unknown ID for auto location or relearn"]
  ID -->|"YES"| CNT{"Counter delta within window"}
  CNT -->|"NO"| SAFE["Reject frame, increment malfunction timer, Dem U0121"]
  CNT -->|"YES"| CRC{"CRC16 check pass"}
  CRC -->|"NO"| SAFE
  CRC -->|"YES"| PUB["Publish pressure temp RSSI and ID to downstream SWCs"]
  UNK --> END["No pressure update and no radius change"]
  SAFE --> END
  PUB --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TX as Wheel transmitter
  participant RF as SWC CH TPMS RF
  participant PRES as SWC CH TPMS PRES
  participant BATT as SWC CH TPMS BATT
  participant REL as SWC CH TPMS RELEARN
  TX->>RF: UHF frame ID counter CRC pressure temp
  RF->>RF: Check rolling counter and CRC
  RF->>PRES: Validated pressure kPa and temp C
  RF->>BATT: RSSI and battery flag
  RF->>REL: Correlated wheel ID
  Note over TX,REL: Inject replayed frame with stale counter
  TX-->>RF: Replayed frame with duplicate counter
  RF->>RF: Reject frame and increment malfunction timer
  RF->>PRES: Frame health degraded
  RF->>BATT: Malfunction counter increment
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | UHF RF burst (ID, counter, pressure, temp, battery flag) | kPa, C, bitfield | Rolling counter + CRC + RSSI | Event *(illustrative)* |
| Out | `CH_TPMS_RawPress`, `CH_TPMS_Temp`, `CH_TPMS_ID`, `CH_TPMS_RfHealth` | kPa, C, uint32, bitfield | Internal VFB -> `PRES`, `BATT`, `RELEARN` | Event / 1 s |

**Scheduling & calibration:** `Task_TpmsRf` event + 100 ms housekeeping *(illustrative)*, WCET 0.4 ms *(illustrative)*; calibration: counter window, RF debounce 2–10 s *(illustrative)*, RSSI threshold, regional RF band.

**Failure modes and DTC / UDS** *(all hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Replay / duplicate counter | Counter not strictly increasing | Reject frame, count malfunction | `C0750`–`C0765`, `U0121` |
| CRC failure / RF interference | CRC mismatch or RSSI below threshold | Ignore frame, start malfunction window | `C0750`–`C0765`, `0x19` freeze frame |
| Unknown transmitter ID | ID not in signed registry | Queue auto-location or relearn, no radius change | `C0750`–`C0765` |

### 6.2 `SWC-CH-TPMS-PRES` — Dual-Market Warning Windows

**Purpose:** evaluate pressure against cold placard/MAP or market percentage thresholds, accumulate the regulatory warning time windows and drive low-pressure and malfunction tell-tales plus DTC/freeze-frame reporting. **Implements**: `REQ-TPMS-FUN-002`, `REQ-TPMS-FUN-003`, `REQ-TPMS-PERF-001/002`.

```mermaid
flowchart LR
  P["Validated pressure kPa and cold placard"] --> CMP["Market threshold selector"]
  VARIANT["Signed market coding US UN R64 UN R141"] --> CMP
  CMP --> LOW{"Below low pressure threshold"}
  LOW -->|"YES"| ACC["Accumulate warning drive time"]
  LOW -->|"NO"| RST["Reset low pressure timer"]
  ACC --> WIN{"Window elapsed 20 min US or 10 min 60 min UN"}
  WIN -->|"YES"| LAMP["Low pressure tell tale and DTC"]
  WIN -->|"NO"| WAIT["Continue monitoring"]
  MAL["Malfunction timer from RF and BATT"] --> MW{"Malfunction window elapsed"}
  MW -->|"YES"| MLAMP["Malfunction tell tale and DTC"]
  RST --> WAIT
```

```mermaid
flowchart TD
  START["1 s warning evaluation runnable"] --> RFOK{"RF frames valid within debounce"}
  RFOK -->|"NO"| MAL["Increment malfunction timer toward 10 min UN R64 window"]
  RFOK -->|"YES"| MARKET{"Market coding valid"}
  MARKET -->|"NO"| SAFE["Fail safe: malfunction tell tale and preserve ESC default radius"]
  MARKET -->|"YES"| THR{"Pressure below market threshold"}
  THR -->|"NO"| CLR["Reset low pressure timer and clear warning"]
  THR -->|"YES"| TMR["Accumulate low pressure drive time"]
  TMR --> WIN{"Regulatory window elapsed"}
  WIN -->|"NO"| MON["Continue monitoring"]
  WIN -->|"YES"| WARN["Drive low pressure tell tale and Dem C0750 to C0765"]
  MAL --> MW{"Malfunction window elapsed"}
  MW -->|"YES"| MWARN["Drive malfunction tell tale and Dem U0121"]
  MW -->|"NO"| MON
  SAFE --> MWARN
```

```mermaid
sequenceDiagram
  autonumber
  participant TX as Wheel transmitter FL
  participant RF as SWC CH TPMS RF
  participant PRES as SWC CH TPMS PRES
  participant NVM as NvM market coding
  participant CLUS as Cluster tell tale
  NVM->>PRES: Market UN R64 R141 punctured 20 percent or 150 kPa
  TX->>RF: Pressure drops 25 percent below placard
  RF->>PRES: Validated FL pressure kPa
  PRES->>PRES: Accumulate low pressure drive time toward 10 min
  Note over TX,CLUS: Simulate 10 min cumulative drive below threshold
  PRES->>CLUS: Low pressure tell tale ON
  PRES->>PRES: Dem C0750 plus freeze frame
  Note over RF,PRES: Inject total RF loss for 10 min
  RF-->>PRES: No valid frames
  PRES->>CLUS: Malfunction tell tale ON per UN R64
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_TPMS_RawPress_1..4`, `CH_TPMS_RfHealth`, `CH_VehSpeed`, signed market coding | kPa, bitfield, km/h, enum | Internal VFB + NvM signature | 1 s *(illustrative)* |
| Out | `CH_TPMS_WarnState`, `CH_TPMS_LowPressCorner`, Dem events | enum, bitfield, event | CAN FD E2E P05 -> cluster gateway | 1 s *(illustrative)* |

**Scheduling & calibration:** `Task_TpmsPres` 1 s *(illustrative)*, WCET 0.5 ms *(illustrative)*; calibration: FMVSS 138 MAP 140/160/200/240 kPa table and 25 % / 20 min; UN R64 20 % or 150 kPa / 10 min puncture, 20 % / 60 min diffusion, 10 min malfunction; UN R141 C1 150 kPa / C2 220 kPa / 10 min; active speed floor <= 40 km/h (UN).

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Sustained RF loss | No valid frames for 10 min window | Malfunction tell-tale ON, `U0121` | `U0121`, `0x19` freeze frame |
| Invalid market coding | Signature check fail | Malfunction tell-tale, restrict radius publication | `C0750`, `U0300` *(illustrative)* |
| Low pressure below threshold | Pressure < market limit for window | Low-pressure tell-tale ON | `C0750`–`C0765` |

### 6.3 `SWC-CH-TPMS-BATT` — Transmitter Battery and RF Health

**Purpose:** supervise per-wheel transmitter battery status, RSSI trend and receiver health to ensure warning windows and malfunction detection remain valid over transmitter lifetime. **Implements**: `REQ-TPMS-FUN-003`, `REQ-TPMS-ENV-004`.

```mermaid
flowchart LR
  RF["Frame battery flag and RSSI"] --> TREND["Battery voltage trend and RSSI history"]
  TEMP["Ambient temperature"] --> COMP["Temperature compensated battery estimate"]
  TREND --> COMP
  COMP --> LOW{"Battery below threshold"}
  LOW -->|"YES"| MAL["Report low battery and start malfunction timer"]
  LOW -->|"NO"| OK["Publish transmitter health OK"]
  RX["Receiver health and wake coil current"] --> RXCHK{"Receiver self test OK"}
  RXCHK -->|"NO"| MAL
  RXCHK -->|"YES"| OK
```

```mermaid
flowchart TD
  START["10 s transmitter health runnable"] --> RX{"Receiver and wake coil self test OK"}
  RX -->|"NO"| SAFE["Fail safe: receiver malfunction, tell tale via PRES, default radius via RELEARN"]
  RX -->|"YES"| BATT{"Per wheel battery and RSSI trend plausible"}
  BATT -->|"NO"| SAFE
  BATT -->|"YES"| LOW{"Battery below low threshold"}
  LOW -->|"YES"| WARN["Set low battery flag and Dem C0750 plus corner"]
  LOW -->|"NO"| OK["Publish health OK"]
  SAFE --> MAL["Malfunction timer to PRES"]
  WARN --> MAL
  OK --> END["Health published to PRES and RELEARN"]
  MAL --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TX as Wheel transmitter RR
  participant RF as SWC CH TPMS RF
  participant BATT as SWC CH TPMS BATT
  participant PRES as SWC CH TPMS PRES
  participant REL as SWC CH TPMS RELEARN
  TX->>RF: Frame with battery flag and RSSI
  RF->>BATT: Battery flag RSSI and temperature
  BATT->>BATT: Temperature compensated trend estimate
  Note over TX,REL: Inject transmitter battery depletion at cold soak
  TX-->>RF: Low battery flag and degraded RSSI
  BATT->>PRES: Transmitter malfunction indicator
  BATT->>REL: Confidence low on wheel ID reading
  PRES->>PRES: Malfunction tell tale per regulatory window
  REL->>REL: Publish default radius factor 1.0 if stale
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_TPMS_BattFlag`, `CH_TPMS_RSSI`, `CH_TPMS_Temp`, receiver self-test status | bitfield, dBm, C, bool | Internal VFB + ADC | 10 s *(illustrative)* |
| Out | `CH_TPMS_TransmitterHealth`, `CH_TPMS_MalfunctionInd` | bitfield, bool | Internal VFB -> `PRES`, `RELEARN` | 10 s *(illustrative)* |

**Scheduling & calibration:** `Task_TpmsBatt` 10 s *(illustrative)*, WCET 0.2 ms *(illustrative)*; calibration: low battery flag threshold, RSSI trend window, temperature compensation coefficients *(illustrative)*.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Transmitter battery low | Battery flag or RSSI trend below threshold | Malfunction tell-tale via `PRES`, warn driver | `C0750`–`C0765` |
| LF wake coil / receiver fault | Self-test current out of range | Malfunction tell-tale, default radius via `RELEARN` | `U0121` |

### 6.4 `SWC-CH-TPMS-RELEARN` — Wheel-ID Registry and Radius Publication

**Purpose:** correlate wheel IDs to corners, execute authenticated `0x31` wheel-ID relearn and auto-location, and publish the tire-radius correction factor with a bounded staleness timeout and default 1.0 fallback to `ECU-CH-ESC` / `ECU-CH-VDC`. **Implements**: `REQ-TPMS-FUN-004`, `REQ-TPMS-IF-004`, `REQ-TPMS-SAF-003/004`.

```mermaid
flowchart LR
  ID["Validated wheel ID and RSSI"] --> AUTO["Auto location by RF strength and wheel speed"]
  UDS["Authenticated 0x31 relearn"] --> REG["Signed wheel ID registry"]
  AUTO --> REG
  REG --> FRESH{"Registry fresh within staleness timeout"}
  FRESH -->|"NO"| SAFE["Publish radius factor 1.0 and valid false"]
  FRESH -->|"YES"| RADIUS["Compute tire radius factor from pressure and wheel ID"]
  RADIUS --> ENVELOPE["Dual inverted publication enable and E2E P05"]
  ENVELOPE --> ESC["CH_TPMS_RadiusFactor and WheelIdValid to ESC VDC"]
  SAFE --> ESC
```

```mermaid
flowchart TD
  START["1 s registry and radius publication runnable"] --> INV{"Dual inverted publication enable valid"}
  INV -->|"NO"| SAFE["Fail safe: radius factor 1.0, valid false, Dem U0121"]
  INV -->|"YES"| FRESH{"All four wheel IDs fresh within timeout"}
  FRESH -->|"NO"| SAFE
  FRESH -->|"YES"| AUTH{"Wheel ID registry signature valid"}
  AUTH -->|"NO"| SAFE
  AUTH -->|"YES"| RADIUS["Compute bounded radius correction factor"]
  RADIUS --> SND["Publish CH_TPMS_RadiusFactor and WheelIdValid"]
  SAFE --> ESC["Publish default radius 1.0 and valid false"]
  SND --> END["Report registry state to DIA"]
  ESC --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester over DoIP
  participant DIA as Diagnostic adapter
  participant REL as SWC CH TPMS RELEARN
  participant NVM as NvM and HSM
  participant ESC as ECU CH ESC and VDC
  REL->>ESC: CH_TPMS_RadiusFactor and WheelIdValid true
  Note over TST,NVM: Tyre rotation triggers authenticated relearn
  TST->>DIA: 0x31 RoutineControl wheel ID relearn
  DIA-->>TST: NRC 0x34 without 0x27 or 0x29 authentication
  TST->>DIA: 0x29 Authentication then 0x31 relearn
  DIA->>REL: Relearn granted at standstill
  REL->>NVM: Verify signature and store new corner to ID map
  REL->>ESC: Updated radius factor and WheelIdValid true
  Note over REL,ESC: Inject 5 s RF blackout exceeding staleness timeout
  REL->>ESC: Radius factor 1.0 and WheelIdValid false
  REL->>DIA: Dem U0121 with freeze frame
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_TPMS_ID_1..4`, `CH_TPMS_RSSI`, `CH_VehSpeed`, UDS `0x31` relearn command | uint32, dBm, km/h, service | `0x27`/`0x29` auth + standstill safing | Event / 1 s |
| Out | `CH_TPMS_RadiusFactor`, `CH_TPMS_WheelIdValid`, wheel-ID DID | ratio, bool, DID | CAN FD E2E P05 + SecOC at gateway -> `ESC`/`VDC` | <= 1 s *(illustrative)* |

**Scheduling & calibration:** `Task_TpmsRel` 1 s + event UDS *(illustrative)*, WCET 0.4 ms *(illustrative)*; calibration: radius factor bounds *(illustrative)*, staleness timeout <= 5 s *(illustrative)*, auto-location RSSI/ wheel-speed correlation thresholds, signed NvM registry.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Registry stale / RF blackout | No fresh ID within timeout | Radius factor 1.0, valid=false | `U0121`, `C0750`–`C0765` |
| Wheel-ID mismatch / rotation not learned | Corner-to-ID mismatch | Inhibit radius correction, request relearn | `C0750`–`C0765`, `0x31` |
| Unauthenticated relearn | `0x2E`/`0x31` without `0x27`/`0x29` | NRC `0x33`/`0x34`, log security event | Security DID |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant TX as Wheel transmitter FL
  participant RF as SWC CH TPMS RF
  participant PRES as SWC CH TPMS PRES
  participant BATT as SWC CH TPMS BATT
  participant REL as SWC CH TPMS RELEARN
  participant ESC as ECU CH ESC and VDC
  DRV->>TX: Puncture causes 25 percent pressure loss
  TX->>RF: UHF frame with ID counter CRC pressure temp
  RF->>PRES: Validated FL pressure
  RF->>REL: Correlated wheel ID
  REL->>ESC: Radius factor and WheelIdValid true
  Note over TX,ESC: Inject RF interference causing frame CRC loss for 10 min
  RF-->>PRES: CRC fail and counter stall
  RF->>BATT: Frame health degraded
  BATT->>PRES: Malfunction indicator
  PRES-->>DRV: Low pressure or malfunction tell tale after regulatory window
  REL->>ESC: Radius factor 1.0 and WheelIdValid false within 5 s illustrative
  REL->>PRES: Dem U0121 with freeze frame
  Note over RF,ESC: Ignition cycle and authenticated wheel sensor replacement
  RF->>PRES: Validated pressure restored
  REL->>ESC: Re enable guarded radius publication after relearn
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`TPMS_RadiusPub`):** ports `Press_1..4`, `IdValid_1..4`, `StalenessMs`, `E2EStatus`, `AuthStatus`; runnable `RE_TpmsRadiusPub_1s`; internal data `uint16 pub_enable`, `uint16 pub_enable_inv`, `uint16 staleness_ms`, `uint16 radius_factor_scaled`; return codes `TPMS_OK (0)`, `TPMS_NOT_OK (1)`, `TPMS_DEFAULT (2)`; error handling = publish radius factor 1000 (1.0 scaled) and valid=false, report Dem; static four-wheel arrays and bounded loops only.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, dual-inverted publication enable, staleness fallback and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Tpms_Types.h"

#define TPMS_ENABLE_MAGIC        (0xA55AU)
#define TPMS_ENABLE_INVERSE      (0x5AA5U)
#define TPMS_OK                  (0U)
#define TPMS_NOT_OK              (1U)
#define TPMS_DEFAULT             (2U)
#define TPMS_NUM_WHEELS          (4U)
#define TPMS_RADIUS_ONE_SCALED   (1000U)  /* 1.0 times 1000 */
#define TPMS_STALE_LIMIT_MS      (5000U)  /* illustrative */

static uint16 Tpms_PubEnable;
static uint16 Tpms_PubEnableInv;

static void Tpms_ClearEnable(void)
{
    Tpms_PubEnable = 0U;
    Tpms_PubEnableInv = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Tpms_RadiusPub_1s(const Tpms_WheelType wheels[TPMS_NUM_WHEELS],
                        uint16 e2e_status,
                        uint16 staleness_ms,
                        uint16 * const radius_factor_out,
                        uint8 * const valid_out)
{
    uint8 idx;
    uint8 ret = TPMS_OK;

    if ((wheels == NULL_PTR) || (radius_factor_out == NULL_PTR) ||
        (valid_out == NULL_PTR)) {
        Tpms_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_TPMS_B1342, DEM_EVENT_STATUS_FAILED);
        return TPMS_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (staleness_ms > TPMS_STALE_LIMIT_MS) ||
        (Tpms_PubEnable != TPMS_ENABLE_MAGIC) ||
        (Tpms_PubEnableInv != TPMS_ENABLE_INVERSE)) {
        Tpms_ClearEnable();
        *radius_factor_out = TPMS_RADIUS_ONE_SCALED;
        *valid_out = 0U;
        (void)Dem_ReportErrorStatus(DEM_EVENT_TPMS_U0121, DEM_EVENT_STATUS_FAILED);
        return TPMS_DEFAULT;
    }
    for (idx = 0U; idx < TPMS_NUM_WHEELS; ++idx) {
        if (wheels[idx].IdValid == 0U) {
            *radius_factor_out = TPMS_RADIUS_ONE_SCALED;
            *valid_out = 0U;
            return TPMS_DEFAULT;
        }
    }
    *radius_factor_out = wheels[0U].RadiusFactorScaled;
    *valid_out = 1U;
    return ret;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **TPMS is primarily regulated by warning-time performance, not by millisecond ASIL-D FTTI (G6/G11).** FMVSS 138 requires a low-pressure tell-tale within **20 minutes** at 25 % under cold placard or MAP 140/160/200/240 kPa ([eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), accessed 2026-12-26); UN R64 (02) requires **10 minutes** for puncture (20 % or 150 kPa, whichever higher), **60 minutes cumulative** for 20 % diffusion and **10 minutes** for malfunction, active from <= 40 km/h ([EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), accessed 2026-12-26); UN R141 tightens to **10 minutes** with 150 kPa C1 / 220 kPa C2 floors ([EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng), accessed 2026-12-26). Treating ASIL-B as settled or applying a blanket 10–20 ms FTTI to the pressure warning path is wrong; only the wheel-ID/radius-correction publication to `ECU-CH-ESC` needs a bounded staleness timeout *(illustrative 5 s)*.
- **433 MHz and LF wake coils are variant parameters, not regulatory constants (G10).** FMVSS 138 and UN R64/R141 specify performance rather than a single RF frequency; 315/433 MHz regional allocations exist and must be type-approved per market ([web-evidence §1.6 and G10](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Stowed spare and winter-wheel policy are also market/OEM options.
- **Safety relevance comes from the ESC/VDC handoff (G6).** Typical production TPMS is QM with a regulated warning lamp; if `ECU-CH-TPMS` publishes tire-radius correction into slip/yaw models, the publication path needs freedom-from-interference evidence or must be restricted to QM warning only, with `ECU-CH-ESC` retaining its own radius reference ([ISO 26262-6 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), [ISO 26262-9 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26).
- **RF link and CAN FD protection are complementary.** Wheel transmitter frames need rolling counter/CRC/ID validation against replay and spoofing; CAN FD pressure and wheel-ID PDUs use AUTOSAR E2E Profile 5 (3-byte overhead, CRC-16 0x1021, 8-bit counter, implicit 16-bit Data ID) plus SecOC MAC + freshness at the gateway ([AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26). E2E detects link faults only; consumer timeout and radius fallback are mandatory.
- **OFF-mode availability is a real power constraint.** `REQ-CH-ENV-005` requires TPMS to remain alive in `OFF` mode for warning supervision, so quiescent current and transmitter battery supervision must be qualified over the LV 124 / ISO 16750 temperature and humidity profile ([web-evidence §3](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26).

## References

1. US eCFR 49 CFR 571.138 — Tire pressure monitoring systems (25 % under cold placard or MAP 140/160/200/240 kPa within 20 min, stowed spare exclusion) — [ecfr.gov](https://www.ecfr.gov/current/title-49/section-571.138) — accessed 2026-12-26.
2. UN Regulation No. 64 (02 series) — TPMS puncture 20 % or 150 kPa within 10 min, diffusion 20 % within 60 min cumulative, malfunction within 10 min, operation from <= 40 km/h, UN R10 EMC — [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng) — accessed 2026-12-26.
3. UN Regulation No. 141 (2021/1463) — TPMS 20 % loss within 10 min with minimum 150 kPa C1 / 220 kPa C2 — [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng) — accessed 2026-12-26.
4. ISO 26262-6:2018 7.4.8–7.4.9 — Software coexistence and MPU-backed partitioning — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) — accessed 2026-12-26.
5. ISO 26262-9:2018 Clauses 5–7 — ASIL decomposition, coexistence and dependent failure analysis — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. AUTOSAR FO E2E Protocol Specification R24-11 — Profile 5 control fields, CRC-16 0x1021, implicit Data ID and MaxDeltaCounter — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
7. AUTOSAR FO Security Overview R24-11 — SecOC MAC + freshness — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
8. ISO/SAE 21434:2021 — Cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UNECE UN R156 — [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
9. UNECE UN R10 vehicle regulations portal — EMC immunity and emissions — [unece.org](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
10. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web-evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, QM vs ASIL-B split for the ESC/VDC radius-correction path, `HAZ-TPMS-001/002` and regional RF spectrum approvals are not public: allocations are *(illustrative)* / *(assumption)* pending sign-off.
- All DTC hex codes, RF frame counter/CRC layout, E2E Data IDs, SecOC freshness values, 315/433 MHz band selection, RF debounce 2–10 s, radius-correction staleness 5 s, battery thresholds and power/memory figures are *(illustrative)* / *(assumption)*.
- Wheel-ID auto-location algorithm, winter/spare-wheel policy, dual-market variant switching and `ECU-CH-TPMS` trace retention when receiver functions integrate with `ZCU-RR` require D2 domain owner and regional type-approval agreement.

