# ECU-PT-EGR Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-egr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-egr.md).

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
