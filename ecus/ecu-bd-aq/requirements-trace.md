# ECU-BD-AQ Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-aq.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-aq.md).

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical existing ID. `REQ-AQ-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-CLI-*`, `REQ-BD-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-FN-001` | SYS.1 | The air-quality function shall acquire PM2.5/VOC values over LIN, check range/plausibility/freshness, publish a bounded `AirQualityIndex` and `RecircAdvice`, disable auto-recirculation after 10 min *(illustrative)* of continuous recirculation and force fresh air whenever `DefrostReq` is active [Ref 1]. | Cabin air quality without fogging or stale-air side effects. | QM / P2 | `REQ-BODY-CLI-005`, `REQ-BD-FN-003`, `UC-BD-05` | HIL sensor injection and vehicle air-quality test | `UC-AQ-01`, `UC-AQ-02`, `UC-AQ-05` |
| `REQ-AQ-FN-002` | SWE.1 | Fragrance dosing shall occur only with confirmed occupancy, valid cartridge state and active ventilation, shall enforce a calibrated maximum dose per hour *(illustrative)*, and shall stop immediately on stall, empty cartridge, ajar state or defrost request *(assumption)*. | Prevent uncontrolled dosing and nuisance odour. | QM / P3 | `REQ-BD-FN-005`, `REQ-BODY-CLI-005` | Bench pump stall and HIL inhibit matrix | `UC-AQ-03` |
| `REQ-AQ-FN-003` | SWE.1 | Ioniser HV output shall be enabled only with valid leakage read-back and no ozone-critical or defrost inhibit, and shall de-energise within 100 ms *(illustrative)* on leakage, door-open or loss of command freshness *(assumption)*. | Bound HV leakage and cabin ozone exposure. | QM / P2 | `REQ-BD-FN-005`, `REQ-BD-SF-004` | HV leakage fault injection and ozone test-chamber check | `UC-AQ-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-PT-001` | SYS.2 | PM/VOC LIN timeout shall be detected within 500 ms *(illustrative, aligned with climate `U1D43-87`)*; defrost dominance shall suspend recirculationAdvice, dosing and ioniser within 100 ms *(illustrative)*; ioniser HV de-energise on leakage shall complete within 100 ms *(illustrative)*. | Bound stale-sensor and HV-leakage exposure. | QM / P2 | `REQ-BD-PT-004`, `REQ-BODY-CLI-010` | HIL timeout injection and HV bench timing | `UC-AQ-02`, `UC-AQ-04`, `UC-AQ-05` |
| `REQ-AQ-PT-002` | SWE.2 | `SWC-BD-PM-VOC` shall run in a 100 ms cyclic task, `SWC-BD-FRAGRANCE` and `SWC-BD-IONISER` in a 50 ms task and `SWC-BD-AQ-DIAG` in a 20 ms task with WCET <= 30 % of each period *(illustrative)*; LIN commander schedule runs at 19.2 kbit/s typical within 1–20 kbit/s [Ref 6]. | Deterministic comfort scheduling isolated from ZCU safety tasks. | QM / P2 | `REQ-BD-PT-003` | Target WCET measurement and schedule-table audit | `UC-AQ-01`, `UC-AQ-03` |
| `REQ-AQ-PT-003` | NFR | Air-quality-function-attributable parked current shall meet LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable supply [Ref 13]; per-ZCU allocation < 5 mA *(assumption)* requires OEM exemption reconciliation. | Prevent battery discharge during parking. | QM / P3 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 bench measurement over 12 h | `UC-AQ-01` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-SF-001` | SYS.1 | Safety Goal / FFI boundary: the QM air-quality function shall never override defrost/demist visibility or inhibit fresh-air ventilation; any fault shall default to outputs off and fresh-air advice, with freedom from interference from ASIL-B ZCU tasks per ISO 26262-9 [Ref 16]. | Visibility safety dominates comfort; QM-to-ASIL coexistence. | QM with ASIL-B interface boundary *(illustrative)* | `REQ-BD-SF-001`, `REQ-BD-SF-003`, `REQ-BODY-CLI-005` | HIL defrost arbitration and FFI review | `UC-AQ-02`, `UC-AQ-04` |
| `REQ-AQ-SF-002` | SYS.2 | TSR: ioniser HV enable shall use dual-inverted storage and an independent hardware leakage comparator; dosing pump output shall have an eFuse cut-off independent of MCU software; safe state = dosing off, HV off, fresh-air default [Ref 13]. | Detect systematic and random faults in HV/pump stages. | QM with safety interface *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-004` | Fault injection on dual-word, leakage comparator and eFuse | `UC-AQ-03`, `UC-AQ-04` |
| `REQ-AQ-SF-003` | SWE.1 | SSR: invalid LIN checksum/counter, NVM CRC or SOME/IP sequence shall **not** command dosing or ioniser HV; PM sensor fault shall disable auto-recirculation rather than hold stale advice; ISO 21448:2022 SOTIF mitigations shall bound sensor cross-sensitivity and stale-air effects [Ref 7]. | Fail-safe on communication/sensor loss and predictable performance limits. | QM / P2 | `REQ-BD-SF-003`, `REQ-BODY-CLI-010` | Unit fault injection and SOTIF review | `UC-AQ-01`, `UC-AQ-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-SE-001` | SYS.2 | CAN FD/SOME/IP fragrance, ioniser and air-quality mode commands shall be protected by SecOC MAC + freshness or authenticated service transport through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 5]. | Prevent unauthorised continuous dosing or ioniser activation. | Security P2 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-AQ-03`, `UC-AQ-04` |
| `REQ-AQ-SE-002` | SWE.1 | Protected diagnostic writes to dosing limits, ioniser HV limits and sensor calibration shall require `0x27` SecurityAccess or `0x29` Authentication first; HSM-backed key storage with anti-rollback counter — `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 8, Ref 9]. | Block unauthorised emission/ozone-relevant calibration. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication-bypass and signed-rollback test | `UC-AQ-06` |
| `REQ-AQ-SE-003` | SWE.2 | The gateway shall reject unauthenticated DoIP routing activation and unauthenticated SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound external attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Penetration test on diagnostic and service ports | `UC-AQ-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-DI-001` | SYS.2 | The air-quality function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 8, Ref 10]. | Common EOL and service diagnostic baseline. | QM / P2 | `REQ-BD-DI-001`, `REQ-BD-DI-003` | UDS conformance suite and timing measurement | `UC-AQ-06` |
| `REQ-AQ-DI-002` | SWE.2 | PM/VOC sensor, fragrance pump and ioniser LIN responders shall be reachable via UDSonLIN segmented transport on `0x3C`/`0x3D` with classic checksum, unique NAD per responder and functional NAD `0x7E` single-frame only; schedule starvation shall be detected [Ref 6, Ref 9, Ref 11]. | Reach sensor and actuator LIN nodes for EOL/service. | QM / P2 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | Gateway segmentation and starvation fault test | `UC-AQ-05`, `UC-AQ-06` |
| `REQ-AQ-DI-003` | SWE.3 | DTCs shall store a snapshot of battery voltage, junction temperature, PM2.5/VOC raw value, dosing pump current, ioniser leakage current and SecOC/E2E failure counters; `0x31` RoutineControl shall cover sensor communication check, dosing self-test and HV leakage test *(DTC hex codes illustrative)* [Ref 1, Ref 8]. | Traceable diagnosis and EOL validation. | QM / P2 | `REQ-BD-DI-003`, `U1D43-87` [Ref 1] | Fault injection plus `0x19` snapshot readback | `UC-AQ-03`, `UC-AQ-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent sensor/actuator channels at a configuration gate rather than unconditional branching; invalid CRC defaults to monitor-only with dosing and ioniser off. | One binary across variants with deterministic safe fallback. | QM / P2 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-AQ-01`, `UC-AQ-04` |
| `REQ-AQ-CF-002` | SWE.2 | LDF, NAD tables, PM/VOC calibration curves, dosing limits and ioniser HV limits shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 6, Ref 13]. | Avoid frame collision and calibration drift. | QM / P2 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and bus schedule trace | `UC-AQ-03`, `UC-AQ-06` |
| `REQ-AQ-CF-003` | SWE.3 | Market coding shall select regional cabin-air test and fragrance/ioniser enable policy by data without forking safety/source code; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 12]. | Regulatory compliance by configuration. | QM / P2 | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-AQ-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, RTE-invoked `E2EXf` [Ref 4] and SecOC MAC + freshness value on fragrance/ioniser commands [Ref 5]. | Interoperable, tamper-evident zone communication. | QM / P2 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-AQ-03`, `UC-AQ-04` |
| `REQ-AQ-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity and enhanced checksum for 2.x responders; `0x3C`/`0x3D` diagnostic frames always use classic checksum; PM2.5 and VOC frames include a payload counter *(illustrative)* [Ref 6, Ref 11]. | Detect corrupted or stale sensor and dosing frames. | QM / P2 | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-AQ-01`, `UC-AQ-05` |
| `REQ-AQ-IF-003` | SWE.1 | `AirQualityIndex`, `RecircAdvice`, `FragranceCmd` and `IoniserState` over SOME/IP + SD / CAN FD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; timeout *(illustrative 500 ms; SD TTL 3 s assumption)* shall disable auto-recirculation advice and de-energise dosing/ioniser. | Preserve fresh-air default on service loss. | QM / P2 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and E2E status check | `UC-AQ-01`, `UC-AQ-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 12]. | Electrical stress survival without unsafe dosing or HV leakage. | QM / P2 | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-AQ-03`, `UC-AQ-04` |
| `REQ-AQ-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 13]; EMC shall be qualified separately under **UN R10 07 series** (30 V/m 20–2000 MHz >90%, 10 V/m 2000–6000 MHz >90% for ALSE/vehicle methods) and CISPR 25 because ISO 16750-2 excludes EMC [Ref 14, Ref 15, Ref 12]. | Prevent RF-induced spurious dosing or ioniser leakage. | QM / P2 | `REQ-BD-EN-002`, `REQ-BD-EN-005` | LV 124 and UN R10 EMC test reports | `UC-AQ-03`, `UC-AQ-04` |
| `REQ-AQ-EN-003` | HWE | Dosing pump and ioniser HV drivers shall derate on junction-temperature rise and cut off before thermal shutdown *(thresholds illustrative)*; outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 13]; ioniser leakage comparator shall be independent of software. | Prevent thermal damage and HV leakage under stress. | QM / P2 | `REQ-BD-EN-003`, `REQ-AQ-SF-002` | Thermal chamber load test and leakage fault injection | `UC-AQ-04` |

---
