# ECU-PT-EGR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-egr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-egr.md).

# ECU-PT-EGR — Exhaust Gas Recirculation ECU Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-EGR` · **Canonical name:** Exhaust Gas Recirculation ECU · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `USER-08` — `ZCU-FR` / `S32K3` / `LIN / CAN FD` / `ASIL-B` / `ZCU`
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · **Reality ledger:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) gap `G-03`, `G-12`
**Governing documents:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA, homologation and calibration sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-EGR` is the zonal-hosted exhaust gas recirculation (EGR) actuator and monitoring controller for ICE and hybrid derivatives. It commands the EGR valve (electric or pneumatic vacuum solenoid), the EGR cooler bypass flap where fitted, and reads differential pressure across the EGR orifice, EGR temperature and valve position feedback. It executes **actuator-level closed-loop control and raw sensor conditioning on `ZCU-FR`**, while **legal OBD/OBM monitoring ownership, MIL logic, IUPR numerators/denominators and unencrypted regulatory data publication remain with the homologated emissions controller `ECU-PT-ECM` / `ECU-PT-PCM`** (web-evidence gap `G-03`). This resolves the catalogue's zonal allocation against UN R154 §5.10, UN R83 §4.10 and UN R180 §7.8 without weakening emissions compliance.

**Working concept in one paragraph.** After secure boot and signed variant binding, `ZCU-FR` verifies heartbeat freshness from `ECU-PT-ECM` and E2E-protected `ECM_EgrRateReq` (target recirculated gas fraction or valve position). The EGR controller converts the request into a valve-position or duty-cycle command, closes the local position/differential-pressure loop within the zonal response window *(illustrative 50–300 ms per `REQ-PT-PERF-005`)*, and returns `EGR_ActualPos`, `EGR_DiffPress`, `EGR_Temp` and actuator fault flags over CAN FD with E2E protection. On ZCU heartbeat loss, supply fault, stalled valve or E2E corruption, the spring-return valve is de-energised to the **passive-safe closed position** (no EGR flow), `ECU-PT-ECM` receives a raw fault indication and independently applies smoke/NOx-consistent torque derate and OBD monitoring maturity. `ECU-PT-EGR` never creates OBD DTCs, never drives the MIL, never increments IUPR counters and never publishes regulated unencrypted OBD/OBM data on the OBD port; it only supplies raw evidence and diagnostic readiness to `ECU-PT-ECM` (UN R180 OBM status and IUPR objects relayed under `G-12`).

### 1.1 Placement gate G1–G5 decision for `ECU-PT-EGR`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-EGR` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Not triggered.** EGR flow dynamics are intake-manifold and exhaust-plenum dominated; actuator response tolerance is 50–300 ms *(illustrative)*; no torque or HV safety loop closes here | No dedicated `EDGE-LOCAL` ECU required |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Triggered.** Valve solenoid, cooler-bypass actuator and differential-pressure sensor sit in the front powertrain bay served by `ZCU-FR` | Host actuator drivers and local position loop on `ZCU-FR` `S32K3`-class MCU with passive-safe output defaults |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Not triggered** for valve control. NOx/soot/thermal trade-off and aftertreatment coordination stay with `ECU-PT-ECM`/`ECU-PT-PCM` | `HPC-CENTRAL` not granted EGR authority |
| `G4` | Shared / split logic with supervisor | **Triggered.** Split between zonal actuator closure and homologated emissions supervision in `ECU-PT-ECM` | Explicit ownership split: `ZCU-FR` = actuator + raw evidence; `ECM` = OBD/OBM/IUPR/MIL/torque derate |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Partially triggered.** Valve characterisation map and coking compensation are supplier-calibrated data bound at boot | Signed calibration dataset stored on `ZCU-FR`, checksummed by `ECU-PT-ECM` at start-up |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `ZCU-FR` front zonal controller, shared with other G2 auxiliary functions | Baseline catalogue `USER-08`; no separate physical box in series passenger-car derivatives |
| SoC class | `S32K3` class 32-bit automotive MCU with lockstep option, ADC, LIN 2.2A and CAN FD *(illustrative selection from catalogue)* | ASIL-B *(illustrative)* partition with MPU-guarded QM diagnostic tasks |
| Stack | AUTOSAR Classic Platform R24-11, LIN 2.2A / ISO 17987 actuator bus, CAN FD PT-CAN with E2E Profile 11 for short PDU and Profile 4 for longer diagnostic/evidence PDU, UDS on DoCAN routed via `ECU-NW-CGW` | E2E profile selected per PDU length per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Power / thermal envelope | 12 V nominal, 9–16 V functional range *(illustrative)*; 1.5–4 W steady *(assumption)*; under-hood 105 deg C ambient class *(illustrative)*; standby <= 100 uA per zonal channel share *(assumption, cf. G-14)* | Must survive cold-crank dip on `PWR-LV-CRITICAL` without leaving EGR valve latched open |
| Memory / CPU budget | 0.5–1 MB Flash, 64–128 KB RAM *(assumption)*; EGR task set <= 30 percent zonal CPU load at 20 ms cycle *(assumption)*; FFI from comfort LIN traffic | No dynamic memory in the ASIL-B actuator partition |
| Safety target | ASIL-B *(illustrative pending OEM HARA)* for unintended EGR valve opening / stuck-open causing driveability or emissions hazard; QM for diagnostic relay | ISO 26262-3 assigns ASIL to safety goals, not to the product label (G-01); paired with UN R154/UN R83/UN R180 for legal emissions safety |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-EGR` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **Not instantiated.** Battery-electric powertrain has no exhaust gas recirculation | All 4 SWCs inactive; variant dataset disables `ECU-PT-EGR` |
| `VAR-PSUV-001` (Premium SUV) | Hybrid ICE with cooled EGR, electric EGR valve and cooler-bypass flap *(illustrative)* | All 4 SWCs active; high EGR-rate map, cooler-bypass hysteresis, OBM evidence relay to `ECU-PT-ECM` |
| `VAR-CVAN-001` (Commercial van) | Diesel EGR with VNT turbo, high EGR fraction and DPF interaction; fleet durability focus *(illustrative)* | All 4 SWCs active; coking-adaptation map, low-temperature EGR disable guard, UN R154/UN R180 evidence path |

**Trace:** `REQ-PT-EGR-CFG-001`..`003`, `REQ-PT-CFG-003`, `REQ-PT-DIA-004`, `UC-EGR-01`..`06`, `UC-PT-10`.

---

## 2. Use-Case Catalogue (`UC-EGR-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-EGR-01` Closed-loop EGR valve positioning | `ECU-PT-ECM`, `ZCU-FR`, EGR valve | `ECM_EgrRateReq` on CAN FD each 20 ms *(illustrative)* | ZCU heartbeat fresh; E2E valid; valve position and differential-pressure sensors plausible | Valve at commanded position; `EGR_ActualPos` and `EGR_DiffPress` returned with E2E | De-energise valve to spring-return closed; raw fault to `ECM` | `UC-PT-10`; `REQ-PT-EGR-FUN-001`, `REQ-PT-EGR-IF-001` |
| `UC-EGR-02` Cooler bypass and thermal protection | `ECU-PT-ECM`, coolant temperature model | Cold start or EGR cooler outlet temperature above calibration *(illustrative)* | Coolant and EGR temperature sensors valid; bypass flap feedback available | Bypass flap positioned; condensation and thermal-shock guards respected | Bypass to safe default; EGR rate capped by `ECM` | `UC-PT-08`, `UC-PT-10`; `REQ-PT-EGR-FUN-002` |
| `UC-EGR-03` EGR flow plausibility and coking detection | `SWC-PT-EGR-FLOW-EST`, `ECU-PT-ECM` | Valve open with differential pressure below expected map *(illustrative)* | Steady-state engine speed/load; MAF signal fresh from `ECM` | Raw flow-deviation evidence published; adaptation trim updated within bounded limits | Close valve; raw `EgrFlowLow_Raw` flag to `ECM` for OBD maturity | `UC-PT-10`; `REQ-PT-EGR-FUN-003`, `REQ-PT-EGR-DIA-002` |
| `UC-EGR-04` Zonal heartbeat loss and passive-safe fallback | `ZCU-FR` supervisor, `ECU-PT-ECM` | 3 missed `ZCU_FR_Heartbeat` frames / 60 ms *(illustrative)* | EGR valve currently open | Valve driver de-energised to closed; `ECM` receives `EgrZcuLost` and applies derate/MIL logic | Passive-safe closed valve; no drive-torque loss at `VCU` | `UC-PT-10`, `UC-PT-11`; `REQ-PT-EGR-SAF-001` |
| `UC-EGR-05` OBD/OBM evidence relay and regulatory ownership | `ECU-PT-ECM`, OBD tester, authority reader | OBD/OBM drive cycle or UDS `0x19`/`0x22` request routed to `ECM` | Unencrypted OBD port access via `ECU-NW-DIAG` | `ECM` matures `P0401`/`P0402`, IUPR and UN R180 OBM status using EGR raw evidence; `ECU-PT-EGR` exposes only local Dem events | No MIL or IUPR generation in `ECU-PT-EGR` | `UC-PT-12`; `REQ-PT-EGR-DIA-001`, `REQ-PT-EGR-DIA-003` |
| `UC-EGR-06` Workshop actuator test, signed calibration and rollback | Authorised tester, OTA backend | UDS `0x31 0x0304` EGR sweep test or signed calibration package | Engine off / standstill; `0x29` Authentication or `0x27` SecurityAccess passed | Sweep test executes with safety interlock; signed calibration activated with anti-rollback | Abort sweep on any engine-running or position-fault condition | `UC-PT-12`; `REQ-PT-EGR-SEC-002`, `REQ-PT-EGR-DIA-004` |

---

## 3. Mandatory Requirement Types (8 Groups, 31 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) and to the gap ledger in [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EGR-FUN-001` | `SWE.1` | `ECU-PT-EGR` on `ZCU-FR` shall convert E2E-checked `ECM_EgrRateReq` into bounded EGR valve position or solenoid duty and close the local position feedback loop | Zonal actuator closure within 50–300 ms *(illustrative)* without burdening `ECM` with raw valve dynamics | ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-007`; `REQ-PT-IF-005`; `ECU-PT-EGR`, `ECU-PT-ECM` | `UTP-EGR-001`, `ITP-EGR-001` | `UC-EGR-01` |
| `REQ-PT-EGR-FUN-002` | `SWE.1` | `ECU-PT-EGR` shall control the EGR cooler-bypass flap using coolant temperature, EGR outlet temperature and signed hysteresis map to prevent condensation and thermal shock | Cold-start drivability and cooler durability | ASIL-B *(illustrative)* / P2 | `REQ-PT-FUN-007`; `ECU-PT-EGR` | `UTP-EGR-002`, `ITP-EGR-001` | `UC-EGR-02` |
| `REQ-PT-EGR-FUN-003` | `SWE.1` | `ECU-PT-EGR` shall compare measured differential pressure against the calibrated flow map and publish `EgrFlowDeviation_Raw` and `EgrCokingTrim` to `ECU-PT-ECM` without generating OBD DTCs | Legal OBD/OBM ownership stays with the homologated emissions ECU (`G-03`) | QM/ASIL-B *(illustrative)* / P1 | `REQ-PT-DIA-004`; `ECU-PT-ECM`; `ECU-PT-EGR` | `ITP-EGR-002`, `ATP-EGR-003` | `UC-EGR-03`, `UC-EGR-05` |
| `REQ-PT-EGR-FUN-004` | `SYS.2` | On any zonal fault, `ECU-PT-EGR` shall de-energise the EGR valve to the spring-return closed position and emit `EgrActuatorFault` to `ECU-PT-ECM` | Passive-safe default prevents uncontrolled dilution and torque upset | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-EGR`; `ECU-PT-ECM` | `STP-EGR-001`, `ITP-EGR-002` | `UC-EGR-04` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EGR-PERF-001` | `SYS.2` | Local valve position loop shall run at 20 ms *(illustrative)* with actuator response inside the 50–300 ms zonal auxiliary window of `REQ-PT-PERF-005` | Bounded phase lag versus manifold dynamics | ASIL-B *(illustrative)* / P1 | `REQ-PT-PERF-005`; `ECU-PT-EGR` | `STP-EGR-001`, `ITP-EGR-001` | `UC-EGR-01` |
| `REQ-PT-EGR-PERF-002` | `SYS.2` | Zonal heartbeat loss shall be declared after 3 missed frames / 60 ms *(illustrative)* and the EGR valve driven closed within 100 ms *(illustrative)* | Loss of `ZCU-FR` must not leave EGR stuck open | ASIL-B *(illustrative)* / P0 | `REQ-PT-PERF-005`; `ECU-PT-EGR` | `STP-EGR-001`, `ITP-EGR-002` | `UC-EGR-04` |
| `REQ-PT-EGR-PERF-003` | `SWE.3` | Position feedback deviation above 10 percent full scale for more than 200 ms *(illustrative)* shall flag actuator stall to `ECM` | Detects coking, linkage wear and solenoid sticking | ASIL-B *(illustrative)* / P1 | `REQ-PT-IF-005`; `ECU-PT-EGR` | `UTP-EGR-001` | `UC-EGR-01`, `UC-EGR-03` |
| `REQ-PT-EGR-PERF-004` | `SWE.2` | ASIL-B EGR partition WCET shall be below 40 percent of the 20 ms task period *(illustrative)* with FFI from QM LIN body tasks | Zonal shared-MCU interference control per ISO 26262-4 | ASIL-B / QM *(illustrative)* / P1 | `REQ-PT-PERF-006`; `ECU-PT-EGR` | `ITP-EGR-003`, `UTP-EGR-003` | `UC-EGR-04` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EGR-SAF-001` | `SYS.1` | Safety Goal `SG-PT-EGR-001`: a zonal EGR fault shall not create uncontrolled intake dilution, surge or drivability loss; valve defaults closed on supervision failure *(illustrative pending OEM HARA)* | ISO 26262 goal-derived ASIL allocation (G-01); `ECM` retains torque and OBD authority | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-EGR`; `ECU-PT-ECM` | `ATP-EGR-002`, `STP-EGR-001` | `UC-EGR-04` |
| `REQ-PT-EGR-SAF-002` | `SYS.2` | TSR `TSR-PT-EGR-01`: valve drive shall be de-energised-to-close with independent output read-back; a stuck-open condition shall be detectable via differential-pressure plausibility | Single-fault tolerance on the zonal actuator path | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-006`; `ECU-PT-EGR` | `STP-EGR-002`, `ITP-EGR-002` | `UC-EGR-01`, `UC-EGR-03` |
| `REQ-PT-EGR-SAF-003` | `SWE.1` | SSR `SSR-PT-EGR-01`: `ECM_EgrRateReq`, `EngineSpeed_Rpm` and `ZCU_FR_Heartbeat` shall pass E2E CRC, live counter and timeout checks before actuator use | AUTOSAR E2E black-channel detection with profile chosen per PDU [S-17] | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-EGR` | `UTP-EGR-001`, `ITP-EGR-001` | `UC-EGR-01`, `UC-EGR-04` |
| `REQ-PT-EGR-SAF-004` | `SWE.3` | Safety enables shall use dual-inverted storage with independent read-back and WdgM alive/logical supervision in the ASIL-B partition | Detects stuck-at faults in actuator enable storage | ASIL-B *(illustrative)* / P1 | `REQ-PT-SAF-006`; `ECU-PT-EGR` | `UTP-EGR-003`, `ITP-EGR-003` | `UC-EGR-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EGR-SEC-001` | `SYS.2` | Zonal host shall verify HSM-backed secure boot and reject unsigned EGR valve-characterisation datasets before applying actuator commands | UN R155 CSMS and UN R156 SUMS supply-chain integrity | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-EGR` | `STP-EGR-004`, `ITP-EGR-003` | `UC-EGR-06` |
| `REQ-PT-EGR-SEC-002` | `SWE.2` | `ECM_EgrRateReq` and `EGR_ActualPos` CAN FD frames shall carry SecOC MAC and freshness value; replayed frames shall be fail-silent rejected | Prevents spoofed EGR rate requests that could push the engine into smoke or surge | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-EGR`; `ECU-PT-ECM` | `STP-EGR-004`, `ITP-EGR-003` | `UC-EGR-01` |
| `REQ-PT-EGR-SEC-003` | `SWE.2` | Diagnostic writes (`0x2E`) and actuator sweep routines (`0x31`) shall require `0x29` Authentication (preferred) or `0x27` SecurityAccess, with security-event logging | ISO 14229-1:2026 retains both `0x27` and `0x29` with distinct security models | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-EGR` | `ITP-EGR-004`, `UTP-EGR-003` | `UC-EGR-06` |
| `REQ-PT-EGR-SEC-004` | `SYS.2` | Calibration and OTA activation shall be inhibited while engine speed > 0 rpm *(illustrative standstill interlock)*; failed signature or A/B activation shall roll back to last known-good slot | UN R156 safe-state and anti-rollback | SEC P1 | `REQ-PT-SEC-005`; `ECU-PT-EGR` | `STP-EGR-004` | `UC-EGR-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoCAN / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EGR-DIA-001` | `SYS.2` | **G-03 ownership rule:** `ECU-PT-EGR` shall report raw EGR evidence to `ECU-PT-ECM` and shall **not** set OBD DTC `P0401`/`P0402`, drive the MIL, increment IUPR or publish unencrypted regulated OBD/OBM data on the OBD port | UN R154 §5.10, UN R83 §4.10 and UN R180 §7.8 assign legal OBD/OBM/IUPR ownership to the homologated emissions ECU | QM / P0 | `REQ-PT-DIA-004`; `G-03`; `ECU-PT-ECM` | `ATP-EGR-003`, `ITP-EGR-002` | `UC-EGR-05` |
| `REQ-PT-EGR-DIA-002` | `SWE.1` | `ECU-PT-EGR` shall store only local zonal Dem events (`EgrActuatorStall`, `EgrSensorRange`, `EgrZcuHeartbeatLoss`) and expose raw DID `0xF4E1` valve position, `0xF4E2` differential pressure and `0xF4E3` flow deviation *(illustrative DID allocation)* | Serviceability without duplicating homologated OBD monitors | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-EGR` | `ITP-EGR-004` | `UC-EGR-03`, `UC-EGR-05` |
| `REQ-PT-EGR-DIA-003` | `SYS.2` | **G-12 OBM handoff:** `ECU-PT-EGR` shall provide time-resolved EGR flow and valve-duty evidence to `ECU-PT-ECM` for UN R180 §7.8 OBM status ('Normal'/'Intermediate'/'Error') and SAE J1979-2 OBDonUDS migration | UN R180 OBM monitoring status and time-resolved signals at the standard OBD port; SAE J1979-2:202604 | QM / P0 | `G-12`; `REQ-PT-DIA-004`; `ECU-PT-ECM` | `ATP-EGR-003`, `ITP-EGR-002` | `UC-EGR-05` |
| `REQ-PT-EGR-DIA-004` | `SWE.1` | Zonal UDS service set `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x31`, `0x3E` shall be routed through `ECU-NW-CGW`; RID `0x0304` EGR valve sweep shall run only at standstill with engine off *(illustrative RID)* | ISO 14229-1:2026 diagnostic access with actuator interlock | QM/ASIL-B *(illustrative)* / P1 | `REQ-PT-DIA-001`; `REQ-PT-DIA-003`; `ECU-PT-EGR` | `ITP-EGR-004` | `UC-EGR-06` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EGR-CFG-001` | `DOM` / `SYS.1` | `VAR-CVAN-001` shall enable diesel high-EGR map and cooler-bypass; `VAR-PSUV-001` shall enable hybrid cooled-EGR map; `VAR-CEV-001` shall disable all EGR SWCs | Variant topology follows [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) | ASIL-B *(illustrative)* / P0 | `REQ-PT-CFG-001`..`003`; `ECU-PT-EGR` | `ATP-EGR-001`, `STP-EGR-003` | `UC-EGR-01`, `UC-EGR-02` |
| `REQ-PT-EGR-CFG-002` | `SYS.2` | Signed configuration shall bind valve type (electric vs vacuum solenoid), spring-return orientation, orifice area and differential-pressure sensor range at secure boot | Prevents wrong valve calibration after zonal SW update | ASIL-B *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-EGR` | `STP-EGR-003`, `ITP-EGR-003` | `UC-EGR-06` |
| `REQ-PT-EGR-CFG-003` | `SWE.2` | Variant mismatch between `ECU-PT-EGR` valve dataset and `ECU-PT-ECM` emissions calibration shall inhibit EGR enable and report a configuration fault to `ECM` | Single consistent emissions envelope | ASIL-B *(illustrative)* / P1 | `REQ-PT-CFG-006`; `ECU-PT-ECM` | `STP-EGR-003`, `ITP-EGR-002` | `UC-EGR-01` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EGR-IF-001` | `SWE.2` | `ECM_EgrRateReq` on PT-CAN FD shall carry target EGR rate in percent and requested valve position in percent, IEC 60559 little-endian, E2E Profile 11 for <= 8-byte PDU or Profile 4 for extended PDU, plus SecOC MAC | Matches AUTOSAR E2E profile-by-payload rule [S-17][S-46] | ASIL-B *(illustrative)* / P0 | `REQ-PT-IF-005`; `ECU-PT-ECM`; `ECU-PT-EGR` | `ITP-EGR-001`, `UTP-EGR-001` | `UC-EGR-01` |
| `REQ-PT-EGR-IF-002` | `SWE.2` | `EGR_ActualPos` (percent), `EGR_DiffPress` (kPa), `EGR_Temp` (deg C) and `EgrFlowDeviation_Raw` shall be returned from `ZCU-FR` to `ECU-PT-ECM` with E2E CRC, counter and timestamp | Raw evidence for `ECM` flow model and OBD/OBM maturity | ASIL-B/QM *(illustrative)* / P0 | `REQ-PT-IF-005`; `ECU-PT-ECM` | `ITP-EGR-001`, `ITP-EGR-002` | `UC-EGR-03`, `UC-EGR-05` |
| `REQ-PT-EGR-IF-003` | `SWE.2` | EGR valve solenoid and cooler-bypass actuator shall use LIN 2.2A / ISO 17987 frames with checksum, frame counter and `ZCU_FR_Heartbeat` supervision; loss de-energises valve closed | Deterministic zonal bus with passive-safe fail-down | ASIL-B *(illustrative)* / P0 | `REQ-PT-IF-005`; `ECU-PT-EGR` | `STP-EGR-001`, `ITP-EGR-001` | `UC-EGR-04` |
| `REQ-PT-EGR-IF-004` | `SYS.2` | No SOME/IP service shall carry `ECM_EgrRateReq`, `EGR_ActualPos` or any EGR actuator command; SOME/IP is permitted only for non-safety workshop/telemetry mirrors | G-11 / G-15: Ethernet is supervisory only, never in the powertrain closed loop | ASIL-B / SEC / P0 | `G-11`, `G-15`; `REQ-PT-IF-006` | `STP-EGR-004`, `ITP-EGR-003` | `UC-EGR-01` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EGR-ENV-001` | `HWE` | `ZCU-FR` EGR I/O shall satisfy UN R10 EMC immunity/emissions and ISO 16750-1:2023 / ISO 16750-2:2023 electrical loads for under-hood installation *(standard scope; test levels per OEM)* | Ignition and solenoid switching EMI environment | QM/ASIL-B *(illustrative)* / P0 | `REQ-PT-ENV-001`..`003`; `ECU-PT-EGR` | `STP-EGR-002`, `ATP-EGR-003` | `UC-EGR-01`, `UC-EGR-04` |
| `REQ-PT-EGR-ENV-002` | `HWE` | EGR actuator output shall default to de-energised closed during `PWR-LV-CRITICAL` cold-crank dip and on supply undervoltage below 6 V *(illustrative)* | Prevents valve chatter or stuck-open on low supply | ASIL-B *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-PT-EGR` | `STP-EGR-002`, `ITP-EGR-002` | `UC-EGR-04`, `UC-PT-11` |
| `REQ-PT-EGR-ENV-003` | `HWE` | Zonal EGR channel shall meet 105 deg C under-hood ambient class *(illustrative)* and LV 124 thermal/electrical classes with coking-tolerant connector selection | Exhaust-plenum radiant heat and vibration | ASIL-B *(illustrative)* / P1 | `REQ-PT-ENV-001`, `REQ-PT-ENV-003` | `STP-EGR-002` | `UC-EGR-02` |
| `REQ-PT-EGR-ENV-004` | `HWE` | Zonal channel quiescent contribution shall stay aligned with the <= 25 mA aggregate D1 target *(illustrative)* and <= 100 uA standby share *(assumption, G-14)* | Fleet parked-energy budget | QM / P2 | `REQ-PT-ENV-004`; `ECU-PT-EGR` | `ATP-EGR-003`, `STP-EGR-002` | `UC-PT-11` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping, ISO 26262 work products). Every development artefact carries `**Status**: Approved` before its paired test plan executes, and every `**Implements**:` directive names requirement or design IDs from the immediately preceding development level. Local toolchain names (`spec-kit-v-model` v0.7.2, `.specify/`, `.opencode/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`) are plain-code references only, never links.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | `**Implements**:` target | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-EGR-001` Domain intent | Zonal EGR actuation with homologated emissions supervision split across `ZCU-FR` and `ECU-PT-ECM`; UN R154/UN R83 OBD plus UN R180 OBM | `ATP-EGR-001`, `ATP-EGR-003` | `REQ-PT-EGR-FUN-003`, `REQ-PT-EGR-DIA-001`, `REQ-PT-EGR-DIA-003` | **Status**: Approved |
| `SYS.1` | `SYS1-EGR-001` Stakeholder + safety goal | `SG-PT-EGR-001`: zonal EGR fault shall not create uncontrolled intake dilution or drivability loss; legal OBD/OBM/MIL/IUPR ownership allocated to `ECM` | `ATP-EGR-002`, `ATP-EGR-003` | `DOM-EGR-001` | **Status**: Approved |
| `HAZ` | `HAZ-EGR-001` HARA / hazard analysis | Unintended EGR valve opening at low load (stall/surge), stuck-open on ZCU loss, flow under-read masking NOx exceedance; ASIL-B *(illustrative pending OEM HARA)* | `ATP-EGR-002` | `SYS1-EGR-001` | **Status**: Approved |
| `SYS.2` | `SYS2-EGR-001` TSR + allocation | Allocate valve position loop, cooler bypass and raw evidence relay to `ZCU-FR`; heartbeat/E2E/SecOC and passive-safe closed default; G-03/G-12 ownership | `STP-EGR-001`, `STP-EGR-003`, `STP-EGR-004` | `SYS1-EGR-001`, `REQ-PT-EGR-SAF-002` | **Status**: Approved |
| `HWE` | `HWE-EGR-001` Hardware requirements | `S32K3`-class zonal MCU partition, LIN 2.2A valve driver with de-energise-to-close output, differential-pressure ADC, read-back, WdgM/PMIC, 105 deg C class | `STP-EGR-002` | `SYS2-EGR-001`, `REQ-PT-EGR-ENV-001`..`004` | **Status**: Approved |
| `SWE.1` | `SWE1-EGR-001` SSR | E2E CRC/counter/timeout checks, valve stall debounce, passive-safe closed state, raw evidence contract, Dem local-only events | `ITP-EGR-001`, `ITP-EGR-002` | `SYS2-EGR-001`, `REQ-PT-EGR-SAF-003`, `REQ-PT-EGR-DIA-002` | **Status**: Approved |
| `SWE.2` | `SWE2-EGR-001` SW architecture | 4 AUTOSAR CP R24-11 SWCs on `ZCU-FR`: `SWC-PT-EGR-VALVE-CTL`, `SWC-PT-EGR-FLOW-EST`, `SWC-PT-EGR-OBD-RELAY`, `SWC-PT-EGR-ZCU-IO`; FFI from QM body SWCs | `ITP-EGR-003`, `ITP-EGR-004` | `SWE1-EGR-001`, `REQ-PT-EGR-SEC-002` | **Status**: Approved |
| `SWE.3` | `SWE3-EGR-001` Module / detailed design | `EgrPosCtl_Run`, `CoolerBypass_Run`, `FlowPlaus_Run`, `ObdEvidence_Run`, `ZcuIoSup_Run` with bounded state machines and explicit status enums | `UTP-EGR-001`, `UTP-EGR-002` | `SWE2-EGR-001`, `REQ-PT-EGR-PERF-003` | **Status**: Approved |
| `SWE.4` | `SWE4-EGR-001` Code-level design | Static allocation, bounded loops, dual-inverted valve-enable words, E2E return-code check before actuation, MISRA C:2025 / CERT C | `UTP-EGR-003` | `SWE3-EGR-001`, `REQ-PT-EGR-SAF-004` | **Status**: Approved |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-EGR-001`..`003` | `DOM-EGR-001`, `SYS1-EGR-001`, `HAZ-EGR-001` | `REQ-PT-EGR-FUN-003`, `REQ-PT-EGR-DIA-001`, `REQ-PT-EGR-DIA-003` | `**Status**: Approved` on `SYS.1` | Vehicle OBD/OBM drive cycles prove `ECM`/`PCM` sole legal ownership; unencrypted IUPR/NOx/EGR evidence present at OBD port |
| System | `STP-EGR-001`..`004` | `SYS2-EGR-001`, `HWE-EGR-001` | `SYS2-EGR-001`, `HWE-EGR-001`, `REQ-PT-EGR-IF-004` | `**Status**: Approved` on `HWE` | ZCU heartbeat loss closes valve < 100 ms; SecOC replay dropped; no SOME/IP in torque/actuator loop |
| Integration | `ITP-EGR-001`..`004` | `SWE1-EGR-001`, `SWE2-EGR-001` | `SWE1-EGR-001`, `SWE2-EGR-001`, `REQ-PT-EGR-DIA-004` | `**Status**: Approved` on `SWE.2` | E2E P11/P4 faults, raw evidence DID read, `0x29`/`0x27` access and RID `0x0304` standstill interlock pass |
| Unit | `UTP-EGR-001`..`003` | `SWE3-EGR-001`, `SWE4-EGR-001` | `SWE3-EGR-001`, `SWE4-EGR-001`, `REQ-PT-EGR-SAF-004` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; inverted-enable mismatch forces closed valve; 100 percent branch coverage on ASIL-B guards *(illustrative target)* |

```mermaid
flowchart LR
  DOM["DOM EGR 001"] --> S1["SYS1 EGR 001"]
  S1 --> HAZ["HAZ EGR 001"]
  HAZ --> S2["SYS2 EGR 001"]
  S2 --> HWE["HWE EGR 001"]
  S2 --> W1["SWE1 EGR 001"]
  W1 --> W2["SWE2 EGR 001"]
  W2 --> W3["SWE3 EGR 001"]
  W3 --> W4["SWE4 EGR 001"]
  ATP["ATP EGR 001 to 003"] -. verifies .-> S1
  STP["STP EGR 001 to 004"] -. verifies .-> S2
  STP -. verifies .-> HWE
  ITP["ITP EGR 001 to 004"] -. verifies .-> W2
  UTP["UTP EGR 001 to 003"] -. verifies .-> W4
```

---

## 5. ECU Context and Software Architecture

### 5.1 Context boundary and signal/power path

```mermaid
flowchart TD
    ECM["ECU PT ECM or PCM homologated emissions owner"] -->|"CAN FD E2E SecOC EgrRateReq"| ZCU["ZCU FR hosting ECU PT EGR"]
    ZCU -->|"LIN 2.2A valve and bypass drive"| ACT["EGR valve and cooler bypass actuator"]
    ACT -->|"Position and differential pressure feedback"| ZCU
    ZCU -->|"CAN FD E2E raw evidence and local faults"| ECM
    ECM -->|"OBD DTC MIL IUPR OBM status"| DIAG["OBD port via ECU NW DIAG unencrypted"]
    ZCU -->|"Heartbeat and supply status"| PWR["ECU EN EFUSE and PWR LV CRITICAL"]
    HPC["HPC CENTRAL policy only no EGR authority"] -. advisory .-> ECM
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer on ZCU FR"]
        S1["SWC PT EGR VALVE CTL ASIL B"]
        S2["SWC PT EGR FLOW EST ASIL B QM"]
        S3["SWC PT EGR OBD RELAY QM"]
        S4["SWC PT EGR ZCU IO ASIL B"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E P11 and P4"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        COM["CAN FD COM and PduR"]
        LIN["LinSM and LinIf"]
        DEM["Dem and DCM"]
        WDGM["WdgM alive and logical"]
    end
    subgraph HW["Zonal Hardware"]
        DRV["Solenoid driver with read back"]
        ADC["Differential pressure and temp ADC"]
        HSM["HSM secure boot"]
    end
    S1 --> E2E --> COM
    S2 --> SECOC --> COM
    S3 --> DEM
    S4 --> LIN --> DRV
    ADC --> S2
    S4 --> WDGM
    HSM --> SECOC
```

### 5.2 Operating-mode state machine

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT : secure_boot_and_signed_dataset_ok
    LV_BOOT --> PASSIVE_SAFE : boot_or_signature_fail
    INIT --> EG_ACTIVE : ecm_request_valid_and_heartbeat_fresh
    INIT --> PASSIVE_SAFE : e2e_or_config_mismatch
    EG_ACTIVE --> BYPASS : cold_or_hot_cooler_guard
    BYPASS --> EG_ACTIVE : temperature_recovered
    EG_ACTIVE --> COKING_LIMIT : flow_deviation_above_threshold
    COKING_LIMIT --> EG_ACTIVE : trimmed_within_map
    EG_ACTIVE --> PASSIVE_SAFE : zcu_heartbeat_lost_or_stall
    BYPASS --> PASSIVE_SAFE : supply_undervoltage
    PASSIVE_SAFE --> INIT : fault_cleared_and_ecm_enable
    PASSIVE_SAFE --> [*]
```

**Trace:** `REQ-PT-EGR-SAF-001`, `REQ-PT-EGR-IF-001`..`004`, `UC-EGR-01`..`UC-EGR-06`.

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies block architecture, decision flowchart, interaction sequence and state or timing view, with explicit inputs/outputs, scheduling, calibration, failure modes and DTC/UDS ownership.

### 6.1 `SWC-PT-EGR-VALVE-CTL` — EGR Valve Closed-Loop Positioning

**ASIL:** B *(illustrative)* · **Partition:** AUTOSAR CP R24-11 ASIL-B on `ZCU-FR` · **Function:** convert `ECM_EgrRateReq` to bounded valve command, close position loop and enforce dual-inverted safety enable.

#### Block architecture

```mermaid
flowchart LR
    REQ["E2E checked EgrRateReq and ActualPos"] --> MAP["EGR rate to valve map"]
    MAP --> LIMIT["Rate limiter and stop guards"]
    LIMIT --> PID["Bounded positional controller"]
    PID --> INV["Dual inverted safety enable"]
    INV --> DRV["LIN duty command and read back"]
    DRV --> STALL["Stall and deviation detector"]
    STALL --> DEM["Local Dem event and ECM raw fault"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["EgrPosCtl_Run 20 ms"] --> E2E["E2E and SecOC valid"]
    E2E -->|no| SAFE["De energise valve closed and Dem event"]
    E2E -->|yes| INV["Dual inverted enable agrees"]
    INV -->|no| SAFE
    INV -->|yes| HB["ZCU heartbeat and supply OK"]
    HB -->|no| SAFE
    HB -->|yes| CMD["Compute bounded valve command"]
    CMD --> STALL["Position deviation within 10 pct for 200 ms"]
    STALL -->|no| FAULT["Stall flag to ECM and close valve"]
    STALL -->|yes| OUT["Publish EGR_ActualPos with E2E"]
    SAFE --> DEM["Report local zonal Dem event"]
    FAULT --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ECM as "ECU PT ECM"
    participant RTE as "RTE E2E and SecOC"
    participant CTL as "SWC PT EGR VALVE CTL"
    participant IO as "SWC PT EGR ZCU IO"
    participant ACT as "EGR valve actuator"
    ECM->>RTE: "ECM_EgrRateReq CAN FD E2E P11 plus SecOC"
    RTE->>CTL: "Verified rate request and E2E status"
    alt E2E or heartbeat fail
        CTL->>IO: "Valve de energise to closed"
        CTL->>ECM: "EgrActuatorFault raw evidence only"
    else request valid
        CTL->>IO: "Bounded position duty and inverted enable"
        IO->>ACT: "LIN 2.2A frame with checksum and counter"
        ACT-->>IO: "Position feedback"
        IO-->>CTL: "Read back and position feedback"
        CTL->>ECM: "EGR_ActualPos with E2E CRC and counter"
    end
```

#### State / timing view (20 ms task cage)

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> CHECK : tick_20ms
    CHECK --> CONTROL : e2e_and_enable_ok
    CHECK --> CLOSED : e2e_or_enable_fail
    CONTROL --> MONITOR : command_applied
    MONITOR --> IDLE : feedback_plausible
    MONITOR --> CLOSED : stall_or_timeout
    CLOSED --> IDLE : fault_cleared
```

| Aspect | Specification |
|---|---|
| Inputs | `ECM_EgrRateReq` (percent), `EngineSpeed_Rpm`, `EGR_ActualPos_Pct`, `ZCU_FR_Heartbeat`, `SupplyVoltage_V`, `E2E_Status` |
| Outputs | `EGR_ValveDuty_Pct`, `EGR_ActualPos` (percent), `EgrActuatorFault`, `EgrValveEnable` / `EgrValveEnableInv` |
| Scheduling | 20 ms periodic *(illustrative)*; WCET 2 ms *(assumption)*; WdgM alive supervision 20 ms *(illustrative)* |
| Calibration | `EgrRateToPosMap`, `ValveSlewRate_PctPerMs`, `PosStall_Threshold_Pct` *(illustrative 10 pct)*, `PosStall_Debounce_ms` *(illustrative 200 ms)*, `ClosedStop_Pct` — all *(illustrative)* bound to signed dataset |
| Failure modes | Linkage coking, solenoid open/short, vacuum leak, position sensor stuck-at, LIN slave timeout, E2E counter jump |
| DTC / UDS | Local Dem `EgrActuatorStall` and `EgrZcuHeartbeatLoss` only; **no OBD `P0401`/`P0402` here** — owned by `ECU-PT-ECM`; DID `0xF4E1` valve position; RID `0x0304` standstill sweep |

### 6.2 `SWC-PT-EGR-FLOW-EST` — Differential-Pressure Flow Estimation and Coking Adaptation

**ASIL:** B/QM *(illustrative)* · **Function:** estimate EGR mass flow from differential pressure, temperature and orifice map; detect coking drift and publish raw deviation evidence.

#### Block architecture

```mermaid
flowchart LR
    DP["Differential pressure kPa"] --> FILT["Bounded low pass filter"]
    TEMP["EGR temperature deg C"] --> DENS["Density correction"]
    FILT --> FLOW["Orifice flow equation"]
    DENS --> FLOW
    FLOW --> COMP["Compare to ECM expected flow"]
    COMP --> ADAPT["Bounded coking trim"]
    ADAPT --> EVID["EgrFlowDeviation_Raw"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["FlowPlaus_Run 20 ms"] --> SENS["DP and temp in calibrated range"]
    SENS -->|no| INVALID["Publish SensorInvalid evidence"]
    SENS -->|yes| EST["Compute EGR mass flow g s"]
    EST --> COMP["Deviation vs expected flow map small"]
    COMP -->|no| TRIM["Update bounded coking trim"]
    COMP -->|yes| PUB["Publish raw flow and trim with E2E"]
    TRIM --> PUB
    INVALID --> DEM["Local Dem EgrSensorRange"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "DP and EGR temp sensors"
    participant EST as "SWC PT EGR FLOW EST"
    participant RELAY as "SWC PT EGR OBD RELAY"
    participant ECM as "ECU PT ECM"
    SENS->>EST: "Differential pressure kPa and temperature deg C"
    EST->>EST: "Density correction and orifice mass flow estimate"
    EST->>RELAY: "EgrFlowEst g s and EgrFlowDeviation_Raw"
    RELAY->>ECM: "CAN FD E2E raw evidence for OBD OBM maturity"
    Note over RELAY,ECM: "ECM alone generates P0401 P0402 IUPR and OBM status"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> MEASURE : sensors_valid
    INIT --> SENSOR_FAULT : range_error
    MEASURE --> ADAPT : deviation_persistent
    MEASURE --> PUBLISH : deviation_within_map
    ADAPT --> PUBLISH : trim_bounded
    PUBLISH --> MEASURE : tick_20ms
    SENSOR_FAULT --> INIT : sensor_recovered
```

| Aspect | Specification |
|---|---|
| Inputs | `EGR_DiffPress_kPa`, `EGR_Temp_degC`, `EngineSpeed_Rpm`, `IntakeMAF_gps` from `ECU-PT-ECM` |
| Outputs | `EgrFlowEst_gps`, `EgrFlowDeviation_Raw`, `EgrCokingTrim_Pct`, `EgrSensorInvalid` |
| Scheduling | 20 ms periodic *(illustrative)*; bounded fixed-point or floating-point polynomial *(assumption)*; WCET 1.5 ms *(assumption)* |
| Calibration | `OrificeArea_cm2`, `DischargeCoeff`, `FlowFilter_Tau_ms`, `CokingTrim_Max_Pct` *(illustrative 15 pct)*, `Deviation_Threshold_Pct` *(illustrative 20 pct)* — all *(illustrative)* |
| Failure modes | Differential-pressure hose blockage, condensation ice, sensor offset drift, coking, exhaust pulse ripple aliasing |
| DTC / UDS | Local Dem `EgrSensorRange` / `EgrCokingTrimLimit`; DID `0xF4E2` differential pressure, `0xF4E3` flow deviation *(illustrative)* |

### 6.3 `SWC-PT-EGR-OBD-RELAY` — G-03 / G-12 Legal Ownership Firewall and OBM Evidence Relay

**ASIL:** QM *(illustrative)* · **Function:** package raw EGR evidence for `ECU-PT-ECM` OBD/OBM/IUPR maturity and prohibit local regulatory output.

#### Block architecture

```mermaid
flowchart LR
    RAW["Raw flow valve and duty evidence"] --> AGG["Per trip evidence aggregator"]
    AGG --> OWN["Ownership gate no MIL no IUPR"]
    OWN --> E2E["E2E P4 evidence PDU"]
    E2E --> ECM["ECU PT ECM"]
    OWN --> DEM["Local zonal Dem only"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ObdEvidence_Run 100 ms"] --> OWN["Request is local Dem or raw evidence"]
    OWN -->|"MIL or IUPR or OBD DTC request"| DENY["Reject and log ownership violation"]
    OWN -->|raw evidence| AGG["Aggregate time resolved EGR evidence"]
    AGG --> CHECK["E2E and SecOC context valid"]
    CHECK -->|no| DROP["Drop frame and local Dem event"]
    CHECK -->|yes| SEND["Publish raw evidence to ECM"]
    DENY --> DEM["Local security and compliance event"]
    DROP --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant EST as "SWC PT EGR FLOW EST"
    participant RELAY as "SWC PT EGR OBD RELAY"
    participant ECM as "ECU PT ECM"
    participant TEST as "Workshop or authority tester"
    EST->>RELAY: "EgrFlowDeviation_Raw and time resolved valve duty"
    RELAY->>ECM: "CAN FD E2E raw evidence PDU"
    ECM->>ECM: "Mature P0401 P0402 IUPR and UN R180 OBM status"
    TEST->>ECM: "UDS 0x19 or OBD Classic or SAE J1979-2 OBDonUDS"
    ECM-->>TEST: "Unencrypted OBD OBM and IUPR data"
    Note over RELAY: "ECU PT EGR never answers regulatory OBD service"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> AGGREGATE : tick_100ms
    AGGREGATE --> PUBLISH : evidence_buffered
    AGGREGATE --> VIOLATION : regulatory_output_requested
    PUBLISH --> IDLE : e2e_protected
    VIOLATION --> IDLE : rejection_logged
```

| Aspect | Specification |
|---|---|
| Inputs | `EgrFlowDeviation_Raw`, `EGR_ValveDuty_Pct`, `EgrActuatorFault`, `EgrSensorInvalid` |
| Outputs | `EgrEvidence_PDU` to `ECU-PT-ECM` only; no MIL, no IUPR, no OBD port publication |
| Scheduling | 100 ms aggregation *(illustrative)*; event-driven on fault edge; QM partition with FFI from ASIL-B path |
| Calibration | `EvidenceWindow_ms` *(illustrative 100 ms)*, `FlowDeviation_MaturityCounter` — owned by `ECU-PT-ECM` homologation dataset |
| Failure modes | Evidence PDU loss, timestamp mismatch, duplicate counter, unauthorised diagnostic write attempting to set MIL |
| DTC / UDS | No OBD DTC in this SWC; local `ComplianceOwnershipViolation` event; OBD/OBM/UDS responses served exclusively by `ECU-PT-ECM` |

### 6.4 `SWC-PT-EGR-ZCU-IO` — Zonal Heartbeat, Passive-Safe Output and Diagnostic Gateway

**ASIL:** B *(illustrative)* · **Function:** supervise `ZCU-FR` heartbeat, supply and LIN actuator bus; enforce de-energise-to-closed default; route UDS and OTA safely.

#### Block architecture

```mermaid
flowchart LR
    HB["ZCU heartbeat and supply monitor"] --> SAFE["Dual inverted output gate"]
    LIN["LIN 2.2A schedule and checksum"] --> SAFE
    SAFE --> DRV["Valve and bypass outputs with read back"]
    UDS["DCM routed UDS 0x29 or 0x27"] --> INTER["Actuator routine interlock"]
    INTER --> SAFE
    HSM["HSM secure boot and signed dataset"] --> SAFE
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ZcuIoSup_Run 10 ms"] --> SUPPLY["Supply above 6 V and heartbeat fresh"]
    SUPPLY -->|no| CLOSE["De energise outputs to closed default"]
    SUPPLY -->|yes| READ["Independent output read back agrees"]
    READ -->|no| CLOSE
    READ -->|yes| LINOK["LIN checksum and counter valid"]
    LINOK -->|no| CLOSE
    LINOK -->|yes| PASS["Pass enabling gate to VALVE CTL"]
    CLOSE --> DEM["Report local zonal Dem event"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PWR as "ECU EN EFUSE and supply"
    participant IO as "SWC PT EGR ZCU IO"
    participant TEST as "Authorised tester via ECU NW CGW"
    participant ACT as "EGR valve and bypass"
    PWR->>IO: "Supply voltage and cold crank status"
    IO->>IO: "Check heartbeat and dual inverted enable"
    alt Supply dip or heartbeat loss
        IO->>ACT: "De energise to closed passive safe"
    else nominal
        TEST->>IO: "UDS 0x29 Authentication then RID 0x0304 at standstill"
        IO->>ACT: "Controlled sweep with engine off interlock"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> SUPERVISE
    SUPERVISE --> ENABLED : supply_heartbeat_readback_ok
    SUPERVise --> CLOSED : fault_detected
    ENABLED --> SERVICE : uds_authenticated_and_engine_off
    SERVICE --> ENABLED : routine_completed
    ENABLED --> CLOSED : heartbeat_lost
    CLOSED --> SUPERVISE : fault_cleared
```

| Aspect | Specification |
|---|---|
| Inputs | `SupplyVoltage_V`, `ZCU_FR_Heartbeat`, `LIN_Feedback`, `OutputReadBack`, UDS requests via `ECU-NW-CGW` |
| Outputs | `EGR_ValveDrive`, `EGR_BypassDrive`, `ZcuSafeState_Flag`, local Dem events |
| Scheduling | 10 ms supervision *(illustrative)*; hardware output-disable on undervoltage; WdgM logical supervision |
| Calibration | `Heartbeat_MissCount` *(illustrative 3)*, `Heartbeat_Timeout_ms` *(illustrative 60 ms)*, `UV_Disable_V` *(illustrative 6 V)* |
| Failure modes | Stuck-high solenoid driver, LIN bus-off, output read-back mismatch, watchdog no-service, unsigned OTA slot |
| DTC / UDS | Local `EgrOutputReadbackFault`, `EgrZcuHeartbeatLoss`; `0x29` Authentication preferred over `0x27` SecurityAccess; RID `0x0304` standstill interlock |

### 6.5 MISRA C:2025 / CERT C Code-Level Guard (SWE.4 representative)

```c
/* SWE4-EGR-001: dual-inverted passive-safe valve gate, static allocation. */
#include <stdint.h>
#include <stdbool.h>

#define EGR_ENABLE_WORD   (0x5A3Cu)
#define EGR_DISABLE_WORD  (0xA5C3u)

typedef enum {
    EGR_SAFE_CLOSED = 0,
    EGR_CONTROL_ACTIVE = 1
} EgrGateState;

static uint16_t egr_enable;
static uint16_t egr_enable_inv;

EgrGateState Egr_CheckGate(bool e2e_ok, bool heartbeat_ok,
                           bool supply_ok, uint16_t cmd_duty_pct)
{
    bool inverted_pair_ok;
    EgrGateState state = EGR_SAFE_CLOSED;

    /* MISRA C:2025 Rule 10.x - explicit comparisons, no implicit narrowing. */
    inverted_pair_ok = ((egr_enable == EGR_ENABLE_WORD) &&
                        (egr_enable_inv == EGR_DISABLE_WORD));

    if (e2e_ok && heartbeat_ok && supply_ok && inverted_pair_ok &&
        (cmd_duty_pct <= 100u)) {
        state = EGR_CONTROL_ACTIVE;
    } else {
        egr_enable = 0u;
        egr_enable_inv = 0u;     /* fail-safe: de-energise valve closed */
    }
    return state;
}
```

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `P0401` Insufficient EGR flow | Measured flow below map after maturity | **`ECU-PT-ECM` / `PCM` only** | `ECM` torque derate and MIL per UN R154/UN R83 | Unencrypted OBD and UN R180 OBM data via `ECM`; `ECU-PT-EGR` supplies raw evidence |
| `P0402` Excessive EGR flow | Measured flow above map after maturity | **`ECU-PT-ECM` / `PCM` only** | `ECM` closes EGR request and derates | IUPR and OBDonUDS `0x19` served by `ECM` |
| `P0409` EGR sensor circuit | Differential-pressure electrical fault | **`ECU-PT-ECM`** using zonal raw evidence | EGR disabled, `ECM` fallback map | OBD DTC owned by `ECM`; local zonal Dem `EgrSensorRange` in `ECU-PT-EGR` |
| `EgrActuatorStall` (local Dem) | Position deviation > 10 pct for > 200 ms *(illustrative)* | `SWC-PT-EGR-VALVE-CTL` | Valve de-energised closed; `EgrActuatorFault` to `ECM` | UDS `0x19` local Dem only; DID `0xF4E1`, `0xF4E2` |
| `EgrZcuHeartbeatLoss` (local Dem) | 3 missed `ZCU_FR_Heartbeat` / 60 ms *(illustrative)* | `SWC-PT-EGR-ZCU-IO` | Passive-safe closed valve; `ECM` derate | `0x19` after zonal recovery; no MIL from `ECU-PT-EGR` |
| `EgrOutputReadbackFault` (local Dem) | Independent read-back disagrees with command | `SWC-PT-EGR-ZCU-IO` | Closed valve, watchdog no-service in safe state | `0x29` Authentication or `0x27` SecurityAccess required for RID `0x0304` |
| `ComplianceOwnershipViolation` (local event) | Attempt to assert MIL/IUPR or OBD port data from ZCU | `SWC-PT-EGR-OBD-RELAY` | Request denied; event logged to IDS mirror | Enforces `G-03` and `G-12` firewall |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-03 / G-12 — OBD, OBM and IUPR legal ownership.** The domain web-evidence [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) records that UN R154 [2026/1130] §5.10 and UN R83 §4.10 require an OBD system able to detect deterioration over vehicle life with unencrypted in-use-performance data, and UN R180 §7.8 requires time-resolved NOx and auxiliary signals plus OBM status at the standard OBD port ([UNECE ECE/TRANS/WP.29/2026/37](https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf)). Live web verification on 2026-12-26 confirmed UN R180 §7.3.1 monitoring status values 'Normal', 'Intermediate' and 'Error', Supplement 1 (ECE/TRANS/WP.29/2026/157) Annex 5 user warnings and inducement, and [SAE J1979-2:202604 OBDonUDS](https://www.sae.org/standards/j1979-2_202604-e-e-diagnostic-test-modes-obdonuds) plus [CARB J1979-2 guidance](https://ww2.arb.ca.gov/sae-j1979-2-guidance) (2027 engine model year transition). Consequently `ECU-PT-EGR` is explicitly a **raw-evidence zonal actuator**, not an OBD/OBM authority; `REQ-PT-EGR-DIA-001` and `REQ-PT-EGR-DIA-003` enforce that split.
2. **G-11 — no SOME/IP in the torque or EGR actuator loop.** AUTOSAR [EXP_AIPowertrain](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) defines fast/slow torque paths and powertrain coordinator interfaces on Classic Platform, while [Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [Adaptive Platform overview](https://www.autosar.org/standards/adaptive-platform) place Signal-to-Service Translation between signal-based CP and SOME/IP AP domains. `REQ-PT-EGR-IF-004` therefore prohibits SOME/IP for `ECM_EgrRateReq` and actuator commands.
3. **E2E profile selection and SecOC optionality.** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) defines Profile 4 (16-bit counter, 32-bit CRC, 32-bit Data ID, 16-bit length) and Profile 11 (4-bit counter, CRC-8-SAE J1850, 12/16-bit Data ID); [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) defines PDU-level MAC and freshness. Both are optional features, so their use on `ZCU-FR` EGR PDUs is a project design decision, not a standard mandate.
4. **ISO 14229-1:2026 diagnostic security split.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI certificate exchange APCE or challenge-response ACR) as distinct services. `REQ-PT-EGR-SEC-003` selects `0x29` as preferred with `0x27` fallback for legacy tools; they are never conflated.
5. **Catalogue deviations and calibration ledger.** The master catalogue lists `ECU-PT-EGR` as `ZCU-FR` / `S32K3` / `LIN / CAN FD` / `ASIL-B` / `ZCU`, consistent with `G2`, but does not specify: (a) the `ECM`/`PCM` legal OBD/OBM/IUPR ownership boundary (`G-03`); (b) UN R180 data-object handoff and SAE J1979-2 migration (`G-12`); (c) passive-safe spring-return valve orientation; (d) µA-class standby contribution versus 2–5 mA legacy quiescent (`G-14`). Open calibration ledger: `ValveSlewRate_PctPerMs`, `PosStall_Threshold_Pct`, `PosStall_Debounce_ms`, `OrificeArea_cm2`, `CokingTrim_Max_Pct`, `Heartbeat_Timeout_ms`, `UV_Disable_V`, `EvidenceWindow_ms` and `P0401/P0402` maturity counters *(all illustrative)* require OEM emissions and zonal sign-off before production release.

---

## References

All sources accessed **2026-12-26**:

1. UNECE, UN Regulation No. 154 [2026/1130] — criteria emissions, WLTP and OBD — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202601130 (accessed 2026-12-26)
2. UNECE, UN Regulation No. 83 — Addendum 82 (R083r5am17e), OBD and IUPR — https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf (accessed 2026-12-26)
3. UNECE, Proposal for a new UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data (ECE/TRANS/WP.29/2026/37) — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
4. UNECE, Proposal for Supplement 1 to UN Regulation No. 180 (OBM) (ECE/TRANS/WP.29/2026/157) — https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf (accessed 2026-12-26)
5. SAE J1979-2:202604 — E/E Diagnostic Test Modes: OBDonUDS — https://www.sae.org/standards/j1979-2_202604-e-e-diagnostic-test-modes-obdonuds (accessed 2026-12-26)
6. California Air Resources Board, Guidance for Engines Using the SAE J1979-2 (OBDonUDS) Protocol — https://ww2.arb.ca.gov/sae-j1979-2-guidance (accessed 2026-12-26)
7. SAE J2012:202509 — Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
8. ISO 15031-6:2015 — Road vehicles — Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html?browse=tc (accessed 2026-12-26)
9. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
10. ISO 26262-3:2018 — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
11. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
12. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
13. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
14. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
15. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
16. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
17. AUTOSAR FO R24-11 — Technical Report on AUTOSAR Features (FO_TR_FEAT_00105 Powertrain) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
18. AUTOSAR — Adaptive Platform overview and Signal-to-Service Translation — https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-26)
19. UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
20. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)

