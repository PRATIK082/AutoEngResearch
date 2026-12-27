# ECU-CH-ARS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ars.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ars.md).

# ECU-CH-ARS — Active Roll Stabilization Controller: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-ARS` — Active Roll Stabilization Controller (input `WEB-B`) · **Domain SWC ancestors:** `SWC-CH-ARS-ROLL`, `SWC-CH-ARS-TORQ`, `SWC-CH-ARS-DIAG`  
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, 48 V actuator dyno and UN R79 ASE sign-off *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) · [D2 architecture engineering detail](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII with no HTML line-break tags; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-ARS` is the rear-axle active roll stabilisation function hosted in `ZCU-RR`, executing anti-roll torque commands that are strictly bounded by the `ECU-CH-VDC` stability envelope. Production active chassis is organised around a central chassis platform coordinator plus axle-local 48 V actuator controllers, not four independent ZCU-hosted roll boxes: a public NHTSA technical service bulletin describes control signals sent every **5 ms**, one axle suspension stabilisation control module per axle, a **48 V** brushless motor peaking around **2.0 kW** briefly, **12 V Terminal 30** for networking plus **48 V Terminal 40** for the power path ([NHTSA TSB MC-10172997-0001](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26; [web-evidence §1.4](../web-evidence/02-chassis-braking-dynamics.md)). Public production data cited in the D2 web-evidence gives electromechanical active roll torque up to **1,200 Nm** (split stabiliser halves with three-stage planetary gearbox and few ms sensor-to-motor latency) and **1,400 Nm** for an electromechanical roll-control family, with +/-30° rotation, 4,500 Nm/s adjustment speed and > 1.5 kW peak per axle on 48 V ([web-evidence §1.4 and §3](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26).

**Working concept in one sentence:** sense roll rate, lateral acceleration and actuator angle -> estimate body roll and roll moment -> clip requested anti-roll torque to the `ECU-CH-VDC` stability envelope and 48 V/thermal budget -> drive the split rear anti-roll actuator at 5 ms -> monitor torque/angle feedback and ZCU heartbeat -> command passive-safe zero torque with passive anti-roll bar retained on any fault.

Safety classification is **ASIL-B *(illustrative, HARA pending)*** in the canonical catalogue, but D2 reality gap **G6** explicitly flags that a 48 V actuator delivering up to 1,400 Nm is subject to UN R79 Annex 4 ASE failure conditions (100 m radius at 80 km/h) and unintended roll torque can create yaw/loss-of-control; therefore the ASIL-B assignment must be re-derived by OEM HARA and is never treated as settled. FTTI is **hazard-derived** from roll-to-yaw coupling and actuator torque slew (G-11), not a blanket 50 ms budget.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-ARS` — Active Roll Stabilization Controller | Master catalogue §3 `WEB-B` |
| Host | `ZCU-RR` axle-local rear controller receiving 5 ms commands from the central chassis platform / `ECU-CH-VDC`; 12 V Terminal 30 logic and 48 V Terminal 40 actuator power path ([NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26) | Master catalogue §3; D2 `G2`; [web-evidence G6/G13](../web-evidence/02-chassis-braking-dynamics.md) |
| SoC class | S32K3-class 32-bit safety MCU with lockstep core, MPU, resolver/angle-sense interfaces and HSM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS with timing protection and MPU partition, COM/CAN FD, E2E Profile 5 (roll/torque status) and Profile 4 (VDC envelope command), Dem/Dcm, FiM, NvM, WdgM, Csm/SecOC | Protocol §2; [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | ASIL-B *(illustrative pending OEM HARA; G6 flags possible elevation to ASIL-C/D given up to 1,400 Nm)*; passive-safe zero torque on loss of authority command | [UN R79 Annex 4](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| FTTI / cycle | **Hazard-derived** from roll-to-yaw perturbation and actuator torque slew *(illustrative budget to be proven by HARA/HIL, not blanket 50 ms)*; **5 ms control cycle** and "a few ms" sensor-to-motor latency sourced from [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) and [web-evidence §1.4](../web-evidence/02-chassis-braking-dynamics.md) | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26 |
| Power envelope | 12 V Terminal 30 logic supply (9–16 V full performance *(assumption)*, cold-crank dip to 6 V *(illustrative)*); 48 V Terminal 40 actuator power net, motor peak around **2.0 kW** briefly and **> 1.5 kW peak per axle** cited in public data; independent eFuse such that one trip cannot disable safety-island braking or steering | [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), [web-evidence §1.4 and G13](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; -40 to +85 C operating ambient; 48 V inverter/gearbox thermal derate above 105 C board temperature *(illustrative)*; passive anti-roll bar always available | `REQ-CH-ENV-004` |
| Compute / memory budget | ~12–18 % CPU at 5 ms control cycle, 256–512 KB Flash, 64–128 KB RAM, 16 KB NvM envelope/torque calibration *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-PSUV-001` (premium SDV/ADS): full 48 V electromechanical rear active roll with `ECU-CH-VDC` envelope and SOTIF ODD gating; `VAR-CEV-001`: 12 V hydraulic/vane variant with reduced torque *(assumption)*; `VAR-CVAN-001`: passive rear anti-roll bar only via signed variant coding *(assumption)* | `REQ-CH-VAR-001..004`; [web-evidence G1/G6](../web-evidence/02-chassis-braking-dynamics.md) |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-ARS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | Not binding at current *(illustrative)* ASIL-B, but HARA may elevate | If HARA elevates to ASIL-C/D, reparent authority gate to `SAFETY-ISLAND` `ECU-CH-VDC` and add MPU evidence |
| `G2` | Regional rear I/O, 48 V local power switching, axle-local actuator | **PASS — hosting gate** | Host in `ZCU-RR` with local 48 V inverter and axle sensor I/O |
| `G3` | Cross-zone fusion, optimisation, ADAS planning | **PASS — authority gate** | Central chassis platform / `ECU-CH-VDC` computes roll/torque envelope; ARS executes |
| `G4` | Safety redundancy / variant portability | Conditional | MPU-backed isolation from QM zonal tasks, 12 V/48 V supply FMEA and passive-safe torque zero |
| `G5` | Certified legacy algorithm reuse | Conditional | May integrate with `ASUS`/`SCM`/`CDC` in one suspension controller while preserving `ECU-CH-ARS` IDs |

```mermaid
flowchart TD
  START["Candidate function ARS rear active roll"] --> G1{"G1 ASIL D and sub 20 ms loop"}
  G1 -->|"YES"| ISLAND["Move safety gate to SAFETY ISLAND VDC"]
  G1 -->|"NO ASSUMED ASIL B"| G2{"G2 rear regional I O and 48 V"}
  G2 -->|"YES"| ZRR["Host in ZCU RR"]
  G2 -->|"NO"| EDGE["Dedicated axle ECU"]
  ZRR --> G3{"G3 central chassis envelope"}
  EDGE --> G3
  G3 -->|"YES"| ENVEL["VDC clips envelope 5 ms command"]
  G3 -->|"NO"| LOCAL["Local roll law only"]
  ENVEL --> G4{"G4 MPU isolation and 12 V 48 V FMEA"}
  LOCAL --> G4
  G4 -->|"YES"| SAFE["ZCU RR isolated partition plus passive safe zero torque"]
  G4 -->|"NO"| REP["Reparent or add hardware isolation"]
  SAFE --> G5{"G5 chassis controller integration"}
  REP --> G5
  G5 -->|"YES"| MERGE["Merge with ASUS SCM CDC keeping ARS IDs"]
  G5 -->|"NO"| KEEP["Keep ECU CH ARS in ZCU RR"]
```

```mermaid
flowchart LR
  subgraph INP["Vehicle motion and authority"]
    VDC["ECU CH VDC envelope and 5 ms torque request"]
    IMU["Roll rate and lateral accel"]
    SUS["Corner ride height and body roll"]
    PWR["12 V Terminal 30 and 48 V Terminal 40"]
  end
  subgraph ECU["ECU CH ARS ZCU RR axle controller"]
    ROLL["SWC CH ARS ROLL roll estimator"]
    TORQ["SWC CH ARS TORQ envelope clipping torque allocator"]
    ACT["SWC CH ARS ACT inverter and passive safe driver"]
    DIAG["SWC CH ARS DIAG E2E diagnostics and calibration"]
    RTE["AUTOSAR CP RTE MPU and E2E Transformer"]
  end
  subgraph ACTUATOR["Rear anti roll actuator"]
    MTR["48 V brushless motor and gearbox"]
    BAR["Split rear stabiliser halves and passive bar"]
    FB["Actuator angle and phase current"]
  end
  VDC -->|"CAN FD E2E P04"| DIAG
  IMU -->|"E2E P04"| DIAG
  SUS -->|"E2E P05"| DIAG
  PWR --> ACT
  DIAG --> RTE
  RTE --> ROLL
  RTE --> TORQ
  RTE --> DIAG
  ROLL -->|"Estimated roll angle and rate"| TORQ
  TORQ -->|"Clipped torque command"| ACT
  DIAG -->|"VDC envelope and heartbeat"| TORQ
  ACT -->|"Guarded 48 V phase duty"| MTR
  MTR --> BAR
  FB --> ACT
  FB --> ROLL
  ACT -->|"Torque actual and health"| DIAG
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-ARS-001` | Roll attenuation in cornering | Driver + road | Lateral acceleration and roll rate above deadband, VDC envelope valid | 5 ms roll estimate -> torque request clipped to VDC envelope -> 48 V motor applies counter-roll moment -> feedback closes torque loop | ASIL-B *(illustrative, HARA pending)* | `UC-CH-009`, `REQ-CH-FUN-007`, `ECU-CH-ARS`, `ECU-CH-VDC` |
| `UC-ARS-002` | Split-mu / asymmetric load roll control | Driver + road | Uneven road or split-mu manoeuvre with yaw/roll coupling | VDC bounds anti-roll torque so roll correction does not add destabilising yaw moment; torque slew limited | ASIL-B *(illustrative)* | `UC-CH-002`, `UC-CH-009`, `ECU-CH-ARS`, `ECU-CH-VDC` |
| `UC-ARS-003` | Comfort / dynamics mode arbitration | Driver | Drive mode selection | Torque gain map selected from signed variant coding within VDC envelope; comfort mode reduces roll torque authority | QM / ASIL-B *(assumption)* | `REQ-CH-VAR-001..004`, `ECU-CH-ARS` |
| `UC-ARS-004` | Passive-safe on authority loss or actuator fault | Driver / workshop | ZCU heartbeat loss, VDC envelope E2E failure, 48 V undervoltage, inverter over-current or gearbox jam | Clear dual-inverted inverter enable, command zero anti-roll torque, passive stabiliser bar retained, warn driver and latch DTC | ASIL-B *(illustrative)* | `UC-CH-012`, `REQ-CH-DIA-001..003`, `ECU-CH-ARS` |
| `UC-ARS-005` | ADS/MRM roll-stability request gating | `ECU-CH-CA` / `ECU-CH-VDC` | `VAR-PSUV-001`, ODD valid | SecOC + SOTIF confidence gate -> ARS torque within envelope; cancel on confidence loss while passive bar remains | ASIL-B + SOTIF *(assumption)* | `UC-CH-005`, `REQ-CH-SAF-004`, `ECU-CH-ARS` |

```mermaid
flowchart TD
  REQ["5 ms VDC roll torque request"] --> E2E{"E2E CRC counter and heartbeat OK"}
  E2E -->|"NO"| SAFE["Passive safe: zero anti roll torque passive bar retained"]
  E2E -->|"YES"| ROLL["Estimate body roll from roll rate and lateral accel"]
  ROLL --> CLIP["Clip torque to VDC envelope and 48 V thermal budget"]
  CLIP --> PLAUS{"Actuator angle current and 48 V plausible"}
  PLAUS -->|"NO"| SAFE
  PLAUS -->|"YES"| DRIVE["Guarded 48 V inverter drive"]
  DRIVE --> VER{"Achieved torque and roll response plausible"}
  VER -->|"NO"| SAFE
  VER -->|"YES"| DONE["Publish torque actual health and freeze frame"]
  SAFE --> WARN["Yellow chassis warning and Dem DTC"]
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> PASSIVE_SAFE: Boot self test or 48 V rail check fail
  INIT --> STANDBY: MPU FFI and roll sensor self test pass
  STANDBY --> ROLL_ACTIVE: Valid 5 ms VDC envelope and torque request
  STANDBY --> DERATING: Thermal or 48 V budget limit
  ROLL_ACTIVE --> EVASIVE_CLIP: Torque clipped by VDC envelope
  EVASIVE_CLIP --> ROLL_ACTIVE: Request back within envelope
  ROLL_ACTIVE --> DERATING: Thermal or 48 V budget limit
  ROLL_ACTIVE --> PASSIVE_SAFE: Heartbeat loss E2E fault or actuator fault
  DERATING --> ROLL_ACTIVE: Budget restored
  DERATING --> PASSIVE_SAFE: Derate reaches zero torque
  PASSIVE_SAFE --> STANDBY: Fault cleared and authenticated self test pass
  PASSIVE_SAFE --> SERVICE: Persistent fault across ignition cycle
  SERVICE --> INIT: Authenticated service reset
```

---

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-FUN-001` | SYS.1 / SWE.1 | Execute 5 ms rear anti-roll torque commands strictly within the `ECU-CH-VDC` stability envelope | `UC-CH-009`; [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) | ASIL-B / P0 *(illustrative pending HARA)* | `REQ-CH-FUN-007`, `UC-CH-009` | `ATP-ARS-001` roll track; `STP-ARS-001` HIL | `UC-ARS-001`, `UC-ARS-002` |
| `REQ-ARS-FUN-002` | SWE.1 / SWE.3 | Estimate body roll angle and roll rate from roll-rate sensor, lateral acceleration and corner ride height with plausibility supervision | `REQ-CH-FUN-007` | ASIL-B / P1 *(illustrative)* | `REQ-CH-FUN-007` | `UTP-ARS-ROLL-001`, `ITP-ARS-001` | `UC-ARS-001` |
| `REQ-ARS-FUN-003` | SWE.1 / SWE.3 | Convert clipped torque request into dual split-bar actuator angle/current targets with bounded torque slew and end-stop protection | Public active-roll torque up to 1,200/1,400 Nm and +/-30° / 4,500 Nm/s *(web-evidence §1.4)* | ASIL-B / P0 *(illustrative)* | `REQ-CH-FUN-007`, `REQ-CH-IF-005` | `ATP-ARS-002` actuator dyno; `UTP-ARS-TORQ-001` | `UC-ARS-001`, `UC-ARS-003` |
| `REQ-ARS-FUN-004` | SYS.2 / SWE.1 | Command passive-safe zero anti-roll torque on loss of VDC authority command, FFI violation, 48 V undervoltage or actuator fault while retaining the passive stabiliser bar | [UN R79 Annex 4](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-FUN-007`, `REQ-CH-SAF-005` | `STP-ARS-003` fault injection; `ATP-ARS-003` ASE track | `UC-ARS-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-PERF-001` | SYS.2 / SWE.2 | Run roll estimation and torque control on a **5 ms cycle** sourced from production active chassis control signalling, with bounded jitter and few ms sensor-to-motor latency | [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf); [web-evidence §1.4](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P0 *(illustrative ASIL)* | `REQ-CH-PERF-003` | `ITP-ARS-002` timing trace | `UC-ARS-001`, `UC-ARS-004` |
| `REQ-ARS-PERF-002` | SYS.1 / SYS.2 | Derive anti-roll FTTI from roll-to-yaw coupling and actuator torque slew *(hazard-derived, not blanket 50 ms)*; bound FDTI/FRTI with HIL and vehicle test | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-SAF-001` | `STP-ARS-003` fault-injection timing | `UC-ARS-004` |
| `REQ-ARS-PERF-003` | SYS.1 | Satisfy UN R79 Annex 4 ASE failure condition at 100 m radius / 80 km/h for M1/N1: no sudden significant change in vehicle behaviour and required warnings | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng); [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P0 *(illustrative pending HARA)* | `REQ-CH-FUN-007` | `ATP-ARS-003` ASE track test | `UC-ARS-004` |
| `REQ-ARS-PERF-004` | SYS.2 | Support production-class torque authority up to 1,200–1,400 Nm and brief 48 V motor power around 2.0 kW *(public data, variant dependent)* without exceeding VDC envelope | [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf); [web-evidence §1.4 and §3](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P1 *(illustrative)* | `REQ-CH-FUN-007` | `ATP-ARS-002` dyno power/torque sweep | `UC-ARS-001` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-SAF-001` | SYS.1 / HAZ | `HAZ-ARS-001` unintended anti-roll torque causes yaw perturbation / loss of control; `HAZ-ARS-002` loss of roll authority produces excessive body roll; **HARA elevation above ASIL-B is open (G6)** | [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-FUN-007`, `REQ-CH-SAF-001` | `ATP-ARS-SYS1-001`, `STP-ARS-003` | `UC-ARS-004` |
| `REQ-ARS-SAF-002` | SYS.2 / HWE | Demonstrate MPU-backed coexistence with QM `ZCU-RR` tasks (`TPMS`, `CAMB`) and 12 V/48 V supply FFA/FFI; otherwise inherit highest ASIL on the ZCU | [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-SAF-005`, `G4` | `STP-ARS-004` MPU/WCET/FFI proof | `UC-ARS-004` |
| `REQ-ARS-SAF-003` | SWE.1 / SWE.3 | Dual-inverted inverter-enable storage, VDC envelope range check, actuator angle/current plausibility and E2E verdict gate before any 48 V phase duty | Defensive SSR pattern | ASIL-B / P0 *(illustrative)* | `REQ-CH-FUN-007`, `SWE-CH-001` | `UTP-ARS-ACT-001`, `ITP-ARS-003` | `UC-ARS-004` |
| `REQ-ARS-SAF-004` | SYS.2 | Safe state = zero commanded anti-roll torque, passive stabiliser bar mechanically retained, yellow chassis warning; never apply full torque on loss of VDC heartbeat | [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P0 *(illustrative)* | `REQ-CH-FUN-007`, `REQ-CH-SAF-005` | `STP-ARS-003` heartbeat loss | `UC-ARS-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-SEC-001` | SYS.2 / HWE | HSM-rooted secure boot with signed A/B rollback-protected images on `ZCU-RR` ASIL-B partition before enabling 48 V inverter | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-B / SEC-P0 | `REQ-CH-SEC-001` | `STP-ARS-006` tampered image test | `UC-ARS-004` |
| `REQ-ARS-SEC-002` | SWE.2 | Protect VDC torque envelope and ADS roll requests with AUTOSAR E2E P04/P05 and SecOC MAC + freshness at gateway; authenticate Ethernet chassis status with MACsec | [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26 | ASIL-B / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-SEC-003` | `ITP-ARS-005` replay/forgery injection | `UC-ARS-005` |
| `REQ-ARS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` torque-map calibration and `0x31` actuator sweep unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is at standstill *(assumption)* | `REQ-CH-SEC-004`; ISO 14229-1:2026 `0x27` vs `0x29` | ASIL-B / SEC-P1 | `REQ-CH-SEC-004` | `ITP-ARS-006` negative-response test | `UC-ARS-004` |
| `REQ-ARS-SEC-004` | SYS.2 | Block OTA activation while `ARS_ACTIVE` or `MRM` is active; log security events to `ECU-SY-EDR` / IDS | [UN R156 01 series](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-B / SEC-P1 | `REQ-CH-SEC-003` | `ATP-ARS-004` OTA inhibition | `UC-ARS-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 | `REQ-CH-DIA-001`; ISO 14229-1:2026 `0x27` + `0x29` | ASIL-B / P1 | `REQ-CH-DIA-001` | `ITP-ARS-006` UDS conformance | `UC-ARS-004` |
| `REQ-ARS-DIA-002` | SWE.1 | Latch DTC + freeze frame for roll-rate sensor drift, vane/motor pressure or current fault, actuator angle out of range, torque beyond VDC envelope, 48 V undervoltage, E2E/SecOC loss and heartbeat timeout; drive yellow chassis warning | `REQ-CH-DIA-002`; D2 `C1C00` / `U0121` *(illustrative)* | ASIL-B / P0 *(illustrative)* | `REQ-CH-DIA-002` | `STP-ARS-003` fault injection | `UC-ARS-004` |
| `REQ-ARS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for actuator neutral learn, roll-rate offset learn and torque-sweep check only under authenticated standstill safing | `REQ-CH-DIA-003` | ASIL-B / P1 | `REQ-CH-DIA-003` | `ITP-ARS-007` routine abort on motion | `UC-ARS-004` |
| `REQ-ARS-DIA-004` | SYS.2 | Report RXSWIN, part-number and torque-envelope calibration-signature DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified chassis software | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-B / P1 | `REQ-CH-DIA-005` | `ATP-ARS-004` RXSWIN check | `UC-ARS-004` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, configure reduced-torque 12 V hydraulic/vane ARS variant *(assumption)* with `ECU-CH-VDC` torque-vectored yaw coordination | `REQ-CH-VAR-001` | ASIL-B / P1 *(illustrative)* | `REQ-CH-VAR-001` | `ATP-ARS-005` BEV roll/yaw coordination | `UC-ARS-001` |
| `REQ-ARS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable full 48 V electromechanical rear roll authority with SOTIF ODD supervision of ADS/MRM roll requests | `REQ-CH-VAR-002`, [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-VAR-002` | `STP-ARS-007` SOTIF trigger injection | `UC-ARS-005` |
| `REQ-ARS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure passive rear anti-roll bar only via signed variant coding *(assumption)* | `REQ-CH-VAR-003` | QM / P2 *(assumption)* | `REQ-CH-VAR-003` | `ATP-ARS-006` variant regression | `UC-ARS-004` |
| `REQ-ARS-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so integration with `ASUS`/`SCM`/`CDC` in a chassis controller never drops `ECU-CH-ARS` safety goals, DTCs or `Implements` traces | `REQ-CH-VAR-004`, [web-evidence G1](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P0 | `REQ-CH-VAR-004` | `ITP-ARS-008` variant-matrix audit | `UC-ARS-004` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-IF-001` | SYS.2 / SWE.2 | Protect ARS CAN FD PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 (CRC-32P4, 16-bit counter, length, 32-bit Data ID), little-endian byte order and explicit MaxDeltaCounter | [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-B / P0 | `REQ-CH-IF-001`, `REQ-CH-IF-005` | `ITP-ARS-005` CRC/counter injection | `UC-ARS-001`, `UC-ARS-005` |
| `REQ-ARS-IF-002` | SWE.1 | Accept `CH_VDC_ARS_TorqueLim` (Nm) and `CH_ARS_TorqueReq` (Nm) at 5 ms only with valid E2E (+ SecOC for ADS paths) and heartbeat <= 20 ms *(illustrative)*; on timeout command zero torque while keeping passive bar | `REQ-CH-IF-005`; [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) | ASIL-B / P0 | `REQ-CH-IF-005` | `STP-ARS-003` heartbeat loss | `UC-ARS-004` |
| `REQ-ARS-IF-003` | SWE.2 | Publish `CH_ARS_RollRate` (deg/s), `CH_ARS_TorqueCmd` (Nm), `CH_ARS_TorqueAct` (Nm), `CH_ARS_PressAct` (bar) and `CH_ARS_Health` (bitfield) with explicit units, integer scaling and timeout supervision | D2 §6 `ECU-CH-ARS` signal list | ASIL-B / P0 | `REQ-CH-IF-005`, D2 §6 | `ITP-ARS-002` signal matrix check | `UC-ARS-001`, `UC-ARS-004` |
| `REQ-ARS-IF-004` | HWE / SWE.1 | Separate 12 V Terminal 30 logic and 48 V Terminal 40 power supervision; a 48 V undervoltage or DC/DC fault shall command zero torque without resetting the 12 V communication and warning path | [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf); [web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P0 | `REQ-CH-ENV-002`, `REQ-CH-ENV-003` | `STP-ARS-008` supply fault injection | `UC-ARS-004` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot cause unintended 48 V anti-roll torque or loss of roll-rate sensing | `REQ-CH-ENV-001`; [UN R10 family](https://unece.org/transport/vehicle-regulations) | ASIL-B / P0 | `REQ-CH-ENV-001` | `STP-ARS-009` EMC chamber | `UC-ARS-004` |
| `REQ-ARS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start on 12 V logic without unintended actuator motion or calibration loss | `REQ-CH-ENV-002` | ASIL-B / P0 | `REQ-CH-ENV-002` | `STP-ARS-010` supply transient bench | `UC-ARS-004` |
| `REQ-ARS-ENV-003` | SYS.2 / HWE | Perform 12 V / 48 V supply FMEA and common-cause eFuse analysis across `PWR-LV-CRITICAL`, `ZCU-RR` and 48 V DC/DC so one trip cannot affect both ARS passive-safe state and safety-island braking/steering | [web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | ASIL-B / P0 | `REQ-CH-ENV-003`, `HWE-CH-003` | `STP-ARS-004` supply FMEA + injection | `UC-ARS-004` |
| `REQ-ARS-ENV-004` | HWE / SWE.1 | Thermally derate 48 V inverter above 105 C board temperature *(illustrative)* while prioritising braking and steering over roll comfort; derate shall drive torque toward zero, never beyond VDC envelope | `REQ-CH-ENV-004` | ASIL-B / P0 | `REQ-CH-ENV-004` | `ATP-ARS-007` thermal soak | `UC-ARS-001`, `UC-ARS-004` |

---

## 4. V-Model Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-ARS-*` has an `ATP-ARS-*` acceptance criterion at SYS.1; every `SYS-ARS-*` / `HAZ-ARS-*` has an `STP-ARS-*` system or fault-injection test; every `ARCH-ARS-*` has an `ITP-ARS-*` target-bus integration test; every `MOD-ARS-*` has a `UTP-ARS-*` unit test. All gates are *target* `**Status**: Approved` pending OEM HARA (including possible ASIL elevation), HIL and UN R79 ASE sign-off *(assumption)*.

**Implements**: `REQ-CH-FUN-007`, `REQ-CH-FUN-006`, `REQ-CH-SAF-005`, `REQ-CH-DIA-001..003`, `REQ-CH-VAR-001..004`, `REQ-CH-IF-001..005`, `REQ-CH-ENV-001..004` at their respective ASPICE 4.1 / ISO 26262 levels.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | Objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder requirements | `DOM-ARS-001` | `ATP-ARS-DOM-001` | UN R79 Annex 4 ASE, 5 ms chassis command, 48 V/12 V governance, UN R155/R156 | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; HARA and Hazards `HAZ-ARS-001/002` | `REQ-ARS-SYS1-001` | `ATP-ARS-SYS1-001` | Roll attenuation within VDC envelope, 100 m / 80 km/h ASE, no unintended yaw | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, hazard-derived FTTI, safe state, FFI | `SYS-ARS-002` | `STP-ARS-SYS2-001` | `ZCU-RR` partition, 5 ms cycle, hazard-derived FTTI, passive-safe zero torque | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms | `HWE-ARS-001` | `STP-ARS-HWE-001` | 48 V inverter current/angle feedback, MPU, lockstep, 12 V/48 V rail separation, UN R10 / LV 124 | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-ARS-SWE1-001` | `ITP-ARS-SWE1-001` | Roll estimator, envelope clipping, E2E/SecOC, Dem and passive-safe behaviour | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB | `ARCH-ARS-002` | `ITP-ARS-SWE2-001` | 4-SWC partitioning, 5 ms scheduling, MPU memory map, RTE/VFB ports | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-ARS-003` | `UTP-ARS-SWE3-001` | Runnables, roll observer, torque clipping state machine, dual-inverted enable | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-ARS-CODE-004` | `UTP-ARS-SWE4-001` | MISRA C:2025 / CERT C, static allocation, guarded 48 V inverter enable | **Status**: Approved *(target)* |

```mermaid
flowchart LR
  DOM["DOM REQ ARS DOM 001"] -->|"ATP ARS DOM 001"| S1["SYS 1 REQ ARS SYS1 001"]
  S1 -->|"ATP ARS SYS1 001"| S2["SYS 2 SYS ARS 002"]
  S2 -->|"STP ARS SYS2 001"| HW["HWE HWE ARS 001"]
  HW -->|"STP ARS HWE 001"| SW1["SWE 1 REQ ARS SWE1 001"]
  SW1 -->|"ITP ARS SWE1 001"| SW2["SWE 2 ARCH ARS 002"]
  SW2 -->|"ITP ARS SWE2 001"| SW3["SWE 3 MOD ARS 003"]
  SW3 -->|"UTP ARS SWE3 001"| SW4["SWE 4 MOD ARS CODE 004"]
  SW4 -->|"UTP ARS SWE4 001"| REL["Release gate and trace closure"]
```

### 4.1 Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-ARS-001` | Attenuate body roll strictly within `ECU-CH-VDC` stability envelope and UN R79 ASE failure envelope | `REQ-CH-FUN-007`, `REQ-CH-FUN-006` | `ATP-ARS-SYS1-001` |
| `SYS.2` | `SYS2-ARS-001` | Allocate roll estimation to `SWC-CH-ARS-ROLL`, envelope torque clipping to `SWC-CH-ARS-TORQ`, 48 V drive to `SWC-CH-ARS-ACT` | `REQ-CH-FUN-007` | `STP-ARS-SYS2-001` |
| `SWE.1` | `SWE1-ARS-001` | Estimate roll angle from roll-rate integration and lateral acceleration with sensor plausibility | `REQ-ARS-FUN-002` | `ITP-ARS-SWE1-001` |
| `SWE.3` | `SWE3-ARS-001` | Torque envelope clip, slew limiter, split-bar angle allocator and 48 V current/temperature derate | `REQ-ARS-FUN-003` | `UTP-ARS-TORQ-001` |
| `SWE.4` | `SWE4-ARS-001` | Fixed-point bounded interpolation, static const envelope tables, dual-inverted inverter-enable word | `REQ-ARS-SAF-003` | `UTP-ARS-SWE4-001` |

### 4.2 Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-ARS-SAF-001` | `HAZ-ARS-001` unintended anti-roll torque; `HAZ-ARS-002` loss of roll authority; HARA elevation open (G6) | ASIL-B / hazard-derived *(illustrative)* | `REQ-ARS-SAF-001` | `ATP-ARS-SYS1-001`, `STP-ARS-003` |
| `SYS.2` | `SYS2-ARS-SAF-001` | TSR: VDC envelope gate, MPU FFI evidence, 12 V/48 V supply separation, passive-safe zero torque | ASIL-B / hazard-derived | `REQ-ARS-SAF-002`, `REQ-ARS-SAF-004` | `STP-ARS-003`, `STP-ARS-004` |
| `SWE.1` | `SWE1-ARS-SAF-001` | SSR: E2E P04/P05 + SecOC, roll-rate plausibility, 48 V undervoltage and torque range check before enable | ASIL-B / 5 ms *(illustrative)* | `REQ-ARS-SAF-003` | `ITP-ARS-003` |
| `SWE.3` | `SWE3-ARS-SAF-001` | Dual-inverted `enable` / `enable_inv`, independent monitor task, Dem event and passive-safe torque zero | ASIL-B / 5 ms *(illustrative)* | `MOD-ARS-003` | `UTP-ARS-ACT-001` |
| `SWE.4` | `SWE4-ARS-SAF-001` | Guarded drive: `if ((enable == MAGIC) && (enable_inv == INVERSE) && E2E_OK && VDC_OK && PWR48_OK)` | ASIL-B | `REQ-ARS-SAF-003` | `UTP-ARS-SWE4-001` |

### 4.3 Non-Functional / Interface Chain

| Level | ID | Timing / interface / resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-ARS-NFR-001` | 5 ms control cycle, few ms sensor-to-motor latency, UN R79 ASE 100 m / 80 km/h | `REQ-ARS-PERF-001`, `REQ-ARS-PERF-003` | `ITP-ARS-002`, `ATP-ARS-003` |
| `SYS.2` | `SYS2-ARS-IF-001` | CAN FD E2E P04/P05 + SecOC, 12 V Terminal 30 / 48 V Terminal 40 supervision, MPU FFI | `REQ-ARS-IF-001`, `REQ-ARS-IF-004` | `STP-ARS-004`, `ITP-ARS-005` |
| `SWE.1` | `SWE1-ARS-NFR-001` | 5 ms task, 12–18 % CPU *(illustrative)*, bounded jitter under ZCU load | `REQ-ARS-PERF-001` | `ITP-ARS-002` |
| `SWE.3` | `SWE3-ARS-IF-001` | RTE/VFB scaling, SI units, little-endian byte order, timeout and E2E verdict per PDU | `REQ-ARS-IF-003` | `UTP-ARS-DIAG-001` |
| `SWE.4` | `SWE4-ARS-NFR-001` | No heap, const envelope/limit tables, bounded CRC/interpolation loops | `REQ-ARS-IF-001` | `UTP-ARS-SWE4-001` |

### 4.4 Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| `DOM` | `DOM-ARS-001` | UN R79 Annex 4 ASE, ISO 26262 HARA, 5 ms central chassis command and UN R155/R156 | `REQ-CH-FUN-007`, `REQ-CH-FUN-006` | `ATP-ARS-DOM-001` |
| `SYS.1` | `SYS1-ARS-HW-001` | `ZCU-RR` axle-local rear controller with 48 V inverter and passive anti-roll bar retained | `G2`, `G3`, `ECU-CH-ARS` | `ATP-ARS-SYS1-001` |
| `SYS.2` | `SYS2-ARS-HW-001` | HW/SW allocation: 48 V motor/inverter, angle/current sense, roll-rate IMU, MPU, lockstep, HSM, eFuses | `REQ-ARS-SAF-002`, `REQ-ARS-ENV-003` | `STP-ARS-HWE-001` |
| `HWE.1` | `HWE1-ARS-001` | Roll-rate sensor and actuator angle/phase current interfaces with open/short detection | `REQ-ARS-IF-003` | `STP-ARS-003` |
| `HWE.2` | `HWE2-ARS-001` | 48 V Terminal 40 power stage, 12 V Terminal 30 logic, MPU, lockstep, watchdog and eFuse isolation | `REQ-ARS-SAF-002`, `REQ-ARS-ENV-002` | `STP-ARS-004`, `STP-ARS-010` |
| `HWE.3` | `HWE3-ARS-001` | UN R10 EMC layout, thermal derate and passive bar mechanical retention | `REQ-ARS-ENV-001`, `REQ-ARS-ENV-004` | `STP-ARS-009`, `ATP-ARS-007` |

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture in `ZCU-RR`: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (48 V inverter, roll-rate IMU, actuator angle/current drivers) -> MCAL with MPU and timing protection.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP ZCU RR Application Layer"]
    ROLL["SWC CH ARS ROLL roll state estimation"]
    TORQ["SWC CH ARS TORQ envelope clipping torque allocator"]
    ACT["SWC CH ARS ACT 48 V inverter and passive safe gate"]
    DIAG["SWC CH ARS DIAG E2E diagnostics and calibration"]
  end
  subgraph RTE["RTE and VFB with MPU FFI"]
    E2ET["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM envelope maps and signed variant coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    INVD["48 V inverter and current driver"]
    ROLLD["Roll rate IMU and actuator angle driver"]
    CANFD["CAN FD driver"]
  end
  DIAG <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> ROLL
  VFB <--> TORQ
  VFB <--> ACT
  VFB <--> DIAG
  ROLL -->|"roll angle and rate"| TORQ
  DIAG -->|"VDC envelope and heartbeat"| TORQ
  TORQ -->|"raw torque duty"| ACT
  ROLLD --> ROLL
  ROLLD --> ACT
  INVD --> ACT
  CANFD --> DIAG
  DEM <--> ACT
  DEM <--> DIAG
  DCM <--> DIAG
  NVM <--> TORQ
  NVM <--> DIAG
  WDG --> ACT
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-ARS-ROLL` | Roll-rate/lateral-accel fusion, body roll angle observer and sensor plausibility | `SWC-CH-ARS-ROLL` | ASIL-B *(illustrative)* | `Task_ArsRoll` 5 ms | 0.6 ms |
| `SWC-CH-ARS-TORQ` | VDC envelope clipping, torque slew limit, split-bar angle allocator and derate | `SWC-CH-ARS-TORQ` | ASIL-B *(illustrative)* | `Task_ArsTorq` 5 ms | 0.9 ms |
| `SWC-CH-ARS-ACT` | 48 V inverter drive, phase current/angle feedback, dual-inverted enable and passive-safe gate | Derived from `SWE-CH-001/003` | ASIL-B *(illustrative)* | `Task_ArsAct` 5 ms on monitor core | 0.8 ms |
| `SWC-CH-ARS-DIAG` | E2E/SecOC, UDS/DoIP, Dem events, signed calibration and variant coding | `SWC-CH-ARS-DIAG` | ASIL-B / SEC *(illustrative)* | `Task_Dia` 10 ms + event UDS | 0.5 ms |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-CH-ARS-ROLL` — Body Roll State Estimation

**Purpose:** fuse roll-rate gyro, lateral acceleration and corner ride-height inputs into a bounded body roll angle and roll-rate estimate with offset/drift supervision. **Implements**: `REQ-ARS-FUN-002`, `REQ-ARS-IF-003`.

```mermaid
flowchart LR
  GYRO["Roll rate gyro E2E P04"] --> COMP["Offset compensation and integration"]
  AY["Lateral acceleration"] --> MODEL["Quasi static roll model"]
  HEIGHT["Corner ride height"] --> MODEL
  COMP --> FUSE["Fused roll angle and roll rate"]
  MODEL --> FUSE
  FUSE --> PLAUS{"Gyro vs model residual OK"}
  PLAUS -->|"YES"| OUT["Port CH_ARS_RollRate and CH_ARS_RollEst"]
  PLAUS -->|"NO"| DEG["Degraded flag and zero torque request"]
```

```mermaid
flowchart TD
  START["5 ms roll estimation runnable"] --> E2E{"Roll rate and lateral accel E2E OK"}
  E2E -->|"NO"| SAFE["Fail safe: roll estimate invalid, zero torque request, Dem C1C00"]
  E2E -->|"YES"| OFFSET{"Gyro offset within learned bound"}
  OFFSET -->|"NO"| SAFE
  OFFSET -->|"YES"| RES{"Gyro integrated roll vs quasi static model residual OK"}
  RES -->|"NO"| SAFE
  RES -->|"YES"| PUB["Publish roll angle roll rate and validity to TORQ"]
  SAFE --> OUT["Degraded state to TORQ and DEM"]
  PUB --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant IMU as Roll rate and lateral accel sensor
  participant DIAG as SWC CH ARS DIAG
  participant ROLL as SWC CH ARS ROLL
  participant TORQ as SWC CH ARS TORQ
  IMU->>DIAG: Roll rate and Ay E2E P04
  DIAG->>ROLL: Validated gyro and lateral accel
  ROLL->>ROLL: Offset compensation model fusion and residual check
  ROLL->>TORQ: CH_ARS_RollRate and CH_ARS_RollEst
  Note over IMU,TORQ: Inject roll rate gyro bias drift
  IMU-->>DIAG: Integrated roll diverges from quasi static model
  ROLL->>TORQ: RollValid false and zero torque request
  ROLL->>DIAG: Dem C1C00 plus freeze frame
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_IMU_RollRate`, `CH_IMU_Ay`, `CH_ASUS_Height_1..4` | deg/s, m/s², mm | E2E P04 / P05 via `DIAG` | 5 ms *(sourced cycle)* |
| Out | `CH_ARS_RollRate`, `CH_ARS_RollEst`, `CH_ARS_RollValid` | deg/s, deg, bool | Internal ASIL-B VFB -> `TORQ` | 5 ms *(sourced cycle)* |

**Scheduling & calibration:** `Task_ArsRoll` 5 ms *(sourced)*, WCET 0.6 ms *(illustrative)*; calibration: gyro offset learn window, roll-model stiffness coefficient, residual threshold *(illustrative)*; signed NvM.

**Failure modes and DTC / UDS** *(all hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Roll-rate gyro bias / E2E failure | Residual vs model or CRC/counter fail | Roll invalid, zero torque request | `C1C00`, `U0100`, `0x19` freeze frame |
| Lateral-accel implausibility | Ay vs wheel/steering model divergence | Inhibit active roll, passive bar retained | `C1C00` |

### 6.2 `SWC-CH-ARS-TORQ` — VDC Envelope Clipping and Torque Allocation

**Purpose:** clip the requested anti-roll torque to the `ECU-CH-VDC` stability envelope, 48 V/thermal budget and torque slew limit, then convert torque into split-bar actuator angle targets. **Implements**: `REQ-ARS-FUN-001`, `REQ-ARS-FUN-003`, `REQ-ARS-SAF-004`.

```mermaid
flowchart LR
  REQ["VDC torque request and envelope"] --> ENVELOPE["Envelope clip min max"]
  ROLL["CH_ARS_RollRate and RollEst"] --> GAIN["Roll attenuation law"]
  GAIN --> ENVELOPE
  PWR["48 V voltage and thermal budget"] --> LIMIT["Torque and slew limit"]
  ENVELOPE --> LIMIT
  LIMIT --> ALLOC["Split bar torque to angle allocator"]
  ALLOC --> OUT["Port CH_ARS_TorqueCmd and angle target"]
```

```mermaid
flowchart TD
  START["5 ms torque clipping runnable"] --> HEART{"VDC envelope E2E and heartbeat OK"}
  HEART -->|"NO"| SAFE["Fail safe: zero torque, passive bar retained, Dem U0121"]
  HEART -->|"YES"| ROLLOK{"Roll estimate valid"}
  ROLLOK -->|"NO"| SAFE
  ROLLOK -->|"YES"| CLIP{"Torque within VDC envelope"}
  CLIP -->|"NO"| CLAMPTORQUE["Clip to VDC envelope bound"]
  CLIP -->|"YES"| SLEW{"Slew rate within limit"}
  CLAMPTORQUE --> SLEW
  SLEW -->|"NO"| CLIPSLEW["Limit torque slew"]
  SLEW -->|"YES"| PWRCHK{"48 V and thermal budget OK"}
  CLIPSLEW --> PWRCHK
  PWRCHK -->|"NO"| DERATE["Derate torque toward zero"]
  PWRCHK -->|"YES"| PUB["Publish torque cmd and split bar angle target"]
  DERATE --> PUB
  SAFE --> OUT["Zero torque to ACT and warning to DIAG"]
  PUB --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant VDC as ECU CH VDC central chassis
  participant DIAG as SWC CH ARS DIAG
  participant ROLL as SWC CH ARS ROLL
  participant TORQ as SWC CH ARS TORQ
  participant ACT as SWC CH ARS ACT
  VDC->>DIAG: 5 ms torque envelope E2E P04
  DIAG->>TORQ: Validated VDC torque envelope
  ROLL->>TORQ: Roll angle roll rate and validity
  TORQ->>TORQ: Clip torque to VDC envelope and slew
  TORQ->>ACT: CH_ARS_TorqueCmd and split bar angle target
  Note over VDC,ACT: Inject VDC heartbeat loss above 20 ms
  DIAG-->>TORQ: E2E timeout and VDC envelope invalid
  TORQ->>ACT: Zero torque command and passive safe request
  TORQ->>DIAG: Dem U0121 and yellow chassis warning
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_VDC_ARS_TorqueLim`, `CH_ARS_TorqueReq`, `CH_ARS_RollEst` | Nm, Nm, deg | E2E P04 + internal VFB | 5 ms *(sourced)* |
| In | `CH_ARS_PowerAvail`, `CH_ARS_Temp` | bool, C | Internal VFB / ADC | 5 ms *(sourced)* |
| Out | `CH_ARS_TorqueCmd`, `CH_ARS_AngleTarget`, `CH_ARS_EnvelopeState` | Nm, deg, enum | Internal ASIL-B VFB -> `ACT` | 5 ms *(sourced)* |

**Scheduling & calibration:** `Task_ArsTorq` 5 ms *(sourced)*, WCET 0.9 ms *(illustrative)*; calibration: VDC envelope scaling, torque slew limit, 48 V thermal derate threshold above 105 C *(illustrative)*, split-bar geometry factor.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Torque beyond VDC envelope | Request outside clipped bound | Clip to bound, report diagnostic event | `C1C00` |
| VDC heartbeat loss | E2E timeout > 20 ms *(illustrative)* | Zero torque, passive bar retained | `U0121`, `U0293` |
| 48 V undervoltage / thermal | Supply or board temp out of range | Derate toward zero and warn | `C1C00` freeze frame |

### 6.3 `SWC-CH-ARS-ACT` — 48 V Inverter Drive and Passive-Safe Gate

**Purpose:** drive the 48 V Terminal 40 rear roll actuator to the angle/torque target with phase-current and angle feedback, hold dual-inverted inverter-enable words and command passive-safe zero torque on any violation. **Implements**: `REQ-ARS-FUN-004`, `REQ-ARS-SAF-003`, `REQ-ARS-ENV-003`.

```mermaid
flowchart LR
  CMD["CH_ARS_TorqueCmd and angle target"] --> PI["Angle and current PI control"]
  FB["Actuator angle and phase current"] --> PI
  PWR["48 V Terminal 40 and 12 V Terminal 30 status"] --> INV["Dual inverted enable AND gate"]
  E2E["E2E SecOC and MPU FFI status"] --> INV
  PI --> INV
  INV -->|"PASS"| OUT["Guarded 48 V inverter duty"]
  INV -->|"FAIL"| SAFE["Zero duty and passive safe zero torque with passive bar"]
```

```mermaid
flowchart TD
  START["5 ms inverter control runnable"] --> INV{"Enable and enable_inv match inverted magic"}
  INV -->|"NO"| SAFE["Fail safe: zero duty, clear enables, passive bar retained, Dem B1342"]
  INV -->|"YES"| PWR{"48 V Terminal 40 and 12 V Terminal 30 healthy"}
  PWR -->|"NO"| SAFE
  PWR -->|"YES"| E2E{"E2E SecOC and MPU FFI pass"}
  E2E -->|"NO"| SAFE
  E2E -->|"YES"| CUR{"Actuator angle and phase current within window"}
  CUR -->|"NO"| SAFE
  CUR -->|"YES"| THERM{"Inverter temperature within limit"}
  THERM -->|"NO"| DERATE["Derate duty toward zero torque"]
  THERM -->|"YES"| PASS["Publish guarded 48 V inverter duty"]
  DERATE --> PASS
  SAFE --> WARN["Yellow chassis warning and Dem C1C00 via DIAG"]
  PASS --> END["Report torque actual and health"]
  WARN --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TORQ as SWC CH ARS TORQ
  participant ACT as SWC CH ARS ACT
  participant MPU as MPU and WdgM
  participant MTR as 48 V brushless roll motor
  participant DIAG as SWC CH ARS DIAG
  TORQ->>ACT: Torque cmd and split bar angle target
  MPU->>ACT: FFI and deadline status OK
  ACT->>MTR: Guarded 48 V phase duty
  MTR-->>ACT: Actuator angle and phase current feedback
  Note over MPU,MTR: Inject 48 V Terminal 40 undervoltage
  ACT->>MTR: Clear dual inverted enable words and zero duty
  ACT->>DIAG: Dem C1C00 plus freeze frame and yellow warning
  MTR-->>ACT: Passive stabiliser bar retained mechanical roll path
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_ARS_TorqueCmd`, `CH_ARS_AngleTarget`, `CH_ARS_AngleAct`, `CH_ARS_PhaseCurrent`, `PWR48_Health`, `PWR12_Health` | Nm, deg, deg, A, bool, bool | Internal ASIL-B VFB + ADC | 5 ms *(sourced)* |
| Out | `CH_ARS_TorqueAct`, `CH_ARS_DriveEnable`, `CH_ARS_Health` | Nm, bool, bitfield | Guarded VFB / CAN FD E2E P05 -> `DIAG` | 5 ms *(sourced)* |

**Scheduling & calibration:** `Task_ArsAct` 5 ms *(sourced)* on monitor core, WCET 0.8 ms *(illustrative)*; calibration: current ceiling, angle end-stop window, 48 V undervoltage threshold, thermal derate above 105 C *(illustrative)*.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Inverter over-current / gearbox jam | Phase current above ceiling or angle stall | Zero duty, passive bar retained | `C1C00` |
| 48 V Terminal 40 loss | 48 V undervoltage with 12 V alive | Zero duty, keep 12 V warning path alive | `C1C00` freeze frame |
| MPU / timing FFI violation | Hardware MPU or WdgM deadline fault | Zero torque until authenticated repair | `U0121` |

### 6.4 `SWC-CH-ARS-DIAG` — E2E, Diagnostics and Calibration Gateway

**Purpose:** supervise E2E/SecOC on VDC and ADS channels, implement UDS/DoIP services with authenticated workshop safing, latch Dem events/freeze frames, publish RXSWIN DIDs and manage signed torque-envelope calibration. **Implements**: `REQ-ARS-DIA-001..004`, `REQ-ARS-SEC-003/004`, `REQ-ARS-VAR-004`.

```mermaid
flowchart LR
  CAN["CAN FD and DoIP"] --> DCM["Dcm UDS server"]
  DCM --> AUTH{"0x27 or 0x29 plus standstill safing"}
  AUTH -->|"PASS"| RW["0x2E envelope maps and 0x31 actuator sweep"]
  AUTH -->|"FAIL"| NRC["NRC 0x33 or 0x34 and security log"]
  CAN --> E2E["E2E P04 P05 and SecOC checks"]
  E2E -->|"PASS"| VFB["Validated VFB ports"]
  E2E -->|"FAIL"| DEM["Dem U0121 or U0293 and zero torque request"]
  NVM["NvM signed maps and variant coding"] --> RW
  DEM --> LAMP["Yellow chassis warning lamp"]
```

```mermaid
flowchart TD
  START["UDS request or periodic E2E check"] --> E2E{"CRC counter timeout and MAC valid"}
  E2E -->|"NO"| SAFE["Fail safe: E2E FAIL to TORQ and ACT, zero torque, Dem U0121"]
  E2E -->|"YES"| SVC{"Service is 0x2E or 0x31"}
  SVC -->|"NO"| OK["0x10 0x19 0x22 and RXSWIN DID"]
  SVC -->|"YES"| AUTH{"0x27 or 0x29 authenticated and standstill safing"}
  AUTH -->|"NO"| NRC["NRC 0x33 or 0x34, log security event"]
  AUTH -->|"YES"| EXEC["Neutral learn or torque sweep with motion abort"]
  SAFE --> END["Freeze frame and warning"]
  NRC --> END
  OK --> END
  EXEC --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester over DoIP
  participant DIA as SWC CH ARS DIAG
  participant ACT as SWC CH ARS ACT
  participant NVM as NvM and HSM
  TST->>DIA: 0x31 RoutineControl actuator torque sweep
  DIA->>DIA: Check standstill safing
  DIA-->>TST: NRC 0x34 without 0x27 or 0x29 authentication
  TST->>DIA: 0x29 Authentication then 0x31 routine
  DIA->>ACT: Request inverter inhibit during sweep
  ACT-->>DIA: Inhibit granted at standstill
  DIA->>NVM: Verify calibration signature and store learn point
  DIA-->>TST: Positive response and RXSWIN DID
  Note over TST,NVM: Inject vehicle motion during routine
  DIA->>ACT: Abort routine and restore passive safe zero torque
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD / DoIP PDUs, Dem events, `CH_ARS_Health` | PDU, event, bitfield | E2E P04/P05 + SecOC + `0x27`/`0x29` | Event / 10 ms |
| Out | Validated VFB ports, chassis warning request, RXSWIN DIDs | bool, string | Internal ASIL-B VFB + UDS | Event |

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E / SecOC loss | CRC/counter/MAC/freshness fail | Zero torque, cancel ADS roll request | `U0121`, `U0293` |
| Unauthenticated calibration or routine | `0x2E`/`0x31` without `0x27`/`0x29` | NRC `0x33`/`0x34`, log security event | Security DID |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant VDC as ECU CH VDC central chassis
  participant ROLL as SWC CH ARS ROLL
  participant TORQ as SWC CH ARS TORQ
  participant ACT as SWC CH ARS ACT
  participant DIA as SWC CH ARS DIAG
  participant MTR as 48 V roll actuator
  DRV->>VDC: Cornering on uneven road
  VDC->>DIA: 5 ms roll torque envelope E2E P04
  DIA->>ROLL: Validated roll rate lateral accel and height
  ROLL->>TORQ: Roll angle and roll rate
  TORQ->>ACT: Clipped torque and split bar angle target
  ACT->>MTR: Guarded 48 V inverter drive
  Note over VDC,MTR: Inject 48 V undervoltage plus VDC E2E CRC fault
  DIA-->>TORQ: E2E FAIL on VDC envelope
  ACT->>MTR: Clear dual inverted enable words and zero duty within hazard derived FTTI
  ACT->>DIA: Dem C1C00 plus freeze frame
  DIA-->>DRV: Yellow chassis warning via cluster
  MTR-->>DRV: Passive anti roll bar retained
  Note over ACT,DIA: Ignition cycle and authenticated workshop repair
  DIA->>TORQ: E2E healthy and 48 V supply nominal
  TORQ->>ACT: Recompute clipped torque request
  ACT->>MTR: Re enable guarded inverter after self test
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`ARS_TorqueClip`):** ports `VdcTorqueReqNm`, `VdcTorqueLimNm`, `RollRateDegS`, `Pwr48OK`, `E2EStatus`, `AngleActDeg`; runnable `RE_ArsTorqueClip_5ms`; internal data `uint16 drive_enable`, `uint16 drive_enable_inv`, `sint16 prev_cmd_nm`; return codes `ARS_OK (0)`, `ARS_NOT_OK (1)`, `ARS_PASSIVE_SAFE (2)`; error handling = zero torque command, clear both enable words, report Dem; static allocation and const slew/envelope tables only.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, dual-inverted inverter enable, VDC envelope clip and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Ars_Types.h"

#define ARS_ENABLE_MAGIC        (0xA55AU)
#define ARS_ENABLE_INVERSE      (0x5AA5U)
#define ARS_OK                  (0U)
#define ARS_NOT_OK              (1U)
#define ARS_PASSIVE_SAFE        (2U)
#define ARS_SLEW_NM_PER_TICK    (100U)   /* illustrative 5 ms tick */

static uint16 Ars_DriveEnable;
static uint16 Ars_DriveEnableInv;
static sint16 Ars_PrevCmdNm;

static void Ars_ClearEnable(void)
{
    Ars_DriveEnable = 0U;
    Ars_DriveEnableInv = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Ars_TorqueClip_5ms(const Ars_InputType *in,
                         uint16 e2e_status,
                         uint8 pwr48_ok,
                         sint16 * const cmd_out)
{
    sint16 limited;
    sint16 delta;
    uint8 ret = ARS_OK;

    if ((in == NULL_PTR) || (cmd_out == NULL_PTR)) {
        Ars_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_ARS_B1342, DEM_EVENT_STATUS_FAILED);
        return ARS_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (pwr48_ok == 0U) ||
        (Ars_DriveEnable != ARS_ENABLE_MAGIC) ||
        (Ars_DriveEnableInv != ARS_ENABLE_INVERSE)) {
        Ars_ClearEnable();
        Ars_PrevCmdNm = 0;
        *cmd_out = 0;
        (void)Dem_ReportErrorStatus(DEM_EVENT_ARS_U0121, DEM_EVENT_STATUS_FAILED);
        return ARS_PASSIVE_SAFE;
    }
    if (in->VdcTorqueLimNm < 0) {
        Ars_ClearEnable();
        *cmd_out = 0;
        return ARS_NOT_OK;
    }
    limited = in->VdcTorqueReqNm;
    if (limited > in->VdcTorqueLimNm) {
        limited = in->VdcTorqueLimNm;
        ret = ARS_NOT_OK;
    } else if (limited < -in->VdcTorqueLimNm) {
        limited = -in->VdcTorqueLimNm;
        ret = ARS_NOT_OK;
    }
    delta = limited - Ars_PrevCmdNm;
    if (delta > ARS_SLEW_NM_PER_TICK) {
        limited = Ars_PrevCmdNm + ARS_SLEW_NM_PER_TICK;
        ret = ARS_NOT_OK;
    } else if (delta < -ARS_SLEW_NM_PER_TICK) {
        limited = Ars_PrevCmdNm - ARS_SLEW_NM_PER_TICK;
        ret = ARS_NOT_OK;
    }
    Ars_PrevCmdNm = limited;
    *cmd_out = limited;
    if (ret != ARS_OK) {
        (void)Dem_ReportErrorStatus(DEM_EVENT_ARS_C1C00, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **Active chassis is a central coordinator plus axle-local 48 V controllers (G1/G6).** The D2 web-evidence warns that 01c's picture of four independent ZCU-hosted ASIL-B `ASUS`/`SCM`/`CDC`/`ARS`/`CAMB` boxes does not match production: a central electronic chassis platform sends axle control signals every **5 ms**, with one axle suspension stabilisation control module per axle, **48 V Terminal 40** motor power (brief **2.0 kW** peak) and **12 V Terminal 30** logic ([NHTSA TSB MC-10172997-0001](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26; [web-evidence §1.4 and G1](../web-evidence/02-chassis-braking-dynamics.md)). `ECU-CH-ARS` is therefore a functional allocation within `ZCU-RR` under central envelope authority.
- **ASIL-B is not settled and UN R79 ASE applies (G6).** Production electromechanical active roll actuators deliver up to **1,200 Nm** (split halves, three-stage planetary gearbox, few ms sensor-to-motor latency) and **1,400 Nm** for another family with +/-30°, 4,500 Nm/s and > 1.5 kW peak per axle on 48 V; these are subject to UN R79 Annex 4 ASE failure conditions at **100 m radius / 80 km/h** because unintended roll torque can create yaw/loss-of-control ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Re-run OEM HARA rather than carrying ASIL-B as a conclusion.
- **Hazard-derived FTTI replaces blanket 50 ms (G-11).** FTTI for ARS must come from roll-to-yaw coupling and torque slew, with a 5 ms control cycle and few ms sensor-to-motor latency as *enablers*, not as a substitute for FDTI/FRTI allocation and HIL proof ([web-evidence G11 and checklist 8](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26).
- **12 V / 48 V supply common cause (G13).** Because 48 V active chassis controllers also draw 12 V logic, a shared 12 V eFuse fault can affect both logic and backup paths; the passive anti-roll bar is the mechanical safe state and must be explicitly preserved in the supply FMEA across `PWR-LV-CRITICAL`, `ZCU-RR` rails and the 48 V DC/DC ([web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26).
- **E2E is detection only.** AUTOSAR E2E Profile 4 (12-byte header) and Profile 5 (3-byte header) need consumer-side MaxDeltaCounter, envelope timeout and zero-torque reaction; periodic E2E-protected frames are required for 5 ms chassis control ([AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26).

## References

1. UN Regulation No. 79 (consolidated 2025/3, including Annex 4 Auxiliary Steering Equipment) — ASE failure behaviour and 100 m radius / 80 km/h verification — [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) — accessed 2026-12-26.
2. NHTSA Technical Service Bulletin MC-10172997-0001 — 5 ms chassis control signalling, 48 V Terminal 40 / 12 V Terminal 30 split and ~2.0 kW brief 48 V motor peak — [static.nhtsa.gov PDF](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) — accessed 2026-12-26.
3. ISO 26262-4:2018 6.4.2 — FTTI, FHTI and emergency operation tolerance time interval — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf) — accessed 2026-12-26.
4. ISO 26262-6:2018 7.4.8–7.4.9 — Software coexistence and MPU-backed partitioning — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) — accessed 2026-12-26.
5. ISO 26262-9:2018 Clauses 5–7 — ASIL decomposition, coexistence and dependent failure analysis — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. AUTOSAR FO E2E Protocol Specification R24-11 — Profiles 4 and 5 control fields and MaxDeltaCounter — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
7. AUTOSAR FO Security Overview R24-11 — SecOC MAC + freshness — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
8. ISO/SAE 21434:2021 — Cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UNECE UN R156 — [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
9. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
10. UNECE UN R10 vehicle regulations portal — EMC immunity and emissions — [unece.org](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
11. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web-evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA and `HAZ-ARS-001/002` are not public: ASIL-B classification may require elevation to ASIL-C/D given 1,200–1,400 Nm 48 V actuators; hazard-derived FTTI, FDTI/FRTI and MPU FFI evidence are *(illustrative)* / *(assumption)* pending sign-off.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, envelope/slew tables, roll-model coefficients, 20 ms heartbeat, thermal derate at 105 C and power/memory figures are *(illustrative)* / *(assumption)*.
- Exact division of authority between central chassis platform, `ECU-CH-VDC` and `ZCU-RR`, mechanical passive-bar behaviour, 12 V/48 V supply FMEA boundary and `ECU-CH-ARS` trace retention under chassis-controller integration require D2 domain owner agreement.

