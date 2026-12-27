# ECU-AD-USS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-uss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-uss.md).

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-USS-<TYPE>-NNN` and trace back to canonical `ECU-AD-USS` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-USS-FUN-001` | `ECU-AD-USS` shall drive sequenced transducer excitation with interference-mitigation coding and acquire analogue echoes with gain and temperature measurement. | ASIL-B *(illustrative)* / P1 | `UTP-USS-001`, `ITP-USS-003` | `ECU-AD-USS`, `REQ-AD-FUN-002`; `UC-USS-001` |
| `REQ-USS-FUN-002` | `ECU-AD-USS` shall convert echo time-of-flight into distance in m with temperature-compensated speed of sound and confidence, and reject crosstalk and double echoes. | ASIL-B *(illustrative)* / P1 | `UTP-USS-002`, `ITP-USS-004` | `UC-USS-002` |
| `REQ-USS-FUN-003` | `ECU-AD-USS` shall publish ISO 23150-14:2026 UFI / ADLI / UDI ultrasonic logical interfaces and ISO 23150-20:2026 health, calibration, heating and cleaning signals via `ara::adi::sensoritf` plus zone obstacle map on LIN/CAN FD. | ASIL-B *(illustrative)* / P1 | `ITP-USS-005`, `UTP-USS-003` | `REQ-AD-IF-001`; `UC-USS-001` |
| `REQ-USS-FUN-004` | `ECU-AD-USS` shall perform transducer open/short self-test, contamination/icing estimation and heater/cleaner status reporting under eFuse load-shed. | QM / P2 | `STP-USS-007` | `REQ-AD-ENV-002`; `UC-USS-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-USS-PRF-001` | Zone obstacle map shall be published at 20–50 ms cycle *(illustrative)* with a 100 ms reception timeout *(illustrative)* and 3-cycle fault debounce *(illustrative)*. | ASIL-B *(illustrative)* / P1 | `STP-USS-002`, `ITP-USS-006` | `REQ-AD-PRF-005`; `UC-USS-001` |
| `REQ-USS-PRF-002` | Full transducer sweep and echo DSP shall complete within 15–25 ms *(illustrative)*; overrun truncates the sweep with a reduced-coverage flag rather than publishing a partial map as complete. | ASIL-B *(illustrative)* / P1 | `UTP-USS-004`, `ITP-USS-007` | `UC-USS-002` |
| `REQ-USS-PRF-003` | Acoustic time-of-flight measurement time shall be translated to zone gPTP domain time using calibrated acoustic propagation and bus transit offsets; timestamp skew >2 ms *(assumption)* shall veto zone publication. | ASIL-B *(illustrative)* / P2 | `STP-USS-008`, `ITP-USS-008` | `REQ-AD-IF-001`; `UC-USS-003` |
| `REQ-USS-PRF-004` | Transducer self-test shall detect open/short impedance fault within 500 ms *(illustrative)* at boot and during parking cycles. | QM / P2 | `STP-USS-009` | `UC-USS-006` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-USS-SAF-001` | Safety Goal contribution: `ECU-AD-USS` shall not omit an obstacle inside the active parking corridor or report a false obstacle causing an unintended braking/steering request; ASIL-B *(illustrative)* pending OEM HARA. | ASIL-B *(illustrative)* / P1 | `HAZ-USS-001`, `ATP-USS-001` | `REQ-AD-SAF-001`; `UC-USS-001` |
| `REQ-USS-SAF-002` | Every zone map shall carry `NumberOfValidServingSensors`, per-transducer health and coverage flag so `ECU-AD-PA` can veto an incomplete corridor. | ASIL-B *(illustrative)* / P1 | `ITP-USS-009` | `REQ-AD-SAF-002`; `UC-USS-003` |
| `REQ-USS-SAF-003` | ISO 21448:2022 SOTIF trigger conditions for soft/angled objects, wet bumper attenuation, snow/ice film and acoustic crosstalk shall be reported via `SensorExternalDisturbed` and covered by ISO 34505:2025 scenarios. | ASIL-B *(illustrative)* / P1 | `ATP-USS-002`, `STP-USS-010` | `REQ-AD-SAF-009`; `UC-USS-005` |
| `REQ-USS-SAF-004` | Safe state on zone fault is fail-silent output with `SensorInputSignalStatus:kMissing` / `kImplausible` and `U1A24`; automated parking is inhibited and an active manoeuvre executes emergency stop via `ECU-AD-PA`. | ASIL-B *(illustrative)* / P1 | `STP-USS-003`, `ITP-USS-010` | `REQ-AD-SAF-005`; `UC-USS-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-USS-SEC-001` | Secure boot and HSM-backed image verification shall protect zone sensor firmware per ISO/SAE 21434:2021 and UN R155 [2025/5]. | QM / P1 | `STP-USS-011`, `ITP-USS-011` | `REQ-AD-SEC-001`; `UC-USS-006` |
| `REQ-USS-SEC-002` | OTA/RXSWIN updates shall follow UN R156 01 series (in force 2026-06-04) with signed A/B images and golden-slot rollback on hash mismatch. | QM / P1 | `ATP-USS-006` | `REQ-AD-SEC-002`; `UC-USS-006` |
| `REQ-USS-SEC-003` | Calibration DID writes and `0x31` routines shall require UDS `0x27` SecurityAccess (seed/key) or `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; `0x27` and `0x29` are distinct. | QM / P1 | `ITP-USS-012` | `REQ-AD-SEC-004`; `UC-USS-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-USS-DIA-001` | `ECU-AD-USS` shall report transducer open/short, echo timeout, crosstalk and zone timestamp fault via UDS `0x19` DTC `U1A24` and derived codes `U1A61`–`U1A65` *(assumption)* with per-transducer snapshot. | ASIL-B *(illustrative)* / P1 | `ITP-USS-013`, `STP-USS-012` | `REQ-AD-DIA-001`; `UC-USS-006` |
| `REQ-USS-DIA-002` | UDS `0x22` DID shall expose per-transducer impedance, ambient temperature, speed-of-sound coefficient, coverage flag and calibration version *(assumption)*; writes via `0x2E` require `0x27` or `0x29`. | QM / P2 | `ITP-USS-014` | `REQ-AD-DIA-002`; `UC-USS-005` |
| `REQ-USS-DIA-003` | UDS `0x31` routine control for transducer gain, speed-of-sound and bumper-offset calibration shall verify signed payload, checksum and monotonic version before NvM commit; ADI does not support sensor-control interfaces. | ASIL-B *(illustrative)* / P2 | `ITP-USS-015` | `REQ-AD-DIA-003`; `UC-USS-006` |
| `REQ-USS-DIA-004` | `ECU-AD-USS` shall expose zone disturbance and heating/cleaning DIDs to `ECU-AD-DC` and log pre-fault transducer bitmap to `ECU-SY-DEM`. | QM / P2 | `STP-USS-013` | `REQ-AD-DIA-004`; `UC-USS-003` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-USS-CFG-001` | `VAR-CEV-001` shall enable 8 front + 8 rear transducers for park-distance and basic PA *(assumption)*. | QM / P1 | `ATP-USS-003` | `REQ-AD-CFG-001`; `UC-USS-004` |
| `REQ-USS-CFG-002` | `VAR-PSUV-001` shall enable 12 transducers across four zones with full UFI/ADLI/UDI capability vector fixed at design time *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-USS-004` | `REQ-AD-CFG-002`; `UC-USS-001` |
| `REQ-USS-CFG-003` | `VAR-CVAN-001` shall load extended rear-corridor and trailer-proximity detection parameters *(assumption)*. | QM / P2 | `ATP-USS-005` | `REQ-AD-CFG-003`; `UC-USS-003` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-USS-IF-001` | Zone bus shall carry obstacle distance in m, confidence and transducer health over LIN (checksum) or CAN FD (AUTOSAR E2E Profile 5), little-endian; ISO 23150-14:2026 UFI/ADLI/UDI shall be published via `ara::adi::sensoritf` at the zone gateway. | ASIL-B *(illustrative)* / P1 | `ITP-USS-001` | `REQ-AD-IF-001`; `UC-USS-001` |
| `REQ-USS-IF-002` | Consumers shall process ADI data by package timestamp rather than arrival time (`SWS_ADI_00005`) and use ISO 23150-20:2026 health signals for zone degradation gating. | ASIL-B *(illustrative)* / P1 | `ITP-USS-002` | `REQ-AD-IF-001`; `UC-USS-003` |
| `REQ-USS-IF-003` | Event-triggered SOME/IP or DDS zone status shall have an explicit timeout/liveliness owner; AUTOSAR E2E protects periodic/mixed-periodic data and provides detection only. | ASIL-B *(illustrative)* / P1 | `ITP-USS-006` | `REQ-AD-IF-006`; `UC-USS-003` |
| `REQ-USS-IF-004` | Zone timestamp shall include acoustic propagation and bus transit latency calibration fields to allow gPTP-domain alignment with camera surround-view feeds. | ASIL-B *(illustrative)* / P2 | `ITP-USS-008` | `REQ-AD-IF-001`; `UC-USS-002` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-USS-ENV-001` | Bumper transducers and zone electronics shall meet UN R10 EMC and ISO 16750 temperature, humidity, water ingress, vibration and chemical loading *(illustrative exterior mounting class)*. | ASIL-B *(illustrative)* / P1 | `STP-USS-014` | `REQ-AD-ENV-001`; `UC-USS-005` |
| `REQ-USS-ENV-002` | Bumper heater/cleaner load (if fitted) shall be shed by `ECU-EN-EFUSE` during crank dip while `SAFETY-ISLAND` and core USS sensing remain supplied *(assumption)*. | QM / P1 | `STP-USS-015` | `REQ-AD-ENV-002`; `UC-USS-005` |
| `REQ-USS-ENV-003` | Temperature-compensated speed-of-sound coefficient shall be valid across the qualified ambient range *(assumption: -40 deg C to +85 deg C)* with out-of-range values flagged `kImplausible`. | ASIL-B *(illustrative)* / P1 | `STP-USS-016` | `REQ-AD-ENV-003`; `UC-USS-002` |

---
