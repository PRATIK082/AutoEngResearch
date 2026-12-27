# ECU-PT-AWD Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-awd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-awd.md).

## 3. Mandatory Requirement Types (8 Groups, 27 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Traceability follows [D1 domain](../domains/01-powertrain-propulsion.md) §3 and [web-evidence](../web-evidence/01-powertrain-propulsion.md) §4 `G-16`.

### 3.1 Functional requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AWD-FUN-001` | The AWD function shall distribute VCU total wheel torque to front/rear axle via the hang-on coupling under ESC/VLC limits. | `UC-AWD-01`; AUTOSAR `DtTqDistbn` §4.12 | `ATP-AWD-001`, `ITP-AWD-001` | **Status**: Approved |
| `REQ-PT-AWD-FUN-002` | The AWD function shall compute differential torque `MDiff` such that `MOut1 = 1/2 (MIn + MDiff)`, `MOut2 = 1/2 (MIn - MDiff)` and `MOut1 + MOut2 = MIn`, bounded by actuator potential. | [AUTOSAR_CP_EXP_AIChassis.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIChassis.pdf) §4.12.3 | `ITP-AWD-002`, `UTP-AWD-002` | **Status**: Approved |
| `REQ-PT-AWD-FUN-003` | The AWD function shall derate coupling and differential torque as clutch temperature rises and report actuator potential to `ECU-PT-VCU`. | `UC-AWD-04`; AUTOSAR actuator potential | `STP-AWD-003`, `ITP-AWD-003` | **Status**: Approved |
| `REQ-PT-AWD-FUN-004` | The AWD function shall never override an active ESC ASR/MSR/DSC truncation or VLC limit; arbitration precedence shall be deterministic and documented. | `G-16`; [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) §6.3.5 | `ATP-AWD-002`, `STP-AWD-001` | **Status**: Approved |

### 3.2 Performance / timing requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AWD-PERF-001` | ESC-priority arbitration and `MDiff` clamp shall execute within 5 ms *(illustrative)* on a 5 ms / 10 ms *(illustrative)* task cage. | FTTI ≤ 60 ms unwanted torque [S-03] | `STP-AWD-001`, `UTP-AWD-001` | **Status**: Approved |
| `REQ-PT-AWD-PERF-002` | Stability truncation propagation from ESC CAN FD frame to clutch-command decay shall complete within 60 ms *(sourced [S-03] example)* worst case. | Web-evidence §3 [S-03] | `STP-AWD-001`, `ITP-AWD-001` | **Status**: Approved |
| `REQ-PT-AWD-PERF-003` | Clutch actuator current loop shall have <= 10 ms *(illustrative)* response and hardware current cutoff below 1 ms *(assumption)* on overcurrent. | Power-stage protection class [S-36][S-38] | `STP-AWD-003`, `UTP-AWD-003` | **Status**: Approved |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AWD-SAF-001` | **Safety Goal `SG-PT-AWD-001`:** the AWD function shall not generate unintended yaw torque that conflicts with ESC/VDC stability truncation; `ASIL-D` *(illustrative)*, FTTI <= 60 ms *(sourced [S-03])*, safe state `MDiff = 0` plus passive coupling. | `G-16`, ISO 26262-3 [S-01][S-03] | `HAZ-AWD-001`, `ATP-AWD-002`, `STP-AWD-001` | **Status**: Approved |
| `REQ-PT-AWD-SAF-002` | Dual-source yaw plausibility shall compare `CH_VDC_YawRate` with an independent yaw/IMU channel and model-based yaw; divergence beyond *(illustrative)* threshold shall zero `MDiff` without overriding ESC. | `G-16` | `ITP-AWD-002`, `UTP-AWD-002` | **Status**: Approved |
| `REQ-PT-AWD-SAF-003` | Loss of ESC/VDC or VCU E2E supervision, current-readback mismatch, or watchdog trip shall drive the fail-silent minimum-risk state within FTTI. | ISO 26262-6; AUTOSAR E2E [S-17] | `ITP-AWD-003`, `UTP-AWD-003` | **Status**: Approved |
| `REQ-PT-AWD-SAF-004` | Intended-function (no E/E fault) split-µ and low-adhesion scenarios shall be analysed so sport/torque-vectoring requests cannot induce loss of control; ESC stability request dominates SOTIF trigger conditions. | ISO 21448:2022; `UC-AWD-07` | `ATP-AWD-004`, `HAZ-AWD-002` | **Status**: Approved |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AWD-SEC-001` | Signed A/B calibration activation with anti-rollback shall bind coupling geometry and clutch maps under UN R156 01 series. | UN R156 01 series in force 2026-06-04 | `STP-AWD-004`, `ITP-AWD-004` | **Status**: Approved |
| `REQ-PT-AWD-SEC-002` | Actuator sweep diagnostics `0x31` shall require SecurityAccess `0x27` or Authentication `0x29` (ISO 14229-1:2026) and stationary interlock. | ISO 14229-1:2026; `UC-AWD-06` | `ITP-AWD-004`, `UTP-AWD-004` | **Status**: Approved |
| `REQ-PT-AWD-SEC-003` | ESC/VDC and VCU safety frames shall be E2E- and SecOC-protected; failed MAC or freshness shall be rejected fail-silent and never interpreted as "ESC inactive". | AUTOSAR SecOC [S-18], E2E [S-17][S-46] | `ITP-AWD-001`, `ITP-AWD-003` | **Status**: Approved |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AWD-DIA-001` | The function shall store DTCs `U0100` (lost comm VCU), `U0122` (lost comm VDC/ESC), `C0035`/`C0040` class wheel-speed faults where sourced, and manufacturer-specific `P1A31`..`P1A34` *(illustrative)* with freeze frame. | SAE J2012:202509 [S-26], ISO 15031-6 [S-27] | `ITP-AWD-003` | **Status**: Approved |
| `REQ-PT-AWD-DIA-002` | E2E/SecOC and yaw plausibility failures shall set a security/safety event log readable via UDS `0x19` and inhibit torque-vectoring until a verified service reset. | `UC-AWD-03`, `UC-AWD-05` | `ITP-AWD-003`, `ITP-AWD-004` | **Status**: Approved |
| `REQ-PT-AWD-DIA-003` | UDS `0x10`, `0x19`, `0x22`, `0x2E`, `0x31` shall expose DID `0xF4A2` and RID `0x0401` via DoIP/CAN FD gateway with HV/LV safety interlocks. | ISO 14229-1:2026, ISO 13400 | `ITP-AWD-004` | **Status**: Approved |

### 3.6 Configuration / variant requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AWD-CFG-001` | Signed variant dataset shall select coupling-only, coupling-plus-vectoring or traction-only configuration; torque-vectoring shall be suppressed on `VAR-CVAN-001`. | `REQ-PT-CFG-001`..`003` | `ATP-AWD-003`, `STP-AWD-004` | **Status**: Approved |
| `REQ-PT-AWD-CFG-002` | ESC/VDC arbitration priority order shall be fixed at build time and must not be reconfigurable by a diagnostic write or OTA payload alone. | `G-16` | `STP-AWD-001`, `ITP-AWD-004` | **Status**: Approved |
| `REQ-PT-AWD-CFG-003` | Passive coupling default (open or calibrated minimum lock) and `MDiff` sign convention shall be variant-bound and verified at boot. | `UC-AWD-01`, AUTOSAR sign convention | `STP-AWD-004`, `UTP-AWD-001` | **Status**: Approved |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AWD-IF-001` | ESC/VLC limits shall be consumed using AUTOSAR powertrain application-interface semantics (`EscTqWhlPtMaxFast`, `EscTqWhlPtMaxSlow`, `EscTqWhlPtMinFast`, `EscTqWhlPtMinSlow`, `EscTqCluPtMaxFast`, `VlcTqWhlPtMax/Min`), Nm and -131072..131071.9375 range *(sourced interface definition)*. | [AUTOSAR standardized interfaces](https://www.autosar.org/standards/classic-platform/application-interfaces/interfaces), accessed 2026-12-26 | `ITP-AWD-001` | **Status**: Approved |
| `REQ-PT-AWD-IF-002` | AWD shall publish `PtTqDistrb_AwdActual` / differential torque `MDiff`, coupling state, actuator potential and yaw-plausibility status to `ECU-PT-VCU` and `ECU-CH-ESC`. | `UC-AWD-02`, `UC-AWD-04` | `ITP-AWD-002` | **Status**: Approved |
| `REQ-PT-AWD-IF-003` | Safety CAN FD PDUs shall bind E2E Profile 4 (16-bit length, 16-bit counter, 32-bit CRC polynomial 0xF4ACFB13, 32-bit Data ID) or Profile 11 (4-bit counter, CRC-8-SAE J1850) per PDU plus SecOC MAC/freshness; big-endian encoding *(assumption)*. | [S-17][S-18][S-46] | `ITP-AWD-001`, `ITP-AWD-003` | **Status**: Approved |
| `REQ-PT-AWD-IF-004` | Dual yaw sources (`CH_VDC_YawRate` and independent IMU/local yaw rate) and wheel-speed/steering signals shall carry source timestamps and health flags. | `G-16` | `ITP-AWD-002` | **Status**: Approved |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AWD-ENV-001` | The controller and clutch-driver stage shall meet UN R10 immunity/emissions including ISO 7637-2 12 V transients. | UN R10 [S-50]; ISO 16750 excludes EMC | `STP-AWD-005` | **Status**: Approved |
| `REQ-PT-AWD-ENV-002` | Clutch coil drivers shall survive radiant exhaust/driveline heat with thermal derate above 120 deg C *(illustrative)* and no unintended torque engagement. | Thermal envelope *(assumption)* | `STP-AWD-005`, `ITP-AWD-003` | **Status**: Approved |
| `REQ-PT-AWD-ENV-003` | Standby current shall align with the 60–140 µA SBC class *(sourced [S-32][S-33])* and survive 6 V cold-crank hold-up *(illustrative)*. | `G-14` | `STP-AWD-005` | **Status**: Approved |

---
