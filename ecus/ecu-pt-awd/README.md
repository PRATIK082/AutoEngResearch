# ECU-PT-AWD ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-awd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-awd.md).

# ECU-PT-AWD — AWD / Torque Vectoring Differential Controller Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-AWD` · **Canonical name:** AWD / Torque Vectoring Differential Controller · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook  
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `WEB-B` — `EDGE-LOCAL` / `AURIX TC3x` / `CAN FD` / `ASIL-D` / `EDGE`  
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) §6 · **Web evidence:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) §1.5, §2, §3, §4 `G-16` · **Protocol:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Decomposition rules:** [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · **Diagram rules:** [ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2` only; quoted ASCII labels)  
**Legacy handbook index:** [ecus/README.md](../../../ecus/README.md) · **Date / evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` subject to OEM HARA and ESC/VDC arbitration sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-AWD` controls the rear/front hang-on coupling and the left/right torque-vectoring differential clutches to distribute `ECU-PT-VCU` powertrain wheel torque across axles and wheels. Its **governing architectural constraint (`G-16`)** is that stability truncation authority belongs to `ECU-CH-ESC` / `ECU-CH-VDC`, not to the AWD controller: every coupling and differential-torque request is clamped by ESC fast/slow path limits (`EscTqWhlPtMaxFast`, `EscTqWhlPtMaxSlow`, `EscTqWhlPtMinFast`, `EscTqWhlPtMinSlow`, `EscTqCluPtMaxFast`) and velocity-limiter limits (`VlcTqWhlPtMax`, `VlcTqWhlPtMin`) coordinated by the `ECU-PT-VCU` powertrain coordinator (PTC). AUTOSAR CP R24-11 `AUTOSAR_CP_EXP_AIPowertrain.pdf` §6.3.5 explicitly illustrates PTC arbitration but states that arbitration behaviour is **not standardised**; `AUTOSAR_CP_EXP_AIChassis.pdf` §4.12 assigns drivetrain torque distribution (`DtTqDistbn`) to hang-on couplings, active differentials and torque vectoring devices, while excluding actuator control and distribution setpoint calculation. `ECU-PT-AWD` therefore implements the local actuator control and deterministic ESC-priority clamp inside an `EDGE-LOCAL` safety MCU, with a canonical torque difference `MDiff` where `MOut1 = 1/2 (MIn + MDiff)` and `MOut2 = 1/2 (MIn - MDiff)` so that `MOut1 + MOut2 = MIn` ([AUTOSAR_CP_EXP_AIChassis.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIChassis.pdf), accessed 2026-12-26).

**Working concept in one paragraph.** After secure boot and signed variant binding (coupling type, differential ratio, clutch current map), the AWD controller acquires two independent yaw-rate/vehicle-dynamics sources (`CH_VDC_YawRate` from `ECU-CH-ESC`/`VDC` over CAN FD E2E plus an independent local or inertial yaw/IMU channel) and validates them against a model-based yaw estimate from wheel speeds and steering angle. A deterministic arbitration stage gives **ESC fast-path stability truncation > VLC > ESC slow path > VCU/driver request > AWD yaw-balance or sport vectoring request**, then clamps the resulting coupling torque and differential torque to the ESC/VLC envelope and to the clutch **actuator potential** (maximum transferable differential torque limited by temperature and wear). Dual-source yaw plausibility detects divergence and immediately zeroes `MDiff` while honoring ESC limits; loss of E2E/SecOC freshness, yaw source, wheel-speed or clutch-current plausibility drives the minimum-risk state: `MDiff = 0`, coupling to calibrated passive default (open or minimum locked *(assumption)* using manufacturer-specific mapping), inverter/engine torque untouched so ESC retains full friction-blend authority.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-AWD`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) and [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-AWD` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or yaw-stability consequence | **Triggered.** Unintended differential yaw torque threatens vehicle stability; sourced unwanted propelled-wheel torque FTTI ≤ 60 ms [S-03] | Retain on `EDGE-LOCAL` lockstep MCU with independent 12 V supply, external watchdog, hardware current cutoff and direct clutch-driver supervision |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for coupling/differential control; applies only to comfort off-road mode selection | No migration to `ZCU-FR/RL/RR`; no actuator loop closed over a zone host |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for drive-mode and predictive split policy | `HPC-CENTRAL` may advise sport/eco bias; ESC/VDC truncation and local stability clamp remain authoritative on `EDGE-LOCAL` |
| `G4` | Shared / split logic with supervisor | **Triggered** at ESC/VDC and VCU boundary | Split: `ECU-CH-ESC`/`VDC` owns yaw stability and vehicle dynamics; `ECU-PT-VCU` owns total wheel torque coordination; `AWD` owns only axle/wheel split within those limits |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered** for clutch thermal model, wet-clutch pressure-current map and dual-source yaw plausibility | Stable AUTOSAR CP R24-11 toolchain on `AURIX TC3x` class; fixed calibration dataset with signed variant binding |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, rear-axle or transmission-adjacent dedicated controller; `EDGE` placement | Direct analog/digital interface to coupling and left/right vectoring clutch coils/pressure valves; no Ethernet in the yaw loop |
| SoC class | `AURIX TC3x` 32-bit lockstep automotive MCU with HSM and external watchdog *(illustrative selection from catalogue)* | Lockstep core + independent hardware current-limit cutoff for ASIL-D *(illustrative pending OEM HARA)* |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD (PT-CAN / chassis gateway) with E2E Profile 4 (large/FD PDUs) and Profile 11 (8-byte classic PDUs), SecOC MAC+freshness, UDS on DoCAN/DoIP; CAN FD ISO 11898-1 CRC 17-bit/21-bit | E2E CRC distinct from CAN FD link CRC per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [S-17][S-46]; SecOC per [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) |
| Power / thermal envelope | 12 V nominal LV supply, 9–16 V functional range *(illustrative)*, 6 V cold-crank hold-up floor *(illustrative)*; 8–20 W steady / 45 W peak coil-drive *(assumption)*; ambient -40..+85 deg C board *(illustrative)*, clutch duty thermal derate above 120 deg C *(illustrative)* | Standby aligned with 60–140 µA SBC class *(sourced [S-32][S-33])*; UN R10 / ISO 7637-2 immunity, ISO 16750-1/-2 electrical loads (EMC cited separately) |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 60 percent CPU at 5 ms / 10 ms cycle *(assumption)* | Static allocation, bounded control loops, no dynamic memory in ASIL-D partition |
| Safety target | `ASIL-D` *(illustrative pending OEM HARA)* for avoiding unintended yaw torque and respecting ESC truncation; FTTI ≤ 60 ms for unwanted propelled-wheel torque *(sourced [S-03])*; separate ESC-priority arbitration budget *(assumption)* | ISO 26262-3 goal-based ASIL attribution [S-01]; ISO 26262-9:2018 Cl. 5.4.9 / Table 1 FFI between ASIL-D arbitration and QM drive-mode policy; ISO 21448:2022 SOTIF for split-µ / low-adhesion behaviour |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-AWD` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Optional rear eAxle hang-on coupling only; no mechanical torque-vectoring differential | `SWC-PT-AWD-ESCARB`, `SWC-PT-AWD-YAWPLAUS`, `SWC-PT-AWD-CLUTHTH`; `SWC-PT-AWD-VECTQ` limited to axle coupling |
| `VAR-PSUV-001` (Premium SUV) | Full AWD hang-on coupling plus dual rear torque-vectoring clutches; sport/eco bias enabled by signed calibration | All 4 SWCs active; ESC fast/slow clamp on both axle and left/right `MDiff`; dual-source yaw plausibility mandatory |
| `VAR-CVAN-001` (Commercial van) | Rear axle coupling for traction/split-µ launch only; vectoring differential suppressed; durability thermal derate emphasis | `SWC-PT-AWD-ESCARB`, `SWC-PT-AWD-YAWPLAUS`, `SWC-PT-AWD-CLUTHTH`; traction-first map, acoustic/sport bias disabled |

**Trace:** `REQ-PT-CFG-001`..`003`, `REQ-PT-AWD-SAF-001`..`004`, `UC-AWD-01`..`07`, [web-evidence G-16](../web-evidence/01-powertrain-propulsion.md).

---

## 2. Use-Case Catalogue (`UC-AWD-01..07`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-AWD-01` ESC fast-path stability truncation | `ECU-CH-ESC`/`VDC` via `ECU-PT-VCU` | `EscTqWhlPtMaxFast` / `EscTqCluPtMaxFast` or `EscTqWhlPtMinFast` (MSR) active | E2E/SecOC valid | Coupling and `MDiff` clamped to ESC envelope within 60 ms *(sourced [S-03] class)* | `MDiff = 0`, passive coupling, ESC retains authority | `G-16`; `REQ-PT-AWD-SAF-001`, `REQ-PT-AWD-IF-001` |
| `UC-AWD-02` Torque-vectoring yaw-balance assist | `ECU-PT-VCU`, yaw/IMU, wheel speeds | Split-µ or cornering with valid driver request | ESC limits inactive or above requested split; dual yaw sources agree | `MDiff` applied within clutch actuator potential, `MOut1 + MOut2 = MIn` | Zero `MDiff` on divergence | `REQ-PT-AWD-FUN-002`; AUTOSAR `DtTqDistbn` |
| `UC-AWD-03` Dual-source yaw plausibility violation | Local IMU, `ECU-CH-VDC` | Yaw-source difference exceeds *(illustrative)* threshold for debounce | Both sources and wheel-speed/steering model valid | Vectoring inhibited, fault reported, ESC limits still honored | `MDiff = 0`, passive coupling | `G-16`; `REQ-PT-AWD-SAF-002` |
| `UC-AWD-04` Clutch overheat and actuator potential derate | Clutch temperature model / sensor | Predicted clutch temperature above derate threshold *(illustrative 120 deg C)* | Current and speed feedback plausible | Actuator potential reduced, `MDiff` and coupling duty capped | Passive-open coupling and zero `MDiff` at thermal trip | `REQ-PT-AWD-FUN-003`, `REQ-PT-AWD-PERF-003` |
| `UC-AWD-05` E2E / SecOC or communication loss | CAN FD supervision | Loss of ESC/VDC or VCU frame beyond timeout *(illustrative 20 ms)* | Freshness counters synchronised | Fail-silent frame rejection, DTC `U0100`/`U0122`, driver tell-tale via ESC | Passive-safe coupling, zero `MDiff` | `REQ-PT-AWD-SEC-003`, `REQ-PT-AWD-DIA-002` |
| `UC-AWD-06` Workshop diagnostics and clutch sweep | Authorised tester via DoIP/CAN FD gateway | UDS `0x10 0x03`, `0x27` or `0x29` | Vehicle stationary, `PARK`, HV/LV interlocks respected | RID `0x0401` clutch sweep, DID `0xF4A2` coupling/clutch state readout | Abort sweep on yaw, wheel-speed or current anomaly | `REQ-PT-AWD-DIA-003`, `REQ-PT-AWD-SEC-002` |
| `UC-AWD-07` SOTIF split-µ low-adhesion vectoring | Road surface, driver pedal | High requested `MDiff` on split-µ while ESC ASR/DSC active | No E/E fault, intended function active | ESC truncation wins over sport vectoring; no unintended yaw moment | Fallback to ESC-limited traction split | ISO 21448:2022; `REQ-PT-AWD-SAF-004` |

---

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

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan executes, and each test plan carries an explicit `**Implements**:` directive.

| Level | Artefact ID | Statement / design constraint | Paired test | Gate | `**Implements**:` |
|---|---|---|---|---|---|
| `DOM` | `DOM-AWD-001` | D1 axle/wheel torque distribution shall increase traction and handling while ESC/VDC retains stability authority. | `ATP-AWD-001` | **Status**: Approved | `REQ-PT-AWD-FUN-001`..`004` |
| `SYS.1` | `SYS1-AWD-001` | Vehicle-level safety intent and ESC priority arbitration contract (G-16): no AWD command may exceed `EscTqWhlPtMaxFast/Slow` or `VlcTqWhlPtMax`. | `ATP-AWD-002` | **Status**: Approved | `DOM-AWD-001` |
| `HAZ` | `HAZ-AWD-001` | Hazard `H-PT-AWD-01`: unintended differential yaw torque causes loss of stability; `SG-PT-AWD-001` `ASIL-D` *(illustrative)*, FTTI <= 60 ms *(sourced [S-03])*. | `ATP-AWD-002` | **Status**: Approved | `SYS1-AWD-001` |
| `HAZ` | `HAZ-AWD-002` | SOTIF `H-PT-AWD-02`: correct but inappropriate vectoring on split-µ (no E/E fault) induces yaw disturbance; ESC truncation dominates. | `ATP-AWD-004` | **Status**: Approved | `SYS1-AWD-001` |
| `SYS.2` | `SYS2-AWD-001` | Allocate ESC arbiter, vectoring actuator control, dual-source yaw plausibility and clutch thermal potential to `EDGE-LOCAL` (`G1`/`G4`); define CAN FD E2E/SecOC contracts and FFI boundary. | `STP-AWD-001`..`004` | **Status**: Approved | `HAZ-AWD-001`, `HAZ-AWD-002` |
| `HWE` | `HWE-AWD-001` | Lockstep MCU, HSM, external watchdog, dual clutch-current readback, independent hardware current cutoff, yaw/IMU acquisition, hold-up supply. | `STP-AWD-005` | **Status**: Approved | `SYS2-AWD-001` |
| `SWE.1` | `SWE1-AWD-001` | SSR: fixed arbitration precedence, ESC limit clamping before `MDiff` encoding, E2E/SecOC validation, yaw plausibility debounce, Dem reporting. | `ITP-AWD-001`, `UTP-AWD-001` | **Status**: Approved | `SYS2-AWD-001`, `HWE-AWD-001` |
| `SWE.2` | `SWE2-AWD-001` | AUTOSAR CP R24-11 partition of 4 SWCs with RTE/VFB, E2E Transformer, SecOC, WdgM, Dem/DCM; ASIL-D/QM FFI boundary. | `ITP-AWD-003`, `ITP-AWD-004` | **Status**: Approved | `SWE1-AWD-001` |
| `SWE.3` | `SWE3-AWD-001` | Module design: `EscArb_Run`, `VectorTq_Run`, `YawPlaus_Run`, `ClutchTherm_Run` with bounded state machines and explicit fail-safe branch. | `UTP-AWD-002`, `UTP-AWD-003` | **Status**: Approved | `SWE2-AWD-001` |
| `SWE.4` | `SWE4-AWD-001` | MISRA C:2025 / CERT C implementation: static allocation, bounded loops, saturating arithmetic, E2E status check before use, dual-inverted actuator enable. | `UTP-AWD-004` | **Status**: Approved | `SWE3-AWD-001` |

```mermaid
flowchart LR
  DOM["DOM AWD 001"] --> SYS1["SYS1 AWD 001"]
  SYS1 --> HAZ1["HAZ AWD 001"]
  SYS1 --> HAZ2["HAZ AWD 002"]
  HAZ1 --> SYS2["SYS2 AWD 001"]
  HAZ2 --> SYS2
  SYS2 --> HWE["HWE AWD 001"]
  SYS2 --> SWE1["SWE1 AWD 001"]
  SWE1 --> SWE2["SWE2 AWD 001"]
  SWE2 --> SWE3["SWE3 AWD 001"]
  SWE3 --> SWE4["SWE4 AWD 001"]
  ATP["ATP AWD 001 to 004"] -. verifies .-> HAZ1
  ATP -. verifies .-> HAZ2
  STP["STP AWD 001 to 005"] -. verifies .-> SYS2
  STP -. verifies .-> HWE
  ITP["ITP AWD 001 to 004"] -. verifies .-> SWE2
  UTP["UTP AWD 001 to 004"] -. verifies .-> SWE4
```

### 4.1 SWE.4 ESC-priority clamp (MISRA C:2025 / CERT C oriented)

```c
/* SWC-PT-AWD-ESCARB: ESC priority arbitration, G-16 */
#include <stdint.h>
#include "Awd_TorqueTypes.h"

Awd_SafeCmd_t Awd_ArbitrateClamp(const Awd_ArbInput_t *in, uint8_t e2e_ok,
                                 uint8_t secoc_ok, uint8_t yaw_ok)
{
    Awd_SafeCmd_t out = { 0.0f, 0U, AWD_SAFE_PASSIVE }; /* fail-safe */
    float upper, lower, req;
    if ((in == NULL) || (e2e_ok == 0U) || (secoc_ok == 0U) || (yaw_ok == 0U)) {
        return out; /* fail-silent: never treat missing ESC as inactive */
    }
    /* ESC fast path dominates VLC, ESC slow path and AWD vectoring bias */
    upper = Awd_Min3(in->esc_max_fast_nm, in->vlc_max_nm, in->esc_max_slow_nm);
    lower = Awd_Max3(in->esc_min_fast_nm, in->vlc_min_nm, in->esc_min_slow_nm);
    if (lower > upper) { return out; } /* contradictory limits -> minimum risk */
    req = Awd_ClampF(in->vcu_split_nm + in->awd_bias_nm, lower, upper);
    out.mdiff_nm = Awd_ClampF(req, -in->actuator_potential_nm,
                              in->actuator_potential_nm);
    out.coupling_pct = Awd_ClampPct(in->coupling_pct, 0U,
                                    in->esc_coupling_max_pct);
    out.state = AWD_STATE_ACTIVE;
    return out;
}
```

**Trace:** `REQ-PT-AWD-SAF-001`, `REQ-PT-AWD-FUN-004`, `SWE4-AWD-001`, `UTP-AWD-004`.

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
  ESC["ECU CH ESC and VDC stability authority"] --> VCU["ECU PT VCU powertrain coordinator"]
  VLC["Velocity limiter VLC"] --> VCU
  DRV["Driver pedal and drive mode"] --> VCU
  VCU --> ARB["SWC PT AWD ESCARB"]
  ESC -->|"EscTqWhlPtMaxFast MinFast CluPtMaxFast E2E"| ARB
  IMU["Independent yaw IMU and wheel speeds"] --> PLAUS["SWC PT AWD YAWPLAUS"]
  ESC --> PLAUS
  PLAUS --> ARB
  ARB --> VEC["SWC PT AWD VECTQ"]
  TH["SWC PT AWD CLUTHTH actuator potential"] --> VEC
  VEC --> CL["Hang on coupling and L R vectoring clutches"]
  CL --> TH
  VEC --> DEM["Dem and DCM UDS DoIP"]
  DEM --> TEST["Authorised workshop tester"]
  VEC --> ESC
  VEC --> VCU
```

```mermaid
flowchart LR
  subgraph APP["AUTOSAR CP R24-11 Application Layer"]
    ARB["SWC PT AWD ESCARB ASIL D"]
    PLAUS["SWC PT AWD YAWPLAUS ASIL D"]
    VEC["SWC PT AWD VECTQ ASIL D"]
    TH["SWC PT AWD CLUTHTH ASIL B D"]
  end
  subgraph RTE["RTE and VFB with E2E Transformer"]
    E2E["E2E Profile 4 and 11"]
    SECOC["SecOC MAC and freshness"]
  end
  subgraph BSW["Basic Software"]
    WDGM["WdgM logical and alive"]
    DEM["Dem and DCM"]
    COM["CAN FD COM and PduR"]
    HSM["HSM secure boot and keys"]
  end
  subgraph HW["Hardware"]
    YAW["Dual yaw and wheel speed inputs"]
    DRV["Dual clutch current drivers and readback"]
    CUT["Independent hardware current cutoff"]
    WDG["External watchdog"]
  end
  ARB --> E2E
  PLAUS --> YAW
  VEC --> DRV
  DRV --> CUT
  VEC --> WDGM
  ARB --> WDGM
  E2E --> SECOC
  SECOC --> COM
  WDGM --> WDG
  HSM --> SECOC
  DEM --> COM
```

```mermaid
stateDiagram-v2
  [*] --> BOOT
  BOOT --> SAFE_PASSIVE : boot_or_signature_fail
  BOOT --> STANDBY : config_ok_and_e2e_alive
  STANDBY --> ESC_LIMITED : esc_or_vlc_limit_active
  STANDBY --> VECTOR_ACTIVE : dual_yaw_plausible_and_no_limit
  ESC_LIMITED --> VECTOR_ACTIVE : esc_limits_released
  ESC_LIMITED --> SAFE_PASSIVE : esc_limit_contradiction_or_e2e_loss
  VECTOR_ACTIVE --> ESC_LIMITED : esc_truncation_active
  VECTOR_ACTIVE --> DERATE : clutch_actuator_potential_reduced
  DERATE --> SAFE_PASSIVE : clutch_overheat_or_current_fault
  DERATE --> VECTOR_ACTIVE : thermal_recovered
  SAFE_PASSIVE --> STANDBY : fault_cleared_and_service_reset
  SAFE_PASSIVE --> [*]
```

**Trace:** `REQ-PT-AWD-SAF-001`..`003`, `REQ-PT-AWD-IF-001`, `UC-AWD-01`..`UC-AWD-05`.

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies ID, responsibility, AUTOSAR CP/AP partitioning, signal/service contract, block architecture, decision flowchart with explicit fail-safe branch, and interaction sequence.

### 6.1 `SWC-PT-AWD-ESCARB` — ESC/VLC Priority Arbitration and Torque Clamp (G-16)

**Responsibility:** implement deterministic precedence ESC fast path > VLC > ESC slow path > VCU/driver > AWD bias, clamp coupling and `MDiff`, reject contradictory or unauthenticated limits. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC. **Contract:** inputs `EscTqWhlPtMaxFast`, `EscTqWhlPtMaxSlow`, `EscTqWhlPtMinFast`, `EscTqWhlPtMinSlow`, `EscTqCluPtMaxFast`, `VlcTqWhlPtMax/Min`, `PtTqWhlReq`, `Awd_BiasNm`, E2E/SecOC status; outputs `Awd_MdiffCmd_nm`, `Awd_CouplingCmd_pct`, `Awd_ArbStatus`.

```mermaid
flowchart LR
  ESC["ESC fast and slow limits"] --> CHK["E2E and SecOC check"]
  VLC["VLC Min Max"] --> CHK
  VCU["VCU total wheel torque request"] --> CHK
  CHK --> PRIO["Fixed precedence arbiter"]
  PRIO --> CLAMP["Min Max clamp and contradiction check"]
  CLAMP --> POT["Actuator potential cap"]
  POT --> OUT["Awd_MdiffCmd_nm and coupling"]
  CLAMP --> SAFE["Minimum risk MDiff zero"]
  SAFE --> OUT
```

```mermaid
flowchart TD
  RUN["EscArb_Run 5 ms"] --> AUTH["E2E CRC counter and SecOC MAC ok"]
  AUTH -->|no| SAFE["MDiff zero and passive coupling"]
  AUTH -->|yes| CONTRA["lower limit not above upper limit"]
  CONTRA -->|no| SAFE
  CONTRA -->|yes| ESCF["Apply ESC fast path ASR MSR"]
  ESCF --> VLCB["Apply VLC envelope"]
  VLCB --> ESCS["Apply ESC slow path and VCU request"]
  ESCS --> BIAS["Add AWD bias then clamp to actuator potential"]
  BIAS --> OUT["Publish MDiff and coupling command"]
  SAFE --> DTC["Report ESC arbitration or comm fault"]
```

```mermaid
sequenceDiagram
  participant ESC as "ECU CH ESC or VDC"
  participant VCU as "ECU PT VCU"
  participant ARB as "SWC PT AWD ESCARB"
  participant VEC as "SWC PT AWD VECTQ"
  ESC->>VCU: "EscTqWhlPtMaxFast and EscTqCluPtMaxFast E2E SecOC"
  VCU->>ARB: "Coordinated wheel torque limits and total request"
  ARB->>ARB: "Check E2E MAC freshness and precedence"
  alt limits invalid or contradictory
    ARB->>VEC: "MDiff zero and passive coupling"
    ARB->>ESC: "Arbitration fault status"
  else limits valid
    ARB->>VEC: "Clamped MDiff and coupling within ESC envelope"
  end
```

### 6.2 `SWC-PT-AWD-VECTQ` — Axle Coupling and Differential Torque Distribution

**Responsibility:** convert clamped `MDiff` and coupling demand into left/right clutch current/pressure commands using `MOut1 = 1/2 (MIn + MDiff)` and `MOut2 = 1/2 (MIn - MDiff)`, respecting actuator potential and dual-inverted enable. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC. **Contract:** inputs `Awd_MdiffCmd_nm`, `Awd_CouplingCmd_pct`, `PtTqWhl`, `Awd_ActuatorPotential_nm`, current readback; outputs left/right clutch drives, `PtTqDistrb_AwdActual`, `Awd_DrvFault`.

```mermaid
flowchart LR
  MD["Clamped MDiff and coupling"] --> SPLIT["MOut1 and MOut2 split law"]
  TQ["PtTqWhl total input torque"] --> SPLIT
  POT["Actuator potential"] --> SPLIT
  SPLIT --> MAP["Current pressure map"]
  MAP --> EN["Dual inverted driver enable"]
  EN --> CL["Left and right clutches and coupling"]
  CL --> FB["Current readback"]
  FB --> MON["Torque and current plausibility"]
  MON --> SPLIT
```

```mermaid
flowchart TD
  RUN["VectorTq_Run 5 ms"] --> VALID["Arbiter status active and E2E ok"]
  VALID -->|no| SAFE["Zero MDiff disable drives passive coupling"]
  VALID -->|yes| SUM["Check MOut1 plus MOut2 equals MIn"]
  SUM -->|mismatch| SAFE
  SUM -->|ok| LIM["Clamp MDiff to actuator potential"]
  LIM --> DRV["Command clutch currents with slew limit"]
  DRV --> FB["Current readback within tolerance"]
  FB -->|no| SAFE
  FB -->|yes| PUB["Publish actual split and potential"]
  SAFE --> DTC["Report P1A32 or P1A34 fault"]
```

```mermaid
sequenceDiagram
  participant ARB as "SWC PT AWD ESCARB"
  participant TH as "SWC PT AWD CLUTHTH"
  participant SWC as "SWC PT AWD VECTQ"
  participant CL as "Clutch actuators"
  ARB->>SWC: "Clamped MDiff and coupling command"
  TH->>SWC: "Actuator potential from clutch thermal model"
  alt potential below request or current mismatch
    SWC->>CL: "Disable drives and passive coupling"
    SWC->>ARB: "Actual MDiff zero and derate status"
  else valid
    SWC->>CL: "Left and right current commands dual inverted enable"
    CL-->>SWC: "Current readback"
    SWC->>ARB: "Actual split and potential"
  end
```

### 6.3 `SWC-PT-AWD-YAWPLAUS` — Dual-Source Yaw Plausibility and E2E Supervision

**Responsibility:** compare `CH_VDC_YawRate` with independent IMU/local yaw and a kinematic model from wheel speeds and steering angle; supervise E2E/SecOC freshness and timestamp alignment; veto AWD vectoring bias on divergence. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC. **Contract:** inputs `CH_VDC_YawRate`, `Imu_YawRate`, `WhlSpeed[4]`, `SteerAng`, health/timestamp; outputs `Awd_YawPlaus_b`, `Awd_YawVeto_b`, `Awd_ArbStatus`.

```mermaid
flowchart LR
  VDC["CH_VDC_YawRate"] --> SYNC["Timestamp alignment"]
  IMU["Independent IMU yaw"] --> SYNC
  MOD["Kinematic yaw model"] --> CMP["Triple source comparison"]
  SYNC --> CMP
  E2E["E2E and SecOC status"] --> CMP
  CMP --> VETO["Debounce and yaw veto"]
  VETO --> ARB["To ESCARB"]
  VETO --> DEM["Dem plausibility events"]
```

```mermaid
flowchart TD
  RUN["YawPlaus_Run 5 ms"] --> FRESH["Both yaw sources fresh and E2E ok"]
  FRESH -->|no| VETO["Yaw veto true disable vectoring bias"]
  FRESH -->|yes| DELTA["Source delta below calibrated threshold"]
  DELTA -->|no| VETO
  DELTA -->|yes| MODEL["Model residual below calibrated threshold"]
  MODEL -->|no| VETO
  MODEL -->|yes| OK["Yaw plausibility true allow AWD bias within ESC"]
  VETO --> DTC["Report P1A31 or U0122"]
```

```mermaid
sequenceDiagram
  participant ESC as "ECU CH ESC or VDC"
  participant IMU as "Independent yaw IMU"
  participant SWC as "SWC PT AWD YAWPLAUS"
  participant ARB as "SWC PT AWD ESCARB"
  ESC->>SWC: "CH_VDC_YawRate with timestamp E2E"
  IMU->>SWC: "Independent yaw rate and health"
  SWC->>SWC: "Kinematic model from wheel speeds and steering"
  alt divergence or stale source
    SWC->>ARB: "Awd_YawVeto_b true"
    SWC->>ESC: "Yaw plausibility fault report"
  else sources agree
    SWC->>ARB: "Awd_YawPlaus_b true"
  end
```

### 6.4 `SWC-PT-AWD-CLUTHTH` — Clutch Thermal Model, Actuator Potential and Fail-Safe

**Responsibility:** estimate wet-clutch temperature from slip power and coolant/ambient; compute actuator potential (maximum transferable `MDiff` governed by thermal and wear limits); enforce independent hardware current cutoff. **Partition:** AUTOSAR CP R24-11 `ASIL-B/D` *(illustrative)* SWC. **Contract:** inputs `WhlSlip_RPM`, `Awd_MdiffCmd_nm`, `ClutchTemp_degC`, `DriverCurrent_A`; outputs `Awd_ActuatorPotential_nm`, `Awd_ThermalDerate_b`, `Awd_HwCutoffReq_b`.

```mermaid
flowchart LR
  SLIP["Slip speed and MDiff"] --> LOSS["Slip power loss model"]
  TEMP["Clutch temperature sensor"] --> EST["Thermal estimator"]
  LOSS --> EST
  EST --> POT["Actuator potential solver"]
  POT --> OUT["Awd_ActuatorPotential_nm"]
  CUR["Current readback"] --> CUT["Overcurrent and thermal trip"]
  CUT --> HW["Independent hardware cutoff"]
```

```mermaid
flowchart TD
  RUN["ClutchTherm_Run 10 ms"] --> SENS["Temp and current plausible"]
  SENS -->|no| SAFE["Actuator potential zero and hardware cutoff"]
  SENS -->|yes| TRIP["Temperature or current above hard trip"]
  TRIP -->|yes| SAFE
  TRIP -->|no| DER["Compute derated potential"]
  DER --> PUB["Publish potential and derate flag"]
  SAFE --> DTC["Report P1A32 and passive coupling request"]
```

```mermaid
sequenceDiagram
  participant VEC as "SWC PT AWD VECTQ"
  participant SWC as "SWC PT AWD CLUTHTH"
  participant HW as "Hardware current cutoff"
  VEC->>SWC: "MDiff and slip speed"
  SWC->>SWC: "Slip power loss and thermal estimate"
  alt thermal or overcurrent trip
    SWC->>HW: "Hardware cutoff request"
    SWC->>VEC: "Actuator potential zero"
  else within envelope
    SWC->>VEC: "Derated actuator potential"
  end
```

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `U0100` | Lost communication with `ECU-PT-VCU` | `SWC-PT-AWD-ESCARB` | `MDiff = 0`, passive coupling | `0x19`, freeze frame |
| `U0122` | Lost communication with `ECU-CH-VDC` / ESC | `SWC-PT-AWD-YAWPLAUS`, `SWC-PT-AWD-ESCARB` | `MDiff = 0`, honor last verified ESC limit until timeout then passive | `0x19`, `0x27` |
| `C0035` / `C0040` | Left-front / right-front wheel-speed sensor circuit *(SAE J2012 class)* | `SWC-PT-AWD-YAWPLAUS` | Inhibit vectoring bias, ESC retains authority | `0x19`, `0x22` |
| `P1A31` | Dual-source yaw plausibility divergence *(illustrative manufacturer-specific)* | `SWC-PT-AWD-YAWPLAUS` | Yaw veto, `MDiff = 0` | `0x19`, `0x22` DID `0xF4A2` |
| `P1A32` | Clutch overtemperature / actuator potential zero *(illustrative)* | `SWC-PT-AWD-CLUTHTH` | Derate then passive coupling | `0x19`, `0x31` RID `0x0401` |
| `P1A33` | ESC/VLC limit contradiction or arbitration fault *(illustrative)* | `SWC-PT-AWD-ESCARB` | Minimum-risk `MDiff = 0` | `0x19`, freeze frame |
| `P1A34` | Clutch current readback / driver mismatch *(illustrative)* | `SWC-PT-AWD-VECTQ` | Dual-inverted disable, hardware cutoff | `0x19`, `0x29` |

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-16 closure — ESC priority arbitration.** The D1 web-evidence flags that `ECU-PT-AWD` ASIL-D with yaw-rate input from `ECU-CH-VDC` omits explicit ESC priority arbitration and dual-source yaw plausibility, and that torque vectoring must honor `EscTqCluPtMaxFast` / MSR requests [S-15]. This dossier resolves it in `SWC-PT-AWD-ESCARB` and `SWC-PT-AWD-YAWPLAUS`: fixed precedence ESC fast > VLC > ESC slow > VCU/driver > AWD bias, explicit fail-silent on missing ESC frames (never interpreted as "ESC inactive"), and yaw veto on dual-source divergence. AUTOSAR [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) §6.3.5 shows two-level min/max arbitration in the PTC but explicitly does **not** standardise arbitration behaviour, so OEM calibration sign-off of the precedence table remains mandatory *(assumption)*. AUTOSAR [AUTOSAR_CP_EXP_AIChassis.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIChassis.pdf) §4.12 confirms `DtTqDistbn` contains hang-on coupling, active differential and torque vectoring device control with `MDiff` sign convention and actuator potential, while excluding setpoint calculation (retained in `ECU-PT-VCU`/ESC).
2. **ASIL is goal-based, not product-based (`G-01`).** ISO 26262-3 [S-01][S-02] assigns ASIL to safety goals; `ASIL-D` in the catalogue is *(illustrative pending OEM HARA)*. Sourced examples for unwanted propelled-wheel torque give FTTI <= 60 ms [S-03], inverter command plausibility 200 ms [S-05] and user-specified inverter SG1 750 ms [S-04]; `REQ-PT-AWD-PERF-002` uses the 60 ms example as an *illustrative architecture budget* until the OEM FTTI split among VCU, ESC and clutch actuators is signed off.
3. **Networking and security reality (`G-11`, `G-13`).** Powertrain application interfaces are a Classic Platform optional feature [S-20]; no SOME/IP message may close the yaw or torque loop. E2E Profile 4/11 selection depends on PDU length, with 12-byte header overhead for Profile 4 [S-17][S-46], and SecOC MAC+freshness is PDU-scoped and optional [S-18]; fail-silent rejection of invalid MAC is required by `REQ-PT-AWD-SEC-003`. CAN FD CRC is 17-bit for payloads <= 16 B and 21-bit above [S-44], and E2E CRC must differ from the link CRC.
4. **SOTIF and diagnostic scope.** ISO 21448:2022 covers hazards without E/E fault, addressed by `HAZ-AWD-002` and `UC-AWD-07`; split-µ threshold and actuator-potential curves are OEM calibration *(illustrative)*. SAE J2012:202509 [S-26] and ISO 15031-6 [S-27] anchor `U0100`, `U0122`, `C0035`/`C0040`; `P1A3x` are manufacturer-specific *(illustrative)*. ISO 14229-1:2026 distinguishes `0x27` SecurityAccess from `0x29` Authentication.
5. **Open calibration ledger.** `Awd_EscConflictDebounce_ms`, `Awd_YawDelta_deg_per_s`, `Awd_ModelResidual_deg_per_s`, `Awd_ClutchDerateStart_degC`, `Awd_ClutchTrip_degC`, `Awd_StallCurrent_A`, `Awd_PassiveCoupling_pct`, `Awd_SportBias_Nm` and `Awd_TaskCycle_ms` require OEM HARA, ESC/VDC supplier interface control document and vehicle dynamics sign-off. All are *(illustrative)* or *(assumption)* pending that evidence.

---

## 9. References

All sources accessed **2026-12-26**:

1. AUTOSAR CP R25-11, Explanation of Application Interfaces of the Powertrain Engine Domain (§6.3.5 PTC arbitration) — https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
2. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
3. AUTOSAR CP R23-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
4. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Chassis Domain (§4.12 `DtTqDistbn`) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIChassis.pdf (accessed 2026-12-26)
5. AUTOSAR, Standardized Application Interfaces (powertrain torque port ranges and semantics) — https://www.autosar.org/standards/classic-platform/application-interfaces/interfaces (accessed 2026-12-26)
6. ISO 26262-3:2018, Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
7. ISO 26262-6:2018, Product development at the software level — https://www.iso.org/standard/68388.html (accessed 2026-12-26)
8. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
9. ISO 21448:2022, Safety of the intended functionality — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
10. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
11. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
12. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
13. AUTOSAR FO R24-11, Technical Report on AUTOSAR Features (FO_TR_FEAT_00105) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
14. CAN in Automation (CiA), CAN FD: the basic idea — http://can-cia.org/can-knowledge/can-fd-the-basic-idea (accessed 2026-12-26)
15. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
16. ISO 13400, Diagnostic communication over Internet Protocol (DoIP) — https://www.iso.org/standard/77404.html (accessed 2026-12-26)
17. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
18. ISO 15031-6:2015, Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html (accessed 2026-12-26)
19. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
20. UNECE UN Regulation No. 156 (01 series) — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
21. UNECE UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
22. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
23. [D1 web-evidence corpus](../web-evidence/01-powertrain-propulsion.md) `[S-01]`..`[S-05]`, `[S-15]`..`[S-20]`, `[S-26]`, `[S-32]`..`[S-33]`, `[S-44]`..`[S-46]` (accessed 2026-12-26)

