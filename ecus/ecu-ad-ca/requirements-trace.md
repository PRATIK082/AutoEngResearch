# ECU-AD-CA Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ca.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ca.md).

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-CA-<TYPE>-NNN` and trace back to canonical `ECU-AD-CA` and the D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-FUN-001` | `ECU-AD-CA` shall independently recompute time-to-collision and required deceleration from validated front-object data using a diverse algorithm on the lockstep safety MCU, without trusting the primary HPC decision result. | ASIL-D *(illustrative)* / P1 | `UTP-CA-001`, `ITP-CA-003` | `ECU-AD-CA`, `REQ-AD-SAF-001`; `UC-CA-001` |
| `REQ-CA-FUN-002` | `ECU-AD-CA` shall verify primary deceleration requests against the recomputed requirement, UN R152 M1/N1 AEBS scenario envelope and vehicle braking/friction limits, capping or cancelling requests outside bounds. | ASIL-D *(illustrative)* / P1 | `UTP-CA-002`, `ITP-CA-004` | `ECU-AD-CA`, `REQ-AD-FUN-001`; `UC-CA-001` |
| `REQ-CA-FUN-003` | `ECU-AD-CA` shall verify emergency-steering requests against lane, friction and actuator envelopes where equipped, and cancel any unvalidated steering request before it reaches `ECU-CH-EPS`. | ASIL-D *(illustrative)* / P1 | `UTP-CA-003`, `ITP-CA-005` | `ECU-AD-CA`, `REQ-AD-FUN-004`; `UC-CA-002` |
| `REQ-CA-FUN-004` | `ECU-AD-CA` shall implement the AEBS/ADS interlock with `ECU-AD-DC` (AEBS deactivated during active ADS, automatically reactivated on ADS deactivation per UN R152 Supplement 6 to 02 series paras 5.4.4.1–5.4.4.3 *(standard)*) and gate all CAN FD safety requests on a dual-inverted enable. | ASIL-D *(illustrative)* / P1 | `ITP-CA-006`, `STP-CA-004` | `ECU-AD-CA`, `REQ-AD-FUN-011`; `UC-CA-003` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-PRF-001` | Independent evaluation, plausibility check and CAN FD transmission shall complete within a 10 ms cycle *(illustrative)* and a supervisor sub-chain <20 ms *(illustrative)* inside the D3 end-to-end FTTI budget of 100–150 ms *(illustrative)*; deadline overrun shall cancel the pending request. | ASIL-D *(illustrative)* / P1 | `STP-CA-003` (HIL timing trace) | `ECU-AD-CA`, `REQ-AD-PRF-001`; `UC-CA-001` |
| `REQ-CA-PRF-002` | Lockstep core compare mismatch shall be detected within 1 ms *(assumption)* and open the dual-inverted safety gate before any new CAN FD request is emitted. | ASIL-D *(illustrative)* / P1 | `STP-CA-005` (lockstep fault injection) | `ECU-AD-CA`; `UC-CA-004` |
| `REQ-CA-PRF-003` | Primary-decision and sensor-health inputs shall have a 30 ms timeout *(illustrative)* with 3-cycle debounce *(illustrative)*; stale inputs shall cancel AEBS/steer requests rather than hold the last valid command. | ASIL-D *(illustrative)* / P1 | `ITP-CA-007` | `ECU-AD-CA`, `REQ-AD-PRF-002`; `UC-CA-001` |
| `REQ-CA-PRF-004` | The independent safety supply shall sustain the lockstep MCU and safety CAN FD channel for 10 s *(assumption)* after main supply loss, with brown-out detection triggering request cancellation and `U1A80`. | ASIL-D *(illustrative)* / P1 | `STP-CA-006` (power dip test) | `ECU-AD-CA`, `REQ-AD-ENV-002`; `UC-CA-004` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-SAF-001` | `ECU-AD-CA` implements the allocation of Safety Goal `SG-AD-001` (no unintended deceleration or steering request from a perception/compute fault): ASIL-D *(illustrative)* Safety Goal decomposed across the HPC primary path and `SAFETY-ISLAND` evaluator using a tuple permitted by ISO 26262-9:2018 Clause 5 / Figure 2 *(illustrative decomposition pending OEM HARA)*, with documented independence (power, clock, CAN FD, software diversity) and dependent-failure analysis. | ASIL-D *(illustrative)* / P1 | `ATP-CA-001`, `STP-CA-007`, DFA review | `ECU-AD-CA`, `REQ-AD-SAF-001`, `REQ-AD-SAF-002`; `UC-CA-001`, `UC-CA-004` |
| `REQ-CA-SAF-002` | Technical Safety Requirement `TSR-CA-001`: detection of channel disagreement, lockstep mismatch, E2E CRC/counter fault, timeout, supply brown-out, calibration checksum mismatch or interlock-state conflict shall within FTTI 100–150 ms *(illustrative)* drive the safe state (cancel/cap request, dual-inverted gate open, `U1A1A` / `U1A80` DTC and EDR pre-event snapshot); if L3 ADS is active, escalate to `ECU-AD-CTRL` MRM/fail-silent. | ASIL-D *(illustrative)* / P1 | `STP-CA-008`, `ITP-CA-008` (fault injection) | `ECU-AD-CA`, `REQ-AD-SAF-005`; `UC-CA-001`, `UC-CA-003`, `UC-CA-004` |
| `REQ-CA-SAF-003` | Freedom from interference shall be demonstrated between the ASIL-D `SAFETY-ISLAND` partition and all HPC-ADAS QM/ASIL-B partitions sharing the SoC package, including bridge bandwidth arbitration, thermal dependence and common-cause power/clock failures per ISO 26262-9:2018; shared GPU/NPU/DDR FFI is a prerequisite of the primary-path decomposition, not of the island itself. | ASIL-D *(illustrative)* / P1 | `STP-CA-009`, `ITP-CA-009` | `ECU-AD-CA`; `UC-CA-004` |
| `REQ-CA-SAF-004` | SOTIF measures per ISO 21448:2022 shall address false-positive/unjustified AEBS triggers from glare, low-reflectivity targets, occlusion and SOTIF sensor limits without E/E faults by independent plausibility, UN R152 scenario gating and ODD restriction; scenario coverage uses ISO 34505:2025 *(standard)*. | ASIL-D / SOTIF *(illustrative)* / P1 | `ATP-CA-002` (scenario catalogue) | `ECU-AD-CA`, `REQ-AD-SAF-006`; `UC-CA-001` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-SEC-001` | Safety CAN FD channels and the HPC-to-island bridge shall be protected by AUTOSAR E2E Profile 5 (CRC, counter, Data ID) and SecOC MAC; MACsec protects any Ethernet segment of the bridge; every subscription is authorised by Communication Management Identity and Access Management. | CAL 3 *(assumption)* / P1 | `ITP-CA-010`, `STP-CA-010` | `ECU-AD-CA`, `REQ-AD-SEC-001`; `UC-CA-001` |
| `REQ-CA-SEC-002` | Secure boot, signed calibration and model/threshold parameters, HSM-protected SecOC keys and lockstep BIST shall gate activation of `ECU-AD-CA`; a signature or BIST failure shall open the dual-inverted gate, select the golden A/B slot and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `ITP-CA-011` | `ECU-AD-CA`, `REQ-AD-SEC-002`; `UC-CA-005` |
| `REQ-CA-SEC-003` | Diagnostic threshold or calibration writes via UDS shall require authenticated elevation (`0x27` SecurityAccess or `0x29` Authentication per ISO 14229-1:2026); unsigned `0x2E` / `0x31` requests shall be rejected and logged. | CAL 2 *(assumption)* / P2 | `ITP-CA-012` | `ECU-AD-CA`, `REQ-AD-DIA-003`; `UC-CA-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229-1:2026 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-DIA-001` | `ECU-AD-CA` shall be reachable for UDS ISO 14229-1:2026 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard timing values from D3 baseline)* over DoIP via the safety gateway, without opening a direct external path to the safety CAN FD bus. | QM–ASIL-D / P1 | `ITP-CA-013` | `ECU-AD-CA`, `REQ-AD-DIA-001`; `UC-CA-005` |
| `REQ-CA-DIA-002` | Channel disagreement (`U1A1A` from D3 baseline), lockstep mismatch, E2E CRC/counter, bridge timeout, supply brown-out, interlock conflict and BIST failure shall set source-specific DTCs in the `U1A80`–`U1A8F` range *(assumption)* and write a pre-event snapshot to `ECU-SY-EDR` / `ECU-SY-DEM`. | ASIL-D *(illustrative)* / P1 | `STP-CA-011`, `ITP-CA-014` | `ECU-AD-CA`, `REQ-AD-DIA-002`; `UC-CA-001`, `UC-CA-004` |
| `REQ-CA-DIA-003` | Calibration routines (`0x31` RID for TTC thresholds, deceleration caps, steer envelope and interlock policy) shall verify signed payload, checksum and monotonic version before NvM commit; failed commit retains the previous valid parameter set atomically. | ASIL-D *(illustrative)* / P2 | `ITP-CA-015` | `ECU-AD-CA`, `REQ-AD-DIA-003`, `REQ-CA-SEC-003`; `UC-CA-005` |
| `REQ-CA-DIA-004` | `ECU-AD-CA` shall expose DID values for ASIL decomposition identifier, lockstep BIST result, primary/independent TTC delta, active AEBS/ADS interlock state, supply hold-up status, degradation bitmask and last pre-event object snapshot *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-D *(illustrative)* / P2 | `STP-CA-012` | `ECU-AD-CA`, `REQ-AD-DIA-004`; `UC-CA-004` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate the UN R152 M1 AEBS brake-only independent channel with passenger-car deceleration envelope *(assumption)*; emergency-steer check is disabled. | ASIL-D *(illustrative)* / P1 | `ATP-CA-003` | `ECU-AD-CA`, `REQ-AD-CFG-001`; `UC-CA-001` |
| `REQ-CA-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable brake and emergency-steer plausibility plus the L3 ADS interlock with `ECU-AD-CTRL` *(assumption)*. | ASIL-D *(illustrative)* / P1 | `ATP-CA-004` | `ECU-AD-CA`, `REQ-AD-CFG-002`; `UC-CA-002`, `UC-CA-003` |
| `REQ-CA-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select the N1 heavy-vehicle braking envelope and longer stopping-distance TTC thresholds *(assumption)*; unknown or tampered signed variant manifest opens the dual-inverted gate and sets `U1A8E`. | ASIL-D *(illustrative)* / P1 | `ATP-CA-005`, `ITP-CA-016` | `ECU-AD-CA`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-CA-005` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-IF-001` | The HPC-to-island bridge shall carry ISO 23150-2 derived front objects and ISO 23150-20 derived `SensorHealthInformationInterface` flags (converted to a bounded safety-MCU payload with CRC/counter), not raw sensor streams; raw GMSL2/radar links remain outside ISO 23150 *(standard mapping + assumption)*. | ASIL-D *(illustrative)* / P1 | `ITP-CA-017` (schema and health-mapping conformance) | `ECU-AD-CA`, `REQ-AD-IF-001`; `UC-CA-001` |
| `REQ-CA-IF-002` | Bridge and CAN FD payloads shall use SI units (m, m/s, m/s^2, rad), little-endian byte order, explicit generation timestamps processed by package time rather than arrival time, and a fixed design-time capability vector. | ASIL-D *(illustrative)* / P1 | `ITP-CA-018` | `ECU-AD-CA`, `REQ-AD-IF-002`; `UC-CA-001` |
| `REQ-CA-IF-003` | Periodic safety CAN FD requests shall use AUTOSAR E2E Profile 5 (8-bit explicit counter, 16-bit CRC polynomial 0x1021, system-unique 16-bit implicit Data ID) plus SecOC MAC; E2E detects faults only, so `CA-Watchdog` shall own the timeout, counter-jump and request-cancellation reaction *(standard: AUTOSAR FO E2E)*. | ASIL-D *(illustrative)* / P1 | `ITP-CA-019` (E2E fault injection) | `ECU-AD-CA`, `REQ-AD-IF-003`; `UC-CA-001`, `UC-CA-004` |
| `REQ-CA-IF-004` | The independent safety CAN FD channel shall be electrically and logically separate from the primary HPC CAN FD path, with `IEEE 802.1AS` gPTP distributing the domain time over the TSN backbone, 802.1Qbv scheduled gates and MACsec on the bridge; `ECU-AD-DC` shall publish the authenticated AEBS/ADS interlock state to `CA-Watchdog`. | ASIL-D *(illustrative)* / P1 | `STP-CA-013`, `ITP-CA-020` | `ECU-AD-CA`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-CA-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-ENV-001` | Safety-island MCU, independent power/clock module and safety CAN FD transceiver shall meet UN R10 electromagnetic compatibility and ISO 16750 temperature, humidity and vibration loading; EMC upset shall not open both primary and independent channels simultaneously (DFA). | ASIL-D *(illustrative)* / P1 | `STP-CA-014` (EMC and dependent-failure qualification) | `ECU-AD-CA`, `REQ-AD-ENV-001`; `UC-CA-004` |
| `REQ-CA-ENV-002` | During crank dip or main-supply loss, the independent safety supply shall hold the lockstep MCU and CAN FD channel for 10 s *(assumption)* while non-safety HPC partitions shed load; brown-out detection shall open the dual-inverted gate. | ASIL-D *(illustrative)* / P1 | `STP-CA-015` (crank-dip and supply-cut test) | `ECU-AD-CA`, `REQ-AD-ENV-002`; `UC-CA-004` |
| `REQ-CA-ENV-003` | The safety MCU shall operate at its qualified clock and voltage across the full temperature range with no DVFS throttling; worst-case ambient plus self-heating shall be covered by thermal qualification so safety WCET remains valid. | ASIL-D *(illustrative)* / P1 | `STP-CA-016` (thermal chamber and WCET re-measurement) | `ECU-AD-CA`, `REQ-AD-ENV-003`; `UC-CA-004` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---
