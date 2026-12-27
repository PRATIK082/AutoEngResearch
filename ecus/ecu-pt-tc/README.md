# ECU-PT-TC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tc.md).

# ECU-PT-TC — Turbocharger Control ECU Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-TC` · **Canonical name:** Turbocharger Control ECU · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `USER-06` — `ZCU-FR` / `S32K3` / `LIN / CAN FD` / `ASIL-B` / `ZCU`
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · [web-evidence/01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) · [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)
**Diagram standard:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`, quoted ASCII labels)
**Date / evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA, actuator-supplier calibration and OBD ownership confirmation *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-TC` is the `ZCU-FR`-hosted ASIL-B *(illustrative pending OEM HARA)* controller for boost pressure actuation: electronic wastegate or variable-nozzle turbine (VNT) vane position, compressor speed limiting, surge/choke avoidance and actuator diagnostics. It commands a LIN 2.2A or CAN FD actuator driver in the front zone, receives boost pressure, compressor speed and turbine inlet temperature inputs, and exchanges boost targets and actual position with the homologated emissions controller `ECU-PT-ECM`/`ECU-PT-PCM`. **It holds no torque authority**: if boost deviates beyond limits, the emissions controller performs torque derate and owns OBD/MIL logic and IUPR counters per UN R154 Annex C5.

**Working concept in one paragraph.** After secure boot and signed variant binding (wastegate vs VNT, actuator type), `ECU-PT-TC` verifies ZCU heartbeat, LIN/CAN FD frame counters, boost/position sensor ranges and actuator current read-back. In `ACTIVE`, a 20 ms *(illustrative)* boost loop closes position and pressure control with feed-forward mapping for exhaust enthalpy; a 50 ms *(illustrative)* protection task enforces compressor overspeed and turbine overtemperature limits and drives the passive-safe default (wastegate spring-open or VNT vanes to open position) on breach or heartbeat loss. Diagnostic state, `P0299`/`P0234`/`P0243` faults and freeze frame are reported to `ECU-PT-ECM`/`ECU-PT-PCM` and `ECU-SY-DCM`; DTC debounce and MIL logic remain with the homologated emissions ECU.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-TC` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV/unintended torque consequence | **Not triggered.** Boost actuator has 50–300 ms *(illustrative)* tolerance and no direct torque authority | Not retained on `EDGE-LOCAL` ASIL-D MCU |
| `G2` | Regional actuator/sensor I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Triggered.** Wastegate/VNT actuator and boost sensor are front-of-vehicle regional I/O | Host on `ZCU-FR` `S32K3` with heartbeat supervision and passive-safe actuator output |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Not triggered** for boost loop; predictive boost pre-control from `HPC-CENTRAL` is advisory only | No Ethernet in the actuator loop |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-ECM`/`ECU-PT-PCM` sets boost target, owns OBD/MIL and torque derate; `ECU-PT-TC` owns local position loop | CAN FD E2E/SecOC target and status exchange; no ZCU torque command |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Partially triggered** for actuator position controller certified on S32K3 | Stable CP R24-11 on `ZCU-FR` with signed calibration partition |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `ZCU-FR` zonal controller partition, driving local LIN/CAN FD actuator electronics | ZCU hosts actuator drivers and LIN slave supervision; OBD monitoring stays in homologated `ECU-PT-ECM`/`ECU-PT-PCM` (web-evidence G-03) |
| SoC class | `S32K3` 32-bit automotive MCU *(illustrative selection from catalogue)* | Lockstep or safety island where ASIL-B partition requires; HSM for secure boot and SecOC |
| Stack | AUTOSAR Classic Platform R24-11, LIN 2.2A actuator link, CAN FD backhaul to `ECU-PT-ECM`/`ECU-PT-PCM` and `ZCU-FR`, E2E Profile 11 on 8-byte CAN / Profile 4 on CAN FD, UDS over gateway ([AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26) | LIN checksum plus frame counter and ZCU heartbeat supervision per `REQ-PT-IF-005` |
| Power / thermal envelope | 9–16 V functional LV range *(illustrative)*; 2–5 W partition draw *(assumption)*; electronics -40..+105 deg C board class, turbine-proximity sensor -40..+150 deg C *(illustrative)* | Under-hood hot-side soak and exhaust vibration; cold-crank dip tolerance via `ZCU-FR` supply |
| Memory / CPU budget | 1–2 MB Flash, 128–256 KB RAM shared ZCU partition *(assumption)*; ASIL-B tasks <= 40 percent partition CPU *(assumption)* | MPU-separated from QM zonal body I/O; static allocation only |
| Safety target | ASIL-B for overboost / compressor overspeed mechanical containment *(illustrative pending OEM HARA)*; QM for comfort boost shaping | Goal-derived ASIL per ISO 26262-3; no ASIL-D torque or propulsion authority granted to `ZCU-FR` |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-TC` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Not fitted (naturally aspirated or BEV); TC SWCs disabled by signed variant data | No active TC SWCs |
| `VAR-PSUV-001` (Premium SUV) | Twin-scroll or VNT turbocharger with electronic wastegate, LIN 2.2A actuator, boost target from hybrid PCM | All 4 SWCs active; fast spool map, anti-surge and compressor speed protection, OBD readiness mirrored to PCM |
| `VAR-CVAN-001` (Commercial van) | Heavy-duty diesel VNT with high exhaust enthalpy, UN R83/R154 boost monitoring and UN R180 OBM time-resolved data | All 4 SWCs active; conservative VNT thermal protection, extended actuator diagnostics, IUPR/OBM mirror to PCM |

**Trace:** `REQ-PT-CFG-003`, `REQ-PT-DIA-004`, `UC-PT-10`, `UC-PT-12`.

---

## 2. Use-Case Catalogue (`UC-TC-01..05`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-TC-01` Boost pressure closed-loop control | Driver, `ECU-PT-ECM`/`ECU-PT-PCM` | Boost target above current pressure | `ZCU_Heartbeat` fresh, LIN/CAN FD frame counter valid, boost/position sensors plausible | Wastegate/VNT position tracks target within calibrated band *(illustrative)* | Passive-safe open actuator, torque derate requested from PCM | `UC-PT-10`; `REQ-PT-TC-FUN-001` |
| `UC-TC-02` Anti-surge, compressor overspeed and turbine overtemperature protection | `CompProt_SW` | Compressor speed or turbine inlet temperature above limit | Speed/temperature sensors plausible | VNT vanes open / wastegate open, boost cap applied, PCM notified | Passive-safe actuator, boost inhibit DTC | `UC-PT-08`, `UC-PT-10`; `REQ-PT-TC-SAF-001` |
| `UC-TC-03` Actuator stall and LIN/CAN FD fault containment | `WastegateDiag_SW`, `ZcuHeartbeat_SW` | Position feedback deviation, LIN checksum error or ZCU heartbeat timeout | Actuator current read-back available | Fault debounced, DTC stored, passive-safe output driven | De-energise actuator driver, PCM torque derate | `UC-PT-10`, `UC-PT-11`; `REQ-PT-TC-SAF-002` |
| `UC-TC-04` OBD boost monitoring and readiness reporting | `ECU-PT-ECM`/`ECU-PT-PCM`, authority tester | UN R154 / UN R83 monitor cycle | Boost and intake manifold pressure signals fresh | `P0299`/`P0234` status and readiness mirror supplied to homologated PCM | Readiness not set; MIL owned by PCM | `UC-PT-10`, `UC-PT-12`; `REQ-PT-TC-DIA-004` |
| `UC-TC-05` Workshop actuator sweep and signed zonal calibration | Authorised tester, OTA backend | UDS `0x10 0x03` + `0x27`/`0x29` or signed update | Engine stopped, exhaust cooled, actuator travel unobstructed | RID `0x0307` sweep completes; A/B activation with anti-rollback | Roll back to last known-good map; boost inhibited | `UC-PT-12`; `REQ-PT-TC-DIA-003` |

---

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

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md); local toolchain file paths remain plain code only.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-TC-001` | Forced-induction auxiliary shall deliver boost within mechanical limits while preserving UN R154 / UN R83 OBD ownership in the homologated emissions ECU | `REQ-PT-TC-SAF-001`, `REQ-PT-TC-DIA-004` | `ATP-TC-003` | Regulatory and G2 boundary completeness | **Status**: Approved |
| `SYS.1` | `SYS1-TC-001` | Safety Goal `SG-PT-TC-001`: boost pressure and compressor speed shall not exceed the mechanical envelope | `REQ-PT-TC-SAF-001` | `ATP-TC-002` | HARA coverage, FTTI, passive-safe state | **Status**: Approved |
| `HAZ` | `HAZ-PT-TC-001` | Hazard: stuck-closed wastegate or VNT vane causes overboost and compressor overspeed under high exhaust enthalpy | `REQ-PT-TC-SAF-001`, `REQ-PT-TC-PERF-002` | `ATP-TC-002` | Hazard-to-goal trace and overboost FTTI | **Status**: Approved |
| `SYS.2` | `SYS2-TC-001` | Allocate 20 ms boost position loop, LIN/CAN FD actuator interface and E2E/SecOC to `ZCU-FR` ASIL-B partition | `REQ-PT-TC-FUN-001`, `REQ-PT-TC-PERF-001`, `REQ-PT-TC-IF-001` | `STP-TC-001` | TSR allocation, zonal timing and heartbeat | **Status**: Approved |
| `SYS.2` | `SYS2-TC-002` | Allocate passive-safe actuator default, overspeed/overboost trip and torque-derate notification to `ECU-PT-ECM`/`ECU-PT-PCM` | `REQ-PT-TC-SAF-001`, `REQ-PT-TC-SAF-002`, `REQ-PT-TC-PERF-002` | `STP-TC-002` | Fault injection on actuator, heartbeat and sensors | **Status**: Approved |
| `SYS.2` | `SYS2-TC-003` | Bind signed actuator type and compressor map at boot; enforce MPU isolation from QM zonal body I/O | `REQ-PT-TC-CFG-001`..`003`, `REQ-PT-TC-SAF-004` | `STP-TC-003` | Variant matrix, FFI and CPU budget tests | **Status**: Approved |
| `SYS.2` | `SYS2-TC-004` | Terminate `0x29` authentication in QM diagnostics partition; SecOC on CAN FD; HSM key storage and signed A/B rollback | `REQ-PT-TC-SEC-001`..`004` | `STP-TC-004` | TARA, SecOC/LIN counter, UDS access tests | **Status**: Approved |
| `HWE` | `HWE-TC-001` | `S32K3` zonal partition, LIN 2.2A transceiver, CAN FD transceiver, boost pressure/temperature AFE, passive-safe actuator driver and ZCU supply hold-up | `REQ-PT-TC-PERF-003`, `REQ-PT-TC-ENV-001`..`004` | `STP-TC-005` | FMEDA, EMC, thermal cycling, load-dump | **Status**: Approved |
| `SWE.1` | `SWE1-TC-001` | Software safety requirements: sensor/heartbeat/checksum validation, anti-surge and overspeed limits, passive-safe output and DTC mirror | `REQ-PT-TC-FUN-002`, `REQ-PT-TC-SAF-003`, `REQ-PT-TC-DIA-004` | `ITP-TC-001`, `UTP-TC-001` | SSR bidirectional trace, fault injection | **Status**: Approved |
| `SWE.2` | `SWE2-TC-001` / `ARCH-TC-001` | Partition 4 SWCs on AUTOSAR CP R24-11: `BoostCtl_SW`, `WastegateDiag_SW`, `ZcuHeartbeat_SW`, `CompProt_SW`; RTE/VFB, E2E, SecOC, WdgM, Dem/DCM | `REQ-PT-TC-SAF-004`, `REQ-PT-TC-SEC-002`, `REQ-PT-TC-IF-004` | `ITP-TC-003` | Zonal FFI, WCET, WdgM supervision | **Status**: Approved |
| `SWE.3` | `SWE3-TC-001` / `MOD-TC-001` | Module design: `BoostLoop_Run`, `ActuatorDiag_Run`, `HeartbeatSup_Run`, `CompOverspeed_Run`, `TcDiag_Run` with state machines and error codes | `REQ-PT-TC-PERF-002`, `REQ-PT-TC-DIA-003` | `UTP-TC-002`, `UTP-TC-003` | Control-flow, debounce, boundary values | **Status**: Approved |
| `SWE.4` | `SWE4-TC-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, passive-safe output words, E2E check before use, Dem reporting | `REQ-PT-TC-SAF-003`, `REQ-PT-TC-SEC-004` | `UTP-TC-004` | Unit MC/DC, static analysis, compiler warnings | **Status**: Approved |

**Implements directives:** `SWE1-TC-001` **Implements**: `SYS2-TC-001`, `SYS2-TC-002`; `ARCH-TC-001` **Implements**: `SWE1-TC-001`; `MOD-TC-001` **Implements**: `ARCH-TC-001`; `SWE4-TC-001` **Implements**: `MOD-TC-001`. **Status**: Approved *(pending OEM HARA and OBD-ownership sign-off)*.

```mermaid
flowchart LR
    DOM["DOM TC 001"] --> SYS1["SYS1 TC 001"]
    SYS1 --> HAZ["HAZ PT TC 001"]
    HAZ --> SYS2["SYS2 TC 001 to 004"]
    SYS2 --> HWE["HWE TC 001"]
    SYS2 --> SWE1["SWE1 TC 001"]
    SWE1 --> ARCH["ARCH TC 001"]
    ARCH --> MOD["MOD TC 001"]
    MOD --> SWE4["SWE4 TC 001"]
    ATP["ATP TC 001 to 003"] -. verifies .-> SYS1
    STP["STP TC 001 to 005"] -. verifies .-> HWE
    ITP["ITP TC 001 to 003"] -. verifies .-> ARCH
    UTP["UTP TC 001 to 004"] -. verifies .-> SWE4
```

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    DRV["Driver pedal demand"] --> ECM["ECU PT ECM or PCM homologated"]
    ECM -->|"boost target and OBD ownership"| TC["ECU PT TC on ZCU FR ASIL B"]
    ZFR["ZCU FR heartbeat and LIN driver"] --> TC
    TC --> ACT["Wastegate or VNT actuator"]
    SENS["Boost pressure and compressor speed sensors"] --> TC
    TC -->|"position boost and DTC mirror"| ECM
    TEMP["Turbine inlet temperature and exhaust"] --> TC
    HPC["HPC CENTRAL advisory pre control"] --> TC
    TC --> DCM["Dem DCM UDS DoIP via gateway"]
    DCM --> TEST["Authorised workshop tester"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 ASIL B Partition on ZCU FR"]
        SWC1["BoostCtl_SW"]
        SWC2["WastegateDiag_SW"]
        SWC3["ZcuHeartbeat_SW"]
        SWC4["CompProt_SW"]
    end
    subgraph QM["QM Zonal Body I O Partition"]
        BODY["ZCU body actuators"]
        DCM["Dem and DCM"]
    end
    subgraph BSW["Basic Software"]
        RTE["RTE and VFB with E2E Transformer"]
        LIN["LIN 2.2A and CAN FD COM"]
        WDGM["WdgM alive and logical"]
        MPU["OS MPU and scheduling partition"]
    end
    subgraph HW["Hardware"]
        BOOST["Boost and temp AFE"]
        SAFE["Passive safe actuator driver"]
        HSM["HSM secure boot"]
    end
    SWC1 --> RTE
    SWC2 --> SAFE
    SWC3 --> WDGM
    SWC4 --> SAFE
    BOOST --> SWC4
    RTE --> LIN
    MPU --> BODY
    DCM --> LIN
    HSM --> RTE
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_and_actuator_variant_ok
    LV_BOOT --> PASSIVE_SAFE : boot_or_signature_fail
    INIT_CHECK --> ACTIVE : heartbeat_and_sensors_plausible
    INIT_CHECK --> PASSIVE_SAFE : actuator_or_sensor_fault
    ACTIVE --> BOOST_LIMIT : compressor_or_turbine_limit_near
    BOOST_LIMIT --> ACTIVE : envelope_recovered
    ACTIVE --> DERATE_REQ : boost_deviation_persistent
    DERATE_REQ --> ACTIVE : boost_recovered
    ACTIVE --> PASSIVE_SAFE : heartbeat_timeout_or_overspeed
    BOOST_LIMIT --> PASSIVE_SAFE : mechanical_limit_breach
    PASSIVE_SAFE --> INIT_CHECK : fault_cleared_and_service_reset
    PASSIVE_SAFE --> [*]
```

**Trace:** `REQ-PT-TC-SAF-001`, `REQ-PT-TC-SAF-002`, `REQ-PT-TC-IF-001`, `UC-TC-01`..`UC-TC-05`.

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies block architecture, decision flowchart with explicit fail-safe branch, interaction sequence, state/timing view, interface/calibration/failure/DTC contract, and `**Implements**:` / `**Status**: Approved` directives.

### 6.1 `SWC-PT-TC-BOOST` — `BoostCtl_SW` — Boost Pressure and Vane Position Loop

**ASIL:** B *(illustrative)* · **Responsibility:** close the boost/position control loop by converting `ECU-PT-ECM`/`ECU-PT-PCM` boost target into actuator position and duty/current commands with feed-forward and anti-windup. · **Partition:** ASIL-B 20 ms *(illustrative)* task on `ZCU-FR`.

#### Block architecture

```mermaid
flowchart LR
    subgraph IN["Inputs"]
        TARGET["Boost target from ECM or PCM"]
        BOOST["Boost pressure sensor"]
        POS["Vane position feedback"]
    end
    subgraph CTL["Control law"]
        FF["Exhaust enthalpy feed forward"]
        PI["Position and pressure PI"]
        LIMIT["End stop and rate limiter"]
    end
    subgraph OUT["Outputs"]
        CMD["Actuator command"]
        PUB["TC_WastegatePos status"]
    end
    TARGET --> PI
    BOOST --> PI
    POS --> PI
    TARGET --> FF --> PI
    PI --> LIMIT --> CMD
    LIMIT --> PUB
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["BoostLoop_Run 20 ms"] --> VAL["Target boost and sensor E2E valid"]
    VAL -->|no| SAFE["Passive safe open actuator"]
    VAL -->|yes| RANGE["Boost and position inside calibrated range"]
    RANGE -->|no| SAFE
    RANGE -->|yes| PROT["CompProt limits permit requested position"]
    PROT -->|no| CLAMP["Clamp to safe position and notify PCM"]
    PROT -->|yes| PI["Compute feed forward plus PI position command"]
    PI --> SLEW["Apply end stop and slew limit"]
    SLEW --> OUT["Publish actuator command and TC_WastegatePos"]
    CLAMP --> OUT
    SAFE --> DEM["Report P0299 or P0234 mirror"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ECM as "ECU PT ECM or PCM"
    participant BOOST as "BoostCtl_SW"
    participant ACT as "LIN or CAN FD actuator driver"
    participant SENS as "Boost and position sensors"
    ECM->>BOOST: "Boost target with E2E Profile 4"
    BOOST->>SENS: "Read boost pressure and vane position"
    alt target or sensor invalid
        BOOST->>ACT: "De energise to passive safe open"
        BOOST->>ECM: "Boost status invalid and DTC mirror"
    else valid control
        BOOST->>ACT: "Position command with counter"
        ACT-->>BOOST: "Position and current read-back"
        BOOST->>ECM: "TC_WastegatePos with E2E"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> SPool : boost_target_above_threshold
    SPool --> REGULATING : position_within_band
    REGULATING --> SPool : new_target
    REGULATING --> CLAMPED : protection_limit_active
    CLAMPED --> REGULATING : limit_recovered
    IDLE --> PASSIVE_SAFE : sensor_or_target_invalid
    REGULATING --> PASSIVE_SAFE : heartbeat_timeout
    PASSIVE_SAFE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Boost target from `ECU-PT-ECM`/`ECU-PT-PCM`, boost pressure, vane/wastegate position, exhaust temperature estimate |
| Outputs | Actuator position/duty command, `TC_WastegatePos`, boost-control status, DTC mirror |
| Scheduling | 20 ms *(illustrative)* ASIL-B cyclic; WCET 2 ms *(assumption)*; WdgM alive supervision 20 ms *(illustrative)* |
| Calibration | Feed-forward enthalpy map, PI gains, end-stops, slew rate, boost tolerance band — all *(illustrative)* per turbocharger supplier |
| Failure modes | Boost sensor drift, vane sticking, pneumatic leak, LIN frame loss, actuator saturation, anti-windup overflow |
| DTC / UDS | `P0299` Turbocharger Underboost, `P0234` Turbocharger Overboost, `P0243` Wastegate Solenoid; DID `0xF40F` |

**Implements:** `SWE1-TC-001`, `REQ-PT-TC-FUN-001`, `REQ-PT-TC-IF-001`. **Status**: Approved *(pending calibration sign-off)*.

### 6.2 `SWC-PT-TC-WGDIAG` — `WastegateDiag_SW` — Actuator and Position-Sensor Diagnostics

**ASIL:** B *(illustrative)* · **Responsibility:** detect actuator open/short, stall, position-sensor plausibility and linkage drift, debounce faults and mirror standardised DTCs to `ECU-PT-ECM`/`ECU-PT-PCM`. · **Partition:** ASIL-B 50 ms *(illustrative)* diagnostic task.

#### Block architecture

```mermaid
flowchart LR
    subgraph OBS["Observables"]
        CMD["Commanded position"]
        POS["Measured position"]
        CUR["Actuator current"]
        TEMP["Exhaust temperature"]
    end
    subgraph DIAG["Diagnostic monitors"]
        STALL["Stall and rate monitor"]
        ELEC["Electrical open short"]
        PLAUS["Position and boost plausibility"]
    end
    subgraph OUT["Outputs"]
        FIM["FiM fault masking"]
        DEM["Dem and DTC mirror"]
        SAFE["Passive safe request"]
    end
    CMD --> STALL
    POS --> STALL
    CUR --> ELEC
    POS --> PLAUS
    TEMP --> PLAUS
    STALL --> FIM --> DEM
    ELEC --> SAFE
    PLAUS --> SAFE
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["ActuatorDiag_Run 50 ms"] --> ELEC["Actuator current in calibrated range"]
    ELEC -->|no| SAFE["De energise actuator and report P0243"]
    ELEC -->|yes| FOLLOW["Measured position follows command within band"]
    FOLLOW -->|no| DEB["Increment stall debounce counter"]
    DEB --> LIMIT["Debounce exceeded"]
    LIMIT -->|yes| SAFE2["Passive safe open and report P2563"]
    LIMIT -->|no| PLAUS["Position boost and temperature plausible"]
    FOLLOW -->|yes| PLAUS
    PLAUS -->|no| SAFE2
    PLAUS -->|yes| OK["Clear diagnostic counters"]
    SAFE --> DEM["Mirror DTC to ECM or PCM"]
    SAFE2 --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant BOOST as "BoostCtl_SW"
    participant DIAG as "WastegateDiag_SW"
    participant ACT as "Actuator and LIN slave"
    participant ECM as "ECU PT ECM or PCM"
    participant DEM as "Dem and DCM"
    BOOST->>DIAG: "Commanded and measured position"
    ACT->>DIAG: "Actuator current and LIN status"
    alt stall or electrical fault
        DIAG->>ACT: "De energise to passive safe"
        DIAG->>ECM: "P0243 or P2563 mirror and freeze frame"
        DIAG->>DEM: "Store confirmed DTC"
    else tracking valid
        DIAG->>DIAG: "Update adaptation and clear debounce"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> MONITOR
    MONITOR --> STALL_SUSPECT : position_error_above_band
    STALL_SUSPECT --> MONITOR : error_recovered_before_debounce
    STALL_SUSPECT --> FAULT_LATCHED : debounce_exceeded
    MONITOR --> ELECTRICAL_FAULT : current_out_of_range
    FAULT_LATCHED --> MONITOR : service_reset_and_actuator_ok
    ELECTRICAL_FAULT --> MONITOR : harness_repaired
```

| Aspect | Specification |
|---|---|
| Inputs | Commanded/measured position, actuator current, boost pressure, exhaust temperature, LIN status, ZCU heartbeat |
| Outputs | Passive-safe request, `P0243`/`P2563` Dem events, DTC mirror to `ECU-PT-ECM`/`ECU-PT-PCM`, RID `0x0307` result |
| Scheduling | 50 ms *(illustrative)* ASIL-B cyclic; WCET 1.5 ms *(assumption)* |
| Calibration | Position tolerance band, stall debounce time, electrical current limits, linkage polarity, sweep endpoints — all *(illustrative)* |
| Failure modes | Vane coking, pneumatic hose leak, actuator gear wear, sensor potentiometer wear, false stall on cold viscous ATF/exhaust |
| DTC / UDS | `P0243` Turbo Wastegate Solenoid, `P2563` Turbocharger Boost Control Position Sensor, `P0299` underboost *(mirror)*; RID `0x0307` in `SERVICE` only |

**Implements:** `SWE1-TC-001`, `REQ-PT-TC-FUN-003`, `REQ-PT-TC-DIA-004`. **Status**: Approved *(pending calibration sign-off)*.

### 6.3 `SWC-PT-TC-ZHB` — `ZcuHeartbeat_SW` — Zonal Heartbeat and Command Freshness Supervisor

**ASIL:** B *(illustrative)* · **Responsibility:** supervise `ZCU_Heartbeat` and boost-target E2E/SecOC freshness, enforce frame-counter and timeout checks, and drive the passive-safe output on loss of supervision. · **Partition:** ASIL-B 10 ms *(illustrative)* supervisor.

#### Block architecture

```mermaid
flowchart LR
    subgraph IN["Freshness inputs"]
        HB["ZCU heartbeat counter"]
        TGT["Boost target E2E"]
        SEC["SecOC freshness value"]
    end
    subgraph CHK["Supervision"]
        CNT["Counter gap detector"]
        TO["Alive and deadline timer"]
        ARB["Freshness arbiter"]
    end
    subgraph OUT["Outputs"]
        SAFE["Passive safe output enable"]
        DEM["Communication DTC"]
    end
    HB --> CNT --> TO --> ARB
    TGT --> CNT
    SEC --> CNT
    ARB --> SAFE
    ARB --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["HeartbeatSup_Run 10 ms"] --> E2E["E2E CRC and SecOC MAC valid"]
    E2E -->|no| SAFE["Fail silent and passive safe open"]
    E2E -->|yes| CNT["Heartbeat counter increment within MaxDeltaCounter"]
    CNT -->|no| SAFE
    CNT -->|yes| TO["Message age below calibrated timeout"]
    TO -->|no| SAFE
    TO -->|yes| OK["Allow boost loop actuation"]
    SAFE --> DEM["Report U0100 or U0141 and security event"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ZCU as "ZCU FR supervisor"
    participant ECM as "ECU PT ECM or PCM"
    participant HB as "ZcuHeartbeat_SW"
    participant DRV as "Passive safe actuator driver"
    ZCU->>HB: "ZCU_Heartbeat with counter"
    ECM->>HB: "Boost target with E2E and SecOC"
    alt freshness or heartbeat failure
        HB->>DRV: "De energise actuator to passive safe"
        HB->>DEM_HB: "U0100 or U0141 and security log"
    else all fresh
        HB->>DRV: "Permit boost control output"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> SUPERVISE
    SUPERVISE --> DEGRADED : single_counter_gap
    DEGRADED --> SUPERVISE : next_counter_valid
    DEGRADED --> FAIL_SILENT : gap_persistent_or_timeout
    SUPERVISE --> FAIL_SILENT : e2e_or_secoC_fail
    FAIL_SILENT --> SUPERVISE : freshness_resynchronised
```

| Aspect | Specification |
|---|---|
| Inputs | `ZCU_Heartbeat`, boost target PDU, E2E status, SecOC freshness value and MAC status |
| Outputs | Actuator-output permission word, fail-silent flag, `U0100`/`U0141` Dem events, security audit counter |
| Scheduling | 10 ms *(illustrative)* ASIL-B cyclic; heartbeat timeout 100 ms *(illustrative)*; WCET 0.6 ms *(assumption)* |
| Calibration | `MaxDeltaCounter` per PDU, alive/deadline timers, SecOC freshness resync policy — all *(illustrative)* |
| Failure modes | Counter wrap, gateway replay, bus-off, Freshness Manager desync, correlated ZCU partition reset |
| DTC / UDS | `U0100` Lost communication with ECM/PCM, `U0141` Lost communication with front zone module *(illustrative)*, `B1A03` security event *(illustrative)* |

**Implements:** `SWE1-TC-001`, `REQ-PT-TC-SAF-002`, `REQ-PT-TC-SAF-003`. **Status**: Approved *(pending calibration sign-off)*.

### 6.4 `SWC-PT-TC-PROT` — `CompProt_SW` — Anti-Surge, Overspeed and Thermal Protection

**ASIL:** B *(illustrative)* · **Responsibility:** enforce compressor speed, surge margin and turbine inlet temperature limits independently of `BoostCtl_SW`, overriding actuator position to passive-safe and notifying `ECU-PT-ECM`/`ECU-PT-PCM` for torque derate. · **Partition:** ASIL-B 20 ms *(illustrative)* protection task.

#### Block architecture

```mermaid
flowchart LR
    subgraph SENS["Protection sensors"]
        COMPSPD["Compressor speed"]
        TIT["Turbine inlet temperature"]
        BOOST["Boost and inlet pressure"]
    end
    subgraph LIM["Envelope checks"]
        SURGE["Surge and choke margin"]
        OVERSPD["Compressor overspeed"]
        THERM["Turbine temperature"]
    end
    subgraph ACT["Override"]
        ARB["Protection arbiter"]
        SAFE["Passive safe open"]
        NOTIFY["PCM derate request"]
    end
    COMPSPD --> SURGE --> ARB
    COMPSPD --> OVERSPD --> ARB
    TIT --> THERM --> ARB
    BOOST --> SURGE
    ARB --> SAFE
    ARB --> NOTIFY
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["CompOverspeed_Run 20 ms"] --> VAL["Speed temp and pressure valid"]
    VAL -->|no| SAFE["Passive safe open and notify PCM"]
    VAL -->|yes| OVSP["Compressor speed below map limit"]
    OVSP -->|no| SAFE
    OVSP -->|yes| SURGE["Operating point inside surge and choke band"]
    SURGE -->|no| OPEN["Open vanes wastegate to recover margin"]
    SURGE -->|yes| TEMP["Turbine temperature below limit"]
    TEMP -->|no| OPEN
    TEMP -->|yes| PASS["Allow BoostCtl position"]
    OPEN --> NOTIFY["Request PCM boost and torque derate"]
    SAFE --> DEM["Report P1A51 and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "Speed temp and pressure sensors"
    participant PROT as "CompProt_SW"
    participant ACT as "Actuator driver"
    participant ECM as "ECU PT ECM or PCM"
    participant DEM as "Dem and DCM"
    SENS->>PROT: "Compressor speed turbine temp boost"
    alt envelope breach or sensor invalid
        PROT->>ACT: "Override to passive safe open"
        PROT->>ECM: "Boost cap and torque derate request"
        PROT->>DEM: "P1A51 compressor protection DTC"
    else inside envelope
        PROT->>PROT: "Grant position authority to BoostCtl_SW"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> MARGIN_CAP : surge_or_thermal_margin_narrow
    MARGIN_CAP --> NORMAL : margin_recovered
    MARGIN_CAP --> PROTECT_TRIP : overspeed_or_temperature_breach
    NORMAL --> PROTECT_TRIP : sensor_invalid
    PROTECT_TRIP --> NORMAL : service_reset_and_envelope_verified
```

| Aspect | Specification |
|---|---|
| Inputs | Compressor speed sensor/estimate, turbine inlet temperature, boost and inlet manifold pressure, sensor validity flags |
| Outputs | Protection position override, passive-safe output, `P1A51` Dem event, torque/boost derate request to `ECU-PT-ECM`/`ECU-PT-PCM` |
| Scheduling | 20 ms *(illustrative)* ASIL-B cyclic; 200 ms FTTI *(illustrative)*; WCET 1.2 ms *(assumption)* |
| Calibration | Compressor speed limit map, surge/choke margin curves, turbine temperature limit and derate slope — all *(illustrative)* |
| Failure modes | Speed sensor drift, thermocouple open, map extrapolation outside calibrated engine speed, false surge on rapid tip-out |
| DTC / UDS | `P1A51` Compressor overspeed protection *(illustrative)*, `P0234` overboost *(mirror)*, `P0299` underboost *(mirror)*; DID `0xF40F` |

**Implements:** `SWE1-TC-001`, `REQ-PT-TC-SAF-001`, `REQ-PT-TC-PERF-002`. **Status**: Approved *(pending calibration sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0299` | Turbocharger/boost underboost | `BoostCtl_SW`, `WastegateDiag_SW` | Boost inhibit mirror; torque derate by PCM | `0x19`, mirror to PCM |
| `P0234` | Turbocharger overboost | `CompProt_SW`, `BoostCtl_SW` | Passive-safe open actuator; PCM torque derate | `0x19`, freeze frame |
| `P0243` | Turbocharger wastegate solenoid circuit | `WastegateDiag_SW` | De-energise actuator driver | `0x19`, RID `0x0307` in `SERVICE` |
| `P2563` | Turbocharger boost control position sensor performance | `WastegateDiag_SW` | Passive-safe open actuator | `0x19`, `0x22` DID `0xF40F` |
| `P1A51` | Compressor overspeed or surge protection trip *(illustrative)* | `CompProt_SW` | Passive-safe open; PCM boost/torque derate | `0x19`, freeze frame |
| `U0100` | Lost communication with `ECU-PT-ECM`/`ECU-PT-PCM` | `ZcuHeartbeat_SW` | Fail-silent; passive-safe actuator | `0x19`, `0x14` |
| `U0141` | Lost communication with `ZCU-FR` heartbeat *(illustrative)* | `ZcuHeartbeat_SW` | Passive-safe actuator; mirror to PCM | `0x19` |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **OBD boost monitoring belongs to the homologated emissions ECU.** [UN R154 [2026/1130] Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) §3.10.3 defines the emission control system around the electronic engine management controller, and §3.3.4(d) requires monitoring of boost pressure and inlet manifold pressure. [UN R83](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) §4.10 requires OBD/IUPR data readily available without encryption. `ECU-PT-TC` therefore mirrors `P0299`/`P0234` and readiness data to `ECU-PT-ECM`/`ECU-PT-PCM` but never asserts MIL directly (web-evidence G-03). UN R180 Annex 5 vehicle-user warnings and inducement (EEEDWS, [Supplement 1 ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf)) likewise remain with the homologated emissions controller; `ECU-PT-TC` supplies boost/duty-cycle evidence only.
2. **Zonal hosting is a G2 timing/FFI decision, not a safety downgrade by convenience.** [D1 domain §1](../domains/01-powertrain-propulsion.md) assigns `TC` to `ZCU-FR` with 50–300 ms *(illustrative)* response tolerance and ASIL-B *(illustrative)*, and forbids ZCU delegation of ASIL-D torque or contactor authority (`REQ-PT-SAF-007`). `CompProt_SW` closes only the mechanical boost envelope; torque derate is issued by `ECU-PT-ECM`/`ECU-PT-PCM`.
3. **ASIL is a property of a safety goal.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) and [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) require goal-derived ASIL and documented coexistence. Catalogue `ASIL-B` for `ECU-PT-TC` is *(illustrative)* pending OEM HARA on overboost and compressor overspeed.
4. **LIN/CAN FD E2E profile selection is payload-driven and optional.** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) specifies Profile 11 for 8-byte classic CAN and Profile 4 for larger CAN FD payloads, with an E2E CRC distinct from the link CRC; LIN 2.2A provides its own checksum, so a rolling counter is added at the application layer per `REQ-PT-IF-002`. E2E and SecOC are optional AUTOSAR features, selected per PDU (web-evidence G-13).
5. **UDS `0x27` vs `0x29` in ISO 14229-1:2026.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) §9.4 defines `0x27` SecurityAccess and §9.6 defines `0x29` Authentication (APCE/ACR); both are supported in the zonal diagnostics partition with distinct security-event logging.
6. **Contradictions and open calibration ledger.** The catalogue lists `ECU-PT-TC` as `USER-06` / `ZCU-FR` / `S32K3` / `LIN / CAN FD` / `ASIL-B` / `ZCU`, consistent with `G2`, but does not allocate: (a) a dedicated LIN actuator power supply independent of QM zonal loads; (b) the OBD/IUPR mirror interface and monitoring maturity ownership split with `ECU-PT-ECM`/`ECU-PT-PCM`; (c) compressor speed sensor or estimator ownership; (d) ZCU-FR CPU/LIN interference budget under simultaneous body actuation. Open calibration items requiring signed OEM/supplier data: boost target/position tolerance, feed-forward enthalpy map, PI gains, end-stops and slew rate, stall debounce, overboost/overspeed FTTI (illustrative 200 ms vs 50–300 ms zonal window), compressor surge/choke curves, turbine temperature limit and actuator quiescent/peak current — all *(illustrative)* before production `**Status**: Approved` sign-off.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
3. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
4. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
5. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
6. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
7. UNECE, UN Regulation No. 154 [2026/1130], §3.10.3 and Annex C5 — https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf (accessed 2026-12-26)
8. UNECE, UN Regulation No. 83 (R083r5am17e), §4.10 OBD — https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf (accessed 2026-12-26)
9. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
10. UNECE, UN R156 software updates and SUMS — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)

