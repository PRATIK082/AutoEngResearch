# ECU-AD-USS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-uss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-uss.md).

# ECU-AD-USS — Ultrasonic / Parking Sensor ECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / HAZ / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-USS` (Ultrasonic / Parking Sensor ECU, `DERIVED`, domain D3 — ADAS & Autonomous Driving)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. All ASIL, FTTI, cycle, latency, power, memory, temperature, current and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-USS` is the **ultrasonic / parking sensor ECU family** distributed across `ZCU-FL`, `ZCU-FR`, `ZCU-RL` and `ZCU-RR`, driving bumper transducer arrays *(assumption: 8–12 transducers per zone)* and converting acoustic echo time-of-flight into a close-range obstacle map. It terminates analogue transducer signals at the nearest zone controller, compensates echo range for ambient temperature and vehicle speed, detects transducer open/short and crosstalk, and publishes ISO 23150-14:2026 ultrasonic logical interfaces (UFI / ADLI / UDI) plus ISO 23150-20:2026 health through the zone gateway via AUTOSAR AP R24-11 `ara::adi::sensoritf`. Primary consumer is `ECU-AD-PA` (automated and remote parking) with corroboration from `ECU-AD-SVC` and `ECU-AD-BSM`; it has **no brake or steering authority**.

Working principle in one cycle: (1) schedule sequenced transducer excitation with pseudo-random phase/chirp coding to suppress mutual interference; (2) sample returned echo with analogue front-end gain and temperature-compensated speed-of-sound model; (3) estimate time-of-flight, convert to distance in m with confidence, reject crosstalk and double-echo outliers; (4) aggregate zone detections into a bounded close-range obstacle/free-space map stamped against the zone gPTP domain clock with acoustic propagation and bus transit latency calibration; (5) publish E2E-protected LIN/CAN FD zone data and ISO 23150-14/-20 logical services, and on transducer open/short, timeout or corridor violation fail silent by inhibiting automated parking or requesting emergency stop through `ECU-AD-PA`.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-USS` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — supervision stays in `ECU-AD-CA` / `ECU-AD-CTRL` | USS is close-range perception; parking emergency stop is arbitrated by `ECU-AD-PA` and D2 |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Primary placement: `ZCU-FL/FR/RL/RR` bumper ECU function** | Minimises analogue transducer lead length and capacitive loss; eFuse power at the zone |
| **G3** | Centralise cross-zone fusion, world model, planning and control on `HPC-ADAS` | **Not hosted here** — cross-zone obstacle map fusion lives in `ECU-AD-PA` / `ECU-AD-SF` | USS exports ISO 23150-14 logical detections and zone obstacle maps |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Not a G4 host** — zone loss triggers parking inhibit, not L3 MRM alone | Close-range acoustic sensing is outside highway ODD |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **G5 boundary realised here** — bumper transducer SEooC publishes ISO 23150-14/-20 logical outputs only | Raw echo waveforms are excluded from ISO 23150 and remain supplier-specific |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `ZCU-FL` / `ZCU-FR` / `ZCU-RL` / `ZCU-RR` bumper sensor controller, feeding `ECU-AD-PA`, `ECU-AD-SVC`, `ECU-AD-BSM` | Baseline catalogue |
| **SoC class** | Sensor MCU with ultrasonic transducer driver, AFE, temperature sensor and LIN/CAN FD transceiver *(illustrative selection; no part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Classic RTE on zone sensor MCU (LIN / CAN FD, `Dem`/`Dcm`, E2E Profile 1 on LIN or Profile 5 on CAN FD); ISO 23150-14:2026 UFI/ADLI/UDI and ISO 23150-20:2026 health bound via AUTOSAR AP R24-11 `ara::adi::sensoritf` at the zone-to-HPC gateway; IEEE 802.1AS gPTP domain stamping at zone boundary; UDS over DoIP | Baseline + standard mapping |
| **Power / thermal** | 1–3 W per bumper zone *(illustrative)*; transducer drive pulses supplied by zone eFuse; heated/cleaned bumper option reported via `StatusSensorHeating` / `StatusSensorCleaning` *(assumption)* | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Static echo buffer and obstacle map array *(assumption: <=32 detections per zone, <=12 transducers per zone)*; no heap, bounded loops | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for close-range obstacle-map integrity and timeliness feeding `ECU-AD-PA`; ISO 21448:2022 SOTIF for soft objects, wet bumpers and acoustic occlusion | *(illustrative)* |
| **Variant applicability** | `VAR-CEV-001`: 8 front + 8 rear transducers for park-distance and basic PA *(assumption)* · `VAR-PSUV-001`: 12 sensors across four zones plus surround-view fusion for automated/remote parking *(assumption)* · `VAR-CVAN-001`: extended rear-corridor and trailer-proximity parameters *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-AD-001`, `HWE-AD-001`, `REQ-USS-IF-001`, `REQ-USS-SAF-001`):

```mermaid
flowchart LR
  XD["Bumper ultrasonic transducers"] --> DRV["USS-XcvrDrive pulse scheduler"]
  DRV --> AFE["Analogue echo front end and temperature"]
  AFE --> DSP["USS-EchoDSP ToF and crosstalk filter"]
  DSP --> MAP["USS-ObstacleMap zone free space"]
  MAP --> TX["USS-E2ETx LIN and CAN FD"]
  TX --> ZCU["ZCU-FL FR RL RR gateway"]
  ZCU --> ADI["ara::adi::sensoritf UFI ADLI UDI"]
  ADI --> PA["ECU-AD-PA and ECU-AD-SF"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> ZCU
  DG["USS-DiagThermal transducer and icing diagnostics"] --> ADI
  DIAG["Tester via DoIP and ECU-SY-DEM"] --> DG
```

Diagram D2 — Placement-gate and safe-state decision (traces `G2`, `G5`, `REQ-USS-SAF-002`, `REQ-USS-SAF-004`):

```mermaid
flowchart TD
  A["Acoustic echo at bumper transducer"] --> B{"G2 short-reach analogue sensor?"}
  B -->|"yes"| C["Terminate at nearest ZCU bumper controller"]
  B -->|"no"| D["Return to alternative allocation"]
  C --> E{"G5 supplier certified front end?"}
  E -->|"yes"| F["Publish ISO 23150-14 UFI ADLI UDI logical outputs"]
  E -->|"no"| G["Private echo map"]
  F --> H{"Transducer health ToF and timestamp valid?"}
  G --> H
  H -->|"no"| X["Fail-silent: zone kMissing and inhibit automated parking"]
  H -->|"yes"| Z["Publish zone obstacle map to ECU-AD-PA"]
```

---

## 2. Use Cases (`UC-USS-*`)

Six concrete use cases derived from the D3 catalogue (`UC-AD-005`, `UC-AD-008`, `UC-AD-011`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-USS-001` | Close-range obstacle detection during low-speed automated parking | `UC-AD-005` | Speed <=15 km/h *(illustrative)*, zone sensors healthy, `ECU-AD-PA` active | Obstacle distance in m with confidence within 20–50 ms *(illustrative)* | Transducer open/short or echo anomaly -> parking inhibit, `U1A24` |
| `UC-USS-002` | Parking-slot length and free-space corridor measurement | `UC-AD-005` | Side zones healthy, temperature compensation calibrated | UFI feature and free-space map for `PA-SlotDet` | Crosstalk or wet-bumper attenuation -> slot rejected, no trajectory generation |
| `UC-USS-003` | Emergency stop guard when USS corridor is violated | `UC-AD-005` | Automated parking active, brake path available | Corridor violation signal to `ECU-AD-PA` / `CTRL-MRM` | Zone timeout -> immediate parking emergency stop, driver takeover demand |
| `UC-USS-004` | Park-distance warning and rear-cross-traffic corroboration | `UC-AD-004` | Reverse or low-speed manoeuvre, bumper clear | Distance and obstacle zone status to HMI and `ECU-AD-BSM` | Frozen echo map -> warning inhibited, no stale distance display |
| `UC-USS-005` | Cold/wet bumper sensing, contamination and heating/cleaning status | `UC-AD-011` | Ambient below 5 deg C or wet bumper *(assumption)* | `StatusSensorHeating` / `StatusSensorCleaning` and reduced-confidence flag | Heater load-shed by `ECU-EN-EFUSE` -> reduced-visibility flag, PA inhibit if unverified |
| `UC-USS-006` | Cold start, transducer self-test, diagnostics and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | Transducer coil / electrical self-test OK, DoIP reachable | Boot or calibration hash mismatch -> retain golden slot, fail-silent, `U1A64` |

Diagram D3 — Use-case to SWC allocation (traces all `UC-USS-*` and `REQ-USS-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-USS-001 close range obstacle"] --> S3["USS-ObstacleMap"]
  U2["UC-USS-002 slot and free space"] --> S3
  U3["UC-USS-003 emergency stop guard"] --> S4["USS-E2ETx"]
  U4["UC-USS-004 park distance warning"] --> S3
  U5["UC-USS-005 contamination heating"] --> S5["USS-DiagThermal"]
  U6["UC-USS-006 self test and OTA"] --> S5
  S1["USS-XcvrDrive"] --> S2["USS-EchoDSP"]
  S2 --> S3
  S3 --> S4
  S5 --> S4
  S4 --> OUT["ZCU gateway and ECU-AD-PA"]
```

---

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

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries **Status**: Approved before its paired test plan may verify it, and every **Implements**: directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-USS-001` Domain intent | Bumper ultrasonic zones deliver close-range obstacle and free-space maps plus health to parking and low-speed functions | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-USS-001` | Vehicle acceptance of parking obstacle and emergency-stop intent | `ECU-AD-USS` |
| `SYS.1` | `SYS1-USS-001` Vehicle/system requirements | ASIL-B *(illustrative)* obstacle-map integrity, SOTIF soft-object / wet-bumper trigger conditions, low-speed parking envelope | SYS.1 Extract | HARA, Safety Goals | `ATP-USS-002` | Proving-ground and ISO 34505:2025 scenario acceptance | `ECU-AD-USS`, `REQ-USS-SAF-001` |
| `HAZ` | `HAZ-USS-001` Hazard analysis and risk assessment | Missing obstacle in corridor, false obstacle causing unintended brake, stale frozen map; ASIL-B *(illustrative)* pending OEM HARA | SYS.1 / SYS.2 | HARA, FMEA/FTA, SOTIF trigger analysis | `ATP-USS-005` | Hazard coverage and trigger-condition sign-off | `REQ-USS-SAF-001`, `REQ-USS-SAF-003` |
| `SYS.2` | `SYS2-USS-001` System allocation and TSR | Terminate transducers at `ZCU-FL/FR/RL/RR`, define ISO 23150-14/-20 and `ara::adi::sensoritf` gateway; `TSR-USS-001` corridor veto | SYS.2 / SYS.3 | TSR, system architectural design | `STP-USS-001` | System/HIL test of zone partitioning, timestamp, FFI and safe state | `ECU-AD-USS`, `REQ-USS-SAF-002` |
| `HWE` | `HWE-USS-001` Hardware requirements | Sensor MCU, ultrasonic transducer driver and AFE, temperature sensor, LIN/CAN FD transceivers, HSM, UN R10 / ISO 16750 | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-USS-002` | HW fault injection (open/short), EMC/water/temperature qualification | `ECU-AD-USS`, `ZCU-*` |
| `SWE.1` | `SWE1-USS-001` Software requirements / SSR | **Implements**: `SYS2-USS-001`, `HWE-USS-001`; pulse scheduling, ToF range, UFI/ADLI/UDI semantics, ADI health, E2E/UDS | SWE.1 | SSR, software requirements | `ITP-USS-001` | Interface, safety-mechanism and diagnostic integration | `REQ-USS-FUN-003`, `REQ-USS-IF-001` |
| `SWE.2` | `SWE2-USS-001` Software architecture | **Implements**: `SWE1-USS-001`; five SWCs on Classic RTE with AP ADI gateway bridge and zone E2E protection | SWE.2 | Software architectural design | `ITP-USS-002` | SWC multi-zone integration, scheduling and FFI test | `ECU-AD-USS` |
| `SWE.3` | `SWE3-USS-001` Module / detailed design | **Implements**: `SWE2-USS-001`; pulse scheduler, bounded echo DSP, temperature compensation, obstacle map, dual-channel gate | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-USS-001` | Module boundary, crosstalk, open/short and timeout unit tests | `ECU-AD-USS` |
| `SWE.4` | `SWE4-USS-001` Code-level design | **Implements**: `SWE3-USS-001`; static transducer-indexed arrays, bounded loops, explicit init, E2E/timestamp guard before publish, MISRA C:2025 / CERT C | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-USS-002` | Static analysis, branch coverage on safety guards, WCET | `ECU-AD-USS` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-USS-001`..`ATP-USS-006` | `DOM-USS-001`, `SYS1-USS-001`, `HAZ-USS-001` | `REQ-USS-FUN-*`, `REQ-USS-SAF-003`, `REQ-USS-CFG-001..003` | `**Status**: Approved` on `SYS.1` and `HAZ` | All `UC-USS-001..006` pass; SOTIF soft-object and wet-bumper scenarios signed off |
| System | `STP-USS-001`..`STP-USS-016` | `SYS2-USS-001`, `HWE-USS-001` | `SYS2-USS-001`, `HWE-USS-001` | `**Status**: Approved` on `HWE` | HIL transducer fault injection, temperature sweep, EMC/water/thermal verified |
| Integration | `ITP-USS-001`..`ITP-USS-015` | `SWE1-USS-001`, `SWE2-USS-001` | `SWE1-USS-001`, `SWE2-USS-001` | `**Status**: Approved` on `SWE.2` | ISO 23150-14/-20 schema, `ara::adi::sensoritf` capability vector, LIN/CAN FD E2E, UDS `0x27`/`0x29`, DoIP verified |
| Unit | `UTP-USS-001`..`UTP-USS-004` | `SWE3-USS-001`, `SWE4-USS-001` | `SWE3-USS-001`, `SWE4-USS-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-USS-001` through `UTP-USS-002`):

```mermaid
flowchart LR
  D["DOM-USS-001"] --> S1["SYS1-USS-001"]
  S1 --> HZ["HAZ-USS-001"]
  HZ --> S2["SYS2-USS-001"]
  S2 --> H["HWE-USS-001"]
  H --> W1["SWE1-USS-001"]
  W1 --> W2["SWE2-USS-001"]
  W2 --> W3["SWE3-USS-001"]
  W3 --> W4["SWE4-USS-001"]
  A["ATP-USS-001"] -.->|"Verifies"| S1
  A -.->|"Verifies"| HZ
  ST["STP-USS-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-USS-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-USS-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC ID | Responsibility | ASIL *(illustrative)* | Partition | Period / trigger | Key inputs | Key outputs |
|---|---|---|---|---|---|---|
| `USS-XcvrDrive` | Sequenced transducer pulse scheduling with interference mitigation and echo AFE control | ASIL-B | `ZCU-*` Classic RTE | 20–50 ms *(illustrative)* | `ScheduleCfg`, `TempRaw` | `EchoSamples`, `XcvrStatus` |
| `USS-EchoDSP` | ToF estimation, temperature-compensated range, crosstalk/double-echo rejection | ASIL-B | `ZCU-*` sensor DSP | per sweep *(illustrative)* | `EchoSamples`, `SpeedOfSound` | `Detection`, `Confidence`, `Disturbance` |
| `USS-ObstacleMap` | Bounded zone obstacle and free-space map with coverage and per-transducer health | ASIL-B | `ZCU-*` Classic RTE | 20–50 ms *(illustrative)* | `Detection`, `Confidence`, `SensorHealth` | `ZoneObstacleMap`, `CoverageFlag` |
| `USS-E2ETx` | LIN/CAN FD E2E protection, zone gPTP timestamp mapping and ISO 23150-14/-20 / `ara::adi::sensoritf` gateway publication | ASIL-B | `ZCU-*` interface + AP ADI bridge | 20–50 ms *(illustrative)* | `ZoneObstacleMap`, `DiagStatus` | `ZoneObstacleMap` bus frame, `UFI` / `ADLI` / `UDI`, `SensorHealthInformationService` |
| `USS-DiagThermal` | Transducer open/short self-test, temperature coefficient, contamination/heating/cleaning status and `Dem` reporting | QM | `ZCU-*` diagnostic partition | 100 ms + boot *(illustrative)* | `XcvrStatus`, `TempRaw`, `EFuseState` | `SensorHealth`, `DID`, `DTC` |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-USS-FUN-001..004`, `REQ-USS-SAF-004`):

```mermaid
flowchart TD
  A["Scheduled transducer excitation"] --> B["USS-XcvrDrive echo acquisition"]
  B --> C{"Transducer impedance and AFE OK?"}
  C -->|"no"| X["Fail-safe: exclude transducer and report U1A61"]
  C -->|"yes"| D["USS-EchoDSP ToF and temperature compensation"]
  D --> E{"Crosstalk and double echo rejected?"}
  E -->|"no"| Y["Downgrade detection confidence and set disturbance"]
  E -->|"yes"| F["USS-ObstacleMap bounded zone map"]
  F --> G{"Coverage and timestamp valid?"}
  G -->|"no"| Z["Fail-silent: zone kMissing and inhibit automated parking"]
  G -->|"yes"| H["USS-E2ETx publish LIN CAN FD and ISO 23150-14 services"]
```

Diagram D6 — Sweep-to-parking-guard and fault sequence (traces `REQ-USS-PRF-001`, `REQ-USS-IF-001`, `STP-USS-003`):

```mermaid
sequenceDiagram
  participant XD as "USS-XcvrDrive"
  participant DSP as "USS-EchoDSP"
  participant MAP as "USS-ObstacleMap"
  participant TX as "USS-E2ETx"
  participant PA as "ECU-AD-PA"
  participant DEM as "ECU-SY-DEM"
  XD->>DSP: "EchoSamples and temperature"
  DSP->>MAP: "Range in m and confidence"
  MAP->>TX: "ZoneObstacleMap and coverage flag"
  TX->>PA: "E2E protected map and UFI ADLI UDI"
  Note over XD,DEM: "Fault injection: transducer open circuit"
  XD->>DEM: "Report U1A61 and exclude SensorID"
  TX->>PA: "Coverage reduced then kMissing after 3 cycle debounce assumption"
  PA->>PA: "Inhibit automated parking or emergency stop"
```

Diagram D7 — `ECU-AD-USS` operating modes (traces `UC-USS-001..006`, `REQ-USS-SAF-004`):

```mermaid
stateDiagram-v2
  state "INIT boot transducer self test" as INIT
  state "NOMINAL full zone coverage" as NOM
  state "REDUCED_COVERAGE partial transducer fault" as RED
  state "ZONE_QUARANTINE kMissing" as QUAR
  state "ROLLBACK golden calibration or A/B slot" as RB
  [*] --> INIT
  INIT --> NOM : "all transducers and calibration valid"
  NOM --> RED : "one transducer open or wet bumper"
  RED --> NOM : "transducer health restored 3 cycles assumption"
  RED --> QUAR : "coverage below corridor threshold assumption"
  NOM --> QUAR : "zone timeout or timestamp skew"
  QUAR --> RB : "signed image or calibration hash invalid"
  RB --> INIT : "golden slot restored"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 SWC `USS-XcvrDrive` — Transducer Pulse Scheduling and AFE

**Role:** schedule non-overlapping transducer excitation with interference-mitigation coding, sample AFE echoes and measure transducer impedance and ambient temperature. Traces `REQ-USS-FUN-001`, `REQ-USS-PRF-002`, `UTP-USS-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ScheduleCfg` | in | variant config | boot | Phase/code pattern per transducer |
| `TempRaw` | in | bumper temperature sensor | 20–50 ms *(illustrative)* | deg C |
| `EchoSamples` | out | `USS-EchoDSP` | per sweep | Bounded ADC sample array |
| `XcvrStatus` | out | `USS-DiagThermal` | per sweep | Impedance, open/short flags |

Diagram D8 — `USS-XcvrDrive` block architecture:

```mermaid
flowchart LR
  C["ScheduleCfg and coded excitation"] --> MUX["Bounded transducer multiplexer"]
  MUX --> AFE["AFE gain and echo sampling"]
  T["Temperature sensor"] --> AFE
  AFE --> BUF["Static echo sample buffer"]
  BUF --> DSP["USS-EchoDSP"]
  MUX --> IMP["Impedance and open short check"]
  IMP --> DIAG["USS-DiagThermal"]
```

Diagram D9 — `USS-XcvrDrive` decision flowchart with explicit fail-safe branch:

```mermaid
flowchart TD
  A["Sweep start"] --> B{"Impedance within open short bounds assumption?"}
  B -->|"no"| X["Fail-safe: exclude transducer and report U1A61"]
  B -->|"yes"| C["Coded pulse excitation and AFE sampling"]
  C --> D{"AFE saturation or noise floor exceeded?"}
  D -->|"yes"| Y["Reduce gain and set SensorExternalDisturbed"]
  D -->|"no"| E["Publish EchoSamples and temperature"]
```

Diagram D10 — `USS-XcvrDrive` sequence:

```mermaid
sequenceDiagram
  participant SCH as "USS-XcvrDrive scheduler"
  participant XD as "Transducer array"
  participant AFE as "AFE and temperature"
  participant DSP as "USS-EchoDSP"
  participant DEM as "ECU-SY-DEM"
  SCH->>XD: "Coded excitation pulse for SensorID"
  XD-->>AFE: "Acoustic echo"
  AFE->>DSP: "EchoSamples and temperature"
  Note over SCH,DEM: "Fault injection: transducer open circuit"
  SCH->>DEM: "Impedance out of bounds and U1A61"
  SCH-->>DSP: "Exclude SensorID from sweep"
```

### 6.2 SWC `USS-EchoDSP` — Time-of-Flight and Crosstalk Rejection

**Role:** estimate acoustic echo time-of-flight, apply temperature-compensated speed of sound, and suppress mutual interference and double echoes with bounded signal processing. Traces `REQ-USS-FUN-002`, `REQ-USS-SAF-003`, `UTP-USS-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `EchoSamples` | in | `USS-XcvrDrive` | per sweep | Static array |
| `SpeedOfSound` | in | `USS-DiagThermal` | 20–50 ms *(illustrative)* | m/s, calibrated coefficient |
| `Detection` | out | `USS-ObstacleMap` | per sweep | Distance in m, confidence, SensorID |
| `Disturbance` | out | `USS-DiagThermal`, `USS-E2ETx` | per sweep | Crosstalk/noise flags |

Diagram D11 — `USS-EchoDSP` block architecture:

```mermaid
flowchart LR
  IN["EchoSamples"] --> FILT["Matched filter and envelope detect"]
  CODE["Transducer code word"] --> XTALK["Crosstalk and double echo veto"]
  FILT --> XTALK
  SOS["SpeedOfSound temperature model"] --> TOF["ToF to distance in m"]
  XTALK --> TOF
  TOF --> OUT["Detection and confidence"]
  XTALK --> FLG["Disturbance flags"]
```

Diagram D12 — `USS-EchoDSP` decision flowchart:

```mermaid
flowchart TD
  A["Matched filter on EchoSamples"] --> B{"Peak above noise threshold assumption?"}
  B -->|"no"| X["No detection and free space hypothesis"]
  B -->|"yes"| C{"Code matches own excitation?"}
  C -->|"no"| Y["Reject crosstalk and set disturbance flag"]
  C -->|"yes"| D{"Double echo window consistent?"}
  D -->|"no"| Y
  D -->|"yes"| E["Compute distance with SpeedOfSound"]
  E --> F{"Range within qualified min max assumption?"}
  F -->|"no"| X
  F -->|"yes"| G["Publish Detection with confidence"]
```

Diagram D13 — `USS-EchoDSP` sequence:

```mermaid
sequenceDiagram
  participant AFE as "USS-XcvrDrive AFE"
  participant DSP as "USS-EchoDSP"
  participant THM as "USS-DiagThermal"
  participant MAP as "USS-ObstacleMap"
  AFE->>DSP: "EchoSamples and code word"
  THM->>DSP: "SpeedOfSound from temperature"
  DSP->>DSP: "Matched filter crosstalk veto ToF"
  DSP->>MAP: "Detection distance in m and confidence"
  Note over AFE,MAP: "Fault injection: adjacent zone mutual interference"
  AFE->>DSP: "Foreign code echo peak"
  DSP->>MAP: "Reject peak and set SensorExternalDisturbed"
```

### 6.3 SWC `USS-ObstacleMap` — Bounded Zone Obstacle and Free-Space Map

**Role:** aggregate detections into a bounded zone obstacle/free-space map with coverage flag and per-transducer health for `ECU-AD-PA`. Traces `REQ-USS-FUN-003`, `REQ-USS-SAF-002`, `UTP-USS-003`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `Detection` | in | `USS-EchoDSP` | per sweep | Distance in m, confidence |
| `SensorHealth` | in | `USS-DiagThermal` | 100 ms *(illustrative)* | Per-transducer health bitmap |
| `ZoneObstacleMap` | out | `USS-E2ETx` | 20–50 ms *(illustrative)* | Bounded array, SI units, coverage flag |
| `CoverageFlag` | out | `ECU-AD-PA` via `USS-E2ETx` | 20–50 ms *(illustrative)* | Complete / reduced / invalid |

Diagram D14 — `USS-ObstacleMap` decision flowchart:

```mermaid
flowchart TD
  A["Aggregate Detection array"] --> B{"Detection count within static cap?"}
  B -->|"no"| X["Truncate by confidence and set reduced flag"]
  B -->|"yes"| C{"Valid serving transducers above corridor threshold assumption?"}
  C -->|"no"| Y["Fail-safe: coverage invalid and zone kMissing"]
  C -->|"yes"| D{"Sweep WCET within 15 to 25 ms assumption?"}
  D -->|"no"| X
  D -->|"yes"| E["Publish ZoneObstacleMap with coverage flag"]
```

Diagram D15 — `USS-ObstacleMap` sequence:

```mermaid
sequenceDiagram
  participant DSP as "USS-EchoDSP"
  participant MAP as "USS-ObstacleMap"
  participant THM as "USS-DiagThermal"
  participant TX as "USS-E2ETx"
  participant PA as "ECU-AD-PA"
  DSP->>MAP: "Detections with distance and confidence"
  THM->>MAP: "SensorHealth bitmap"
  MAP->>MAP: "Bounded aggregation and coverage check"
  MAP->>TX: "ZoneObstacleMap and coverage flag"
  TX->>PA: "E2E protected zone map"
  Note over THM,PA: "Fault injection: coverage below corridor threshold"
  THM->>MAP: "3 transducers invalid"
  MAP->>TX: "Coverage invalid and kMissing"
  TX->>PA: "Inhibit parking and emergency stop if corridor violated"
```

### 6.4 SWC `USS-E2ETx` — Bus Protection and ISO 23150-14 / ADI Gateway

**Role:** protect zone bus data (LIN checksum or CAN FD E2E Profile 5), map acoustic measurement time to zone gPTP domain time, and publish ISO 23150-14 UFI / ADLI / UDI and ISO 23150-20 health services via `ara::adi::sensoritf`. Traces `REQ-USS-IF-001`, `REQ-USS-IF-002`, `REQ-USS-IF-003`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ZoneObstacleMap` | in | `USS-ObstacleMap` | 20–50 ms *(illustrative)* | SI units, coverage flag |
| `SensorHealth` | in | `USS-DiagThermal` | 100 ms *(illustrative)* | Health/heating/cleaning status |
| `ZoneBusFrame` | out | `ZCU-*` LIN / CAN FD bus | 20–50 ms *(illustrative)* | LIN checksum / E2E Profile 5 |
| `UFI` / `ADLI` / `UDI` | out | `ECU-AD-PA` / `ECU-AD-SF` via `ara::adi::sensoritf` | per cycle | `ara::com` non-platform services, fixed capability vector |
| `SensorHealthInformationService` | out | `ECU-AD-DC` | 100 ms *(illustrative)* | ISO 23150-20 health fields |

Diagram D16 — `USS-E2ETx` block architecture:

```mermaid
flowchart LR
  M["ZoneObstacleMap"] --> H["ISO 23150 header builder"]
  G["Zone gPTP and acoustic latency calibration"] --> H
  D["USS-DiagThermal health"] --> S["SensorHealthInformationInterface"]
  H --> U["UFI ADLI UDI service publisher"]
  S --> U
  U --> B["LIN checksum or CAN FD E2E Profile 5"]
  B --> P["Explicit timeout and liveliness owner"]
```

Diagram D17 — `USS-E2ETx` decision flowchart:

```mermaid
flowchart TD
  A["Zone publish tick"] --> B{"Capability vector matches variant?"}
  B -->|"no"| X["Fail-safe: refuse optional signals and report U1A63"]
  B -->|"yes"| C{"Timestamp skew within 2 ms assumption?"}
  C -->|"no"| X
  C -->|"yes"| D{"E2E protect and LIN checksum OK?"}
  D -->|"no"| X
  D -->|"yes"| E["Publish UFI ADLI UDI and health services"]
  E --> F{"Consumer liveliness deadline supervised?"}
  F -->|"no"| G["Assign explicit timeout owner per REQ-AD-IF-006"]
  F -->|"yes"| H["Nominal zone map publication"]
```

Diagram D18 — `USS-E2ETx` sequence:

```mermaid
sequenceDiagram
  participant MAP as "USS-ObstacleMap"
  participant TX as "USS-E2ETx"
  participant CLK as "Zone gPTP bridge"
  participant PA as "ECU-AD-PA ADI consumer"
  participant DEM as "ECU-SY-DEM"
  MAP->>TX: "ZoneObstacleMap and coverage flag"
  CLK->>TX: "gPTP domain time and latency calibration"
  TX->>PA: "E2E protected frame and UFI ADLI UDI services"
  Note over TX,DEM: "Fault injection: 100 ms zone reception timeout"
  TX->>DEM: "Report U1A24 and kMissing"
  TX->>PA: "No map published and parking inhibit"
```

### 6.5 SWC `USS-DiagThermal` — Diagnostics, Temperature and Contamination

**Role:** compute temperature-compensated speed of sound, monitor transducer impedance, report heating/cleaning status and DTCs, and gate UDS `0x27` / `0x29` protected calibration. Traces `REQ-USS-FUN-004`, `REQ-USS-DIA-001`, `REQ-USS-ENV-003`.

Diagram D19 — `USS-DiagThermal` decision flowchart:

```mermaid
flowchart TD
  A["Read temperature and transducer impedance"] --> B{"Temperature within qualified -40 to +85 deg C assumption?"}
  B -->|"no"| X["Fail-safe: flag kImplausible and report U1A65"]
  B -->|"yes"| C["Update speed of sound coefficient"]
  C --> D{"Transducer open or short detected?"}
  D -->|"yes"| Y["Report U1A61 and update health bitmap"]
  D -->|"no"| E["Heating or cleaning status under eFuse permission"]
```

**SWE.4 design rules:** transducer-indexed arrays bounded by compile-time `USS_MAX_XDVR`; every loop bound derived from a compile-time constant; no heap or recursion; explicit initialisation; E2E/timestamp/coverage guard checked before map publication; `Dem_ReportErrorStatus()` on debounced faults; MISRA C:2025 / CERT C compliant.

**Failure modes and DTC / UDS (all SWCs):**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| Zone bus / frame timeout | 100 ms reception timeout *(illustrative)* | 3 cycles *(illustrative)* | `U1A24` | `0x19` read, `kMissing`, inhibit automated parking |
| Transducer open / short | Impedance check at boot + cycle | 3 sweeps *(illustrative)* | `U1A61` | `0x19`, `0x22` DID impedance bitmap, exclude SensorID |
| Echo / crosstalk anomaly | Matched-filter code mismatch | 3 sweeps *(illustrative)* | `U1A62` | `0x19`, `SensorExternalDisturbed`, downgrade confidence |
| Capability vector mismatch | Design-time vector compare | immediate | `U1A63` | `0x19`, refuse optional signals |
| Calibration checksum mismatch | Signed hash compare at boot / `0x31` | immediate | `U1A64` | `0x31` rollback to previous valid set, fail-silent |
| Temperature / contamination out of range | Ambient range + wet/ice film estimate | 3 cycles *(illustrative)* | `U1A65` | `0x19`, `StatusSensorCleaning` / `StatusSensorHeating`, `kImplausible` |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A24` and derived `U1A61`–`U1A65` *(assumption)* with per-transducer snapshot | `REQ-USS-DIA-001` |
| Read / write DID | UDS `0x22` / `0x2E` | Per-transducer impedance, ambient temperature, speed-of-sound coefficient, coverage flag, calibration version *(assumption)*; writes require `0x27` or `0x29` | `REQ-USS-DIA-002`, `REQ-USS-SEC-003` |
| Routine control | UDS `0x31` | Transducer gain, speed-of-sound and bumper-offset calibration; signed payload, checksum, monotonic version; ADI does not support sensor-control interfaces | `REQ-USS-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image via DoIP ISO 13400; golden slot retained; rollback on hash mismatch | `REQ-USS-SEC-002`, `UC-USS-006` |
| Security access vs authentication | UDS `0x27` / `0x29` | `0x27` SecurityAccess uses seed/key; `0x29` Authentication uses PKI certificate / challenge-response per ISO 14229-1:2026 | `REQ-USS-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms *(standard values from D3 baseline)* | `REQ-USS-DIA-001` |

Diagram D20 — Calibration and signed A/B rollback sequence (traces `UC-USS-006`, `REQ-USS-SEC-002`, `REQ-USS-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant DG as "USS-DiagThermal"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>DG: "0x27 SecurityAccess seed key or 0x29 Authentication"
  TST->>DG: "0x31 signed transducer calibration payload"
  DG->>HSM: "Verify signature checksum and version"
  alt "signature valid"
    HSM-->>DG: "Verified"
    DG->>NVM: "Commit calibration with monotonic version"
    DG-->>TST: "0x31 positive response"
  else "signature invalid"
    DG->>NVM: "Retain previous valid calibration"
    DG->>DEM: "Report U1A64 and security event"
    DG-->>TST: "0x31 negative response"
  end
  OTA->>DG: "0x34 to 0x37 signed A/B image"
  DG->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>DG: "Activate new slot"
  else "hash invalid"
    HSM-->>DG: "Roll back to golden slot and fail-silent"
    DG->>DEM: "Report U1A64"
  end
```

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET and acoustic-latency measurement; the sum is bounded by the 20–50 ms *(illustrative)* zone map cycle.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| Coded pulse sweep + AFE sampling | `USS-XcvrDrive` | 5–10 ms *(assumption)* | Exclude faulty transducer, `U1A61` |
| Echo DSP + temperature compensation | `USS-EchoDSP` | 4–7 ms *(assumption)* | Reject outliers, lower confidence |
| Zone obstacle map aggregation | `USS-ObstacleMap` | 2–4 ms *(assumption)* | Truncate to static cap, reduced coverage flag |
| E2E + ADI service publication | `USS-E2ETx` | 2–4 ms *(assumption)* | `kMissing`, parking inhibit or emergency stop |
| **Total zone sweep to PA reception** | `ECU-AD-USS` + zone gateway | **<=25 ms *(illustrative)* of the 20–50 ms cycle budget** | Preserves margin for `ECU-AD-PA` trajectory safety gate |

---

## Reality Cross-Check

- **ISO 23150:2026 / AUTOSAR AP R24-11 `ara::adi::sensoritf`:** ISO 23150-14:2026 specifies technology-specific ultrasonic logical interfaces for sensor clusters at feature (UFI), advanced detection (ADLI) and detection (UDI) levels, built on the generic sensor-cluster feature interface and header signals of ISO 23150-1:2026 (interface version ID, `InterfaceID`, `NumberOfValidServingSensors`, sensor ID, timestamps, status, geometric attributes); electrical, mechanical and raw-data interfaces are explicitly excluded (`https://www.iso.org/standard/87966.html`, `https://cdn.standards.iteh.ai/samples/iso/iso-23150-14-2026/c1d3cb2c70734ab984a50486752c432a/iso-23150-14-2026.pdf`, accessed 2026-12-26). AUTOSAR AP R24-11 maps these into `ara::adi::sensoritf` non-platform services; capability vectors are fixed at design time, `SWS_ADI_00005` requires package-timestamp processing, and sensor-control/calibration is routed via UDS `0x31`. ISO 23150-20:2026 supplies standardised `StatusSensorHeating` / `StatusSensorCleaning` and health/degradation signals replacing private flags.
- **gPTP timestamp skew:** unlike cameras, USS has no rolling-shutter exposure, but acoustic propagation and zone bus transit add measurable latency before a map is stamped; the 2 ms *(assumption)* skew veto and 100 ms gPTP holdover must be calibrated per zone. The AUTOSAR +/-500 ns over 7 hops at 100 Mb/s figure is an **AVB network target**, not a guarantee of acoustic-to-fusion alignment.
- **E2E semantics:** LIN checksum and AUTOSAR E2E Profile 5 on CAN FD protect periodic zone maps and provide **detection only**; event-triggered SOME/IP or DDS status topics require an explicit timeout/liveliness owner in `ECU-AD-PA`.
- **Safety boundary:** ISO 26262:2018 governs E/E faults (transducer open/short, AFE fault) while ISO 21448:2022 (SOTIF) governs functional insufficiencies without an E/E fault (soft or angled objects, wet bumper, snow/ice film, acoustic crosstalk); ISO 34505:2025 scenario evaluation is required. ASIL-B is an *(illustrative)* allocation pending OEM HARA and SEooC assumptions of use.
- **Production reality gap:** `ECU-AD-USS` is a **distributed zone function**, not a single metal ECU; transducer count (8–12 per zone *(assumption)*), frequency coding and the split between bumper electronics, zone gateway and `ECU-AD-PA` are integration choices. Every ASIL, frequency, cycle, latency, power, temperature and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration ledger in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ chains are ASIL-D **fail-silent without redundancy**; `ECU-AD-USS` is a distributed close-range acoustic zone function whose loss inhibits parking rather than executing MRM, and close-range acoustic sensing lies outside the UN R157 highway ALKS ODD. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) is a **forward-looking L3/L4** system-level property requiring OEM homologation (G2), not a USS-node property.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

---

## References

1. ISO 23150-14:2026 — Road vehicles — Logical interface between sensors and data fusion unit for automated driving functions — Part 14: Ultrasonic specific interfaces (UFI, ADLI, UDI; raw/electrical/mechanical excluded): https://www.iso.org/standard/87966.html · https://cdn.standards.iteh.ai/samples/iso/iso-23150-14-2026/c1d3cb2c70734ab984a50486752c432a/iso-23150-14-2026.pdf — accessed 2026-12-26.
2. ISO 23150-1:2026 (general principles), ISO 23150-2:2026 (object level), ISO 23150-20:2026 (sensor performance, health and calibration): https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26.
3. AUTOSAR AP R24-11 — Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SensorHealthInformationInterface`, capability vector, `SWS_ADI_00005`): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26.
4. AUTOSAR FO R24-11 — E2E Protocol Specification (detection only, periodic/mixed-periodic restriction, Profile 5) and TSN features (802.1AS AVB +/-500 ns target): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
5. ISO 21448:2022 (SOTIF), ISO 34503:2023 (ODD taxonomy), ISO 34505:2025 (scenario evaluation), ISO 26262-9:2018 (decomposition and dependent failures): https://www.iso.org/standard/77490.html · https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
6. IEEE SA — Deploying gPTP in Production Autonomous Vehicles (802.1AS 1 us / 7-hop goal versus real automotive end-station error): https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf — accessed 2026-12-26.
7. ISO 14229-1:2026 (UDS `0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 (DoIP), ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series (in force 2026-06-04): https://www.iso.org/standard/70918.html · https://unece.org/transport/documents/2021/03/standards/un-regulation-no-157-automated-lane-keeping-systems-alks — accessed 2026-12-26.
8. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

