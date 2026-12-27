# ECU-PT-VCU ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-vcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-vcu.md).

# ECU-PT-VCU — Vehicle Control Unit (Torque & Energy Arbitration) Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-VCU` · **Canonical name:** Vehicle Control Unit (torque & energy arbitration) · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `WEB-B VCU` — `EDGE-LOCAL` / `AURIX TC4x` / `CAN FD, SOME/IP` / `ASIL-D` / `SHARED`
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · **Reality ledger:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) gap `G-01`, `G-11`, `G-13`, `G-15`
**Governing documents:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA, torque-tolerance calibration and FTTI budget sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-VCU` is the **EDGE-LOCAL ASIL-D powertrain torque coordinator (PTC)** for all D1 variants. It acquires dual redundant driver pedal channels with inverse-slope plausibility, computes driver-requested wheel torque, and applies an **ordered safety gate chain**: pedal plausibility → `READY_TO_DRIVE` / HVIL / contactor state → `ECU-PT-BMS` discharge and regen power limits → `ECU-CH-ESC` stability truncation (`EscTqCluPtMaxFast`, `VlcTqWhlPtMax/Min`) → thermal and `HPC-CENTRAL` energy policy → actuator coherence. It distributes E2E/SecOC-protected **fast** and **slow** torque requests over CAN FD to `ECU-PT-MCU`, `ECU-PT-EAXLE`, `ECU-PT-ECM`, `ECU-PT-TCM`, `ECU-PT-PCM`, `ECU-PT-HCU` and `ECU-PT-ISG`. Following web-evidence gap `G-11`, **no SOME/IP message may close the torque loop**; SOME/IP on `ECU-PT-VCU` is strictly a supervisory policy and telemetry boundary signal-to-service translated and isolated by FFI from the CP torque path.

**Working concept in one paragraph.** After HSM-backed authenticated secure boot and signed variant binding, `VCU` validates E2E/SecOC freshness on dual pedal channels, BMS power limits and ESC truncation before asserting any nonzero torque request. Fast-path torque (ignition timing or inverter current) is bounded by the nearest stability and driver-intent limits; slow-path torque (air path, throttle, hybrid energy split) follows with manifold dynamics. Every safety-related PDU carries an AUTOSAR E2E profile selected by payload length (Profile 11 for <= 8-byte classic CAN, Profile 4 for larger CAN FD) plus SecOC MAC and freshness counter, and is checked by the receiving SWC before use. On pedal-channel divergence *(illustrative > 5 percent full scale for > 20 ms)*, E2E/SecOC failure, message ageing *(illustrative 20 ms)*, BMS power-limit zero, ESC truncation to zero or actuator torque deviation outside the calibrated tolerance band, `VCU` transitions to defined safe state **torque zero**, requests active discharge/HV safe state where applicable, and signals `PropulsionUnavailable` to `ECU-CH-ESC` for friction-blend handover. SOTIF hazards (correct-but-inappropriate torque and regen on low adhesion or low temperature) are addressed by `ISO 21448:2022` scenario analysis and calibrated torque tolerance per SAE 2023-01-0548.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-VCU`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-VCU` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Triggered.** Unwanted propelled-wheel torque has a sourced example FTTI of <= 60 ms ([S-03]) with a 20 ms illustrative D1 allocation; pedal plausibility and torque-zero must not depend on Ethernet scheduling | Retain on `EDGE-LOCAL` lockstep `AURIX TC4x`-class MCU with independent supply, external watchdog and hard-wired safe-torque-off path |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for torque arbitration; applies only to zonal auxiliary relays | No ZCU hosting of torque arbitration |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for energy and route policy only | `HPC-CENTRAL` provides advisory `PT.EnergyPolicy` / `PT.DriveModeState` over SOME/IP with **local last-valid-policy fallback** |
| `G4` | Shared / split logic with supervisor | **Triggered.** `VCU` is primary ASIL-D arbiter; `ESC`/`VDC` owns stability truncation priority; `HPC` is supervisory only | Explicit ordered gate chain and FFI; no Ethernet in torque loop (G-11, G-15) |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Pedal plausibility, torque-tolerance monitor and fast/slow split are certified on fixed CP toolchain | Stable AUTOSAR CP R24-11 platform; isolate QM SOME/IP translation and OTA tasks by partition |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL` dedicated powertrain domain controller, `SHARED` supervision boundary with `HPC-CENTRAL` policy | Baseline catalogue `WEB-B VCU`; `AUTOSAR FO_TR_FEAT_00105` classifies Powertrain as a Classic Platform feature [S-20] |
| SoC class | `AURIX TC4x`-class 32-bit lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Lockstep core, program-flow monitoring, external watchdog and PMIC voltage window for ASIL-D |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD PT-CAN with E2E Profile 4/11 and SecOC, `ara::com` SOME/IP only behind Signal-to-Service supervisor gateway, UDS on DoCAN/DoIP via `ECU-NW-CGW` | `EXP_AIPowertrain` fast/slow torque requests [S-15]; AP SOME/IP + SD + E2E as separate layers [S-19][S-47] |
| Power / thermal envelope | 12 V nominal, 9–16 V functional range *(illustrative)*; 6–18 W steady *(illustrative catalogue)*; cold-crank hold-down to 6 V *(assumption)*; under-hood 105 deg C ambient class *(illustrative)* | µA-class SBC standby target *(assumption, G-14)*; hold-up capacitance on `PWR-LV-CRITICAL` |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 40 percent CPU at 10 ms cycle *(assumption)*; 10–30 percent headroom for OTA A/B slots | Static allocation; no dynamic memory in ASIL-D torque partition |
| Safety target | ASIL-D *(illustrative pending OEM HARA)* for `SG-PT-001` no unintended positive drive torque | ISO 26262-3 assigns ASIL to safety goals (G-01); torque FTTI sourced example <= 60 ms [S-03] vs 20 ms illustrative D1 split |

### 1.3 Variant applicability

| Variant | `ECU-PT-VCU` configuration *(assumption)* | Active torque targets and policy |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Single-motor BEV; fast/slow torque to `ECU-PT-MCU` or `ECU-PT-EAXLE`; battery-first regen limit | `VCU`, `BMS`, `MCU`/`EAXLE`, `ESC`; no ICE targets; simplified energy policy |
| `VAR-PSUV-001` (Premium SUV) | Dual-motor eAxle + optional hybrid `HCU`/`ISG`; ESC truncation and MACsec SOME/IP supervisory policy | All torque targets active; AWD/EAXLE split advisory; HPC energy policy with local fallback |
| `VAR-CVAN-001` (Commercial van) | ICE or mild-hybrid torque coordination via `ECM`, `TCM`, `PCM`, `ISG`; fleet durability and OBD-constrained derate | Fast ignition-timing path and slow air-path path per `EXP_AIPowertrain`; no HV contactor path on pure ICE |

**Trace:** `REQ-PT-VCU-CFG-001`..`003`, `REQ-PT-CFG-001`..`006`, `UC-PT-01`, `UC-PT-03`, `UC-PT-08`, `UC-PT-11`..`13`.

---

## 2. Use-Case Catalogue (`UC-VCU-01..08`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-VCU-01` Driver pedal demand and dual-channel plausibility | Driver, dual pedal sensors, `ECU-PT-VCU` | Pedal travel changes in `DRIVE` | `READY`, HVIL closed, dual channels initialised, E2E counters aligned | E2E/SecOC-protected fast and slow torque requests issued | Torque zero, `LIMP_HOME` or `HV_FAULT_SAFE`, freeze frame | `UC-PT-01`; `REQ-PT-VCU-FUN-001`, `REQ-PT-VCU-SAF-001` |
| `UC-VCU-02` Ordered torque arbitration and ESC truncation | `ECU-PT-BMS`, `ECU-CH-ESC`, `ECU-PT-TMS` | BMS limit drop, ESC intervention or HPC policy change | All limit sources E2E fresh and SecOC authenticated | Minimum-of-limits torque command issued; ESC priority enforced | Torque zero if any critical limit is zero or stale | `UC-PT-01`, `UC-PT-08`; `REQ-PT-VCU-FUN-002` |
| `UC-VCU-03` Fast vs slow torque path dispatch | `ECU-PT-VCU`, `ECU-PT-MCU`, `ECU-PT-ECM` | Driver torque gradient or shift intervention | Fast/slow split table bound to signed variant dataset | Fast path (inverter current / ignition timing) and slow path (air path / energy split) dispatched with tolerance band | Torque-zero request on actuator deviation outside band | `UC-PT-01`, `UC-PT-05`; `REQ-PT-VCU-IF-001` |
| `UC-VCU-04` Regenerative braking and friction blend handover | Driver, `ECU-CH-ESC`, `ECU-PT-BMS` | Deceleration with positive BMS charge limit | `READY`, regen limit > 0, ESC stability margin valid | Regen torque split with friction blending via D2 | Regen inhibited, friction-only braking, propulsion-unavailable flag | `UC-PT-03`; `REQ-PT-VCU-FUN-003` |
| `UC-VCU-05` HPC policy timeout and local fallback | `HPC-CENTRAL`, `ECU-PT-VCU` | SOME/IP `PT.EnergyPolicy` freshness expiry or MACsec failure | Local last-valid-policy cache available | Hold last valid local policy; never block propulsion or cooling | Torque safety gates still enforced on CAN FD from BMS/ESC | `UC-PT-08`, `UC-PT-11`; `REQ-PT-VCU-IF-004`, `G-15` |
| `UC-VCU-06` Cold-crank low-voltage dip and safe-torque hold | `ECU-EN-EFUSE`, `ECU-EN-PWR`, `ECU-PT-VCU` | `PWR-LV-CRITICAL` dip | Hold-up capacitance and auxiliary shedding active | VCU stays alive; no unintended torque or contactor chatter | Torque inhibit until supply and isolation verify | `UC-PT-11`; `REQ-PT-VCU-ENV-002` |
| `UC-VCU-07` Workshop diagnostics, signed torque map and OTA rollback | Authorised tester, OTA backend | UDS `0x10 0x03` or signed A/B update | `READY` false and HV de-energised for actuator routines; `0x29` Authentication or `0x27` SecurityAccess | DID/RID readout, signed calibration activation with anti-rollback | Roll back to last known-good slot; propulsion inhibited until map verify | `UC-PT-12`; `REQ-PT-VCU-SEC-003` |
| `UC-VCU-08` Cyber incident containment on PT-CAN or service bus | Security monitor, `ECU-NW-CGW` | SecOC/MACsec freshness failure or IDS alert | HSM keys and Freshness Manager synchronised | Unauthenticated frames fail-silent rejected; security DTC and audit log | Reject spoofed torque; zero-torque request on safety-frame compromise | `UC-PT-13`; `REQ-PT-VCU-SEC-002` |

---

## 3. Mandatory Requirement Types (8 Groups, 33 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) and to gap ledger `G-01`, `G-11`, `G-13`, `G-15`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-FUN-001` | `SYS.2` / `SWE.1` | `ECU-PT-VCU` shall acquire dual redundant pedal channels with inverse-slope plausibility and compute driver-requested wheel torque in Nm | Prevents single-channel stuck-pedal unintended acceleration | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-001`, `REQ-PT-SAF-003`; `ECU-PT-VCU` | `UTP-VCU-001`, `ITP-VCU-001` | `UC-VCU-01` |
| `REQ-PT-VCU-FUN-002` | `SYS.2` | `ECU-PT-VCU` shall cap torque by the minimum of BMS discharge power limit, ESC stability truncation, thermal derate and HPC energy policy, with ESC truncation taking precedence | Single arbitration point prevents conflicting propulsion authority | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-002`, `REQ-PT-SAF-001`; `ECU-PT-BMS`, `ECU-CH-ESC` | `STP-VCU-001`, `ITP-VCU-001`, `ATP-VCU-001` | `UC-VCU-02` |
| `REQ-PT-VCU-FUN-003` | `SWE.1` | `ECU-PT-VCU` shall split regenerative braking demand within `ECU-PT-BMS` charge-power limit and announce `PropulsionUnavailable` to D2 brake control on safe state | Regen and friction handover must preserve braking | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-001`; `ECU-PT-BMS`, `ECU-CH-ESC` | `ITP-VCU-002`, `ATP-VCU-001` | `UC-VCU-04` |
| `REQ-PT-VCU-FUN-004` | `SYS.2` | `ECU-PT-VCU` shall dispatch distinct fast-path and slow-path torque requests per AUTOSAR `CP_EXP_AIPowertrain` and supervise actual torque against a calibrated tolerance band | Fast ignition/inverter reaction and slow air-path dynamics need different paths; tolerance prevents false unintended-torque classification (SAE 2023-01-0548) | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-001`, `REQ-PT-PERF-001`; `ECU-PT-MCU`, `ECU-PT-ECM` | `STP-VCU-001`, `ITP-VCU-002` | `UC-VCU-03` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-PERF-001` | `SYS.1` / `SYS.2` | End-to-end pedal-to-torque FTTI shall be bounded to 20 ms *(illustrative D1 split; compare sourced <= 60 ms unwanted-torque example [S-03])* including acquisition, CAN FD transport, arbitration and inverter reaction | ISO 26262 FTTI allocation for unintended acceleration | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-001`; `ECU-PT-VCU`, `ECU-PT-MCU` | `ATP-VCU-001`, `STP-VCU-001` | `UC-VCU-01` |
| `REQ-PT-VCU-PERF-002` | `SYS.2` | `PT_VCU_TorqueCmd` shall cycle at 2–10 ms *(illustrative)* with message-age timeout of 20 ms *(illustrative)* before safe torque off | Bounded staleness prevents actuation on obsolete commands | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002`; `ECU-PT-EAXLE`, `ECU-PT-MCU` | `STP-VCU-001`, `ITP-VCU-001` | `UC-VCU-01`, `UC-VCU-08` |
| `REQ-PT-VCU-PERF-003` | `SWE.3` | Dual pedal divergence above 5 percent full scale for more than 20 ms *(illustrative)* shall force torque zero inside the allocated FTTI | Detects stuck or drifted pedal channel before actuation | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-003`; `ECU-PT-VCU` | `UTP-VCU-001`, `ITP-VCU-001` | `UC-VCU-01` |
| `REQ-PT-VCU-PERF-004` | `SWE.2` | ASIL-D torque runnables shall have WCET below 40 percent of the 10 ms task period *(illustrative)* with FFI timing protection against QM SOME/IP translation | Bounded execution and freedom from interference | ASIL-D / QM *(illustrative)* / P1 | `REQ-PT-PERF-006`; `ECU-PT-VCU` | `ITP-VCU-003`, `UTP-VCU-002` | `UC-VCU-05` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-SAF-001` | `SYS.1` | Safety Goal `SG-PT-001` (`HAZ-PT-001`): no unintended positive drive torque exceeding driver demand shall occur | ISO 26262-3:2018 HARA safety goal for propulsion | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-VCU` | `ATP-VCU-001`, `STP-VCU-001` | `UC-VCU-01`, `UC-VCU-03` |
| `REQ-PT-VCU-SAF-002` | `SYS.2` | TSR `TSR-PT-001`: ESC stability truncation and velocity-limiter objects shall override propulsion requests on the CAN FD path; no SOME/IP service may override them | Stability truncation has safety priority (`G-11`) | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-003`; `ECU-CH-ESC` | `STP-VCU-001`, `ITP-VCU-001` | `UC-VCU-02` |
| `REQ-PT-VCU-SAF-003` | `SWE.1` | SSR `SSR-PT-001`: E2E CRC, live counter, Data ID and timeout shall be verified on every torque, power-limit and stability-truncation signal before use; transformer return code checked by SWC | AUTOSAR E2E Library alone is insufficient without network-specific error-detection demonstration | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-VCU` | `ITP-VCU-001`, `UTP-VCU-001` | `UC-VCU-01`, `UC-VCU-08` |
| `REQ-PT-VCU-SAF-004` | `SWE.3` | Safety enables shall use dual-inverted storage with independent read-back and window watchdog supervision in ASIL-D runnables | Detects stuck-at and single-point faults in safety storage | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-006`; `ECU-PT-VCU` | `UTP-VCU-003` | `UC-VCU-01`, `UC-VCU-06` |
| `REQ-PT-VCU-SAF-005` | `SYS.1` | On any ASIL-D VCU fault the defined safe state shall be torque zero plus propulsion-unavailable flag to D2 brake control and HV safe-state request where applicable | Enables friction-brake handover and prevents uncontrolled propulsion | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-CH-ESC`, `ECU-PT-BMS` | `ATP-VCU-002`, `STP-VCU-002` | `UC-VCU-01`..`04` |
| `REQ-PT-VCU-SAF-006` | `SYS.2` | Closed `VLP-001` split-brain arbitration: bind one signed priority table at secure boot (`HPC-CENTRAL` advisory < `HPC-ADAS` supervision < local ASIL-D pedal/ESC/BMS gates); on divergent accel/decel requests or stale priority table after a zone reset, ignore all SOME/IP requests and hold driver-pedal-only torque under ESC truncation | Prevents two HPCs issuing conflicting authority after zone reset | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-003`, `ALG-SDV-003`; `HPC-CENTRAL`, `HPC-ADAS` | `STP-VCU-001`, `ITP-VCU-002` | `UC-VCU-02`, `UC-VCU-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-SEC-001` | `SYS.2` | VCU shall perform HSM-backed authenticated secure boot and reject unsigned pedal map, torque map or OTA images | UN R155 CSMS and UN R156 SUMS | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-VCU` | `STP-VCU-004`, `ITP-VCU-003` | `UC-VCU-07` |
| `REQ-PT-VCU-SEC-002` | `SWE.2` | Safety-related CAN FD frames shall carry SecOC authenticity and freshness (`MAC` + monotonic Freshness Manager counter); backbone SOME/IP on `VAR-PSUV-001` shall use MACsec | Prevents spoofed torque and stability frames; AP SecOC interoperates with CP SecOC | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-VCU`, `ECU-NW-SW` | `STP-VCU-004`, `ITP-VCU-003` | `UC-VCU-08` |
| `REQ-PT-VCU-SEC-003` | `SWE.2` | Diagnostic writes (`0x2E`) and torque-actuator routines (`0x31`) shall require `0x29` Authentication (preferred) or `0x27` SecurityAccess; both remain distinct in ISO 14229-1:2026 | ISO 14229-1:2026 retains `0x27` and `0x29` with different security models | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-VCU` | `ITP-VCU-004`, `UTP-VCU-003` | `UC-VCU-07` |
| `REQ-PT-VCU-SEC-004` | `SYS.2` | Propulsion calibration shall not be flashable in `READY` or `HV_PRECHARGE`; failed signature, boot or A/B activation shall roll back to last known-good slot with anti-rollback counter | UN R156 safe state and rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-VCU` | `STP-VCU-004`, `ITP-VCU-003` | `UC-VCU-07` |
| `REQ-PT-VCU-SEC-005` | `SWE.2` | Authentication failure count above calibrated threshold *(illustrative)* shall cause fail-silent frame rejection and latch a security DTC with audit log | Contains replay or spoofing without disturbing hardware HVIL | SEC P1 | `REQ-PT-SEC-006`; `ECU-PT-VCU` | `ITP-VCU-003`, `STP-VCU-004` | `UC-VCU-08` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-DIA-001` | `SWE.1` | VCU shall support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over DoIP via `ECU-NW-DIAG` and UDSonCAN bench path | Workshop access and OTA staging | QM / P1 | `REQ-PT-DIA-001`; `ECU-PT-VCU` | `ITP-VCU-004` | `UC-VCU-07` |
| `REQ-PT-VCU-DIA-002` | `SWE.1` | Expose DID `0xF190` VIN, `0xF18C` boot SW ID, `0xF40C` dual pedal channels, `0xF40D` active torque limits and `0xF40E` E2E counter state *(illustrative DID allocation)* | Root-cause analysis of torque complaints | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-VCU` | `ITP-VCU-004` | `UC-VCU-01`, `UC-VCU-07` |
| `REQ-PT-VCU-DIA-003` | `SWE.1` | RID `0x0307` pedal plausibility self-test and `0x0308` torque-zero output test shall execute only in `SERVICE` with `READY` false and HV de-energised *(illustrative RID)* | Prevents workshop actuation of live propulsion | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-003`; `ECU-PT-VCU` | `ITP-VCU-004`, `STP-VCU-002` | `UC-VCU-07` |
| `REQ-PT-VCU-DIA-004` | `SYS.2` | DTCs `U0100`, `U0293`, `P1A10` pedal plausibility, `P1A11` torque command timeout and `P1A12` torque tolerance violation *(illustrative manufacturer-specific)* shall store freeze frame with dual pedal channels, torque limits, ESC truncation and E2E counter | Workshop and safety-case evidence | ASIL-D *(illustrative)* / P1 | `REQ-PT-DIA-005`, `REQ-PT-DIA-006`; `ECU-PT-VCU` | `ITP-VCU-004` | `UC-VCU-01`..`03` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-CFG-001` | `DOM` / `SYS.1` | `VAR-CEV-001` shall activate single-motor BEV torque targets and disable ICE targets; `VAR-PSUV-001` shall activate dual-motor `EAXLE`/`AWD` and hybrid `HCU`/`ISG`; `VAR-CVAN-001` shall activate `ECM`/`TCM`/`PCM` ICE targets | Variant topology follows [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-001`..`003`; `ECU-PT-VCU` | `ATP-VCU-003`, `STP-VCU-003` | `UC-VCU-02`, `UC-VCU-03` |
| `REQ-PT-VCU-CFG-002` | `SYS.2` | Signed configuration shall bind pedal map, variant max torque, fast/slow split table and E2E profile allocation per PDU at secure boot | Prevents cross-variant torque map mixture | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `G-13` | `STP-VCU-003`, `ITP-VCU-003` | `UC-VCU-07` |
| `REQ-PT-VCU-CFG-003` | `SWE.2` | Variant mismatch between pedal map, inverter limits and `ECU-PT-BMS` pack limits shall inhibit `READY` | Single consistent energy and torque envelope | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-BMS` | `STP-VCU-003`, `ITP-VCU-002` | `UC-VCU-02` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-IF-001` | `SWE.2` | `PT_VCU_TorqueCmd` on PT-CAN FD shall carry fast and slow wheel torque in Nm, motor speed in rpm, request flags and tolerance band, IEC 60559 little-endian, E2E Profile 4 for extended FD PDU or Profile 11 for <= 8-byte PDU + SecOC MAC | Deterministic shared interpretation, corruption detection and per-PDU profile selection (`G-13`) | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`; `G-13`; `ECU-PT-MCU`, `ECU-PT-EAXLE` | `ITP-VCU-001`, `STP-VCU-001` | `UC-VCU-03` |
| `REQ-PT-VCU-IF-002` | `SWE.2` | `PT_BMS_PowerLimits` (charge/discharge kW, pack V, SOC %, max cell deg C) and `CH_ESC_StabilityTorqueLimit` shall be E2E checked with CRC, counter and timeout before arbitration; ESC signal uses CAN FD only | Single energy envelope and stability priority | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-002`, `REQ-PT-IF-003`; `ECU-PT-BMS`, `ECU-CH-ESC` | `ITP-VCU-001`, `UTP-VCU-001` | `UC-VCU-02` |
| `REQ-PT-VCU-IF-003` | `SWE.2` | Dual pedal channels shall use independent ratiometric inputs with inverse-slope scaling, E2E protection and live counter; divergence above threshold forces torque zero | Detects stuck-at and common-cause sensor faults | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-003`; `ECU-PT-VCU` | `UTP-VCU-001`, `ITP-VCU-001` | `UC-VCU-01` |
| `REQ-PT-VCU-IF-004` | `SYS.2` | **G-11 prohibition:** SOME/IP services `PT.EnergyPolicy` and `PT.DriveModeState` shall carry application-level freshness counters, be Signal-to-Service translated behind an FFI boundary, and **never** carry `PT_VCU_TorqueCmd`, fast/slow torque, `CH_ESC_StabilityTorqueLimit`, `PT_BMS_PowerLimits`, HVIL or contactor commands | No SOME/IP message may close the torque loop; on timeout VCU holds last valid local policy | ASIL-D / SEC / P0 | `G-11`, `G-15`; `REQ-PT-IF-006` | `STP-VCU-004`, `ITP-VCU-003` | `UC-VCU-05` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-ENV-001` | `HWE` | VCU shall satisfy UN R10 EMC immunity/emissions and ISO 16750-1:2023 / ISO 16750-2:2023 electrical loads including -75 V / +37 V / +10 V ISO 7637-2 pulses on 12 V supply *(sourced UN R10 levels [S-44 reference in D1 evidence])* | Ignition and inverter switching EMI must not perturb torque | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-002`, `REQ-PT-ENV-003` | `STP-VCU-002`, `ATP-VCU-003` | `UC-VCU-01`, `UC-VCU-08` |
| `REQ-PT-VCU-ENV-002` | `HWE` | VCU control electronics shall remain operational during `PWR-LV-CRITICAL` cold-crank dip down to 6 V *(illustrative)* with hold-up capacitance and auxiliary shedding | No unintended torque or reset during crank dip | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-EN-EFUSE` | `STP-VCU-002`, `ITP-VCU-002` | `UC-VCU-06` |
| `REQ-PT-VCU-ENV-003` | `HWE` | Under-hood VCU shall meet 105 deg C ambient class *(illustrative)* and LV 124 electrical/environmental classes | Engine-bay thermal soak | ASIL-D *(illustrative)* / P1 | `REQ-PT-ENV-001`, `REQ-PT-ENV-003` | `STP-VCU-002` | `UC-VCU-06` |
| `REQ-PT-VCU-ENV-004` | `HWE` | Standby current shall align with µA-class SBC standby *(assumption, G-14)* and VCU share of the <= 25 mA aggregate D1 quiescent target *(illustrative)* | Fleet parked-energy budget | QM / P2 | `REQ-PT-ENV-004`; `G-14` | `ATP-VCU-003`, `STP-VCU-002` | `UC-VCU-06` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262 work products). Every development artefact carries `**Status**: Approved` before its paired test plan executes; every `**Implements**:` directive names requirement or design IDs from the immediately preceding development level. Local toolchain names (`spec-kit-v-model` v0.7.2, `.specify/`, `.opencode/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`) are plain-code references only.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | `**Implements**:` target | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-VCU-001` Domain intent | Driver-requested wheel torque bounded by driver intent, vehicle stability and HV energy envelope; CAN FD torque loop with SOME/IP supervisory only (`G-11`) | `ATP-VCU-001`, `ATP-VCU-003` | `REQ-PT-VCU-FUN-001`, `REQ-PT-VCU-IF-004` | **Status**: Approved |
| `SYS.1` | `SYS1-VCU-001` Stakeholder + safety goal | `SG-PT-001` / `HAZ-PT-001`: no unintended positive drive torque; SOTIF review of correct-but-inappropriate torque and regen | `ATP-VCU-001`, `ATP-VCU-004` | `DOM-VCU-001` | **Status**: Approved |
| `HAZ` | `HAZ-VCU-001` HARA / hazard analysis | Stuck pedal, conflicting BMS/ESC/HPC authority, stale torque command, spoofed CAN FD torque frame, inappropriate low-adhesion regen; ASIL-D *(illustrative pending OEM HARA)* | `ATP-VCU-001`, `ATP-VCU-002` | `SYS1-VCU-001` | **Status**: Approved |
| `SYS.2` | `SYS2-VCU-001` TSR + allocation | Allocate dual-pedal plausibility, ordered gate chain, fast/slow dispatch and E2E/SecOC to `ECU-PT-VCU`; ESC priority and BMS limit precedence; SOME/IP FFI boundary | `STP-VCU-001`, `STP-VCU-003`, `STP-VCU-004` | `SYS1-VCU-001`, `REQ-PT-VCU-SAF-002` | **Status**: Approved |
| `HWE` | `HWE-VCU-001` Hardware requirements | `AURIX TC4x`-class lockstep MCU, HSM, PMIC/6 V hold-up, dual pedal ADC, external watchdog, hard-wired safe-torque-off assist, UN R10 / ISO 16750 / LV 124 | `STP-VCU-002` | `SYS2-VCU-001`, `REQ-PT-VCU-ENV-001`..`004` | **Status**: Approved |
| `SWE.1` | `SWE1-VCU-001` SSR | E2E return-code and SecOC checks before arbitration, pedal divergence debounce, ordered limit gates, tolerance-band monitor, dual-inverted safe-torque enable | `ITP-VCU-001`, `ITP-VCU-002` | `SYS2-VCU-001`, `REQ-PT-VCU-SAF-003` | **Status**: Approved |
| `SWE.2` | `SWE2-VCU-001` SW architecture | 4 AUTOSAR CP R24-11 SWCs: `SWC-PT-VCU-PEDAL-PLAUS`, `SWC-PT-VCU-TORQUE-ARB`, `SWC-PT-VCU-E2E-GUARD`, `SWC-PT-VCU-POLICY-GW`; ASIL-D partition FFI from QM SOME/IP translation | `ITP-VCU-003`, `ITP-VCU-004` | `SWE1-VCU-001`, `REQ-PT-VCU-SEC-002` | **Status**: Approved |
| `SWE.3` | `SWE3-VCU-001` Module / detailed design | `PedalAcq_Run`, `TorqueArb_Run`, `FastSlowSplit_Run`, `E2ECheck_Run`, `PolicyTimeout_Run` with bounded state machines and explicit status enum | `UTP-VCU-001`, `UTP-VCU-002` | `SWE2-VCU-001`, `REQ-PT-VCU-PERF-003` | **Status**: Approved |
| `SWE.4` | `SWE4-VCU-001` Code-level design | Static arrays, bounded loops, dual-inverted `torque_enable` / `torque_enable_inv`, E2E transformer return-code check before use, MISRA C:2025 / CERT C | `UTP-VCU-003` | `SWE3-VCU-001`, `REQ-PT-VCU-SAF-004` | **Status**: Approved |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-VCU-001`..`004` | `DOM-VCU-001`, `SYS1-VCU-001`, `HAZ-VCU-001` | `REQ-PT-VCU-FUN-001`, `REQ-PT-VCU-SAF-001`, `REQ-PT-VCU-IF-004` | `**Status**: Approved` on `SYS.1` | Pedal divergence, ESC truncation, BMS limit zero and SOTIF low-adhesion scenarios all reach torque zero within FTTI; no SOME/IP in torque loop |
| System | `STP-VCU-001`..`004` | `SYS2-VCU-001`, `HWE-VCU-001` | `SYS2-VCU-001`, `HWE-VCU-001`, `REQ-PT-VCU-IF-001`..`004` | `**Status**: Approved` on `HWE` | Bus load < 60 percent *(illustrative)*, E2E P4/P11 faults, SecOC replay dropped, cold crank and HPC policy timeout pass |
| Integration | `ITP-VCU-001`..`004` | `SWE1-VCU-001`, `SWE2-VCU-001` | `SWE1-VCU-001`, `SWE2-VCU-001`, `REQ-PT-VCU-DIA-001` | `**Status**: Approved` on `SWE.2` | Fast/slow split, `ECM`/`MCU`/`EAXLE` coherence, `0x29`/`0x27` access and RID `0x0307`/`0x0308` interlock pass |
| Unit | `UTP-VCU-001`..`003` | `SWE3-VCU-001`, `SWE4-VCU-001` | `SWE3-VCU-001`, `SWE4-VCU-001`, `REQ-PT-VCU-SAF-004` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; inverted-enable mismatch forces torque zero; 100 percent branch coverage on ASIL-D guards *(illustrative target)* |

```mermaid
flowchart LR
  DOM["DOM VCU 001"] --> S1["SYS1 VCU 001"]
  S1 --> HAZ["HAZ VCU 001"]
  HAZ --> S2["SYS2 VCU 001"]
  S2 --> HWE["HWE VCU 001"]
  S2 --> W1["SWE1 VCU 001"]
  W1 --> W2["SWE2 VCU 001"]
  W2 --> W3["SWE3 VCU 001"]
  W3 --> W4["SWE4 VCU 001"]
  ATP["ATP VCU 001 to 004"] -. verifies .-> S1
  STP["STP VCU 001 to 004"] -. verifies .-> S2
  STP -. verifies .-> HWE
  ITP["ITP VCU 001 to 004"] -. verifies .-> W2
  UTP["UTP VCU 001 to 003"] -. verifies .-> W4
```

---

## 5. ECU Context and Software Architecture

### 5.1 Torque-loop boundary and G-11 separation

```mermaid
flowchart TD
    DRV["Driver dual pedal channels"] --> VCU["ECU PT VCU ASIL D torque coordinator"]
    BMS["ECU PT BMS power limits E2E"] -->|"CAN FD P4 SecOC"| VCU
    ESC["ECU CH ESC stability truncation E2E"] -->|"CAN FD P4 SecOC"| VCU
    TMS["ECU PT TMS thermal derate advisory"] -->|"CAN FD mirror"| VCU
    VCU -->|"CAN FD fast slow torque E2E SecOC"| MCU["ECU PT MCU inverter"]
    VCU -->|"CAN FD torque E2E SecOC"| EAX["ECU PT EAXLE and AWD"]
    VCU -->|"CAN FD torque intervention"| ECM["ECU PT ECM TCM PCM HCU ISG"]
    HPC["HPC CENTRAL SOME/IP energy policy"] -. "Signal to Service advisory only" .-> GW["SWC PT VCU POLICY GW FFI boundary"]
    GW -. "Last valid local policy on timeout" .-> VCU
    VCU -->|"Propulsion unavailable"| ESC
    VCU -->|"Safe torque off"| STO["Zero torque and active discharge"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer"]
        S1["SWC PT VCU PEDAL PLAUS ASIL D"]
        S2["SWC PT VCU TORQUE ARB ASIL D"]
        S3["SWC PT VCU E2E GUARD ASIL D"]
        S4["SWC PT VCU POLICY GW QM B"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E P4 and P11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        COM["CAN FD COM and PduR"]
        S2S["Signal to Service Translation"]
        DEM["Dem and DCM"]
        WDGM["WdgM alive and logical"]
        FIM["FiM and safe state"]
    end
    subgraph HW["Hardware"]
        PED["Dual ratiometric pedal ADC"]
        INV["Dual inverted torque enable"]
        PMIC["PMIC and 6 V hold up"]
        HSM["HSM secure boot"]
    end
    S1 --> PED
    S1 --> S2
    S3 --> E2E --> COM
    S3 --> SECOC --> COM
    S2 --> INV
    S4 --> S2S --> COM
    S2 --> WDGM
    S2 --> DEM
    HSM --> SECOC
```

### 5.2 Operating-mode state machine

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_and_variant_ok
    LV_BOOT --> SAFE_TORQUE_OFF : boot_or_signature_fail
    INIT_CHECK --> READY : pedal_e2e_bms_esc_and_config_ok
    INIT_CHECK --> SAFE_TORQUE_OFF : config_or_e2e_mismatch
    READY --> DRIVE : gear_D_or_R_and_torque_demand
    READY --> REGEN : deceleration_and_bms_charge_limit_positive
    READY --> LIMP_HOME : non_critical_propulsion_fault
    DRIVE --> REGEN : deceleration_demand
    REGEN --> DRIVE : acceleration_demand
    DRIVE --> LIMP_HOME : torque_tolerance_or_thermal_limit
    LIMP_HOME --> READY : fault_cleared_and_service_reset
    DRIVE --> SAFE_TORQUE_OFF : asil_d_fault_or_esc_zero_or_e2e_fail
    REGEN --> SAFE_TORQUE_OFF : bms_limit_zero_or_hvil_open
    READY --> SAFE_TORQUE_OFF : hvil_open_or_supply_undervoltage
    SAFE_TORQUE_OFF --> INIT_CHECK : fault_cleared_and_supply_ok
    SAFE_TORQUE_OFF --> [*]
```

**Trace:** `REQ-PT-VCU-SAF-001`..`005`, `REQ-PT-VCU-IF-001`..`004`, `UC-VCU-01`..`UC-VCU-08`.

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-PT-VCU-PEDAL-PLAUS` — Dual Pedal Acquisition and Plausibility

**ASIL:** D *(illustrative)* · **Function:** acquire dual ratiometric pedal channels, check inverse-slope plausibility and divergence debounce, output bounded driver demand.

#### Block architecture

```mermaid
flowchart LR
    CH1["Pedal channel 1 ADC"] --> INV["Inverse slope normalisation"]
    CH2["Pedal channel 2 ADC"] --> INV
    INV --> DELTA["Dual channel delta and stuck check"]
    DELTA --> DEB["20 ms debounce"]
    DEB --> DEMAND["Driver torque demand Nm"]
    DELTA --> DEM["Dem pedal fault event"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["PedalAcq_Run 10 ms"] --> RANGE["Both channels in calibrated ADC range"]
    RANGE -->|no| ZERO["Demand zero and Dem event"]
    RANGE -->|yes| SLOPE["Inverse slope mapping agrees"]
    SLOPE -->|no| ZERO
    SLOPE -->|yes| DELTA["Delta below 5 pct full scale"]
    DELTA -->|no| DEB["Debounce 20 ms"]
    DELTA -->|yes| STUCK["Channels not stuck at fixed value"]
    STUCK -->|no| ZERO
    STUCK -->|yes| OUT["Publish pedal demand and status E2E"]
    DEB -->|"still diverging"| ZERO
    DEB -->|"recovered"| OUT
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PED as "Dual pedal sensors"
    participant GUARD as "SWC PT VCU E2E GUARD"
    participant PLAUS as "SWC PT VCU PEDAL PLAUS"
    participant ARB as "SWC PT VCU TORQUE ARB"
    PED->>PLAUS: "Channel 1 and channel 2 ratiometric voltages"
    GUARD->>PLAUS: "E2E and SecOC status for pedal gateway mirror"
    alt Divergence or stuck detected
        PLAUS->>ARB: "PedalDemand zero and PedalFault active"
        PLAUS->>PLAUS: "Report P1A10 context and freeze frame"
    else Plausible
        PLAUS->>ARB: "Bounded PedalDemand Nm and confidence"
    end
```

#### State / timing view (10 ms ASIL-D cage)

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> ACQUIRE : tick_10ms
    ACQUIRE --> PLAUSIBLE : range_slope_delta_and_stuck_ok
    ACQUIRE --> FAULT : plausibility_fail
    PLAUSIBLE --> ACQUIRE : demand_published
    FAULT --> ACQUIRE : fault_cleared_and_debounce_done
```

| Aspect | Specification |
|---|---|
| Inputs | Dual ratiometric pedal ADC channels, supply reference, signed pedal map, `E2E_Status` |
| Outputs | `PedalDemand_Nm`, `PedalPlausible`, `PedalFault`, DID `0xF40C` mirror |
| Scheduling | 10 ms periodic *(illustrative)*; WCET 1.5 ms *(assumption)*; WdgM logical supervision |
| Calibration | `PedalDelta_Max_Pct` *(illustrative 5 pct)*, `PedalDebounce_ms` *(illustrative 20 ms)*, `PedalStuck_Window_ms` *(illustrative 500 ms)* |
| Failure modes | Single-channel stuck-at, drift, connector corrosion, ADC reference fault, common-cause mechanical linkage fault |
| DTC / UDS | `P1A10` pedal plausibility *(illustrative)*; DID `0xF40C` dual pedal channels; RID `0x0307` self-test in `SERVICE` |

### 6.2 `SWC-PT-VCU-TORQUE-ARB` — Ordered Gate Chain and Fast/Slow Dispatch

**ASIL:** D *(illustrative)* · **Function:** apply ordered limit gates with ESC precedence and dispatch fast/slow torque commands within calibrated tolerance.

#### Block architecture

```mermaid
flowchart LR
    PED["Pedal demand Nm"] --> G1["Gate 1 pedal and READY HVIL"]
    BMS["BMS power limits"] --> G2["Gate 2 energy envelope"]
    ESC["ESC stability truncation"] --> G3["Gate 3 stability precedence"]
    THERM["Thermal and HPC policy"] --> G4["Gate 4 advisory derate"]
    G1 --> G2 --> G3 --> G4 --> SPLIT["Fast slow torque split"]
    SPLIT --> INV["Dual inverted torque enable"]
    INV --> OUT["CAN FD PT_VCU_TorqueCmd"]
    OUT --> TOL["Actual torque tolerance monitor"]
    TOL --> STO["Safe torque off on deviation"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["TorqueArb_Run 10 ms"] --> G1["Pedal plausible and READY and HVIL closed"]
    G1 -->|no| ZERO["Torque zero and propulsion unavailable"]
    G1 -->|yes| G2["BMS discharge and regen limits fresh"]
    G2 -->|no| ZERO
    G2 -->|yes| G3["ESC truncation fresh and applied with priority"]
    G3 -->|no| ZERO
    G3 -->|yes| G4["Thermal and local HPC policy valid"]
    G4 -->|no| FALL["Hold last valid local policy and cap torque"]
    G4 -->|yes| MIN["Take minimum of all limits"]
    MIN --> SPLIT["Dispatch fast and slow torque with tolerance band"]
    SPLIT --> TOL["Actual torque within tolerance"]
    TOL -->|no| ZERO
    TOL -->|yes| PUB["Publish E2E protected torque command"]
    FALL --> PUB
    ZERO --> DEM["Report Dem and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PLAUS as "SWC PT VCU PEDAL PLAUS"
    participant BMS as "ECU PT BMS"
    participant ESC as "ECU CH ESC"
    participant ARB as "SWC PT VCU TORQUE ARB"
    participant MCU as "ECU PT MCU"
    PLAUS->>ARB: "PedalDemand Nm and PedalPlausible"
    BMS->>ARB: "PT_BMS_PowerLimits E2E P4 and SecOC"
    ESC->>ARB: "CH_ESC_StabilityTorqueLimit E2E P4"
    ARB->>ARB: "Apply ordered gates with ESC precedence"
    alt Any critical gate fail
        ARB->>MCU: "PT_VCU_TorqueCmd zero E2E P4"
        ARB->>ESC: "PropulsionUnavailable for friction blend"
    else All gates pass
        ARB->>MCU: "Fast and slow torque requests with tolerance band E2E P4"
        MCU-->>ARB: "Actual torque and phase current plausibility"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> GATES : tick_10ms
    GATES --> DISPATCH : all_critical_gates_pass
    GATES --> ZERO : gate_or_e2e_fail
    GATES --> FALLBACK : hpc_policy_timeout
    DISPATCH --> MONITOR : command_published
    MONITOR --> IDLE : torque_within_tolerance
    MONITOR --> ZERO : tolerance_violation
    FALLBACK --> IDLE : local_policy_held
    ZERO --> IDLE : fault_cleared
```

| Aspect | Specification |
|---|---|
| Inputs | `PedalDemand_Nm`, `PT_BMS_PowerLimits`, `CH_ESC_StabilityTorqueLimit`, `TmsDerateAdvisory`, `PT.EnergyPolicy` cached |
| Outputs | `PT_VCU_TorqueCmd` fast/slow, `PropulsionUnavailable`, `torque_enable` / `torque_enable_inv` |
| Scheduling | 10 ms periodic *(illustrative)*, fast gate reaction 2 ms *(assumption)*; WCET 4 ms *(assumption)* |
| Calibration | `TorqueTolerance_Nm` / `TorqueTolerance_Pct` per SAE 2023-01-0548 derivation *(illustrative)*, `FastSlowSplit_Gradient_NmPerMs`, `HpcPolicy_Timeout_ms` *(illustrative 50 ms)* |
| Failure modes | Conflicting limit sources, stale ESC truncation, torque deviation, policy oscillation, actuator saturation |
| DTC / UDS | `P1A11` torque command timeout, `P1A12` torque tolerance violation, `U0100`, `U0293`; DID `0xF40D` active torque limits |

### 6.3 `SWC-PT-VCU-E2E-GUARD` — E2E / SecOC Integrity and Fail-Silent Enforcement

**ASIL:** D *(illustrative)* · **Function:** verify E2E CRC/counter/Data ID/timeout and SecOC MAC/freshness on every safety PDU before use; return explicit status to consumer SWCs.

#### Block architecture

```mermaid
flowchart LR
    PDU["Incoming CAN FD safety PDU"] --> P4["E2E Profile 4 check"]
    PDU --> P11["E2E Profile 11 check"]
    P4 --> RET["Return code and MaxDeltaCounter"]
    P11 --> RET
    RET --> SEC["SecOC MAC and freshness check"]
    SEC --> STATUS["E2E_Status and SecOC_Status"]
    SEC --> DEM["Dem corruption and security events"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["E2ECheck_Run on PDU reception"] --> PROFILE["Select P4 or P11 by PDU config"]
    PROFILE --> CRC["CRC and Data ID and counter valid"]
    CRC -->|no| FAIL["Set status INVALID fail silent"]
    CRC -->|yes| AGE["Message age and timeout within bound"]
    AGE -->|no| FAIL
    AGE -->|yes| MAC["SecOC MAC and freshness valid"]
    MAC -->|no| SECFAIL["Set status UNAUTHENTICATED reject"]
    MAC -->|yes| PASS["Set status VALID and forward"]
    FAIL --> DEM["Report E2E Dem event"]
    SECFAIL --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant COM as "CAN FD COM and E2E Transformer"
    participant GUARD as "SWC PT VCU E2E GUARD"
    participant ARB as "SWC PT VCU TORQUE ARB"
    participant DEM as "Dem and DCM"
    COM->>GUARD: "PDU and E2E transformer return code"
    GUARD->>GUARD: "Check CRC counter Data ID timeout and SecOC freshness"
    alt Any check fails
        GUARD->>ARB: "E2E_Status INVALID and safe default substitution"
        GUARD->>DEM: "E2E or SecOC event and freeze frame"
    else All checks pass
        GUARD->>ARB: "E2E_Status VALID and signal payload"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> WAIT
    WAIT --> VERIFY : pdu_received
    VERIFY --> VALID : crc_counter_age_and_mac_ok
    VERIFY --> INVALID : e2e_fail
    VERIFY --> UNAUTHENTICATED : secoc_fail
    VALID --> WAIT : status_forwarded
    INVALID --> WAIT : dem_reported
    UNAUTHENTICATED --> WAIT : security_event_logged
```

| Aspect | Specification |
|---|---|
| Inputs | All CAN FD safety PDUs, E2E Transformer return codes, SecOC freshness values |
| Outputs | `E2E_Status`, `SecOC_Status`, Dem/security events |
| Scheduling | Event-driven on PDU reception; zero dynamic allocation; bounded check time *(assumption < 0.2 ms per PDU)* |
| Calibration | `MaxDeltaCounter` per PDU, `Timeout_ms` per PDU, `FreshnessManager` sync window |
| Failure modes | CRC bit error, counter jump, frozen counter, MAC mismatch, replay, bus-off |
| DTC / UDS | `U0100`, `U0293`, local `E2ECorruption` and `SecOCReplay`; DID `0xF40E` E2E counter state |

### 6.4 `SWC-PT-VCU-POLICY-GW` — Supervisory SOME/IP Boundary and Local Fallback

**ASIL:** QM/B *(illustrative)* · **Function:** consume MACsec SOME/IP `PT.EnergyPolicy` / `PT.DriveModeState`, enforce service allowlist and FFI, hold last valid local policy on timeout.

#### Block architecture

```mermaid
flowchart LR
    SOME["SOME/IP MACsec supervisory services"] --> S2S["Signal to Service Translation"]
    S2S --> ALLOW["Service allowlist no torque no HV"]
    ALLOW --> FRESH["Application freshness counter"]
    FRESH --> CACHE["Last valid local policy cache"]
    CACHE --> DEMAND["Advisory demand to TORQUE ARB"]
    FRESH --> TIMEOUT["TmsPolicyTimeout and VcuPolicyTimeout"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["PolicyTimeout_Run 20 ms"] --> MAC["MACsec authentication valid"]
    MAC -->|no| FALL["Hold last valid local policy and log security event"]
    MAC -->|yes| ALLOW["Service ID in supervisory allowlist"]
    ALLOW -->|"torque or HVIL or contactor"| DENY["Deny and log ownship violation"]
    ALLOW -->|"EnergyPolicy or DriveModeState"| FRESH["Freshness counter advancing"]
    FRESH -->|no| FALL
    FRESH -->|yes| CACHE["Update local policy cache and publish advisory"]
    DENY --> DEM["Report security event"]
    FALL --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant HPC as "HPC CENTRAL"
    participant SW as "ECU NW SW MACsec"
    participant GW as "SWC PT VCU POLICY GW"
    participant ARB as "SWC PT VCU TORQUE ARB"
    HPC->>SW: "SOME/IP PT.EnergyPolicy over MACsec"
    SW->>GW: "Translated advisory signals with freshness"
    alt Freshness or MACsec failure
        GW->>ARB: "Hold last valid local policy with no torque gate impact"
        GW->>GW: "Log VcuPolicyTimeout security event"
    else Valid
        GW->>ARB: "Advisory energy policy only"
    end
    Note over GW,ARB: "No SOME/IP service may write PT_VCU_TorqueCmd or ESC limits"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> ADVISORY : macsec_and_freshness_ok
    IDLE --> FALLBACK : timeout_or_auth_fail
    ADVISORY --> ADVISORY : tick_20ms
    ADVISORY --> FALLBACK : allowlist_violation
    FALLBACK --> ADVISORY : service_restored
```

| Aspect | Specification |
|---|---|
| Inputs | MACsec SOME/IP `PT.EnergyPolicy`, `PT.DriveModeState`, `ECU-NW-SW` translation status |
| Outputs | Advisory energy policy to `TORQUE ARB`, `VcuPolicyTimeout`, security events |
| Scheduling | 20 ms supervisory *(illustrative)*; QM/B FFI partition; cannot block 10 ms ASIL-D tasks |
| Calibration | `Policy_Timeout_ms` *(illustrative 50 ms)*, `Freshness_MaxDelta`, service-ID allowlist |
| Failure modes | HPC outage, MACsec key expiry, Signal-to-Service translation drop, spoofed torque service injection |
| DTC / UDS | Local `VcuPolicyTimeout`, `VcuServiceDenied`; no OBD/OBM ownership |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection SWC | Safe state | UDS / DID / RID |
|---|---|---|---|---|
| `P1A10` Pedal plausibility *(illustrative)* | Dual-channel divergence > 5 pct for > 20 ms *(illustrative)* | `SWC-PT-VCU-PEDAL-PLAUS` | Torque zero, `LIMP_HOME`, freeze frame | `0x19`, DID `0xF40C`, RID `0x0307` |
| `P1A11` Torque command timeout *(illustrative)* | Message age > 20 ms *(illustrative)* or E2E timeout | `SWC-PT-VCU-E2E-GUARD`, `SWC-PT-VCU-TORQUE-ARB` | Torque zero, `PropulsionUnavailable` to `ESC` | `0x19`, DID `0xF40E` |
| `P1A12` Torque tolerance violation *(illustrative)* | Actual torque outside calibrated band | `SWC-PT-VCU-TORQUE-ARB` | Torque zero; actuator fault isolation | `0x19`, freeze frame with fast/slow split |
| `U0100` Lost Communication with ECM | E2E/SecOC timeout on `ECM` torque/status | `SWC-PT-VCU-E2E-GUARD` | Torque zero for ICE/hybrid path; EV path if still valid | `0x19`, `0x14` |
| `U0293` Lost Communication with BMS monitor | E2E timeout on `PT_BMS_PowerLimits` | `SWC-PT-VCU-E2E-GUARD`, `SWC-PT-VCU-TORQUE-ARB` | Treat power limits as zero; torque zero, HV safe request | `0x19`, freeze frame with E2E counter |
| `VcuPolicyTimeout` (local event) | SOME/IP policy freshness or MACsec failure | `SWC-PT-VCU-POLICY-GW` | Hold last valid local policy; torque safety gates unchanged | Security event log; `0x29` Authentication or `0x27` SecurityAccess |
| `VcuServiceDenied` (security event) | SOME/IP torque/HV service request | `SWC-PT-VCU-POLICY-GW` | Deny and log to IDS mirror | Enforces `G-11` firewall |

---

## Reality Cross-Check

- **Vehicle-level torque arbitration failure point (`VLP-001`):** divergent acceleration/deceleration requests from `HPC-CENTRAL` and `HPC-ADAS` combined with a stale `ALG-SDV-003` priority table after a zone reset are closed by `REQ-PT-VCU-SAF-006` (signed boot-time priority binding, SOME/IP rejection on disagreement, driver-pedal-only torque under ESC truncation), coordinated with [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md) §3–§4.
- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-11 — no SOME/IP in the torque loop.** The D1 web-evidence [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) notes that AUTOSAR defines Powertrain application interfaces on Classic Platform (`FO_TR_FEAT_00105`) with fast (ignition-timing / inverter-current) and slow (air-path / throttle) torque requests (`EXP_AIPowertrain`), while SOME/IP + Signal-to-Service belongs to Adaptive supervisory communication. Live verification on 2026-12-26 of [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf), [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR Adaptive Platform overview](https://www.autosar.org/standards/adaptive-platform) confirms Signal-to-Service Translation maps CP sender/receiver signals to SOME/IP events and that `CP` does not natively implement AP service interfaces. `REQ-PT-VCU-IF-004` and `REQ-PT-VCU-SAF-002` therefore forbid any SOME/IP message from closing the torque loop.
2. **Fast/slow semantics, ESC priority and tolerance calibration.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) explicitly does *not* standardise arbitration behaviour inside the powertrain coordinator, and defines `EscTqCluPtMaxFast` / `VlcTqWhlPtMax` arbitration objects. [SAE 2023-01-0548](https://www.sae.org/articles/mitigating-unintended-acceleration-deceleration-hazards-defining-drive-torque-command-tolerance-criteria-commercial-truck-electric-motor-propulsion-control-systems-2023-01-0548) addresses tolerance-band derivation to avoid false unintended-acceleration/deceleration classification. The sourced AURIX TC3xx example gives FTTI <= 60 ms for unwanted torque; this dossier keeps the 20 ms D1 split explicitly *(illustrative)* and requires OEM FTTI reconciliation (`ATP-VCU-001`).
3. **E2E profile selection and SecOC optionality (`G-13`).** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) defines Profile 4 (16-bit length, 16-bit counter, 32-bit CRC polynomial 0xF4ACFB13, 32-bit Data ID) and Profile 11 (4-bit counter, CRC-8-SAE J1850, 12/16-bit Data ID); [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) defines PDU-level MAC and freshness with an external Freshness Manager. Both are optional, so `REQ-PT-VCU-IF-001` binds profiles per PDU and requires SWC-level return-code checks, not mere transformer configuration.
4. **ISO 14229-1:2026 security services and UN R156.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI certificate exchange APCE or challenge-response ACR) as distinct services; `REQ-PT-VCU-SEC-003` selects `0x29` preferred with `0x27` legacy fallback. OTA A/B slot activation is inhibited in `READY`/`HV_PRECHARGE` *(assumption)* with anti-rollback per UN R156 01 series (in force 2026-06-04).
5. **SOTIF and goal-derived ASIL (`G-01`).** [ISO 21448:2022](https://www.iso.org/standard/77490.html) covers hazards without E/E fault, such as correct but inappropriate torque or regen on low-adhesion or low-temperature roads; `ATP-VCU-004` requires scenario coverage. [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) assigns ASIL to safety goals, so all `VCU` ASIL-D labels remain *(illustrative pending OEM HARA)*.
6. **Catalogue deviations and calibration ledger.** Catalogue row `WEB-B VCU` lists `EDGE-LOCAL` / `AURIX TC4x` / `CAN FD, SOME/IP` / `ASIL-D` / `SHARED`, consistent with `G1`/`G4`, but does not specify: (a) that SOME/IP is supervisory-only (`G-11`); (b) fast/slow `EXP_AIPowertrain` path semantics; (c) per-PDU E2E profile and Freshness Manager ownership (`G-13`); (d) µA-class standby versus mA quiescent (`G-14`). Open calibration ledger: `PedalDelta_Max_Pct`, `PedalDebounce_ms`, `TorqueTolerance_Nm`, `FastSlowSplit_Gradient_NmPerMs`, `HpcPolicy_Timeout_ms`, `MessageAge_Timeout_ms`, `AuthFail_Threshold` and bus-load cap *(all illustrative)* require OEM HARA, MIL/SIL/HIL torque-tolerance traces and network timing analysis before production approval.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
3. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
4. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
5. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
6. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
7. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture (Signal-to-Service Translation) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
8. AUTOSAR — Adaptive Platform overview — https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-26)
9. AUTOSAR AP R24-11 — Requirements on Communication Management — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf (accessed 2026-12-26)
10. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
11. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
12. AUTOSAR FO R24-11 — Technical Report on AUTOSAR Features (FO_TR_FEAT_00105 Powertrain) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
13. SAE 2023-01-0548 — Mitigating Unintended Acceleration and Deceleration Hazards by Defining Drive Torque Command Tolerance Criteria — https://www.sae.org/articles/mitigating-unintended-acceleration-deceleration-hazards-defining-drive-torque-command-tolerance-criteria-commercial-truck-electric-motor-propulsion-control-systems-2023-01-0548 (accessed 2026-12-26)
14. UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
15. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
16. VDA QMC — Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)

