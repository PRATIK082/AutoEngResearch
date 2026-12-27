# ECU-AD-FR Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-fr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-fr.md).

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-FR-<TYPE>-NNN` and trace back to canonical `ECU-AD-FR` and the D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-FUN-001` | `ECU-AD-FR` shall generate and schedule 76–77 GHz FMCW chirps, control TX/RX channels and radome heater, and monitor MMIC PLL lock, temperature and antenna mismatch *(sourced RF band: public regulatory filing cited in [References](#references))* . | ASIL-B *(illustrative)* / P1 | `UTP-FR-001`, `ITP-FR-003` | `ECU-AD-FR`, `REQ-AD-FUN-002`; `UC-FR-001`, `UC-FR-004` |
| `REQ-FR-FUN-002` | `ECU-AD-FR` shall execute range FFT, Doppler FFT, angle estimation, CFAR detection and clustering with bounded buffers to produce detection-level radar data and ISO 23150-11 feature/advanced-detection signals. | ASIL-B *(illustrative)* / P1 | `UTP-FR-002`, `ITP-FR-004` | `ECU-AD-FR`, `REQ-AD-IF-001`; `UC-FR-001`, `UC-FR-002` |
| `REQ-FR-FUN-003` | `ECU-AD-FR` shall associate detections into tracks, estimate position, radial velocity, azimuth, RCS *(illustrative)* and covariance, attach the hardware capture timestamp referenced to gPTP, and publish ISO 23150-2 potentially-moving-object and ISO 23150-20 sensor health/performance/calibration signals. | ASIL-B *(illustrative)* / P1 | `UTP-FR-003`, `ITP-FR-005` | `ECU-AD-FR`, `REQ-AD-FUN-002`; `UC-FR-001`, `UC-FR-003` |
| `REQ-FR-FUN-004` | `ECU-AD-FR` shall protect outgoing object/detection streams with AUTOSAR E2E Profile 5 and SecOC, support CAN FD (corner) and 100BASE-T1 (front) transport, and provide UDS diagnostics and signed calibration routines. | ASIL-B / CAL 2 *(illustrative)* / P1 | `ITP-FR-006` | `ECU-AD-FR`, `REQ-AD-IF-003`, `REQ-AD-DIA-003`; `UC-FR-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-PRF-001` | Front long-range chirp-to-object cycle shall be 20–60 ms *(illustrative)*; a public regulatory filing for a comparable long-range radar reports 0.36–250 m range, +/-6 deg horizontal at 200 m, 60 ms cycle and up to 24 detected objects *(sourced; not a type-approval limit for this design)*. | ASIL-B *(illustrative)* / P1 | `STP-FR-003` (chamber and HIL timing trace) | `ECU-AD-FR`, `REQ-AD-PRF-001`; `UC-FR-001` |
| `REQ-FR-PRF-002` | Hardware capture timestamp shall reference the `IEEE 802.1AS` gPTP domain with <1 ms capture-to-fusion skew *(assumption)*; loss of gPTP beyond 100 ms holdover *(assumption)* shall set a time-sync degradation flag in the ISO 23150-20 health signal. | ASIL-B *(illustrative)* / P1 | `STP-FR-004` | `ECU-AD-FR`, `REQ-AD-PRF-003`; `UC-FR-001` |
| `REQ-FR-PRF-003` | A 100 ms object-frame timeout or 3-cycle E2E/counter debounce *(illustrative)* shall quarantine the radar source; buffer overflow shall truncate to static caps and set the ISO 23150-20 sensor-performance degradation flag. | ASIL-B *(illustrative)* / P1 | `ITP-FR-007` (fault injection) | `ECU-AD-FR`, `REQ-AD-PRF-005`; `UC-FR-002` |
| `REQ-FR-PRF-004` | The ASIL-B `ECU-AD-FR` DSP/MCU task shall reserve worst-case execution time with static resource groups and bounded loop caps *(assumption: <=128 detections, <=32 tracks)* so health supervision remains schedulable under thermal derate. | ASIL-B *(illustrative)* / P1 | `ITP-FR-008` (load and thermal stress) | `ECU-AD-FR`, `REQ-AD-PRF-007`; `UC-FR-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-SAF-001` | `ECU-AD-FR` implements the allocation of Safety Goal `SG-AD-007` (no hazardous object omission or false-object burst from a radar front-end fault): ASIL-B *(illustrative)* sensor-integrity requirement, with ASIL-D AEBS safety handled downstream in `ECU-AD-RC` fusion and `ECU-AD-CA` independent evaluation per ISO 26262-9:2018 Clause 5 *(illustrative decomposition pending OEM HARA)*. | ASIL-B *(illustrative)* / P1 | `ATP-FR-001`, `STP-FR-005` | `ECU-AD-FR`, `REQ-AD-SAF-001`; `UC-FR-001` |
| `REQ-FR-SAF-002` | Technical Safety Requirement `TSR-FR-001`: detection of MMIC/PLL fault, ADC/FFT buffer overflow, timestamp discontinuity, calibration checksum mismatch, E2E CRC/counter fault, persistent RF interference or radome attenuation shall within the FTTI budget of 100–150 ms *(illustrative)* drive the safe state (fail-silent radar object output, ISO 23150-20 `SensorDefectReason` / `SensorExternalDisturbed` flags, `U1A1C` DTC). | ASIL-B *(illustrative)* / P1 | `STP-FR-006`, `ITP-FR-009` (fault injection) | `ECU-AD-FR`, `REQ-AD-SAF-005`; `UC-FR-001`, `UC-FR-004` |
| `REQ-FR-SAF-003` | Freedom from interference shall be demonstrated between the ASIL-B `ECU-AD-FR` partition and QM zone-gateway/radio partitions on `ZCU-FL/FR` via spatial/temporal isolation, memory protection and resource-group budgets, and between adjacent radar instances (front vs corner) per ISO 26262-9:2018. | ASIL-B *(illustrative)* / P1 | `STP-FR-007`, `ITP-FR-010` | `ECU-AD-FR`; `UC-FR-002` |
| `REQ-FR-SAF-004` | SOTIF measures per ISO 21448:2022 shall address low-radar-cross-section pedestrians/cyclists, rain/ice radome attenuation, multi-path ghost targets and mutual RF interference without E/E faults by CFAR/threshold margins, interference flags and ODD restriction; scenario coverage uses ISO 34505:2025 *(standard)*. | ASIL-B / SOTIF *(illustrative)* / P1 | `ATP-FR-002` (scenario catalogue) | `ECU-AD-FR`, `REQ-AD-SAF-006`; `UC-FR-001`, `UC-FR-004` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-SEC-001` | Radar object streams and health signals shall be protected by AUTOSAR E2E Profile 5 and SecOC on CAN FD / 100BASE-T1, with MACsec on any Ethernet backbone segment and Identity and Access Management authorising consumer subscriptions. | CAL 2 *(assumption)* / P1 | `ITP-FR-011`, `STP-FR-008` | `ECU-AD-FR`, `REQ-AD-SEC-001`; `UC-FR-001` |
| `REQ-FR-SEC-002` | Secure boot with signed radar firmware, signed alignment calibration and HSM-protected SecOC keys shall gate activation of `ECU-AD-FR`; a signature failure shall select the golden A/B slot, fail-silent radar output and log a security event to `ECU-SY-DEM`. | CAL 2 *(assumption)* / P1 | `ITP-FR-012` | `ECU-AD-FR`, `REQ-AD-SEC-002`; `UC-FR-005` |
| `REQ-FR-SEC-003` | Diagnostic calibration writes via UDS shall require authenticated elevation (`0x27` SecurityAccess or `0x29` Authentication per ISO 14229-1:2026); unsigned `0x2E` / `0x31` alignment requests shall be rejected and logged. | CAL 2 *(assumption)* / P2 | `ITP-FR-013` | `ECU-AD-FR`, `REQ-AD-DIA-003`; `UC-FR-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229-1:2026 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-DIA-001` | `ECU-AD-FR` shall be reachable over DoIP ISO 13400 via the zone gateway for UDS ISO 14229-1:2026 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard timing values from D3 baseline)*. | QM–ASIL-B / P1 | `ITP-FR-014` | `ECU-AD-FR`, `REQ-AD-DIA-001`; `UC-FR-005` |
| `REQ-FR-DIA-002` | MMIC/PLL fault, ADC/FFT overflow, E2E CRC/counter, frame timeout, timestamp jump, calibration checksum, radome heater fault and RF interference shall set instance-specific DTCs in the `U1A1C` (D3 baseline radar object invalid) and `U1A90`–`U1A9F` range *(assumption)* and set the matching radar-source bit in the `ECU-AD-DC` health DID. | ASIL-B *(illustrative)* / P1 | `STP-FR-009`, `ITP-FR-015` | `ECU-AD-FR`, `REQ-AD-DIA-002`; `UC-FR-001`, `UC-FR-004` |
| `REQ-FR-DIA-003` | Alignment routines (`0x31` RID for azimuth offset, chirp slope, antenna phase and radar extrinsics) shall verify signed payload, checksum and monotonic version before NvM commit; failed commit retains previous valid alignment atomically. | ASIL-B *(illustrative)* / P2 | `ITP-FR-016` | `ECU-AD-FR`, `REQ-AD-DIA-003`, `REQ-FR-SEC-003`; `UC-FR-005` |
| `REQ-FR-DIA-004` | `ECU-AD-FR` shall expose DID values for instance role (front/corner), alignment hash, MMIC temperature, PLL status, interference ratio, radome heater status, degradation bitmask and last pre-event detection snapshot *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-B *(illustrative)* / P2 | `STP-FR-010` | `ECU-AD-FR`, `REQ-AD-DIA-004`; `UC-FR-004` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate one front long-range radar and two corner radars with object-level ISO 23150-11 output only; raw Doppler export disabled. | QM–ASIL-B / P1 | `ATP-FR-003` | `ECU-AD-FR`, `REQ-AD-CFG-001`; `UC-FR-001`, `UC-FR-002` |
| `REQ-FR-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable four corner instances and optional raw Doppler / radar-cube export to `ECU-AD-SF` over 1000BASE-T1 *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-FR-004` | `ECU-AD-FR`, `REQ-AD-CFG-002`; `UC-FR-004` |
| `REQ-FR-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select the wider front corridor and heavy-vehicle detection/threshold profile *(assumption)*; unknown or tampered signed variant manifest shall fail-silent every radar instance and set `U1A9E`. | ASIL-B *(illustrative)* / P1 | `ATP-FR-005`, `ITP-FR-017` | `ECU-AD-FR`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-FR-005` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-IF-001` | Radar-to-fusion logical interfaces shall follow ISO 23150-11:2026 (feature, advanced-detection and detection levels), ISO 23150-2:2026 (potentially moving objects) and ISO 23150-20:2026 (sensor performance, `SensorHealthInformationInterface`, calibration, time-sync, external disturbance); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services on the fusion side *(standard mapping)*. | ASIL-B *(illustrative)* / P1 | `ITP-FR-018` (schema and capability conformance) | `ECU-AD-FR`, `REQ-AD-IF-001`; `UC-FR-001`, `UC-FR-002` |
| `REQ-FR-IF-002` | Consumers shall process radar data by its package capture timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; object attributes shall use SI units (m, m/s, rad, s), little-endian payloads on automotive Ethernet, explicit network byte order in SOME/IP, and a fixed design-time capability vector. | ASIL-B *(illustrative)* / P1 | `ITP-FR-019` | `ECU-AD-FR`, `REQ-AD-IF-002`; `UC-FR-003` |
| `REQ-FR-IF-003` | Periodic radar objects and health streams shall use AUTOSAR E2E Profile 5 (8-bit explicit counter, 16-bit CRC polynomial 0x1021, system-unique 16-bit implicit Data ID) plus SecOC MAC; E2E detects faults only, so `FR-E2ETx` and upstream `ECU-AD-RC` / `ECU-AD-BSM` shall own timeout and source-quarantine reactions *(standard: AUTOSAR FO E2E)*. | ASIL-B *(illustrative)* / P1 | `ITP-FR-020` (E2E fault injection) | `ECU-AD-FR`, `REQ-AD-IF-003`; `UC-FR-001` |
| `REQ-FR-IF-004` | Corner instances publish CAN FD radar objects to `ECU-AD-BSM` while the front instance publishes over 100BASE-T1 to `ECU-AD-RC` / `ECU-AD-SF`; `IEEE 802.1AS` gPTP distributes the domain clock, 802.1Qbv schedules safety traffic and MACsec protects the backbone. | ASIL-B *(illustrative)* / P1 | `STP-FR-011`, `ITP-FR-021` | `ECU-AD-FR`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-FR-001`, `UC-FR-002` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-ENV-001` | Radar MMIC, radome, antenna and `ZCU-FL/FR` housing shall meet UN R10 electromagnetic compatibility and ISO 16750 temperature, humidity, vibration, chemical and stone-chip loading for exterior bumper mounting; heater status maps to ISO 23150-20 `StatusSensorHeating` semantics *(standard mapping)*. | QM–ASIL-B / P1 | `STP-FR-012` (EMC and environmental qualification) | `ECU-AD-FR`, `REQ-AD-ENV-001`; `UC-FR-004`, `UC-FR-005` |
| `REQ-FR-ENV-002` | During crank dip or eFuse load-shed, radome heaters shall be shed first while MMIC object generation, E2E supervision and `SAFETY-ISLAND` supply remain available with hold-up storage *(assumption: 10 s)*. | ASIL-B *(illustrative)* / P1 | `STP-FR-013` (crank-dip test) | `ECU-AD-FR`, `REQ-AD-ENV-002`; `UC-FR-004` |
| `REQ-FR-ENV-003` | Thermal derate shall first reduce optional raw-Doppler export and non-safety logging; ASIL-B chirp/DSP/object/E2E runnables shall never be throttled below their static resource group *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-FR-014` (thermal chamber + DVFS stress) | `ECU-AD-FR`, `REQ-AD-ENV-003`; `UC-FR-005` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---
