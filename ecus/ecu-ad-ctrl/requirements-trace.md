# ECU-AD-CTRL Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ctrl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ctrl.md).

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-CTRL-<TYPE>-NNN` and trace back to canonical `ECU-AD-CTRL` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-FUN-001` | `ECU-AD-CTRL` shall validate every primary brake, steer and torque request against actuator envelope and vehicle-dynamics plausibility before forwarding to D2/D1. | ASIL-D *(illustrative)* / P1 | `UTP-CTRL-001`, `ITP-CTRL-003` | `ECU-AD-CTRL`, `REQ-AD-SAF-002`; `UC-CTRL-001` |
| `REQ-CTRL-FUN-002` | `ECU-AD-CTRL` shall implement dual-channel independent evaluation on `SAFETY-ISLAND` and cancel any request on primary/supervisor disagreement. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-004`, `STP-CTRL-003` | `ECU-AD-CTRL`, `REQ-AD-SAF-002`; `UC-CTRL-001` |
| `REQ-CTRL-FUN-003` | `ECU-AD-CTRL` shall deactivate the AEBS activation path during active ADS and reactivate AEBS automatically on ADS deactivation, per UN R152 Supp 6 paras 5.4.4.1–5.4.4.3 *(adopted June 2026, entry into force pending)*. | ASIL-D *(illustrative)* / P1 | `ATP-CTRL-003`, `ITP-CTRL-005` | `ECU-AD-CTRL`, `REQ-AD-FUN-011`; `UC-CTRL-004` |
| `REQ-CTRL-FUN-004` | `ECU-AD-CTRL` shall execute an MRM to standstill with hazard lamps and restart lock on ODD exit, map staleness, severe failure or unresponded transition demand, aiming for deceleration <=4.0 m/s^2 per UN R157 Rev.1 (01 series). | ASIL-D *(illustrative)* / P1 | `ATP-CTRL-004`, `STP-CTRL-006` | `ECU-AD-CTRL`, `REQ-AD-SAF-008`; `UC-CTRL-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-PRF-001` | The independent supervisor sub-chain from request receipt to CAN FD transmission shall complete within 20 ms *(illustrative)* of the 100–150 ms *(illustrative)* end-to-end braking FTTI budget. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-002`, `ITP-CTRL-006` | `REQ-AD-PRF-001`; `UC-CTRL-001` |
| `REQ-CTRL-PRF-002` | Motion-request CAN FD frames shall transmit at 10 ms cycle with a 30 ms reception timeout and 3-cycle debounce *(illustrative)*; the consumer owns the timeout reaction because AUTOSAR E2E provides detection only. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-007`, `UTP-CTRL-002` | `REQ-AD-PRF-004`, `REQ-AD-IF-006`; `UC-CTRL-002` |
| `REQ-CTRL-PRF-003` | On loss of primary compute, the `SAFETY-ISLAND` supply hold-up shall sustain the independent evaluator and CAN FD channel for >=10 s *(assumption)* while executing MRM. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-008` | `REQ-AD-SAF-003`; `UC-CTRL-005` |
| `REQ-CTRL-PRF-004` | gPTP offset discontinuity >1 ms *(assumption)* or capture-to-request timestamp inversion shall veto the affected primary request within 1 cycle *(illustrative)*. | ASIL-D *(illustrative)* / P2 | `ITP-CTRL-008` | `REQ-AD-IF-001`; `UC-CTRL-001` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-SAF-001` | Safety Goal `SG-AD-001`: `ECU-AD-CTRL` shall not issue an unintended deceleration or steering request leading to unreasonable risk; ASIL-D *(illustrative)* decomposition with `ECU-AD-CA` per ISO 26262-9:2018 Clause 5 / Table 1 *(illustrative tuple pending HARA)*. | ASIL-D *(illustrative)* / P1 | `HAZ-CTRL-001`, `ATP-CTRL-001` | `REQ-AD-SAF-001`; `UC-CTRL-001` |
| `REQ-CTRL-SAF-002` | `TSR-CTRL-001`: dual-inverted `enable` / `enable_inv` words, lockstep core compare and independent clock/power shall gate final CAN FD transmission; a single stuck bit shall result in request cancellation. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-003`, `UTP-CTRL-003` | `REQ-AD-SAF-003`; `UC-CTRL-006` |
| `REQ-CTRL-SAF-003` | Functional-safety safe state for L2/AEB/LKA/ACC is request cancellation with driver control retained; for active L3 it is MRM to controlled stop, hazard lamps and restart lock *(assumption pending OEM HARA)*. | ASIL-D *(illustrative)* / P1 | `ATP-CTRL-002`, `STP-CTRL-006` | `REQ-AD-SAF-005`; `UC-CTRL-005` |
| `REQ-CTRL-SAF-004` | ISO 21448:2022 trigger conditions for map staleness (G8), perception insufficiency and misuse shall drive ISO 34503:2023 ODD exit and ISO 34505:2025 scenario verification; map presence alone confers no ASIL. | ASIL-B *(illustrative)* / P1 | `ATP-CTRL-005`, `STP-CTRL-009` | `REQ-AD-SAF-009`; `UC-CTRL-005` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-SEC-001` | TARA-driven authentication shall protect motion-request ingress (MACsec on Ethernet backbone, SecOC MAC on CAN FD) and HSM-backed secure boot of both HPC and safety-island images per ISO/SAE 21434:2021 and UN R155 [2025/5]. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-010`, `STP-CTRL-010` | `REQ-AD-SEC-001`; `UC-CTRL-006` |
| `REQ-CTRL-SEC-002` | OTA/RXSWIN updates shall follow UN R156 01 series (in force 2026-06-04) with signed A/B images, rollback to golden slot and preservation of the safety-island image across rollback. | QM / P1 | `ATP-CTRL-006`, `ITP-CTRL-011` | `REQ-AD-SEC-002`; `UC-CTRL-006` |
| `REQ-CTRL-SEC-003` | Diagnostic elevation and calibration writes shall require UDS `0x27` SecurityAccess (seed/key) or `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; `0x27` and `0x29` shall not be conflated. | QM / P1 | `ITP-CTRL-012` | `REQ-AD-SEC-004`; `UC-CTRL-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-DIA-001` | `ECU-AD-CTRL` shall report primary/supervisor disagreement, E2E faults, enable-word mismatch and MRM reason via UDS `0x19` DTC `U1A21` and derived codes `U1A31`–`U1A35` *(assumption)* with snapshot. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-013`, `STP-CTRL-011` | `REQ-AD-DIA-001`; `UC-CTRL-005` |
| `REQ-CTRL-DIA-002` | UDS `0x22` DID shall expose dual-channel verdict, gPTP offset, ODD exit reason, MRM state and supervisor supply voltage *(assumption)*; writes via `0x2E` require `0x27` or `0x29`. | QM / P2 | `ITP-CTRL-014` | `REQ-AD-DIA-002`; `UC-CTRL-006` |
| `REQ-CTRL-DIA-003` | UDS `0x31` routine control for envelope calibration and MRM target-stop parameter sets shall verify signed payload and monotonic version before NvM commit. | ASIL-D *(illustrative)* / P2 | `ITP-CTRL-015` | `REQ-AD-DIA-003`; `UC-CTRL-006` |
| `REQ-CTRL-DIA-004` | `ECU-AD-CTRL` shall expose EDR trigger and MRM reason DIDs to `ECU-SY-EDR` and record the last pre-event primary/independent decision hash *(assumption)*. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-012` | `REQ-AD-DIA-004`; `UC-CTRL-005` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-CFG-001` | `VAR-CEV-001` shall enable L2 firewall and fail-silent cancellation with MRM disabled *(assumption)*. | QM / P1 | `ATP-CTRL-002` | `REQ-AD-CFG-001`; `UC-CTRL-001` |
| `REQ-CTRL-CFG-002` | `VAR-PSUV-001` shall enable full L3 dual-channel fail-operational firewall, UN R157 MRM and ODD-exit triggers *(assumption)*. | ASIL-D *(illustrative)* / P1 | `ATP-CTRL-004` | `REQ-AD-CFG-002`; `UC-CTRL-005` |
| `REQ-CTRL-CFG-003` | `VAR-CVAN-001` shall load heavier-vehicle decel/steer envelopes, longer stopping-distance margins and AEBS/BSIS interlock parameters *(assumption)*. | ASIL-D *(illustrative)* / P2 | `ATP-CTRL-005` | `REQ-AD-CFG-003`; `UC-CTRL-003` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-IF-001` | Primary motion requests shall arrive over DDS with gPTP timestamp, SI units (m/s^2, Nm, rad), QoS deadline and liveliness; ODD status from `ECU-AD-MAP` shall carry ISO 34503:2023 category attributes. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-001` | `REQ-AD-IF-001`; `UC-CTRL-005` |
| `REQ-CTRL-IF-002` | Outgoing CAN FD motion requests shall use AUTOSAR E2E Profile 5 with counter, CRC-16 and Data ID plus SecOC MAC, 10 ms cycle *(illustrative)*, little-endian byte order. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-002`, `UTP-CTRL-002` | `REQ-AD-IF-003`; `UC-CTRL-001` |
| `REQ-CTRL-IF-003` | Event-triggered SOME/IP or DDS status topics shall have an explicit timeout/liveliness reaction owner; E2E Profile 5 protects periodic data only and provides detection only. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-008` | `REQ-AD-IF-006`; `UC-CTRL-002` |
| `REQ-CTRL-IF-004` | `ECU-AD-CTRL` shall consume ISO 23150-20:2026 / `ara::adi::sensoritf` `SensorHealthInformationInterface` and `SensorTimeSync` signals from upstream fusion as gating inputs, using package timestamps rather than arrival time. | ASIL-D *(illustrative)* / P2 | `ITP-CTRL-009` | `REQ-AD-IF-001`; `UC-CTRL-001` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-ENV-001` | Hardware shall meet UN R10 EMC and ISO 16750 temperature, humidity and mechanical loading for cabin/HPC mounting *(illustrative mounting class)*. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-013` | `REQ-AD-ENV-001`; `UC-CTRL-006` |
| `REQ-CTRL-ENV-002` | Under crank dip or eFuse load-shed, the independent `SAFETY-ISLAND` supply and dedicated CAN FD transceiver shall remain supplied while non-safety HPC loads are shed. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-014` | `REQ-AD-ENV-002`; `UC-CTRL-005` |
| `REQ-CTRL-ENV-003` | Thermal derate shall shed QM inference first; the safety MCU compute and independent enable path shall never be throttled. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-015` | `REQ-AD-ENV-003`; `UC-CTRL-005` |

---
