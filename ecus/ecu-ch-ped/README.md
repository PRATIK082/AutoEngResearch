# ECU-CH-PED ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped.md).

# ECU-CH-PED — Pedal Simulator / Pedal Feel ECU: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-CH-PED` · **Canonical name:** Pedal Simulator / Pedal Feel ECU · **Domain:** `D2 — Chassis, Braking & Dynamics` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `DERIVED` — `SAFETY-ISLAND` / `AURIX TC3x` / `CAN FD, redundant pedal sensors` / `ASIL-D` / `EDGE`
**Parent derivation:** [02-chassis-braking-dynamics.md](../domains/02-chassis-braking-dynamics.md) · [web-evidence/02-chassis-braking-dynamics.md](../web-evidence/02-chassis-braking-dynamics.md) · [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)
**Diagram standard:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`, quoted ASCII labels)
**Evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA, pedal-feel calibration and HIL sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-CH-PED` is the `SAFETY-ISLAND` ASIL-D brake-pedal simulator and redundant demand-sensing ECU. It reads two electrically and physically diverse pedal travel/force sensor channels, synthesises driver pedal feel through a spring/damper simulator plus force-feedback motor in brake-by-wire architectures, and publishes dual independent deceleration demands `CH_PED_Demand_a` (m/s²) and `CH_PED_Demand_b` (m/s²) with separate E2E Data IDs to `ECU-CH-EBCM`, `ECU-CH-BBW` and `ECU-CH-ESC`. On channel divergence, sensor fault or force-feedback motor fault it fails silent electronically and opens the hydraulic simulator isolation valve so the driver retains a direct pedal-to-hydraulic or independent backup path via `ECU-CH-BBW-RED` / `ECU-CH-EBCM` (D2 G2). UN R13-H 02 series (EU 2026/502) ETBS requirements govern electrical-energy-only service braking, including electrical storage for **8 full applications** and secondary braking on the **9th**, monitored storage, red warning when two independent circuits no longer ensure secondary performance, acoustic signal <= 60 s after red warning, and low-energy emergency function to <= 20 km/h within 60 s after acoustic ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26).

**Working concept in one paragraph.** After HSM secure boot and signed pedal-feel/variant binding, `SWC-CH-PED-DUAL` samples both pedal sensors with diverse sensing principles and checks range, slope, offset and cross-channel divergence; `SWC-CH-PED-FEEL` drives the simulator spring/force-feedback actuator to reproduce the calibrated force-travel curve and actively disengages the feedback actuator on fault; `SWC-CH-PED-DEMAND` maps dual travel channels to conservative deceleration demands with separate E2E Data IDs and timeout supervision; `SWC-CH-PED-SAFETY` provides an independent monitor core, dual-inverted electronic-demand enable, Dem/UDS diagnostics and the switchover command to the backup/hydraulic fallback path.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([D2 domain §1.2](../domains/02-chassis-braking-dynamics.md)) | Assessment for `ECU-CH-PED` | Placement consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI under 20 ms *(illustrative)*, fail-safe actuator loop | **PASS — binding.** Lost or unintended brake demand directly threatens service braking | Retain `SAFETY-ISLAND` `AURIX TC3x` with hardware diversity for dual pedal channels and independent watchdog |
| `G2` | Regional high-count I/O, local power switching | Not primary; pedal electronics are local to pedal box / booster assembly | Force-feedback motor driver and isolation solenoid remain local to `ECU-CH-PED` |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | `ECU-CH-BBW`, `ECU-CH-EBCM` and `ECU-CH-VDC` own vehicle-level braking; PED is demand source only |
| `G4` | Safety redundancy / variant portability | **PASS — conditional (G2).** Dual diverse sensors plus independent backup path must be physically evidenced | Separate 12 V `PWR-LV-CRITICAL` feed, separate E2E Data IDs and independent backup handover; DFA before decomposition credit |
| `G5` | Certified legacy algorithm or supplier packaging reuse | **Triggered.** Production pedal simulator is commonly integrated inside the electromechanical booster / integrated power brake assembly | `ECU-CH-PED` remains a functional allocation with its own safety goals, DTC ownership and `Implements` traces when co-packaged |

```mermaid
flowchart TD
  START["Candidate function PED pedal simulator"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH PED"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC advisory only"]
  ISLAND --> G4{"G4 diverse sensors and independent backup"}
  G4 -->|"YES"| DUAL["Dual diverse channels and hydraulic backup path"]
  G4 -->|"NO"| NODEC["Single channel no decomposition credit"]
  DUAL --> G5{"G5 integrated booster packaging"}
  NODEC --> G5
  G5 -->|"YES"| MERGE["Co package with BBW or EBCM keeping PED traces"]
  G5 -->|"NO"| KEEP["Keep standalone PED functional ID"]
```

### 1.2 Host, SoC class, stack, envelopes and variants

| Attribute | Value | Basis |
|---|---|---|
| Host | `SAFETY-ISLAND`, pedal-box / booster-mounted ECU with dual diverse sensor inputs, force-feedback motor driver and hydraulic isolation solenoid | Master catalogue §3 `DERIVED`; D2 `G1`, `G5` |
| SoC class | `AURIX TC3x`-class 32-bit lockstep safety MCU with HSM and hardware safety monitor *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R26-11/R24-11: OSEK/AUTOSAR OS, CAN FD COM, E2E Profile 5 (dual pedal demand, 3-byte overhead) and Profile 4 (high-integrity ADAS/supervision PDUs), SecOC, Dem/Dcm/FiM/NvM/WdgM, Csm/HSM secure boot | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D Safety Goals `SG-CH-PED-001` (prevent loss of driver brake demand) and `SG-CH-PED-002` (prevent unintended brake demand); ASIL-D reference PMHF under 10 FIT (10^-8/h), SPFM >= 99 percent, LFM >= 90 percent *(OEM HARA pending)* | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [TI FIT/FMEDA summary](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), accessed 2026-12-26 |
| FTTI / cycle | Safety FTTI 10–20 ms *(illustrative)*; 10 ms dual-demand task and 5 ms feel-loop task *(illustrative)*; ISO 26262-4 6.4.2 NOTE 3 explicitly uses a brake-by-wire power-supply safety mechanism for emergency operation tolerance interval | `REQ-CH-PERF-003`; [ISO 26262-4:2018](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26; D2 G11 |
| Power / envelope | 9.8–16 V main operating window *(source-quoted production booster envelope)*, 6 V cold-crank hold-up *(illustrative)*, `PWR-LV-CRITICAL` feed, ISO 16750-2 / LV 124 transient survival; supporting booster force up to 6.2 kN and motor mechanical power up to 450 W in integrated booster variants *(production envelope, not a PED motor requirement)* | [Bosch iBooster technical characteristics PDF](https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf), accessed 2026-12-26; `REQ-CH-ENV-002/003` |
| Thermal / EMC | -40 to +125 C junction grade *(assumption)*; -40 to +85 C ambient *(illustrative)*; UN R10 EMC compliance; feedback-motor thermal derate never blocks mechanical/hydraulic pedal fallback | `REQ-CH-ENV-001`, `REQ-CH-ENV-004` |
| Compute / memory | <= 20 percent CPU at 10 ms *(illustrative)*; 1–2 MB Flash, 128–256 KB RAM, 32 KB NvM calibration/DTC *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001`: pedal simulator integrated with electromechanical booster / IPB, 0.2–0.3 g regen feel blending and hydraulic fallback on electrical loss; `VAR-PSUV-001`: ADS/ADAS active-pedal mode with ISO 21448:2022 SOTIF gating; `VAR-CVAN-001`: commercial-vehicle pedal-feel map and ETBS reserve warning interaction | D2 §1.2, §6; [Bosch iBooster](https://bosch-mobility.com/en/solutions/braking-systems/ibooster), [Continental brake dossier](https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future), accessed 2026-12-26 |

```mermaid
flowchart LR
  subgraph DRV["Driver and mechanical path"]
    PEDAL["Brake pedal and pushrod"]
    S1["Travel sensor channel A"]
    S2["Force or travel sensor channel B diverse"]
    SIM["Pedal simulator spring and force feedback motor"]
    ISO["Hydraulic isolation and fallback valve"]
    MASTER["Master cylinder and hydraulic fallback"]
  end
  subgraph PED["ECU CH PED SAFETY ISLAND"]
    DUAL["SWC CH PED DUAL"]
    FEEL["SWC CH PED FEEL"]
    DEMAND["SWC CH PED DEMAND"]
    SAF["SWC CH PED SAFETY"]
  end
  subgraph ACT["Downstream braking"]
    BBW["ECU CH BBW and BBW RED"]
    EBCM["ECU CH EBCM or ESC"]
    VDC["ECU CH VDC"]
  end
  PEDAL --> S1 --> DUAL
  PEDAL --> S2 --> DUAL
  PEDAL --> SIM
  FEEL -->|"Force feedback current"| SIM
  DUAL -->|"Raw travel and force"| DEMAND
  DUAL -->|"Plausibility bitfield"| SAF
  DEMAND -->|"Dual demand E2E P05 separate Data IDs"| SAF
  SAF -->|"Guarded demand publication"| BBW
  SAF -->|"Guarded demand publication"| EBCM
  SAF -->|"Pedal state and fallback flag"| VDC
  SAF -->|"Fail silent isolation release"| ISO
  ISO --> MASTER
  MASTER --> EBCM
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-PED-001` | Dual-channel driver braking demand | Driver | IG_ON, `ARMED`, pedal travel > zero | Sample diverse sensor A/B -> plausibility -> mapped `CH_PED_Demand_a/b` with separate E2E Data IDs -> BBW/EBCM | ASIL-D | `UC-CH-001`, `REQ-CH-IF-002`, `ECU-CH-PED`, `ECU-CH-BBW` |
| `UC-PED-002` | Calibrated pedal-feel synthesis in BBW mode | Driver | `VAR-CEV-001`, BBW primary active, no pedal fault | Force-feedback motor tracks calibrated force-travel curve with current control and thermal derate | ASIL-D / QM actuator | `UC-CH-001`, `REQ-CH-FUN-002`, `ECU-CH-PED`, `ECU-CH-BBW` |
| `UC-PED-003` | Regen-blend pedal feel modulation | Driver + BEV | 0.2–0.3 g regen available from `ECU-PT-VCU` | Feel map adapts resistance to regen/friction split without altering deceleration demand; ABS cut-out restores base feel | ASIL-D | `UC-CH-001`, `REQ-CH-VAR-001`, `ECU-CH-PED`, `ECU-PT-VCU` |
| `UC-PED-004` | Dual-channel divergence or stuck sensor fallback | Driver / workshop | `> 10 percent` divergence for `> 30 ms` *(illustrative)* or sensor out of range | Disable electronic demand, release simulator isolation to hydraulic/backup path via `ECU-CH-BBW-RED`, yellow warning and Dem freeze frame | ASIL-D | `UC-CH-012`, `REQ-CH-SAF-001`, `ECU-CH-PED`, `ECU-CH-BBW-RED` |
| `UC-PED-005` | ADS active-pedal / SOTIF confidence gating | `ECU-CH-CA` / ADS | `VAR-PSUV-001`, ODD valid and SOTIF confidence above threshold | Active-pedal target gated by E2E/SecOC and confidence; loss cancels active-pedal authority and returns driver feel immediately | ASIL-D + ISO 21448:2022 | `UC-CH-005`, `REQ-CH-FUN-004`, `ECU-CH-PED`, `ECU-CH-CA` |
| `UC-PED-006` | Workshop sensor zero learn and diagnostics | Workshop | Stationary, authenticated `0x27` or `0x29`, pedal released | `0x31` zero-learn/travel-characterisation routine, `0x19` freeze-frame readout, RXSWIN DID | ASIL-D | `UC-CH-012`, `REQ-CH-DIA-001..003`, `ECU-CH-PED` |

```mermaid
stateDiagram-v2
  [*] --> BOOT
  BOOT --> INIT_CAL : hsm_boot_ok_and_signed_feel_map
  BOOT --> FALLBACK : boot_or_calibration_fault
  INIT_CAL --> ARMED : dual_channels_plausible_and_isolation_ok
  INIT_CAL --> FALLBACK : sensor_or_isolation_fault
  ARMED --> DEMAND_ACTIVE : pedal_travel_above_zero
  DEMAND_ACTIVE --> FEEL_ACTIVE : bbw_primary_active_and_motor_ok
  FEEL_ACTIVE --> DEMAND_ACTIVE : motor_derate_or_regen_exit
  DEMAND_ACTIVE --> ARMED : pedal_released
  FEEL_ACTIVE --> ACTIVE_PEDAL : authenticated_ads_request_and_confidence_ok
  ACTIVE_PEDAL --> FEEL_ACTIVE : odd_exit_or_confidence_drop
  DEMAND_ACTIVE --> FALLBACK : divergence_or_stuck_sensor_or_supply_loss
  FEEL_ACTIVE --> FALLBACK : feedback_motor_fault
  ACTIVE_PEDAL --> FALLBACK : dual_channel_fault
  FALLBACK --> ARMED : authenticated_repair_and_self_test_pass
```

---

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows follow the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-FUN-001` | SYS.1 / SWE.1 | Acquire two diverse pedal sensor channels and publish independent `CH_PED_Demand_a` (m/s²) and `CH_PED_Demand_b` (m/s²) with separate E2E Data IDs | D2 §6 `ECU-CH-PED` signal contract; `REQ-CH-IF-002` | ASIL-D / P0 | `REQ-CH-IF-002`, `UC-CH-001` | `ATP-PED-001` pedal rig; `UTP-PED-DUAL-001` | `UC-PED-001` |
| `REQ-PED-FUN-002` | SWE.1 / SWE.3 | Synthesise calibrated pedal force-travel feel via spring/damper and force-feedback motor in BBW mode, including regen-blend adaptation without altering deceleration demand | D2 §1.2; `REQ-CH-FUN-003` | ASIL-D *(demand)* / QM–ASIL-B *(feel actuator)* / P1 | `REQ-CH-FUN-003` | `ITP-PED-002` feel rig | `UC-PED-002`, `UC-PED-003` |
| `REQ-PED-FUN-003` | SWE.1 | On dual-channel divergence, stuck sensor or feedback-motor fault, fail silent electronically and open the simulator isolation path to the hydraulic/independent backup brake path | D2 G2; `REQ-CH-SAF-001` | ASIL-D / P0 | `REQ-CH-SAF-001` | `STP-PED-002` fault injection | `UC-PED-004` |
| `REQ-PED-FUN-004` | SWE.1 | Gate ADS active-pedal requests on ODD validity, E2E/SecOC and SOTIF confidence; cancel active-pedal authority on confidence loss while preserving driver demand | ISO 21448:2022; `REQ-CH-SAF-004` | ASIL-D / P0 | `REQ-CH-FUN-004`, `REQ-CH-VAR-002` | `STP-PED-004` SOTIF trigger injection | `UC-PED-005` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-PERF-001` | SYS.2 / SWE.2 | Run dual-demand task at <= 10 ms and feel loop at 5 ms *(illustrative)* with bounded jitter and no overrun; CAN FD dual pedal cycle < 10 ms *(illustrative 01c backlog item)* | D2 §3 quantitative envelope; web-evidence G11 per-goal FTTI | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-PED-003` OS timing and bus trace | `UC-PED-001` |
| `REQ-PED-PERF-002` | SYS.1 / SWE.3 | Detect and react to pedal-channel divergence or stuck sensor within 10–20 ms FTTI *(illustrative)* before unsafe demand persists | `SG-CH-PED-001/002` FTTI budget *(assumption)* | ASIL-D / P0 | `REQ-CH-SAF-001` | `STP-PED-002` HIL fault injection | `UC-PED-004` |
| `REQ-PED-PERF-003` | SYS.1 | Support full autonomous pressure build of about 120 ms in integrated electromechanical booster variants *(source-quoted production envelope)* with pedal feel matching driver expectation | [Bosch press kit](https://www.bosch-presse.de/pressportal/de/media/pressemappen/press_kit_180288_en.pdf), accessed 2026-12-26; D2 §3 `[R16]` | ASIL-D / P1 | `REQ-CH-PERF-001` | `ATP-PED-002` booster/pedal integration | `UC-PED-002`, `UC-PED-003` |
| `REQ-PED-PERF-004` | SYS.2 | Provide electrical energy reserve monitoring interface to EBCM/BBW supporting 8 full applications plus 9th secondary under ETBS | [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-001` | `ATP-PED-003` ETBS warning-ladder integration | `UC-PED-004` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-SAF-001` | SYS.1 | `SG-CH-PED-001`: prevent loss of driver brake demand; `SG-CH-PED-002`: prevent unintended brake demand; FTTI 10–20 ms *(illustrative)*; safe state = fail-silent electronic demand plus hydraulic/independent backup path and yellow warning | HARA of loss/unintended deceleration *(assumption)* | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-CH-PED-001` | `ATP-PED-001`, `STP-PED-002` | `UC-PED-004` |
| `REQ-PED-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware targets PMHF under 10 FIT, SPFM >= 99 percent, LFM >= 90 percent using lockstep core, diverse sensor AFEs, dual-inverted demand enable, independent watchdog and critical supply | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-002`, `REQ-CH-PERF-005` | `STP-PED-005` FMEDA and fault injection | `UC-PED-004` |
| `REQ-PED-SAF-003` | SWE.1 / SWE.3 | Dual-inverted electronic-demand enable words, independent monitor-core cross-check of channel A/B divergence and travel/force plausibility before publishing any demand | ISO 26262-6/9 defensive and FFI patterns | ASIL-D / P0 | `REQ-CH-SAF-001`, `MOD-CH-001` | `UTP-PED-SAF-001`, `ITP-PED-003` | `UC-PED-001`, `UC-PED-004` |
| `REQ-PED-SAF-004` | SYS.2 | Prevent shared 12 V eFuse or booster supply fault from removing both electronic demand and backup hydraulic path; verify DFA before claiming `B(D)+B(D)` with `ECU-CH-BBW-RED` | [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html), accessed 2026-12-26; D2 G2, G13 | ASIL-D / P0 | `REQ-CH-SAF-005`, `REQ-CH-ENV-003` | `STP-PED-006` supply FMEA and DFA | `UC-PED-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images, rollback protection and signed pedal-feel/variant calibration before electronic demand is enabled | UN R155 / [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-PED-007` unsigned-image test | `UC-PED-006` |
| `REQ-PED-SEC-002` | SYS.2 / SWE.2 | Protect `CH_PED_Demand_a/b` PDUs with AUTOSAR E2E Profile 5 and distinct Data IDs; protect ADS active-pedal requests with SecOC MAC and freshness | `REQ-CH-SEC-002`, spoofing/replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-PED-004` replay/MAC mismatch | `UC-PED-005` |
| `REQ-PED-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` feel-map writes and `0x31` sensor zero-learn routines unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is stationary with pedal released *(assumption)* | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); `REQ-CH-SEC-004` | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-PED-005` negative-response test | `UC-PED-006` |
| `REQ-PED-SEC-004` | SYS.2 | Block OTA activation while `DEMAND_ACTIVE`, `FEEL_ACTIVE` or `ACTIVE_PEDAL` is set; report RXSWIN and calibration-signature DIDs to `ECU-SY-VHM` / `ECU-SY-UCM` | UN R156 01 series (in force 2026-06-04) | ASIL-D / SEC-P1 | `REQ-CH-SEC-003`, `REQ-CH-DIA-005` | `ATP-PED-004` OTA inhibition test | `UC-PED-006` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-PED-005` UDS conformance | `UC-PED-006` |
| `REQ-PED-DIA-002` | SWE.1 | Store DTC plus freeze frame for channel A/B divergence, stuck sensor, sensor open/short, force-feedback motor fault, isolation-solenoid fault, E2E/SecOC loss and lost communication; drive yellow brake warning | D2 §6 `ECU-CH-PED` failure modes; `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-PED-002` fault injection | `UC-PED-004` |
| `REQ-PED-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for dual sensor zero learn, travel-force characterisation and isolation-valve function test only under authenticated workshop safing | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-PED-006` routine test | `UC-PED-006` |
| `REQ-PED-DIA-004` | SYS.2 | Report RXSWIN, part-number, calibration-signature and pedal-channel-status DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified brake-demand software | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-PED-004` RXSWIN check | `UC-PED-006` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, bind the signed pedal-feel map to the integrated electromechanical booster / IPB variant, with 0.2–0.3 g regen-blend feel adaptation and hydraulic fallback | `REQ-CH-VAR-001`; D2 §1.2 `[R16]`–`[R19]` | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-PED-005` BEV feel/blend validation | `UC-PED-002`, `UC-PED-003` |
| `REQ-PED-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable authenticated ADS active-pedal mode with ISO 21448:2022 SOTIF confidence cancellation and immediate driver-feel restoration | `REQ-CH-VAR-002` | ASIL-D / P0 | `REQ-CH-VAR-002`, `REQ-CH-SAF-004` | `STP-PED-004` SOTIF trigger injection | `UC-PED-005` |
| `REQ-PED-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure commercial-vehicle force-travel curve, sensor ranges and ETBS warning interaction via signed variant coding | `REQ-CH-VAR-003` | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-PED-006` commercial vehicle test | `UC-PED-001`, `UC-PED-004` |
| `REQ-PED-VAR-004` | SWE.2 / SWE.3 | Preserve one signed variant-coding source of truth so co-packaging with `ECU-CH-BBW` or `ECU-CH-EBCM` never drops PED safety goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004`, D2 G1 | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-PED-007` variant-matrix audit | `UC-PED-006` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-IF-001` | SYS.2 / SWE.2 | Protect dual pedal-demand PDUs with AUTOSAR E2E Profile 5 (8-bit counter, 16-bit CRC poly 0x1021, implicit 16-bit Data ID, 3-byte overhead) using two distinct Data IDs; use Profile 4 only for high-integrity supervision PDUs where payload permits | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; D2 G9 | ASIL-D / P0 | `REQ-CH-IF-001`, `REQ-CH-IF-002` | `ITP-PED-004` CRC/counter injection | `UC-PED-001`, `UC-PED-005` |
| `REQ-PED-IF-002` | SWE.2 / SWE.3 | Budget 64-byte CAN FD frames: P05 uses 3 bytes leaving up to 61 bytes; P04 uses 12 bytes leaving up to 52 bytes before SecOC freshness/MAC; 8-byte Classic CAN frames shall use P05 only (5 bytes user data) and never P04 *(illustrative frame size)* | D2 G9; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-IF-001`, D2 G9 | `ITP-PED-008` bus-load and payload audit | `UC-PED-001` |
| `REQ-PED-IF-003` | SWE.1 | Publish `CH_PED_Demand_a` (m/s²), `CH_PED_Demand_b` (m/s²), `CH_PED_FeedbackTrq` (Nm), `CH_PED_Travel` (mm) and `CH_PED_BackupReq` (bool) with explicit units, integer scaling and MaxDeltaCounter/timeout supervision | D2 §6 `ECU-CH-PED` signal list | ASIL-D / P0 | `REQ-CH-IF-002`, D2 §6 | `ITP-PED-002` signal matrix check | `UC-PED-001`, `UC-PED-004` |
| `REQ-PED-IF-004` | SWE.1 | Accept ADS active-pedal and regen-availability PDUs only with valid E2E + SecOC and heartbeat <= 100 ms *(illustrative)*; on timeout cancel ADS authority or regen feel adaptation only | `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-PED-004` heartbeat loss | `UC-PED-003`, `UC-PED-005` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot create phantom pedal demand or disable the fallback isolation path | UN R13-H Annex 6 §4.3 UN R10 reference | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-PED-008` EMC chamber | `UC-PED-004` |
| `REQ-PED-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, 6 V cold-crank dip *(illustrative)* and jump-start without losing NvM calibration or entering an unsafe demand state | `REQ-CH-ENV-002`; 9.8–16 V production booster envelope `[R16]` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-PED-009` supply transient bench | `UC-PED-004` |
| `REQ-PED-ENV-003` | SYS.2 / HWE | Feed PED critical rail from `PWR-LV-CRITICAL` independent of comfort shedding; one eFuse trip shall never remove both PED demand and `ECU-CH-BBW-RED` backup actuator power | `REQ-CH-ENV-003`, D2 G2/G13 | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-PED-006` supply FMEA | `UC-PED-004` |
| `REQ-PED-ENV-004` | HWE / SWE.1 | Thermally derate force-feedback motor current above calibrated motor temperature *(illustrative)* while keeping the pedal-to-hydraulic mechanical fallback unobstructed | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-PED-007` thermal soak | `UC-PED-002`, `UC-PED-004` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `**Status**: Approved`, `**Implements**:` directives); local toolchain paths remain plain-code references only.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-PED-001` | UN R13-H 02 ETBS demand-source envelope, UN R10 EMC, UN R155/R156 governance and dual-channel demand contract | `REQ-CH-IF-002`, `REQ-CH-SAF-001` | `ATP-PED-DOM-001` | Regulatory and domain-goal completeness | **Status**: Approved |
| `SYS.1` | `SYS1-PED-001` | Item definition and safety goals `SG-CH-PED-001/002` (loss/unintended brake demand) with per-goal FTTI and fallback safe state | `REQ-PED-SAF-001`, `REQ-PED-PERF-002` | `ATP-PED-001`, `ATP-PED-002` | HARA, dual-channel demand, feel envelope | **Status**: Approved |
| `HAZ` | `HAZ-CH-PED-001` | Hazard: stuck, divergent or phantom pedal demand causes loss of service braking or unintended deceleration; ASIL-D *(assumption pending OEM HARA)* | `REQ-PED-SAF-001`, `REQ-PED-SAF-004` | `ATP-PED-001`, `STP-PED-002` | Hazard-to-goal trace and backup independence | **Status**: Approved |
| `SYS.2` | `SYS2-PED-001` | Allocate <= 10 ms dual-demand task, 5 ms feel loop, diverse AFEs, dual-inverted demand enable and E2E/SecOC to `ECU-CH-PED` | `REQ-PED-FUN-001`..`003`, `REQ-PED-IF-001` | `STP-PED-001` | TSR allocation, timing, isolation handover | **Status**: Approved |
| `SYS.2` | `SYS2-PED-002` | Terminate UDS `0x27` / `0x29` in isolated diagnostics partition; HSM secure boot and OTA inhibition | `REQ-PED-SEC-001`..`004` | `STP-PED-003` | TARA, replay, signed A/B rollback | **Status**: Approved |
| `HWE` | `HWE-PED-001` | Lockstep `AURIX TC3x`-class MCU, HSM, diverse pedal sensor AFEs, force-feedback motor driver with current sense, isolation solenoid, dual-rated supply, watchdog | `REQ-PED-SAF-002`, `REQ-PED-ENV-001`..`004` | `STP-PED-005`, `STP-PED-009` | FMEDA, EMC, thermal, transient, DFA | **Status**: Approved |
| `SWE.1` | `SWE1-PED-001` | Software safety requirements: dual E2E Data ID checks, channel A/B divergence, travel/force plausibility, dual-inverted demand enable, Dem reporting | `REQ-PED-FUN-003`, `REQ-PED-SAF-003`, `REQ-PED-DIA-002` | `ITP-PED-001`, `UTP-PED-001` | SSR bidirectional trace, E2E injection | **Status**: Approved |
| `SWE.2` | `SWE2-PED-001` / `ARCH-PED-001` | Partition 4 SWCs on AUTOSAR CP: `PedDual_SW`, `PedFeel_SW`, `PedDemand_SW`, `PedSafety_SW`; RTE/VFB, E2E Transformer, SecOC, WdgM, Dem/Dcm | `REQ-PED-IF-002`, `REQ-PED-SAF-004`, `REQ-PED-VAR-004` | `ITP-PED-002`, `ITP-PED-008` | FFI, payload budget, scheduling | **Status**: Approved |
| `SWE.3` | `SWE3-PED-001` / `MOD-PED-001` | Module design: `DualSample_10ms`, `FeelCtrl_5ms`, `DemandMap_10ms`, `DivergenceMon_10ms`, `SafeGate_10ms`, `PedDiag_20ms` | `REQ-PED-FUN-002`, `REQ-PED-PERF-004`, `REQ-PED-DIA-003` | `UTP-PED-002`, `UTP-PED-003` | Control-flow, debounce, boundary values | **Status**: Approved |
| `SWE.4` | `SWE4-PED-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, dual-inverted enable, E2E check before use, Dem reporting | `REQ-PED-SAF-003`, `REQ-PED-IF-001` | `UTP-PED-004` | Unit MC/DC, static analysis, compiler warnings | **Status**: Approved |

**Implements directives:** `SWE1-PED-001` **Implements**: `SYS2-PED-001`, `SYS2-PED-002`; `ARCH-PED-001` **Implements**: `SWE1-PED-001`; `MOD-PED-001` **Implements**: `ARCH-PED-001`; `SWE4-PED-001` **Implements**: `MOD-PED-001`. **Status**: Approved *(target gates pending OEM HARA, pedal-feel calibration and HIL sign-off)*.

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1`/`HAZ` intent against regulation and HARA; `STP` verifies `SYS.2`/`HWE` allocation and hardware mechanisms; `ITP` verifies `SWE.1`/`SWE.2` integration, E2E/SecOC, UDS and payload budgets; `UTP` verifies `SWE.3`/`SWE.4` runnables and defensive code.

```mermaid
flowchart LR
  DOM["DOM PED 001"] --> SYS1["SYS1 PED 001"]
  SYS1 --> HAZ["HAZ CH PED 001"]
  HAZ --> SYS2["SYS2 PED 001 to 002"]
  SYS2 --> HWE["HWE PED 001"]
  SYS2 --> SWE1["SWE1 PED 001"]
  SWE1 --> ARCH["ARCH PED 001"]
  ARCH --> MOD["MOD PED 001"]
  MOD --> SWE4["SWE4 PED 001"]
  ATP["ATP PED 001 to 007"] -. verifies .-> SYS1
  STP["STP PED 001 to 009"] -. verifies .-> HWE
  ITP["ITP PED 001 to 008"] -. verifies .-> ARCH
  UTP["UTP PED 001 to 004"] -. verifies .-> SWE4
```

### 4.1 E2E Profile 4 payload budget (D2 G9)

| Frame class | Cycle *(illustrative)* | Frame payload | E2E profile | E2E header | SecOC overhead *(illustrative)* | Payload left for signals | Safe reaction on protection failure |
|---|---|---|---|---|---|---|---|
| Dual pedal demand A/B CAN FD | < 10 ms | 64 bytes | P05 with two Data IDs | 3 bytes each | 0 bytes | 61 bytes per PDU | Fail silent electronic demand, open isolation to hydraulic/backup |
| ADS active-pedal supervision CAN FD | <= 100 ms | 64 bytes | P04 | 12 bytes | 4 + 8 bytes | 40 bytes | Cancel ADS authority, restore driver feel immediately |
| Integrated booster / regen status CAN FD | 2–5 ms | 64 bytes | P05 | 3 bytes | 0–12 bytes | 49–61 bytes | Disable regen feel adaptation, keep driver demand |
| Classic CAN legacy dual demand | 10–20 ms | 8 bytes | **P05 only** | 3 bytes | 0 bytes | 5 bytes | P04 cannot fit; never configure P04 on 8-byte PDUs |

MaxDeltaCounter, timeout and consumer reaction are configured per PDU; E2E is detection only ([AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26).

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (dual pedal sensor driver, force-feedback/isolation driver) -> MCAL. The feel actuator is physically and software-partitioned from the ASIL-D demand path so a motor fault cannot corrupt dual demand.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer"]
    DUAL["SWC CH PED DUAL ASIL D"]
    DEMAND["SWC CH PED DEMAND ASIL D"]
    FEEL["SWC CH PED FEEL QM to ASIL B"]
    SAF["SWC CH PED SAFETY ASIL D"]
  end
  subgraph RTE["RTE and VFB"]
    E2ET["E2E Transformer P05 and P04"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables MPU guarded"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM feel map and variant coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    SENSD["Dual diverse pedal sensor AFE driver"]
    ACTD["Force feedback motor and isolation solenoid driver"]
    CANFD["CAN FD chassis driver"]
  end
  SENSD --> VFB
  CANFD --> E2ET --> SECOC --> VFB
  VFB <--> DUAL
  VFB <--> DEMAND
  VFB <--> FEEL
  VFB <--> SAF
  DUAL -->|"travel force raw"| DEMAND
  DUAL -->|"plausibility"| SAF
  DEMAND -->|"raw dual demand"| SAF
  FEEL -->|"motor current limit status"| SAF
  SAF -->|"guarded demand and isolation command"| ACTD
  SAF -->|"guarded dual demand"| E2ET
  DEM <--> SAF
  DCM <--> SAF
  NVM <--> FEEL
  NVM <--> SAF
  WDG --> SAF
```

| SWC ID | Role | D2 ancestor SWC | ASIL / partition | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-PED-DUAL` | Dual diverse sensor acquisition, range/slope/offset check, divergence detection | `SWC-CH-PED-DUAL` | ASIL-D, CP | `Task_Dual` 10 ms (2 ms ADC ISR) | 0.8 ms |
| `SWC-CH-PED-FEEL` | Force-travel feel synthesis, regen-blend adaptation, motor thermal derate | `SWC-CH-PED-FEEL` | QM–ASIL-B *(illustrative)*, MPU-isolated CP | `Task_Feel` 5 ms | 0.9 ms |
| `SWC-CH-PED-DEMAND` | Map dual travel channels to conservative `CH_PED_Demand_a/b` with distinct Data IDs | `SWC-CH-PED-DEMAND` | ASIL-D, CP | `Task_Demand` 10 ms | 0.7 ms |
| `SWC-CH-PED-SAFETY` | Independent monitor, dual-inverted demand enable, isolation switchover, E2E/SecOC/UDS/Dem | `SWC-CH-PED-SAFETY` | ASIL-D / SEC, lockstep monitor core | `Task_Safe` 10 ms + event UDS | 0.8 ms |

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies its architecture, decision flowchart with explicit fail-safe branch, sequence diagram, interface/scheduling/calibration/failure-mode/DTC contract and `**Implements**:` / `**Status**: Approved` directives.

### 6.1 `SWC-CH-PED-DUAL` — Diverse Dual-Channel Sensor Acquisition

**Purpose:** sample two physically and electrically diverse pedal sensor channels, convert to travel/force, and detect open/short, stuck, offset and cross-channel divergence within FTTI.

```mermaid
flowchart LR
  A["Sensor A travel channel"] --> ADA["AFE A range and ratiometric check"]
  B["Sensor B force or travel channel"] --> ADB["AFE B range and ratiometric check"]
  ADA --> PLAUS["Cross channel mapping and divergence check"]
  ADB --> PLAUS
  PLAUS -->|"OK"| PUB["Publish travel A B and force to DEMAND"]
  PLAUS -->|"FAULT"| SAFE["Publish fault bitfield to SAFETY and disable feel"]
```

```mermaid
flowchart TD
  START["10 ms dual sensor runnable"] --> RNG{"A and B within calibrated voltage range"}
  RNG -->|"NO"| OPEN["Open or short suspect start debounce"]
  OPEN --> DB{"Fault persistent beyond debounce"}
  DB -->|"YES"| DTC["Set channel DTC C0040 to C0042 and request FALLBACK"]
  DB -->|"NO"| START
  RNG -->|"YES"| STUCK{"Channel slope above minimum movement"}
  STUCK -->|"NO"| STUCKDB{"Pedal commanded motion without sensor change"}
  STUCKDB -->|"YES"| DTC
  STUCKDB -->|"NO"| DIV{"A vs B mapped demand divergence within limit"}
  STUCK -->|"YES"| DIV
  DIV -->|"NO"| DTC
  DIV -->|"YES"| OK["Publish validated dual travel and force"]
```

```mermaid
sequenceDiagram
  autonumber
  participant AFE as Dual sensor AFE driver
  participant DUAL as SWC CH PED DUAL
  participant DEMAND as SWC CH PED DEMAND
  participant SAF as SWC CH PED SAFETY
  AFE->>DUAL: Sample channel A and B 10 ms
  DUAL->>DUAL: Range slope and divergence checks
  DUAL->>DEMAND: Validated travel A B and force
  Note over AFE,SAF: Inject channel B stuck at idle voltage
  AFE-->>DUAL: Channel A moves channel B constant
  DUAL->>DUAL: Divergence exceeds 10 percent for 30 ms illustrative
  DUAL->>SAF: C0041 divergence fault and FALLBACK request
  SAF->>SAF: Clear demand enable and open hydraulic isolation
```

| Aspect | Specification |
|---|---|
| Inputs | Channel A travel sensor, channel B force/diverse travel sensor, 2 ms ADC timestamps, signed sensor-offset calibration |
| Outputs | Validated travel A/B (mm), force (N), `ChannelPlausibility` bitfield, Dem events |
| Scheduling | 2 ms ADC ISR, 10 ms runnable *(illustrative)*; WCET 0.8 ms *(illustrative)* |
| Calibration | Voltage ranges, ratiometric ratio, stuck-sensor debounce, divergence > 10 percent / 30 ms *(illustrative)*, zero offsets |
| Failure modes | Sensor open/short, stuck track, offset drift, ratiometric supply loss, common-cause mechanical linkage fault |
| DTC / UDS | `C0040`–`C0042` *(illustrative)*; `0x19` freeze frame, `0x31` zero learn in SERVICE |

**Implements:** `SWE1-PED-001`, `REQ-PED-FUN-001`, `REQ-PED-SAF-003`. **Status**: Approved *(pending pedal rig calibration)*.

### 6.2 `SWC-CH-PED-FEEL` — Pedal Feel Synthesis and Thermal Derate

**Purpose:** drive the simulator force-feedback actuator to reproduce the signed force-travel curve, adapt feel to regen-blend state, and derate/trip motor current without obstructing the mechanical/hydraulic fallback path.

```mermaid
flowchart LR
  TRAVEL["Validated pedal travel"] --> MAP["Signed force travel curve"]
  REGEN["Regen blend state from VCU"] --> ADAPT["Feel adaptation gain"]
  MAP --> ADAPT
  ADAPT --> CTRL["Force feedback current control"]
  TEMP["Motor temperature"] --> THERM{"Below derate threshold"}
  THERM -->|"YES"| CTRL
  THERM -->|"NO"| DER["Current derate or trip and release feel"]
  CTRL --> OUT["Motor current command"]
  DER --> OUT
```

```mermaid
flowchart TD
  IN["5 ms feel control runnable"] --> FAULT{"Dual channel plausibility OK"}
  FAULT -->|"NO"| OFF["Disable force feedback and release isolation to fallback"]
  FAULT -->|"YES"| TEMP{"Motor temperature above trip"}
  TEMP -->|"YES"| OFF
  TEMP -->|"NO"| CUR{"Motor current within envelope"}
  CUR -->|"NO"| DER["Derate current and set feel degraded flag"]
  CUR -->|"YES"| TRK["Track force travel target with current loop"]
  DER --> PUB["Publish feedback torque and derate status"]
  TRK --> PUB
  OFF --> DTC["Dem motor fault and yellow warning"]
```

```mermaid
sequenceDiagram
  autonumber
  participant DUAL as SWC CH PED DUAL
  participant VCU as ECU PT VCU
  participant FEEL as SWC CH PED FEEL
  participant ACT as Force feedback driver
  participant SAF as SWC CH PED SAFETY
  DUAL->>FEEL: Validated travel A B
  VCU->>FEEL: Regen availability E2E P05
  FEEL->>FEEL: Force travel curve and blend gain
  FEEL->>ACT: Motor current command 5 ms
  Note over DUAL,SAF: Inject feedback motor over-temperature
  ACT-->>FEEL: Motor temperature above trip
  FEEL->>ACT: Zero motor current and release feel
  FEEL->>SAF: Feel degraded flag with demand path intact
```

| Aspect | Specification |
|---|---|
| Inputs | Validated pedal travel/force, regen availability from `ECU-PT-VCU`, motor current and temperature |
| Outputs | `CH_PED_FeedbackTrq` (Nm), feedback motor current command, feel-degraded flag |
| Scheduling | `Task_Feel` 5 ms *(illustrative)*; WCET 0.9 ms *(illustrative)*; MPU-isolated from ASIL-D demand partition |
| Calibration | Force-travel map, regen-blend gain, hysteresis, motor current limit, thermal derate/trip thresholds *(illustrative)* |
| Failure modes | Motor open/short, over-temperature, current-sense drift, feel map mismatch, isolation solenoid stuck |
| DTC / UDS | `C0042` *(illustrative)* feel actuator fault; `0x19`, `0x31` travel characterisation RID |

**Implements:** `SWE1-PED-001`, `REQ-PED-FUN-002`, `REQ-PED-ENV-004`. **Status**: Approved *(pending feel calibration)*.

### 6.3 `SWC-CH-PED-DEMAND` — Dual Deceleration Demand Mapping

**Purpose:** map the two independent pedal travel channels into conservative deceleration demands with separate E2E Data IDs, zero-point clamping and explicit saturation, without allowing feel-actuator state to alter demand.

```mermaid
flowchart LR
  A["Travel channel A mm"] --> MAPA["Demand curve A m/s2"]
  B["Travel channel B mm"] --> MAPB["Demand curve B m/s2"]
  MAPA --> CONS["Conservative demand arbitration min or plausibility bound"]
  MAPB --> CONS
  ADS["ADS active pedal request"] --> GATE{"ODD and confidence valid"}
  GATE -->|"YES"| CONS
  GATE -->|"NO"| CANCEL["Cancel ADS target keep driver demand"]
  CONS --> P1["Port CH_PED_Demand_a Data ID A"]
  CONS --> P2["Port CH_PED_Demand_b Data ID B"]
  CANCEL --> P1
  CANCEL --> P2
```

```mermaid
flowchart TD
  IN["10 ms demand mapping"] --> PLAUS{"Dual channels plausible"}
  PLAUS -->|"NO"| SAFE["Set demand zero and request FALLBACK"]
  PLAUS -->|"YES"| SAT{"Mapped demand within calibrated max decel"}
  SAT -->|"NO"| CLIP["Saturate to max decel and set saturation flag"]
  SAT -->|"YES"| OK["Publish Demand_a and Demand_b"]
  CLIP --> OK
  SAFE --> OUT["Pass to SAFETY gate"]
  OK --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant DUAL as SWC CH PED DUAL
  participant DEMAND as SWC CH PED DEMAND
  participant SAF as SWC CH PED SAFETY
  participant BBW as ECU CH BBW
  DUAL->>DEMAND: Validated travel A B
  DEMAND->>DEMAND: Independent demand curves and saturation
  DEMAND->>SAF: Demand_a and Demand_b with separate Data IDs
  SAF->>BBW: Dual guarded CAN FD P05 PDUs
  Note over DUAL,BBW: Inject ADS active pedal confidence drop
  DUAL-->>DEMAND: ODD exit and low confidence
  DEMAND->>SAF: Cancel ADS target preserve driver demand
  SAF->>BBW: Updated dual driver demand PDUs
```

| Aspect | Specification |
|---|---|
| Inputs | Validated travel A/B, signed demand curves, ADS active-pedal target and confidence DID |
| Outputs | `CH_PED_Demand_a`, `CH_PED_Demand_b` (m/s²), saturation flag, ADS cancellation flag |
| Scheduling | `Task_Demand` 10 ms *(illustrative)*; WCET 0.7 ms *(illustrative)* |
| Calibration | Travel-to-deceleration curves per channel, max deceleration clamp, zero deadband, conservative selection policy *(illustrative)* |
| Failure modes | Divergent mapping, calibration mismatch, stale ADS target, saturation masking a sensor fault |
| DTC / UDS | `C0040`, `U0293` *(illustrative)*; `0x19` freeze frame, `0x22` dual-channel DID |

**Implements:** `SWE1-PED-001`, `REQ-PED-FUN-001`, `REQ-PED-IF-003`. **Status**: Approved *(pending HIL calibration)*.

### 6.4 `SWC-CH-PED-SAFETY` — Independent Gate, Fallback Switchover and Diagnostics

**Purpose:** monitor demand plausibility on an independent lockstep core with dual-inverted enable words, command the fail-silent isolation/handover to hydraulic or `ECU-CH-BBW-RED` backup, and own E2E/SecOC/UDS/Dem and signed variant coding.

```mermaid
flowchart LR
  DEM["Raw dual demand A B"] --> MON{"Independent monitor cross check"}
  PLAUS["Dual sensor bitfield"] --> MON
  E2E["E2E P05 and SecOC status"] --> MON
  SUP["Supply and isolation status"] --> MON
  MON -->|"PASS"| EN["Dual inverted enable and publish P05"]
  MON -->|"FAIL"| SAFE["Clear demand enable open isolation and request backup"]
  DCM["UDS 0x27 0x29 0x19 0x31"] --> AUTH{"Authenticated and stationary"}
  AUTH -->|"YES"| NVM["Signed calibration and RXSWIN"]
  AUTH -->|"NO"| NEG["Negative response and security log"]
```

```mermaid
flowchart TD
  IN["10 ms safety gate"] --> E{"Dual sensor plausibility OK"}
  E -->|"NO"| FALLBACK["Clear enables fail silent electronic demand open hydraulic isolation"]
  E -->|"YES"| D{"Demand A vs B within conservative bound"}
  D -->|"NO"| FALLBACK
  D -->|"YES"| C{"E2E SecOC and supply OK"}
  C -->|"NO"| FALLBACK
  C -->|"YES"| PASS["Dual inverted enable words publish guarded dual demand"]
  FALLBACK --> WARN["Yellow brake warning Dem freeze frame and backup handover"]
```

```mermaid
sequenceDiagram
  autonumber
  participant DEMAND as SWC CH PED DEMAND
  participant SAF as SWC CH PED SAFETY
  participant ISO as Isolation solenoid
  participant RED as ECU CH BBW RED
  participant DCM as Dcm UDS
  DEMAND->>SAF: Demand_a and Demand_b
  SAF->>SAF: Monitor core dual inverted enable check
  SAF->>ISO: Guarded normal isolation position
  Note over DEMAND,DCM: Inject loss of critical supply
  SAF->>SAF: Supply monitor detects undervoltage
  SAF->>ISO: Clear enable and open hydraulic fallback path
  SAF->>RED: Backup handover request and independent heartbeat
  SAF->>DCM: Dem C0040 plus freeze frame and yellow lamp
```

| Aspect | Specification |
|---|---|
| Inputs | Raw dual demand, dual sensor plausibility, E2E/SecOC status, supply/isolation feedback, UDS requests |
| Outputs | Guarded `CH_PED_Demand_a/b`, isolation solenoid command, backup handover request, Dem events, RXSWIN |
| Scheduling | `Task_Safe` 10 ms on lockstep monitor core + event UDS *(illustrative)*; WCET 0.8 ms *(illustrative)* |
| Calibration | Dual-inverted magic words, divergence bound/debounce, supply undervoltage threshold, isolation switchover hysteresis |
| Failure modes | Monitor disagreement, dual-inverted enable corruption, supply/eFuse common cause, isolation solenoid stuck, bus-off |
| DTC / UDS | `C0040`–`C0042`, `U0100`, `U0121`, `U0293`, `B1342` *(illustrative)*; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` |

**Implements:** `SWE1-PED-001`, `REQ-PED-SAF-001`, `REQ-PED-SAF-003`, `REQ-PED-DIA-001`. **Status**: Approved *(pending HARA and HIL sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC *(illustrative)* | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `C0040` | Pedal sensor channel A circuit range/performance fault | `DUAL`, `SAFETY` | Fail-silent electronic demand, hydraulic/backup path, yellow lamp | `0x19` freeze frame; `0x31` zero learn in SERVICE |
| `C0041` | Pedal sensor channel B circuit range/performance fault | `DUAL`, `SAFETY` | Fail-silent electronic demand, hydraulic/backup path, yellow lamp | `0x19`, `0x22` dual-channel DID |
| `C0042` | Dual-channel divergence, stuck sensor or force-feedback motor fault | `DUAL`, `FEEL`, `SAFETY` | Disable demand/feedback, open isolation to backup, yellow lamp | `0x19`, `0x14` |
| `U0100` / `U0121` / `U0293` | Lost communication with booster, EBCM, VCU or ADS node | `SAFETY` | Cancel affected adaptation or ADS authority, retain driver hydraulic path | `0x19` |
| `B1342` | ECU internal lockstep / watchdog / dual-inverted enable fault | `SAFETY` | Fail silent, open isolation to backup path, yellow lamp | `0x19`, `0x14` |

**UDS service separation:** `0x27` SecurityAccess (seed-and-key) and `0x29` Authentication (APCE certificate / ACR challenge-response) are distinct services in [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-26); calibration and actuator routines require stationary workshop safing in addition to authentication.

### 7.1 SWE.3 / SWE.4 code-level pattern (MISRA C:2025 / CERT C oriented)

```c
#include "E2E.h"
#include "Dem.h"
#include "Ped_Types.h"

#define PED_ENABLE_MAGIC      (0xA55AU)
#define PED_ENABLE_INVERSE    (0x5AA5U)
#define PED_NUM_CHANNELS      (2U)
#define PED_OK                (0U)
#define PED_NOT_OK            (1U)

static uint16 Ped_EnableWord;
static uint16 Ped_EnableInvWord;

static void Ped_FailSilent(void)
{
    Ped_EnableWord = 0U;
    Ped_EnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Ped_SafeGate_10ms(const Ped_DemandType *dem,
                        const Ped_PlhType *plh,
                        uint16 e2e_status,
                        uint8 supply_ok)
{
    uint8 idx;
    uint8 ret = PED_OK;

    if ((dem == NULL_PTR) || (plh == NULL_PTR)) {
        Ped_FailSilent();
        Dem_ReportErrorStatus(DEM_EVENT_PED_B1342, DEM_EVENT_STATUS_FAILED);
        return PED_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (supply_ok == 0U) ||
        (plh->DualPlausibility != PED_DUAL_OK)) {
        Ped_FailSilent();
        Dem_ReportErrorStatus(DEM_EVENT_PED_C0042, DEM_EVENT_STATUS_FAILED);
        return PED_NOT_OK;
    }
    for (idx = 0U; idx < PED_NUM_CHANNELS; ++idx) {
        if (dem->Demand[idx] > PED_DEMAND_MAX) {
            ret = PED_NOT_OK;
            break;
        }
    }
    if (ret == PED_OK) {
        Ped_EnableWord = PED_ENABLE_MAGIC;
        Ped_EnableInvWord = PED_ENABLE_INVERSE;
    } else {
        Ped_FailSilent();
        Dem_ReportErrorStatus(DEM_EVENT_PED_C0040, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **G1 / G2 — production pedal-simulator packaging and real fallback channels.** Real BBW spans mutually fallback electromechanical booster plus regenerative-capable ESC (full autonomous pressure in about 120 ms, supporting force up to 6.2 kN, 9.8–16 V, < 1 A per 10 bar, <= 450 W motor power), integrated power brake plus redundant brake unit (0.3 g recuperation, up to 150 ms time-to-lock), hydraulic-fallback BBW preserving driver braking on complete electrical loss, and dry EMB dual-centre plus four wheel control units ([Bosch iBooster technical characteristics](https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf), [Bosch IPB](https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake), [Continental brake dossier](https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future), [SAE 2026-01-0801](https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801), [brake-by-wire review: IPB primary + RBU redundant topology](https://psecommunity.org/wp-content/plugins/wpor/includes/file/2304/LAPSE-2023.35072-1v1.pdf), accessed 2026-12-26). A public NHTSA service bulletin likewise shows brake-pedal-position sensor inputs feeding the EBCM for intelligent brake assist and hill-hold start assist ([NHTSA TSB MC-10159602-9999](https://static.nhtsa.gov/odi/tsbs/2017/MC-10159602-9999.pdf), accessed 2026-12-26). `ECU-CH-PED` is therefore a `SAFETY-ISLAND` functional allocation commonly co-packaged inside the booster/IPB, not a mandated standalone metal box; `REQ-PED-SAF-004` refuses `B(D)+B(D)` credit without verified independence per [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
- **ETBS reserve and emergency ladder.** If service braking depends exclusively on electrical storage, UN R13-H 02 series (EU 2026/502) requires 8 full applications plus a 9th secondary, EMS monitoring, red warning when two independent circuits no longer ensure secondary performance, acoustic signal <= 60 s after red, and a low-energy emergency function reducing speed to <= 20 km/h within 60 s after acoustic ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26). Pedal feel and active-pedal modes must never mask reserve depletion; `REQ-PED-PERF-004` binds the reserve interface.
- **G9 — E2E Profile 4 payload budget.** Profile 4 header is 12 bytes (16-bit length, 16-bit counter, CRC-32 poly 0xF4ACFB13, 32-bit explicit Data ID) supporting up to 4096 bytes user data; Profile 5 header is 3 bytes (8-bit counter, CRC-16 poly 0x1021, implicit 16-bit Data ID) ([AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26); independent engineering guidance reports P04's 12-byte header consumes 19–60 percent of 20–64-byte CAN FD payloads versus under 5 percent for P05 on 64-byte frames ([AUTOSAR E2E Profile 5 overview](https://piembsystech.com/autosar-e2e-profile-5), accessed 2026-12-26). For < 10 ms dual pedal CAN FD frames, P05 with two distinct Data IDs is the default; P04 is reserved for high-integrity ADS supervision PDUs and cannot fit 8-byte Classic CAN frames. E2E detects faults only; consumer timeout and reaction are mandatory.
- **G11 / ISO 26262-4 6.4.2 NOTE 3.** The blanket 10–20 ms FTTI is *(illustrative)*; a brake-by-wire supply-dependent safety mechanism invokes a separate emergency operation tolerance time interval when the safe state cannot be reached within FTTI ([ISO 26262-4:2018](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26). `STP-PED-006` supply FMEA and DFA remain open calibration items.
- **FFI for feel actuator.** `SWC-CH-PED-FEEL` is QM–ASIL-B *(illustrative)* and must not share memory, CPU budget or DMA with ASIL-D demand processing without MPU partitioning and integration evidence per [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html) and [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) (accessed 2026-12-26).

## References

All sources accessed **2026-12-26**:

1. [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) and [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) — G1, G2, G9, G11, G13; §1.2, §3.
2. [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`DERIVED`, `SAFETY-ISLAND`, `AURIX TC3x`, `CAN FD, redundant pedal sensors`, `ASIL-D`).
3. UN R13-H 02 series (EU 2026/502, ETBS, warning ladder, ABS Annex 6) — https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng ; UN R13-H 2015 consolidated — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29 ; UNECE GRVA-16-07e — https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf
4. ISO 26262-4:2018 (6.4.2 NOTE 3) — https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf ; ISO 26262-5:2018 — https://www.iso.org/standard/68387.html ; ISO 26262-6:2018 (7.4.9) — https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf ; ISO 26262-9:2018 — https://www.iso.org/standard/68391.html ; FIT/FMEDA summary — https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf
5. ISO 21448:2022 SOTIF — https://www.iso.org/standard/77490.html ; ISO/SAE 21434:2021 — https://www.iso.org/standard/70918.html ; ISO 14229-1:2026 — https://www.iso.org/standard/87962.html ; UN R156 01 series — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf
6. AUTOSAR FO R24-11 E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf ; AUTOSAR CP R26-11 E2E Library — https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf
7. Production pedal/booster/BBW references: https://bosch-mobility.com/en/solutions/braking-systems/ibooster ; https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf ; https://www.bosch-presse.de/pressportal/de/media/pressemappen/press_kit_180288_en.pdf ; https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake ; https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future ; https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801 ; https://psecommunity.org/wp-content/plugins/wpor/includes/file/2304/LAPSE-2023.35072-1v1.pdf ; https://static.nhtsa.gov/odi/tsbs/2017/MC-10159602-9999.pdf
8. Secondary E2E overhead corroboration — https://piembsystech.com/autosar-e2e-profile-5
9. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Diagram standard ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).

## Gaps and Calibration Ledger

- OEM HARA, `SG-CH-PED-001/002`, per-goal FTTI/FDTI/FRTI, emergency operation tolerance interval, diverse sensor technology selection and backup handover topology are not public: ASIL-D numeric targets, 10–20 ms FTTI and any decomposition are *(illustrative)* / *(assumption)* pending DFA.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, CAN FD frame sizes, task periods/WCET, divergence > 10 percent / 30 ms, force-travel maps, motor current/thermal thresholds and power/memory figures are *(illustrative)* / *(assumption)*.
- Open integration items: exact E2E profile per PDU and MaxDeltaCounter table, pedal-feel map binding to booster/IPB variants, isolation-solenoid fail-safe state on total power loss, common-cause 12 V eFuse boundary with `ECU-CH-BBW-RED`, DoIP gateway routing and `Implements` boundary for co-packaged `ECU-CH-PED` inside BBW/EBCM.

