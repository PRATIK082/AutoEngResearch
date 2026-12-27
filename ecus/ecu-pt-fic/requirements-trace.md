# ECU-PT-FIC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fic.md).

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
