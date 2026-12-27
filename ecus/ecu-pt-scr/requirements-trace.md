# ECU-PT-SCR Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-scr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-scr.md).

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
