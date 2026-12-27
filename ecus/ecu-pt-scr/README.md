# ECU-PT-SCR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-scr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-scr.md).

# ECU-PT-SCR — Exhaust Aftertreatment / SCR Controller Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-SCR` · **Canonical name:** Exhaust Aftertreatment / SCR Controller · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `WEB-B` — `ZCU-RR` / `S32K3` / `CAN FD / LIN` / `ASIL-B` / `ZCU`
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · **Reality ledger:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) gap `G-03`, `G-12`
**Governing documents:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA, emissions homologation and calibration sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-SCR` is the zonal-hosted selective catalytic reduction (SCR) dosing and aftertreatment controller on `ZCU-RR` for diesel and NOx-controlled hybrid variants. It drives the diesel exhaust fluid (DEF) dosing module and DEF tank heater/pump, reads upstream and downstream NOx sensors, SCR catalyst and exhaust temperatures, DEF level/quality/temperature, and closes the **local dosing and thermal loop** within the zonal auxiliary window *(illustrative 50–300 ms per `REQ-PT-PERF-005`)*. Following web-evidence gap `G-03`, **legal OBD/OBM monitoring ownership, MIL logic, IUPR numerators/denominators, NOx/PM OBM status, driver warnings and inducement remain with the homologated emissions controller `ECU-PT-ECM` / `ECU-PT-PCM`**; `ECU-PT-SCR` supplies raw, time-resolved NOx, dosing and DEF evidence to `ECM` for UN R180 §7.8 OBM (`G-12`) and never generates regulated OBD DTCs or publishes unencrypted OBD/OBM data on the OBD port.

**Working concept in one paragraph.** After HSM-backed authenticated secure boot and signed variant binding, `ZCU-RR` verifies CAN FD heartbeat from `ECU-PT-ECM` and E2E/SecOC-protected `ECM_DefDoseReq` (target DEF mass flow or NH3/NOx ratio). The SCR controller computes bounded dosing duty from exhaust mass flow, catalyst temperature and NOx sensor feedback, enforces a low-temperature dosing inhibit to prevent DEF crystallisation and ammonia slip, and returns `SCR_ActualDose_gps`, `SCR_NoxUpstream_ppm`, `SCR_NoxDownstream_ppm`, `SCR_CatTemp_degC` and `DEF_Level_Pct` with E2E protection. On ZCU heartbeat loss, NOx sensor fault, DEF empty/frozen, dosing-line blockage or supply fault, the dosing valve is **de-energised closed (passive-safe)**, DEF heaters default off unless needed for freeze protection, and raw fault evidence is sent to `ECM`, which alone matures OBD/OBM status, sets the MIL, increments IUPR and applies torque derate or UN R180 Annex 5 driver warning/inducement. No SOME/IP service may carry dosing or torque signals (`G-11`).

### 1.1 Placement gate G1–G5 decision for `ECU-PT-SCR`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-SCR` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Not triggered.** SCR conversion dynamics are seconds-scale catalyst kinetics; no torque or HVIL loop closes here | No `EDGE-LOCAL` dedicated box required |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Triggered.** DEF dosing valve, tank heater, NOx sensors and exhaust temperature sensors sit in rear underbody served by `ZCU-RR` | Host local dosing loop and sensor conditioning on `ZCU-RR` `S32K3`-class MCU with passive-safe closed dosing |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Not triggered** for dosing; NOx/PM/thermal trade-off and regulatory compliance stay with `ECM`/`PCM` | `HPC-CENTRAL` not granted dosing or OBD authority |
| `G4` | Shared / split logic with supervisor | **Triggered.** Split between zonal dosing actuator closure and homologated emissions/OBM supervision in `ECM` | Explicit ownership split: `ZCU-RR` = dosing + raw evidence; `ECM` = OBD/OBM/IUPR/MIL/inducement |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Partially triggered.** NOx sensor control and DEF dosing characterisation are supplier-certified datasets bound at boot | Signed dataset on `ZCU-RR` checksummed by `ECM` at start-up |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `ZCU-RR` rear zonal controller, shared with rear lighting/body I/O | Baseline catalogue `WEB-B`; no separate series aftertreatment ECU assumed |
| SoC class | `S32K3` class 32-bit automotive MCU with lockstep option, ADC, LIN 2.2A and CAN FD *(illustrative selection from catalogue)* | ASIL-B *(illustrative)* partition with MPU-guarded QM diagnostic and body tasks |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD PT-CAN with E2E Profile 4 (extended NOx evidence PDU) / Profile 11 (short control PDU) and SecOC, LIN 2.2A / ISO 17987 for DEF dosing/heater slaves, UDS on DoCAN via `ECU-NW-CGW` | Profile chosen per PDU per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Power / thermal envelope | 12 V nominal, 9–16 V functional range *(illustrative)*; 2–5 W steady plus DEF heater load switched externally *(assumption)*; rear underbody -40..+85 deg C board *(illustrative)*; standby <= 100 uA zonal channel share *(assumption, cf. G-14)* | Must survive `PWR-LV-CRITICAL` dip with dosing valve de-energised closed |
| Memory / CPU budget | 0.5–1 MB Flash, 64–128 KB RAM *(assumption)*; SCR task set <= 30 percent zonal CPU at 50 ms cycle *(assumption)*; FFI from rear body LIN | Static allocation in ASIL-B partition |
| Safety target | ASIL-B *(illustrative pending OEM HARA)* for uncontrolled DEF dosing / ammonia slip / exhaust-overtemperature interaction; QM for regulatory evidence relay | ISO 26262-3 goal-derived ASIL (G-01); paired with UN R154/UN R83/UN R180 legal emissions compliance |

### 1.3 Variant applicability

| Variant | `ECU-PT-SCR` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **Not instantiated.** No combustion exhaust aftertreatment | All 4 SWCs inactive; variant dataset disables `ECU-PT-SCR` |
| `VAR-PSUV-001` (Premium SUV) | Diesel or NOx-controlled hybrid with SCR + DPF, upstream/downstream NOx sensors and DEF heating *(illustrative)* | All 4 SWCs active; high NOx conversion map, ammonia-slip limiter, OBM raw evidence relay |
| `VAR-CVAN-001` (Commercial van) | Heavy-duty diesel SCR with fleet depot DEF refill, high idle duty cycle and UN R180 OBM data log *(illustrative)* | All 4 SWCs active; DEF freeze/thaw calendar, long-duration NOx/OBM evidence buffering, durability counters |

**Trace:** `REQ-PT-SCR-CFG-001`..`003`, `REQ-PT-CFG-003`, `REQ-PT-DIA-004`, `UC-PT-10`, `UC-PT-12`.

---

## 2. Use-Case Catalogue (`UC-SCR-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-SCR-01` Closed-loop DEF dosing and NH3 slip control | `ECU-PT-ECM`, `ZCU-RR`, DEF dosing valve | `ECM_DefDoseReq` on CAN FD each 50 ms *(illustrative)* | ZCU heartbeat fresh; E2E/SecOC valid; NOx and exhaust temp plausible | Dosing at commanded g/s within catalyst-temperature and NH3-slip envelope | De-energise dosing valve closed; raw fault to `ECM` | `UC-PT-10`; `REQ-PT-SCR-FUN-001` |
| `UC-SCR-02` DEF tank heating, freeze/thaw and level/quality sensing | `SWC-PT-SCR-DEF-THERM`, DEF tank sensors | Ambient below DEF freeze point or DEF concentration out of range *(illustrative)* | Tank heater and level sensor feedback valid | Heater duty bounded; frozen-DEF inhibit published; DEF quality evidence relayed | Heater off on overtemp; dosing inhibited | `UC-PT-10`; `REQ-PT-SCR-FUN-002` |
| `UC-SCR-03` Catalyst temperature model and low-temperature dosing inhibit | `SWC-PT-SCR-NOX-MODEL`, `ECU-PT-ECM` | Exhaust temperature below minimum dosing threshold *(illustrative)* | Exhaust temp sensors plausible; engine running state known | Dosing suppressed until catalyst window reached; raw `ScrDoseInhibit` flag to `ECM` | Dosing closed; no DEF crystallisation | `UC-PT-10`; `REQ-PT-SCR-FUN-003` |
| `UC-SCR-04` Zonal heartbeat loss and passive-safe dosing shutdown | `ZCU-RR` supervisor, `ECU-PT-ECM` | 3 missed `ZCU_RR_Heartbeat` frames / 60 ms *(illustrative)* | Dosing valve currently actuated | Dosing de-energised closed; `ECM` receives `ScrZcuLost` and applies derate/MIL/OBM logic | Passive-safe closed dosing; no drive-torque loss at `VCU` | `UC-PT-10`, `UC-PT-11`; `REQ-PT-SCR-SAF-001` |
| `UC-SCR-05` OBD/OBM evidence relay and regulatory ownership | `ECU-PT-ECM`, OBD tester, authority reader | OBD/OBM drive cycle or UDS `0x19`/`0x22` request routed to `ECM` | Unencrypted OBD port access via `ECU-NW-DIAG` | `ECM` matures `P20EE`, `P204F`, IUPR and UN R180 OBM status ('Normal'/'Intermediate'/'Error') using SCR raw evidence | No MIL, IUPR or OBM publication from `ECU-PT-SCR` | `UC-PT-12`; `REQ-PT-SCR-DIA-001`, `REQ-PT-SCR-DIA-003` |
| `UC-SCR-06` Workshop dosing test, signed calibration and rollback | Authorised tester, OTA backend | UDS `0x31 0x0309` dosing valve test or signed A/B calibration package | Engine off / standstill; `0x29` Authentication or `0x27` SecurityAccess passed | Sweep test with exhaust-temperature and standstill interlock; anti-rollback verified | Abort dosing test if engine running or NOx sensor fault | `UC-PT-12`; `REQ-PT-SCR-SEC-003` |

---

## 3. Mandatory Requirement Types (8 Groups, 31 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) and to the gap ledger `G-03`, `G-12`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SCR-FUN-001` | `SWE.1` | `ECU-PT-SCR` on `ZCU-RR` shall convert E2E-checked `ECM_DefDoseReq` into bounded DEF dosing duty and close the local dosing feedback loop | Zonal actuator closure within 50–300 ms *(illustrative)* without duplicating `ECM` emissions authority | ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-007`; `REQ-PT-IF-005`; `ECU-PT-SCR`, `ECU-PT-ECM` | `UTP-SCR-001`, `ITP-SCR-001` | `UC-SCR-01` |
| `REQ-PT-SCR-FUN-002` | `SWE.1` | `ECU-PT-SCR` shall supervise DEF tank level, concentration/quality, temperature and heater duty, publishing `DefAvailable` and freeze/thaw status to `ECU-PT-ECM` | Empty, diluted or frozen DEF prevents NOx conversion and triggers regulatory inducement via `ECM` | QM/ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-007`; `ECU-PT-SCR` | `UTP-SCR-002`, `ITP-SCR-001` | `UC-SCR-02` |
| `REQ-PT-SCR-FUN-003` | `SWE.1` | `ECU-PT-SCR` shall enforce low-temperature dosing inhibit and NH3-slip limit from upstream/downstream NOx and catalyst-temperature model and publish raw conversion evidence to `ECU-PT-ECM` | Prevents DEF crystallisation and ammonia slip; legal OBD/OBM stays with `ECM` (`G-03`) | ASIL-B/QM *(illustrative)* / P0 | `REQ-PT-DIA-004`; `ECU-PT-ECM`; `ECU-PT-SCR` | `ITP-SCR-002`, `ATP-SCR-003` | `UC-SCR-03`, `UC-SCR-05` |
| `REQ-PT-SCR-FUN-004` | `SYS.2` | On any zonal fault, `ECU-PT-SCR` shall de-energise the DEF dosing valve closed and emit `ScrActuatorFault` to `ECU-PT-ECM` | Passive-safe default prevents uncontrolled dosing and catalyst damage | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-SCR`; `ECU-PT-ECM` | `STP-SCR-001`, `ITP-SCR-002` | `UC-SCR-04` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SCR-PERF-001` | `SYS.2` | Local DEF dosing control loop shall run at 50 ms *(illustrative)* with dosing response inside the 50–300 ms zonal auxiliary window of `REQ-PT-PERF-005` | Bounded dosing lag relative to exhaust mass-flow changes | ASIL-B *(illustrative)* / P1 | `REQ-PT-PERF-005`; `ECU-PT-SCR` | `STP-SCR-001`, `ITP-SCR-001` | `UC-SCR-01` |
| `REQ-PT-SCR-PERF-002` | `SYS.2` | Zonal heartbeat loss shall be declared after 3 missed frames / 60 ms *(illustrative)* and dosing valve de-energised within 100 ms *(illustrative)* | Loss of `ZCU-RR` must not leave DEF dosing running | ASIL-B *(illustrative)* / P0 | `REQ-PT-PERF-005`; `ECU-PT-SCR` | `STP-SCR-001`, `ITP-SCR-002` | `UC-SCR-04` |
| `REQ-PT-SCR-PERF-003` | `SWE.3` | NOx sensor response plausibility and dosing-line pressure deviation above calibrated bounds for more than 300 ms *(illustrative)* shall set raw fault evidence | Detects dosing-line crystallisation, injector clogging and sensor drift | ASIL-B/QM *(illustrative)* / P1 | `REQ-PT-IF-005`; `ECU-PT-SCR` | `UTP-SCR-001` | `UC-SCR-01`, `UC-SCR-03` |
| `REQ-PT-SCR-PERF-004` | `SWE.2` | ASIL-B SCR partition WCET shall be below 40 percent of the 50 ms task period *(illustrative)* with FFI from QM rear body LIN tasks | Zonal shared-MCU interference control per ISO 26262-4 | ASIL-B / QM *(illustrative)* / P1 | `REQ-PT-PERF-006`; `ECU-PT-SCR` | `ITP-SCR-003`, `UTP-SCR-003` | `UC-SCR-04` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SCR-SAF-001` | `SYS.1` | Safety Goal `SG-PT-SCR-001`: a zonal aftertreatment fault shall not create uncontrolled DEF dosing, ammonia slip hazard or exhaust-overtemperature event; dosing defaults closed *(illustrative pending OEM HARA)* | ISO 26262 goal-derived ASIL (G-01); legal emissions/inducement remain with `ECM` | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-SCR`; `ECU-PT-ECM` | `ATP-SCR-002`, `STP-SCR-001` | `UC-SCR-04` |
| `REQ-PT-SCR-SAF-002` | `SYS.2` | TSR `TSR-PT-SCR-01`: DEF dosing drive shall be de-energised-to-close with independent output read-back; dosing-line blockage shall be detectable via pressure/NOx plausibility | Single-fault tolerance on the zonal dosing path | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-006`; `ECU-PT-SCR` | `STP-SCR-002`, `ITP-SCR-002` | `UC-SCR-01`, `UC-SCR-03` |
| `REQ-PT-SCR-SAF-003` | `SWE.1` | SSR `SSR-PT-SCR-01`: `ECM_DefDoseReq`, `EngineExhaustFlow`, `ZCU_RR_Heartbeat` and NOx sensor frames shall pass E2E CRC, live counter and timeout checks before dosing use | AUTOSAR E2E black-channel detection with profile per PDU [S-17] | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-SCR` | `UTP-SCR-001`, `ITP-SCR-001` | `UC-SCR-01`, `UC-SCR-04` |
| `REQ-PT-SCR-SAF-004` | `SWE.3` | Dosing enable shall use dual-inverted storage with independent read-back and WdgM alive/logical supervision in the ASIL-B partition | Detects stuck-at faults in dosing enable storage | ASIL-B *(illustrative)* / P1 | `REQ-PT-SAF-006`; `ECU-PT-SCR` | `UTP-SCR-003`, `ITP-SCR-003` | `UC-SCR-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SCR-SEC-001` | `SYS.2` | Zonal host shall verify HSM-backed secure boot and reject unsigned DEF dosing or NOx-sensor characterisation datasets | UN R155 CSMS and UN R156 SUMS integrity | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-SCR` | `STP-SCR-004`, `ITP-SCR-003` | `UC-SCR-06` |
| `REQ-PT-SCR-SEC-002` | `SWE.2` | `ECM_DefDoseReq`, `SCR_NoxDownstream_ppm` and `DEF_Level_Pct` CAN FD frames shall carry SecOC MAC and freshness; replayed frames shall be fail-silent rejected | Prevents spoofed NOx/DEF evidence that could mask emissions non-compliance | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-SCR`, `ECU-PT-ECM` | `STP-SCR-004`, `ITP-SCR-003` | `UC-SCR-05` |
| `REQ-PT-SCR-SEC-003` | `SWE.2` | Diagnostic writes (`0x2E`) and dosing actuator routines (`0x31`) shall require `0x29` Authentication (preferred) or `0x27` SecurityAccess with security-event logging | ISO 14229-1:2026 retains both distinct services | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-SCR` | `ITP-SCR-004`, `UTP-SCR-003` | `UC-SCR-06` |
| `REQ-PT-SCR-SEC-004` | `SYS.2` | Calibration and OTA activation shall be inhibited while exhaust temperature above threshold *(illustrative)* or engine running; signature/A-B failure shall roll back to last known-good slot | UN R156 safe-state and anti-rollback | SEC P1 | `REQ-PT-SEC-005`; `ECU-PT-SCR` | `STP-SCR-004` | `UC-SCR-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoCAN / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SCR-DIA-001` | `SYS.2` | **G-03 ownership rule:** `ECU-PT-SCR` shall report raw NOx, DEF and dosing evidence to `ECU-PT-ECM` and shall **not** set OBD DTC `P20EE`/`P204F`, drive the MIL, increment IUPR, compute UN R180 OBM monitoring status or publish unencrypted regulated OBD/OBM data on the OBD port | UN R154 §5.10, UN R83 §4.10 and UN R180 §7.2/§7.8 assign legal OBD/OBM/IUPR to the homologated emissions ECU | QM / P0 | `REQ-PT-DIA-004`; `G-03`; `ECU-PT-ECM` | `ATP-SCR-003`, `ITP-SCR-002` | `UC-SCR-05` |
| `REQ-PT-SCR-DIA-002` | `SWE.1` | `ECU-PT-SCR` shall store only local zonal Dem events (`ScrDoseFault`, `ScrNoxSensorFault`, `ScrDefHeaterFault`, `ScrZcuHeartbeatLoss`) and expose raw DID `0xF4C1` NOx upstream/downstream ppm, `0xF4C2` DEF dose g/s and `0xF4C3` DEF level/quality *(illustrative DID allocation)* | Serviceability without duplicating homologated OBD monitors | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-SCR` | `ITP-SCR-004` | `UC-SCR-03`, `UC-SCR-05` |
| `REQ-PT-SCR-DIA-003` | `SYS.2` | **G-12 OBM handoff:** `ECU-PT-SCR` shall provide time-resolved upstream/downstream NOx, DEF dosing and catalyst-temperature evidence to `ECU-PT-ECM` for UN R180 §7.3 OBM status ('Normal'/'Intermediate'/'Error'), §7.8 OBD-port data and SAE J1979-2 OBDonUDS migration | UN R180 OBM monitoring status, Annex 5 warnings/inducement and time-resolved NOx signals | QM / P0 | `G-12`; `REQ-PT-DIA-004`; `ECU-PT-ECM` | `ATP-SCR-003`, `ITP-SCR-002` | `UC-SCR-05` |
| `REQ-PT-SCR-DIA-004` | `SWE.1` | Zonal UDS service set `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x31`, `0x3E` shall be routed through `ECU-NW-CGW`; RID `0x0309` dosing valve test shall run only at standstill with engine off *(illustrative RID)* | ISO 14229-1:2026 diagnostic access with actuator interlock | QM/ASIL-B *(illustrative)* / P1 | `REQ-PT-DIA-001`; `REQ-PT-DIA-003`; `ECU-PT-SCR` | `ITP-SCR-004` | `UC-SCR-06` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SCR-CFG-001` | `DOM` / `SYS.1` | `VAR-CVAN-001` shall enable heavy-duty SCR + DPF map and long-duration OBM evidence buffering; `VAR-PSUV-001` shall enable passenger-car SCR + heated DEF tank; `VAR-CEV-001` shall disable all SCR SWCs | Variant topology follows [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) | ASIL-B *(illustrative)* / P0 | `REQ-PT-CFG-001`..`003`; `ECU-PT-SCR` | `ATP-SCR-001`, `STP-SCR-003` | `UC-SCR-01`, `UC-SCR-02` |
| `REQ-PT-SCR-CFG-002` | `SYS.2` | Signed configuration shall bind dosing injector flow characteristic, NOx sensor type, DEF tank heater rating and catalyst volume at secure boot | Prevents cross-variant dosing calibration mismatch | ASIL-B *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-SCR` | `STP-SCR-003`, `ITP-SCR-003` | `UC-SCR-06` |
| `REQ-PT-SCR-CFG-003` | `SWE.2` | Variant mismatch between `ECU-PT-SCR` dosing dataset and `ECU-PT-ECM` emissions calibration shall inhibit dosing and report configuration fault to `ECM` | Single consistent emissions envelope | ASIL-B *(illustrative)* / P1 | `REQ-PT-CFG-006`; `ECU-PT-ECM` | `STP-SCR-003`, `ITP-SCR-002` | `UC-SCR-01` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SCR-IF-001` | `SWE.2` | `ECM_DefDoseReq` on PT-CAN FD shall carry target DEF dose in g/s and NH3/NOx ratio setpoint, IEC 60559 little-endian, E2E Profile 11 for <= 8-byte PDU or Profile 4 for extended PDU, plus SecOC MAC | AUTOSAR profile-by-payload rule [S-17][S-46] | ASIL-B *(illustrative)* / P0 | `REQ-PT-IF-005`; `ECU-PT-ECM`; `ECU-PT-SCR` | `ITP-SCR-001`, `UTP-SCR-001` | `UC-SCR-01` |
| `REQ-PT-SCR-IF-002` | `SWE.2` | `SCR_NoxUpstream_ppm`, `SCR_NoxDownstream_ppm`, `SCR_ActualDose_gps`, `SCR_CatTemp_degC`, `DEF_Level_Pct` and `DefAvailable` shall be returned to `ECU-PT-ECM` with E2E CRC, counter and timestamp | Raw evidence for `ECM` NOx conversion model, OBD/OBM maturity and inducement | ASIL-B/QM *(illustrative)* / P0 | `REQ-PT-IF-005`; `ECU-PT-ECM` | `ITP-SCR-001`, `ITP-SCR-002` | `UC-SCR-03`, `UC-SCR-05` |
| `REQ-PT-SCR-IF-003` | `SWE.2` | DEF dosing valve and tank heater shall use LIN 2.2A / ISO 17987 frames with checksum, frame counter and `ZCU_RR_Heartbeat` supervision; loss de-energises dosing closed and heater off | Deterministic zonal bus with passive-safe fail-down | ASIL-B *(illustrative)* / P0 | `REQ-PT-IF-005`; `ECU-PT-SCR` | `STP-SCR-001`, `ITP-SCR-001` | `UC-SCR-04` |
| `REQ-PT-SCR-IF-004` | `SYS.2` | No SOME/IP service shall carry `ECM_DefDoseReq`, NOx sensor frames, DEF dosing commands or torque-limit signals; SOME/IP permitted only for non-safety telemetry mirrors | `G-11` / `G-15`: Ethernet supervisory only, never in powertrain or aftertreatment closed loop | ASIL-B / SEC / P0 | `G-11`, `G-15`; `REQ-PT-IF-006` | `STP-SCR-004`, `ITP-SCR-003` | `UC-SCR-01` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SCR-ENV-001` | `HWE` | `ZCU-RR` SCR I/O shall satisfy UN R10 EMC and ISO 16750-1:2023 / ISO 16750-2:2023 electrical loads for rear underbody installation *(standard scope; levels per OEM)* | Exhaust and rear-body EMI environment | QM/ASIL-B *(illustrative)* / P0 | `REQ-PT-ENV-002`, `REQ-PT-ENV-003`; `ECU-PT-SCR` | `STP-SCR-002`, `ATP-SCR-003` | `UC-SCR-01`, `UC-SCR-04` |
| `REQ-PT-SCR-ENV-002` | `HWE` | Dosing and heater outputs shall default to de-energised during `PWR-LV-CRITICAL` cold-crank dip and on supply undervoltage below 6 V *(illustrative)* | Prevents dosing valve chatter or heater runaway on low supply | ASIL-B *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-PT-SCR` | `STP-SCR-002`, `ITP-SCR-002` | `UC-SCR-04`, `UC-PT-11` |
| `REQ-PT-SCR-ENV-003` | `HWE` | Rear underbody SCR zonal channel shall meet -40..+85 deg C board ambient class *(illustrative)*, LV 124 classes and DEF-freeze thermal cycles | Cold-climate DEF freeze/thaw and splash exposure | ASIL-B *(illustrative)* / P1 | `REQ-PT-ENV-001`, `REQ-PT-ENV-003` | `STP-SCR-002` | `UC-SCR-02` |
| `REQ-PT-SCR-ENV-004` | `HWE` | Zonal SCR channel quiescent contribution shall align with <= 25 mA aggregate D1 target *(illustrative)* and <= 100 uA standby share *(assumption, G-14)* | Fleet parked-energy budget | QM / P2 | `REQ-PT-ENV-004`; `ECU-PT-SCR` | `ATP-SCR-003`, `STP-SCR-002` | `UC-PT-11` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262 work products). Every development artefact carries `**Status**: Approved` before its paired test plan executes; every `**Implements**:` directive names requirement or design IDs from the immediately preceding development level. Local toolchain names (`spec-kit-v-model` v0.7.2, `.specify/`, `.opencode/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`) are plain-code references only.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | `**Implements**:` target | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-SCR-001` Domain intent | Zonal SCR dosing with homologated emissions/OBM supervision split across `ZCU-RR` and `ECU-PT-ECM`; UN R154/UN R83 OBD plus UN R180 OBM | `ATP-SCR-001`, `ATP-SCR-003` | `REQ-PT-SCR-FUN-003`, `REQ-PT-SCR-DIA-001`, `REQ-PT-SCR-DIA-003` | **Status**: Approved |
| `SYS.1` | `SYS1-SCR-001` Stakeholder + safety goal | `SG-PT-SCR-001`: zonal dosing fault shall not create uncontrolled dosing, ammonia slip or exhaust-overtemperature event; legal OBD/OBM/MIL/IUPR allocated to `ECM` | `ATP-SCR-002`, `ATP-SCR-003` | `DOM-SCR-001` | **Status**: Approved |
| `HAZ` | `HAZ-SCR-001` HARA / hazard analysis | Uncontrolled DEF dosing on ZCU loss, dosing-line crystallisation masking NOx exceedance, DEF heater overtemp, sensor drift hiding OBM error status; ASIL-B *(illustrative pending OEM HARA)* | `ATP-SCR-002` | `SYS1-SCR-001` | **Status**: Approved |
| `SYS.2` | `SYS2-SCR-001` TSR + allocation | Allocate dosing loop, DEF thermal supervision and raw evidence relay to `ZCU-RR`; heartbeat/E2E/SecOC and passive-safe closed default; G-03/G-12 ownership | `STP-SCR-001`, `STP-SCR-003`, `STP-SCR-004` | `SYS1-SCR-001`, `REQ-PT-SCR-SAF-002` | **Status**: Approved |
| `HWE` | `HWE-SCR-001` Hardware requirements | `S32K3`-class zonal MCU partition, LIN 2.2A dosing/heater drivers with de-energise-to-close output, NOx/DEF ADC, read-back, WdgM/PMIC, rear underbody environment | `STP-SCR-002` | `SYS2-SCR-001`, `REQ-PT-SCR-ENV-001`..`004` | **Status**: Approved |
| `SWE.1` | `SWE1-SCR-001` SSR | E2E CRC/counter/timeout checks, dosing inhibit and slip limit, passive-safe closed state, raw evidence contract, local-only Dem events | `ITP-SCR-001`, `ITP-SCR-002` | `SYS2-SCR-001`, `REQ-PT-SCR-SAF-003`, `REQ-PT-SCR-DIA-002` | **Status**: Approved |
| `SWE.2` | `SWE2-SCR-001` SW architecture | 4 AUTOSAR CP R24-11 SWCs on `ZCU-RR`: `SWC-PT-SCR-DOSE-CTL`, `SWC-PT-SCR-NOX-MODEL`, `SWC-PT-SCR-DEF-THERM`, `SWC-PT-SCR-OBM-RELAY`; FFI from QM rear body SWCs | `ITP-SCR-003`, `ITP-SCR-004` | `SWE1-SCR-001`, `REQ-PT-SCR-SEC-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SCR-001` Module / detailed design | `DefDoseCtl_Run`, `NoxModel_Run`, `DefThermal_Run`, `ObmEvidence_Run`, `ZcuIoSup_Run` with bounded state machines and explicit status enums | `UTP-SCR-001`, `UTP-SCR-002` | `SWE2-SCR-001`, `REQ-PT-SCR-PERF-003` | **Status**: Approved |
| `SWE.4` | `SWE4-SCR-001` Code-level design | Static allocation, bounded loops, dual-inverted dosing-enable words, E2E return-code check before actuation, MISRA C:2025 / CERT C | `UTP-SCR-003` | `SWE3-SCR-001`, `REQ-PT-SCR-SAF-004` | **Status**: Approved |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-SCR-001`..`003` | `DOM-SCR-001`, `SYS1-SCR-001`, `HAZ-SCR-001` | `REQ-PT-SCR-FUN-003`, `REQ-PT-SCR-DIA-001`, `REQ-PT-SCR-DIA-003` | `**Status**: Approved` on `SYS.1` | Vehicle NOx/OBM drive cycles prove `ECM`/`PCM` sole legal ownership; unencrypted time-resolved NOx, OBM status and IUPR present at OBD port |
| System | `STP-SCR-001`..`004` | `SYS2-SCR-001`, `HWE-SCR-001` | `SYS2-SCR-001`, `HWE-SCR-001`, `REQ-PT-SCR-IF-004` | `**Status**: Approved` on `HWE` | ZCU heartbeat loss closes dosing < 100 ms; SecOC replay dropped; no SOME/IP in dosing or torque loop |
| Integration | `ITP-SCR-001`..`004` | `SWE1-SCR-001`, `SWE2-SCR-001` | `SWE1-SCR-001`, `SWE2-SCR-001`, `REQ-PT-SCR-DIA-004` | `**Status**: Approved` on `SWE.2` | E2E P11/P4 faults, raw evidence DID read, `0x29`/`0x27` access and RID `0x0309` standstill interlock pass |
| Unit | `UTP-SCR-001`..`003` | `SWE3-SCR-001`, `SWE4-SCR-001` | `SWE3-SCR-001`, `SWE4-SCR-001`, `REQ-PT-SCR-SAF-004` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; inverted-enable mismatch closes dosing; 100 percent branch coverage on ASIL-B guards *(illustrative target)* |

```mermaid
flowchart LR
  DOM["DOM SCR 001"] --> S1["SYS1 SCR 001"]
  S1 --> HAZ["HAZ SCR 001"]
  HAZ --> S2["SYS2 SCR 001"]
  S2 --> HWE["HWE SCR 001"]
  S2 --> W1["SWE1 SCR 001"]
  W1 --> W2["SWE2 SCR 001"]
  W2 --> W3["SWE3 SCR 001"]
  W3 --> W4["SWE4 SCR 001"]
  ATP["ATP SCR 001 to 003"] -. verifies .-> S1
  STP["STP SCR 001 to 004"] -. verifies .-> S2
  STP -. verifies .-> HWE
  ITP["ITP SCR 001 to 004"] -. verifies .-> W2
  UTP["UTP SCR 001 to 003"] -. verifies .-> W4
```

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    ECM["ECU PT ECM or PCM homologated emissions owner"] -->|"CAN FD E2E SecOC DefDoseReq"| ZCU["ZCU RR hosting ECU PT SCR"]
    ZCU -->|"LIN 2.2A DEF dosing and heater drive"| ACT["DEF dosing valve and tank heater"]
    ACT -->|"Dose pressure and temp feedback"| ZCU
    NOX["Upstream and downstream NOx sensors"] -->|"CAN FD or LIN E2E"| ZCU
    ZCU -->|"CAN FD E2E raw NOx DEF and local faults"| ECM
    ECM -->|"OBD DTC MIL IUPR OBM status and inducement"| DIAG["OBD port via ECU NW DIAG unencrypted"]
    ZCU -->|"Heartbeat and supply status"| PWR["ECU EN EFUSE and PWR LV CRITICAL"]
    HPC["HPC CENTRAL policy only no dosing authority"] -. advisory .-> ECM
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer on ZCU RR"]
        S1["SWC PT SCR DOSE CTL ASIL B"]
        S2["SWC PT SCR NOX MODEL ASIL B QM"]
        S3["SWC PT SCR DEF THERM QM B"]
        S4["SWC PT SCR OBM RELAY QM"]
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
        DRV["Dosing and heater drivers with read back"]
        ADC["NOx and DEF sensor interfaces"]
        HSM["HSM secure boot"]
    end
    S1 --> E2E --> COM
    S2 --> SECOC --> COM
    S3 --> DEM
    S4 --> DEM
    S1 --> LIN --> DRV
    ADC --> S2
    HSM --> SECOC
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT : secure_boot_and_signed_dataset_ok
    LV_BOOT --> PASSIVE_SAFE : boot_or_signature_fail
    INIT --> DOSE_ACTIVE : ecm_request_valid_and_catalyst_in_window
    INIT --> PASSIVE_SAFE : e2e_or_config_mismatch
    DOSE_ACTIVE --> TEMP_INHIBIT : exhaust_temp_below_dosing_window
    TEMP_INHIBIT --> DOSE_ACTIVE : catalyst_temp_recovered
    DOSE_ACTIVE --> DEF_EMPTY : def_level_or_quality_fault
    DOSE_ACTIVE --> SLIP_LIMIT : downstream_nox_or_slip_limit
    SLIP_LIMIT --> DOSE_ACTIVE : slip_cleared
    DOSE_ACTIVE --> PASSIVE_SAFE : zcu_heartbeat_lost_or_dose_fault
    DEF_EMPTY --> PASSIVE_SAFE : def_available_false
    PASSIVE_SAFE --> INIT : fault_cleared_and_ecm_enable
    PASSIVE_SAFE --> [*]
```

**Trace:** `REQ-PT-SCR-SAF-001`, `REQ-PT-SCR-IF-001`..`004`, `UC-SCR-01`..`UC-SCR-06`.

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-PT-SCR-DOSE-CTL` — DEF Dosing Closed-Loop Control

**ASIL:** B *(illustrative)* · **Partition:** AUTOSAR CP R24-11 ASIL-B on `ZCU-RR` · **Function:** convert `ECM_DefDoseReq` to bounded dosing duty, enforce dual-inverted enable and detect dosing-line faults.

#### Block architecture

```mermaid
flowchart LR
    REQ["E2E checked DefDoseReq and exhaust flow"] --> MAP["Dose mass flow to duty map"]
    MAP --> LIMIT["Temperature and NH3 slip guards"]
    LIMIT --> CTL["Bounded dosing controller"]
    CTL --> INV["Dual inverted safety enable"]
    INV --> DRV["LIN dosing valve with read back"]
    DRV --> DIAG["Line pressure and deviation detector"]
    DIAG --> DEM["Local Dem event and ECM raw fault"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["DefDoseCtl_Run 50 ms"] --> E2E["E2E and SecOC valid"]
    E2E -->|no| SAFE["De energise dosing closed and Dem event"]
    E2E -->|yes| INV["Dual inverted enable agrees"]
    INV -->|no| SAFE
    INV -->|yes| HB["ZCU heartbeat and supply OK"]
    HB -->|no| SAFE
    HB -->|yes| TEMP["Catalyst temp above minimum dosing window"]
    TEMP -->|no| INH["Publish ScrDoseInhibit raw flag to ECM"]
    TEMP -->|yes| CMD["Compute bounded dosing duty"]
    CMD --> DEV["Dose deviation within bound for 300 ms"]
    DEV -->|no| FAULT["DoseFault flag and close dosing"]
    DEV -->|yes| OUT["Publish SCR_ActualDose_gps with E2E"]
    SAFE --> DEM["Report local zonal Dem event"]
    FAULT --> DEM
    INH --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ECM as "ECU PT ECM"
    participant RTE as "RTE E2E and SecOC"
    participant CTL as "SWC PT SCR DOSE CTL"
    participant IO as "Zonal LIN actuator driver"
    participant VALVE as "DEF dosing valve"
    ECM->>RTE: "ECM_DefDoseReq CAN FD E2E P11 plus SecOC"
    RTE->>CTL: "Verified dose request and E2E status"
    alt E2E heartbeat or temp fail
        CTL->>IO: "De energise dosing valve closed"
        CTL->>ECM: "ScrActuatorFault or ScrDoseInhibit raw evidence"
    else Dosing permitted
        CTL->>IO: "Bounded dosing duty and inverted enable"
        IO->>VALVE: "LIN 2.2A frame with checksum and counter"
        VALVE-->>IO: "Dose pressure and feedback"
        IO-->>CTL: "Read back and actual dose"
        CTL->>ECM: "SCR_ActualDose_gps with E2E CRC and counter"
    end
```

#### State / timing view (50 ms task cage)

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> CHECK : tick_50ms
    CHECK --> CONTROL : e2e_enable_temp_ok
    CHECK --> CLOSED : e2e_enable_or_temp_fail
    CONTROL --> MONITOR : duty_applied
    MONITOR --> IDLE : deviation_within_bound
    MONITOR --> CLOSED : dosing_line_fault
    CLOSED --> IDLE : fault_cleared
```

| Aspect | Specification |
|---|---|
| Inputs | `ECM_DefDoseReq` (g/s), `EngineExhaustFlow_gps`, `SCR_ActualDose_gps`, `ZCU_RR_Heartbeat`, `SupplyVoltage_V`, `E2E_Status` |
| Outputs | `SCR_ValveDuty_Pct`, `SCR_ActualDose_gps`, `ScrActuatorFault`, `ScrDoseInhibit`, dual-inverted dose enable |
| Scheduling | 50 ms periodic *(illustrative)*; WCET 2.5 ms *(assumption)*; WdgM alive supervision 50 ms *(illustrative)* |
| Calibration | `DoseToDutyMap`, `DoseSlewRate_gpsPerMs`, `DoseDeviation_Threshold_Pct` *(illustrative 10 pct)*, `DoseDeviation_Debounce_ms` *(illustrative 300 ms)*, `MinDosingTemp_degC` *(illustrative)* |
| Failure modes | Injector clogging, DEF crystallisation, dosing-line leak, LIN slave timeout, valve stuck open, output read-back mismatch |
| DTC / UDS | Local Dem `ScrDoseFault` only; **no OBD `P20EE`/`P204F` here** — owned by `ECU-PT-ECM`; DID `0xF4C2` actual dose |

### 6.2 `SWC-PT-SCR-NOX-MODEL` — NOx Conversion and Catalyst Thermal Model

**ASIL:** B/QM *(illustrative)* · **Function:** estimate SCR conversion efficiency, NH3 storage/slip margin and catalyst temperature; publish raw conversion evidence.

#### Block architecture

```mermaid
flowchart LR
    NOXUP["Upstream NOx ppm"] --> EFF["Conversion efficiency"]
    NOXDN["Downstream NOx ppm"] --> EFF
    TEMP["Catalyst and exhaust temp"] --> STORE["NH3 storage model"]
    EFF --> SLIP["NH3 slip limit estimator"]
    STORE --> SLIP
    SLIP --> EVID["Raw conversion and slip evidence"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["NoxModel_Run 50 ms"] --> RANGE["NOx and temp in calibrated range"]
    RANGE -->|no| INVALID["Publish SensorInvalid evidence"]
    RANGE -->|yes| EST["Compute conversion efficiency and NH3 storage"]
    EST --> SLIP["Slip margin above limit"]
    SLIP -->|no| LIMIT["Publish SlipLimitActive to DOSE CTL"]
    SLIP -->|yes| PUB["Publish raw conversion evidence with E2E"]
    LIMIT --> PUB
    INVALID --> DEM["Local Dem ScrNoxSensorFault"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "Upstream and downstream NOx sensors"
    participant MOD as "SWC PT SCR NOX MODEL"
    participant CTL as "SWC PT SCR DOSE CTL"
    participant RELAY as "SWC PT SCR OBM RELAY"
    SENS->>MOD: "NOx upstream ppm, downstream ppm and catalyst deg C"
    MOD->>MOD: "Conversion efficiency and NH3 storage estimate"
    alt Slip margin low
        MOD->>CTL: "SlipLimitActive cap dosing duty"
    else Normal
        MOD->>RELAY: "Time resolved NOx conversion evidence"
    end
    RELAY->>RELAY: "Forward raw evidence to ECM for OBM maturity"
    Note over RELAY: "ECM alone computes OBM status P20EE and IUPR"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> MEASURE : sensors_valid
    INIT --> SENSOR_FAULT : range_error
    MEASURE --> SLIP_CAP : slip_margin_below_limit
    MEASURE --> PUBLISH : slip_margin_ok
    SLIP_CAP --> PUBLISH : cap_applied
    PUBLISH --> MEASURE : tick_50ms
    SENSOR_FAULT --> INIT : sensors_recovered
```

| Aspect | Specification |
|---|---|
| Inputs | `SCR_NoxUpstream_ppm`, `SCR_NoxDownstream_ppm`, `SCR_CatTemp_degC`, `EngineExhaustFlow_gps`, `SCR_ActualDose_gps` |
| Outputs | `ScrConversion_Pct`, `Nh3SlipMargin`, `SlipLimitActive`, `ScrNoxSensorInvalid`, raw NOx evidence |
| Scheduling | 50 ms periodic *(illustrative)*; bounded fixed-point model; WCET 2 ms *(assumption)* |
| Calibration | `MinConversion_Target_Pct`, `Nh3Storage_Capacity_g`, `Slip_Limit_ppm` *(illustrative)*, `CatThermal_Tau_s` |
| Failure modes | NOx sensor cross-sensitivity, sensor heater fault, ammonia slip, catalyst ageing, thermal-model drift |
| DTC / UDS | Local Dem `ScrNoxSensorFault` / `ScrSlipLimitActive`; DID `0xF4C1` upstream/downstream NOx |

### 6.3 `SWC-PT-SCR-DEF-THERM` — DEF Level, Quality and Freeze/Thaw Supervision

**ASIL:** QM/B *(illustrative)* · **Function:** supervise DEF tank level, concentration, temperature and bounded heater duty; publish `DefAvailable`.

#### Block architecture

```mermaid
flowchart LR
    LVL["DEF level and quality sensor"] --> AVAIL["DefAvailable estimator"]
    TANK["DEF tank and line temperature"] --> FREEZE["Freeze and thaw detector"]
    FREEZE --> HEAT["Bounded heater duty controller"]
    HEAT --> MON["Heater current and overtemp read back"]
    AVAIL --> EVID["DEF evidence to OBM RELAY and ECM"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["DefThermal_Run 100 ms"] --> RANGE["Level temp and quality in range"]
    RANGE -->|no| UNAVAIL["DefAvailable false and raw fault"]
    RANGE -->|yes| CONC["DEF concentration within 32.5 pct tolerance band"]
    CONC -->|no| UNAVAIL
    CONC -->|yes| FRZ["Tank or line temperature below freeze guard"]
    FRZ -->|yes| HEAT["Enable bounded heater duty with overtemp guard"]
    FRZ -->|no| OK["DefAvailable true and heater off"]
    HEAT --> OT["Heater current and temp within limit"]
    OT -->|no| UNAVAIL
    OT -->|yes| OK
    UNAVAIL --> DEM["Local Dem ScrDefHeaterFault or DefQualityFault"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "DEF level temp and quality sensors"
    participant TH as "SWC PT SCR DEF THERM"
    participant IO as "Zonal LIN heater driver"
    participant ECM as "ECU PT ECM"
    SENS->>TH: "Level pct, temperature deg C and concentration"
    alt DEF frozen and heater budget OK
        TH->>IO: "Bounded heater duty with overtemp read back"
    else Empty diluted or heater fault
        TH->>ECM: "DefAvailable false and raw DEF fault evidence"
    else Nominal
        TH->>ECM: "DefAvailable true and DEF level evidence"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> AVAILABLE : level_quality_temp_ok
    INIT --> UNAVAILABLE : sensor_or_quality_fault
    AVAILABLE --> HEATING : freeze_guard_active
    HEATING --> AVAILABLE : thaw_complete
    HEATING --> UNAVAILABLE : heater_overtemp_or_current_fault
    UNAVAILABLE --> INIT : fault_cleared
```

| Aspect | Specification |
|---|---|
| Inputs | `DEF_Level_Pct`, `DEF_Temp_degC`, `DEF_Concentration_Pct`, heater current and temperature read-back |
| Outputs | `DefAvailable`, `DefHeaterDuty_Pct`, `DefFreezeStatus`, raw DEF evidence |
| Scheduling | 100 ms periodic *(illustrative)*; heater hardware overtemp cut independent of software |
| Calibration | `DefConc_Min_Pct` / `DefConc_Max_Pct` *(illustrative around 32.5 pct ISO 22241)*, `Heater_MaxTemp_degC`, `Freeze_Guard_degC` |
| Failure modes | Empty tank, water dilution, frozen DEF, heater short/open, level-sensor stuck |
| DTC / UDS | Local Dem `ScrDefHeaterFault`, `DefQualityFault`; DID `0xF4C3` DEF level/quality; regulatory `P204F` owned solely by `ECM` |

### 6.4 `SWC-PT-SCR-OBM-RELAY` — G-03 / G-12 Legal Ownership Firewall and OBM Evidence Relay

**ASIL:** QM *(illustrative)* · **Function:** package time-resolved NOx, DEF and dosing evidence for `ECU-PT-ECM` OBD/OBM/IUPR maturity and prohibit local regulatory output.

#### Block architecture

```mermaid
flowchart LR
    RAW["Time resolved NOx DEF and dosing evidence"] --> AGG["Per trip evidence aggregator"]
    AGG --> OWN["Ownership gate no MIL no IUPR no OBM status"]
    OWN --> E2E["E2E P4 evidence PDU plus SecOC"]
    E2E --> ECM["ECU PT ECM"]
    OWN --> DEM["Local zonal Dem only"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ObmEvidence_Run 100 ms"] --> OWN["Request is local Dem or raw evidence"]
    OWN -->|"MIL or IUPR or OBM status or OBD port"| DENY["Reject and log ownership violation"]
    OWN -->|raw evidence| AGG["Aggregate time resolved NOx and DEF evidence"]
    AGG --> CHECK["E2E and SecOC context valid"]
    CHECK -->|no| DROP["Drop frame and local Dem event"]
    CHECK -->|yes| SEND["Publish raw evidence to ECM"]
    DENY --> DEM["Local compliance event"]
    DROP --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant MOD as "SWC PT SCR NOX MODEL"
    participant TH as "SWC PT SCR DEF THERM"
    participant RELAY as "SWC PT SCR OBM RELAY"
    participant ECM as "ECU PT ECM"
    participant TEST as "Workshop or authority tester"
    MOD->>RELAY: "Time resolved upstream downstream NOx and conversion"
    TH->>RELAY: "DEF level quality and dose evidence"
    RELAY->>ECM: "CAN FD E2E raw evidence PDU"
    ECM->>ECM: "Mature P20EE P204F IUPR and UN R180 OBM status"
    TEST->>ECM: "UDS 0x19 or OBD Classic or SAE J1979-2 OBDonUDS"
    ECM-->>TEST: "Unencrypted OBD OBM and IUPR data"
    Note over RELAY: "ECU PT SCR never answers regulatory OBD service"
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
| Inputs | `ScrConversion_Pct`, `SCR_NoxUpstream_ppm`, `SCR_NoxDownstream_ppm`, `DefAvailable`, `ScrDoseInhibit`, `ScrActuatorFault` |
| Outputs | `ScrObmEvidence_PDU` to `ECU-PT-ECM` only; no MIL, no IUPR, no OBM status, no OBD port publication |
| Scheduling | 100 ms aggregation *(illustrative)*; event-driven on fault edge; QM partition with FFI from ASIL-B dosing path |
| Calibration | `EvidenceWindow_ms` *(illustrative 100 ms)*, `ObmTrip_Criteria` — maturity owned by `ECU-PT-ECM` homologation dataset |
| Failure modes | Evidence PDU loss, timestamp mismatch, duplicate counter, unauthorised diagnostic write attempting to clear OBM status |
| DTC / UDS | No OBD DTC in this SWC; local `ComplianceOwnershipViolation` event; OBD/OBM/UDS responses served exclusively by `ECU-PT-ECM` |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `P20EE` SCR NOx conversion below threshold | Downstream NOx above homologated limit after maturity | **`ECU-PT-ECM` / `PCM` only** | `ECM` torque derate and MIL per UN R154/UN R83; UN R180 OBM status 'Error' + warning/inducement | Unencrypted OBD + time-resolved NOx via `ECM`; `ECU-PT-SCR` supplies raw evidence |
| `P204F` DEF system performance / empty / quality | `DefAvailable` false or DEF quality out of range after maturity | **`ECU-PT-ECM` / `PCM` only** | Dosing inhibited, `ECM` inducement | IUPR and OBDonUDS `0x19` served by `ECM` |
| `P2BA9` NOx exceedance inducement *(illustrative family)* | Persistent NOx exceedance / DEF depletion | **`ECU-PT-ECM` / `PCM` only** | Harmonised inducement per UN R180 Annex 5 | `ECM` owns driver warning and enforcement |
| `ScrDoseFault` (local Dem) | Dose deviation > 10 pct for > 300 ms *(illustrative)* | `SWC-PT-SCR-DOSE-CTL` | Dosing de-energised closed; `ScrActuatorFault` to `ECM` | UDS `0x19` local Dem only; DID `0xF4C2` |
| `ScrNoxSensorFault` (local Dem) | NOx sensor range/plausibility fault | `SWC-PT-SCR-NOX-MODEL` | Raw `ScrNoxSensorInvalid` to `ECM`; dosing capped by fallback map | `0x19`; DID `0xF4C1` upstream/downstream NOx |
| `ScrZcuHeartbeatLoss` (local Dem) | 3 missed `ZCU_RR_Heartbeat` / 60 ms *(illustrative)* | Zonal supervision on `ZCU-RR` | Passive-safe closed dosing, heater off; `ECM` derate | `0x19` after zonal recovery; no MIL from `ECU-PT-SCR` |
| `ComplianceOwnershipViolation` (local event) | Attempt to assert MIL/IUPR/OBM status or OBD port data from ZCU | `SWC-PT-SCR-OBM-RELAY` | Request denied; event logged to IDS mirror | Enforces `G-03` and `G-12` firewall |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-03 / G-12 — OBD, OBM and IUPR legal ownership.** The D1 web-evidence [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) records that UN R154 [2026/1130] §5.10 and UN R83 §4.10 require OBD over vehicle life with unencrypted in-use-performance data, and UN R180 §7.8 requires time-resolved NOx and auxiliary signals at the standard OBD port. Live web verification on 2026-12-26 confirmed [UNECE ECE/TRANS/WP.29/2026/37](https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf) §7.3.1 OBM monitoring status values 'Normal', 'Intermediate' and 'Error', [Supplement 1 (ECE/TRANS/WP.29/2026/157)](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf) Annex 5 user warnings and harmonised inducement, and [SAE J1979-2:202604 OBDonUDS](https://www.sae.org/standards/j1979-2_202604-e-e-diagnostic-test-modes-obdonuds) with [CARB J1979-2 guidance](https://ww2.arb.ca.gov/sae-j1979-2-guidance) (2027 engine model year transition). Consequently `ECU-PT-SCR` is a **raw-evidence zonal dosing controller**, not a regulatory OBD/OBM authority; `REQ-PT-SCR-DIA-001` and `REQ-PT-SCR-DIA-003` enforce that split.
2. **G-11 — no SOME/IP in the dosing or torque loop.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) defines torque interfaces on Classic Platform, while [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR Adaptive Platform overview](https://www.autosar.org/standards/adaptive-platform) place Signal-to-Service Translation between signal-based CP and SOME/IP AP domains. `REQ-PT-SCR-IF-004` prohibits SOME/IP for all dosing, NOx control and torque signals.
3. **E2E profile selection and SecOC optionality.** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) defines Profile 4 (16-bit counter, 32-bit CRC, 32-bit Data ID, 16-bit length) and Profile 11 (4-bit counter, CRC-8-SAE J1850, 12/16-bit Data ID); [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) defines PDU-level MAC and freshness. Both are optional and selected per PDU by project design.
4. **ISO 14229-1:2026 diagnostic security split.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI certificate exchange APCE or challenge-response ACR) as distinct services; `REQ-PT-SCR-SEC-003` selects `0x29` preferred with `0x27` fallback for legacy tools.
5. **Catalogue deviations and calibration ledger.** Catalogue row `WEB-B` lists `ZCU-RR` / `S32K3` / `CAN FD / LIN` / `ASIL-B` / `ZCU`, consistent with `G2`, but does not specify: (a) the `ECM`/`PCM` legal OBD/OBM/IUPR ownership boundary (`G-03`); (b) UN R180 OBM evidence handoff and SAE J1979-2 migration (`G-12`); (c) passive-safe de-energise-to-close dosing default and heater overtemp cut; (d) µA-class standby contribution versus 2–5 mA legacy quiescent (`G-14`). Open calibration ledger: `DoseSlewRate_gpsPerMs`, `DoseDeviation_Threshold_Pct`, `DoseDeviation_Debounce_ms`, `MinDosingTemp_degC`, `Nh3Storage_Capacity_g`, `Slip_Limit_ppm`, `DefConc_Min/Max_Pct`, `Heater_MaxTemp_degC`, `Heartbeat_Timeout_ms`, `EvidenceWindow_ms` and `P20EE`/`P204F` maturity counters *(all illustrative)* require OEM emissions and zonal sign-off before production release.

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
17. AUTOSAR — Adaptive Platform overview — https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-26)
18. UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
19. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)

