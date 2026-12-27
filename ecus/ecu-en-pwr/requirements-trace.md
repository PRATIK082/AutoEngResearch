# ECU-EN-PWR Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pwr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pwr.md).

## 3. Mandatory requirement catalogue (all 8 types)

Columns follow `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` §2. Verification artefacts map to Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-PWR` shall implement deterministic power-mode state transitions `OFF`..`ACTIVE` including `CHARGE` and `EXPORT` reservations, stay-alive timers and vehicle-condition preconditions. | Guarantee startability and crash/egress power availability | ASIL-B *(illustrative)* / P0 | [D6 domain](../domains/06-energy-charging-thermal.md) `REQ-EN-FUN-004`, `UC-EN-009`; `ECU-EN-PWR` | HIL wake/sleep and shedding sequence (`STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-FUN-002` | SYS.2 / SWE.1 | `SWC-EN-PWR-SHED` shall compute staged shed levels from `ECU-EN-IBS` startability prediction, channel criticality table and active-session reservations while never shedding `PWR-LV-CRITICAL`. | Preserve critical rail through load shedding | ASIL-B *(illustrative)* / P0 | `REQ-EN-FUN-004`, `REQ-EN-SAF-004`; `REQ-EN-EFUSE` | HIL staged-shed matrix (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |
| `REQ-EN-PWR-FUN-003` | SWE.1 / SWE.3 | `SWC-EN-PWR-WAKE` shall classify wake reasons, suppress spurious wakes and defer OTA/EVSE sessions when the predicted startability margin is below the calibrated threshold *(illustrative)*. | Parked quiescent budget and OTA safety | QM / ASIL-B *(illustrative)* / P1 | [public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) accessed 2026-12-26; `REQ-EN-SEC-004` | SIL wake-reason state transition test (`UTP-EN-PWR-SWE3`) | `SCN-EN-PWR-009` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-PER-001` | SYS.2 / SWE.2 | Wake-on-wake-reason latency shall be < 100 ms *(illustrative)* and stay-alive supervision shall run at 100 ms *(illustrative)* with WCET <= 20 ms *(illustrative)* on the AP partition. | Responsive wake without late shedding | ASIL-B *(illustrative)* / P1 | `REQ-EN-PER-004`; `ARCH-EN-SW-PWR` | Scheduling trace and HIL wake timing (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-PER-002` | SYS.2 / SWE.2 | Vehicle power-mode and shed-stage publication over SOME/IP with CAN FD translation shall deliver a valid stage within 200 ms *(illustrative)* and detect loss of HPC advisories within 500 ms *(illustrative)* so zones enter local safe defaults. | Fail-silent G3-to-G2 boundary | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-003`; [AUTOSAR AP SOME/IP SWS](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_SOMEIPTransportLayer.pdf) accessed 2026-12-26 | SOME/IP-SD and timeout injection (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-PER-003` | HWE / SYS.2 | The HPC partition's quiescent contribution shall stay below 0.1 W *(assumption)* in `REST` while retaining wake capability; vehicle-level budget shall be allocated across all zones against the approximately 80 mA standby threshold *(sourced)*. | Meet parked-drain budget | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-PER-004`; [G-D6-08](../web-evidence/06-energy-charging-thermal.md) | Sleep/wake current bench measurement (`STP-EN-PWR-HWE`) | `SCN-EN-PWR-009` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent loss of `PWR-LV-CRITICAL` caused by an erroneous power-mode or shed command; safe state = local eFuse/DC-DC retention of the critical rail with HPC shed command ignored when not E2E/SecOC-authentic. | HARA: loss of braking, steering, egress and crash functions due to LV undervoltage | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) accessed 2026-12-26; `REQ-EN-SAF-004` | FTA/FFI + HIL critical-channel protection test (`ATP-EN-PWR-SYS1`, `STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |
| `REQ-EN-PWR-SAF-002` | SYS.2 / SWE.1 | `SWC-EN-PWR-SHED` shall enforce a hard-coded exclusion mask over `PWR-LV-CRITICAL` channels and dual-inverted shed-stage validity storage so a single stuck bit or corrupted channel map cannot release a critical shed. | Independent of HPC software fault | ASIL-B *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26; `REQ-EN-SAF-004` | Fault-injection unit/HIL test (`UTP-EN-PWR-SWE4`, `STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-SAF-003` | SYS.2 / SWE.1 | On `ECU-SY-SAFE` notification or loss of HPC availability, `ECU-EN-PWR` shall enter `SAFE_STANDBY` and never issue a critical-load disconnect; local zonal defaults shall hold `PWR-LV-CRITICAL` energised. | G3 cannot be sole G1/G4 safe-state path | ASIL-B *(illustrative)* / P0 | `REQ-EN-SEC-004`; [D6 domain](../domains/06-energy-charging-thermal.md) §1 | HPC crash/kill HIL test (`STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-SEC-001` | SYS.2 / SWE.1 | In-vehicle Ethernet carrying SOME/IP power-mode services shall be MACsec-protected and CAN FD translated shed commands shall carry SecOC MAC with freshness counter; authentication failure shall force local safe defaults on zones. | Prevent spoofed shed commands causing battery drain or critical-load loss | SEC / ASIL-B *(illustrative)* / P0 | `REQ-EN-SEC-003`; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | MACsec/SecOC negative test and fuzzing (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-SEC-002` | SWE.1 / SWE.2 | Diagnostic writes to shed tables and OTA-precondition overrides shall require UDS `0x29` Authentication or `0x27` SecurityAccess with HSM-backed challenge-response; no private key material shall be exposed via DID reads. | Protect diagnostic privilege and energy availability | SEC / P0 | [ISO 14229-1:2026](https://www.iso.org/standard/88226.html) accessed 2026-12-26; `REQ-EN-SEC-003` | Diagnostic auth negative test (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-SEC-003` | SYS.2 / SWE.2 | OTA staging of `ECU-EN-PWR` AP software and shed calibration shall use A/B slots, signature verification, rollback on boot failure and preconditions PARK, IG_OFF, HV contactors open, SOC >= 30 % *(illustrative)*, 12 V >= 12.4 V *(illustrative)*. | UN R156 01 series (in force 2026-06-04) SUMS safe update and anti-rollback | SEC / P1 | `REQ-EN-SEC-004`; [UN R156 01 series (EUR-Lex 2024/1960)](https://eur-lex.europa.eu/eli/reg/2024/1960/oj/eng) accessed 2026-12-26 | OTA campaign fault-injection test (`STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-DIA-001` | SWE.1 / SWE.3 | The vECU shall report stay-alive expiry, spurious-wake, shed-command loss and config CRC faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (`power_mode`, `wake_reason`, `shed_level`, `lv_soc`, `lv_i`) and occurrence counter. | Field diagnosability of parked-drain complaints | ASIL-B *(illustrative)* / P0 | [AUTOSAR AP Dem SWS](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26; `REQ-EN-DIA-001` | UDS `0x19` bench test (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-DIA-002` | SWE.1 / SWE.2 | DoIP diagnostic access shall expose `0x22` DID reads for `power_mode`, `wake_reason`, `shed_level`, `stay_alive`, `lv_soc_ibs`, `quiescent_est_ma`, `ota_deferred` and `0x31` RID for staged-shed self-test. | Workshop and end-of-line validation | QM / P1 | `REQ-EN-DIA-002`; [D6 domain](../domains/06-energy-charging-thermal.md) §6 | DID/RID conformance test (`STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-DIA-003` | SWE.1 / SWE.3 | The ECU shall distinguish MACsec/SecOC authentication failure, SOME/IP service-discovery loss and config CRC invalid in separate DTCs with per-event occurrence counters. | Root-cause isolation between network and local faults | QM / ASIL-B *(illustrative)* / P1 | `DTC-EN-PWR-01..08` (Section 7) | Network fault-injection unit test (`UTP-EN-PWR-SWE3`) | `SCN-EN-PWR-009` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-CFG-001` | DOM / SYS.2 | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall select shed-stage channel lists, stay-alive timers and `PWR-LV-CRITICAL` exclusion masks from authenticated config items. | Vehicle-variant electrical architecture | QM / P1 | `REQ-EN-CFG-001..003`; [vehicle variants](../../01b-vehicle-variants/README.md) | Variant matrix build and HIL smoke test (`STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009`, `SCN-EN-V2L-005` |
| `REQ-EN-PWR-CFG-002` | SWE.1 / SWE.2 | Shed tables and mode timers shall be stored with CRC and monotonic version; invalid, mismatched or downgraded calibration shall inhibit shed publication and hold local zonal defaults with `DTC-EN-PWR-05` *(illustrative)*. | Prevent unsafe shedding after OTA or service replacement | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-PWR-SEC-003` | Calibration corruption injection (`UTP-EN-PWR-SWE4`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-CFG-003` | SYS.2 / HWE | Platform configuration shall bind the HPC partition CPU/memory quota and MACsec key ref to the vehicle variant so overload cannot delay critical shed supervision. | Deterministic AP partition isolation | ASIL-B *(illustrative)* / P1 | `ARCH-EN-HW-001`; `REQ-EN-IF-003` | Partition load and config audit (`STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-IF-001` | SYS.2 / SWE.2 | CAN FD signals `power_mode`, `wake_reason`, `shed_level`, `stay_alive`, `lv_soc`, `startability_ok` shall carry E2E CRC + sequence counter and timeout supervision *(illustrative)* across the zonal gateway. | Detect corrupted or stale power-mode signals | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR CP E2ELibrary R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E error-injection bus test (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-IF-002` | SYS.2 / SWE.2 | `ECU-EN-PWR` shall publish SOME/IP `PowerMode`, `ShedStage` and `OtaPrecondition` services with Service Discovery and gPTP synchronisation, and consume `BatteryState` from `ECU-EN-IBS` and `SafeState` from `ECU-SY-SAFE` via signal-to-service translation. | Zonal-to-HPC middleware interoperability | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003`; [AUTOSAR AP SOME/IP SWS](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_SOMEIPTransportLayer.pdf) accessed 2026-12-26 | SOME/IP-SD and translator conformance (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |
| `REQ-EN-PWR-IF-003` | SYS.2 / HWE | Hardware/network boundary shall include gPTP-synchronised 100/1000BASE-T1 Ethernet to zone gateways, CAN FD E2E/SecOC channel to `ECU-EN-DCDC`/`ECU-EN-EFUSE`/`ECU-EN-IBS`, and DoIP diagnostics via `ECU-NW-DIAG`. | Physical and protocol handoff | ASIL-B *(illustrative)* / P1 | `ARCH-EN-HW-001`; `REQ-EN-IF-003` | Network conformance and pin-level HIL (`STP-EN-PWR-HWE`) | `SCN-EN-PWR-009` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-ENV-001` | HWE / SYS.2 | HPC power supplies feeding the `ECU-EN-PWR` partition shall survive ISO 16750-2 Code A 6–16 V, 18 V / 400 ms transient overvoltage and load-dump pulse 4.6.4 without uncontrolled reset of shed supervision; LV 124 E-09 reset behavior and E-19 quiescent mapping *(assumption)*. | Automotive electrical transient robustness | ASIL-B *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [LV 124 E-05 public copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) accessed 2026-12-26; `REQ-EN-ENV-002` | Transient generator bench (`STP-EN-PWR-HWE`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-ENV-002` | HWE / SYS.2 | The HPC containing `ECU-EN-PWR` shall satisfy UN R10 07-series conducted and radiated emission and immunity requirements in drive, charging and export modes. | Type-approval EMC | QM / ASIL-B *(illustrative)* / P0 | [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26; `REQ-EN-ENV-001` | UN R10 EMC chamber test (`STP-EN-PWR-HWE`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-ENV-003` | HWE | HPC hardware shall meet ISO 16750-4 climatic loads for its mounting location (cabin / centre console) including high-temperature storage and thermal derate of CPU quota *(assumption)*. | Environmental qualification by installation site | QM / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-004` | Climatic chamber qualification (`STP-EN-PWR-HWE`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-ENV-004` | HWE / SYS.2 | Partition thermal throttling shall not suppress stay-alive supervision or `SAFE_STANDBY` transition; shed-stage publication shall degrade to local zonal defaults within the 500 ms *(illustrative)* panic timeout. | Avoid CPU thermal overload disabling safety supervision | ASIL-B *(illustrative)* / P0 | `REQ-EN-PWR-PER-002`, `REQ-EN-PWR-SAF-003` | HPC thermal overload HIL test (`STP-EN-PWR-HWE`) | `SCN-EN-PWR-009` |

---
