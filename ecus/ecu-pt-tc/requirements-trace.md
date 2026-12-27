# ECU-PT-TC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tc.md).

## 3. Mandatory Requirement Types (8 Groups, 28 Rows)

All numeric thresholds without a cited standard clause are *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TC-FUN-001` | `SWE.1` | `ECU-PT-TC` shall regulate wastegate or VNT vane position to track the boost target received from `ECU-PT-ECM`/`ECU-PT-PCM` using position and boost-pressure feedback | Closed-loop boost meets torque and emissions targets | ASIL-B *(illustrative)* / P0 | `REQ-PT-FUN-007`; `ECU-PT-TC`; `ECU-PT-ECM` | `UTP-TC-001`, `ITP-TC-001` | `UC-TC-01` |
| `REQ-PT-TC-FUN-002` | `SWE.1` | `ECU-PT-TC` shall publish actual vane/wastegate position, boost pressure and compressor speed with frame counter and E2E protection | Homologated ECU requires boost feedback for OBD and torque derate | ASIL-B *(illustrative)* / P1 | `REQ-PT-IF-005`; `ECU-PT-TC`; `ECU-PT-ECM` | `ITP-TC-001`, `UTP-TC-002` | `UC-TC-01`, `UC-TC-04` |
| `REQ-PT-TC-FUN-003` | `SWE.1` | `ECU-PT-TC` shall detect actuator open/short, stall and position feedback deviation and report standardised DTCs with freeze frame | Field diagnosability and OBD mirror | ASIL-B *(illustrative)* / P1 | `REQ-PT-DIA-004`; `ECU-PT-TC`; `ECU-SY-DCM` | `ITP-TC-002`, `UTP-TC-003` | `UC-TC-03` |
| `REQ-PT-TC-FUN-004` | `SYS.2` | `ECU-PT-TC` shall hand MIL and IUPR decision authority to `ECU-PT-ECM`/`ECU-PT-PCM` and shall not assert torque reduction directly | UN R154 §3.10.3 OBD ownership; G2 boundary | QM / P0 | `REQ-PT-DIA-004`; `REQ-PT-SAF-007`; `ECU-PT-TC` | `ATP-TC-003`, `ITP-TC-002` | `UC-TC-04` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TC-PERF-001` | `SYS.2` | Boost/position closed loop shall execute every 20 ms *(illustrative)* with LIN/CAN FD actuator command cycle 20–100 ms *(illustrative)* | Zonal auxiliary response window 50–300 ms *(illustrative)* | ASIL-B *(illustrative)* / P0 | `REQ-PT-PERF-005`; `ECU-PT-TC`; `ZCU-FR` | `STP-TC-001`, `ITP-TC-001` | `UC-TC-01` |
| `REQ-PT-TC-PERF-002` | `SYS.2` | Overboost or compressor overspeed shall drive the passive-safe actuator output within 200 ms FTTI *(illustrative)* including sensor debounce and LIN transport | Protects turbocharger mechanics without entering ASIL-D torque FTTI | ASIL-B *(illustrative)* / P0 | `REQ-PT-PERF-005`; `ECU-PT-TC` | `STP-TC-002`, `ATP-TC-002` | `UC-TC-02` |
| `REQ-PT-TC-PERF-003` | `SWE.2` | `ZCU_Heartbeat` shall be supervised with 100 ms *(illustrative)* timeout; on timeout the actuator driver shall de-energise to passive-safe | Prevents runaway actuator on ZCU partition failure | ASIL-B *(illustrative)* / P0 | `REQ-PT-IF-005`; `ECU-PT-TC`; `ZCU-FR` | `ITP-TC-002` | `UC-TC-03` |
| `REQ-PT-TC-PERF-004` | `SYS.2` | `TC_WastegatePos` status shall cycle at 20 ms *(illustrative)* on CAN FD with 100 ms *(illustrative)* timeout at `ECU-PT-ECM`/`ECU-PT-PCM` | Bounds staleness of boost feedback in OBD and derate logic | ASIL-B *(illustrative)* / P1 | `REQ-PT-IF-005`; `ECU-PT-TC`; `ECU-PT-ECM` | `STP-TC-001`, `ITP-TC-001` | `UC-TC-01`, `UC-TC-04` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TC-SAF-001` | `SYS.1` | Safety Goal `SG-PT-TC-001`: boost pressure and compressor speed shall not exceed the mechanical envelope of the turbocharger and intake system | ISO 26262-3 HARA for overboost and overspeed; ASIL goal-derived *(illustrative)* | ASIL-B *(illustrative)* / P0 | `REQ-PT-ENV-002`; `ECU-PT-TC`; `ECU-PT-ECM` | `ATP-TC-002`, `STP-TC-002` | `UC-TC-02` |
| `REQ-PT-TC-SAF-002` | `SYS.2` | TSR `TSR-PT-TC-01`: on loss of ZCU heartbeat, LIN checksum failure or actuator stall, output shall de-energise to passive-safe (wastegate open / VNT open) and notify `ECU-PT-ECM`/`ECU-PT-PCM` for torque derate | Passive-safe mechanical default prevents overboost without software authority | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-007`; `ECU-PT-TC`; `ZCU-FR` | `STP-TC-002`, `ITP-TC-002` | `UC-TC-03` |
| `REQ-PT-TC-SAF-003` | `SWE.1` | SSR `SSR-PT-TC-01`: boost pressure, vane position, compressor speed and ZCU heartbeat shall pass range, rate, checksum/counter and timeout checks before use | AUTOSAR LIN/CAN FD E2E and freshness validation | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-TC` | `UTP-TC-001`, `ITP-TC-002` | `UC-TC-01`, `UC-TC-03` |
| `REQ-PT-TC-SAF-004` | `SYS.2` | Freedom from interference shall isolate ASIL-B boost control from QM zonal body I/O; no ZCU-hosted function may issue a propulsion torque command | Web-evidence G-03 and D1 `G2` boundary | ASIL-B / QM *(illustrative)* / P0 | `REQ-PT-SAF-007`; `ECU-PT-TC`; `ZCU-FR` | `STP-TC-003`, `ITP-TC-003` | `UC-TC-03` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TC-SEC-001` | `SYS.2` | TC partition shall perform authenticated secure boot with HSM-backed keys and reject unsigned boost/actuator calibration | UN R156 SUMS and ISO/SAE 21434 supply-chain integrity | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-TC`; `ZCU-FR` | `STP-TC-004`, `ITP-TC-003` | `UC-TC-05` |
| `REQ-PT-TC-SEC-002` | `SWE.2` | CAN FD boost target/status frames crossing zone gateways shall carry SecOC MAC and freshness; LIN frames shall use checksum plus rolling counter | Prevents spoofed boost targets or actuator commands (web-evidence G-13) | SEC P1 | `REQ-PT-SEC-002`; `ECU-PT-TC` | `ITP-TC-003` | `UC-TC-03` |
| `REQ-PT-TC-SEC-003` | `SWE.1` | Diagnostic write (`0x2E`) and routine (`0x31`) services shall require `0x27` SecurityAccess; where PKI-equipped, `0x29` Authentication per ISO 14229-1:2026 with security-event logging | Distinguishes seed-and-key from certificate/challenge authentication | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-TC` | `ITP-TC-003`, `UTP-TC-003` | `UC-TC-05` |
| `REQ-PT-TC-SEC-004` | `SYS.2` | Calibration shall not be flashable in `READY`; failed signature or A/B activation shall roll back to last known-good slot with anti-rollback counter | UN R156 safe state and rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-TC` | `STP-TC-004`, `ITP-TC-003` | `UC-TC-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TC-DIA-001` | `SWE.1` | TC shall implement UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x3E` over DoIP/CAN FD via `ECU-NW-DIAG` and `ZCU-FR` per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-26 | Standard workshop and end-of-line access | QM / P0 | `REQ-PT-DIA-001`; `ECU-PT-TC` | `ITP-TC-003` | `UC-TC-05` |
| `REQ-PT-TC-DIA-002` | `SWE.1` | TC shall expose DID `0xF190` VIN, `0xF195` ECU serial, `0xF18C` boot SW ID and `0xF40F` vane position, boost pressure and compressor speed *(illustrative DID allocation)* | Traceable calibration and actuator readout | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-TC` | `ITP-TC-003` | `UC-TC-05` |
| `REQ-PT-TC-DIA-003` | `SWE.1` | RoutineIdentifier `0x0307` wastegate/VNT sweep shall execute only in `SERVICE` with engine stopped and exhaust cooled *(illustrative RID allocation)* | Prevents live hot-side actuation during workshop sweep | ASIL-B interlock / P0 | `REQ-PT-DIA-003`; `ECU-PT-TC` | `ITP-TC-003`, `STP-TC-002` | `UC-TC-05` |
| `REQ-PT-TC-DIA-004` | `SYS.2` | DTCs `P0299`, `P0234`, `P0243`, `P2563`, `P1A51` and `U0100` shall be mirrored to `ECU-PT-ECM`/`ECU-PT-PCM` with freeze frame; MIL and IUPR remain owned by the homologated emissions ECU | UN R154 Annex C5 §3.3.4(d) boost/inlet manifold pressure monitoring | QM / ASIL-B *(illustrative)* / P0 | `REQ-PT-DIA-004`; `ECU-PT-TC`; `ECU-PT-ECM` | `ATP-TC-003`, `ITP-TC-003` | `UC-TC-04` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TC-CFG-001` | `DOM` / `SYS.1` | `VAR-CVAN-001` and `VAR-PSUV-001` shall activate TC with diesel/VNT or gasoline/wastegate calibration; `VAR-CEV-001` shall disable TC by signed variant data | Variant-specific forced-induction hardware | ASIL-B *(illustrative)* / P0 | `REQ-PT-CFG-003`; `ECU-PT-TC` | `ATP-TC-003`, `STP-TC-003` | `UC-TC-01` |
| `REQ-PT-TC-CFG-002` | `SYS.2` | Signed configuration shall bind actuator type (pneumatic wastegate / electronic wastegate / VNT), linkage polarity, vane end-stops and compressor map at secure boot | Prevents reversed or out-of-range actuator commands | ASIL-B *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-TC` | `STP-TC-003`, `ITP-TC-003` | `UC-TC-01`, `UC-TC-05` |
| `REQ-PT-TC-CFG-003` | `SYS.2` | Zonal partition resource allocation shall guarantee ASIL-B boost tasks a bounded CPU/LIN scheduling window against QM `ZCU-FR` body I/O | FFI between zonal ASIL-B and QM workloads | ASIL-B / QM *(illustrative)* / P0 | `REQ-PT-SAF-007`; `ECU-PT-TC`; `ZCU-FR` | `STP-TC-003` | `UC-TC-03` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TC-IF-001` | `SWE.2` | `TC_WastegatePos` shall carry vane/wastegate position in percent, boost pressure in kPa and compressor speed in rpm, little-endian, E2E Profile 4 on CAN FD with CRC and live counter *(illustrative layout)* | Deterministic boost state sharing with homologated ECU | ASIL-B *(illustrative)* / P0 | `REQ-PT-IF-005`; `ECU-PT-TC`; `ECU-PT-ECM` | `ITP-TC-001`, `UTP-TC-001` | `UC-TC-01` |
| `REQ-PT-TC-IF-002` | `SWE.2` | LIN 2.2A actuator command/response shall include LIN checksum, frame counter and position/current read-back with 20–100 ms *(illustrative)* cycle | Detects stalled actuators and wiring opens | ASIL-B *(illustrative)* / P0 | `REQ-PT-IF-005`; `ECU-PT-TC`; `ZCU-FR` | `ITP-TC-002` | `UC-TC-01`, `UC-TC-03` |
| `REQ-PT-TC-IF-003` | `SWE.2` | `ZCU_Heartbeat` and boost target from `ECU-PT-ECM`/`ECU-PT-PCM` shall use E2E Profile 11 (8-byte CAN) or Profile 4 (CAN FD) with timeout supervision | Prevents actuation on stale zonal or target messages | ASIL-B *(illustrative)* / P0 | `REQ-PT-IF-005`; `ECU-PT-TC`; `ZCU-FR`; `ECU-PT-ECM` | `ITP-TC-002`, `UTP-TC-001` | `UC-TC-03` |
| `REQ-PT-TC-IF-004` | `SYS.2` | Advisory boost pre-control from `HPC-CENTRAL` shall use SOME/IP freshness counter and never write directly to actuator outputs | G2/G3 boundary; no Ethernet in actuator loop | QM / P2 | `REQ-PT-IF-006`; `ECU-PT-TC`; `HPC-CENTRAL` | `ITP-TC-003` | `UC-TC-01` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TC-ENV-001` | `HWE` | `ZCU-FR` hosting and turbo-proximity boost/temperature sensors shall withstand 105 deg C ambient class and exhaust-side thermal cycling *(illustrative)* | Under-hood hot-side soak and vibration | ASIL-B *(illustrative)* / P1 | `REQ-PT-ENV-001`; `ECU-PT-TC`; `ZCU-FR` | `STP-TC-005`, `ATP-TC-003` | `UC-TC-02` |
| `REQ-PT-TC-ENV-002` | `HWE` | TC zonal I/O shall satisfy UN R10 EMC and ISO 7637-2 / ISO 16750-2 transients *(standard scope; levels per OEM)* | Ignition and solenoid switching EMI | QM / P0 | `REQ-PT-ENV-002`; `ECU-PT-TC` | `STP-TC-005` | `UC-TC-01` |
| `REQ-PT-TC-ENV-003` | `HWE` | TC actuator supply shall tolerate `PWR-LV-CRITICAL` cold-crank dip with ZCU hold-up and load shedding, defaulting to passive-safe on undervoltage | Prevents unintended actuator motion during crank | ASIL-B *(illustrative)* / P1 | `REQ-PT-ENV-005`; `ECU-PT-TC`; `ZCU-FR` | `STP-TC-005`, `ITP-TC-002` | `UC-TC-03` |
| `REQ-PT-TC-ENV-004` | `HWE` | Zonal actuator partition shall meet LV 124 electrical environmental classes and quiescent budget coordinated with `ECU-EN-EFUSE` | Fleet parked-energy and robustness | QM / P2 | `REQ-PT-ENV-003`, `REQ-PT-ENV-004`; `ECU-PT-TC` | `STP-TC-005` | `UC-TC-05` |

---
