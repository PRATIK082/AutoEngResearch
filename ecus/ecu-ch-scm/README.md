# ECU-CH-SCM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-scm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-scm.md).

# ECU-CH-SCM — Suspension Control Module (Ride-Height Variant): Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-CH-SCM` · **Canonical name:** Suspension Control Module (ride-height variant) · **Domain:** `D2 — Chassis, Braking & Dynamics` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `WEB-A6` — `ZCU-RL` / `S32K3` / `CAN FD / LIN` / `ASIL-B` / `ZCU`
**Parent derivation:** [02-chassis-braking-dynamics.md](../domains/02-chassis-braking-dynamics.md) · [web-evidence/02-chassis-braking-dynamics.md](../web-evidence/02-chassis-braking-dynamics.md) · [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)
**Diagram standard:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`, quoted ASCII labels)
**Evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA, supply FMEA and rig sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-CH-SCM` is the `ZCU-RL` air-suspension supply and ride-height controller. It monitors compressor current and temperature, reservoir/tank pressure, four corner height sensors and valve-block states; commands compressor, tank solenoid and corner air-spring valves over LIN/CAN FD; and serves height set-points from the driver ride-height switch, speed/load conditions and `ECU-CH-ASUS` / `ECU-CH-CDC` coordination. On fault it holds tank pressure and the current corner ride heights, inhibits further valve actuation and reports a yellow suspension warning. Catalogue `ASIL-B` is *(illustrative)* pending OEM HARA: web-evidence G6 flags that active chassis actuators (48 V systems delivering up to 1,400 Nm roll torque and > 1.5 kW peak per axle) can create yaw/loss-of-control hazards under UN R79 Annex 4 Auxiliary Steering Equipment failure tests, so ASIL-B must not be treated as settled.

**Working concept in one paragraph.** After secure boot and signed calibration binding, `SWC-CH-SCM-DIA` validates CAN FD E2E Profile 5 and LIN 2.2A diagnostics. `SWC-CH-SCM-SUPPLY` manages the compressor, dryer and tank-pressure hysteresis with thermal and current protection; `SWC-CH-SCM-LEVEL` reads four corner heights, detects implausible sensor or vehicle-load changes and computes a safe height target; `SWC-CH-SCM-VALVE` drives the valve block with current feedback, end-position confirmation and a mutual-exclusion lockout so fill and dump valves are never simultaneously energised. Under `VAR-CEV-001`/`VAR-CVAN-001`, `SCM`, `ASUS` and `CDC` may share one suspension controller hardware package (D2 G1 packaging consolidation note), with `ECU-CH-SCM` retaining its own functional ID, DTC ownership, safety requirements and `Implements` traces.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([D2 domain §1.2](../domains/02-chassis-braking-dynamics.md)) | Assessment for `ECU-CH-SCM` | Placement consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI under 20 ms, fail-safe actuator loop | **Not triggered** for core height/compressor loop (50 ms *(illustrative)*); ASIL-B *(illustrative)* pending HARA (G6) | No hard requirement for separate `SAFETY-ISLAND` for height control; if HARA raises to ASIL-D, re-evaluate FFI |
| `G2` | Regional high-count I/O, local power switching | **PASS — binding.** Four height sensors, valve block, compressor relay/H-bridge and 48 V/12 V rails are axle/regional I/O | Host on `ZCU-RL` with hardware-isolated power partition and separate 12 V logic / 48 V load rails |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Advisory only | `HPC-CENTRAL` / `ECU-CH-VDC` may request ride-height mode over SOME/IP advisory channel; SCM owns final valve safety gate |
| `G4` | Safety redundancy / variant portability | Conditional (D2 G13) | Verify common-cause 12 V eFuse independence from `PWR-LV-CRITICAL` braking/steering supplies; no shared eFuse with braking fallback |
| `G5` | Certified legacy algorithm reuse | Conditional | `ASUS` + `SCM` + `CDC` may share one suspension controller in `VAR-PSUV-001` / `VAR-CVAN-001` while keeping functional IDs |

```mermaid
flowchart TD
  START["Candidate function SCM ride height"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Reevaluate SAFETY ISLAND and FFI"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU RL regional controller"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC advisory mode only"]
  ZCU --> G4{"G4 supply independence and variant portability"}
  G4 -->|"YES"| ISO["Separate 12 V logic and 48 V load rails"]
  G4 -->|"NO"| DED["Regional ZCU partition"]
  ISO --> G5{"G5 suspension controller sharing"}
  DED --> G5
  G5 -->|"YES"| MERGE["Share with ASUS and CDC keeping SCM traces"]
  G5 -->|"NO"| KEEP["Keep standalone SCM functional ID"]
```

### 1.2 Host, SoC class, stack, envelopes and variants

| Attribute | Value | Basis |
|---|---|---|
| Host | `ZCU-RL`, rear-left zonal controller with local 48 V actuator power stage and 12 V logic supply; axle-local valve/compressor drive | Master catalogue §3 `WEB-A6`; D2 `G2`; D2 web-evidence G13 |
| SoC class | `S32K3`-class automotive MCU with lockstep option, MPU, HSM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R26-11/R24-11: CAN FD chassis bus with E2E Profile 5 (3-byte overhead), LIN 2.2A for height sensors/valve diagnostics, UDS ISO 14229-1 on DoCAN/DoIP, Dem/Dcm/FiM/NvM/WdgM, Csm/SecOC for authenticated ride-height calibration | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | ASIL-B *(illustrative pending OEM HARA)*; safety goal `SG-CH-SCM-001` (prevent unintended ride-height change or tank overpressure causing loss of stability) — must be re-derived under D2 G6 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26; D2 `REQ-CH-SAF-002` |
| FTTI / cycle | 50 ms height/valve task *(illustrative)*; fault reaction <= 100 ms *(illustrative)*; any ASIL-D upgrade requires per-goal FDTI/FRTI per D2 G11 | D2 §6 `ECU-CH-SCM` |
| Power / thermal | 12 V Terminal 30 logic, 9–16 V functional *(assumption)*, 48 V Terminal 40 compressor/valve power with > 1.5 kW peak/axle class ([D2 web-evidence §3](../web-evidence/02-chassis-braking-dynamics.md)), ISO 16750-2 / LV 124 transient survival, UN R10 EMC; -40 to +85 C ambient *(illustrative)* | D2 web-evidence G13, `[R25]` |
| Compute / memory | <= 30 percent CPU at 50 ms *(illustrative)*; 1–2 MB Flash, 128–256 KB RAM, 32 KB NvM/DTC *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001`: low-height aero mode with `ECU-CH-VDC` speed envelope; `VAR-PSUV-001`: shared suspension controller with `ASUS`/`CDC`; `VAR-CVAN-001`: load-adaptive commercial ride height and air-dryer service intervals | D2 §6 packaging consolidation note |

```mermaid
flowchart LR
  subgraph SW["Driver and supervisory inputs"]
    SWT["Ride height switch"]
    VDC["ECU CH VDC speed and stability envelope"]
    HPC["HPC CENTRAL advisory mode"]
  end
  subgraph SCM["ECU CH SCM in ZCU RL"]
    DIA["SWC CH SCM DIA"]
    SUP["SWC CH SCM SUPPLY"]
    LVL["SWC CH SCM LEVEL"]
    VLV["SWC CH SCM VALVE"]
  end
  subgraph HW["Air suspension hardware"]
    H1["4 corner height sensors LIN"]
    CMP["Compressor and dryer"]
    TANK["Tank pressure and temperature sensor"]
    VB["Valve block fill and dump solenoids"]
    SPR["4 air springs"]
  end
  SWT -->|"LIN or CAN FD E2E P05"| DIA
  VDC -->|"CAN FD E2E P05"| DIA
  HPC -->|"SOME IP advisory non closed loop"| DIA
  DIA --> LVL
  DIA --> SUP
  H1 -->|"LIN 2.2A"| DIA
  TANK -->|"ADC and LIN"| SUP
  CMP -->|"Current and temperature feedback"| SUP
  LVL -->|"Height target and plausibility"| VLV
  SUP -->|"Tank pressure available"| VLV
  VLV -->|"Mutually exclusive valve drives"| VB
  VB --> SPR
  SPR --> H1
  VLV -->|"Valve state and DTC"| DIA
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-SCM-001` | Driver ride-height selection | Driver | IG_ON, vehicle stationary or below speed limit *(illustrative)* | Authenticated switch request -> level target -> tank check -> timed fill/dump -> height convergence within hysteresis | ASIL-B *(illustrative)* | `UC-CH-004`, `REQ-CH-FUN-003`, `ECU-CH-SCM`, `ECU-CH-ASUS` |
| `UC-SCM-002` | Tank pressure replenishment and thermal protection | System | Tank pressure below lower hysteresis bound, compressor temperature below derate | Compressor enable with current/temperature monitoring -> dryer purge -> stop at upper bound; thermal derate/trip on overheat | ASIL-B *(illustrative)* | `UC-CH-004`, `REQ-CH-ENV-004`, `ECU-CH-SCM` |
| `UC-SCM-003` | Load-adaptive self-levelling after boarding | Driver + load | Corner height deviation beyond deadband for calibration debounce *(illustrative)* | Exclude implausible corner -> fill/dump affected axle -> maintain roll balance and headlamp aim envelope | ASIL-B *(illustrative)* | `UC-CH-004`, `REQ-CH-FUN-002`, `ECU-CH-SCM` |
| `UC-SCM-004` | Speed-dependent aero lowering / stability envelope | `ECU-CH-VDC` | `VAR-CEV-001` / `VAR-PSUV-001`, speed above threshold, stable dynamics | Advisory height mode gated by VDC speed/stability envelope; cancel on instability or height-sensor fault | ASIL-B *(illustrative)* | `UC-CH-005`, `REQ-CH-VAR-001`, `ECU-CH-SCM`, `ECU-CH-VDC` |
| `UC-SCM-005` | Valve-block leak / compressor fault fallback | Driver / workshop | Pressure decay, valve current open/short, compressor stall or LIN height dropout | Hold tank pressure and current height, inhibit actuation, yellow warning, Dem freeze frame, `0x19`/`0x31` workshop check | ASIL-B *(illustrative)* | `UC-CH-012`, `REQ-CH-DIA-001..003`, `ECU-CH-SCM` |

```mermaid
stateDiagram-v2
  [*] --> BOOT
  BOOT --> INIT_CHECK : hsm_boot_ok_and_calibration_signed
  BOOT --> HOLD : boot_or_variant_mismatch
  INIT_CHECK --> HOLD : tank_pressure_or_height_implausible
  INIT_CHECK --> READY : sensors_and_valves_plausible
  READY --> LEVELLING : height_error_above_deadband
  READY --> COMPRESSOR_RUN : tank_below_lower_bound
  LEVELLING --> READY : height_within_hysteresis
  COMPRESSOR_RUN --> READY : tank_at_upper_bound
  COMPRESSOR_RUN --> THERMAL_DERATE : compressor_temp_above_derate
  THERMAL_DERATE --> COMPRESSOR_RUN : temp_recovered
  THERMAL_DERATE --> HOLD : thermal_trip
  LEVELLING --> HOLD : valve_or_height_fault
  READY --> HOLD : e2e_loss_or_lin_dropout
  HOLD --> READY : authenticated_repair_and_self_test_pass
```

---

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows follow the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-FUN-001` | SYS.1 / SWE.1 | Regenerate tank pressure between calibrated hysteresis bounds while monitoring compressor current, temperature and dryer purge | D2 §6 `ECU-CH-SCM`; `REQ-CH-FUN-003` | ASIL-B *(illustrative)* / P1 | `REQ-CH-FUN-003` | `ATP-SCM-001` pressure rig | `UC-SCM-002` |
| `REQ-SCM-FUN-002` | SYS.1 / SWE.1 | Measure four corner heights, detect implausible single-corner deviation and perform load-adaptive self-levelling with roll balance preserved | D2 §6 signal contract | ASIL-B *(illustrative)* / P1 | `REQ-CH-FUN-003`, `ECU-CH-ASUS` | `STP-SCM-001` height rig fault injection | `UC-SCM-003` |
| `REQ-SCM-FUN-003` | SWE.1 / SWE.3 | Drive fill and dump solenoids under mutual-exclusion lockout with current feedback and timed end-position confirmation | Valve-block leak / unintended height-change hazard | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-002` | `UTP-SCM-VALVE-001`, `ITP-SCM-001` | `UC-SCM-001`, `UC-SCM-005` |
| `REQ-SCM-FUN-004` | SWE.1 | Accept advisory aero/ride-height mode from `ECU-CH-VDC` / `HPC-CENTRAL` only when dynamic stability and speed envelope are valid | D2 G3 boundary; `REQ-CH-VAR-002` | ASIL-B *(illustrative)* / P2 | `REQ-CH-VAR-002` | `ITP-SCM-002` mode arbitration | `UC-SCM-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-PERF-001` | SYS.2 / SWE.2 | Run height/valve control at 50 ms and compressor supervision at 100 ms with bounded jitter *(illustrative)* | D2 §6 `ECU-CH-SCM` 50 ms *(illustrative)* | ASIL-B *(illustrative)* / P1 | `REQ-CH-PERF-003` | `ITP-SCM-003` OS timing trace | `UC-SCM-001`, `UC-SCM-002` |
| `REQ-SCM-PERF-002` | SYS.1 / SWE.3 | Detect and react to valve current fault or height-sensor implausibility within 100 ms *(illustrative)* before unsafe height change persists | `SG-CH-SCM-001` FTTI budget *(assumption)* | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-001` | `STP-SCM-002` HIL fault injection | `UC-SCM-005` |
| `REQ-SCM-PERF-003` | SYS.1 | Keep air-suspension height and roll change within the UN R79 auxiliary-steering stability envelope under single-actuator failure, with OEM HARA confirmation | [EUR-Lex 2025/3 UN R79 Annex 4](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26; D2 G6 | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-004`, `REQ-CH-ENV-001` | `ATP-SCM-002` vehicle stability test | `UC-SCM-003`, `UC-SCM-004` |
| `REQ-SCM-PERF-004` | SWE.3 | Bound valve maximum on-time per cycle and enforce a cool-down duty limit to prevent solenoid thermal runaway *(illustrative calibration)* | Compressor/valve thermal hazard | ASIL-B *(illustrative)* / P1 | `REQ-CH-ENV-004` | `UTP-SCM-VALVE-002` duty-cycle test | `UC-SCM-002` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-SAF-001` | SYS.1 | `SG-CH-SCM-001`: prevent unintended ride-height change, tank overpressure or roll instability; FTTI 100 ms *(illustrative)*; safe state = hold tank pressure and current height with valves inhibited and yellow warning | D2 §6; *(OEM HARA pending)* | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-001`, `HAZ-CH-SCM-001` | `ATP-SCM-002`, `STP-SCM-002` | `UC-SCM-005` |
| `REQ-SCM-SAF-002` | SYS.2 / HWE | Achieve ASIL-B hardware targets (SPFM >= 90 percent, LFM >= 60 percent *(illustrative from public ISO 26262-5 tables)*) through supply monitoring, valve current feedback, pressure relief and independent watchdog | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [TI FIT/FMEDA summary](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), accessed 2026-12-26 | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-002` | `STP-SCM-004` FMEDA and fault injection | `UC-SCM-005` |
| `REQ-SCM-SAF-003` | SWE.1 / SWE.3 | Mutual-exclusion valve lockout with dual-inverted valve-enable words, LIN/CAN height plausibility check and pressure-range guard before compressor or valve energisation | Freedom from interference; [ISO 26262-9:2018 Clause 5.4.9](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-001`, `MOD-CH-001` | `UTP-SCM-VALVE-001`, `ITP-SCM-001` | `UC-SCM-001`, `UC-SCM-005` |
| `REQ-SCM-SAF-004` | SYS.2 | Prevent shared 12 V eFuse or 48 V DC/DC faults from simultaneously disabling braking/steering supplies and SCM safe hold; produce FFI and supply FMEA evidence | [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26; D2 G13 | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-005`, `REQ-CH-ENV-003` | `STP-SCM-005` common-cause supply FMEA | `UC-SCM-005` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images, rollback protection and signed height/load calibration before valve actuation is enabled | UN R155 / [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-B / SEC-P0 | `REQ-CH-SEC-001` | `STP-SCM-006` unsigned-image test | `UC-SCM-005` |
| `REQ-SCM-SEC-002` | SYS.2 / SWE.2 | Protect chassis height/mode PDUs with AUTOSAR E2E Profile 5 and SecOC on advisory SOME/IP mode channel; reject unauthenticated ride-height commands | `REQ-CH-SEC-002`, spoofing TARA | ASIL-B / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-SCM-004` replay/MAC test | `UC-SCM-004` |
| `REQ-SCM-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` height/load calibration writes and `0x31` valve self-tests unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is stationary *(assumption)* | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); `REQ-CH-SEC-004` | ASIL-B / SEC-P1 | `REQ-CH-SEC-004` | `ITP-SCM-005` negative-response test | `UC-SCM-005` |
| `REQ-SCM-SEC-004` | SYS.2 | Block OTA activation while `LEVELLING` or `COMPRESSOR_RUN` is set; report RXSWIN and calibration signature DIDs to `ECU-SY-VHM` / `ECU-SY-UCM` | UN R156 01 series (in force 2026-06-04) | ASIL-B / SEC-P1 | `REQ-CH-SEC-003`, `REQ-CH-DIA-005` | `ATP-SCM-003` OTA inhibition test | `UC-SCM-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and via DoIP gateway | `REQ-CH-DIA-001` | ASIL-B / P1 | `REQ-CH-DIA-001` | `ITP-SCM-005` UDS conformance | `UC-SCM-005` |
| `REQ-SCM-DIA-002` | SWE.1 | Store DTC plus freeze frame for height-sensor open/short or implausibility, tank-pressure out of range, compressor over-temperature/stall, valve current fault, LIN timeout and E2E loss; drive yellow suspension warning | D2 §6 failure modes; `REQ-CH-DIA-002` | ASIL-B / P0 | `REQ-CH-DIA-002` | `STP-SCM-002` fault injection | `UC-SCM-005` |
| `REQ-SCM-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for height-sensor zero learn, valve block leak test and compressor prime only under authenticated stationary workshop conditions | `REQ-CH-DIA-003` | ASIL-B / P1 | `REQ-CH-DIA-003` | `ITP-SCM-006` routine test | `UC-SCM-005` |
| `REQ-SCM-DIA-004` | SYS.2 | Report RXSWIN, part-number, calibration-signature and compressor-cycle DID so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified suspension software | `REQ-CH-DIA-005`, UN R156 | ASIL-B / P1 | `REQ-CH-DIA-005` | `ATP-SCM-003` RXSWIN check | `UC-SCM-005` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable speed-gated aero-lowering mode with `ECU-CH-VDC` stability envelope and battery-range advisory only | `REQ-CH-VAR-001` | ASIL-B *(illustrative)* / P2 | `REQ-CH-VAR-001` | `ATP-SCM-004` aero-mode validation | `UC-SCM-004` |
| `REQ-SCM-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, share the suspension controller package with `ECU-CH-ASUS` and `ECU-CH-CDC` using MPU isolation and WdgM supervision evidence | D2 G1 packaging note; [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26 | ASIL-B *(illustrative)* / P1 | `REQ-CH-VAR-002` | `STP-SCM-007` FFI partitioning test | `UC-SCM-001` |
| `REQ-SCM-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure commercial load-adaptive height bounds, tank volume and dryer-service interval via signed variant coding | `REQ-CH-VAR-003` | ASIL-B *(illustrative)* / P1 | `REQ-CH-VAR-003` | `ATP-SCM-005` loaded vehicle test | `UC-SCM-003` |
| `REQ-SCM-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so `ASUS` + `SCM` + `CDC` sharing never drops SCM DTC ownership or `Implements` traces | `REQ-CH-VAR-004` | ASIL-B *(illustrative)* / P0 | `REQ-CH-VAR-004` | `ITP-SCM-007` variant-matrix audit | `UC-SCM-005` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-IF-001` | SYS.2 / SWE.2 | Protect chassis ride-height/mode PDUs with AUTOSAR E2E Profile 5 (8-bit counter, 16-bit CRC poly 0x1021, implicit 16-bit Data ID, 3-byte overhead), little-endian byte order; use Profile 4 only on high-integrity Ethernet/ADAS supervision PDUs where payload allows | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; D2 G9 | ASIL-B / P0 | `REQ-CH-IF-001` | `ITP-SCM-004` CRC/counter fault injection | `UC-SCM-001`, `UC-SCM-004` |
| `REQ-SCM-IF-002` | SWE.2 / SWE.3 | Budget 64-byte CAN FD frames: P05 uses 3 bytes, leaving up to 61 bytes before SecOC overhead; P04 uses 12 bytes, leaving up to 52 bytes; never configure P04 on 8-byte Classic CAN or LIN frames *(illustrative frame size)* | D2 G9; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-B / P0 | `REQ-CH-IF-001`, D2 G9 | `ITP-SCM-008` bus-load and payload audit | `UC-SCM-001` |
| `REQ-SCM-IF-003` | SWE.1 | Publish `CH_SCM_TankPress` (kPa), `CH_SCM_Level_1..4` (mm), `CH_SCM_ValveCmd` (enum), `CH_SCM_CompressorState` (enum) and `CH_SCM_HeightTarget` (mm) with explicit units, scaling and timeout supervision | D2 §6 `ECU-CH-SCM` signal list | ASIL-B / P0 | `REQ-CH-IF-003`, D2 §6 | `ITP-SCM-002` signal matrix check | `UC-SCM-001`, `UC-SCM-003` |
| `REQ-SCM-IF-004` | SWE.1 | Accept LIN 2.2A height frames with ID, parity/CRC and timeout supervision; reject advisory mode requests without E2E/SecOC and valid VDC stability state | `REQ-CH-IF-004`, LIN 2.2A | ASIL-B / P0 | `REQ-CH-IF-004` | `STP-SCM-002` LIN dropout injection | `UC-SCM-003`, `UC-SCM-004` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot cause unintended compressor or valve energisation | UN R13-H Annex 6 §4.3 UN R10 reference | ASIL-B / P0 | `REQ-CH-ENV-001` | `STP-SCM-008` EMC chamber | `UC-SCM-005` |
| `REQ-SCM-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, 6 V cold-crank dip *(illustrative)* and 48 V load-dump transient without unsafe valve state or NvM corruption | `REQ-CH-ENV-002`, D2 G13 | ASIL-B / P0 | `REQ-CH-ENV-002` | `STP-SCM-009` 12 V/48 V supply transient bench | `UC-SCM-005` |
| `REQ-SCM-ENV-003` | SYS.2 / HWE | Separate 12 V Terminal 30 logic from 48 V Terminal 40 actuator power eFuse; one eFuse trip shall never remove both SCM safe-hold logic and `PWR-LV-CRITICAL` braking/steering supply | `REQ-CH-ENV-003`, D2 G13 | ASIL-B / P0 | `REQ-CH-ENV-003` | `STP-SCM-005` common-cause FMEA | `UC-SCM-005` |
| `REQ-SCM-ENV-004` | HWE / SWE.1 | Thermally derate compressor duty above calibrated cylinder-head temperature and trip on over-temperature *(illustrative thresholds)*; include mechanical tank pressure relief independent of software | `REQ-CH-ENV-004`, active chassis power class `[R25]` | ASIL-B / P0 | `REQ-CH-ENV-004` | `ATP-SCM-006` thermal and overpressure rig | `UC-SCM-002`, `UC-SCM-005` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `**Status**: Approved`, `**Implements**:` directives); local toolchain paths remain plain-code references only.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SCM-001` | UN R79 steering/stability envelope, UN R10 EMC and UN R155/R156 governance for active air-suspension ride-height supply | `REQ-CH-FUN-003`, `REQ-CH-SAF-002` | `ATP-SCM-DOM-001` | Domain/regulatory completeness | **Status**: Approved |
| `SYS.1` | `SYS1-SCM-001` | Item definition and safety goal `SG-CH-SCM-001` (unintended ride-height change / tank overpressure) with FTTI and safe state *(assumption pending HARA)* | `REQ-SCM-SAF-001`, `REQ-SCM-PERF-002` | `ATP-SCM-001`, `ATP-SCM-002` | HARA, stability envelope, safe hold | **Status**: Approved |
| `HAZ` | `HAZ-CH-SCM-001` | Hazard: asymmetric or unintended corner height change or tank overpressure induces roll/yaw disturbance; ASIL-B *(illustrative, G6 HARA reassessment required)* | `REQ-SCM-SAF-001`, `REQ-SCM-PERF-003` | `ATP-SCM-002` | Hazard-to-goal trace and ASIL reconciliation | **Status**: Approved |
| `SYS.2` | `SYS2-SCM-001` | Allocate 50 ms height/valve loop, 100 ms compressor loop, valve mutual-exclusion lockout and LIN/CAN FD supervision to `ECU-CH-SCM` | `REQ-SCM-FUN-001`..`003`, `REQ-SCM-PERF-001` | `STP-SCM-001` | TSR allocation, timing, mutual exclusion | **Status**: Approved |
| `SYS.2` | `SYS2-SCM-002` | Terminate UDS `0x27` / `0x29` in isolated diagnostics partition; HSM secure boot, E2E/SecOC and OTA inhibition | `REQ-SCM-SEC-001`..`004` | `STP-SCM-003` | TARA, replay, signed A/B rollback | **Status**: Approved |
| `HWE` | `HWE-SCM-001` | `S32K3` MPU/HSM, 12 V/48 V separated rails, valve current sense, pressure/temperature AFE, LIN transceivers, hardware pressure relief, watchdog | `REQ-SCM-SAF-002`, `REQ-SCM-ENV-001`..`004` | `STP-SCM-004`, `STP-SCM-009` | FMEDA, EMC, thermal/overpressure, transient | **Status**: Approved |
| `SWE.1` | `SWE1-SCM-001` | Software safety requirements: E2E P05 checks, LIN supervision, height plausibility, dual-inverted valve-enable lockout, pressure guard, Dem reporting | `REQ-SCM-FUN-003`, `REQ-SCM-SAF-003`, `REQ-SCM-DIA-002` | `ITP-SCM-001`, `UTP-SCM-001` | SSR bidirectional trace, E2E/LIN injection | **Status**: Approved |
| `SWE.2` | `SWE2-SCM-001` / `ARCH-SCM-001` | Partition 4 SWCs on AUTOSAR CP: `ScmDia_SW`, `ScmSupply_SW`, `ScmLevel_SW`, `ScmValve_SW`; RTE/VFB, E2E Transformer, SecOC, WdgM, Dem/Dcm | `REQ-SCM-IF-001`, `REQ-SCM-IF-002`, `REQ-SCM-SAF-004` | `ITP-SCM-002`, `ITP-SCM-008` | FFI, payload budget, WdgM, scheduling | **Status**: Approved |
| `SWE.3` | `SWE3-SCM-001` / `MOD-SCM-001` | Module design: `SupplyHyst_100ms`, `LevelPlaus_50ms`, `ValveLockout_50ms`, `HeightCtrl_50ms`, `ScmDiag_100ms` with state machines and error codes | `REQ-SCM-FUN-002`, `REQ-SCM-PERF-004`, `REQ-SCM-DIA-003` | `UTP-SCM-002`, `UTP-SCM-003` | Control-flow, debounce, boundary values | **Status**: Approved |
| `SWE.4` | `SWE4-SCM-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, dual-inverted valve enable, E2E check before use, Dem reporting | `REQ-SCM-SAF-003`, `REQ-SCM-IF-001` | `UTP-SCM-004` | Unit MC/DC, static analysis, compiler warnings | **Status**: Approved |

**Implements directives:** `SWE1-SCM-001` **Implements**: `SYS2-SCM-001`, `SYS2-SCM-002`; `ARCH-SCM-001` **Implements**: `SWE1-SCM-001`; `MOD-SCM-001` **Implements**: `ARCH-SCM-001`; `SWE4-SCM-001` **Implements**: `MOD-SCM-001`. **Status**: Approved *(target gates pending OEM HARA, supply FMEA and rig sign-off)*.

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1`/`HAZ` intent against regulation and HARA; `STP` verifies `SYS.2`/`HWE` allocation and hardware mechanisms; `ITP` verifies `SWE.1`/`SWE.2` integration, E2E/SecOC, UDS and payload budgets; `UTP` verifies `SWE.3`/`SWE.4` runnables and defensive code.

```mermaid
flowchart LR
  DOM["DOM SCM 001"] --> SYS1["SYS1 SCM 001"]
  SYS1 --> HAZ["HAZ CH SCM 001"]
  HAZ --> SYS2["SYS2 SCM 001 to 002"]
  SYS2 --> HWE["HWE SCM 001"]
  SYS2 --> SWE1["SWE1 SCM 001"]
  SWE1 --> ARCH["ARCH SCM 001"]
  ARCH --> MOD["MOD SCM 001"]
  MOD --> SWE4["SWE4 SCM 001"]
  ATP["ATP SCM 001 to 006"] -. verifies .-> SYS1
  STP["STP SCM 001 to 009"] -. verifies .-> HWE
  ITP["ITP SCM 001 to 008"] -. verifies .-> ARCH
  UTP["UTP SCM 001 to 004"] -. verifies .-> SWE4
```

### 4.1 E2E Profile 4 payload budget (D2 G9)

| Frame class | Cycle *(illustrative)* | Frame payload | E2E profile | E2E header | SecOC overhead *(illustrative)* | Payload left for signals | Safe reaction on protection failure |
|---|---|---|---|---|---|---|---|
| Chassis ride-height CAN FD | 50 ms | 64 bytes | P05 | 3 bytes | 0 bytes | 61 bytes | Hold current height and tank pressure, yellow warning |
| VDC / advisory mode CAN FD | 50–100 ms | 64 bytes | P05 or P04 | 3 or 12 bytes | 4 + 8 bytes | 41–49 bytes | Cancel advisory mode, retain driver height selection |
| SOME/IP advisory over Ethernet | event / 100 ms | Ethernet frame | P04 | 12 bytes | 4 + 8 bytes | ample | Ignore advisory mode, log security event |
| LIN height sensor frame | 20–50 ms | <= 8 bytes | None (LIN checksum + timeout) | 0 bytes | 0 bytes | up to 8 bytes | Exclude affected corner from levelling |

Profile 4 is never configured on 8-byte Classic CAN or LIN frames; MaxDeltaCounter and consumer-side timeout/reaction are mandatory per PDU ([AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26).

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture on `ZCU-RL`: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (LIN height driver, compressor/valve driver) -> MCAL. ASIL-B QM coexistence inside the ZCU requires MPU/WCET/DMA FFI evidence (D2 G4/G13).

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL B illustrative"]
    DIA["SWC CH SCM DIA"]
    SUP["SWC CH SCM SUPPLY"]
    LVL["SWC CH SCM LEVEL"]
    VLV["SWC CH SCM VALVE"]
  end
  subgraph RTE["RTE and VFB"]
    E2ET["E2E Transformer P05 and P04"]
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
    LIND["LIN 2.2A height sensor driver"]
    VALVED["Valve and compressor driver with current sense"]
    CANFD["CAN FD chassis driver"]
  end
  CANFD --> E2ET --> SECOC --> VFB
  LIND --> VFB
  VFB <--> DIA
  VFB <--> SUP
  VFB <--> LVL
  VFB <--> VLV
  DIA -->|"validated mode and heights"| LVL
  DIA -->|"validated tank command"| SUP
  LVL -->|"height target"| VLV
  SUP -->|"tank pressure available"| VLV
  LIND --> LVL
  VALVED --> SUP
  VALVED --> VLV
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> DIA
  WDG --> VLV
```

| SWC ID | Role | D2 ancestor SWC | ASIL / partition | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-SCM-DIA` | E2E/SecOC supervision, UDS/DoIP, Dem events, signed variant coding and calibration | `SWC-CH-SCM-SUPPLY` (diagnostic interface extension) | ASIL-B / SEC, CP | `Task_Dia` 100 ms + event UDS | 0.6 ms |
| `SWC-CH-SCM-SUPPLY` | Compressor/dryer control, tank-pressure hysteresis, current/thermal protection | `SWC-CH-SCM-SUPPLY` | ASIL-B *(illustrative)*, CP | `Task_Supply` 100 ms | 0.9 ms |
| `SWC-CH-SCM-LEVEL` | Four-corner height acquisition, plausibility, load-adaptive target and aero-mode gate | `SWC-CH-SCM-LEVEL` | ASIL-B *(illustrative)*, CP | `Task_Level` 50 ms | 1.0 ms |
| `SWC-CH-SCM-VALVE` | Fill/dump solenoid mutual-exclusion lockout, dual-inverted enable and timed confirmation | `SWC-CH-SCM-VALVE` | ASIL-B *(illustrative)*, CP | `Task_Valve` 50 ms | 0.8 ms |

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies its architecture, decision flowchart with explicit fail-safe branch, sequence diagram, interface/scheduling/calibration/failure-mode/DTC contract and `**Implements**:` / `**Status**: Approved` directives.

### 6.1 `SWC-CH-SCM-DIA` — E2E, Diagnostics and Calibration Gateway

**Purpose:** validate CAN FD E2E P05/P04 and LIN 2.2A status, expose UDS/DoIP services, store Dem events/freeze frames, and bind signed ride-height calibration and RXSWIN.

```mermaid
flowchart LR
  CAN["CAN FD height and VDC P05"] --> CHK["E2E P05 CRC16 counter Data ID"]
  LIN["LIN height sensor status"] --> LCHK["LIN checksum and timeout"]
  CHK --> GATE{"All PDUs valid"}
  LCHK --> GATE
  GATE -->|"YES"| PUB["Publish validated input set"]
  GATE -->|"NO"| SAFE["Publish degraded bitfield and hold request"]
  DCM["Dcm UDS 0x27 0x29 0x22 0x2E 0x31"] --> AUTH{"Authenticated and stationary"}
  AUTH -->|"YES"| NVM["Signed NvM calibration and RXSWIN"]
  AUTH -->|"NO"| NEG["Negative response and security log"]
```

```mermaid
flowchart TD
  RX["100 ms diagnostics runnable"] --> C{"CAN E2E counter delta ok"}
  C -->|"NO"| TO["E2E timeout or jump"]
  C -->|"YES"| CRC{"CRC and Data ID pass"}
  CRC -->|"NO"| COR["Corruption fault"]
  CRC -->|"YES"| L{"LIN frames within timeout"}
  L -->|"NO"| LINTO["LIN dropout"]
  L -->|"YES"| OK["Publish valid bitfield"]
  TO --> FAIL["Request HOLD current height and tank pressure"]
  COR --> FAIL
  LINTO --> FAIL
  FAIL --> DTC["Dem report U0100 U0121 C1C00 and yellow lamp"]
```

```mermaid
sequenceDiagram
  autonumber
  participant VDC as ECU CH VDC
  participant DIA as SWC CH SCM DIA
  participant LVL as SWC CH SCM LEVEL
  participant VLV as SWC CH SCM VALVE
  participant DCM as Dcm UDS
  VDC->>DIA: CAN FD P05 speed and stability envelope
  DIA->>DIA: Check CRC16 counter Data ID
  DIA->>LVL: Validated speed and stability envelope
  Note over VDC,VLV: Inject E2E counter jump on advisory mode PDU
  VDC-->>DIA: Stale counter with valid CRC
  DIA->>VLV: Cancel advisory mode and request HOLD
  DIA->>DCM: Dem event U0121 and freeze frame
  DCM-->>DIA: 0x19 read on workshop request
```

| Aspect | Specification |
|---|---|
| Inputs | CAN FD P05/P04 PDUs from `ECU-CH-VDC` and ride-height switch; LIN sensor status; UDS requests; NvM signed calibration |
| Outputs | Validated mode/speed bitfield; Dem events; DID/RID responses; RXSWIN |
| Scheduling | 100 ms *(illustrative)* plus event UDS; WCET 0.6 ms *(illustrative)* |
| Calibration | Per-PDU MaxDeltaCounter, LIN timeout, diagnostic session and authentication policy *(illustrative)* |
| Failure modes | CRC/counter error, LIN bus dropout, replayed advisory mode, calibration signature mismatch |
| DTC / UDS | `U0100`, `U0121`, `C1C00` *(illustrative)*; services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` |

**Implements:** `SWE1-SCM-001`, `REQ-SCM-IF-001`, `REQ-SCM-SEC-002`, `REQ-SCM-DIA-001`. **Status**: Approved *(pending TARA and integration sign-off)*.

### 6.2 `SWC-CH-SCM-SUPPLY` — Compressor, Dryer and Tank Pressure Management

**Purpose:** maintain tank pressure between hysteresis bounds, supervise compressor current and cylinder-head temperature, and protect against overpressure with software guards backed by a mechanical relief valve.

```mermaid
flowchart LR
  P["Tank pressure kPa"] --> HYST{"Pressure below lower bound"}
  T["Compressor head temp"] --> THERM{"Temp below derate threshold"}
  I["Compressor current"] --> CUR{"Current within envelope"}
  HYST -->|"YES"| THERM
  HYST -->|"NO"| STOP["Compressor off"]
  THERM -->|"YES"| CUR
  THERM -->|"NO"| DER["Thermal derate or trip"]
  CUR -->|"YES"| RUN["Compressor run with duty counter"]
  CUR -->|"NO"| STOP
  RUN --> PUB["Publish tank pressure available to VALVE"]
  DER --> PUB
  STOP --> PUB
```

```mermaid
flowchart TD
  START["100 ms compressor supervision"] --> SAFE{"Tank pressure sensor plausible"}
  SAFE -->|"NO"| HOLD["Inhibit compressor and valves and hold pressure"]
  SAFE -->|"YES"| LOW{"Pressure below lower hysteresis"}
  LOW -->|"NO"| OFF["Compressor off and dryer purge"]
  LOW -->|"YES"| TEMP{"Head temp above trip"}
  TEMP -->|"YES"| TRIP["Thermal trip and yellow warning"]
  TEMP -->|"NO"| CUR{"Compressor current within limit"}
  CUR -->|"NO"| STALL["Stall or short fault and trip"]
  CUR -->|"YES"| ON["Compressor on with duty limit"]
  HOLD --> DTC["Dem event C1C00 plus freeze frame"]
  TRIP --> DTC
  STALL --> DTC
```

```mermaid
sequenceDiagram
  autonumber
  participant TANK as Tank pressure sensor
  participant SUP as SWC CH SCM SUPPLY
  participant VLV as SWC CH SCM VALVE
  participant DIA as SWC CH SCM DIA
  TANK->>SUP: Tank pressure and temperature 100 ms
  SUP->>SUP: Evaluate lower and upper hysteresis
  SUP->>VLV: Tank pressure available true
  Note over TANK,DIA: Inject compressor stall current below expected
  TANK-->>SUP: Pressure stays below lower bound
  SUP->>SUP: Current plausibility fail beyond debounce
  SUP->>VLV: Inhibit fill valve and hold current height
  SUP->>DIA: Dem event C1C00 compressor fault and yellow lamp
```

| Aspect | Specification |
|---|---|
| Inputs | `CH_SCM_TankPress` (kPa), tank/head temperature, compressor current, dryer state, variant tank volume |
| Outputs | `CH_SCM_CompressorState`, `CH_SCM_TankPress` (kPa), `TankAvailable` flag to `VALVE`, thermal derate status |
| Scheduling | `Task_Supply` 100 ms *(illustrative)*; WCET 0.9 ms *(illustrative)* |
| Calibration | Lower/upper pressure hysteresis, compressor max duty, thermal derate/trip thresholds, stall current band, dryer purge interval — all *(illustrative)* |
| Failure modes | Pressure sensor bias, compressor stall/short, dryer saturation, tank leak, relay welded closed (mechanical relief backstop) |
| DTC / UDS | `C1C00` *(illustrative)*, compressor cycle DID; `0x19`, `0x31` compressor prime RID |

**Implements:** `SWE1-SCM-001`, `REQ-SCM-FUN-001`, `REQ-SCM-ENV-004`. **Status**: Approved *(pending rig calibration)*.

### 6.3 `SWC-CH-SCM-LEVEL` — Corner Height Plausibility and Target Selection

**Purpose:** acquire four corner heights over LIN, detect single-corner or cross-corner implausibility, arbitrate driver versus VDC/advisory height set-points, and publish a safe height target subject to speed and stability envelopes.

```mermaid
flowchart LR
  H1["Corner height FL FR RL RR"] --> PL["Height plausibility and roll balance"]
  SW["Driver ride height switch"] --> ARB{"Driver request active"}
  VDC["VDC speed and stability envelope"] --> ARB
  ARB -->|"YES"| TGT["Driver height target"]
  ARB -->|"NO"| ADV["VDC advisory height target if speed valid"]
  PL --> CHK{"All corners plausible"}
  CHK -->|"YES"| OUT["Publish height target and delta per corner"]
  CHK -->|"NO"| SAFE["Exclude implausible corner and hold axle target"]
  TGT --> OUT
  ADV --> OUT
  SAFE --> OUT
```

```mermaid
flowchart TD
  IN["50 ms height estimation"] --> R{"All 4 LIN heights within range"}
  R -->|"NO"| EX["Exclude corner after debounce"]
  R -->|"YES"| BAL{"Roll and pitch delta within envelope"}
  EX --> BAL
  BAL -->|"NO"| HOLD["Set VOLTAGE OR SENSOR HOLD and inhibit levelling"]
  BAL -->|"YES"| SPD{"VDC stability envelope OK"}
  SPD -->|"NO"| DRVONLY["Cancel advisory aero mode and keep driver height"]
  SPD -->|"YES"| PUB["Publish constrained height target to VALVE"]
  HOLD --> DTC["Dem C1C00 height implausible and yellow lamp"]
  DRVONLY --> PUB
```

```mermaid
sequenceDiagram
  autonumber
  participant LIN as LIN height sensors
  participant DIA as SWC CH SCM DIA
  participant LVL as SWC CH SCM LEVEL
  participant VLV as SWC CH SCM VALVE
  LIN->>LVL: Four corner heights 50 ms
  DIA->>LVL: Validated speed and stability envelope
  LVL->>LVL: Roll balance and target selection
  LVL->>VLV: Per corner height delta and target
  Note over LIN,VLV: Inject single corner height implausibility
  LIN-->>LVL: RL corner jumps outside plausibility band
  LVL->>LVL: Debounce and exclude RL corner
  LVL->>VLV: Hold axle target and inhibit RL valve
  LVL->>DIA: Dem event C1C00 and freeze frame
```

| Aspect | Specification |
|---|---|
| Inputs | LIN 2.2A four corner heights (mm), driver ride-height switch, `CH_VDC_ARB_State` and speed |
| Outputs | `CH_SCM_Level_1..4` (mm), `CH_SCM_HeightTarget` (mm), per-corner delta, `HeightPlausible` flag |
| Scheduling | `Task_Level` 50 ms *(illustrative)*; WCET 1.0 ms *(illustrative)* |
| Calibration | Height zero offsets, deadband, corner divergence debounce, speed-gated aero limits, roll/pitch envelope — all *(illustrative)* |
| Failure modes | LIN dropout, height-sensor open/short, sensor zero drift, conflicting driver/VDC mode |
| DTC / UDS | `C1C00` *(illustrative)*, `U0100`; `0x19`, `0x31` height zero learn in SERVICE only |

**Implements:** `SWE1-SCM-001`, `REQ-SCM-FUN-002`, `REQ-SCM-FUN-004`. **Status**: Approved *(pending vehicle calibration)*.

### 6.4 `SWC-CH-SCM-VALVE` — Valve Block Lockout and Safe Hold

**Purpose:** drive fill and dump solenoids with current feedback, mutual-exclusion lockout, dual-inverted enable words and timed end-position confirmation; fail to safe hold (all valves closed) on any fault.

```mermaid
flowchart LR
  DELTA["Per corner height delta"] --> LOCK["Fill and dump mutual exclusion"]
  TANK["Tank pressure available"] --> LOCK
  EN{"Dual inverted enable and monitor pass"}
  LOCK --> EN
  EN -->|"YES"| DRV["Timed valve drive with current readback"]
  EN -->|"NO"| SAFE["Close all valves hold current height"]
  DRV --> CONF["Confirm height convergence and update DIA"]
  SAFE --> DTC["Dem event and yellow warning"]
```

```mermaid
flowchart TD
  START["50 ms valve runnable"] --> AVAIL{"Tank pressure available and heights plausible"}
  AVAIL -->|"NO"| HOLD["Clear enable words and close all valves"]
  AVAIL -->|"YES"| CONFLICT{"Fill and dump requested for same corner"}
  CONFLICT -->|"YES"| HOLD
  CONFLICT -->|"NO"| CUR{"Valve current within expected band"}
  CUR -->|"NO"| HOLD
  CUR -->|"YES"| DUTY{"On-time and duty within limit"}
  DUTY -->|"NO"| DER["Derate duty and close valve"]
  DUTY -->|"YES"| DRIVE["Energise selected valve within timed window"]
  HOLD --> DTC["Dem C1C00 plus freeze frame"]
  DER --> DTC
```

```mermaid
sequenceDiagram
  autonumber
  participant LVL as SWC CH SCM LEVEL
  participant SUP as SWC CH SCM SUPPLY
  participant VLV as SWC CH SCM VALVE
  participant DRV as Valve and compressor driver
  participant DIA as SWC CH SCM DIA
  LVL->>VLV: Corner FL fill request height delta
  SUP->>VLV: Tank pressure available
  VLV->>VLV: Mutual exclusion and dual inverted enable check
  VLV->>DRV: Energise FL fill valve with current readback
  Note over LVL,DIA: Inject valve current out of range
  DRV-->>VLV: Current above expected band beyond debounce
  VLV->>DRV: Clear enable words and close all valves
  VLV->>DIA: Dem event C1C00 valve circuit and yellow lamp
```

| Aspect | Specification |
|---|---|
| Inputs | Per-corner height delta from `LEVEL`, `TankAvailable` from `SUPPLY`, valve current readback and duty counters |
| Outputs | Fill/dump valve commands, dual-inverted valve-enable words, `CH_SCM_ValveCmd`, Dem events |
| Scheduling | `Task_Valve` 50 ms *(illustrative)*; WCET 0.8 ms *(illustrative)* |
| Calibration | Max valve on-time, duty cool-down, current expected band, end-position timeout, dual-inverted magic words |
| Failure modes | Stuck valve, coil open/short, current-sense drift, simultaneous fill/dump command, duty overrun |
| DTC / UDS | `C1C00` *(illustrative)*; `0x19`, `0x31` valve block leak test in SERVICE only |

**Implements:** `SWE1-SCM-001`, `REQ-SCM-SAF-003`, `REQ-SCM-DIA-003`. **Status**: Approved *(pending rig sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC *(illustrative)* | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `C1C00` | Tank pressure out of range, compressor stall/over-temperature, valve current fault, height implausibility or leak | `SUPPLY`, `LEVEL`, `VALVE` | Hold tank pressure and current height, inhibit valves, yellow warning | `0x19`, freeze frame; `0x31` leak/prime RID in SERVICE only |
| `U0100` | Lost communication with height sensor cluster or powertrain node | `DIA` | Exclude affected corner, hold axle | `0x19`, `0x14` |
| `U0121` | Lost or unauthenticated `ECU-CH-VDC` / `HPC-CENTRAL` advisory mode | `DIA`, `LEVEL` | Cancel advisory aero mode, retain driver height selection | `0x19`, `0x22` mode DID |
| `B1342` | ECU internal watchdog / dual-inverted enable fault | `VALVE`, `DIA` | Close all valves, hold current height, yellow warning | `0x19`, `0x14` |

**UDS service separation:** `0x27` SecurityAccess (seed-and-key) and `0x29` Authentication (APCE certificate / ACR challenge-response) are distinct services in [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-26); routines requiring elevated privilege reject requests authenticated only by `0x27` where `0x29` is mandated by OEM policy.

### 7.1 SWE.3 / SWE.4 code-level pattern (MISRA C:2025 / CERT C oriented)

```c
#include "E2E.h"
#include "Dem.h"
#include "Scm_Types.h"

#define SCM_VALVE_ENABLE_MAGIC   (0xA55AU)
#define SCM_VALVE_INVERSE        (0x5AA5U)
#define SCM_NUM_CORNERS          (4U)
#define SCM_OK                   (0U)
#define SCM_NOT_OK               (1U)

static uint16 Scm_ValveEnableWord;
static uint16 Scm_ValveInverseWord;

static void Scm_CloseAllValves(void)
{
    Scm_ValveEnableWord = 0U;
    Scm_ValveInverseWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Scm_ValveGate_50ms(const Scm_ValveReqType *req,
                         uint16 e2e_status,
                         uint8 tank_available,
                         uint8 height_plausible,
                         const uint16 valve_current[SCM_NUM_CORNERS])
{
    uint8 idx;
    uint8 ret = SCM_OK;

    if ((req == NULL_PTR) || (valve_current == NULL_PTR)) {
        Scm_CloseAllValves();
        Dem_ReportErrorStatus(DEM_EVENT_SCM_B1342, DEM_EVENT_STATUS_FAILED);
        return SCM_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (tank_available == 0U) || (height_plausible == 0U)) {
        Scm_CloseAllValves();
        Dem_ReportErrorStatus(DEM_EVENT_SCM_C1C00, DEM_EVENT_STATUS_FAILED);
        return SCM_NOT_OK;
    }
    for (idx = 0U; idx < SCM_NUM_CORNERS; ++idx) {
        if (((req->Fill[idx] != 0U) && (req->Dump[idx] != 0U)) ||
            (valve_current[idx] > SCM_VALVE_CURRENT_MAX)) {
            ret = SCM_NOT_OK;
            break;
        }
    }
    if (ret == SCM_OK) {
        Scm_ValveEnableWord = SCM_VALVE_ENABLE_MAGIC;
        Scm_ValveInverseWord = SCM_VALVE_INVERSE;
    } else {
        Scm_CloseAllValves();
        Dem_ReportErrorStatus(DEM_EVENT_SCM_VALVE, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **G1 — SCM is a functional/vECU allocation inside a regional ZCU.** Production active chassis systems are commonly coordinated by a central chassis platform with axle-local controllers, and `ASUS` + `SCM` + `CDC` may share one suspension controller package ([D2 web-evidence §4 G1](../web-evidence/02-chassis-braking-dynamics.md); [ZF electric park brake / chassis portfolio](https://www.zf.com/products/en/cars/products_64237.html), accessed 2026-12-26). `ECU-CH-SCM` remains the single source of truth for tank-pressure, ride-height supply, DTC ownership and `ATP`/`STP` coverage.
- **G6 — ASIL-B is not a settled classification.** The catalogue's `ASIL-B` *(illustrative)* for `ASUS`, `SCM`, `CDC`, `ARS`, `CAMB` must be re-run against OEM HARA because 48 V active chassis actuators deliver up to 1,400 Nm roll torque and > 1.5 kW peak per axle and are subject to UN R79 Annex 4 Auxiliary Steering Equipment failure tests at 100 m radius / 80 km/h ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), [Audi 48 V active roll portal](https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-sq7-tdi-48-volt-electrical-sub-system-with-electro-mechanical-active-r), accessed 2026-12-26). `HAZ-CH-SCM-001` explicitly records this open HARA item.
- **G9 — E2E Profile 4 payload budget.** Profile 4 adds a 12-byte header (16-bit length, 16-bit counter, CRC-32 poly 0xF4ACFB13, 32-bit explicit Data ID) supporting up to 4096 bytes user data; Profile 5 adds 3 bytes (8-bit counter, CRC-16 poly 0x1021, implicit 16-bit Data ID) ([AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26); independent engineering guidance reports the 12-byte P04 header consumes 19–60 percent of 20–64-byte CAN FD payloads and leaves LIN payload infeasible ([AUTOSAR E2E Profile 5 overview](https://piembsystech.com/autosar-e2e-profile-5), accessed 2026-12-26). For 50 ms SCM CAN FD frames, P05 is the right default; P04 is reserved for Ethernet/advisory high-integrity PDUs and cannot fit 8-byte Classic CAN or LIN frames. E2E is detection only; consumer timeout and reaction are mandatory.
- **G13 — mixed 12 V / 48 V supply independence.** Active chassis controllers draw 12 V Terminal 30 logic and 48 V Terminal 40 power; a shared 12 V eFuse fault could remove both logic and backup if not separated from `PWR-LV-CRITICAL` ([D2 web-evidence §4 G13](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). `REQ-SCM-SAF-004` and `REQ-SCM-ENV-003` therefore mandate supply FMEA and eFuse separation.
- **Software partitioning evidence.** Any ASIL-B coexistence with QM `ASUS`/`CDC` tasks in a shared ZCU requires MPU configuration review, worst-case response-time analysis, DMA/E2E/timeout fault injection and FFI evidence per [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html) and [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) (accessed 2026-12-26).

## References

All sources accessed **2026-12-26**:

1. [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) and [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) — G1, G4, G6, G9, G13; quantitative envelope table `[R25]`.
2. [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`WEB-A6`, `ZCU-RL`, `S32K3`, `CAN FD / LIN`, `ASIL-B`).
3. UN R79 steering equipment (2025/3, Annex 4 ASE) — https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng ; UN R10 EMC reference via UN R13-H Annex 6 — https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng
4. ISO 26262-5:2018 — https://www.iso.org/standard/68387.html ; ISO 26262-9:2018 (Clause 5.4.9, Table 1, Clause 6) — https://www.iso.org/standard/68391.html ; ISO 26262-6:2018 (7.4.9) — https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf ; FIT/FMEDA summary — https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf
5. AUTOSAR FO R24-11 E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf ; AUTOSAR CP R26-11 E2E Library — https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf
6. ISO/SAE 21434:2021 — https://www.iso.org/standard/70918.html ; ISO 14229-1:2026 — https://www.iso.org/standard/87962.html ; UN R156 01 series — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf
7. Active chassis production references: Audi 48 V electromechanical active roll stabilisation — https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-sq7-tdi-48-volt-electrical-sub-system-with-electro-mechanical-active-r ; ZF chassis products — https://www.zf.com/products/en/cars/products_64237.html ; NHTSA 48 V active suspension bulletin — https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf
8. Secondary E2E overhead corroboration — https://piembsystech.com/autosar-e2e-profile-5
9. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Diagram standard ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).

## Gaps and Calibration Ledger

- ASIL-B classification, `SG-CH-SCM-001`, 50 ms/100 ms cycles, 100 ms FTTI and safe-hold behaviour are *(illustrative)* / *(assumption)* pending OEM HARA (D2 G6), rig validation and supply FMEA (D2 G13).
- All DTC hex codes, E2E Data IDs, LIN frame IDs, CAN FD frame sizes, pressure hysteresis bounds, compressor derate/trip temperatures, valve on-time and duty limits, current bands and power/memory figures are *(illustrative)* / *(assumption)*.
- Open integration items: exact E2E profile per PDU and MaxDeltaCounter table, MPU/WCET FFI evidence for shared `ASUS`+`SCM`+`CDC` ZCU packaging, 12 V/48 V eFuse boundary with `PWR-LV-CRITICAL`, mechanical relief-valve rating and DoIP gateway routing.

