# ECU-PT-EAXLE ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-eaxle.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-eaxle.md).

# ECU-PT-EAXLE — Dual-Motor / eAxle Coordinator Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-EAXLE` · **Canonical name:** Dual-Motor / eAxle Coordinator · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook  
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `DERIVED` — `EDGE-LOCAL` / `AURIX TC4x` / `CAN FD, E2E` / `ASIL-D` / `EDGE`  
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · **Web evidence:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) (gap `G-05`; cross-cutting `G-10`, `G-11`, `G-15`, `G-16`) · **Protocol:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · **Decomposition rules:** [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Diagram rules:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (only `flowchart`, `sequenceDiagram`, `stateDiagram-v2`; quoted ASCII labels; no HTML breaks)  
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` as an **optional next-generation supervisor** with production fallback through `ECU-PT-VCU` + two `ECU-PT-MCU` channels, subject to OEM HARA/TARA and torque-tolerance calibration *(assumption)*  
**Companion dossiers:** [ecu-pt-mcu.md](./ecu-pt-mcu.md) (inverter gate/DESAT and active discharge), [ecu-pt-bms.md](./ecu-pt-bms.md) (HV power limits), [ecu-ch-esc.md](./ecu-ch-esc.md) (stability truncation), [hpc-central.md](./hpc-central.md) (advisory policy only)

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-EAXLE` is an optional next-generation dual-motor eAxle supervisor that coordinates two traction inverter/motor channels on one axle: axle torque split, differential lock / disconnect actuation, cross-motor torque plausibility and thermal derate arbitration. Production eAxles physically integrate motor, inverter and reducer in 3-in-1 or 5-in-1 housings, with torque split usually executed by `ECU-PT-VCU` or by paired inverters over deterministic CAN FD; therefore this dossier defines both the **supervised eAxle mode** and the **production fallback mode** where `ECU-PT-VCU` + two `ECU-PT-MCU` perform the split without a separate coordinator (gap `G-05`). The coordinator never bypasses ESC stability truncation or inverter hardware protection, and no SOME/IP or Ethernet message may close the torque loop.

**Working concept in one paragraph.** After secure boot and signed variant binding, the eAxle coordinator verifies E2E/SecOC freshness on the `ECU-PT-VCU` axle torque request, `ECU-CH-ESC` stability truncation, `ECU-PT-BMS` charge/discharge limits and both inverter actual-torque feedback channels. In `AXLE_SPLIT`, it allocates left/right or front/rear motor torque within per-motor capability, efficiency and adhesion bounds, commands differential lock or half-shaft disconnect only when speed and torque differentials are inside the calibrated envelope, and monitors cross-motor torque coherence, resolver plausibility and inverter fault words. On asymmetric adhesion, thermal cap, E2E loss or divergence beyond the calibrated tolerance band, it executes the fail-safe branch: zero or bounded torque demand to both inverters, unlock differential, request inverter safe torque off / active short / freewheeling as appropriate to the inverter safety concept, and report DTC/freeze frame. In production fallback mode, the same functions are executed by `ECU-PT-VCU` and the two `ECU-PT-MCU`, with this coordinator disabled at configuration load.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-EAXLE`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-EAXLE` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with vehicle-stability torque FTTI *(illustrative <=60 ms from sourced AURIX example)* | **Triggered** for supervised mode: cross-motor torque divergence and asymmetric adhesion can destabilise the vehicle | Retain on `EDGE-LOCAL` lockstep `AURIX TC4x` with CAN FD E2E/SecOC and independent watchdog; no Ethernet in the torque loop |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for axle split; applies to differential lock / disconnect solenoid driver where physically packaged in the axle | Differential lock actuator may be delegated locally if passive-safe on loss of command |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Triggered** for energy efficiency policy and predictive split | `HPC-CENTRAL` may supply advisory efficiency maps via SOME/IP with timeout fallback to local last-valid policy; it never issues fast torque commands (`G-15`) |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-VCU` arbitrates driver demand and ESC truncation; two `ECU-PT-MCU` own inverter commutation and hardware protection | Coordinator receives bounded axle request, returns realised axle torque and fault state; ESC and inverter DESAT retain priority (`G-10`, `G-16`) |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered** for torque-vectoring observer and dual-channel safety monitor certified on a fixed CP toolchain | Keep stable AUTOSAR CP R24-11 `EDGE-LOCAL` platform; isolate HPC advisory services in a QM/ASIL-B partition |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, eAxle-mounted or powertrain-bay supervisor in supervised mode; disabled in production fallback mode | Baseline catalogue; dual CAN FD channels to `ECU-PT-MCU` A/B plus `ECU-PT-VCU`, `ECU-PT-BMS`, `ECU-CH-ESC` |
| SoC class | `AURIX TC4x` 32-bit lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Lockstep core and external watchdog for ASIL-D torque supervision; HSM for secure boot, SecOC and authenticated calibration |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD with E2E Profile 4 (16-bit counter, 32-bit CRC, Data ID) and SecOC, AUTOSAR `EXP_AIPowertrain` fast/slow torque interfaces, UDS on DoCAN/DoIP, XCP for calibration | E2E/SecOC optional features bound per PDU per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26 |
| Torque / power envelope *(sourced production examples)* | 3-in-1 integrated eAxle scalable 60–350 kWp and 1000–6200 Nmp with 400 V/800 V options and up to ASIL-D series-proven software; dual-motor 5-in-1 integrates two motors, two inverters and one reducer with torque vectoring; distributed dual-inverter block supports >2×200 kW dual-channel peak *(sourced public product literature)* | These are production integration envelopes, not coordinator compute limits; `ECU-PT-EAXLE` supervises two inverter channels within their published capabilities |
| Power / thermal envelope | 12 V nominal LV supply, 9–16 V functional range *(illustrative)*; control electronics 10–25 W steady, 45–70 W peak *(assumption)*; operating -40..+85 deg C board, axle housing ambient up to +105 deg C *(illustrative)* | Cold-crank hold-up per `PWR-LV-CRITICAL`; standby aligned with ~100 µA buck class *(illustrative target)* |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 60 percent CPU load at 2 ms supervision cycle *(assumption)*; A/B OTA headroom 10–30 percent *(assumption)* | Static allocation only; no dynamic memory in ASIL-D partition |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-EAXLE` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **Production fallback active.** Single-motor 3-in-1 rear eAxle; split supervisor disabled; `ECU-PT-VCU` + one `ECU-PT-MCU` own axle torque | No split/diff-lock SWCs active; cross-motor plausibility disabled at signed config load |
| `VAR-PSUV-001` (Premium SUV) | Supervised dual-motor eAxle with independent left/right inverter channels, optional disconnect and torque vectoring, 800 V class HV bus *(illustrative)* | All 4 SWCs active; ESC priority arbitration, asymmetric-adhesion split, efficiency map from HPC advisory |
| `VAR-CVAN-001` (Commercial van) | Dual-motor axle or secondary axle with on-demand engagement for efficiency and fleet thermal endurance logging *(illustrative)* | `AxleSplit_SW`, `CrossMotorPlaus_SW`, `DerateSup_SW` active; `DiffLock_SW` configured for disconnect only where equipped |

**Trace:** `REQ-PT-FUN-002`, `REQ-PT-SAF-003`, `REQ-PT-PERF-003`, `UC-PT-05`, `UC-PT-13`; gap `G-05`.

---

## 2. Use-Case Catalogue (`UC-EAXLE-01..07`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-EAXLE-01` Dual-motor torque split and vectoring | `ECU-PT-VCU`, `ECU-CH-ESC` | 2 ms axle torque request over CAN FD E2E | E2E/SecOC valid; both inverters ready; ESC truncation applied | Left/right torque commands within per-motor capability and ESC limit; realised axle torque published | Zero axle torque request; unlock diff; inverter STO/ASC as appropriate | `UC-PT-05`; `REQ-PT-EAXLE-FUN-001` |
| `UC-EAXLE-02` Cross-motor plausibility and divergence containment | Two `ECU-PT-MCU` feedback channels | Actual torque or speed divergence above tolerance band *(illustrative)* | Resolver and phase current plausibility valid in both inverters | Divergence classified; bounded torque or safe torque off to affected channel | Both channels to zero torque; `P1Axx` | `UC-PT-13`; `REQ-PT-EAXLE-SAF-002` |
| `UC-EAXLE-03` Differential lock / disconnect interlock | Axle demand, vehicle speed | Lock or disconnect request | Speed and differential torque below calibrated envelope | Lock/disconnect actuated with position feedback; release on exit condition | Passive-safe unlock on command loss or speed exceedance | `UC-PT-05`; `REQ-PT-EAXLE-FUN-002` |
| `UC-EAXLE-04` Thermal derate and HPC advisory fallback | `ECU-PT-TMS`, `HPC-CENTRAL`, inverter temperature | Motor/inverter/reducer cap reduced or HPC policy timeout | Valid temperature sensors; last-valid policy stored | Axle split stays inside min of local thermal cap and advisory policy | Fallback to local last-valid policy then safe thermal cap | `UC-PT-08`; `REQ-PT-EAXLE-FUN-004` (gap `G-15`) |
| `UC-EAXLE-05` ESC stability truncation precedence | `ECU-CH-ESC` | Stability intervention or asymmetric adhesion | ESC E2E status valid | Axle vectoring request clamped below ESC wheel torque limits | Yield to ESC; never override stability limit | `UC-PT-10`; `REQ-PT-EAXLE-IF-003` (gap `G-16`) |
| `UC-EAXLE-06` Production VCU + dual-MCU fallback | Signed config selects fallback | Coordinator disabled at boot | Variant dataset binds `VAR-CEV-001` or fallback flag | `ECU-PT-VCU` + two `ECU-PT-MCU` perform split; no phantom coordinator DTCs | Inverter local safe state on any E2E loss | `UC-PT-05`; `REQ-PT-EAXLE-CFG-001` (gap `G-05`) |
| `UC-EAXLE-07` Workshop diagnostics and authenticated calibration | Authorised tester, OTA backend | UDS `0x10 0x03`, `0x27`, `0x31`, A/B activation | Stationary, HV de-energised for actuator routines | DID/RID and torque-tolerance calibration readout/writes; rollback on signature failure | Retain last known-good calibration slot | `UC-PT-12`; `REQ-PT-EAXLE-DIA-003` |

---

## 3. Mandatory Requirement Types (8 Groups, 30 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-FUN-001` | `SYS.2` / `SWE.1` | In supervised mode, `ECU-PT-EAXLE` shall split the E2E-validated `ECU-PT-VCU` axle torque request between two inverter channels within per-channel capability, ESC truncation and BMS power limits | Bounds axle torque under asymmetric capability | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-002`; `ECU-PT-VCU`; `ECU-PT-MCU` | `STP-EAXLE-001`, `ITP-EAXLE-001` | `UC-EAXLE-01`, `UC-EAXLE-05` |
| `REQ-PT-EAXLE-FUN-002` | `SWE.1` | `ECU-PT-EAXLE` shall command differential lock or half-shaft disconnect only when vehicle speed and left/right torque differential are inside the calibrated envelope, with independent position confirmation | Unlock/lock outside envelope destabilises the axle | ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-002` | `UTP-EAXLE-002`, `ITP-EAXLE-002` | `UC-EAXLE-03` |
| `REQ-PT-EAXLE-FUN-003` | `SWE.1` | `ECU-PT-EAXLE` shall verify cross-motor actual torque, speed and DC-link coherence against the split command and detect divergence outside the calibrated tolerance band | Early detection of single-channel malfunction prevents yaw disturbance | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-003`; `ECU-PT-MCU` | `UTP-EAXLE-003`, `ITP-EAXLE-002` | `UC-EAXLE-02` |
| `REQ-PT-EAXLE-FUN-004` | `SWE.1` | `ECU-PT-EAXLE` shall apply the minimum of local thermal caps and any timed `HPC-CENTRAL` advisory split, falling back to local last-valid policy on advisory timeout | HPC policy is supervisory, never a safety torque loop (`G-15`) | ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-009`; `G-15` | `ITP-EAXLE-003`, `STP-EAXLE-004` | `UC-EAXLE-04` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-PERF-001` | `SYS.2` | Axle split supervision shall execute at 2 ms *(illustrative)* with CAN FD command cycle 2–10 ms *(illustrative)* and torque command timeout 20 ms *(illustrative)* | Bounds staleness of dual-motor torque commands | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002` | `STP-EAXLE-001`, `ITP-EAXLE-001` | `UC-EAXLE-01` |
| `REQ-PT-EAXLE-PERF-002` | `SYS.1` | Vehicle-level unintended axle torque shall be driven to the inverter safe state within the OEM HARA FTTI; published examples are <=60 ms for stability-threatening unwanted torque [S-03] and 200 ms / 750 ms for inverter-derived examples [S-04][S-05] | Separates vehicle-level torque FTTI from microsecond power-device protection (`G-10`) | ASIL-C/D *(illustrative)* / P0 | `REQ-PT-PERF-003`; `G-10` | `ATP-EAXLE-002`, `STP-EAXLE-002` | `UC-EAXLE-02` |
| `REQ-PT-EAXLE-PERF-003` | `HWE` / `SWE.3` | Inverter DESAT/overcurrent hardware protection (<2 µs reporting, 110 ns response class [S-36][S-38]) shall remain inside `ECU-PT-MCU`, with fault word reported to the coordinator within 10 ms *(illustrative)* | Coordinator supervision cannot replace gate-driver hardware speed | ASIL-D *(illustrative)* / P0 | `G-10`; `ECU-PT-MCU` | `STP-EAXLE-002`, `ITP-EAXLE-002` | `UC-EAXLE-02` |
| `REQ-PT-EAXLE-PERF-004` | `SWE.2` | HPC advisory split timeout shall be 50 ms *(illustrative)* followed by last-valid local policy, with no SOME/IP message in the fast torque path | Enforces `G-11`/`G-15` boundary | ASIL-B / SEC P1 | `G-11`; `G-15` | `ITP-EAXLE-003` | `UC-EAXLE-04` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-SAF-001` | `SYS.1` | Safety Goal `SG-PT-EAXLE-01`: avoid unintended acceleration or braking axle torque and avoid yaw-destabilising cross-motor torque asymmetry | Published inverter goals span ASIL-C/D unintended torque, ASIL-C unintended braking and ASIL-A loss of drive [S-04]; catalog blanket ASIL-D is *(illustrative pending OEM HARA)* | ASIL-C/D *(illustrative)* / P0 | `REQ-PT-SAF-003`; `G-01` | `ATP-EAXLE-002`, `HAZ-EAXLE-001` | `UC-EAXLE-01`, `UC-EAXLE-02` |
| `REQ-PT-EAXLE-SAF-002` | `SYS.2` | TSR `TSR-PT-EAXLE-01`: cross-motor plausibility shall compare commanded split, actual torque and speed on both channels and transition to safe torque off / ASC / freewheeling coordinated with each inverter safety concept on divergence | Dual-channel independent monitoring prevents single-point unintended torque | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `G-10` | `STP-EAXLE-002`, `ITP-EAXLE-002` | `UC-EAXLE-02` |
| `REQ-PT-EAXLE-SAF-003` | `SWE.1` | SSR `SSR-PT-EAXLE-01`: all safety-relevant CAN FD signals (`PT_EAXLE_ActualTorque`, both `PT_MCU_ActualTorque`, `EscTqCluPtMaxFast`, `PT_BMS_PowerLimits`) shall be checked for E2E CRC, live counter, Data ID and timeout before use | AUTOSAR E2E return codes must be checked by SWC, not only configured in the transformer | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005` | `UTP-EAXLE-001`, `ITP-EAXLE-001` | `UC-EAXLE-01`, `UC-EAXLE-05` |
| `REQ-PT-EAXLE-SAF-004` | `SWE.3` / `SWE.4` | Safety enables and split bounds shall use dual-inverted storage with independent read-back and WdgM alive/logical supervision in ASIL-D runnables | Detects stuck-at and single-point faults per AUTOSAR safety requirements | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-006` | `UTP-EAXLE-004`, `ITP-EAXLE-003` | `UC-EAXLE-01` |
| `REQ-PT-EAXLE-SAF-005` | `SYS.1` | On any ASIL-D axle fault the defined safe state shall be zero axle torque request to both inverters with inverter safe state confirmed, diff unlocked and propulsion-unavailable flag to `ECU-PT-VCU` | Consistent with D1 safe state and chassis stability expectation | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-CH-ESC` | `ATP-EAXLE-002`, `STP-EAXLE-002` | `UC-EAXLE-02`, `UC-EAXLE-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-SEC-001` | `SYS.2` | Coordinator shall perform authenticated secure boot with HSM-stored keys and reject unsigned torque-vectoring calibration or OTA images | UN R156 SUMS and ISO/SAE 21434 | SEC P0 | `REQ-PT-SEC-001`; [ecu-sy-ota.md](./ecu-sy-ota.md) | `STP-EAXLE-004`, `ITP-EAXLE-003` | `UC-EAXLE-07` |
| `REQ-PT-EAXLE-SEC-002` | `SWE.2` | Dual CAN FD torque command and feedback frames shall carry SecOC MAC and freshness with Freshness Manager synchronisation | Prevents spoofed split demands and fabricated actual torque [S-18] | SEC P0 | `REQ-PT-SEC-002`; [ecu-sy-sec.md](./ecu-sy-sec.md) | `ITP-EAXLE-003` | `UC-EAXLE-01` |
| `REQ-PT-EAXLE-SEC-003` | `SWE.2` | HPC advisory split service shall be authenticated and rate-limited with no direct write path to fast inverter command PDUs | FFI between Adaptive policy domain and CP safety torque loop (`G-15`) | ASIL-D / SEC P0 | `REQ-PT-SEC-004` | `STP-EAXLE-004`, `ITP-EAXLE-003` | `UC-EAXLE-04` |
| `REQ-PT-EAXLE-SEC-004` | `SYS.2` | Authentication failure counter above calibrated threshold *(illustrative)* shall cause fail-silent rejection, zero split increment and security DTC with audit log | UN R155 containment without disturbing inverter hardware protection | SEC P1 | `REQ-PT-SEC-006` | `ITP-EAXLE-003` | `UC-EAXLE-02` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-DIA-001` | `SWE.1` | Coordinator shall implement UDS `0x10`, `0x27` SecurityAccess, `0x22`, `0x2E`, `0x31`, `0x19`, `0x14` and `0x29` Authentication where OEM PKI is deployed, distinguishing `0x27` from `0x29` per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) | Workshop and end-of-line access | QM / P0 | `REQ-PT-DIA-001` | `ITP-EAXLE-004` | `UC-EAXLE-07` |
| `REQ-PT-EAXLE-DIA-002` | `SWE.1` | Coordinator shall expose DID `0xF190` VIN, `0xF195` serial, `0xF18C` boot SW ID, `0xF430` left/right actual torque and `0xF431` axle split ratio *(illustrative DID allocation)* | Field diagnosis of split and plausibility faults | QM / P1 | `REQ-PT-DIA-002` | `ITP-EAXLE-004` | `UC-EAXLE-07` |
| `REQ-PT-EAXLE-DIA-003` | `SWE.1` | RID `0x0430` differential lock test and `0x0431` cross-motor plausibility self-test shall execute only in `SERVICE` with HV de-energised and axle stationary *(illustrative RID allocation)* | Prevents workshop-induced axle movement or yaw event | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-003` | `ITP-EAXLE-004`, `STP-EAXLE-002` | `UC-EAXLE-07` |
| `REQ-PT-EAXLE-DIA-004` | `SYS.2` | DTCs `P0A93`, `P1A50`, `P1A51`, `U0100`, `U0293`, `U0300` shall store freeze frame with left/right torque, speed, ESC limit, inverter fault word and split ratio | Diagnosis of dual-channel coherence faults | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-005` | `ITP-EAXLE-004` | `UC-EAXLE-02`, `UC-EAXLE-04` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-CFG-001` | `DOM` / `SYS.1` | Signed configuration shall select `SUPERVISED_DUAL_MOTOR` or `VCU_DUAL_MCU_FALLBACK`, binding motor count, inverter channels, differential hardware presence and axle gear ratio at secure boot | Resolves `G-05` by making production fallback an explicit first-class variant | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-001`; `G-05` | `ATP-EAXLE-003`, `STP-EAXLE-003` | `UC-EAXLE-06` |
| `REQ-PT-EAXLE-CFG-002` | `SYS.2` | Torque command tolerance band, split limits and thermal caps shall be bound to the signed `ECU-PT-MCU` and `ECU-PT-BMS` datasets; mismatch inhibits `READY` | Aligns tolerance derivation with SAE 2023-01-0548 intent and prevents incoherent split | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `G-10` | `STP-EAXLE-003`, `ITP-EAXLE-002` | `UC-EAXLE-01` |
| `REQ-PT-EAXLE-CFG-003` | `SWE.2` | In fallback mode the coordinator shall disable split publication and suppress its own DTCs; `ECU-PT-VCU` and two `ECU-PT-MCU` own the split | Prevents phantom faults and duplicate torque authority | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-004`; `G-05` | `STP-EAXLE-003`, `ITP-EAXLE-003` | `UC-EAXLE-06` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-IF-001` | `SWE.2` | `PT_EAXLE_ActualTorque` and per-channel split commands shall carry torque in Nm, speed in rpm, inverter status and DC-link voltage in V, little-endian, E2E Profile 4 with 16-bit counter, 32-bit CRC (0xF4ACFB13) and Data ID | Payload-dependent AUTOSAR P4 selection for CAN FD [S-17] | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-002`; `ECU-PT-VCU`; `ECU-PT-MCU` | `ITP-EAXLE-001`, `UTP-EAXLE-001` | `UC-EAXLE-01` |
| `REQ-PT-EAXLE-IF-002` | `SWE.2` | Fast axle torque path shall use AUTOSAR CP CAN FD `EXP_AIPowertrain` fast/slow torque semantics; SOME/IP and Signal-to-Service Translation shall carry advisory policy only | No Ethernet service in the torque loop (`G-11`) | ASIL-D / SEC P0 | `REQ-PT-SEC-002`; `G-11` | `ITP-EAXLE-001`, `ITP-EAXLE-003` | `UC-EAXLE-04` |
| `REQ-PT-EAXLE-IF-003` | `SYS.2` | `EscTqCluPtMaxFast` / `EscTqCluPtMinFast` and `VlcTqWhlPtMax/Min` from `ECU-CH-ESC` shall take precedence over axle vectoring and advisory split requests | ESC stability truncation authority (`G-16`) | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-003`; `ECU-CH-ESC` | `STP-EAXLE-001`, `ITP-EAXLE-001` | `UC-EAXLE-05` |
| `REQ-PT-EAXLE-IF-004` | `SWE.2` | Inverter DESAT/OC fault words and safe-state confirmations from both `ECU-PT-MCU` shall be E2E-protected and aggregated for coordinator plausibility; hardware inverter protection remains local | Separates power-device protection time from vehicle torque FTTI (`G-10`) | ASIL-D *(illustrative)* / P0 | `G-10`; `ECU-PT-MCU` | `ITP-EAXLE-002` | `UC-EAXLE-02` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-ENV-001` | `HWE` | Coordinator electronics shall withstand UN R10 07 series immunity levels (30 V/m ALSE over 90 percent of 20–2000 MHz, 10 V/m over 2000–6000 MHz) and ISO 7637-2 pulses -75 V / +37 V / +10 V on 12 V supply | EMC immunity contributes to the functional-safety external environment | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-002` | `STP-EAXLE-005`, `ATP-EAXLE-003` | `UC-EAXLE-01` |
| `REQ-PT-EAXLE-ENV-002` | `HWE` | Coordinator shall meet LV 124 and ISO 16750-1:2023 / ISO 16750-2:2023 environmental and electrical-load requirements in axle-housing ambient | Powertrain-bay thermal and vibration exposure | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-003` | `STP-EAXLE-005` | `UC-EAXLE-04` |
| `REQ-PT-EAXLE-ENV-003` | `HWE` | 12 V control supply shall survive `PWR-LV-CRITICAL` cold-crank dip with hold-up capacitance and auxiliary shedding; standby aligned with ~100 µA buck class *(illustrative target)* | Prevents loss of axle supervision at low supply (`G-14`) | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `G-14` | `STP-EAXLE-005`, `ITP-EAXLE-002` | `UC-EAXLE-02` |
| `REQ-PT-EAXLE-ENV-004` | `HWE` | HV-LV isolation and thermal supervision shall align with 100 Ω/V DC / 500 Ω/V AC regulatory floor and inverter junction cap | Axle-mounted electronics share the HV enclosure | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-006` | `STP-EAXLE-005`, `ATP-EAXLE-003` | `UC-EAXLE-04` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow the Spec Kit + v-model ID schema (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`) in [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md); local toolchain configuration is referenced only as plain code (`spec-kit-v-model` v0.7.2, `.specify/`, `.opencode/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`) and is never linked from published Markdown.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-EAXLE-001` | Supervised dual-motor eAxle shall split axle torque safely under driver, ESC, BMS and thermal constraints, with explicit production fallback to `ECU-PT-VCU` + two `ECU-PT-MCU`; UN R100, UN R10, ISO 21448 | `REQ-PT-EAXLE-SAF-001`, `REQ-PT-EAXLE-ENV-001`, `REQ-PT-EAXLE-CFG-001` | `ATP-EAXLE-003` | Regulatory and variant-scope conformance | **Status**: Approved |
| `SYS.1` | `SYS1-EAXLE-001` | Safety Goal `SG-PT-EAXLE-01`: avoid unintended acceleration/braking axle torque and yaw-destabilising cross-motor asymmetry; FTTI derived from OEM HARA | `REQ-PT-EAXLE-SAF-001`, `REQ-PT-EAXLE-SAF-005` | `ATP-EAXLE-002` | HARA coverage, FTTI split, safe state | **Status**: Approved |
| `SYS.1` | `SYS1-EAXLE-002` | Vehicle-level dual-motor axle torque function shall operate in supervised mode or production `VCU` + dual-`MCU` fallback with ESC precedence and authenticated HPC advisory policy | `REQ-PT-EAXLE-FUN-001`, `REQ-PT-EAXLE-CFG-001`, `REQ-PT-EAXLE-SEC-001` | `ATP-EAXLE-001` | Use-case, variant and security-goal validation | **Status**: Approved |
| `HAZ` | `HAZ-EAXLE-001` | Hazards: unintended axle torque, asymmetric left/right torque causing yaw, differential lock at high speed, thermal runaway of axle inverter; SOTIF split policy on low adhesion | `REQ-PT-EAXLE-SAF-001`, `REQ-PT-EAXLE-SAF-002` | `ATP-EAXLE-002` | HARA and ISO 21448:2022 triggering-condition analysis | **Status**: Approved |
| `SYS.2` | `SYS2-EAXLE-001` | Allocate dual-channel E2E torque split, ESC precedence and cross-motor plausibility to `ECU-PT-EAXLE` in supervised mode; bind fallback mode when coordinator disabled | `REQ-PT-EAXLE-FUN-001`, `REQ-PT-EAXLE-PERF-001`, `REQ-PT-EAXLE-IF-003` | `STP-EAXLE-001` | TSR allocation, timing budget, FFI | **Status**: Approved |
| `SYS.2` | `SYS2-EAXLE-002` | Allocate divergence safe-state coordination with inverter STO/ASC/freewheeling while keeping DESAT/OC protection inside `ECU-PT-MCU` | `REQ-PT-EAXLE-SAF-002`, `REQ-PT-EAXLE-PERF-002`, `REQ-PT-EAXLE-PERF-003` | `STP-EAXLE-002` | HIL torque fault injection, FTTI measurement | **Status**: Approved |
| `SYS.2` | `SYS2-EAXLE-003` | Bind signed mode, motor count, gear ratio, tolerance band and thermal caps at boot; suppress coordinator DTC in fallback | `REQ-PT-EAXLE-CFG-001`..`003` | `STP-EAXLE-003` | Variant matrix and config-signature tests | **Status**: Approved |
| `SYS.2` | `SYS2-EAXLE-004` | Secure boot, SecOC on CAN FD, authenticated HPC advisory boundary and `0x27`/`0x29` diagnostic separation | `REQ-PT-EAXLE-SEC-001`..`004` | `STP-EAXLE-004` | TARA, SecOC freshness, advisory-timeout tests | **Status**: Approved |
| `HWE` | `HWE-EAXLE-001` | Lockstep `AURIX TC4x` MCU, dual CAN FD transceivers, HSM, external watchdog, hold-up supply, differential-lock driver with position sense and HV-LV isolation | `REQ-PT-EAXLE-IF-001`, `REQ-PT-EAXLE-ENV-001`..`004` | `STP-EAXLE-005` | FMEDA, EMC, LV 124/ISO 16750, isolation test | **Status**: Approved |
| `SWE.1` | `SWE1-EAXLE-001` | Software safety requirements: E2E CRC/counter/timeout checks before use, dual-inverted split enable, ESC precedence, cross-motor tolerance and Dem reporting | `REQ-PT-EAXLE-FUN-003`, `REQ-PT-EAXLE-SAF-003`, `REQ-PT-EAXLE-DIA-002` | `ITP-EAXLE-001`, `UTP-EAXLE-001` | SSR bidirectional trace, E2E fault injection | **Status**: Approved |
| `SWE.2` | `SWE2-EAXLE-001` | Partition 4 SWCs on AUTOSAR CP R24-11: `AxleSplit_SW`, `DiffLock_SW`, `CrossMotorPlaus_SW`, `DerateSup_SW`; RTE/VFB, E2E Transformer, SecOC, WdgM, Dem/DCM, FiM | `REQ-PT-EAXLE-SAF-004`, `REQ-PT-EAXLE-SEC-002`, `REQ-PT-EAXLE-IF-002` | `ITP-EAXLE-003` | FFI, CPU/WCET budget, WdgM supervision | **Status**: Approved |
| `SWE.3` | `SWE3-EAXLE-001` | Module design: `SplitCalc_Run`, `EscArb_Run`, `DiffCtl_Run`, `CrossPlaus_Run`, `DerateArb_Run`, `DiagServ_Run` with state machines and error codes | `REQ-PT-EAXLE-PERF-004`, `REQ-PT-EAXLE-DIA-003`, `REQ-PT-EAXLE-FUN-002` | `UTP-EAXLE-002`, `UTP-EAXLE-003` | Control-flow, tolerance and boundary values | **Status**: Approved |
| `SWE.4` | `SWE4-EAXLE-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, dual-inverted enable words, saturation of split torque, explicit E2E return-code evaluation, Dem reporting | `REQ-PT-EAXLE-SAF-004`, `REQ-PT-EAXLE-SEC-004` | `UTP-EAXLE-004` | Unit test MC/DC, static analysis, compiler warnings | **Status**: Approved |

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1`/`HAZ` against regulation, HARA and SOTIF; `STP` verifies `SYS.2`/`HWE` allocation, inverter boundary and safety mechanisms; `ITP` verifies `SWE.1`/`SWE.2` integration, E2E/SecOC, ESC precedence and UDS; `UTP` verifies `SWE.3`/`SWE.4` runnables and defensive code.

**Implements**: `REQ-PT-EAXLE-FUN-001..004`, `REQ-PT-EAXLE-PERF-001..004`, `REQ-PT-EAXLE-SAF-001..005`, `REQ-PT-EAXLE-SEC-001..004`, `REQ-PT-EAXLE-DIA-001..004`, `REQ-PT-EAXLE-CFG-001..003`, `REQ-PT-EAXLE-IF-001..004`, `REQ-PT-EAXLE-ENV-001..004` at their respective ASPICE 4.1 / ISO 26262 levels.

```mermaid
flowchart LR
    DOM["DOM EAXLE 001"] --> SYS1["SYS1 EAXLE 001"]
    SYS1 --> HAZ["HAZ EAXLE 001"]
    HAZ --> SYS2["SYS2 EAXLE 001 to 004"]
    SYS2 --> HWE["HWE EAXLE 001"]
    SYS2 --> SWE1["SWE1 EAXLE 001"]
    SWE1 --> SWE2["SWE2 EAXLE 001"]
    SWE2 --> SWE3["SWE3 EAXLE 001"]
    SWE3 --> SWE4["SWE4 EAXLE 001"]
    ATP["ATP EAXLE 001 to 003"] -. verifies .-> HAZ
    STP["STP EAXLE 001 to 005"] -. verifies .-> HWE
    ITP["ITP EAXLE 001 to 004"] -. verifies .-> SWE2
    UTP["UTP EAXLE 001 to 004"] -. verifies .-> SWE4
```

---

## 5. ECU Context and Software Architecture

**Diagram 1 — Functional and block architecture.**

```mermaid
flowchart TD
    VCU["ECU PT VCU axle torque request"] -->|"CAN FD E2E and SecOC"| EAX["ECU PT EAXLE supervised mode"]
    ESC["ECU CH ESC stability truncation"] -->|"EscTqCluPtMaxFast E2E"| EAX
    BMS["ECU PT BMS power limits"] -->|"CAN FD E2E"| EAX
    HPC["HPC CENTRAL advisory efficiency split"] -. "SOME/IP timed policy only" .-> EAX
    EAX -->|"Left channel torque E2E"| MCUL["ECU PT MCU left inverter"]
    EAX -->|"Right channel torque E2E"| MCUR["ECU PT MCU right inverter"]
    MCUL --> MOTL["Left motor and reducer"]
    MCUR --> MOTR["Right motor and reducer"]
    MOTL --> AXLE["Dual motor axle and wheels"]
    MOTR --> AXLE
    EAX --> DIFF["Differential lock or half shaft disconnect"]
    DIFF --> AXLE
    MCUL -->|"Actual torque DESAT thermal"| EAX
    MCUR -->|"Actual torque DESAT thermal"| EAX
    EAX -->|"PT EAXLE ActualTorque E2E"| VCU
    EAX -->|"Propulsion status"| ESC
```

**Diagram 2 — Supervised vs production fallback redundancy topology.**

```mermaid
flowchart LR
    subgraph SUP["Optional supervised mode"]
      COORD["ECU PT EAXLE coordinator"] --> L1["MCU left torque command"]
      COORD --> R1["MCU right torque command"]
      COORD --> PLAUS["Cross motor plausibility"]
    end
    subgraph FALL["Production fallback G 05"]
      VCUF["ECU PT VCU split"] --> L2["MCU left inverter"]
      VCUF --> R2["MCU right inverter"]
      L2 --> P2["Paired inverter fault coordination"]
      R2 --> P2
    end
    CFG["Signed variant mode at boot"] --> SUP
    CFG --> FALL
    ESCX["ESC truncation priority"] --> COORD
    ESCX --> VCUF
    L1 --> HW1["Gate driver DESAT and ASC local"]
    R1 --> HW2["Gate driver DESAT and ASC local"]
    L2 --> HW1
    R2 --> HW2
```

**Diagram 3 — Operating-mode state machine.**

```mermaid
stateDiagram-v2
  state "FALLBACK_DISABLED" as FALLBACK_DISABLED
  state "INIT" as INIT
  state "AXLE_IDLE" as AXLE_IDLE
  state "AXLE_SPLIT" as AXLE_SPLIT
  state "TORQUE_VECTORING" as TORQUE_VECTORING
  state "THERMAL_DERATE" as THERMAL_DERATE
  state "ESC_YIELD" as ESC_YIELD
  state "SAFE_TORQUE_OFF" as SAFE_TORQUE_OFF
  state "SERVICE" as SERVICE
  [*] --> INIT
  INIT --> FALLBACK_DISABLED: "Signed config selects VCU dual MCU fallback"
  INIT --> AXLE_IDLE: "Supervised mode and boot self test passed"
  AXLE_IDLE --> AXLE_SPLIT: "Valid axle request ESC limit and BMS limits"
  AXLE_SPLIT --> TORQUE_VECTORING: "Asymmetric adhesion or vectoring demand"
  TORQUE_VECTORING --> AXLE_SPLIT: "Symmetric demand restored"
  AXLE_SPLIT --> THERMAL_DERATE: "Motor inverter or reducer cap reduced"
  TORQUE_VECTORING --> THERMAL_DERATE: "Thermal cap reduced"
  THERMAL_DERATE --> AXLE_SPLIT: "Thermal recovery"
  AXLE_SPLIT --> ESC_YIELD: "ESC intervention active"
  TORQUE_VECTORING --> ESC_YIELD: "ESC intervention active"
  ESC_YIELD --> AXLE_SPLIT: "ESC releases within limit"
  AXLE_SPLIT --> SAFE_TORQUE_OFF: "E2E divergence plausibility or inverter fault"
  TORQUE_VECTORING --> SAFE_TORQUE_OFF: "Cross motor divergence"
  THERMAL_DERATE --> SAFE_TORQUE_OFF: "Thermal trip"
  SAFE_TORQUE_OFF --> AXLE_IDLE: "Fault diagnosed and reset"
  AXLE_IDLE --> SERVICE: "Stationary HV de energised UDS session"
  SERVICE --> AXLE_IDLE: "Routines complete"
```

**Software partitioning and interfaces (`SWE2-EAXLE-001`).**

| SWC ID | Role | Partition | Principal ports / services | Scheduling *(illustrative)* |
|---|---|---|---|---|
| `SWC-PT-EAXLE-SPLT` | `AxleSplit_SW` | ASIL-D CP safety partition | `PT_VCU_AxleReq`, `EscTqCluPtMaxFast`, `PT_BMS_PowerLimits`, `Split_L/Nm`, `PT_EAXLE_ActualTorque` | 2 ms runnable |
| `SWC-PT-EAXLE-DIFF` | `DiffLock_SW` | ASIL-B CP partition | `Locker_Cmd`, `Locker_Pos`, `Axle_Speed_rpm`, `Delta_Torque_Nm` | 10 ms runnable |
| `SWC-PT-EAXLE-PLAU` | `CrossMotorPlaus_SW` | ASIL-D CP safety partition | `PT_MCU_ActualTorque_L/R`, `Speed_L/R`, `Inverter_FaultWord_L/R`, `Safe_Torque_Off_Req` | 2 ms runnable |
| `SWC-PT-EAXLE-DERT` | `DerateSup_SW` | ASIL-B CP partition + QM advisory | `Motor_Temp_L/R`, `Inverter_Temp_L/R`, `HPC_Advisory_Split`, `Thermal_Cap_Nm` | 10 ms runnable |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-PT-EAXLE-SPLT` — `AxleSplit_SW` (Axle Torque Split and ESC Arbitration)

**Role (ASIL-D *(illustrative)*):** Computes left/right inverter torque commands from the VCU axle request under ESC stability truncation, BMS power limits and per-channel capability, with dual-inverted enable and explicit fail-safe zero torque. Traces `REQ-PT-EAXLE-FUN-001`, `REQ-PT-EAXLE-SAF-003`, `REQ-PT-EAXLE-IF-001`, `REQ-PT-EAXLE-IF-003`.

**Diagram 4 — Block architecture.**

```mermaid
flowchart LR
    REQ["VCU axle torque request E2E"] --> GATE["E2E SecOC and timeout gate"]
    ESC["ESC max min wheel torque"] --> ARB["ESC and BMS precedence arbiter"]
    BMS["BMS charge discharge limits"] --> ARB
    GATE --> ARB
    CAP["Per motor capability and thermal cap"] --> SPLIT["Bounded torque split calculator"]
    ARB --> SPLIT
    SPLIT --> EN["Dual inverted enable words"]
    EN --> L["Left inverter torque command E2E"]
    EN --> R["Right inverter torque command E2E"]
    SPLIT --> PUB["PT_EAXLE_ActualTorque and split ratio"]
```

**Diagram 5 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["2 ms split supervision tick"] --> CFG{"Supervised mode selected"}
    CFG -- "No" --> FB["Suppress split output fallback owned by VCU"]
    CFG -- "Yes" --> E2E{"E2E CRC counter Data ID and SecOC OK"}
    E2E -- "No" --> ZERO["Zero axle torque request and safe state"]
    E2E -- "Yes" --> ESC{"ESC truncation and BMS limit valid"}
    ESC -- "No" --> ZERO
    ESC -- "Yes" --> CAP{"Requested split within per motor capability"}
    CAP -- "No" --> CLAMP["Saturate split to min of capability and thermal cap"]
    CAP -- "Yes" --> VEC{"Vectoring or asymmetric adhesion demand"}
    VEC -- "Yes" --> VECALC["Apply bounded left right delta with yaw check"]
    VEC -- "No" --> SYM["Apply symmetric split"]
    CLAMP --> CHK{"Dual inverted enable readback OK"}
    VECALC --> CHK
    SYM --> CHK
    CHK -- "No" --> ZERO
    CHK -- "Yes" --> OUT["Publish left right commands E2E"]
    ZERO --> DTC["Report U0100 or U0293 or P1A50 and unlock diff"]
```

**Diagram 6 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant VCU as "ECU PT VCU"
    participant ESC as "ECU CH ESC"
    participant BMS as "ECU PT BMS"
    participant SPLT as "AxleSplit_SW"
    participant MCUL as "ECU PT MCU left"
    participant MCUR as "ECU PT MCU right"
    VCU->>SPLT: "Axle torque request E2E Profile 4 and SecOC"
    ESC->>SPLT: "EscTqCluPtMaxFast E2E"
    BMS->>SPLT: "Power limits E2E"
    SPLT->>SPLT: "Arbitrate min of VCU ESC BMS thermal caps"
    SPLT->>MCUL: "Left torque command E2E"
    SPLT->>MCUR: "Right torque command E2E"
    MCUL-->>SPLT: "Actual torque and inverter fault word"
    MCUR-->>SPLT: "Actual torque and inverter fault word"
    SPLT-->>VCU: "PT_EAXLE_ActualTorque E2E"
    alt E2E or ESC or divergence fault
      SPLT->>MCUL: "Zero torque request"
      SPLT->>MCUR: "Zero torque request"
      SPLT-->>VCU: "Propulsion unavailable and DTC"
    end
```

**Diagram 7 — State view.**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "IDLE" as IDLE
  state "SPLIT_ACTIVE" as SPLIT_ACTIVE
  state "VECTORING" as VECTORING
  state "ESC_CLAMPED" as ESC_CLAMPED
  state "DERATE_CLAMPED" as DERATE_CLAMPED
  state "SAFE_ZERO" as SAFE_ZERO
  [*] --> INIT
  INIT --> IDLE: "Supervised mode and self test passed"
  IDLE --> SPLIT_ACTIVE: "Valid axle request"
  SPLIT_ACTIVE --> VECTORING: "Yaw or adhesion vectoring demand"
  VECTORING --> SPLIT_ACTIVE: "Symmetric demand"
  SPLIT_ACTIVE --> ESC_CLAMPED: "ESC truncation active"
  VECTORING --> ESC_CLAMPED: "ESC truncation active"
  SPLIT_ACTIVE --> DERATE_CLAMPED: "Thermal cap lower than request"
  ESC_CLAMPED --> SPLIT_ACTIVE: "ESC released"
  DERATE_CLAMPED --> SPLIT_ACTIVE: "Thermal cap restored"
  SPLIT_ACTIVE --> SAFE_ZERO: "E2E or enable or plausibility fault"
  VECTORING --> SAFE_ZERO: "Cross motor divergence"
  ESC_CLAMPED --> SAFE_ZERO: "ESC timeout"
  SAFE_ZERO --> IDLE: "Diagnosed reset"
```

**Inputs / outputs, scheduling and calibration (`MOD-EAXLE-001`).**

| Item | Detail |
|---|---|
| Inputs | `PT_VCU_AxleReq`, `EscTqCluPtMaxFast`/`MinFast`, `PT_BMS_PowerLimits`, `Thermal_Cap_Nm`, dual inverter actual torque, signed mode config |
| Outputs | `Split_L_Nm`, `Split_R_Nm`, `PT_EAXLE_ActualTorque`, `Zero_Torque_Req`, Dem `P1A50`/`U0100`/`U0293` |
| Scheduling | `TASK_AXLE_2MS` 2 ms *(illustrative)*; WCET < 60 us *(assumption)* |
| Calibration *(illustrative)* | Torque command tolerance band derived per SAE 2023-01-0548 methodology, split delta limit, yaw-rate plausibility bound, ESC precedence hysteresis |
| Failure modes and DTC/UDS | E2E loss, ESC timeout, capability mismatch, dual-enable read-back fault → zero axle torque + unlock diff; `0x22` DID `0xF430`/`0xF431`, `0x19`/`0x14` |

### 6.2 `SWC-PT-EAXLE-DIFF` — `DiffLock_SW` (Differential Lock and Disconnect Interlock)

**Role (ASIL-B *(illustrative)*):** Controls axle differential lock or half-shaft disconnect actuator with speed/torque-differential interlocks and position confirmation, reverting to passive-safe unlock on loss of command. Traces `REQ-PT-EAXLE-FUN-002`, `REQ-PT-EAXLE-SAF-005`.

**Diagram 8 — Block architecture.**

```mermaid
flowchart LR
    CMD["Lock or disconnect request"] --> GATE["Speed and torque delta envelope gate"]
    SPD["Axle wheel speed L and R"] --> GATE
    DT["Left right torque delta"] --> GATE
    GATE --> DRV["Locker driver with dual channel inhibit"]
    DRV --> ACT["Differential lock or disconnect actuator"]
    POS["Actuator position sensor"] --> MON["Position confirmation and timeout"]
    ACT --> POS
    MON -- "Mismatch or timeout" --> UNLOCK["Passive safe unlock"]
    MON -- "Confirmed" --> PUB["Publish Locker_State"]
```

**Diagram 9 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["10 ms differential control tick"] --> SUP{"Supervised mode and actuator equipped"}
    SUP -- "No" --> PASSIVE["Hold passive safe unlock no command"]
    SUP -- "Yes" --> ENV{"Speed and torque delta inside lock envelope"}
    ENV -- "No" --> UNLOCK["Command unlock and report inhibit"]
    ENV -- "Yes" --> CMD{"Lock requested and E2E valid"}
    CMD -- "No" --> UNLOCK
    CMD -- "Yes" --> DRV["Drive lock actuator"]
    DRV --> POS{"Position confirmed before timeout"}
    POS -- "No" --> UNLOCK
    POS -- "Yes" --> LOCKED["Publish locked state"]
```

**Diagram 10 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant SPLT as "AxleSplit_SW"
    participant DIFF as "DiffLock_SW"
    participant ACT as "Locker actuator and position sensor"
    participant ESC as "ECU CH ESC"
    SPLT->>DIFF: "Lock request with axle speed and torque delta"
    ESC-->>DIFF: "Stability inhibit flag"
    alt Stability inhibit or envelope exceeded
      DIFF->>ACT: "Command passive safe unlock"
      DIFF-->>SPLT: "Lock inhibited and DTC"
    else Conditions satisfied
      DIFF->>ACT: "Energise lock actuator"
      ACT-->>DIFF: "Position confirmed"
      DIFF-->>SPLT: "Locker_State locked"
    end
```

**Diagram 11 — State view.**

```mermaid
stateDiagram-v2
  state "UNLOCKED" as UNLOCKED
  state "LOCKING" as LOCKING
  state "LOCKED" as LOCKED
  state "UNLOCKING" as UNLOCKING
  state "INHIBITED" as INHIBITED
  [*] --> UNLOCKED
  UNLOCKED --> LOCKING: "Request inside speed and torque envelope"
  LOCKING --> LOCKED: "Position confirmed before timeout"
  LOCKING --> INHIBITED: "Timeout or speed exceedance"
  LOCKED --> UNLOCKING: "Release request or envelope exit"
  UNLOCKING --> UNLOCKED: "Position confirmed"
  INHIBITED --> UNLOCKED: "Passive safe unlock confirmed"
```

**Inputs / outputs, scheduling and calibration (`MOD-EAXLE-002`).**

| Item | Detail |
|---|---|
| Inputs | Lock/disconnect request, axle speed L/R, torque delta, ESC inhibit, actuator position, E2E status |
| Outputs | `Locker_Cmd`, `Locker_State`, Dem `P1A51` and inhibit event |
| Scheduling | 10 ms runnable *(illustrative)* |
| Calibration *(illustrative)* | Max lock speed, max torque delta, actuator travel timeout, unlock hysteresis |
| Failure modes and DTC/UDS | Actuator stuck, position sensor open, speed exceedance → passive-safe unlock, `0x19`, RID `0x0430` in `SERVICE` with axle stationary |

### 6.3 `SWC-PT-EAXLE-PLAU` — `CrossMotorPlaus_SW` (Cross-Motor Coherence and Safe-State Latch)

**Role (ASIL-D *(illustrative)*):** Compares commanded split against both inverter actual torque, speed and fault words, detects single-channel divergence or inverter fault escalation, and latches the axle safe state. Traces `REQ-PT-EAXLE-FUN-003`, `REQ-PT-EAXLE-SAF-002`, `REQ-PT-EAXLE-IF-004`.

**Diagram 12 — Block architecture.**

```mermaid
flowchart LR
    CMD["Commanded left right split"] --> CMP["Torque and speed coherence comparator"]
    ACTL["Left MCU actual torque speed fault"] --> CMP
    ACTR["Right MCU actual torque speed fault"] --> CMP
    TOL["Signed tolerance band"] --> CMP
    CMP -->|"Within band and no inverter fault"| OK["Coherence OK"]
    CMP -->|"Divergence or DESAT or E2E fault"| LATCH["Safe state latch"]
    LATCH --> ZERO["Zero torque to both inverters"]
    LATCH --> STO["STO ASC or freewheeling coordination with MCU"]
    LATCH --> DEM["Dem P1A50 or U0293 and freeze frame"]
```

**Diagram 13 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["2 ms cross motor plausibility tick"] --> E2E{"Both MCU feedback E2E valid"}
    E2E -- "No" --> FS["Latch safe state zero torque and DTC"]
    E2E -- "Yes" --> FAULT{"Either inverter DESAT OC or thermal trip active"}
    FAULT -- "Yes" --> FS
    FAULT -- "No" --> TORQ{"Actual torque within tolerance of command"}
    TORQ -- "No" --> FS
    TORQ -- "Yes" --> SPEED{"Left right speed and DC link coherent"}
    SPEED -- "No" --> FS
    SPEED -- "Yes" --> OK["Publish coherence OK"]
    FS --> SAFE["Coordinate inverter STO ASC or freewheeling and unlock diff"]
```

**Diagram 14 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant SPLT as "AxleSplit_SW"
    participant PLAU as "CrossMotorPlaus_SW"
    participant MCUL as "ECU PT MCU left"
    participant MCUR as "ECU PT MCU right"
    participant VCU as "ECU PT VCU"
    SPLT-->>PLAU: "Commanded left right split"
    MCUL->>PLAU: "Actual left torque speed fault word E2E"
    MCUR->>PLAU: "Actual right torque speed fault word E2E"
    PLAU->>PLAU: "Tolerance band and inverter fault evaluation"
    alt Divergence or inverter hardware trip
      PLAU->>MCUL: "Zero torque and safe state coordination"
      PLAU->>MCUR: "Zero torque and safe state coordination"
      PLAU-->>VCU: "Propulsion unavailable P1A50"
    else Coherent
      PLAU-->>SPLT: "Plausibility passed"
    end
```

**Diagram 15 — State view.**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "COHERENT" as COHERENT
  state "DEBOUNCE" as DEBOUNCE
  state "SAFE_LATCHED" as SAFE_LATCHED
  [*] --> INIT
  INIT --> COHERENT: "Both channels E2E valid"
  COHERENT --> DEBOUNCE: "Torque or speed deviation detected"
  DEBOUNCE --> COHERENT: "Deviation clears before debounce"
  DEBOUNCE --> SAFE_LATCHED: "Deviation persists or inverter trip"
  COHERENT --> SAFE_LATCHED: "E2E loss or DESAT fault word"
  SAFE_LATCHED --> INIT: "Diagnosed reset in SERVICE"
```

**Inputs / outputs, scheduling and calibration (`MOD-EAXLE-003`).**

| Item | Detail |
|---|---|
| Inputs | Commanded split, both `PT_MCU_ActualTorque`, speeds, inverter fault words, signed tolerance band, E2E status |
| Outputs | `Coherence_OK`, `Safe_Torque_Off_Req`, `Propulsion_Unavailable`, Dem `P1A50`/`U0293` freeze frame |
| Scheduling | 2 ms runnable *(illustrative)*; inverter DESAT detection remains local in `ECU-PT-MCU` (<2 µs reporting class [S-38]) |
| Calibration *(illustrative)* | Torque tolerance percent and debounce ms (10 percent / 5 ms from D1 example), speed-delta bound, DC-link coherence window |
| Failure modes and DTC/UDS | Single-channel torque stall, resolver loss, DESAT/OC, E2E loss → zero torque, inverter safe state coordination, unlock diff; `0x19`, RID `0x0431` in `SERVICE` |

### 6.4 `SWC-PT-EAXLE-DERT` — `DerateSup_SW` (Thermal Derate and Advisory Policy Arbitration)

**Role (ASIL-B *(illustrative)*):** Computes the axle thermal torque cap from motor, inverter and reducer temperature models and arbitrates timed HPC advisory split with last-valid local fallback. Traces `REQ-PT-EAXLE-FUN-004`, `REQ-PT-EAXLE-PERF-004`, `REQ-PT-EAXLE-ENV-004` (gap `G-15`).

**Diagram 16 — Block architecture.**

```mermaid
flowchart LR
    TEMP["Motor inverter and reducer temperatures"] --> CAP["Thermal capability estimator"]
    BMSL["BMS thermal and power limits"] --> MIN["Minimum capability selector"]
    CAP --> MIN
    ADV["HPC advisory efficiency split"] --> AUTH["Authenticated timed policy gate"]
    AUTH -->|"Fresh"| MIN
    AUTH -->|"Timeout or auth fail"| LAST["Last valid local policy"]
    LAST --> MIN
    MIN --> OUT["Thermal_Cap_Nm and advised split"]
    OUT --> SPLT["AxleSplit_SW"]
    MIN --> DEM["Dem P0A93 and thermal event"]
```

**Diagram 17 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["10 ms thermal arbitration tick"] --> AUTH{"HPC advisory authenticated and fresh"}
    AUTH -- "Yes" --> USEADV["Use advisory split bounded by local cap"]
    AUTH -- "No" --> LAST{"Last valid local policy available"}
    LAST -- "No" --> SAFE["Use conservative local thermal cap"]
    LAST -- "Yes" --> USELAST["Use last valid local policy with timeout DTC"]
    USEADV --> MIN{"Temperature above derate start"}
    USELAST --> MIN
    SAFE --> MIN
    MIN -- "Yes" --> DERATE["Apply bounded torque derate and cooling demand"]
    MIN -- "No" --> FULL["Publish full capability"]
    DERATE --> TRIP{"Temperature above trip threshold"}
    TRIP -- "Yes" --> ZERO["Zero axle torque request and P0A93"]
    TRIP -- "No" --> OUT["Publish Thermal_Cap_Nm"]
    FULL --> OUT
```

**Diagram 18 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant HPC as "HPC CENTRAL advisory"
    participant DERT as "DerateSup_SW"
    participant TMS as "ECU PT TMS loop owner"
    participant SPLT as "AxleSplit_SW"
    HPC->>DERT: "SOME/IP efficiency split policy and signature"
    TMS->>DERT: "Coolant and thermal state"
    DERT->>DERT: "Validate auth timeout and min of local thermal caps"
    DERT-->>SPLT: "Thermal_Cap_Nm and bounded advised split"
    alt Advisory timeout or authentication failure
      DERT->>DERT: "Fall back to last valid local policy"
      DERT-->>SPLT: "Local conservative cap and U0293 or policy event"
    end
```

**Diagram 19 — State view.**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "FULL_CAPABILITY" as FULL_CAPABILITY
  state "ADVISORY_ACTIVE" as ADVISORY_ACTIVE
  state "LOCAL_FALLBACK" as LOCAL_FALLBACK
  state "THERMAL_DERATE" as THERMAL_DERATE
  state "THERMAL_TRIP" as THERMAL_TRIP
  [*] --> INIT
  INIT --> FULL_CAPABILITY: "Sensors and local policy valid"
  FULL_CAPABILITY --> ADVISORY_ACTIVE: "Authenticated fresh HPC policy"
  ADVISORY_ACTIVE --> LOCAL_FALLBACK: "Policy timeout or auth failure"
  LOCAL_FALLBACK --> FULL_CAPABILITY: "Policy or local cap restored"
  FULL_CAPABILITY --> THERMAL_DERATE: "Temperature above derate start"
  ADVISORY_ACTIVE --> THERMAL_DERATE: "Temperature above derate start"
  THERMAL_DERATE --> FULL_CAPABILITY: "Cool down"
  THERMAL_DERATE --> THERMAL_TRIP: "Temperature above trip threshold"
  THERMAL_TRIP --> FULL_CAPABILITY: "Cool down and diagnosed reset"
```

**Inputs / outputs, scheduling and calibration (`MOD-EAXLE-004`).**

| Item | Detail |
|---|---|
| Inputs | Motor/inverter/reducer temperatures, BMS limits, coolant state from `ECU-PT-TMS`, HPC advisory split (SOME/IP), auth/freshness status |
| Outputs | `Thermal_Cap_Nm`, bounded advised split, cooling demand, Dem `P0A93` and policy-timeout event |
| Scheduling | 10 ms thermal runnable *(illustrative)*; HPC advisory timeout 50 ms *(illustrative)* |
| Calibration *(illustrative)* | Derate start and trip temperatures, thermal time constants, conservative fallback cap, advisory rate limit |
| Failure modes and DTC/UDS | HPC timeout, authentication failure, sensor open/short, coolant loss → last-valid local policy then safe derate; `0x19`/`0x22`, `0x31` RID `0x0431` |

### 6.5 MISRA C:2025 / CERT C-oriented SWE.4 pattern (`UTP-EAXLE-004`)

```c
#include <stdint.h>
#include "Dem.h"
#include "AxleSplit_SW.h"

#define SPLIT_TORQUE_MAX_NM 4000
#define SPLIT_DELTA_MAX_NM  500

/* Bounded split with dual inverted enable and ESC precedence (SWE4-EAXLE-001). */
uint8_t AxleSplit_Compute(const int32_t req_nm, const int32_t esc_max_nm,
                          const int32_t thermal_cap_nm, const uint8_t e2e_status,
                          int32_t *const left_nm, int32_t *const right_nm)
{
    int32_t safe_req = req_nm;
    if ((left_nm == NULL) || (right_nm == NULL)) {
        return 1U;
    }
    if (e2e_status != 0U) {
        *left_nm = 0;
        *right_nm = 0;
        (void)Dem_SetEventStatus(DEM_E_AXLE_COMMS, DEM_EVENT_STATUS_FAILED);
        return 1U;
    }
    if (safe_req > esc_max_nm) { safe_req = esc_max_nm; }
    if (safe_req > thermal_cap_nm) { safe_req = thermal_cap_nm; }
    if (safe_req > SPLIT_TORQUE_MAX_NM) { safe_req = SPLIT_TORQUE_MAX_NM; }
    if (safe_req < -SPLIT_TORQUE_MAX_NM) { safe_req = -SPLIT_TORQUE_MAX_NM; }
    *left_nm = safe_req / 2;
    *right_nm = safe_req - *left_nm;
    if ((*left_nm > SPLIT_DELTA_MAX_NM) || (*left_nm < -SPLIT_DELTA_MAX_NM)) {
        *left_nm = 0;
        *right_nm = 0;
        return 1U;
    }
    return 0U;
}
```

*Static-analysis notes:* no dynamic allocation, explicit `NULL` check (CERT C EXP34-C), symmetric bounds without signed overflow (CERT C INT32-C), explicit ESC and thermal precedence, and `Dem_SetEventStatus` return deliberately ignored only on the non-safety reporting path with documented deviation *(assumption)*. All numeric limits are *(illustrative)* pending OEM HARA and signed calibration.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0A93` | Axle inverter or motor overtemperature / cooling insufficient | `DerateSup_SW` | Derate then zero axle torque + cooling request | `0x19`, `0x22` |
| `P1A50` | Cross-motor torque/speed divergence or inverter fault escalation *(illustrative)* | `CrossMotorPlaus_SW` | Zero torque to both inverters, inverter safe state, unlock diff | `0x19`, freeze frame, `0x31` RID `0x0431` |
| `P1A51` | Differential lock / disconnect position or timeout fault *(illustrative)* | `DiffLock_SW` | Passive-safe unlock, inhibit lock | `0x19`, `0x31` RID `0x0430` |
| `U0100` | Lost communication with `ECU-PT-VCU` or `ECU-CH-ESC` | `AxleSplit_SW` | Zero axle torque request, unlock diff | `0x19`, freeze frame |
| `U0293` | Lost communication with one or both `ECU-PT-MCU` | `CrossMotorPlaus_SW`, `AxleSplit_SW` | Zero axle torque, coordinated inverter safe state | `0x19`, `0x22` DID `0xF430` |
| `U0300` | Signed variant/calibration mismatch with MCU or BMS datasets | `AxleSplit_SW`, `DerateSup_SW` | Inhibit `READY`, fallback mode check | `0x19`, `0x27` SecurityAccess |
| `P1A20` | HPC advisory or diagnostic authentication failure *(illustrative)* | `DerateSup_SW` | Last-valid local policy, security audit log | `0x29` Authentication vs `0x27` per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) |

---

## Reality Cross-Check

- **HVIL / active-discharge handoff failure point (`VLP-016`, `VLP-008`):** the eAxle coordinator does not close contactors or discharge the DC link itself; it shall consume `HVIL_State` and `Discharge_Confirm_V` from `ECU-PT-HV-JB` / `ECU-PT-BMS` over E2E-protected CAN FD and command immediate torque zero plus inverter safe-off (STO/ASC) on HVIL open, active-discharge fault or contactor-weld isolation (`P1A01`). A lost HVIL mirror or failed active-discharge confirmation inhibits `AXLE_READY` and forces axle torque to zero even when `ECU-PT-VCU` requests remain fresh; pyrofuse/crash isolation stays independent of `ECU-PT-EAXLE` software.
- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **Gap `G-05` — `ECU-PT-EAXLE` is architecture-forward relative to production.** Production eAxle public literature describes physical integration of motor, inverter and reducer in a shared 3-in-1 housing (60–350 kWp, 1000–6200 Nmp, 400 V/800 V, up to ASIL-D series-proven software), dual-motor 5-in-1 electric drive systems with torque vectoring and 800 V SiC modules, and integrated 12-in-1 drive units combining motor, reducer, MCU, VCU, BMS and DC-DC in one production unit. Dual-motor split is therefore normally performed by `ECU-PT-VCU` or by paired inverters with dual-channel fault coordination, not by a separate ASIL-D coordinator ECU. This dossier resolves `G-05` by defining `SUPERVISED_DUAL_MOTOR` as an optional next-generation mode and `VCU_DUAL_MCU_FALLBACK` as the production default (`REQ-PT-EAXLE-CFG-001`, `UC-EAXLE-06`), with coordinator DTC suppression in fallback mode.
2. **Gap `G-10` — separate power-device protection time from vehicle torque FTTI.** Component gate-driver DESAT reporting is <2 µs and 110 ns response class, with SiC short-circuit withstand 2–3 µs, whereas published vehicle-level torque FTTI examples are <=60 ms for stability-threatening unwanted torque, 200 ms for inverter FSR plausibility and 750 ms for a user-specified inverter SG1. `REQ-PT-EAXLE-PERF-002` and `REQ-PT-EAXLE-PERF-003` keep DESAT/OC and ASC/freewheeling inside `ECU-PT-MCU` and allocate only coordination and plausibility to this supervisor.
3. **Gap `G-11` and `G-15` — deterministic CAN FD torque loop, SOME/IP advisory only.** AUTOSAR classifies Powertrain AI as a Classic Platform feature and defines fast/slow torque paths; AP SOME/IP and Signal-to-Service Translation serve supervisory communication. `REQ-PT-EAXLE-IF-002` and `REQ-PT-EAXLE-PERF-004` forbid any SOME/IP message from closing the torque loop and require a 50 ms *(illustrative)* advisory timeout with last-valid local policy fallback.
4. **Gap `G-16` — ESC stability truncation precedence.** Stability authority rests with `ECU-CH-ESC` / VDC; torque vectoring must honour `EscTqCluPtMaxFast` and VLC wheel-torque limits [S-15]. `REQ-PT-EAXLE-IF-003` and the `ESC_YIELD` state enforce this precedence, and `AxleSplit_SW` fails to zero torque on ESC message timeout rather than assuming unlimited stability margin.
5. **ISO 21448:2022 (SOTIF) applicability.** Correct-but-inappropriate axle split on split-mu, low-temperature or low-adhesion surfaces is an intended-functionality hazard without E/E fault. `HAZ-EAXLE-001` therefore adds triggering-condition analysis for adhesion estimation error, efficiency-map bias and asymmetric motor capability, with mitigation through bounded split delta, ESC precedence and driver torque-demand plausibility.
6. **AUTOSAR E2E/SecOC and quiescent caveats.** E2E Profile 4 control fields (16-bit length/counter, 32-bit CRC 0xF4ACFB13, 32-bit Data ID) and Profile 11 are payload-dependent; E2E Library alone is insufficient without network error-detection analysis and explicit SWC return-code checks [S-17][S-46][S-18]. Catalog mA quiescent values are re-baselined against ~100 µA low-IQ buck class [S-48] per `G-14`.
7. **Open calibration and verification ledger.** `Axle_Torque_Tolerance_Pct`, `Tolerance_Debounce_ms`, `Split_Delta_Max_Nm`, `Max_Lock_Speed_kph`, `Derate_Start_degC`, `Thermal_Trip_degC`, `HPC_Advisory_Timeout_ms`, `Safe_Torque_Off_Coordination_ms` and `Auth_Fail_Threshold` are OEM-, inverter- and axle-supplier-specific *(illustrative)* and require signed HARA/FTTI budget, SAE-style tolerance derivation, HIL cross-motor fault injection and UN R10/LV 124 evidence before production `**Status**: Approved` release.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
3. ISO 21448:2022, Road vehicles — Safety of the intended functionality — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
4. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
5. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
6. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
7. UNECE, UN Regulation No. 100 [2024/1955], electric power train safety — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955 (accessed 2026-12-26)
8. UNECE, UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
9. UNECE, UN R155 / UN R156 01 series, cybersecurity and software updates — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
10. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
11. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
12. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
13. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
14. AUTOSAR FO R24-11, Safety Requirements for Classic and Adaptive Platform — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-26)
15. AUTOSAR FO R24-11, Technical Report on AUTOSAR Features (FO_TR_FEAT_00105 Powertrain) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
16. Infineon, AN0001 AURIX TC3xx functional safety in a nutshell — https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449 (accessed 2026-12-26)
17. Texas Instruments, Towards Functional Safety in Traction Inverters (sdaa370, 2026-05-28) — https://www.ti.com/lit/an/sdaa370/sdaa370.pdf (accessed 2026-12-26)
18. NXP, High-Voltage Safety Concept for Inverter System whitepaper — https://my.avnet.com/wcm/connect/92417d33-6cd6-430b-a1f1-ed57de62c17a/nxp-whitepaper-High-VoltageInverterSafetySystemConceptforISO26262.pdf?MOD=AJPERES (accessed 2026-12-26)
19. Analog Devices, ADuM4146 Gate Driver datasheet — https://www.analog.com/media/en/technical-documentation/data-sheets/adum4146.pdf (accessed 2026-12-26)
20. Texas Instruments, UCC5880-Q1 Isolated 20 A Adjustable Gate Drive datasheet — https://www.ti.com/lit/ds/symlink/ucc5880-q1.pdf (accessed 2026-12-26)
21. SAE 2023-01-0548, Mitigating Unintended Acceleration and Deceleration Hazards by Defining Drive Torque Command Tolerance Criteria — https://www.sae.org/articles/mitigating-unintended-acceleration-deceleration-hazards-defining-drive-torque-command-tolerance-criteria-commercial-truck-electric-motor-propulsion-control-systems-2023-01-0548 (accessed 2026-12-26)
22. ZF, AxTrax 2 Integrated and Modular e-Axle Fact Sheet — https://www.zf.com/public/org/ZF_AxTrax_2_FactSheet_EN_WEB_84284.pdf (accessed 2026-12-26)
23. MIH, Recommended Powertrain Standard Ver 1.0 (3-in-1 and X-in-1 integration) — https://www.mih-ev.org/s3/mih/article/20240626/MIH%20Recommended%20Powertrain%20Standard%20Ver%201.0.pdf (accessed 2026-12-26)
24. Valeo, High Voltage 3 in 1 electric axle: motor, inverter, reducer — https://www.valeo.com/en/catalogue/pts/high-voltage-3-in-1-electric-axle/ (accessed 2026-12-26)
25. Hyundai Transys, Electric Drive System (3-in-1 EDS and 5-in-1 Dual EDS, AUTOSAR inverter software) — https://www.hyundai-transys.com/en/product/powertrain/electric-drive-system.do (accessed 2026-12-26)
26. EV Engineering & Infrastructure, Integrated electric drive units for passenger EV platforms (2026-01-12) — https://www.evengineeringonline.com/infimotion-introduces-integrated-electric-drive-units-for-passenger-ev-platforms/ (accessed 2026-12-26)
27. InfiMotion, E-Drive Units product specifications (TL300 dual-motor ASIL-D controller) — https://www.infimotion.com/products_edu.html (accessed 2026-12-26)
28. Analog Devices, Improve Your Automotive ECU Design with a Low-IQ Buck Converter — https://www.analog.com/media/en/reference-design-documentation/design-notes/ds54-improve-your-automotive-ecu-design-with-a-low-iq-buck-converter.pdf (accessed 2026-12-26)
29. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)

