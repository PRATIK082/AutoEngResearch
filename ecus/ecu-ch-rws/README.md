# ECU-CH-RWS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-rws.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-rws.md).

# ECU-CH-RWS — Rear-Wheel Steering Controller: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-RWS` — Rear-Wheel Steering Controller (input `WEB-B`) · **Domain SWC ancestors:** `SWC-CH-RWS-LIM`, `SWC-CH-RWS-CTRL`, `SWC-CH-RWS-PLAUS`, `SWC-CH-RWS-DIA`  
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, rear-axle HIL and vehicle ASE track sign-off *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) · [D2 architecture engineering detail](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII with no HTML line-break tags; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-RWS` is the ASIL-D rear-axle steering actuator controller hosted `EDGE-LOCAL` on the rear axle. It receives speed-dependent rear angle requests from `ECU-CH-VDC` / `ECU-CH-ESC` (the ESP stability coordinator), enforces a **hazard-derived, speed-dependent angle envelope** that keeps total system fault-tolerant time within the ASIL-D reaction budget, drives a dual-string electromechanical rear rack with redundant angle feedback, and commands a passive-safe neutral rear angle on any plausibility, E2E or actuator fault.

**Working concept in one sentence:** validate VDC/ESP angle request and rear-rack dual angle sensors -> clip to speed- and FTT-derived rear angle/rate limits -> close position/current loops on the rear actuator -> monitor yaw-rate residual and end-stops inside the **113 ms combined FTTI** -> return to neutral rear angle and warn on fault.

Primary normative and design anchors:
- **UN R79 (consolidated 2025/3) Annex 4 Auxiliary Steering Equipment (ASE):** failure must not cause a sudden significant change in vehicle behaviour; verified by a **100 m radius circular test at 80 km/h** for M1/N1 plus a manufacturer-defined transient test, with warnings on control cut-off, energy supply failure and external wiring break; power-assisted steering M1 effort limits **15 daN intact / 30 daN failed**, and **24 / 25 figure-of-eight** manoeuvres (40 m loop at 10 km/h) for control-energy / energy-transmission failure ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26; [web-evidence §1.3](../web-evidence/02-chassis-braking-dynamics.md)).
- **Hazard-derived FTTI (G-11):** a published ASIL-D rear-wheel-steering angle-limit method ([EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), accessed 2026-12-26) states an RWS actuator **FTT of 13 ms** *(patent text: "for a 20% maximum RWS actuator rotation speed"; the D2 web-evidence reads 20 deg/s)* plus a **minimum 100 ms ESP FTT**, giving a **113 ms combined threshold** within which a fault must be detected and rear wheel turning stopped for ASIL-D at sufficiently low speed. The method uses a lateral-acceleration safety metric of **0.13 g** and characteristic velocity **130 km/h** to derive the speed-dependent angle limit; the D2 web-evidence records yaw-rate change bounds **< 5 deg/s below 50 km/h and < 3 deg/s above 50 km/h** *(assumption from cited design example)*. This concrete 113 ms + 100 ms decomposition replaces any blanket 10–20 ms chassis FTTI for RWS.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-RWS` — Rear-Wheel Steering Controller | Master catalogue §3 `WEB-B` |
| Host | `EDGE-LOCAL`, rear-axle dedicated ECU with local power stage and dual angle sensors; `ECU-CH-VDC` / ESP retains stability authority | Master catalogue §3; D2 `G1`; [web-evidence §1.3](../web-evidence/02-chassis-braking-dynamics.md) |
| SoC class | AURIX TC3x-class 32-bit safety MCU with lockstep core pair, hardware safety monitor, resolver/angle-sensor interfaces and HSM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS with timing protection, COM/CAN FD, E2E Profile 5 (angle request/feedback) and Profile 4 (VDC/ADAS safety channel), Dem/Dcm, FiM, NvM, WdgM, Csm/SecOC | Protocol §2; [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D *(illustrative pending OEM HARA)*; `SG-CH-02` prevent unintended yaw torque / loss of directional stability; item-level target PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % *(ASIL-D reference targets)* | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26 |
| FTTI / cycle | **Hazard-derived and source-backed:** actuator FTT **13 ms** + ESP FTT **100 ms** = **113 ms** combined ASIL-D reaction threshold ([EP2999614A1](https://patents.google.com/patent/EP2999614A1/en)); allocate FDTI/FRTI across VDC, CAN FD and actuator; 2–5 ms angle control and 5–10 ms plausibility supervision *(illustrative)* | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply; 9–16 V full performance *(assumption)*; cold-crank dip to 6 V *(illustrative)*; fed from `PWR-LV-CRITICAL` independent of comfort shedding; actuator peak current 30–60 A *(illustrative)*; passive return-to-neutral without power *(assumption dependent on mechanical design)* | `REQ-CH-ENV-002`, `REQ-CH-ENV-003`; ISO 16750 / LV 124 qualification target |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; -40 to +85 C operating ambient; PMSM/inverter derate above 105 C board temperature *(illustrative)*; derate must preserve return-to-neutral capability | `REQ-CH-ENV-004` |
| Compute / memory budget | ~20–30 % CPU at 2–5 ms position loop, 512 KB–1 MB Flash, 128–256 KB RAM, 32 KB NvM angle-limit calibration and freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-PSUV-001` (premium SDV/ADS): full ±2.9° to ±5° high-speed rear steer envelope and up to ±10° low-speed manoeuvring variant *(illustrative from cited studies)* with SOTIF ODD gating; `VAR-CEV-001`: yaw-authority coordination with dual-motor eAxle torque vectoring; `VAR-CVAN-001`: RWS disabled or bounded-to-zero on heavy derivative *(assumption)* | `REQ-CH-VAR-001..004`; [web-evidence §1.3](../web-evidence/02-chassis-braking-dynamics.md) |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-RWS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, hazard-derived FTTI < 20 ms locally (13 ms actuator FTT), fail-safe rear-angle actuator loop | **PASS — binding** | Retain `EDGE-LOCAL` rear-axle ECU; no ZCU/HPC in the rear-angle closed loop |
| `G2` | Regional rear I/O, high current local power switching | Secondary | Local rear-rack inverter and dual angle sensors stay on the RWS board |
| `G3` | Cross-zone fusion, optimisation, ADAS planning | Delegated | `ECU-CH-VDC` / ESP computes stability demand and 100 ms FTT safety evaluator |
| `G4` | Safety redundancy / variant portability | Conditional | Dual independent angle channels, dual-inverted drive enable, independent critical rail |
| `G5` | Certified legacy algorithm reuse | Not applicable | Rear-angle limiter and passive-neutral behaviour derived from UN R79 and [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en) |

```mermaid
flowchart TD
  START["Candidate function RWS rear axle steering"] --> G1{"G1 ASIL D and 13 ms actuator FTT"}
  G1 -->|"YES"| EDGE["Retain EDGE LOCAL rear axle ECU"]
  G1 -->|"NO"| G2{"G2 regional rear I O"}
  G2 -->|"YES"| ZCU["Host in ZCU RR"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC planning only"]
  EDGE --> G4{"G4 dual sensors and critical rail"}
  G4 -->|"YES"| DUAL["Add dual angle channels and dual inverted enable"]
  G4 -->|"NO"| SINGLE["Single channel with external ESP supervision"]
  DUAL --> G5{"G5 certified legacy reuse"}
  SINGLE --> G5
  G5 -->|"YES"| REUSE["Reuse certified limiter under signed coding"]
  G5 -->|"NO"| KEEP["Keep ECU CH RWS dedicated limiter"]
```

```mermaid
flowchart LR
  subgraph INP["Stability demand and sensing"]
    VDC["ECU CH VDC and ESP angle request"]
    SAS["Front steering angle and wheel speed"]
    IMU["IMU yaw rate and lateral accel"]
    A1["Rear angle sensor channel 1"]
    A2["Rear angle sensor channel 2"]
  end
  subgraph ECU["ECU CH RWS ASIL D EDGE LOCAL"]
    LIM["SWC CH RWS LIM speed and FTT envelope"]
    CTRL["SWC CH RWS CTRL position and current loop"]
    PLAUS["SWC CH RWS PLAUS dual angle and yaw monitor"]
    DIA["SWC CH RWS DIA E2E diagnostics and calibration"]
    RTE["AUTOSAR CP RTE and E2E Transformer"]
  end
  subgraph ACT["Rear steering actuator"]
    INV["PMSM inverter and motor"]
    RACK["Rear steering rack and mechanical return"]
    END["End stop and current sensors"]
  end
  VDC -->|"CAN FD E2E P04 and SecOC"| DIA
  SAS -->|"CAN FD E2E P05"| DIA
  IMU -->|"CAN FD E2E P04"| DIA
  DIA --> RTE
  RTE --> LIM
  RTE --> PLAUS
  LIM -->|"Clipped rear angle target"| CTRL
  PLAUS -->|"Plausibility and yaw residual"| CTRL
  CTRL -->|"Guarded torque and current request"| INV
  INV --> RACK
  A1 --> PLAUS
  A2 --> PLAUS
  END --> CTRL
  RACK -->|"Dual angle feedback"| PLAUS
  PLAUS -->|"Neutral return and warning"| DIA
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-RWS-001` | Low-speed manoeuvrability rear steering | Driver | v < 50 km/h, VDC requests counter-phase rear angle within speed-dependent envelope | E2E + SecOC check -> clip to speed/angle limit -> dual-channel position control -> rear rack tracks target | ASIL-D *(illustrative)* | `UC-CH-008`, `REQ-CH-FUN-006`, `ECU-CH-RWS`, `ECU-CH-VDC` |
| `UC-RWS-002` | High-speed yaw stability assistance | Driver + road | v >= 50 km/h, yaw/lateral residual from ESP/VDC | Limit to small in-phase rear angle *(illustrative +/-2.9° to +/-5°)* with yaw-rate change bound (< 3 deg/s above 50 km/h) | ASIL-D *(illustrative)* | `UC-CH-002`, `UC-CH-008`, `ECU-CH-RWS`, `ECU-CH-ESC` |
| `UC-RWS-003` | Evasive manoeuvre envelope expansion | Driver | Steering-wheel rate above calibrated threshold *(illustrative 90 deg/s from patent study)* | Expand rear-angle limit only within FTT-derived safety margin; decay after manoeuvre | ASIL-D *(illustrative)* | [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), `ECU-CH-RWS` |
| `UC-RWS-004` | Fault detection and passive-safe neutral return | Driver / workshop | Dual angle divergence, end-stop stall, E2E/SecOC loss, inverter over-current or 113 ms reaction budget breach | Clear dual-inverted drive enable, return rear angle to neutral, warn driver per UN R79 Annex 4, latch DTC + freeze frame | ASIL-D *(illustrative)* | `UC-CH-012`, `REQ-CH-DIA-001..003`, `ECU-CH-RWS` |
| `UC-RWS-005` | ADS/MRM lateral request gating | `ECU-CH-CA` / `ECU-CH-VDC` | `VAR-PSUV-001`, ODD valid, MRM lateral path request | SecOC + SOTIF confidence gate -> RWS limit -> cancel on confidence loss, neutral return without removing driver steering | ASIL-D + SOTIF *(assumption)* | `UC-CH-005`, `REQ-CH-SAF-004`, `ECU-CH-RWS` |

```mermaid
flowchart TD
  REQ["VDC ESP rear angle request"] --> E2E{"E2E CRC counter and SecOC valid"}
  E2E -->|"NO"| SAFE["Fail safe: neutral rear angle and UN R79 warning"]
  E2E -->|"YES"| LIM["Clip to speed and FTT derived angle and rate envelope"]
  LIM --> PLAUS{"Dual rear angle and yaw residual plausible"}
  PLAUS -->|"NO"| SAFE
  PLAUS -->|"YES"| ACT["Guarded PMSM position and current control"]
  ACT --> END{"Within end stop and thermal budget"}
  END -->|"NO"| SAFE
  END -->|"YES"| TRACK["Rear rack tracks target and publishes feedback"]
  TRACK --> REQ
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> NEUTRAL: Actuator self test and dual angle channels pass
  INIT --> LOCKOUT: Fatal self test or dual channel fault
  NEUTRAL --> ANGLE_ACTIVE: Valid VDC request within speed and FTT envelope
  NEUTRAL --> NEUTRAL_RETURN: E2E SecOC or supply fault
  ANGLE_ACTIVE --> EVASIVE_EXPAND: Evasive steering rate above threshold
  EVASIVE_EXPAND --> ANGLE_ACTIVE: Limit decay complete
  ANGLE_ACTIVE --> NEUTRAL: VDC request returned to zero
  ANGLE_ACTIVE --> NEUTRAL_RETURN: Dual angle divergence yaw residual or end stop fault
  NEUTRAL_RETURN --> NEUTRAL: Neutral reached and fault cleared
  NEUTRAL_RETURN --> LOCKOUT: Fault persists across ignition cycle
  LOCKOUT --> INIT: Authenticated workshop repair and self test
```

---

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-FUN-001` | SYS.1 / SWE.1 | Execute speed-dependent rear-wheel angle requests from `ECU-CH-VDC` / ESP within a hazard-derived angle and rate envelope | `UC-CH-008`; [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en) | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-006`, `UC-CH-008` | `ATP-RWS-001` handling track; `STP-RWS-001` HIL | `UC-RWS-001`, `UC-RWS-002` |
| `REQ-RWS-FUN-002` | SWE.1 / SWE.3 | Enforce the FTT-derived angle limit so that fault detection and rear-angle stop fit the **113 ms combined budget** (13 ms actuator FTT + 100 ms ESP FTT) and yaw-rate change stays below calibrated bounds (< 5 deg/s below 50 km/h, < 3 deg/s above 50 km/h *(assumption)*) | [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en); [web-evidence §3](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 | `REQ-CH-FUN-006` | `ATP-RWS-002` yaw-rate envelope; `UTP-RWS-LIM-001` | `UC-RWS-002`, `UC-RWS-003` |
| `REQ-RWS-FUN-003` | SWE.1 / SWE.3 | Plausibilise two independent rear angle channels against each other, commanded angle, yaw-rate residual and lateral acceleration | `REQ-CH-IF-005`, dual-channel ASIL-D pattern | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-006` | `UTP-RWS-PLAUS-001`, `STP-RWS-003` | `UC-RWS-004` |
| `REQ-RWS-FUN-004` | SYS.2 / SWE.1 | Return rear wheels to passive-safe neutral angle and provide UN R79 Annex 4 warning on control cut-off, energy supply failure or external wiring break | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-006`, `REQ-CH-SAF-001` | `STP-RWS-004` ASE fault test; `ATP-RWS-003` 100 m / 80 km/h | `UC-RWS-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-PERF-001` | SYS.1 / SYS.2 | Detect an RWS safety-relevant fault and stop rear wheel turning within the **113 ms** combined ASIL-D reaction threshold (13 ms actuator FTT + 100 ms ESP FTT) at speeds where that threshold is adequate | [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-001`, `REQ-CH-PERF-003` | `STP-RWS-003` HIL latency measurement | `UC-RWS-004` |
| `REQ-RWS-PERF-002` | SYS.2 / SWE.2 | Run rear-angle position loop at 2–5 ms and plausibility supervision at 5–10 ms *(illustrative)* with bounded jitter and no task overrun under 80 % bus load *(illustrative)* | Actuator FTT 13 ms allocation | ASIL-D / P0 *(illustrative)* | `REQ-CH-PERF-003` | `ITP-RWS-002` OS trace and bus-load | `UC-RWS-001`, `UC-RWS-004` |
| `REQ-RWS-PERF-003` | SYS.1 | Satisfy UN R79 Annex 4 ASE failure test: 100 m radius circular drive at 80 km/h with no sudden significant change in vehicle behaviour and required warnings | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-FUN-006` | `ATP-RWS-003` track ASE test | `UC-RWS-004` |
| `REQ-RWS-PERF-004` | SYS.2 | Support rear angle typically +/-2.9° to +/-5° at high speed, up to +/-10° for low-speed manoeuvring variant, with rate >= 25 deg/s *(illustrative from cited academic/OEM studies)* | [web-evidence §1.3 and §3](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P1 *(illustrative)* | `REQ-CH-FUN-006` | `ATP-RWS-001` low/high speed sweep | `UC-RWS-001`, `UC-RWS-002` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-SAF-001` | SYS.1 / HAZ | `HAZ-RWS-001` unintended rear steering angle causes loss of directional stability; `HAZ-RWS-002` loss of rear angle authority produces sudden yaw change under ASE failure; mapped to `SG-CH-02` *(OEM HARA pending)* | HARA of unintended yaw torque | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `HAZ-CH-001` | `ATP-RWS-SYS1-001`, `STP-RWS-004` | `UC-RWS-004` |
| `REQ-RWS-SAF-002` | SYS.2 / HWE | ASIL-D hardware reference targets PMHF < 10 FIT, SPFM >= 99 %, LFM >= 90 % via lockstep core, dual angle channels, independent critical rail, end-stop/current feedback and watchdog | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-PERF-005`, `HWE-CH-001` | `STP-RWS-HWE-001` FMEDA + fault injection | `UC-RWS-004` |
| `REQ-RWS-SAF-003` | SWE.1 / SWE.3 | Dual-inverted rear-drive enable storage, independent monitor core check of dual angle divergence and yaw-rate residual, E2E verdict gate before any inverter enable | Defensive SSR pattern | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `SWE-CH-001` | `UTP-RWS-PLAUS-001`, `ITP-RWS-003` | `UC-RWS-004` |
| `REQ-RWS-SAF-004` | SYS.2 | Freedom from interference from QM rear comfort tasks through dedicated `EDGE-LOCAL` scheduling, hardware isolation and periodic E2E supervision | [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-005`, `G1` | `STP-RWS-005` interference test | `UC-RWS-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-SEC-001` | SYS.2 / HWE | HSM-rooted secure boot with signed A/B rollback-protected images before enabling rear steering inverter | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-RWS-006` tampered image test | `UC-RWS-004` |
| `REQ-RWS-SEC-002` | SWE.2 | Protect VDC/ESP rear angle requests with AUTOSAR E2E P04/P05 and SecOC MAC + freshness on the direct safety channel; periodic frames only, not event-triggered DDS alone | [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26; [web-evidence G8](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-004` | `ITP-RWS-005` replay/forgery injection | `UC-RWS-001`, `UC-RWS-005` |
| `REQ-RWS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` angle-limit calibration and `0x31` neutral-learn routines unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is at standstill *(assumption)* | `REQ-CH-SEC-004`; ISO 14229-1:2026 `0x27` vs `0x29` | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-RWS-006` negative-response test | `UC-RWS-004` |
| `REQ-RWS-SEC-004` | SYS.2 | Block OTA activation while `RWS_ACTIVE` or `MRM` is active; log security events to `ECU-SY-EDR` / IDS | [UN R156 01 series](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-D / SEC-P1 | `REQ-CH-SEC-003` | `ATP-RWS-004` OTA inhibition | `UC-RWS-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 | `REQ-CH-DIA-001`; ISO 14229-1:2026 `0x27` + `0x29` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-RWS-006` UDS conformance | `UC-RWS-004` |
| `REQ-RWS-DIA-002` | SWE.1 | Latch DTC + freeze frame for dual rear-angle divergence, end-stop stall, inverter over-current, VDC request out of envelope, E2E/SecOC loss and lost communication; drive yellow RWS/ESC warning lamp per UN R79 Annex 4 | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26; `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-RWS-003` fault injection | `UC-RWS-004` |
| `REQ-RWS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for rear-rack neutral learn, angle-sensor offset learn and end-stop check only under authenticated standstill safing | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-RWS-007` routine abort on motion | `UC-RWS-004` |
| `REQ-RWS-DIA-004` | SYS.2 | Report RXSWIN, part-number and angle-limit calibration-signature DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified steering software | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-RWS-004` RXSWIN check | `UC-RWS-004` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, coordinate rear steering angle limits with `ECU-PT-EAXLE` / `ECU-PT-AWD` torque-vectoring yaw authority through `ECU-CH-VDC` | `REQ-CH-VAR-001`; [web-evidence §1.3](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 *(illustrative)* | `REQ-CH-VAR-001` | `ATP-RWS-005` BEV yaw coordination | `UC-RWS-002` |
| `REQ-RWS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable full rear-steer envelope and SOTIF ODD supervision of ADS/MRM lateral requests with 113 ms FTT check | `REQ-CH-VAR-002`, [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-VAR-002` | `STP-RWS-007` SOTIF trigger injection | `UC-RWS-005` |
| `REQ-RWS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, disable or restrict RWS to neutral-only via signed variant coding *(assumption)* | `REQ-CH-VAR-003` | ASIL-D / P1 *(illustrative)* | `REQ-CH-VAR-003` | `ATP-RWS-006` variant regression | `UC-RWS-004` |
| `REQ-RWS-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth for angle-limit curves so a packaging or variant change never drops the 113 ms FTT argument or DTC ownership | `REQ-CH-VAR-004` | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-RWS-008` variant-matrix audit | `UC-RWS-004` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-IF-001` | SYS.2 / SWE.2 | Protect RWS CAN FD PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 (CRC-32P4, 16-bit counter, length, 32-bit Data ID), little-endian encoding and explicit MaxDeltaCounter | [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-RWS-005` CRC/counter injection | `UC-RWS-001`, `UC-RWS-005` |
| `REQ-RWS-IF-002` | SWE.1 | Accept `CH_VDC_RWS_AngleReq` (deg) only with valid E2E (+ SecOC for ADS path); heartbeat <= 100 ms *(illustrative and consistent with ESP 100 ms FTT)*; on timeout command neutral rear angle without removing front steering | [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-RWS-007` heartbeat loss | `UC-RWS-004`, `UC-RWS-005` |
| `REQ-RWS-IF-003` | SWE.2 | Publish `CH_RWS_AngleCmd` (deg), `CH_RWS_AngleAct_1/2` (deg), `CH_RWS_AngleLimit` (deg), `CH_RWS_State` (enum) with explicit units, integer scaling and timeout supervision | D2 §6 `ECU-CH-RWS` signal list | ASIL-D / P0 | `REQ-CH-IF-005`, D2 §6 | `ITP-RWS-002` signal matrix check | `UC-RWS-001`, `UC-RWS-002` |
| `REQ-RWS-IF-004` | HWE / SWE.1 | Supervise dual rear-angle sensor channels (independent CRC/counter or resolver channels) and inverter phase-current/end-stop inputs; divergence > calibrated threshold for > calibrated debounce *(illustrative)* commands neutral return | `REQ-CH-IF-005`, [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en) | ASIL-D / P0 | `REQ-CH-IF-005` | `UTP-RWS-PLAUS-001`, `STP-RWS-003` | `UC-RWS-004` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot cause unintended rear rack motion or loss of dual angle reading; UN R79 Annex 4 external wiring break warning | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-RWS-008` EMC chamber | `UC-RWS-004` |
| `REQ-RWS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without unintended rear angle motion or loss of calibration | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-RWS-009` supply transient bench | `UC-RWS-004` |
| `REQ-RWS-ENV-003` | SYS.2 / HWE | Feed RWS critical logic from `PWR-LV-CRITICAL` independent of comfort shedding; loss of actuator power must still command or mechanically permit return to neutral and raise UN R79 warning | `REQ-CH-ENV-003`; [web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-RWS-004` power-loss test | `UC-RWS-004` |
| `REQ-RWS-ENV-004` | HWE / SWE.1 | Thermally derate rear inverter above 105 C board temperature *(illustrative)* while preserving neutral-return capability; derate shall never increase yaw-rate limit beyond speed-dependent envelope | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-RWS-007` thermal soak | `UC-RWS-002`, `UC-RWS-004` |

---

## 4. V-Model Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-RWS-*` has an `ATP-RWS-*` acceptance criterion at SYS.1; every `SYS-RWS-*` / `HAZ-RWS-*` has an `STP-RWS-*` system or fault-injection test; every `ARCH-RWS-*` has an `ITP-RWS-*` target-bus integration test; every `MOD-RWS-*` has a `UTP-RWS-*` unit test. All gates are *target* `**Status**: Approved` pending OEM HARA, 113 ms HIL timing and UN R79 ASE track sign-off *(assumption)*.

**Implements**: `REQ-CH-FUN-006`, `REQ-CH-FUN-002`, `REQ-CH-PERF-003`, `REQ-CH-SAF-001`, `REQ-CH-DIA-001..003`, `REQ-CH-VAR-001..004`, `REQ-CH-IF-001..005`, `REQ-CH-ENV-001..004` at their respective ASPICE 4.1 / ISO 26262 levels.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | Objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder requirements | `DOM-RWS-001` | `ATP-RWS-DOM-001` | UN R79 Annex 4 ASE, 113 ms FTT method, UN R155/R156 | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; HARA and Hazards `HAZ-RWS-001/002` | `REQ-RWS-SYS1-001` | `ATP-RWS-SYS1-001` | Yaw-rate envelope, 100 m / 80 km/h ASE, no sudden behaviour change | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, hazard-derived 113 ms FTTI, FDTI/FRTI, safe state, FFI | `SYS-RWS-002` | `STP-RWS-SYS2-001` | Allocation to `ECU-CH-RWS`, 13 ms + 100 ms budget, passive-safe neutral | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms | `HWE-RWS-001` | `STP-RWS-HWE-001` | Dual angle channels, lockstep, current/end-stop sense, critical rail, UN R10 / LV 124 | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-RWS-SWE1-001` | `ITP-RWS-SWE1-001` | Angle-limit SSR, E2E/SecOC, dual-channel plausibility, neutral return | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB | `ARCH-RWS-002` | `ITP-RWS-SWE2-001` | 4-SWC partitioning, 2–5 ms loop, RTE/VFB ports, AUTOSAR CP layers | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-RWS-003` | `UTP-RWS-SWE3-001` | Runnables, FTT-derived limit curve, dual-inverted enable, state machine | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-RWS-CODE-004` | `UTP-RWS-SWE4-001` | MISRA C:2025 / CERT C, static allocation, guarded inverter enable | **Status**: Approved *(target)* |

```mermaid
flowchart LR
  DOM["DOM REQ RWS DOM 001"] -->|"ATP RWS DOM 001"| S1["SYS 1 REQ RWS SYS1 001"]
  S1 -->|"ATP RWS SYS1 001"| S2["SYS 2 SYS RWS 002"]
  S2 -->|"STP RWS SYS2 001"| HW["HWE HWE RWS 001"]
  HW -->|"STP RWS HWE 001"| SW1["SWE 1 REQ RWS SWE1 001"]
  SW1 -->|"ITP RWS SWE1 001"| SW2["SWE 2 ARCH RWS 002"]
  SW2 -->|"ITP RWS SWE2 001"| SW3["SWE 3 MOD RWS 003"]
  SW3 -->|"UTP RWS SWE3 001"| SW4["SWE 4 MOD RWS CODE 004"]
  SW4 -->|"UTP RWS SWE4 001"| REL["Release gate and trace closure"]
```

### 4.1 Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-RWS-001` | Speed-dependent rear angle authority with no sudden significant behaviour change under UN R79 Annex 4 ASE failure | `REQ-CH-FUN-006`, `REQ-RWS-PERF-003` | `ATP-RWS-SYS1-001` |
| `SYS.2` | `SYS2-RWS-001` | Allocate FTT-derived limit to `SWC-CH-RWS-LIM`, closed-loop position to `SWC-CH-RWS-CTRL`, dual plausibility to `SWC-CH-RWS-PLAUS` | `REQ-CH-FUN-006` | `STP-RWS-SYS2-001` |
| `SWE.1` | `SWE1-RWS-001` | Limit rear angle from characteristic velocity, lateral acceleration safety metric and 113 ms FTT; bound yaw-rate change | `REQ-RWS-FUN-002` | `ITP-RWS-SWE1-001` |
| `SWE.3` | `SWE3-RWS-001` | Piecewise-linear speed-limit table, evasive-manoeuvre expansion with decay, position PI and end-stop protection | `REQ-RWS-FUN-001` | `UTP-RWS-LIM-001` |
| `SWE.4` | `SWE4-RWS-001` | Fixed-point bounded interpolation, static arrays, dual-inverted inverter-enable word, Dem guards | `REQ-RWS-SAF-003` | `UTP-RWS-SWE4-001` |

### 4.2 Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-RWS-SAF-001` | `HAZ-RWS-001` unintended rear steering; `HAZ-RWS-002` sudden ASE failure yaw change | ASIL-D / **13 ms + 100 ms = 113 ms** | `REQ-RWS-SAF-001` | `ATP-RWS-SYS1-001`, `STP-RWS-003` |
| `SYS.2` | `SYS2-RWS-SAF-001` | TSR: speed-dependent FTT-derived angle limit, dual angle channels, independent rail, safe state neutral rear angle + UN R79 warning | ASIL-D / 113 ms combined | `REQ-RWS-SAF-002`, `REQ-RWS-SAF-004` | `STP-RWS-003`, `STP-RWS-005` |
| `SWE.1` | `SWE1-RWS-SAF-001` | SSR: E2E P04/P05 + SecOC, dual angle divergence, yaw residual, inverter current and end-stop checks before enable | ASIL-D / 5–10 ms *(illustrative)* | `REQ-RWS-SAF-003` | `ITP-RWS-003` |
| `SWE.3` | `SWE3-RWS-SAF-001` | Dual-inverted `drive_enable` / `drive_enable_inv`, independent monitor task, Dem event and neutral command | ASIL-D / 5 ms *(illustrative)* | `MOD-RWS-003` | `UTP-RWS-PLAUS-001` |
| `SWE.4` | `SWE4-RWS-SAF-001` | Guarded actuation: `if ((enable == MAGIC) && (enable_inv == INVERSE) && E2E_OK && PLAUS_OK)` | ASIL-D | `REQ-RWS-SAF-003` | `UTP-RWS-SWE4-001` |

### 4.3 Non-Functional / Interface Chain

| Level | ID | Timing / interface / resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-RWS-NFR-001` | UN R79 ASE 100 m / 80 km/h; yaw-rate change < 5 deg/s below 50 km/h, < 3 deg/s above 50 km/h *(assumption)* | `REQ-RWS-PERF-003`, `REQ-RWS-FUN-002` | `ATP-RWS-003`, `ATP-RWS-002` |
| `SYS.2` | `SYS2-RWS-IF-001` | Periodic CAN FD E2E P04/P05 + SecOC on VDC/ESP channel; critical rail separation | `REQ-RWS-IF-001`, `REQ-RWS-SEC-002` | `STP-RWS-005`, `ITP-RWS-005` |
| `SWE.1` | `SWE1-RWS-NFR-001` | 2–5 ms position loop, 5–10 ms plausibility *(illustrative)*, 20–30 % CPU *(illustrative)* | `REQ-RWS-PERF-002` | `ITP-RWS-002` |
| `SWE.3` | `SWE3-RWS-IF-001` | RTE/VFB scaling, SI units, little-endian byte order, MaxDeltaCounter and timeout state per PDU | `REQ-RWS-IF-003` | `UTP-RWS-DIA-001` |
| `SWE.4` | `SWE4-RWS-IF-001` | No heap, const limit tables, bounded CRC/interpolation loops, explicit flag init | `REQ-RWS-IF-001` | `UTP-RWS-SWE4-001` |

### 4.4 Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| `DOM` | `DOM-RWS-001` | UN R79 Annex 4 ASE, ISO 26262 HARA, 113 ms FTT method and UN R155/R156 | `REQ-CH-FUN-006`, `REQ-CH-FUN-002` | `ATP-RWS-DOM-001` |
| `SYS.1` | `SYS1-RWS-HW-001` | Dedicated `EDGE-LOCAL` rear-axle ECU with local PMSM inverter and dual angle sensors | `G1`, `ECU-CH-RWS` | `ATP-RWS-SYS1-001` |
| `SYS.2` | `SYS2-RWS-HW-001` | HW/SW allocation: dual angle interfaces, phase-current ADC, lockstep core, HSM, watchdog, critical rail | `REQ-RWS-SAF-002`, `REQ-RWS-ENV-003` | `STP-RWS-HWE-001` |
| `HWE.1` | `HWE1-RWS-001` | Dual independent rear angle channels with CRC/counter or resolver supervision and end-stop sensing | `REQ-RWS-IF-004` | `STP-RWS-003` |
| `HWE.2` | `HWE2-RWS-001` | PMSM inverter with current feedback, flyback clamp, lockstep core, eFuse and watchdog | `REQ-RWS-SAF-002`, `REQ-RWS-ENV-002` | `STP-RWS-009` |
| `HWE.3` | `HWE3-RWS-001` | UN R10 EMC layout, thermal derate and passive/active return-to-neutral preservation | `REQ-RWS-ENV-001`, `REQ-RWS-ENV-004` | `STP-RWS-008`, `ATP-RWS-007` |

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture on the rear-axle `EDGE-LOCAL` host: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (dual angle sensor, inverter, end-stop/current drivers) -> MCAL.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    LIM["SWC CH RWS LIM speed and FTT derived envelope"]
    CTRL["SWC CH RWS CTRL position and current control"]
    PLAUS["SWC CH RWS PLAUS dual angle and yaw monitor"]
    DIA["SWC CH RWS DIA E2E diagnostics and calibration"]
  end
  subgraph RTE["RTE and VFB"]
    E2ET["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM limit curves and variant coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    ANGD["Dual rear angle sensor driver"]
    INVD["PMSM inverter and current driver"]
    CANFD["CAN FD driver"]
  end
  DIA <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> LIM
  VFB <--> CTRL
  VFB <--> PLAUS
  VFB <--> DIA
  LIM -->|"clipped angle target"| CTRL
  PLAUS -->|"plausibility verdict"| CTRL
  PLAUS -->|"neutral request"| DIA
  ANGD --> PLAUS
  INVD --> CTRL
  CANFD --> DIA
  DEM <--> PLAUS
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> LIM
  NVM <--> DIA
  WDG --> PLAUS
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-RWS-LIM` | Speed- and FTT-derived rear angle/rate limiter, evasive expansion and decay | `SWC-CH-RWS-LIM` | ASIL-D | `Task_RwsLim` 5 ms | 0.7 ms |
| `SWC-CH-RWS-CTRL` | Rear-rack position PI, current limiting, end-stop protection and neutral return | `SWC-CH-RWS-CTRL` | ASIL-D | `Task_RwsCtrl` 2–5 ms | 1.4 ms |
| `SWC-CH-RWS-PLAUS` | Dual angle sensor plausibility, yaw residual check, dual-inverted inverter enable gate | `SWC-CH-RWS-PLAUS` | ASIL-D | `Task_RwsMon` 5 ms on monitor core | 0.9 ms |
| `SWC-CH-RWS-DIA` | E2E/SecOC, UDS/DoIP, Dem events, signed calibration and variant coding | `SWC-CH-RWS-DIA` | ASIL-D / SEC | `Task_Dia` 10 ms + event UDS | 0.6 ms |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-CH-RWS-LIM` — Speed- and FTT-Derived Angle Limiter

**Purpose:** compute the allowed rear steering angle and rate as a function of vehicle speed, lateral-acceleration safety metric and the **113 ms** combined ASIL-D FTT budget; optionally expand limits during detected evasive steering with bounded decay. **Implements**: `REQ-RWS-FUN-002`, `REQ-RWS-PERF-001`.

```mermaid
flowchart LR
  V["Vehicle speed km h"] --> TABLE["Speed dependent angle limit curve"]
  METRIC["Lateral accel safety metric 0.13 g and characteristic velocity 130 km h"] --> TABLE
  FTT["13 ms actuator FTT plus 100 ms ESP FTT"] --> BOUND["113 ms combined reaction bound"]
  TABLE --> BOUND
  SASR["Steering wheel rate"] --> EVASIVE{"Evasive manoeuvre detected"}
  EVASIVE -->|"YES"| EXPAND["Bounded limit expansion and decay"]
  EVASIVE -->|"NO"| CLIP["Clip VDC request to limit"]
  BOUND --> CLIP
  EXPAND --> CLIP
  CLIP --> OUT["Port CH_RWS_AngleCmd and CH_RWS_AngleLimit"]
```

```mermaid
flowchart TD
  START["5 ms angle limit runnable"] --> E2E{"Speed and VDC E2E valid"}
  E2E -->|"NO"| SAFE["Fail safe: angle limit zero, neutral target, Dem U0121"]
  E2E -->|"YES"| FTTCHK{"FTT derived envelope valid for current speed"}
  FTTCHK -->|"NO"| SAFE
  FTTCHK -->|"YES"| RATE{"Requested angle rate within limit"}
  RATE -->|"NO"| CLIPR["Slew clip request to max rate"]
  RATE -->|"YES"| ANG{"Requested angle within limit"}
  CLIPR --> ANG
  ANG -->|"NO"| CLIPA["Clip angle to speed limit"]
  ANG -->|"YES"| OK["Publish clipped target"]
  CLIPA --> OK
  SAFE --> OUT["Neutral target to CTRL and warning to DIA"]
  OK --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant VDC as ECU CH VDC and ESP
  participant DIA as SWC CH RWS DIA
  participant LIM as SWC CH RWS LIM
  participant CTRL as SWC CH RWS CTRL
  participant PLAUS as SWC CH RWS PLAUS
  VDC->>DIA: Rear angle request E2E P04 and SecOC
  DIA->>LIM: Validated request plus vehicle speed
  LIM->>LIM: Compute speed dependent limit under 113 ms budget
  LIM->>CTRL: Clipped rear angle target and rate limit
  PLAUS-->>CTRL: Dual angle and yaw plausibility OK
  Note over VDC,PLAUS: Inject stale VDC request exceeding 100 ms ESP FTT
  DIA-->>LIM: E2E timeout and SecOC freshness fail
  LIM->>CTRL: Angle limit zero and neutral target
  LIM->>DIA: Dem U0121 and UN R79 control cut off warning
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_VDC_RWS_AngleReq`, `CH_VDC_RWS_Limit`, `CH_VehSpeed` | deg, deg, km/h | E2E P04 + SecOC via `DIA` | 5 ms *(illustrative)* |
| In | `CH_SAS_AngleRate`, `CH_IMU_Ay` | deg/s, m/s² | E2E P05 / P04 | 5–10 ms *(illustrative)* |
| Out | `CH_RWS_AngleCmd`, `CH_RWS_AngleLimit`, `CH_RWS_RateLimit` | deg, deg, deg/s | Internal ASIL-D VFB -> `CTRL` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_RwsLim` 5 ms *(illustrative)*, WCET 0.7 ms *(illustrative)*; calibration: characteristic velocity 130 km/h and lateral-accel metric 0.13 g *(patent example)*, yaw-rate bounds < 5 deg/s below 50 km/h and < 3 deg/s above 50 km/h *(assumption)*, evasive steering rate threshold 90 deg/s *(patent study)*, decay constant *(illustrative)*; signed NvM.

**Failure modes and DTC / UDS** *(all hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| VDC request out of envelope | `|req| > limit` after clip or invalid limit curve | Clip to limit, report diagnostic event | `C1B00` |
| Stale / forged VDC request | E2E timeout or SecOC MAC fail | Angle limit zero, neutral target | `U0121`, `U0293` |
| Evasive expansion not decaying | Decay timer overflow | Revert to base limit curve | `C1B00` freeze frame |

### 6.2 `SWC-CH-RWS-CTRL` — Position and Current Control

**Purpose:** track the clipped rear angle target with a fixed-point position/current PI law, protect motor and rack against end-stops and thermal overload, and execute neutral return on request from `SWC-CH-RWS-PLAUS`. **Implements**: `REQ-RWS-FUN-001`, `REQ-RWS-ENV-004`.

```mermaid
flowchart LR
  TGT["CH_RWS_AngleCmd deg"] --> ERR["Angle error and feedforward"]
  A1["Rear angle feedback 1 and 2"] --> SEL["Voted rear angle"]
  SEL --> ERR
  ERR --> PI["Position PI and current limit"]
  CUR["Phase current and end stop"] --> CLIP["Current and duty clip plus thermal derate"]
  PI --> CLIP
  CLIP --> RAW["Raw inverter duty to PLAUS gate"]
```

```mermaid
flowchart TD
  START["2 to 5 ms position control runnable"] --> INV{"Dual inverted drive enable from PLAUS"}
  INV -->|"NO"| SAFE["Fail safe: zero inverter duty and neutral return command"]
  INV -->|"YES"| FB{"Dual angle feedback valid"}
  FB -->|"NO"| SAFE
  FB -->|"YES"| END{"End stop and phase current within window"}
  END -->|"NO"| SAFE
  END -->|"YES"| THERM{"Thermal derate active"}
  THERM -->|"YES"| REDUCE["Reduce rate and current within neutral preserving budget"]
  THERM -->|"NO"| NORM["Publish nominal duty to PLAUS"]
  REDUCE --> NORM
  SAFE --> DIA["Dem C1B00 and yellow warning"]
  NORM --> ENDNODE["Publish duty and achieved angle"]
```

```mermaid
sequenceDiagram
  autonumber
  participant LIM as SWC CH RWS LIM
  participant CTRL as SWC CH RWS CTRL
  participant PLAUS as SWC CH RWS PLAUS
  participant INV as Rear PMSM inverter
  participant SENS as Dual rear angle sensors
  LIM->>CTRL: Clipped rear angle target deg
  SENS->>CTRL: Angle channel 1 and 2 with CRC
  CTRL->>CTRL: Voted angle position PI and feedforward
  CTRL->>PLAUS: Raw inverter duty request
  PLAUS->>INV: Guarded drive enable and duty
  INV-->>SENS: Rear rack moves
  SENS-->>CTRL: Achieved rear angle feedback
  Note over SENS,INV: Inject rear rack end stop stall
  SENS-->>CTRL: Angle does not follow target and current rises
  CTRL->>PLAUS: End stop stall and current limit request
  PLAUS->>INV: Clear enable words and command neutral return
  PLAUS->>DIA: Dem C1B00 freeze frame and warning
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_RWS_AngleCmd`, `CH_RWS_AngleAct_1/2`, `CH_RWS_PhaseCurrent`, `CH_RWS_Temp` | deg, deg, A, C | Internal ASIL-D VFB + ADC | 2–5 ms *(illustrative)* |
| Out | `CH_RWS_RawDuty`, `CH_RWS_AchievedAngle` | %, deg | Internal ASIL-D VFB -> `PLAUS` | 2–5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_RwsCtrl` 2–5 ms *(illustrative)*, WCET 1.4 ms *(illustrative)*; calibration: position PI gains, current ceiling, end-stop soft limit, neutral-return rate, thermal derate above 105 C *(illustrative)*.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| End-stop stall | Angle error persistent and current above ceiling | Clear enable, neutral return | `C1B00` |
| Inverter over-current / thermal | Phase current or board temp above limit | Derate then neutral return | `C1B00` freeze frame |
| Angle feedback loss | Both channels invalid | Zero duty, neutral return | `C1B00`, `U0121` |

### 6.3 `SWC-CH-RWS-PLAUS` — Dual-Channel Plausibility and Safety Gate

**Purpose:** independently check dual rear angle channels against each other and the yaw-rate/lateral-acceleration model, hold dual-inverted inverter-enable words and command passive-safe neutral on any violation inside the **113 ms** reaction budget. **Implements**: `REQ-RWS-FUN-003`, `REQ-RWS-SAF-003`, `REQ-RWS-PERF-001`.

```mermaid
flowchart LR
  A1["Rear angle channel 1"] --> DIF{"Dual channel divergence check"}
  A2["Rear angle channel 2"] --> DIF
  IMU["IMU yaw rate and lateral accel"] --> YAW{"Yaw residual check"}
  DIF --> INV["Dual inverted enable AND gate"]
  YAW --> INV
  E2E["E2E and SecOC verdicts"] --> INV
  WDG["WdgM and supply status"] --> INV
  RAW["Raw inverter duty from CTRL"] --> INV
  INV -->|"PASS"| OUT["Guarded inverter enable and duty"]
  INV -->|"FAIL"| SAFE["Neutral rear angle, clear enables, UN R79 warning and Dem"]
```

```mermaid
flowchart TD
  START["5 ms independent monitor runnable"] --> INV{"Enable and enable_inv match inverted magic"}
  INV -->|"NO"| SAFE["Fail safe: zero duty, clear enables, neutral target, Dem B1342"]
  INV -->|"YES"| E2E{"E2E P04 P05 and SecOC verdicts OK"}
  E2E -->|"NO"| SAFE
  E2E -->|"YES"| DUAL{"Dual rear angle divergence within threshold"}
  DUAL -->|"NO"| SAFE
  DUAL -->|"YES"| YAW{"Yaw rate residual within FTT derived bound"}
  YAW -->|"NO"| SAFE
  YAW -->|"YES"| TIME{"Fault reaction latency within 113 ms budget"}
  TIME -->|"NO"| SAFE
  TIME -->|"YES"| PASS["Publish guarded inverter enable and health"]
  SAFE --> WARN["UN R79 warning via DIA plus Dem C1B00"]
  PASS --> END["Report health to DIA"]
  WARN --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant CTRL as SWC CH RWS CTRL
  participant PLAUS as SWC CH RWS PLAUS
  participant SENS as Dual rear angle sensors
  participant IMU as IMU yaw rate
  participant INV as Rear inverter
  participant DIA as SWC CH RWS DIA
  CTRL->>PLAUS: Raw inverter duty request
  SENS->>PLAUS: Angle channel 1 and channel 2
  IMU->>PLAUS: Yaw rate E2E P04
  PLAUS->>INV: Guarded enable and duty
  Note over SENS,INV: Inject single rear angle channel stuck at 0 deg
  SENS-->>PLAUS: Channel divergence above threshold
  PLAUS->>INV: Clear dual inverted enable words and command neutral within 113 ms combined budget
  PLAUS->>DIA: Dem C1B00 plus freeze frame
  DIA-->>DIA: Drive yellow RWS warning per UN R79 Annex 4
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_RWS_AngleAct_1/2`, `CH_RWS_RawDuty`, `CH_IMU_YawRate`, `E2EStatus`, `SupplyHealth` | deg, %, deg/s, enum, bool | Independent monitor core | 5 ms *(illustrative)* |
| Out | `CH_RWS_DriveEnable`, `CH_RWS_NeutralReq`, `CH_RWS_WarnReq` | bool, bool, bool | Guarded VFB -> `CTRL`, CAN FD E2E P05 -> `DIA` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_RwsMon` 5 ms *(illustrative)* on lockstep monitor core, WCET 0.9 ms *(illustrative)*; calibration: dual angle divergence threshold and debounce, yaw-rate residual bound (< 5 deg/s / < 3 deg/s *(assumption)*), reaction latency budget 113 ms *(sourced)*.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Dual angle divergence | Channel delta > threshold for debounce | Clear enables, neutral rear angle, warn | `C1B00` |
| Yaw-rate residual exceed | Measured yaw vs model beyond bound | Neutral rear angle, VDC alert | `C1B00`, `U0121` |
| Reaction latency overrun | FDTI/FRTI measurement > 113 ms combined | Lock out RWS until authenticated repair | `C1B00` freeze frame |

### 6.4 `SWC-CH-RWS-DIA` — E2E, Diagnostics and Calibration Gateway

**Purpose:** supervise E2E + SecOC on VDC/ESP channels, implement UDS/DoIP services with authenticated workshop safing, latch DTC/freeze frames, publish RXSWIN DIDs and protect signed angle-limit calibration. **Implements**: `REQ-RWS-DIA-001..004`, `REQ-RWS-SEC-003/004`, `REQ-RWS-VAR-004`.

```mermaid
flowchart LR
  CAN["CAN FD and DoIP"] --> DCM["Dcm UDS server"]
  DCM --> AUTH{"0x27 or 0x29 plus standstill safing"}
  AUTH -->|"PASS"| RW["0x2E limit curves and 0x31 learn"]
  AUTH -->|"FAIL"| NRC["NRC 0x33 or 0x34 and security log"]
  CAN --> E2E["E2E P04 P05 and SecOC checks"]
  E2E -->|"PASS"| VFB["Validated VFB ports"]
  E2E -->|"FAIL"| DEM["Dem U0121 or U0293 and neutral request"]
  NVM["NvM signed limit curves and variant coding"] --> RW
  DEM --> LAMP["UN R79 RWS warning lamp"]
```

```mermaid
flowchart TD
  START["UDS request or periodic E2E check"] --> E2E{"CRC counter timeout and MAC valid"}
  E2E -->|"NO"| SAFE["Fail safe: E2E FAIL to LIM and PLAUS, neutral rear angle, Dem U0121"]
  E2E -->|"YES"| SVC{"Service is 0x2E or 0x31"}
  SVC -->|"NO"| OK["0x10 0x19 0x22 and RXSWIN DID"]
  SVC -->|"YES"| AUTH{"0x27 or 0x29 authenticated and standstill safing"}
  AUTH -->|"NO"| NRC["NRC 0x33 or 0x34, log security event"]
  AUTH -->|"YES"| EXEC["Neutral or angle offset learn with motion abort"]
  SAFE --> END["Freeze frame and warning"]
  NRC --> END
  OK --> END
  EXEC --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester over DoIP
  participant DIA as SWC CH RWS DIA
  participant PLAUS as SWC CH RWS PLAUS
  participant NVM as NvM and HSM
  TST->>DIA: 0x31 RoutineControl rear rack neutral learn
  DIA->>DIA: Check standstill safing
  DIA-->>TST: NRC 0x34 without 0x27 or 0x29 authentication
  TST->>DIA: 0x29 Authentication then 0x31 routine
  DIA->>PLAUS: Request inverter inhibit during learn
  PLAUS-->>DIA: Inhibit granted at standstill
  DIA->>NVM: Verify calibration signature and store neutral offset
  DIA-->>TST: Positive response and RXSWIN DID
  Note over TST,NVM: Inject wheel motion during routine
  DIA->>PLAUS: Abort routine and restore guarded neutral gate
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD / DoIP PDUs, Dem events, `CH_RWS_State` | PDU, event, enum | E2E P04/P05 + SecOC + `0x27`/`0x29` | Event / 10 ms |
| Out | Validated VFB ports, UN R79 warning request, RXSWIN DIDs | bool, string | Internal ASIL-D VFB + UDS | Event |

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E / SecOC loss | CRC/counter/MAC/freshness fail | Neutral rear angle, cancel ADS lateral request | `U0121`, `U0293` |
| Unauthenticated calibration write | `0x2E`/`0x31` without `0x27`/`0x29` | NRC `0x33`/`0x34`, log security event | Security DID |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant VDC as ECU CH VDC and ESP
  participant LIM as SWC CH RWS LIM
  participant CTRL as SWC CH RWS CTRL
  participant PLAUS as SWC CH RWS PLAUS
  participant DIA as SWC CH RWS DIA
  participant INV as Rear steering inverter
  DRV->>VDC: Steer on low speed manoeuvre
  VDC->>DIA: Rear angle request E2E P04 and SecOC
  DIA->>LIM: Validated request under 113 ms FTT envelope
  LIM->>CTRL: Clipped rear angle target
  CTRL->>PLAUS: Raw inverter duty
  PLAUS->>INV: Guarded drive enable
  Note over VDC,INV: Inject dual angle channel divergence plus IMU E2E CRC fault
  PLAUS->>DIA: Dem C1B00 plus freeze frame within 113 ms combined budget
  PLAUS->>INV: Clear dual inverted enable words and command neutral rear angle
  DIA-->>DRV: Yellow RWS warning per UN R79 Annex 4
  VDC-->>DRV: Front steering and ESC stability retained
  Note over PLAUS,DIA: Ignition cycle and authenticated workshop repair
  DIA->>PLAUS: E2E healthy and angle channels replaced
  PLAUS->>CTRL: Re enable guarded neutral and angle control after self test
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`RWS_AngleLimit`):** ports `AngleReqDeg`, `VehSpeedKph`, `E2EStatus`, `EvasiveRateDegS`, `AngleAct_1/2`; runnable `RE_RwsAngleLimit_5ms`; internal data `uint16 drive_enable`, `uint16 drive_enable_inv`, `uint16 dem_bitmask`, `sint16 limit_deg`; return codes `RWS_OK (0)`, `RWS_NOT_OK (1)`, `RWS_NEUTRAL (2)`; error handling = zero target angle, clear both enable words, report Dem and request UN R79 warning; static allocation and const speed-limit tables only.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, dual-inverted inverter enable, FTT-derived speed limit and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Rws_Types.h"

#define RWS_ENABLE_MAGIC        (0xA55AU)
#define RWS_ENABLE_INVERSE      (0x5AA5U)
#define RWS_OK                  (0U)
#define RWS_NOT_OK              (1U)
#define RWS_NEUTRAL             (2U)
#define RWS_FTT_TOTAL_MS        (113U)  /* sourced EP2999614A1: 13 ms + 100 ms */
#define RWS_LIMIT_TABLE_SIZE    (8U)

static uint16 Rws_DriveEnable;
static uint16 Rws_DriveEnableInv;
static const sint16 Rws_SpeedLimitDeg[RWS_LIMIT_TABLE_SIZE] = {
    100, 90, 60, 45, 30, 29, 29, 29  /* illustrative scaled deg times 10 */
};

static void Rws_ClearEnable(void)
{
    Rws_DriveEnable = 0U;
    Rws_DriveEnableInv = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Rws_AngleLimit_5ms(const Rws_InputType *in,
                         uint16 e2e_status,
                         uint8 dual_plaus_ok,
                         sint16 * const cmd_out)
{
    uint8 idx;
    uint8 ret = RWS_OK;
    sint16 limit;

    if ((in == NULL_PTR) || (cmd_out == NULL_PTR)) {
        Rws_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_RWS_B1342, DEM_EVENT_STATUS_FAILED);
        return RWS_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (dual_plaus_ok == 0U) ||
        (Rws_DriveEnable != RWS_ENABLE_MAGIC) ||
        (Rws_DriveEnableInv != RWS_ENABLE_INVERSE)) {
        Rws_ClearEnable();
        *cmd_out = 0;
        (void)Dem_ReportErrorStatus(DEM_EVENT_RWS_C1B00, DEM_EVENT_STATUS_FAILED);
        return RWS_NEUTRAL;
    }
    idx = (uint8)(in->VehSpeedKph / 20U);
    if (idx >= RWS_LIMIT_TABLE_SIZE) {
        idx = RWS_LIMIT_TABLE_SIZE - 1U;
    }
    limit = Rws_SpeedLimitDeg[idx];
    if (in->AngleReqScaled > limit) {
        *cmd_out = limit;
        (void)Dem_ReportErrorStatus(DEM_EVENT_RWS_OUT_OF_RANGE, DEM_EVENT_STATUS_FAILED);
        ret = RWS_NOT_OK;
    } else if (in->AngleReqScaled < -limit) {
        *cmd_out = -limit;
        (void)Dem_ReportErrorStatus(DEM_EVENT_RWS_OUT_OF_RANGE, DEM_EVENT_STATUS_FAILED);
        ret = RWS_NOT_OK;
    } else {
        *cmd_out = in->AngleReqScaled;
    }
    return ret;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **G-11 hazard-derived FTTI is decisive for RWS.** The blanket 10–20 ms chassis FTTI in the 01c catalogue is not defensible for RWS; the published ASIL-D angle-limit method in [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en) explicitly derives **13 ms actuator FTT + 100 ms minimum ESP FTT = 113 ms** combined reaction threshold and bounds rear-angle limits using a **0.13 g** lateral-acceleration safety metric and **130 km/h** characteristic velocity ([web-evidence §3 and G11](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Note a source-reading nuance: the patent text says "13 ms for a 20% maximum RWS actuator rotation speed", while the D2 web-evidence table records "20 deg/s"; OEM HARA and actuator data sheet must resolve the exact rated speed before FTT sign-off.
- **UN R79 Annex 4 ASE defines the type-approval failure behaviour.** Auxiliary Steering Equipment must not cause a sudden significant change in vehicle behaviour on failure, verified with a **100 m radius circular test at 80 km/h** for M1/N1 plus a transient test, with warnings for control cut-off, energy supply failure and external wiring break ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26). Steering effort limits are **15 daN intact / 30 daN failed**, and energy-reserve manoeuvres are **24 or 25 figure-of-eight loops** at 40 m diameter and 10 km/h. A pure software "return to neutral" claim is insufficient without mechanical/actuator neutral behaviour under power loss.
- **AUTOSAR E2E is detection only and header cost matters.** Profile 4 carries a 12-byte header (CRC-32P4, 16-bit counter, 32-bit Data ID, length) versus Profile 5's 3-byte overhead (CRC-16 0x1021, 8-bit counter, implicit 16-bit Data ID) ([AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26). For 2–5 ms rear-angle frames inside a 13 ms actuator FTT, MaxDeltaCounter and consumer timeout must be budgeted together with CAN FD payload; periodic E2E-protected frames are required rather than event-triggered DDS alone ([web-evidence G8/G9](../web-evidence/02-chassis-braking-dynamics.md)).
- **Production rear-steer envelope is bounded.** Academic and OEM-adjacent studies bound rear steer angle to **+/-2.9° to +/-5°** at high speed (up to **+/-10°** for low-speed manoeuvring) with rate **>= 25 deg/s**, and AWD/i-AWD optimiser constraints of **0–300 Nm** and **+/-150 kNm/s** slew are *(assumption — academic optimiser constraints, not type-approval limits)* ([web-evidence §1.3 and §3](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Treat all angle-limit table values in §8 as *(illustrative)* pending OEM calibration.
- **ESP/VDC remains the stability authority.** RWS does not independently decide yaw stability; it executes clipped angles under `ECU-CH-VDC` / ESP supervision, so the 100 ms ESP FTT and the 13 ms actuator FTT form one end-to-end chain that must be verified jointly in HIL and vehicle tests.

## References

1. EP2999614A1 — Rear wheel steering control (13 ms actuator FTT, 100 ms ESP FTT, 113 ms ASIL-D threshold, 0.13 g safety metric, 130 km/h characteristic velocity, evasive steering rate) — [patents.google.com](https://patents.google.com/patent/EP2999614A1/en) — accessed 2026-12-26.
2. UN Regulation No. 79 (consolidated 2025/3, including Annex 4 Auxiliary Steering Equipment) — 100 m radius / 80 km/h ASE failure test, 15/30 daN effort, 24/25 figure-of-eight manoeuvres and warnings — [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) — accessed 2026-12-26.
3. ISO 26262-4:2018 6.4.2 — FTTI, FHTI and emergency operation tolerance time interval — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf) — accessed 2026-12-26.
4. ISO 26262-5:2018 — Hardware-level safety metrics PMHF, SPFM, LFM — [iso.org](https://www.iso.org/standard/68387.html), [ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf) — accessed 2026-12-26.
5. ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, decomposition and coexistence — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. AUTOSAR FO E2E Protocol Specification R24-11 — Profiles 4 and 5 control fields, CRC polynomials and MaxDeltaCounter — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
7. AUTOSAR FO Security Overview R24-11 — SecOC MAC + freshness — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
8. ISO/SAE 21434:2021 — Cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UNECE UN R156 — [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
9. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
10. MDPI Vehicles 2021 4WS/ESC/TVD and Mechatronics 2019 over-actuation study — rear angle +/-2.9° to +/-5° and rate envelopes *(illustrative)* — [mdpi.com](https://www.mdpi.com/1996-1073/14/19/6306), [doi.org](https://doi.org/10.1016/j.mechatronics.2019.02.006) — accessed 2026-12-26.
11. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web-evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, `HAZ-RWS-001/002`, rated actuator rotation speed ("20% maximum" patent wording vs "20 deg/s" web-evidence reading) and exact FDTI/FRTI allocation inside the 113 ms combined threshold are *(illustrative)* / *(assumption)* pending joint ESP + RWS HIL measurement.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, angle-limit table values, yaw-rate bounds (< 5 / < 3 deg/s), dual-channel divergence threshold, evasive decay constant and power/memory figures are *(illustrative)* / *(assumption)*.
- Mechanical return-to-neutral behaviour under loss of electrical power, UN R79 Annex 4 warning lamp policy and `VAR-CVAN-001` neutral-only coding require D2 domain owner and rear-axle supplier integration agreement.

