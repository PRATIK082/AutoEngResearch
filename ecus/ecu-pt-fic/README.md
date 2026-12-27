# ECU-PT-FIC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fic.md).

# ECU-PT-FIC — Fuel Injection Control ECU Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-FIC` · **Canonical name:** Fuel Injection Control ECU · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `USER-07` — `EDGE-LOCAL` / `AURIX TC3x` / `CAN FD, injector drivers` / `ASIL-D` / `EDGE`
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · [web-evidence/01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) · [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)
**Diagram standard:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`, quoted ASCII labels)
**Date / evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA, injector/rail-supplier calibration and variant-exclusivity sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-FIC` is the standalone `EDGE-LOCAL` ASIL-D *(illustrative pending OEM HARA)* crank-synchronous fuel-injection controller: peak-and-hold injector current driving, fuel-rail pressure regulation, per-cylinder injection timing/duration, injector electrical diagnostics and an independent dual-inverted fuel-cut path. In series passenger-car ICE derivatives, injection and ignition pre-drivers are normally integrated into `ECU-PT-ECM`/`ECU-PT-PCM`; standalone `ECU-PT-FIC` is retained only where its function is not absorbed into `ECM`/`PCM` (`REQ-PT-CFG-005`), for example motorsport, aftermarket or a redundant safety fuel-cut variant (web-evidence gap G-02).

**Working concept in one paragraph.** After authenticated boot and signed variant binding (cylinder count, injector type, rail pressure class), `ECU-PT-FIC` verifies crank/cam synchronisation, rail-pressure sensor plausibility, injector current read-back and CAN FD E2E/SecOC freshness of torque/fuel requests from `ECU-PT-ECM`/`ECU-PT-PCM` and `ECU-PT-VCU`. In `INJECT_ACTIVE`, a 1 ms *(illustrative)* crank-angle-synchronous task schedules injection events and peak-and-hold current profiles; a 10 ms *(illustrative)* rail task closes the high-pressure pump metering loop; an independent 2 ms *(illustrative)* fuel-cut supervisor monitors rail overpressure, stuck-injector current, crash/rollover cut requests and ASIL-D torque-zero requests. On violation it drives the dual-inverted injector enable low, commands rail metering to safe default and pump demand off, and emits a fuel-cut confirmation plus propulsion-unavailable flag to `ECU-PT-ECM`/`ECU-PT-VCU`. Emissions OBD fuel-system monitoring and MIL remain owned by the homologated `ECM`/`PCM` per UN R154 Annex C5.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-FIC` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or unintended torque/fire consequence | **Triggered.** Injection timing at crank-angle resolution and stuck-injector/runaway-rail hazards cannot be scheduled on a zone bus | Retain `EDGE-LOCAL` `AURIX TC3x` with lockstep, hardware dual-inverted injector-disable path and crank hold-up |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for injection; low-pressure fuel pump/lift pump in `ZCU-RL` is a separate `ECU-PT-FUEL` function | No ZCU hosting of injection timing or fuel-cut authority |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Not triggered** for injection timing; fleet fuel-policy optimisation stays in `ECU-PT-ECM`/`HPC-CENTRAL` | No Ethernet in injection or shut-off path |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-ECM`/`ECU-PT-PCM` owns homologated OBD/MIL and torque indication; `ECU-PT-FIC` executes injection and independent cut | CAN FD E2E/SecOC torque/fuel request; hardwired dual-channel crash/fuel-cut input |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Peak-and-hold injector drivers and crank-synchronous timing are certified on fixed CP toolchain | Stable AUTOSAR CP R24-11 `EDGE-LOCAL` platform with signed calibration |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL` engine-bay injection controller with integrated peak-and-hold injector pre-drivers | Production engine-management SBCs combine buck/boost pre-regulation, VRS crank/cam interfaces, injector/ignition pre-drivers, CAN FD wake-up and watchdog in a single AEC-Q100 package; a production 12-cylinder gasoline ECU quotes 8 peak-and-hold injection stages, 6.5–18 V operating range and ~10 W at 14 V without loads *(source-quoted)* |
| SoC class | `AURIX TC3x` 32-bit lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Lockstep core + external watchdog for ASIL-D; HSM for secure boot, SecOC and signed injector/rail calibration |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD PT-CAN with E2E Profile 4/11 and SecOC, UDS on DoCAN/DoIP, CP `EXP_AIPowertrain` torque interface, XCP/CCP bench calibration locked in `READY` ([AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf), accessed 2026-12-26) | Internal injection quantity mapping is OEM/supplier-specific; ISO 15031-5 / SAE J1979 OBD overlay for ICE derivatives |
| Power / thermal envelope | 6.5–18 V operating range *(source-quoted product envelope)*; ~10 W without injector loads, up to ~140 W with injector/ignition loads at 14 V *(source-quoted)*; -40..+105 deg C ambient class *(illustrative)*, injector driver junction up to 150 deg C *(assumption)* | Cold-crank dip hold-up on `PWR-LV-CRITICAL`; high-current injector peak phase requires local bulk capacitance |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D tasks <= 60 percent CPU load *(assumption)* | Static allocation only; no dynamic memory in ASIL-D partition; signed A/B calibration slots |
| Safety target | ASIL-D for unintended fuel delivery / rail overpressure / failure to cut fuel *(illustrative pending OEM HARA)*; QM for economy fuel-cut | ISO 26262-9 ASIL decomposition between injection function and independent fuel-cut monitor; OBD fuel monitoring stays with homologated `ECM`/`PCM` |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-FIC` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Not fitted; FIC disabled by signed variant configuration | No active FIC SWCs |
| `VAR-PSUV-001` (Premium SUV) | Optional standalone safety fuel-cut and direct-injection controller only when `ECM`/`PCM` does not absorb injection (`REQ-PT-CFG-005`) | All 4 SWCs active; high-pressure gasoline direct injection, independent crash cut, hybrid restart fuel-enable interlock |
| `VAR-CVAN-001` (Commercial van) | Diesel common-rail injection with UN R83/R154 fuel-system OBD monitoring and UN R180 OBM data mirrored to homologous `ECM`/`PCM` | All 4 SWCs active; multi-pulse injection, rail pressure regulator, injector compensation maps, fleet service diagnostics |

**Trace:** `REQ-PT-CFG-003`, `REQ-PT-CFG-005`, `REQ-PT-DIA-004`, `UC-PT-04`, `UC-PT-10`, `UC-PT-12`.

---

## 2. Use-Case Catalogue (`UC-FIC-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-FIC-01` Crank-synchronous injection delivery | Driver, `ECU-PT-ECM`/`ECU-PT-PCM`, `ECU-PT-VCU` | Injection quantity request in `READY` | Crank/cam sync valid, rail pressure plausible, E2E/SecOC fresh | Per-cylinder peak-and-hold injection pulses produce commanded indicated torque | Dual-inverted injector disable, rail safe, torque zero | `UC-PT-04`; `REQ-PT-FIC-FUN-001` |
| `UC-FIC-02` Rail-pressure closed-loop regulation | High-pressure pump metering unit | Rail pressure deviates from target | Rail sensor and metering driver plausible | Rail within calibrated band *(illustrative)*; over/underpressure faults debounced | Metering to safe default, injector disable on overpressure | `UC-PT-04`; `REQ-PT-FIC-FUN-002` |
| `UC-FIC-03` Stuck injector and rail overpressure containment | `InjectorDiag_SW`, `FuelCut_SW` | Injector current does not decay or rail above hard limit | Current read-back available, crank sync valid | Independent dual-inverted cut disables all injector enables within FTTI | Fuel cut latched, pump off, propulsion unavailable | `UC-PT-04`; `REQ-PT-FIC-SAF-001` |
| `UC-FIC-04` Crash/rollover and ASIL-D fuel-cut execution | `ECU-CH-CRASH`, `ECU-SY-SAFE`, `ECU-PT-ECM` | Hardwired crash/fuel-cut or CAN FD torque-zero request | Dual-channel cut inputs initialised | All injector enables low, cut confirmation broadcast | Fuel cut latched until service reset | `UC-PT-12`, `UC-PT-13`; `REQ-PT-FIC-SAF-002` |
| `UC-FIC-05` Fuel-system OBD monitoring and readiness mirror | `ECU-PT-ECM`/`ECU-PT-PCM`, authority tester | UN R154 / UN R83 fuel-system monitor cycle | Injection/rail monitor results fresh | `P0087`/`P0088`/`P0190`/`P0201` mirror and readiness supplied to homologated PCM | Readiness not set; MIL owned by PCM | `UC-PT-10`, `UC-PT-12`; `REQ-PT-FIC-DIA-004` |
| `UC-FIC-06` Workshop injector trim and signed calibration | Authorised tester, OTA backend | UDS `0x10 0x03` + `0x27`/`0x29` or signed update | Engine stopped, fuel rail de-pressurised, HV de-energised for hybrid | RID `0x0303` injector trim, A/B activation with anti-rollback | Rollback to last known-good dataset; injection inhibited | `UC-PT-12`; `REQ-PT-FIC-DIA-003` |

---

## 3. Mandatory Requirement Types (8 Groups, 30 Rows)

All numeric thresholds without a cited standard clause are *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FIC-FUN-001` | `SWE.1` | `ECU-PT-FIC` shall convert engine torque/fuel-quantity request into crank-angle-synchronised per-cylinder injection timing and peak-and-hold pulse width | Crank-synchronous injection determines indicated torque and emissions | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-007`; `ECU-PT-FIC`; `ECU-PT-ECM`/`PCM` | `UTP-FIC-001`, `ITP-FIC-001` | `UC-FIC-01` |
| `REQ-PT-FIC-FUN-002` | `SWE.1` | `ECU-PT-FIC` shall regulate high-pressure fuel-rail pressure by closed-loop metering control with sensor plausibility and overpressure limiting | Prevents lean/rich excursions and rail mechanical overpressure | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-007`; `ECU-PT-FIC`; `ECU-PT-FUEL` | `UTP-FIC-002`, `ITP-FIC-001` | `UC-FIC-02` |
| `REQ-PT-FIC-FUN-003` | `SWE.1` | `ECU-PT-FIC` shall detect injector open/short, current-profile deviation and stuck-open behaviour per cylinder and report standardised DTCs | Required for UN R154 fuel-injection circuit/functional monitoring | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-004`; `ECU-PT-FIC`; `ECU-SY-DCM` | `ITP-FIC-002`, `UTP-FIC-003` | `UC-FIC-03`, `UC-FIC-05` |
| `REQ-PT-FIC-FUN-004` | `SYS.2` | `ECU-PT-FIC` shall mirror fuel-system OBD monitor results and readiness to `ECU-PT-ECM`/`ECU-PT-PCM` and shall not assert MIL independently | UN R154 §3.10.3 OBD ownership; `REQ-PT-CFG-005` variant boundary | QM / P0 | `REQ-PT-DIA-004`; `ECU-PT-FIC`; `ECU-PT-ECM` | `ATP-FIC-003`, `ITP-FIC-002` | `UC-FIC-05` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FIC-PERF-001` | `HWE` / `SWE.3` | Injection event scheduling shall execute crank-synchronously with angular resolution <= 1 deg crank *(assumption)* and peak-current slew controlled by hardware driver | Fuel quantity accuracy across engine speed range | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-006`; `ECU-PT-FIC` | `ITP-FIC-001`, `UTP-FIC-001` | `UC-FIC-01` |
| `REQ-PT-FIC-PERF-002` | `SYS.2` | Rail-pressure control loop shall execute every 10 ms *(illustrative)* with sensor age timeout 20 ms *(illustrative)* | Bounds rail transient on rapid load changes | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002`; `ECU-PT-FIC` | `STP-FIC-001`, `ITP-FIC-001` | `UC-FIC-02` |
| `REQ-PT-FIC-PERF-003` | `SYS.2` | Stuck injector or rail overpressure shall reach dual-inverted all-injectors-disabled safe state within 20 ms FTTI *(illustrative)* | Prevents excess fuel delivery, catalyst damage and fire | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-FIC` | `ATP-FIC-002`, `STP-FIC-002` | `UC-FIC-03` |
| `REQ-PT-FIC-PERF-004` | `HWE` | Hardwired crash/rollover fuel-cut input shall disable injector enables by hardware within 10 ms *(illustrative)* independent of CAN FD scheduling | Crash cut must not depend on bus availability | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-FIC`; `ECU-CH-CRASH` | `STP-FIC-002`, `ITP-FIC-002` | `UC-FIC-04` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FIC-SAF-001` | `SYS.1` | Safety Goal `SG-PT-FIC-001`: fuel delivery shall not exceed driver-allowed quantity or continue after a fuel-cut request | ISO 26262-3 HARA for unintended acceleration, fire and catalyst destruction from excess fuel | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-FIC`; `ECU-PT-ECM` | `ATP-FIC-002`, `STP-FIC-002` | `UC-FIC-01`, `UC-FIC-03` |
| `REQ-PT-FIC-SAF-002` | `SYS.2` | TSR `TSR-PT-FIC-01`: dual-channel crash/rollover and ASIL-D torque-zero requests shall command dual-inverted injector enable low with independent read-back and latch cut until service reset | Independent hardware cut path separates safety from injection function | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-FIC`; `ECU-CH-CRASH` | `STP-FIC-002`, `ITP-FIC-002` | `UC-FIC-04` |
| `REQ-PT-FIC-SAF-003` | `SWE.1` | SSR `SSR-PT-FIC-01`: E2E CRC, live counter and timeout shall be checked on torque/fuel request, rail pressure, injector current and crank/cam status before use | AUTOSAR E2E profile and network-specific error detection | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-FIC` | `UTP-FIC-001`, `ITP-FIC-002` | `UC-FIC-01`, `UC-FIC-04` |
| `REQ-PT-FIC-SAF-004` | `SWE.3` / `SWE.4` | Injector safety enables shall use dual-inverted storage with independent read-back, bounded pulse-width clamping and WdgM alive/logical supervision | Detects stuck-at and single-point faults in injector drivers | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-006`; `ECU-PT-FIC` | `UTP-FIC-004`, `ITP-FIC-003` | `UC-FIC-03`, `UC-FIC-04` |
| `REQ-PT-FIC-SAF-005` | `SYS.1` | On any ASIL-D FIC fault the defined safe state shall be all injector enables low, rail metering to safe default, fuel-pump demand off and propulsion-unavailable flag to `ECU-PT-ECM`/`ECU-PT-VCU` | Consistent D1 safe state and brake handover | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-FIC`; `ECU-PT-VCU` | `ATP-FIC-002`, `STP-FIC-002` | `UC-FIC-03` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FIC-SEC-001` | `SYS.2` | FIC shall perform authenticated secure boot with HSM keys and reject unsigned injector trim, rail map or OTA images | UN R156 SUMS and ISO/SAE 21434 supply-chain integrity | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-FIC` | `STP-FIC-004`, `ITP-FIC-003` | `UC-FIC-06` |
| `REQ-PT-FIC-SEC-002` | `SWE.2` | Safety-related CAN FD fuel/torque frames shall carry SecOC MAC and freshness; E2E CRC shall be distinct from CAN FD link CRC | Prevents spoofed fuel quantity or suppressed fuel-cut request | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-FIC`; `ECU-PT-ECM` | `ITP-FIC-003` | `UC-FIC-01`, `UC-FIC-04` |
| `REQ-PT-FIC-SEC-003` | `SWE.1` | Diagnostic write (`0x2E`) and routine (`0x31`) services shall require `0x27` SecurityAccess; where PKI-equipped, `0x29` Authentication per ISO 14229-1:2026 with security-event logging | Distinct seed-and-key vs certificate/challenge authentication | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-FIC` | `ITP-FIC-003`, `UTP-FIC-003` | `UC-FIC-06` |
| `REQ-PT-FIC-SEC-004` | `SYS.2` | Injector/rail calibration shall not be flashable in `READY`; failed signature or A/B activation shall roll back to last known-good slot with anti-rollback counter | UN R156 safe state and rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-FIC` | `STP-FIC-004`, `ITP-FIC-003` | `UC-FIC-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FIC-DIA-001` | `SWE.1` | FIC shall implement UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over DoIP via `ECU-NW-DIAG` or CAN FD for legacy benches per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-26 | Standard workshop and end-of-line access | QM / P0 | `REQ-PT-DIA-001`; `ECU-PT-FIC` | `ITP-FIC-003` | `UC-FIC-06` |
| `REQ-PT-FIC-DIA-002` | `SWE.1` | FIC shall expose DID `0xF190` VIN, `0xF195` ECU serial, `0xF18C` boot SW ID and `0xF40B` rail pressure and injector trim data *(illustrative DID allocation)* | Traceable calibration and workshop readout | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-FIC` | `ITP-FIC-003` | `UC-FIC-06` |
| `REQ-PT-FIC-DIA-003` | `SWE.1` | RoutineIdentifier `0x0303` injector trim test shall execute only in `SERVICE` with engine stopped and fuel rail de-pressurised *(illustrative RID allocation from D1 domain)* | Prevents live high-pressure injection during workshop test | ASIL-D interlock / P0 | `REQ-PT-DIA-003`; `ECU-PT-FIC` | `ITP-FIC-003`, `STP-FIC-002` | `UC-FIC-06` |
| `REQ-PT-FIC-DIA-004` | `SYS.2` | DTCs `P0300`, `P0190`, `P0191`, `P0087`, `P0088`, `P0201`..`P0204`, `P1A61` and `U0100` shall be mirrored with freeze frame to `ECU-PT-ECM`/`ECU-PT-PCM`; MIL and IUPR remain with the homologated ECU | UN R154 Annex C5 §3.3.3.4(b) fuel system and §3.3.4(c) injection actuator circuit/functional monitoring | QM / ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-004`; `ECU-PT-FIC`; `ECU-PT-ECM` | `ATP-FIC-003`, `ITP-FIC-003` | `UC-FIC-05` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FIC-CFG-001` | `DOM` / `SYS.1` | `VAR-CVAN-001` shall activate diesel common-rail FIC calibration; `VAR-PSUV-001` shall activate standalone FIC only when not absorbed into `ECM`/`PCM`; `VAR-CEV-001` shall disable FIC | Variant-specific fuel system | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-003`, `REQ-PT-CFG-005`; `ECU-PT-FIC` | `ATP-FIC-003`, `STP-FIC-003` | `UC-FIC-01` |
| `REQ-PT-FIC-CFG-002` | `SYS.2` | Signed configuration shall bind cylinder count, injector impedance/peak-hold profile, rail pressure class, fuel type and injection schedule at secure boot | Prevents incompatible injector drive and rail calibration | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-FIC` | `STP-FIC-003`, `ITP-FIC-003` | `UC-FIC-01`, `UC-FIC-06` |
| `REQ-PT-FIC-CFG-003` | `SYS.2` | Standalone `ECU-PT-FIC` and merged `ECU-PT-ECM`/`ECU-PT-PCM` injection authority shall be mutually exclusive by signed variant binding | Eliminates duplicate fuel-quantity and fuel-cut authority (`REQ-PT-CFG-005`) | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-005`; `ECU-PT-FIC`; `ECU-PT-ECM`; `ECU-PT-PCM` | `STP-FIC-003`, `ITP-FIC-003` | `UC-FIC-01`, `UC-FIC-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FIC-IF-001` | `SWE.2` | `PT_FIC_InjDuration` and `PT_FIC_RailPress` shall carry per-cylinder pulse width in microseconds, rail pressure in bar and injector-current status, little-endian, E2E Profile 4 on CAN FD *(illustrative layout)* | Deterministic injection state publication | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`; `ECU-PT-FIC`; `ECU-PT-ECM` | `ITP-FIC-001`, `UTP-FIC-001` | `UC-FIC-01`, `UC-FIC-02` |
| `REQ-PT-FIC-IF-002` | `SWE.2` | Crank/cam VRS sensors, rail pressure sensor (ratiometric) and injector current read-back shall pass range, rate and correlation plausibility checks | Primary injection timing and fuel-quantity feedback | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-004`; `ECU-PT-FIC` | `ITP-FIC-002`, `UTP-FIC-001` | `UC-FIC-01`, `UC-FIC-03` |
| `REQ-PT-FIC-IF-003` | `SWE.2` | Hardwired dual-channel crash/rollover and ASIL-D fuel-cut request from `ECU-CH-CRASH`/`ECU-SY-SAFE` shall have independent read-back plus CAN FD diagnostic mirror | Fuel-cut path independent of bus arbitration | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-FIC`; `ECU-CH-CRASH` | `STP-FIC-002`, `ITP-FIC-002` | `UC-FIC-04` |
| `REQ-PT-FIC-IF-004` | `SYS.2` | Fuel pump PWM demand to `ECU-PT-FUEL` via `ZCU-RL` shall include LIN/CAN FD frame counter and ZCU heartbeat supervision; FIC retains hard-cut authority | Low-pressure supply coordination without transferring cut authority | ASIL-B *(illustrative)* / P1 | `REQ-PT-IF-005`; `ECU-PT-FIC`; `ECU-PT-FUEL`; `ZCU-RL` | `ITP-FIC-002` | `UC-FIC-02` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FIC-ENV-001` | `HWE` | FIC shall withstand 105 deg C ambient class *(illustrative)*, injector driver junction up to 150 deg C *(assumption)* and IP67 connector sealing *(assumption)* | Engine-bay thermal soak and fluid exposure | ASIL-D *(illustrative)* / P1 | `REQ-PT-ENV-001`; `ECU-PT-FIC` | `STP-FIC-005`, `ATP-FIC-003` | `UC-FIC-01` |
| `REQ-PT-FIC-ENV-002` | `HWE` | FIC shall satisfy UN R10 EMC and ISO 7637-2 / ISO 16750-2 transients including load-dump, reverse polarity and injector-inductive kick *(standard scope; levels per OEM)* | High-current injector switching EMI environment | QM / P0 | `REQ-PT-ENV-002`; `ECU-PT-FIC` | `STP-FIC-005` | `UC-FIC-01`, `UC-FIC-04` |
| `REQ-PT-FIC-ENV-003` | `HWE` | FIC control electronics shall remain operational during `PWR-LV-CRITICAL` cold-crank dip with bulk capacitance and auxiliary shedding | No unintended injection or cut loss during crank | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-PT-FIC` | `STP-FIC-005`, `ITP-FIC-002` | `UC-FIC-04` |
| `REQ-PT-FIC-ENV-004` | `HWE` | FIC shall meet LV 124 electrical environmental classes and standby-current target aligned with production SBC 60–140 microamp class *(source-quoted)* and 25 mA aggregate D1 budget *(illustrative)* | Fleet parked-energy and robustness | QM / P2 | `REQ-PT-ENV-003`, `REQ-PT-ENV-004`; `ECU-PT-FIC` | `STP-FIC-005` | `UC-FIC-06` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md); local toolchain file paths remain plain code only.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-FIC-001` | Standalone fuel-injection controller shall deliver crank-synchronous fuel quantity, bounded rail pressure and independent fuel cut while preserving UN R154 / UN R83 OBD ownership in `ECM`/`PCM` | `REQ-PT-FIC-SAF-001`, `REQ-PT-FIC-DIA-004` | `ATP-FIC-003` | Regulatory, variant-exclusivity and goal completeness | **Status**: Approved |
| `SYS.1` | `SYS1-FIC-001` | Safety Goal `SG-PT-FIC-001`: fuel delivery shall not exceed driver-allowed quantity or continue after a fuel-cut request, with FTTI and safe state | `REQ-PT-FIC-SAF-001`, `REQ-PT-FIC-SAF-005` | `ATP-FIC-002` | HARA coverage, ASIL decomposition, FTTI | **Status**: Approved |
| `HAZ` | `HAZ-PT-FIC-001` | Hazard: stuck-open injector or rail overpressure produces unintended torque, catalyst destruction or under-hood fire; cut path must be independent of injection function | `REQ-PT-FIC-SAF-001`, `REQ-PT-FIC-PERF-003` | `ATP-FIC-002` | Hazard-to-goal trace and FTTI allocation | **Status**: Approved |
| `SYS.2` | `SYS2-FIC-001` | Allocate 1 ms crank-synchronous injection, 10 ms rail loop, 2 ms independent fuel-cut supervisor, E2E Profile 4/11 and SecOC to `ECU-PT-FIC` | `REQ-PT-FIC-FUN-001`, `REQ-PT-FIC-PERF-001`, `REQ-PT-FIC-IF-001` | `STP-FIC-001` | TSR allocation, timing budget, sensor plausibility | **Status**: Approved |
| `SYS.2` | `SYS2-FIC-002` | Allocate dual-inverted injector-disable path, hardwired crash cut, rail safe default and torque-zero/propulsion-unavailable notification | `REQ-PT-FIC-SAF-002`, `REQ-PT-FIC-PERF-003`, `REQ-PT-FIC-PERF-004` | `STP-FIC-002` | Fault injection on injector, rail and crash cut | **Status**: Approved |
| `SYS.2` | `SYS2-FIC-003` | Bind signed cylinder count, injector profile, fuel type and variant exclusivity vs `ECM`/`PCM` at secure boot | `REQ-PT-FIC-CFG-001`..`003` | `STP-FIC-003` | Variant matrix and configuration-signature tests | **Status**: Approved |
| `SYS.2` | `SYS2-FIC-004` | Terminate `0x29` authentication in QM diagnostics partition; SecOC on CAN FD; HSM key storage and signed A/B rollback | `REQ-PT-FIC-SEC-001`..`004` | `STP-FIC-004` | TARA, SecOC freshness, UDS access tests | **Status**: Approved |
| `HWE` | `HWE-FIC-001` | `AURIX TC3x` lockstep MCU, HSM, external watchdog, peak-and-hold injector drivers with current read-back, rail pressure AFE, dual-channel crash-cut inputs and crank hold-up | `REQ-PT-FIC-PERF-001`, `REQ-PT-FIC-PERF-004`, `REQ-PT-FIC-ENV-001`..`004` | `STP-FIC-005` | FMEDA, EMC, injector-inductive kick, thermal | **Status**: Approved |
| `SWE.1` | `SWE1-FIC-001` | Software safety requirements: E2E checks, crank-sync validation, pulse-width clamp, stuck-injector detection, dual-inverted enable and Dem reporting | `REQ-PT-FIC-FUN-003`, `REQ-PT-FIC-SAF-003`, `REQ-PT-FIC-DIA-004` | `ITP-FIC-001`, `UTP-FIC-001` | SSR bidirectional trace, E2E fault injection | **Status**: Approved |
| `SWE.2` | `SWE2-FIC-001` / `ARCH-FIC-001` | Partition 4 SWCs on AUTOSAR CP R24-11: `InjTiming_SW`, `RailPress_SW`, `InjectorDiag_SW`, `FuelCut_SW`; RTE/VFB, E2E, SecOC, WdgM, Dem/DCM | `REQ-PT-FIC-SAF-004`, `REQ-PT-FIC-SEC-002`, `REQ-PT-FIC-IF-004` | `ITP-FIC-003` | FFI, WCET budget, WdgM supervision | **Status**: Approved |
| `SWE.3` | `SWE3-FIC-001` / `MOD-FIC-001` | Module design: `InjSched_Run`, `RailCtrl_Run`, `InjCurrentDiag_Run`, `FuelCut_Run`, `FicDiag_Run` with state machines and error codes | `REQ-PT-FIC-PERF-002`, `REQ-PT-FIC-DIA-003` | `UTP-FIC-002`, `UTP-FIC-003` | Control-flow, debounce, boundary values | **Status**: Approved |
| `SWE.4` | `SWE4-FIC-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, dual-inverted cut words, E2E check before use, Dem reporting | `REQ-PT-FIC-SAF-003`, `REQ-PT-FIC-SAF-004` | `UTP-FIC-004` | Unit MC/DC, static analysis, compiler warnings | **Status**: Approved |

**Implements directives:** `SWE1-FIC-001` **Implements**: `SYS2-FIC-001`, `SYS2-FIC-002`; `ARCH-FIC-001` **Implements**: `SWE1-FIC-001`; `MOD-FIC-001` **Implements**: `ARCH-FIC-001`; `SWE4-FIC-001` **Implements**: `MOD-FIC-001`. **Status**: Approved *(pending OEM HARA and variant-exclusivity sign-off)*.

```mermaid
flowchart LR
    DOM["DOM FIC 001"] --> SYS1["SYS1 FIC 001"]
    SYS1 --> HAZ["HAZ PT FIC 001"]
    HAZ --> SYS2["SYS2 FIC 001 to 004"]
    SYS2 --> HWE["HWE FIC 001"]
    SYS2 --> SWE1["SWE1 FIC 001"]
    SWE1 --> ARCH["ARCH FIC 001"]
    ARCH --> MOD["MOD FIC 001"]
    MOD --> SWE4["SWE4 FIC 001"]
    ATP["ATP FIC 001 to 003"] -. verifies .-> SYS1
    STP["STP FIC 001 to 005"] -. verifies .-> HWE
    ITP["ITP FIC 001 to 003"] -. verifies .-> ARCH
    UTP["UTP FIC 001 to 004"] -. verifies .-> SWE4
```

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    DRV["Driver pedal demand"] --> VCU["ECU PT VCU"]
    VCU --> ECM["ECU PT ECM or PCM"]
    ECM -->|"fuel quantity and torque request"| FIC["ECU PT FIC ASIL D"]
    CRANK["Crank cam VRS sensors"] --> FIC
    RAIL["Rail pressure sensor and metering unit"] <--> FIC
    FIC --> INJ["Peak and hold injector drivers"]
    INJ --> ENG["Combustion and exhaust"]
    CRASH["ECU CH CRASH and ECU SY SAFE"] -->|"hardwired dual cut"| FIC
    ZRL["ZCU RL and ECU PT FUEL"] <-->|"pump PWM and heartbeat"| FIC
    FIC -->|"fuel status and OBD mirror"| ECM
    FIC --> DCM["Dem DCM UDS DoIP"]
    DCM --> TEST["Authorised workshop tester"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer"]
        SWC1["InjTiming_SW ASIL D"]
        SWC2["RailPress_SW ASIL D"]
        SWC3["InjectorDiag_SW ASIL D B"]
        SWC4["FuelCut_SW ASIL D"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E Profile 4 and 11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        WDGM["WdgM alive and logical"]
        DEM["Dem and DCM"]
        COM["CAN FD COM and PduR"]
        HSM["HSM secure boot and keys"]
    end
    subgraph HW["Hardware"]
        VRS["Crank cam VRS inputs"]
        CUR["Injector current read-back"]
        CUT["Dual inverted injector cut"]
        WDG["External watchdog"]
    end
    SWC1 --> E2E
    SWC1 --> CUR
    SWC2 --> E2E
    SWC3 --> DEM
    SWC4 --> CUT
    SWC4 --> WDGM
    VRS --> SWC1
    E2E --> COM
    SECOC --> COM
    WDGM --> WDG
    DEM --> COM
    HSM --> SECOC
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_and_injector_variant_ok
    LV_BOOT --> FUEL_CUT_LATCHED : boot_or_signature_fail
    INIT_CHECK --> SYNC_WAIT : rail_and_driver_self_test_ok
    INIT_CHECK --> FUEL_CUT_LATCHED : rail_or_driver_fault
    SYNC_WAIT --> INJECT_ACTIVE : crank_cam_sync_and_fuel_request
    SYNC_WAIT --> FUEL_CUT_LATCHED : sync_timeout
    INJECT_ACTIVE --> RAIL_LIMIT : rail_pressure_deviation
    RAIL_LIMIT --> INJECT_ACTIVE : rail_recovered
    INJECT_ACTIVE --> FUEL_CUT_LATCHED : stuck_injector_or_overpressure
    INJECT_ACTIVE --> FUEL_CUT_LATCHED : crash_cut_or_torque_zero
    RAIL_LIMIT --> FUEL_CUT_LATCHED : rail_hard_limit_breach
    FUEL_CUT_LATCHED --> INIT_CHECK : fault_cleared_and_rail_depressurised
    FUEL_CUT_LATCHED --> [*]
```

**Trace:** `REQ-PT-FIC-SAF-001`, `REQ-PT-FIC-SAF-002`, `REQ-PT-FIC-IF-001`, `UC-FIC-01`..`UC-FIC-06`.

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies block architecture, decision flowchart with explicit fail-safe branch, interaction sequence, state/timing view, interface/calibration/failure/DTC contract, and `**Implements**:` / `**Status**: Approved` directives.

### 6.1 `SWC-PT-FIC-TIMING` — `InjTiming_SW` — Crank-Synchronous Injection Scheduling

**ASIL:** D *(illustrative)* · **Responsibility:** compute crank-angle-synchronised start-of-injection and pulse width per cylinder from fuel quantity request, rail pressure and speed/load; schedule peak-and-hold driver events with bounded pulse-width clamping. · **Partition:** ASIL-D 1 ms *(illustrative)* crank-synchronous task.

#### Block architecture

```mermaid
flowchart LR
    subgraph IN["Inputs"]
        CRANK["Crank cam angle and speed"]
        QREQ["Fuel quantity request"]
        RAIL["Rail pressure feedback"]
    end
    subgraph CALC["Injection calculation"]
        SOI["Start of injection"]
        PW["Pulse width solver"]
        CLAMP["Min max pulse width clamp"]
    end
    subgraph OUT["Outputs"]
        EV["Per cylinder injector events"]
        PUB["PT_FIC_InjDuration"]
    end
    CRANK --> SOI
    QREQ --> PW
    RAIL --> PW
    SOI --> CLAMP
    PW --> CLAMP
    CLAMP --> EV
    CLAMP --> PUB
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["InjSched_Run 1 ms crank sync"] --> SYNC["Crank cam synchronisation valid"]
    SYNC -->|no| SAFE["Request FuelCut_SW all injectors disabled"]
    SYNC -->|yes| E2E["Fuel request and rail E2E valid"]
    E2E -->|no| SAFE
    E2E -->|yes| PW["Compute SOI and pulse width within injector limits"]
    PW --> CLAMP["Pulse width clamped and rail feasible"]
    CLAMP -->|no| DERATE["Cap quantity and report rail fault"]
    CLAMP -->|yes| CMD["Schedule peak and hold injector event"]
    DERATE --> PUB["Publish PT_FIC_InjDuration"]
    CMD --> PUB
    SAFE --> DEM["Report P0300 or U0100 and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ECM as "ECU PT ECM or PCM"
    participant TIM as "InjTiming_SW"
    participant VRS as "Crank cam VRS"
    participant DRV as "Injector peak and hold driver"
    participant CUT as "FuelCut_SW"
    ECM->>TIM: "Fuel quantity request with E2E Profile 4"
    VRS->>TIM: "Crank angle and engine speed"
    alt sync loss or E2E fail
        TIM->>CUT: "Request all injector disable"
        TIM->>DEM: "P0300 or U0100 and freeze frame"
    else valid injection
        TIM->>DRV: "SOI and peak hold pulse width"
        DRV-->>TIM: "Injector current profile feedback"
        TIM->>ECM: "PT_FIC_InjDuration status"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> WAIT_SYNC
    WAIT_SYNC --> ARMED : crank_cam_ratio_plausible
    WAIT_SYNC --> CUT_REQ : sync_timeout
    ARMED --> PEAK_PHASE : cylinder_event_due
    PEAK_PHASE --> HOLD_PHASE : peak_current_reached
    HOLD_PHASE --> ARMED : hold_current_terminated
    PEAK_PHASE --> CUT_REQ : current_profile_fault
    HOLD_PHASE --> CUT_REQ : stuck_injector_detected
    CUT_REQ --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Crank/cam angle and speed, fuel quantity request, rail pressure, injector voltage, E2E status |
| Outputs | Per-cylinder SOI and peak-and-hold pulse commands, `PT_FIC_InjDuration`, rail-feasibility flag |
| Scheduling | 1 ms *(illustrative)* crank-synchronous with <= 1 deg crank resolution *(assumption)*; WCET 0.6 ms *(assumption)* |
| Calibration | Injection timing map, rail-pressure compensation, min/max pulse widths, peak/hold current thresholds — all *(illustrative)* |
| Failure modes | Crank tooth loss, cam/crank correlation error, rail pressure collapse, pulse-width saturation, injector driver over-temperature |
| DTC / UDS | `P0300` Random/Multiple Cylinder Misfire, `P0191` Rail Pressure Performance, `U0100`; DID `0xF40B` |

**Implements:** `SWE1-FIC-001`, `REQ-PT-FIC-FUN-001`, `REQ-PT-FIC-IF-002`. **Status**: Approved *(pending calibration sign-off)*.

### 6.2 `SWC-PT-FIC-RAIL` — `RailPress_SW` — High-Pressure Rail Regulation

**ASIL:** D *(illustrative)* · **Responsibility:** close the high-pressure rail loop by commanding pump metering with feed-forward and over/underpressure supervision; initiate safe default on rail sensor or actuator fault. · **Partition:** ASIL-D 10 ms *(illustrative)* task.

#### Block architecture

```mermaid
flowchart LR
    subgraph SENS["Rail sensing"]
        TGT["Rail target"]
        PSENS["Rail pressure sensor"]
        TEMP["Fuel temperature"]
    end
    subgraph CTL["Regulation"]
        FF["Flow feed forward"]
        PI["Metering PI controller"]
        LIMIT["Overpressure hard limit"]
    end
    subgraph OUT["Actuation"]
        METER["High pressure pump metering"]
        FAULT["Rail fault and cut request"]
    end
    TGT --> PI
    PSENS --> PI
    TEMP --> FF --> PI
    PI --> LIMIT --> METER
    PSENS --> LIMIT
    LIMIT --> FAULT
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["RailCtrl_Run 10 ms"] --> SENS["Rail sensor range and rate valid"]
    SENS -->|no| SAFE["Metering safe default and request injector cut"]
    SENS -->|yes| HARD["Rail pressure below hard overpressure limit"]
    HARD -->|no| SAFE
    HARD -->|yes| LOW["Rail pressure above minimum injection limit"]
    LOW -->|no| ABORT["Inhibit injection and request cut"]
    LOW -->|yes| CTRL["Compute metering command with anti windup"]
    CTRL --> OUT["Apply metering duty and publish rail status"]
    ABORT --> DEM["Report P0087 or P0088"]
    SAFE --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TIM as "InjTiming_SW"
    participant RAIL as "RailPress_SW"
    participant PUMP as "High pressure pump metering unit"
    participant SENS as "Rail pressure sensor"
    participant CUT as "FuelCut_SW"
    SENS->>RAIL: "Rail pressure and fuel temperature"
    TIM->>RAIL: "Required rail setpoint and injection flow estimate"
    alt rail overpressure or sensor invalid
        RAIL->>PUMP: "Metering to safe default"
        RAIL->>CUT: "Request all injector disable"
        RAIL->>DEM: "P0088 or P0190 and freeze frame"
    else rail in envelope
        RAIL->>PUMP: "Closed loop metering duty"
        PUMP-->>RAIL: "Pressure response"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> RAIL_BUILD
    RAIL_BUILD --> REGULATING : pressure_within_target_band
    RAIL_BUILD --> OVERPRESSURE : hard_limit_exceeded
    REGULATING --> UNDERPRESSURE : pressure_below_min_limit
    REGULATING --> OVERPRESSURE : pressure_above_hard_limit
    UNDERPRESSURE --> REGULATING : pressure_recovered
    OVERPRESSURE --> SAFE_DEFAULT : metering_and_cut_requested
    SAFE_DEFAULT --> RAIL_BUILD : service_reset_and_rail_depressurised
```

| Aspect | Specification |
|---|---|
| Inputs | Rail pressure sensor, fuel temperature, rail target, injection flow estimate, sensor validity |
| Outputs | Pump metering command, rail status, `P0087`/`P0088`/`P0190`/`P0191` Dem events, cut request |
| Scheduling | 10 ms *(illustrative)* ASIL-D cyclic; sensor age timeout 20 ms *(illustrative)*; WCET 1 ms *(assumption)* |
| Calibration | Rail target map, feed-forward flow table, PI gains, hard overpressure/underpressure limits, fuel-density correction — all *(illustrative)* |
| Failure modes | Rail sensor stuck-at, metering valve stuck, high-pressure leak, fuel aeration, cavitation, overpressure relief valve open |
| DTC / UDS | `P0087` Fuel Rail/System Pressure Too Low, `P0088` Fuel Rail/System Pressure Too High, `P0190` Rail Pressure Sensor Circuit, `P0191` Rail Pressure Performance |

**Implements:** `SWE1-FIC-001`, `REQ-PT-FIC-FUN-002`, `REQ-PT-FIC-SAF-001`. **Status**: Approved *(pending calibration sign-off)*.

### 6.3 `SWC-PT-FIC-DIAG` — `InjectorDiag_SW` — Injector Electrical Diagnostics and OBD Mirror

**ASIL:** D for stuck-injector detection, ASIL-B/QM for OBD mirror *(illustrative decomposition)* · **Responsibility:** monitor per-cylinder current profiles, detect open/short and stuck-open injectors, debounce faults and mirror fuel-system DTC/readiness to `ECU-PT-ECM`/`ECU-PT-PCM`. · **Partition:** ASIL-D/QM separated diagnostic task.

#### Block architecture

```mermaid
flowchart LR
    subgraph OBS["Per cylinder observables"]
        CMD["Commanded pulse"]
        CUR["Measured current"]
        RAIL["Rail decay"]
    end
    subgraph DIAG["Monitors"]
        ELEC["Open and short check"]
        DECAY["Current decay and stuck check"]
        MIL["OBD mirror builder"]
    end
    subgraph OUT["Outputs"]
        DEM["Dem and freeze frame"]
        SAFE["Fuel cut escalation"]
        PCM["Mirror to ECM or PCM"]
    end
    CMD --> ELEC
    CUR --> ELEC
    CUR --> DECAY
    RAIL --> DECAY
    ELEC --> DEM
    DECAY --> SAFE
    DECAY --> DEM
    DEM --> MIL --> PCM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["InjCurrentDiag_Run 5 ms"] --> CMD["Injector event completed and current sampled"]
    CMD --> ELEC["Peak and hold current within cylinder band"]
    ELEC -->|no| SAFE["Request FuelCut_SW disable affected bank"]
    ELEC -->|yes| DECAY["Current decayed to zero before next event"]
    DECAY -->|no| STUCK["Stuck injector debounce"]
    STUCK --> LIMIT["Debounce exceeded"]
    LIMIT -->|yes| SAFE
    LIMIT -->|no| OK["Clear cylinder debounce"]
    DECAY -->|yes| OK
    SAFE --> DEM["Report P020x and mirror to ECM or PCM"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant DRV as "Injector driver and current sense"
    participant DIAG as "InjectorDiag_SW"
    participant CUT as "FuelCut_SW"
    participant ECM as "ECU PT ECM or PCM"
    participant DEM as "Dem and DCM"
    DRV->>DIAG: "Per cylinder peak hold and decay current"
    alt open short or stuck injector
        DIAG->>CUT: "Disable injector bank"
        DIAG->>DEM: "P020x or P1A61 and freeze frame"
        DIAG->>ECM: "Fuel DTC and readiness mirror"
    else current profile valid
        DIAG->>DIAG: "Update injector trim adaptation"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> MONITOR
    MONITOR --> ELEC_SUSPECT : current_out_of_band
    ELEC_SUSPECT --> FAULT_LATCHED : debounce_exceeded
    MONITOR --> STUCK_SUSPECT : decay_incomplete
    STUCK_SUSPECT --> MONITOR : decay_recovered
    STUCK_SUSPECT --> FAULT_LATCHED : debounce_exceeded
    FAULT_LATCHED --> MONITOR : service_reset_and_injector_ok
```

| Aspect | Specification |
|---|---|
| Inputs | Commanded pulse width/timing, per-cylinder peak/hold/decay current, rail pressure, injector voltage, E2E status |
| Outputs | Injector cut escalation, `P0201`..`P0204`/`P1A61` Dem events, DTC and readiness mirror to `ECU-PT-ECM`/`ECU-PT-PCM`, RID `0x0303` result |
| Scheduling | 5 ms *(illustrative)* diagnostic polling; event-driven current sampling; WCET 1.2 ms *(assumption)* |
| Calibration | Peak/hold current bands, decay time threshold, stuck-injector debounce, OBD fault thresholds — all *(illustrative)* per UN R154 Annex C5 |
| Failure modes | Injector coil short/open, driver MOSFET stuck-on, current-sense offset, injector coking, false misfire classification |
| DTC / UDS | `P0300` Misfire, `P0201`..`P0204` Injector Circuit, `P1A61` Dual-invert enable mismatch *(illustrative)*; RID `0x0303` in `SERVICE` only |

**Implements:** `SWE1-FIC-001`, `REQ-PT-FIC-FUN-003`, `REQ-PT-FIC-DIA-004`. **Status**: Approved *(pending calibration sign-off)*.

### 6.4 `SWC-PT-FIC-CUT` — `FuelCut_SW` — Independent Dual-Inverted Fuel-Cut Supervisor

**ASIL:** D *(illustrative)* · **Responsibility:** independently command all injector enables low via dual-inverted storage on crash/rollover, rail overpressure, stuck injector, ASIL-D torque-zero or bus loss; verify enable read-back and latch cut until service reset. · **Partition:** ASIL-D 2 ms *(illustrative)* monitor with hardware cut path.

#### Block architecture

```mermaid
flowchart LR
    subgraph TRIG["Independent triggers"]
        CRASH["Hardwired dual crash cut"]
        SAFETY["ASIL D torque zero"]
        RAIL["Rail overpressure"]
        STUCK["Stuck injector"]
        BUS["E2E and SecOC loss"]
    end
    subgraph SUP["Cut supervisor"]
        ARB["Cut priority latch"]
        DUAL["Dual inverted enable words"]
        RDBK["Independent read back"]
    end
    subgraph OUT["Outputs"]
        DIS["All injector drivers disabled"]
        SAFE["Metering and pump safe default"]
        NOTIFY["Fuel cut confirmation"]
    end
    CRASH --> ARB
    SAFETY --> ARB
    RAIL --> ARB
    STUCK --> ARB
    BUS --> ARB
    ARB --> DUAL --> RDBK --> DIS
    DUAL --> SAFE
    RDBK --> NOTIFY
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["FuelCut_Run 2 ms"] --> HW["Hardware crash cut or ASIL D request active"]
    HW -->|yes| LATCH["Latch dual inverted cut words low"]
    HW -->|no| E2E["CAN FD E2E and SecOC fresh"]
    E2E -->|no| LATCH
    E2E -->|yes| INT["Injector diag and rail cut requests clear"]
    INT -->|no| LATCH
    INT -->|yes| VERIFY["Enable read-back matches benign words"]
    VERIFY -->|no| LATCH
    VERIFY -->|yes| ENABLE["Permit injection enables"]
    LATCH --> RDBK["Read-back confirms all injectors disabled"]
    RDBK -->|no| ESC["Escalate external hardware cut and Dem event"]
    RDBK -->|yes| CONF["Broadcast fuel cut confirmation"]
    ESC --> DEM["Report P1A61 and propulsion unavailable"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant CRASH as "ECU CH CRASH and hardwired cut"
    participant CUT as "FuelCut_SW"
    participant DRV as "Injector driver hardware"
    participant RAIL as "RailPress_SW"
    participant ECM as "ECU PT ECM or PCM"
    participant DEM as "Dem and DCM"
    CRASH->>CUT: "Dual channel hardwired cut request"
    CUT->>DRV: "Dual inverted injector enables low"
    CUT->>RAIL: "Metering and pump safe default"
    DRV-->>CUT: "Independent enable read-back"
    alt read-back mismatch
        CUT->>DEM: "P1A61 cut path fault and freeze frame"
        CUT->>ECM: "Propulsion unavailable and latched cut"
    else cut verified
        CUT->>ECM: "Fuel cut confirmation with E2E"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> CUT_LATCHED
    CUT_LATCHED --> CHECK_COND : boot_self_test_ok_and_no_cut_request
    CHECK_COND --> INJECT_ENABLE : dual_readback_matches_and_all_inputs_ok
    INJECT_ENABLE --> CUT_LATCHED : crash_or_rail_or_stuck_or_bus_fault
    CHECK_COND --> CUT_LATCHED : readback_mismatch
    CUT_LATCHED --> CUT_LATCHED : cut_request_active
```

| Aspect | Specification |
|---|---|
| Inputs | Hardwired dual crash/rollover cut, ASIL-D torque-zero request, rail overpressure, stuck-injector flag, E2E/SecOC status, independent enable read-back |
| Outputs | Dual-inverted injector enable words (`Enable_A`, inverted `Enable_B`), rail/pump safe default, `FuelCut_Confirmed`, `PropulsionUnavailable_Flag`, cut DTCs |
| Scheduling | 2 ms *(illustrative)* ASIL-D cyclic plus hardware interrupt for crash cut within 10 ms *(illustrative)*; WCET 0.8 ms *(assumption)* |
| Calibration | Cut verification debounce, service-reset conditions, rail de-pressurisation threshold — all *(illustrative)* |
| Failure modes | Dual-enable stuck-at, read-back ADC fault, crash-cut bypass, latent cut latch, correlated bus and supply failure |
| DTC / UDS | `P1A61` Dual-invert enable mismatch *(illustrative)*, `P0088` rail overpressure follow-on, `U0100`; freeze frame with cut words and rail pressure |

**MISRA C:2025 / CERT C oriented snippet (dual-inverted fuel-cut enable with bounded read-back):**

```c
#include <stdint.h>
#include "FuelCut_SW.h"

#define FIC_ENABLE_A_OK   (0xA5U)
#define FIC_ENABLE_B_OK   (0x5AU)
#define FIC_CUT_A         (0x00U)
#define FIC_CUT_B         (0xFFU)

static uint8_t s_cut_latched = 1U; /* Fail closed at reset. */

void FuelCut_Run(const FicCutIn_T *in, FicCutOut_T *out)
{
    uint8_t request_cut;

    if ((in == NULL) || (out == NULL)) {
        return;
    }

    request_cut = (in->hard_crash_cut != 0U) ||
                  (in->torque_zero_req != 0U) ||
                  (in->rail_overpressure != 0U) ||
                  (in->stuck_injector != 0U) ||
                  (in->e2e_status != E2E_OK) ||
                  (in->readback_mismatch != 0U) ? 1U : 0U;

    if (request_cut != 0U) {
        s_cut_latched = 1U;
    } else if (in->service_reset_ok != 0U) {
        s_cut_latched = 0U;
    } else {
        /* Keep previous latched state. */
    }

    if (s_cut_latched != 0U) {
        out->enable_a = FIC_CUT_A;
        out->enable_b = FIC_CUT_B;
        out->cut_confirmed = 1U;
    } else {
        out->enable_a = FIC_ENABLE_A_OK;
        out->enable_b = FIC_ENABLE_B_OK;
        out->cut_confirmed = 0U;
    }
}
```

**Implements:** `SWE1-FIC-001`, `SWE4-FIC-001`, `REQ-PT-FIC-SAF-002`, `REQ-PT-FIC-SAF-004`. **Status**: Approved *(pending calibration sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0300` | Random/multiple cylinder misfire *(mirrored)* | `InjTiming_SW`, `InjectorDiag_SW` | Injector cut on severe misfire; MIL by PCM | `0x19`, mirror to PCM |
| `P0190` / `P0191` | Fuel rail pressure sensor circuit / performance | `RailPress_SW` | Metering safe default, torque cap | `0x19`, `0x22` DID `0xF40B` |
| `P0087` / `P0088` | Rail pressure too low / too high | `RailPress_SW` | Injector disable on hard limits | `0x19`, freeze frame |
| `P0201`..`P0204` | Injector circuit open/short per cylinder | `InjectorDiag_SW` | Affected bank disabled, cut escalation | `0x19`, RID `0x0303` in `SERVICE` |
| `P1A61` | Dual-inverted cut enable read-back mismatch *(illustrative)* | `FuelCut_SW` | Hard cut latched, propulsion unavailable | `0x19`, freeze frame |
| `U0100` | Lost communication with `ECU-PT-ECM`/`ECU-PT-PCM`/`VCU` | `InjTiming_SW`, `FuelCut_SW` | Latched fuel cut on timeout | `0x19`, `0x14` |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **Standalone `FIC` contradicts series passenger-car integration.** Production engine-management SBCs integrate buck/boost pre-regulation, tracking 5 V/3.3 V rails, CAN FD wake-up, VRS crank/cam interfaces, injector/ignition pre-drivers and watchdog in one AEC-Q100 package; a production 12-cylinder gasoline ECU quotes 8 peak-and-hold injection stages, 6.5–18 V operating range, ~10 W at 14 V without loads, and XCP/CCP calibration. An 8-cylinder diesel ECU quotes ~5 W without loads and ~140 W with loads at 14 V, 187 pins and IP67 *([L9788](https://www.mouser.com/datasheet/2/389/l9788-2956170.pdf), [L9758](https://www.st.com/resource/en/datasheet/l9758.pdf), [Bosch Motorsport manuals](https://www.bosch-motorsport.com/media/downloads/ecu_ms_5-2_en.pdf), [catalogue](https://www.bosch-motorsport.com/media/downloads/catalogs/printkatalog_2020.pdf), accessed 2026-12-26)*. Web-evidence gap G-02 therefore restricts `ECU-PT-FIC` to motorsport, aftermarket or redundant safety fuel-cut variants and `REQ-PT-FIC-CFG-003` enforces mutual exclusivity with `ECM`/`PCM`.
2. **Regulatory OBD ownership stays with the homologated emissions controller.** [UN R154 [2026/1130] Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) §3.3.3.4(b) lists the fuel system, §3.3.4(c) requires monitoring of electronic fuel-injection fuel quantity and timing actuators for circuit continuity and total functional failure, §3.6.1 requires pending/confirmed fault codes and readiness status, and §3.10.3 defines the emission control system around the electronic engine management controller. `InjectorDiag_SW` mirrors results to `ECU-PT-ECM`/`ECU-PT-PCM` rather than owning the MIL. UN R180 Annex 5 EEEDWS warnings and inducement ([Supplement 1 ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf)) are owned exclusively by the homologated emissions controller; `ECU-PT-FIC` provides injector/fuel-quantity monitoring evidence only.
3. **Goal-derived ASIL and decomposition.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) assigns ASIL to safety goals and [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) governs decomposition and dependent failures. The catalogue `ASIL-D` for `ECU-PT-FIC` is *(illustrative)* pending OEM HARA on excess fuel delivery and crash-cut latency.
4. **E2E and SecOC are profile-selected, optional mechanisms.** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) defines Profile 4 and Profile 11 with E2E CRC distinct from the CAN FD link CRC; [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) specifies PDU MAC and freshness. `REQ-PT-FIC-SEC-002` binds them to specific safety PDUs, avoiding reliance on link CRC alone (web-evidence G-13).
5. **UDS `0x27` and `0x29` are distinct in ISO 14229-1:2026.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) §9.4 SecurityAccess and §9.6 Authentication (APCE/ACR) are retained as separate services; `REQ-PT-FIC-SEC-003` maps seed-and-key routine protection and optional PKI authentication accordingly.
6. **Contradictions and open calibration ledger.** The catalogue lists `ECU-PT-FIC` as `USER-07` / `EDGE-LOCAL` / `AURIX TC3x` / `CAN FD, injector drivers` / `ASIL-D` / `EDGE`, consistent with `G1`/`G5`, but does not allocate: (a) a homologated OBD/MIL ownership split with `ECM`/`PCM`; (b) crash/rollover hardwired cut interface ownership between `ECU-CH-CRASH` and `ECU-SY-SAFE`; (c) injector driver thermal and current-sense redundancy; (d) variant-exclusivity enforcement against `ECM`/`PCM`. Open calibration items requiring signed OEM/injector-supplier data: injection timing and pulse-width maps, peak/hold current profiles, rail target/hard-limit pressures, PI gains, injector compensation trims, stuck-injector and OBD debounce, 20 ms vs 10 ms cut FTTI split, cold-crank hold-up capacitance and standby/quiescent current — all *(illustrative)* before production `**Status**: Approved` sign-off.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
3. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
4. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
5. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
6. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
7. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
8. UNECE, UN Regulation No. 154 [2026/1130], §3.10.3 and Annex C5 — https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf (accessed 2026-12-26)
9. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
10. UNECE, UN R156 software updates and SUMS — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
11. STMicroelectronics, L9788 Multifunction IC for automotive engine management system — https://www.mouser.com/datasheet/2/389/l9788-2956170.pdf (accessed 2026-12-26)
12. STMicroelectronics, L9758 Automotive multiple supply for engine control — https://www.st.com/resource/en/datasheet/l9758.pdf (accessed 2026-12-26)
13. Bosch Motorsport, ECU MS 5.2 Manual — https://www.bosch-motorsport.com/media/downloads/ecu_ms_5-2_en.pdf (accessed 2026-12-26)
14. Bosch Motorsport, Printkatalog 2020 (MS 15.1/15.2 diesel ECU envelopes) — https://www.bosch-motorsport.com/media/downloads/catalogs/printkatalog_2020.pdf (accessed 2026-12-26)

