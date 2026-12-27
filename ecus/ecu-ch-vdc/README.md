# ECU-CH-VDC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-vdc.md).

# ECU-CH-VDC — Vehicle Dynamics Control ECU: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-CH-VDC` · **Canonical name:** Vehicle Dynamics Control ECU · **Domain:** `D2 — Chassis, Braking & Dynamics` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `WEB-A20` — `SAFETY-ISLAND` / `AURIX TC4x` / `CAN FD, Ethernet` / `ASIL-D` / `EDGE`
**Parent derivation:** [02-chassis-braking-dynamics.md](../domains/02-chassis-braking-dynamics.md) · [web-evidence/02-chassis-braking-dynamics.md](../web-evidence/02-chassis-braking-dynamics.md) · [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)
**Diagram standard:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`, quoted ASCII labels)
**Evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA, TARA and HIL sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-CH-VDC` is the `SAFETY-ISLAND` ASIL-D *(illustrative pending OEM HARA)* vehicle dynamics coordinator. It fuses direct yaw rate, lateral and longitudinal acceleration, steering angle, four wheel speeds, rear-wheel steering angle and drive-torque feedback; computes the desired yaw rate, side-slip derivative and an actuator envelope; and arbitrates authority among braking (`ECU-CH-ESC` / `ECU-CH-EBCM`), steering (`ECU-CH-EPS`, `ECU-CH-RWS`, `ECU-CH-CAMB`) and propulsion (`ECU-PT-VCU`, `ECU-PT-MCU`, `ECU-PT-EAXLE`). It does not own the hydraulic modulator: it issues bounded set-points and limit requests over E2E-protected CAN FD, while the final pressure/steering/torque safety gates stay inside their respective ASIL-D islands. Regulatory identity derives from UN R13-H §2.25 (direct yaw rate, estimated side-slip, driver steering input, individual left/right wheel torque, propulsion-torque modification) and Annex 9 Part A ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), accessed 2026-12-26), UN R140 ([UNECE R140](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R140e.pdf), accessed 2026-12-26) and FMVSS 126 S5.1.1–S5.1.3 ([eCFR 49 CFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26); EPS/RWS authority is bounded by UN R79 Annex 4 Auxiliary Steering Equipment ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26).

**Working concept in one paragraph.** After HSM secure boot and signed variant binding, `SWC-CH-VDC-E2E` validates periodic E2E/SecOC PDUs from sensors and actuators. `SWC-CH-VDC-FUSE` computes a plausibilised vehicle dynamic state and detects sensor divergence. `SWC-CH-VDC-COORD` derives desired yaw rate, side-slip derivative, stable-envelope margins and a coordinated brake/steer/drive allocation plan, including ISO 21448:2022 SOTIF confidence gating for ADAS-originated stability requests from `ECU-CH-CA`. `SWC-CH-VDC-ARB` applies a fixed priority ladder (driver service braking > wheel-slip ABS ceiling > yaw stability > propulsion/trim > comfort/ADAS optimisation), publishes `CH_VDC_YawTarget`, `CH_VDC_TorqueLimit`, `CH_VDC_RWS_Limit` and `CH_VDC_ARB_State`, and returns authority to the driver path on any lost heartbeat, arbitration deadlock or implausible sensor state; if instability persists it escalates to a minimum-risk brake/steer request toward `ECU-CH-CA` MRM and `ECU-CH-EBCM`.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([D2 domain §1.2](../domains/02-chassis-braking-dynamics.md)) | Assessment for `ECU-CH-VDC` | Placement consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI under 20 ms *(illustrative)*, fail-safe actuator loop | **PASS — binding.** Yaw/roll authority arbitration must not depend on zonal scheduling or Ethernet best-effort delivery | Retain `SAFETY-ISLAND` `AURIX TC4x` with lockstep core pair, independent watchdog and critical rail |
| `G2` | Regional high-count I/O, local power switching | Not primary; VDC has no direct solenoid or motor power stages | Actuator I/O stays local to `EBCM`, `EPS`, `RWS`; Ethernet used only for non-closed-loop diagnostics/ADAS supervision |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | **Triggered** for cross-domain state fusion and MRM supervision | `HPC-ADAS` / `ECU-CH-CA` may supply ODD and trajectory intent; VDC keeps final dynamic-envelope authority |
| `G4` | Safety redundancy / variant portability | **Triggered.** Dual independent channels to brake and steering islands; SecOC on ADAS channel | Independent CAN FD bus and E2E Data ID pairs per actuator channel; DFA required before `B(D)+B(D)` claim |
| `G5` | Certified legacy algorithm reuse | Conditional in `VAR-CVAN-001` / `VAR-PSUV-001` | VDC may co-package with `ECU-CH-EBCM` hardware while retaining its functional ID, safety goals and `Implements` traces |

```mermaid
flowchart TD
  START["Candidate function VDC yaw authority"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH VDC"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS advisory only"]
  ISLAND --> G4{"G4 redundancy and variant portability"}
  G4 -->|"YES"| IND["Add independent rail clock CAN FD and SecOC"]
  G4 -->|"NO"| DED["Dedicated single island ECU"]
  IND --> G5{"G5 certified algorithm reuse"}
  DED --> G5
  G5 -->|"YES"| MERGE["Co package with ECU CH EBCM keeping VDC traces"]
  G5 -->|"NO"| KEEP["Keep ECU CH VDC functional ID"]
```

### 1.2 Host, SoC class, stack, envelopes and variants

| Attribute | Value | Basis |
|---|---|---|
| Host | `SAFETY-ISLAND`, physically separate ECU on the chassis safety CAN FD segment, isolated from comfort ZCU scheduling | Master catalogue §3 `WEB-A20`; D2 `G1` |
| SoC class | `AURIX TC4x`-class 32-bit multicore lockstep safety MCU with HSM, MPU and hardware safety monitor *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R26-11/R24-11: OSEK/AUTOSAR OS, CAN FD COM, E2E Profile 4 (IMU/ADAS high-integrity PDUs) and Profile 5 (wheel/pedal/status PDUs), SecOC, Dem/Dcm/FiM/NvM/WdgM, Csm/HSM secure boot; non-closed-loop supervision via 100/1000BASE-T1 with MACsec/SOME/IP or DDS to `HPC-ADAS` | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D Safety Goal `SG-CH-VDC-001` (prevent unintended yaw/roll destabilisation through wrong authority arbitration) and `SG-CH-VDC-002` (prevent loss of driver authority) *(OEM HARA pending)*; ASIL-D reference PMHF under 10 FIT (10^-8/h), SPFM >= 99 percent, LFM >= 90 percent | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [TI FIT/FMEDA summary](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), accessed 2026-12-26; D2 `REQ-CH-SAF-001` |
| FTTI / cycle | Safety FTTI 10–20 ms *(illustrative)*; 5 ms fusion/arbitration task *(illustrative)*; RWS combined actuator-plus-ESP safety action example 113 ms ([EP2999614A1 design example](https://patents.google.com/patent/EP2999614A1/en), accessed 2026-12-26) — per-goal FTTI required, not one blanket value (web-evidence G11) | `REQ-CH-PERF-003`, D2 §3/§5 |
| Power / thermal | 9–16 V full performance *(assumption)*, 6 V cold-crank hold-up *(illustrative)*, `PWR-LV-CRITICAL` feed, ISO 16750-2 / LV 124 qualification, UN R10 EMC; -40 to +125 C junction grade *(assumption)* | `REQ-CH-ENV-001..005`; [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 |
| Compute / memory | 20–30 percent CPU at 5 ms *(illustrative)*; 2–4 MB Flash, 256–512 KB RAM, 64 KB NvM/DTC freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001`: regen-to-friction torque limit coordination with `ECU-PT-VCU` and `ECU-CH-EBCM`; `VAR-PSUV-001`: direct ASIL-D ADAS stability/SOTIF gate with `ECU-CH-CA`; `VAR-CVAN-001`: commercial-vehicle yaw/roll-over stability envelope and optional co-packaging with `ECU-CH-EBCM` | D2 §6 `ECU-CH-VDC`; [UN R13 Rev.9](https://unece.org/sites/default/files/2024-03/R013r9e.pdf), accessed 2026-12-26 |

```mermaid
flowchart LR
  subgraph SENS["Sensors and upstream"]
    IMU["Direct yaw rate and lateral accel IMU"]
    SAS["Steering wheel angle sensor"]
    WSS["4 wheel speeds from ESC or EBCM"]
    RWS["Rear steering angle feedback"]
    CA["ECU CH CA ODD MRM and confidence"]
  end
  subgraph VDC["ECU CH VDC SAFETY ISLAND"]
    E2E["SWC CH VDC E2E"]
    FUSE["SWC CH VDC FUSE"]
    COORD["SWC CH VDC COORD"]
    ARB["SWC CH VDC ARB"]
  end
  subgraph ACT["Bounded actuator interfaces"]
    ESC["ECU CH ESC or EBCM pressure authority"]
    EPS["ECU CH EPS steer assist limit"]
    RWSC["ECU CH RWS rear angle limit"]
    VCU["ECU PT VCU torque limit"]
  end
  IMU -->|"CAN FD E2E P04"| E2E
  SAS -->|"CAN FD E2E P05"| E2E
  WSS -->|"CAN FD E2E P05"| E2E
  RWS -->|"CAN FD E2E P05"| E2E
  CA -->|"SecOC P04 periodic"| E2E
  E2E --> FUSE --> COORD --> ARB
  ARB -->|"CH_VDC_YawTarget and pressure request"| ESC
  ARB -->|"CH_VDC_SteerLimit"| EPS
  ARB -->|"CH_VDC_RWS_Limit"| RWSC
  ARB -->|"CH_VDC_TorqueLimit"| VCU
  ESC -->|"Achieved yaw and brake state"| E2E
  EPS -->|"Achieved steer torque"| E2E
  ARB -->|"Authority state and diagnostics"| E2E
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-VDC-001` | Coordinated oversteer stabilisation | Driver + road | Speed >= 20 km/h, yaw-rate residual above deadband *(illustrative)* | Fuse IMU/wheel speeds -> desired yaw model -> differential brake request to `ESC`/`EBCM` plus steer/torque trim limits | ASIL-D | `UC-CH-002`, `REQ-CH-FUN-002`, `ECU-CH-VDC`, `ECU-CH-ESC` |
| `UC-VDC-002` | Understeer and traction envelope arbitration | Driver + road | Achieved yaw below target or drive slip above limit | Combine inner-rear braking with `CH_VDC_TorqueLimit` to `ECU-PT-VCU`; preserve ABS wheel-slip ceiling | ASIL-D | `UC-CH-002`, `REQ-CH-IF-003`, `ECU-CH-VDC`, `ECU-PT-VCU` |
| `UC-VDC-003` | Four-wheel steering / camber envelope supervision | Driver + dynamics | `ECU-CH-RWS` / `ECU-CH-CAMB` active at speed | Speed-dependent rear-angle and camber limit; yaw-rate change kept within UN R79 ASE envelope | ASIL-D | `UC-CH-006`, `REQ-CH-SAF-004`, `ECU-CH-RWS`, `ECU-CH-CAMB` |
| `UC-VDC-004` | ADAS AEB / MRM stability request gating | `ECU-CH-CA` / ADS | ODD valid, periodic SecOC request and SOTIF confidence above threshold | SOTIF gate -> authority arbiter -> bounded brake/steer set-points; confidence loss cancels ADAS request but keeps driver path | ASIL-D + ISO 21448:2022 | `UC-CH-005`, `REQ-CH-SAF-004`, `ECU-CH-VDC`, `ECU-CH-CA` |
| `UC-VDC-005` | Multi-actuator conflict resolution | Driver + road | ESC yaw request conflicts with RWS/camber/ADAS trim | Fixed priority ladder and anti-windup arbitration; single authority owner per degree of freedom; no simultaneous opposing requests | ASIL-D | `UC-CH-002`, `REQ-CH-FUN-003`, `ECU-CH-VDC` |
| `UC-VDC-006` | IMU/E2E loss and driver-authority fallback | Driver / workshop | IMU divergence, bus-off, E2E counter jump or heartbeat timeout | Fail-silent arbitration, return brake/steer/torque authority to driver paths, yellow warning, Dem freeze frame and `0x19` diagnostics | ASIL-D | `UC-CH-012`, `REQ-CH-DIA-002`, `ECU-CH-VDC` |

```mermaid
stateDiagram-v2
  [*] --> BOOT
  BOOT --> INIT_PLAUS : hsm_boot_ok_and_variant_signed
  BOOT --> LIMP : boot_or_calibration_mismatch
  INIT_PLAUS --> ARMED : imu_sas_wss_plausible
  INIT_PLAUS --> LIMP : sensor_anomaly_confirmed
  ARMED --> COORD_ACTIVE : speed_above_20_kmh_and_yaw_error
  ARMED --> ARMED : monitor_only
  COORD_ACTIVE --> ARB_LIMITED : actuator_conflict_or_sotif_cancellation
  COORD_ACTIVE --> MRM_ESCALATION : instability_persists_and_adas_available
  ARB_LIMITED --> ARMED : demand_cleared
  MRM_ESCALATION --> ARMED : vehicle_stabilised
  ARMED --> LIMP : e2e_loss_or_heartbeat_timeout
  COORD_ACTIVE --> LIMP : imu_divergence_or_arbitration_deadlock
  ARB_LIMITED --> LIMP : bus_off_or_watchdog
  LIMP --> ARMED : authenticated_repair_and_self_test_pass
```

---

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows follow the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-FUN-001` | SYS.1 / SWE.1 | Compute desired yaw rate from steering angle, speed and estimated adhesion, and measure yaw rate directly with estimated side-slip derivative | UN R13-H §2.25.2–2.25.3; FMVSS 126 S5.1.1 | ASIL-D / P0 | `REQ-CH-FUN-002`, `UC-CH-002` | `ATP-VDC-001` Sine with Dwell; `UTP-VDC-FUSE-001` | `UC-VDC-001` |
| `REQ-VDC-FUN-002` | SWE.1 / SWE.3 | Coordinate braking, rear steering, camber and propulsion-torque limits within a single dynamic-stability envelope without conflicting simultaneous commands | UN R13-H §2.25.5; D2 §6 `ECU-CH-VDC` | ASIL-D / P0 | `REQ-CH-FUN-002`, `REQ-CH-IF-003` | `ITP-VDC-ARB-001` multi-actuator bench | `UC-VDC-002`, `UC-VDC-005` |
| `REQ-VDC-FUN-003` | SYS.1 / SWE.1 | Publish `CH_VDC_YawTarget`, `CH_VDC_TorqueLimit`, `CH_VDC_RWS_Limit`, `CH_VDC_CAMB_Limit` and `CH_VDC_ARB_State` with explicit units and timeout supervision | D2 §6 signal contract | ASIL-D / P0 | `REQ-CH-IF-003`, `ECU-CH-VDC` | `ITP-VDC-002` signal matrix audit | `UC-VDC-003`, `UC-VDC-004` |
| `REQ-VDC-FUN-004` | SWE.1 | Gate `ECU-CH-CA` AEB/MRM stability requests on ODD validity, periodic heartbeat and SOTIF confidence; cancel ADAS authority on ODD/confidence loss without cancelling driver braking | ISO 21448:2022; `REQ-CH-SAF-004` | ASIL-D / P0 | `REQ-CH-FUN-004`, `REQ-CH-VAR-002` | `STP-VDC-004` SOTIF trigger injection | `UC-VDC-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-PERF-001` | SYS.2 / SWE.2 | Run fusion and arbitration at 5 ms with bounded jitter and no task overrun *(illustrative)*; WCET <= 2 ms *(illustrative)* | 10–20 ms illustrative FTTI allocation; web-evidence G11 per-goal derivation required | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-VDC-003` OS timing trace | `UC-VDC-001`, `UC-VDC-005` |
| `REQ-VDC-PERF-002` | SYS.1 / SWE.3 | Detect and react to sensor or E2E faults inside 10–20 ms FTTI *(illustrative)* before an unsafe set-point persists | `SG-CH-VDC-001` FTTI budget *(assumption)* | ASIL-D / P0 | `REQ-CH-SAF-001` | `STP-VDC-003` HIL fault injection | `UC-VDC-006` |
| `REQ-VDC-PERF-003` | SYS.1 | Respect the RWS+ESP combined safety-action budget of 113 ms class for 20 deg/s rear-steer actuator plus 100 ms ESP response in the RWS authority limiter | [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), accessed 2026-12-26; D2 §3 envelope | ASIL-D / P0 | `REQ-CH-PERF-003`, `ECU-CH-RWS` | `ATP-VDC-003` combined actuator HIL | `UC-VDC-003` |
| `REQ-VDC-PERF-004` | SYS.1 | Meet FMVSS 126 Sine with Dwell yaw-rate ratios <= 35 percent at 1.0 s and <= 20 percent at 1.75 s after completion of steer when ESC authority is granted | [eCFR 49 CFR 571.126 S5.2](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-FUN-002` | `ATP-VDC-001` vehicle track | `UC-VDC-001` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-SAF-001` | SYS.1 | `SG-CH-VDC-001`: prevent unintended yaw/roll destabilisation through wrong authority arbitration; `SG-CH-VDC-002`: prevent loss of driver brake/steer authority; safe state = fail-silent set-points and return of authority to driver path | HARA of unintended yaw torque and authority capture *(assumption)* | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-CH-VDC-001` | `ATP-VDC-002`, `STP-VDC-003` | `UC-VDC-006` |
| `REQ-VDC-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware targets PMHF under 10 FIT, SPFM >= 99 percent, LFM >= 90 percent through lockstep core, MPU, dual-rail supply, independent watchdog and bus-off containment | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-002`, `REQ-CH-PERF-005` | `STP-VDC-005` FMEDA and fault injection | `UC-VDC-006` |
| `REQ-VDC-SAF-003` | SWE.1 / SWE.3 | Arbitrate through a single fixed-priority owner table with dual-inverted authority-enable words and independent monitor-core cross-check of every published limit | Freedom from interference; [ISO 26262-9:2018 Clause 5.4.9 and Table 1](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-001`, `MOD-CH-001` | `UTP-VDC-ARB-001`, `ITP-VDC-003` | `UC-VDC-005`, `UC-VDC-006` |
| `REQ-VDC-SAF-004` | SYS.2 | Prevent QM/ASIL-B zonal tasks or Ethernet traffic from delaying VDC closed-loop tasks; evidence of FFI required before any mixed-ASIL co-hosting | [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26; D2 G8 | ASIL-D / P0 | `REQ-CH-SAF-005`, `G1` | `STP-VDC-006` bus-load and FFI test | `UC-VDC-004`, `UC-VDC-006` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images, rollback protection and signed variant coding before any authority arbitration is enabled | UN R155 / [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-VDC-007` unsigned-image test | `UC-VDC-006` |
| `REQ-VDC-SEC-002` | SYS.2 / SWE.2 | Protect ADAS stability/MRM PDUs with SecOC MAC and freshness value; protect chassis sensor/actuator PDUs with AUTOSAR E2E P04/P05; protect non-closed-loop Ethernet with MACsec | `REQ-CH-SEC-002`; spoofing/replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-VDC-004` replay/MAC mismatch | `UC-VDC-004` |
| `REQ-VDC-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` limit/calibration writes and `0x31` arbitration self-tests unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is stationary *(assumption)*; keep `0x27` seed-and-key and `0x29` certificate authentication distinct | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); `REQ-CH-SEC-004` | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-VDC-005` negative-response test | `UC-VDC-006` |
| `REQ-VDC-SEC-004` | SYS.2 | Block OTA activation while `COORD_ACTIVE`, `ARB_LIMITED` or `MRM_ESCALATION` is set; report RXSWIN and calibration-signature DIDs to `ECU-SY-VHM` / `ECU-SY-UCM` | UN R156 01 series (in force 2026-06-04) | ASIL-D / SEC-P1 | `REQ-CH-SEC-003`, `REQ-CH-DIA-005` | `ATP-VDC-004` OTA inhibition test | `UC-VDC-006` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-VDC-005` UDS conformance | `UC-VDC-006` |
| `REQ-VDC-DIA-002` | SWE.1 | Store DTC plus freeze frame for IMU/yaw implausibility, steering-angle divergence, RWS/camber envelope violation, arbitration deadlock, E2E/SecOC loss and lost communication; drive yellow stability warning | UN R13-H Annex 6 §4.1 optical warning; `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-VDC-003` fault injection | `UC-VDC-006` |
| `REQ-VDC-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for yaw-rate offset learn, steering-angle zero learn and arbitration priority-table integrity check only under authenticated workshop safing conditions | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-VDC-006` routine test | `UC-VDC-006` |
| `REQ-VDC-DIA-004` | SYS.2 | Report RXSWIN, part-number, calibration-signature and ODD-confidence DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified chassis software | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-VDC-004` RXSWIN check | `UC-VDC-004`, `UC-VDC-006` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable regen-to-friction envelope coordination with `ECU-PT-VCU` and `ECU-CH-EBCM` while keeping the ABS wheel-slip ceiling authoritative | `REQ-CH-VAR-001` | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-VDC-005` BEV blend validation | `UC-VDC-002` |
| `REQ-VDC-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable direct ASIL-D ADAS stability channel with ISO 21448:2022 SOTIF confidence gating and periodic E2E frames | `REQ-CH-VAR-002`, D2 G8 | ASIL-D / P0 | `REQ-CH-VAR-002`, `REQ-CH-SAF-004` | `STP-VDC-004` SOTIF trigger injection | `UC-VDC-004` |
| `REQ-VDC-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure commercial-vehicle yaw/roll-over stability thresholds and UN R13 Annex 21 parameters via signed variant coding | `REQ-CH-VAR-003`; [UN R13 Rev.9](https://unece.org/sites/default/files/2024-03/R013r9e.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-VDC-006` heavy-vehicle test | `UC-VDC-001`, `UC-VDC-003` |
| `REQ-VDC-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so co-packaging with `ECU-CH-EBCM` never drops VDC safety goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004`; D2 G1 | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-VDC-007` variant-matrix audit | `UC-VDC-006` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-IF-001` | SYS.2 / SWE.2 | Protect IMU and ADAS PDUs with E2E Profile 4 (16-bit length, 16-bit counter, 32-bit CRC poly 0xF4ACFB13, 32-bit explicit Data ID, 12-byte header) and wheel/steering/status PDUs with Profile 5 (8-bit counter, 16-bit CRC poly 0x1021, implicit 16-bit Data ID, 3-byte overhead), little-endian byte order | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; D2 G9 | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-VDC-004` CRC/counter injection | `UC-VDC-001`, `UC-VDC-004` |
| `REQ-VDC-IF-002` | SWE.2 / SWE.3 | Budget 64-byte CAN FD chassis frames per D2 G9: P04 leaves up to 52 bytes for user data before SecOC freshness/MAC and PDU overhead; P05 leaves up to 61 bytes; 8-byte Classic CAN frames shall not carry P04 | D2 G9; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; arithmetic *(illustrative frame size)* | ASIL-D / P0 | `REQ-CH-IF-001`, D2 G9 | `ITP-VDC-008` bus-load and payload audit | `UC-VDC-001`, `UC-VDC-005` |
| `REQ-VDC-IF-003` | SWE.1 | Publish `CH_VDC_YawTarget` (deg/s), `CH_VDC_TorqueLimit` (Nm), `CH_VDC_RWS_Limit` (deg), `CH_VDC_CAMB_Limit` (deg) and `CH_VDC_ARB_State` (enum) with explicit units, integer scaling, MaxDeltaCounter and timeout supervision | D2 §6 `ECU-CH-VDC` signal list | ASIL-D / P0 | `REQ-CH-IF-003`, D2 §6 | `ITP-VDC-002` signal matrix check | `UC-VDC-002`, `UC-VDC-003` |
| `REQ-VDC-IF-004` | SWE.1 | Accept `CA_AEB_DecelReq` (m/s²), `CA_MRM_SteerReq` (deg) and ODD/confidence DID only with valid E2E + SecOC and heartbeat <= 100 ms *(illustrative)*; on timeout cancel ADAS authority only | `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-VDC-004` heartbeat loss | `UC-VDC-004` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so radiated/conducted disturbance cannot corrupt IMU SPI/E2E PDUs or cause spurious yaw-limit publication | UN R13-H Annex 6 §4.3 UN R10 reference | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-VDC-008` EMC chamber | `UC-VDC-006` |
| `REQ-VDC-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, 6 V cold-crank dip *(illustrative)* and jump-start without losing NvM calibration or entering an unsafe authority state | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-VDC-009` supply transient bench | `UC-VDC-006` |
| `REQ-VDC-ENV-003` | SYS.2 / HWE | Feed VDC critical rail from `PWR-LV-CRITICAL` separated from comfort ZCU shedding; verify common-cause eFuse analysis across VDC, ESC/EBCM and EPS supplies (D2 G13) | `REQ-CH-ENV-003`, D2 G13 | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-VDC-005` supply FMEA | `UC-VDC-006` |
| `REQ-VDC-ENV-004` | HWE / SWE.1 | Thermally derate non-safety ADAS trim authority above 105 C board temperature *(illustrative)* while prioritising driver braking and yaw stability; derating shall never disable passive hydraulic braking | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-VDC-007` thermal soak | `UC-VDC-001`, `UC-VDC-006` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `**Status**: Approved`, `**Implements**:` directives); local toolchain paths remain plain-code references only.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-VDC-001` | UN R13-H §2.25 / Annex 9 Part A, UN R140, FMVSS 126 and UN R79 ASE vehicle-dynamics envelope; UN R155/R156 governance | `REQ-CH-FUN-002`, `REQ-CH-SAF-001` | `ATP-VDC-DOM-001` | Regulatory and domain-goal completeness | **Status**: Approved |
| `SYS.1` | `SYS1-VDC-001` | Item definition and safety goals `SG-CH-VDC-001` (wrong authority arbitration) and `SG-CH-VDC-002` (loss of driver authority) with per-goal FTTI and safe state | `REQ-VDC-SAF-001`, `REQ-VDC-PERF-002` | `ATP-VDC-001`, `ATP-VDC-002` | HARA coverage (S/E/C), FTTI, safe state | **Status**: Approved |
| `HAZ` | `HAZ-CH-VDC-001` | Hazard: conflicting or stale brake/steer/drive authority commands above 20 km/h cause unintended yaw moment or loss of directional control; ASIL-D *(assumption pending OEM HARA)* | `REQ-VDC-SAF-001`, `REQ-VDC-PERF-002` | `ATP-VDC-002` | Hazard-to-goal trace and FTTI reconciliation (D2 G11) | **Status**: Approved |
| `SYS.2` | `SYS2-VDC-001` | Allocate 5 ms fusion/arbitration, fixed-priority owner table, dual-inverted authority enable and E2E/SecOC supervision to `ECU-CH-VDC` | `REQ-VDC-FUN-002`, `REQ-VDC-PERF-001`, `REQ-VDC-IF-001` | `STP-VDC-001` | TSR allocation, WCET, anti-deadlock | **Status**: Approved |
| `SYS.2` | `SYS2-VDC-002` | Terminate UDS `0x27` / `0x29` in isolated diagnostics partition; HSM secure boot, SecOC freshness, MACsec on Ethernet and OTA inhibition | `REQ-VDC-SEC-001`..`004` | `STP-VDC-002` | TARA, replay, signed A/B rollback | **Status**: Approved |
| `HWE` | `HWE-VDC-001` | Lockstep `AURIX TC4x`-class MCU, MPU, HSM, dual-rated supply, independent watchdog, bus-off containment, IMU SPI/E2E hardware monitor | `REQ-VDC-SAF-002`, `REQ-VDC-ENV-001`..`004` | `STP-VDC-005`, `STP-VDC-009` | FMEDA, EMC, supply transient, FFI | **Status**: Approved |
| `SWE.1` | `SWE1-VDC-001` | Software safety requirements: E2E P04/P05 checks, sensor plausibility, SOTIF confidence gate, authority-owner exclusivity and Dem reporting | `REQ-VDC-FUN-004`, `REQ-VDC-SAF-003`, `REQ-VDC-DIA-002` | `ITP-VDC-001`, `UTP-VDC-001` | SSR bidirectional trace, E2E fault injection | **Status**: Approved |
| `SWE.2` | `SWE2-VDC-001` / `ARCH-VDC-001` | Partition 4 SWCs on AUTOSAR CP: `VdcE2e_SW`, `VdcFuse_SW`, `VdcCoord_SW`, `VdcArb_SW`; RTE/VFB, E2E Transformer, SecOC, WdgM, Dem/Dcm | `REQ-VDC-IF-002`, `REQ-VDC-SAF-004`, `REQ-VDC-SEC-002` | `ITP-VDC-002`, `ITP-VDC-008` | FFI, WCET, payload budget, WdgM | **Status**: Approved |
| `SWE.3` | `SWE3-VDC-001` / `MOD-VDC-001` | Module design: `FuseUpdate_5ms`, `DesiredYaw_5ms`, `CoordAllocate_5ms`, `ArbPriority_5ms`, `MonAuthority_5ms`, `VdcDiag_10ms` with state machines and error codes | `REQ-VDC-FUN-001`, `REQ-VDC-FUN-003`, `REQ-VDC-DIA-003` | `UTP-VDC-002`, `UTP-VDC-003` | Control-flow, debounce, boundary values | **Status**: Approved |
| `SWE.4` | `SWE4-VDC-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, dual-inverted enable words, E2E check before use, Dem reporting | `REQ-VDC-SAF-003`, `REQ-VDC-IF-001` | `UTP-VDC-004` | Unit MC/DC, static analysis, compiler warnings | **Status**: Approved |

**Implements directives:** `SWE1-VDC-001` **Implements**: `SYS2-VDC-001`, `SYS2-VDC-002`; `ARCH-VDC-001` **Implements**: `SWE1-VDC-001`; `MOD-VDC-001` **Implements**: `ARCH-VDC-001`; `SWE4-VDC-001` **Implements**: `MOD-VDC-001`. **Status**: Approved *(target gates pending OEM HARA, TARA and HIL sign-off)*.

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1`/`HAZ` intent against regulation and HARA; `STP` verifies `SYS.2`/`HWE` allocation and hardware mechanisms; `ITP` verifies `SWE.1`/`SWE.2` integration, E2E/SecOC, UDS and payload budgets; `UTP` verifies `SWE.3`/`SWE.4` runnables and defensive code.

```mermaid
flowchart LR
  DOM["DOM VDC 001"] --> SYS1["SYS1 VDC 001"]
  SYS1 --> HAZ["HAZ CH VDC 001"]
  HAZ --> SYS2["SYS2 VDC 001 to 002"]
  SYS2 --> HWE["HWE VDC 001"]
  SYS2 --> SWE1["SWE1 VDC 001"]
  SWE1 --> ARCH["ARCH VDC 001"]
  ARCH --> MOD["MOD VDC 001"]
  MOD --> SWE4["SWE4 VDC 001"]
  ATP["ATP VDC 001 to 007"] -. verifies .-> SYS1
  STP["STP VDC 001 to 009"] -. verifies .-> HWE
  ITP["ITP VDC 001 to 008"] -. verifies .-> ARCH
  UTP["UTP VDC 001 to 004"] -. verifies .-> SWE4
```

### 4.1 E2E Profile 4 payload budget (D2 G9)

| Frame class | Cycle *(illustrative)* | Frame payload | E2E profile | E2E header | SecOC freshness + MAC *(illustrative)* | Payload left for signals | Safe reaction on budget/protection failure |
|---|---|---|---|---|---|---|---|
| IMU / ADAS stability CAN FD | 2–5 ms | 64 bytes | P04 | 12 bytes | 4 + 8 bytes | 40 bytes | Fail-silent arbitration, cancel ADAS authority, retain driver path |
| Chassis status / wheel CAN FD | 5–10 ms | 64 bytes | P05 | 3 bytes | 0–12 bytes | 49–61 bytes | Degrade affected actuator limit, yellow warning |
| Diagnostic / calibration CAN FD | event | <= 64 bytes | P04 or SecOC-only | 12 bytes | 4 + 8 bytes | 40 bytes | Reject `0x2E` / `0x31`, Dem event |
| Classic CAN legacy channel | 10–20 ms | 8 bytes | **P05 only** | 3 bytes | 0 bytes | 5 bytes | P04 cannot fit; never configure P04 on 8-byte PDUs |

MaxDeltaCounter, timeout and consumer-side reaction are configured per PDU; E2E is detection only and does not itself define the safe reaction ([AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26).

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (IMU/SAS driver, CAN FD/Ethernet drivers) -> MCAL. HPC-ADAS and `ECU-CH-CA` run on AP/SEooC compute and are never in the sub-20 ms VDC closed loop; their requests enter through periodic E2E/SecOC CAN FD frames (D2 G8).

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    E2E["SWC CH VDC E2E"]
    FUSE["SWC CH VDC FUSE"]
    COORD["SWC CH VDC COORD"]
    ARB["SWC CH VDC ARB"]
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
    IMUD["IMU SPI and SAS driver"]
    CANFD["CAN FD chassis driver"]
    ETH["100 1000BASE T1 MACsec driver"]
  end
  CANFD --> E2ET --> SECOC --> VFB
  ETH --> DCM
  IMUD --> VFB
  VFB <--> E2E
  VFB <--> FUSE
  VFB <--> COORD
  VFB <--> ARB
  E2E -->|"validated state"| FUSE
  FUSE -->|"dynamic state"| COORD
  COORD -->|"bounded allocation plan"| ARB
  ARB -->|"authority state"| E2E
  DEM <--> ARB
  DEM <--> E2E
  DCM <--> E2E
  NVM <--> E2E
  WDG --> ARB
```

| SWC ID | Role | D2 ancestor SWC | ASIL / partition | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-VDC-E2E` | E2E P04/P05, SecOC, timeout supervision, UDS/Dem gateway, signed variant coding | `SWC-CH-VDC-E2E` | ASIL-D / SEC, CP | `Task_Dia` 10 ms + event UDS | 0.9 ms |
| `SWC-CH-VDC-FUSE` | IMU/steering/wheel/RWS plausibility, reference speed, adhesion and confidence estimate | `SWC-CH-VDC-FUSE` | ASIL-D, CP | `Task_Fuse` 5 ms | 1.1 ms |
| `SWC-CH-VDC-COORD` | Desired yaw, side-slip derivative, stable envelope, brake/steer/drive allocation plan and SOTIF gate | `SWC-CH-VDC-COORD` | ASIL-D, CP | `Task_Coord` 5 ms | 1.4 ms |
| `SWC-CH-VDC-ARB` | Fixed-priority authority arbiter, dual-inverted enable, independent monitor cross-check and fallback | `SWC-CH-VDC-ARB` | ASIL-D, CP, lockstep monitor core | `Task_Arb` 5 ms | 0.8 ms |

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies its architecture, decision flowchart with explicit fail-safe branch, sequence diagram, interface/scheduling/calibration contract and `**Implements**:` / `**Status**: Approved` directives.

### 6.1 `SWC-CH-VDC-E2E` — E2E, SecOC and Diagnostics Gateway

**Purpose:** validate every incoming and outgoing safety PDU, enforce freshness/MAC, supervise timeouts, and expose UDS/DoIP diagnostics and signed variant coding without allowing diagnostic traffic to influence the 5 ms arbitration loop.

```mermaid
flowchart LR
  IMU["IMU and ADAS P04"] --> CHK4["E2E P04 CRC32 counter length Data ID"]
  WSS["Wheel SAS RWS P05"] --> CHK5["E2E P05 CRC16 counter Data ID"]
  CHK4 --> GATE{"P04 and SecOC pass"}
  CHK5 --> GATE
  GATE -->|"YES"| PUB["Publish validated signal set to FUSE"]
  GATE -->|"NO"| DEM["Dem event and freeze frame"]
  DEM --> SAFE["Publish invalid bitfield to FUSE and ARB"]
  DCM["Dcm UDS 0x27 0x29 0x22 0x2E 0x31"] --> AUTH{"Authenticated and stationary"}
  AUTH -->|"YES"| NVM["Signed NvM calibration and RXSWIN"]
  AUTH -->|"NO"| NEG["Negative response and security log"]
```

```mermaid
flowchart TD
  RX["10 ms E2E supervision runnable"] --> C{"Counter delta within MaxDeltaCounter"}
  C -->|"NO"| TO["Timeout or counter jump"]
  C -->|"YES"| CRC{"CRC and Data ID pass"}
  CRC -->|"NO"| COR["Corruption fault"]
  CRC -->|"YES"| MAC{"SecOC MAC and freshness pass on ADAS PDU"}
  MAC -->|"NO"| REP["Replay or spoof fault"]
  MAC -->|"YES"| OK["Set PDU valid bit"]
  TO --> FAIL["Set PDU invalid and request ARB authority return"]
  COR --> FAIL
  REP --> FAIL
  FAIL --> DTC["Dem report U0100 U0121 U0293 and yellow lamp"]
```

```mermaid
sequenceDiagram
  autonumber
  participant IMU as IMU sensor node
  participant E2E as SWC CH VDC E2E
  participant FUSE as SWC CH VDC FUSE
  participant ARB as SWC CH VDC ARB
  participant DCM as Dcm UDS
  IMU->>E2E: CAN FD P04 yaw rate 5 ms
  E2E->>E2E: Check CRC32 counter length Data ID
  E2E->>FUSE: Validated yaw rate and lateral accel
  Note over IMU,ARB: Inject replayed ADAS stability PDU
  IMU-->>E2E: Stale freshness value with valid CRC
  E2E->>E2E: SecOC freshness check fails
  E2E->>ARB: ADAS invalid bit and authority cancel request
  E2E->>DCM: Dem event U0293 and freeze frame
  DCM-->>E2E: 0x19 report on workshop request
```

| Aspect | Specification |
|---|---|
| Inputs | CAN FD P04/P05 PDUs from IMU, `ECU-CH-EBCM`, `ECU-CH-EPS`, `ECU-CH-RWS`, `ECU-CH-CA`; UDS request from gateway; signed calibration from NvM |
| Outputs | Validated signal set + per-PDU validity bitfield to `FUSE`/`ARB`; Dem events; DID/RID responses; RXSWIN |
| Scheduling | 10 ms *(illustrative)* supervision plus ISR timestamp capture; WCET 0.9 ms *(illustrative)* |
| Calibration | Per-PDU MaxDeltaCounter, timeout, Data ID, SecOC freshness window and allowed diagnostic session — all *(illustrative)* |
| Failure modes | CRC/counter error, replay, bus-off, diagnostic flood, calibration signature mismatch |
| DTC / UDS | `U0100`, `U0121`, `U0293`, `C0460` *(illustrative)*; services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` |

**Implements:** `SWE1-VDC-001`, `REQ-VDC-IF-001`, `REQ-VDC-IF-002`, `REQ-VDC-SEC-002`. **Status**: Approved *(pending TARA and integration sign-off)*.

### 6.2 `SWC-CH-VDC-FUSE` — Dynamic State and Confidence Fusion

**Purpose:** convert plausibilised sensor signals into a single reference vehicle speed, yaw rate, side-slip derivative, adhesion estimate and a confidence bitfield used by `COORD` and `ARB`.

```mermaid
flowchart LR
  OMEGA["Wheel omega 1 to 4"] --> WPL["Wheel plausibility and reference speed"]
  YAW["Direct yaw rate IMU"] --> IPL["IMU offset and rate plausibility"]
  AY["Lateral accel IMU"] --> SLIPD["Side slip derivative estimate"]
  SAS["Steering angle"] --> MU["Adhesion and desired yaw basis"]
  RWSF["Rear steer angle"] --> MU
  WPL --> STATE["VDC dynamic state"]
  IPL --> STATE
  SLIPD --> STATE
  MU --> STATE
  STATE --> CONF["Confidence and degradation bitfield"]
```

```mermaid
flowchart TD
  IN["5 ms fusion runnable"] --> W{"At least 3 wheel speeds plausible"}
  W -->|"NO"| IMUF{"IMU longitudinal accel plausible"}
  IMUF -->|"YES"| FALL["Reference speed from IMU integration plus remaining wheels"]
  IMUF -->|"NO"| SAFE["Set FUSE_INVALID and request ARB limp"]
  W -->|"YES"| SEL["Reference speed = max plausible wheel speed"]
  FALL --> YC{"Direct yaw rate vs steering model within band"}
  SEL --> YC
  YC -->|"NO"| IMUFLG["Set yaw divergence and inhibit ADAS authority"]
  YC -->|"YES"| OK["Publish dynamic state and confidence OK"]
  SAFE --> OUT["Publish degradation bitfield to COORD and ARB"]
  IMUFLG --> OUT
  OK --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant E2E as SWC CH VDC E2E
  participant FUSE as SWC CH VDC FUSE
  participant COORD as SWC CH VDC COORD
  participant ARB as SWC CH VDC ARB
  E2E->>FUSE: Validated wheel omega IMU yaw rate SAS angle
  FUSE->>FUSE: Reference speed slip side slip derivative
  FUSE->>COORD: Dynamic state and confidence OK
  Note over E2E,ARB: Inject IMU yaw rate bias above plausibility band
  E2E->>FUSE: Validated but physically implausible yaw rate
  FUSE->>FUSE: Compare yaw rate against steering model
  FUSE->>ARB: Yaw divergence flag and ADAS inhibit
  ARB->>ARB: Return authority to driver path and set yellow lamp
```

| Aspect | Specification |
|---|---|
| Inputs | `CH_WSS_1..4` (rad/s), `CH_IMU_YawRate` (deg/s), `CH_IMU_Ay/Ax` (m/s²), `CH_SAS_Angle` (deg), `CH_RWS_AngleAct` (deg) |
| Outputs | `CH_VDC_RefSpeed` (m/s), `CH_VDC_YawRate` (deg/s), `CH_VDC_SlipDeriv` (deg/s²), `CH_VDC_MuEst`, `CH_VDC_Confidence` |
| Scheduling | `Task_Fuse` 5 ms *(illustrative)*; WCET 1.1 ms *(illustrative)* |
| Calibration | Wheel radius, yaw-rate offset learn, wheel divergence > 20 percent for > 100 ms *(illustrative)*, confidence hysteresis |
| Failure modes | IMU offset/bias, wheel diameter mismatch, steering zero drift, side-slip observer divergence |
| DTC / UDS | `C0460` steering angle plausibility, `C0055` wheel speed plausibility, `C1145` yaw/IMU fault, `0x19` freeze frame *(illustrative)* |

**Implements:** `SWE1-VDC-001`, `REQ-VDC-FUN-001`, `REQ-VDC-SAF-001`. **Status**: Approved *(pending HIL calibration)*.

### 6.3 `SWC-CH-VDC-COORD` — Desired Yaw, Envelope and Allocation Planner

**Purpose:** compute desired yaw rate and side-slip target from driver steering and estimated adhesion, derive stability margins (UN R79 / UN R13-H envelope), gate ADAS requests per ISO 21448:2022, and produce a bounded allocation plan for braking, rear steering, camber and propulsion torque.

```mermaid
flowchart LR
  STATE["Validated dynamic state"] --> DES["Desired yaw rate and side slip model"]
  DRV["Driver steering and pedal demand"] --> DES
  DES --> ERR["Yaw error and stability margin"]
  ERR --> ENV["Brake steer torque envelope limits"]
  ADAS["CA AEB MRM and confidence"] --> SOTIF{"ODD valid and confidence above threshold"}
  SOTIF -->|"YES"| ENV
  SOTIF -->|"NO"| CANCEL["Cancel ADAS request only"]
  ENV --> PLAN["Bounded allocation plan"]
  PLAN --> ARB["SWC CH VDC ARB"]
  CANCEL --> ARB
```

```mermaid
flowchart TD
  START["5 ms coordination runnable"] --> CONF{"FUSE confidence OK"}
  CONF -->|"NO"| SAFE["Emit zero supplemental request and driver authority flag"]
  CONF -->|"YES"| YERR{"Yaw error above deadband"}
  YERR -->|"NO"| TRIM["Nominal envelope limits only"]
  YERR -->|"YES"| SOTIF{"ADAS request ODD and confidence valid"}
  SOTIF -->|"NO"| DRIVER["Driver-only stability plan and cancel ADAS"]
  SOTIF -->|"YES"| ALLOC["Allocate brake moment plus steer and torque trim"]
  ALLOC --> CAP{"All actuator commands within per-actuator envelope"}
  CAP -->|"NO"| CLIP["Clip to envelope and recheck priority"]
  CAP -->|"YES"| PUB["Publish bounded allocation plan to ARB"]
  CLIP --> PUB
  TRIM --> PUB
  DRIVER --> PUB
  SAFE --> PUB
```

```mermaid
sequenceDiagram
  autonumber
  participant FUSE as SWC CH VDC FUSE
  participant COORD as SWC CH VDC COORD
  participant E2E as SWC CH VDC E2E
  participant ARB as SWC CH VDC ARB
  FUSE->>COORD: Dynamic state yaw rate ref speed confidence
  E2E->>COORD: CA MRM request ODD status confidence DID
  COORD->>COORD: Desired yaw model and stability margin
  COORD->>ARB: Bounded brake steer torque allocation plan
  Note over E2E,ARB: SOTIF perception degradation confidence drop
  E2E->>COORD: Confidence below threshold and ODD exit
  COORD->>ARB: Cancel ADAS authority retain driver stability plan
  ARB->>ARB: Reset MRM escalation timer
```

| Aspect | Specification |
|---|---|
| Inputs | Validated dynamic state from `FUSE`; driver steering/pedal; `CA_AEB_DecelReq`, `CA_MRM_SteerReq`, ODD and SOTIF confidence DID |
| Outputs | Brake yaw-moment request to `ESC`/`EBCM`, `CH_VDC_TorqueLimit`, `CH_VDC_RWS_Limit`, `CH_VDC_CAMB_Limit`, `CH_VDC_SteerLimit`, ADAS cancellation flag |
| Scheduling | `Task_Coord` 5 ms *(illustrative)*; WCET 1.4 ms *(illustrative)* |
| Calibration | Desired-yaw gain vs speed and mu, side-slip deadband, UN R79 ASE yaw-rate-change bounds, SOTIF confidence threshold *(illustrative)* |
| Failure modes | Desired-yaw model mismatch, actuator envelope overflow, stale ODD, SOTIF false confidence |
| DTC / UDS | `U0293` lost ADAS message, `C1B00` RWS envelope violation *(illustrative)*; `0x19`, `0x22` confidence DID |

**Implements:** `SWE1-VDC-001`, `REQ-VDC-FUN-002`, `REQ-VDC-FUN-004`. **Status**: Approved *(pending SOTIF trigger validation)*.

### 6.4 `SWC-CH-VDC-ARB` — Authority Arbiter and Independent Safety Monitor

**Purpose:** enforce one authority owner per degree of freedom using a fixed priority ladder, check every published limit on an independent lockstep monitor core with dual-inverted enable words, and fail silent to driver authority inside FTTI.

```mermaid
flowchart LR
  PLAN["Allocation plan from COORD"] --> PRIO["Fixed priority owner table"]
  ABS["ABS ceiling from ESC EBCM"] --> PRIO
  DRV["Driver brake and steer path"] --> PRIO
  PRIO --> MON{"Independent monitor cross check"}
  MON -->|"PASS"| ENABLE["Dual inverted enable words and publish limits"]
  MON -->|"FAIL"| SAFE["Clear enable words return driver authority and yellow lamp"]
  ENABLE --> PUB["CAN FD E2E P04 P05 output"]
  SAFE --> PUB
```

```mermaid
flowchart TD
  IN["5 ms arbitration and monitor runnable"] --> ABS{"ABS wheel slip ceiling active"}
  ABS -->|"YES"| LOCK["Lock brake authority to ABS ceiling"]
  ABS -->|"NO"| YAW{"Yaw stability request active"}
  YAW -->|"YES"| YAWLOCK["Grant differential brake and bounded trim"]
  YAW -->|"NO"| DRVLOCK["Driver-only authority with comfort trim"]
  LOCK --> CHK{"Dual inverted enable and monitor agreement"}
  YAWLOCK --> CHK
  DRVLOCK --> CHK
  CHK -->|"YES"| OUT["Publish bounded limits and ARB state"]
  CHK -->|"NO"| LIMP["Clear enables fail silent return driver authority"]
  LIMP --> DTC["Dem event and yellow stability warning"]
```

```mermaid
sequenceDiagram
  autonumber
  participant COORD as SWC CH VDC COORD
  participant ARB as SWC CH VDC ARB
  participant MON as Lockstep Monitor Core
  participant EBCM as ECU CH EBCM
  participant E2E as SWC CH VDC E2E
  COORD->>ARB: Allocation plan brake steer torque
  ARB->>ARB: Apply fixed priority ladder
  ARB->>MON: Candidate limits and dual inverted enable
  MON-->>ARB: Independent plausibility cross check pass
  ARB->>EBCM: CH_VDC_YawTarget and CH_VDC_TorqueLimit E2E
  Note over COORD,E2E: Inject arbitration deadlock or monitor mismatch
  ARB->>MON: Conflicting enable words
  MON-->>ARB: Mismatch detected
  ARB->>ARB: Clear enable words and return driver authority
  ARB->>E2E: Dem event C0460 and yellow warning
```

| Aspect | Specification |
|---|---|
| Inputs | Allocation plan from `COORD`, ABS ceiling from `ESC`/`EBCM`, driver brake/steer state, monitor-core watchdog feedback |
| Outputs | `CH_VDC_YawTarget`, `CH_VDC_TorqueLimit`, `CH_VDC_RWS_Limit`, `CH_VDC_CAMB_Limit`, `CH_VDC_ARB_State`, Dem events, lamp request |
| Scheduling | `Task_Arb` 5 ms on lockstep core pair *(illustrative)*; WCET 0.8 ms *(illustrative)* |
| Calibration | Priority ladder order (fixed in code, variant-selectable only by signed coding), monitor mismatch debounce, MRM escalation timer |
| Failure modes | Arbitration deadlock, monitor disagreement, stale ABS ceiling, dual-inverted enable corruption, bus-off |
| DTC / UDS | `C0460`, `U0121`, `U0293`, `B1342` ECU internal fault *(illustrative)*; `0x19` freeze frame, `0x31` priority integrity RID |

**Implements:** `SWE1-VDC-001`, `REQ-VDC-SAF-003`, `REQ-VDC-DIA-002`. **Status**: Approved *(pending HARA and HIL sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC *(illustrative)* | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `C0460` | Steering-angle / arbitration plausibility or monitor mismatch | `FUSE`, `ARB` | Clear enable words, return driver authority, yellow lamp | `0x19`, freeze frame; `0x31` priority RID blocked when active |
| `C0055` | Wheel-speed / reference-speed divergence | `FUSE` | Inhibit yaw coordination, retain ABS and driver path | `0x19`, `0x22` speed DID |
| `C1145` | IMU yaw-rate offset or SPI/E2E failure | `FUSE`, `E2E` | Cancel ADAS stability and supplemental yaw request | `0x19`, `0x31` yaw-offset learn in SERVICE only |
| `C1B00` | RWS/camber limit violation or angle feedback out of envelope | `COORD`, `ARB` | Speed-dependent neutral angle limit, driver steering retained | `0x19`, `0x22` limit DID |
| `U0100` | Lost communication with IMU / powertrain node | `E2E` | Fail-silent affected limits, retain driver path | `0x19`, `0x14` |
| `U0121` | Lost communication with `ECU-CH-EBCM` / `ESC` | `E2E`, `ARB` | Cancel coordinated yaw request, keep ABS/ESC local control | `0x19` |
| `U0293` | Lost / unauthenticated / stale `ECU-CH-CA` ADAS message | `E2E`, `COORD` | Cancel ADAS authority only; no effect on driver braking | `0x19`, `0x22` confidence DID |
| `B1342` | ECU internal lockstep / watchdog / dual-inverted enable fault | `ARB` | Fail silent, clear enable words, yellow warning | `0x19`, `0x14` |

**UDS service separation:** `0x27` SecurityAccess (seed-and-key) is used for legacy workshop routines; `0x29` Authentication (APCE certificate / ACR challenge-response) is used for PKI-equipped diagnostic access. They are distinct services in [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-26) and are not interchangeable.

### 7.1 SWE.3 / SWE.4 code-level pattern (MISRA C:2025 / CERT C oriented)

```c
#include "E2E.h"
#include "Dem.h"
#include "Vdc_Types.h"

#define VDC_ENABLE_MAGIC      (0xA55AU)
#define VDC_ENABLE_INVERSE    (0x5AA5U)
#define VDC_NUM_LIMITS        (4U)
#define VDC_OK                (0U)
#define VDC_NOT_OK            (1U)

static uint16 Vdc_EnableWord;
static uint16 Vdc_EnableInvWord;

static void Vdc_ClearAuthority(void)
{
    Vdc_EnableWord = 0U;
    Vdc_EnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Vdc_ArbGate_5ms(const Vdc_PlanType *plan,
                      uint16 e2e_status,
                      uint8 sensor_confidence,
                      uint8 abs_ceiling_active,
                      uint16 monitor_check)
{
    uint8 idx;
    uint8 ret = VDC_OK;

    if ((plan == NULL_PTR) || (monitor_check != VDC_MON_OK)) {
        Vdc_ClearAuthority();
        Dem_ReportErrorStatus(DEM_EVENT_VDC_B1342, DEM_EVENT_STATUS_FAILED);
        return VDC_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (sensor_confidence == 0U)) {
        Vdc_ClearAuthority();
        Dem_ReportErrorStatus(DEM_EVENT_VDC_SENSOR, DEM_EVENT_STATUS_FAILED);
        return VDC_NOT_OK;
    }
    for (idx = 0U; idx < VDC_NUM_LIMITS; ++idx) {
        if (plan->Limit[idx] > VDC_LIMIT_MAX) {
            ret = VDC_NOT_OK;
            break;
        }
    }
    if ((ret == VDC_OK) && (abs_ceiling_active != 0U)) {
        Vdc_ClampToAbsCeiling(plan); /* fixed priority: ABS ceiling first */
    }
    if (ret == VDC_OK) {
        Vdc_EnableWord = VDC_ENABLE_MAGIC;
        Vdc_EnableInvWord = VDC_ENABLE_INVERSE;
    } else {
        Vdc_ClearAuthority();
        Dem_ReportErrorStatus(DEM_EVENT_VDC_C0460, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **G1 — functional ID, not 22 separate metal boxes.** Production passenger-car braking consolidates ABS/TCS/ESC/HSA into one electronic brake control module, and chassis dynamics functions are often coordinated across an integrated brake module, EPS and a central chassis controller ([D2 web-evidence §4 G1](../web-evidence/02-chassis-braking-dynamics.md); [Bosch ESP hev module](https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module), accessed 2026-12-26). `ECU-CH-VDC` is therefore specified as a `SAFETY-ISLAND` functional allocation whose set-points may be co-packaged with `ECU-CH-EBCM` in `VAR-CEV-001`/`VAR-CVAN-001`, while its `Implements` traces, safety goals and DTC ownership remain bound to `ECU-CH-VDC`.
- **G2 — redundancy must be an actual independent channel.** Production BBW spans mutually fallback electromechanical booster plus ESC, integrated power brake plus redundant brake unit, hydraulic-fallback BBW, or dry EMB dual-centre plus four wheel control units ([D2 web-evidence §1.2](../web-evidence/02-chassis-braking-dynamics.md); [Continental brake systems dossier](https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future), accessed 2026-12-26). `REQ-VDC-SAF-002` therefore does not claim `B(D)+B(D)` credit without independent supply, clock, bus and actuator path plus dependent-failure analysis per [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
- **G9 — E2E Profile 4 payload budget is a real constraint on 2–5 ms CAN FD frames.** Profile 4 adds a 12-byte header (16-bit length, 16-bit counter, 32-bit CRC polynomial 0xF4ACFB13, 32-bit explicit Data ID) with up to 4096 bytes user data; Profile 5 adds only 3 bytes (8-bit counter, 16-bit CRC polynomial 0x1021, implicit 16-bit Data ID) ([AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26); independent engineering guidance likewise reports the 12-byte P04 header consumes 19–60 percent of 20–64-byte CAN FD payloads versus under 5 percent for P05 on 64-byte frames ([AUTOSAR E2E Profile 5 overview](https://piembsystech.com/autosar-e2e-profile-5), accessed 2026-12-26). On a 64-byte chassis CAN FD frame with 4-byte freshness and 8-byte MAC, P04 leaves 40 bytes for signals; P04 does not fit an 8-byte Classic CAN frame at all. §4.1 budgets this explicitly and assigns P04 only to IMU/ADAS high-integrity PDUs where the quantitative residual-error case justifies it.
- **G8 / G11 — mixed-ASIL and FTTI discipline.** E2E detects faults only; the consumer must implement timeout and reaction. A QM/ASIL-B AP SEooC may coexist with ASIL-D software only with freedom-from-interference evidence ([ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26). The blanket 10–20 ms FTTI is *(illustrative)*; RWS+ESP combined action is a documented 113 ms class example, and per-safety-goal FDTI/FRTI allocation is mandatory.
- **Regulatory scope check.** UN R13-H Annex 9 Part A excludes ESC operation below 20 km/h, in reverse, when disabled by the driver, and during the first <= 2 minutes of start-up plausibility ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), accessed 2026-12-26). `COORD`/`ARB` enforce this inhibition explicitly.

## References

All sources accessed **2026-12-26**:

1. [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) and [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) — G1, G2, G8, G9, G11, G13.
2. [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`WEB-A20`, `SAFETY-ISLAND`, `AURIX TC4x`, `ASIL-D`).
3. UN R13-H §2.25 and Annex 9 Part A — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29 ; 02 series EU 2026/502 — https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng
4. UNECE R140 ESC — https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R140e.pdf ; UN R13 Rev.9 — https://unece.org/sites/default/files/2024-03/R013r9e.pdf
5. US eCFR 49 CFR 571.126 (FMVSS 126) — https://www.ecfr.gov/current/title-49/section-571.126
6. UN R79 steering equipment (2025/3, Annex 4 ASE) — https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng
7. ISO 26262-5:2018 — https://www.iso.org/standard/68387.html ; ISO 26262-9:2018 (Clause 5.4.9, Table 1, Clauses 6–7) — https://www.iso.org/standard/68391.html ; ISO 26262-6:2018 — https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf ; FIT/FMEDA summary — https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf
8. ISO 21448:2022 SOTIF — https://www.iso.org/standard/77490.html ; ISO/SAE 21434:2021 — https://www.iso.org/standard/70918.html ; ISO 14229-1:2026 — https://www.iso.org/standard/87962.html
9. AUTOSAR FO R24-11 E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf ; AUTOSAR CP R26-11 E2E Library — https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf
10. UN R156 01 series SUMS — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf ; UNECE vehicle regulations — https://unece.org/transport/vehicle-regulations
11. Production packaging and actuator references: https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module ; https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future ; RWS+ESP FTTI design example EP2999614A1 — https://patents.google.com/patent/EP2999614A1/en
12. Secondary E2E overhead corroboration — https://piembsystech.com/autosar-e2e-profile-5
13. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Diagram standard ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).

## Gaps and Calibration Ledger

- OEM HARA, item-level safety goals `SG-CH-VDC-001/002`, per-goal FTTI/FDTI/FRTI and decomposition independence are not public: ASIL-D, 10–20 ms FTTI and any `B(D)+B(D)` claim are *(illustrative)* / *(assumption)* pending sign-off.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, CAN FD frame sizes, 5 ms/10 ms task periods, WCET budgets, confidence thresholds, SOTIF confidence cut-off, 105 C derate and power/memory figures are *(illustrative)* / *(assumption)*.
- Open integration items: exact E2E profile per PDU (P04 vs P05), MaxDeltaCounter and timeout table, SecOC key/freshness management with `ECU-SY-HSM`, DoIP gateway routing, ODD-confidence DID format, and the `ECU-CH-EBCM` co-packaging trace boundary.

