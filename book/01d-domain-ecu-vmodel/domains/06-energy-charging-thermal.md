# D6 — Energy, Charging & Thermal Domain V-Model Specification

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/domain-ecu-vmodel-deep-research`  
**Date:** 2026-12-26  
**Status:** Working derivation aligned to [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) and [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Baseline:** [D6 domain architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Vehicle variants](../../01b-vehicle-variants/README.md) · [Domain handbook](../README.md)

---

## 1. Domain charter and derivation scope

D6 owns three coupled physical processes: **(a)** high-voltage (HV) energy conversion and conductive/wireless external charging, **(b)** low-voltage (LV) power distribution, power modes and quiescent-current control, and **(c)** thermal-loop arbitration across battery, cabin and power electronics. All 16 canonical `ECU-EN-*` entries in the master catalogue are derived here, from `UC-EN-*` use cases through all eight mandatory requirement types, a full DOM-to-SWE.4 level chain with paired acceptance/system/integration/unit test plans, function and module design, and per-ID failure-mode/DTC mapping.

Placement follows gates G1–G5: `G1` hard real-time local loops with fast fault-time-to-safe-state (FTTI) *(illustrative)* on `EDGE-LOCAL`; `G2` regional I/O and local switching on `ZCU-*`; `G3` cross-zone optimisation and external protocol stacks on `HPC-CENTRAL`; `G4` independent safety supervision shared with `ECU-PT-BMS`, `ECU-PT-HV-JB` and `ECU-SY-SAFE`; `G5` retained dedicated converter control where recertification of a certified power-stage algorithm must be avoided *(assumption)*.

Spec Kit supplies `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement` scaffolding; the paired V-Model extension supplies `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` artefacts with `**Status**: Approved` gates and bidirectional traceability. Toolchain directories are local-only and are referenced as plain code (`spec-kit-v-model`, `.opencode/`, `.specify/`), never as links.

**Calibration rule:** every ASIL, FTTI, cadence, voltage, current, power, temperature and memory threshold not quoted verbatim from a cited public standard is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA, HV architecture and thermal design.

**Normative role split and maturity anchors:** `ECU-EN-ISO15118` implements the **vehicle EVCC** role (TLS client) communicating with an external **SECC**; ISO 15118-20 mandates TLS 1.3 with mutual X.509 authentication for every `-20` session, while ISO 15118-2 Plug & Charge uses TLS 1.2 and `-20` shall never be offered over TLS 1.2 or plaintext [ISO 15118-20:2022 `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2362]`]. HV shock protection is anchored in ISO 6469-3:2021 and UN R100 (100 Ohm/V DC, 500 Ohm/V AC minimum isolation; <= 0.2 J or < 30 V AC / 60 V DC after connector unmating), not in ISO 15118. WPT is governed by SAE J2954_202408 and ISO 5474-4:2025 (which replaced ISO 19363:2020), with IEC 61980 on the off-board side; V2L is production-mature (~3.6–3.7 kW class) while V2G/grid export via ISO 15118-20 is standards-ready but ecosystem-gated, so they must not be treated as equal-maturity variant switches *(web-evidence D6 §2.8–2.10, §5 G-D6-02/04)*.

---

## 2. Use-case catalogue

| Use case | Canonical ECU-EN-* participants | Cross-domain participants | Trigger and preconditions | Expected outcome | Primary scenarios |
|---|---|---|---|---|---|
| `UC-EN-001` AC Mode 3 home charging with scheduled departure | `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-EN-ISO15118`, `ECU-EN-EFUSE` | `ECU-PT-BMS`, `ECU-EN-PWR`, `ECU-EN-IBS` | Plug connected, PP/CP valid per IEC 61851-1, HVIL closed *(illustrative)* | Authorised AC-to-DC transfer within BMS and EVSE current limits; departure SOC target met | `SCN-EN-AC-001` |
| `UC-EN-002` DC fast charge with battery preconditioning | `ECU-EN-CCM`, `ECU-EN-BTHERM`, `ECU-EN-TSUP`, `ECU-EN-COOLP`, `ECU-EN-ISO15118` | `ECU-PT-BMS`, `ECU-EN-HEAT` | Route to DC station, cell temperature below fast-charge window *(illustrative)* | Battery warmed/cooled before current ramp; charge curve obeys cell temperature and coolant ceiling | `SCN-EN-DC-002` |
| `UC-EN-003` Plug & Charge mutual authentication and billing | `ECU-EN-ISO15118` (EVCC role), `ECU-EN-CCM` | `ECU-SY-PKI`, `ECU-SY-HSM`, `ECU-NW-FW`; external SECC | ISO 15118-20 session with TLS 1.3 (EVCC = TLS client) and mutual X.509 certificate authentication; ISO 15118-2 uses TLS 1.2 | Contract certificate validated, SECC OCSP/CRL revocation checked, billing session bound to `session_id` without driver app | `SCN-EN-PNC-003` |
| `UC-EN-004` Bidirectional DC charging (V2G) with scheduled discharge *(programme-gated; standards-ready but low interoperability)* | `ECU-EN-V2L`, `ECU-EN-ISO15118`, `ECU-EN-OBC`, `ECU-EN-CCM` | `ECU-PT-BMS`, `ECU-SY-SEC`, `ECU-SY-HSM`, certified meter and utility/SECC | EVSE SECC supports `DC_BPT`, signed dispatch, grid-code/anti-islanding certification and SOC above export floor *(illustrative)* | Dynamic-control-mode export to grid with anti-islanding and BMS discharge envelope | `SCN-EN-BPT-004` |
| `UC-EN-005` V2L power export to external equipment *(production-mature ~3.6–3.7 kW AC class)* | `ECU-EN-V2L`, `ECU-EN-DCDC`, `ECU-EN-EFUSE` | `ECU-PT-BMS`, `ECU-EN-PWR` | Parked, parking brake applied, adapter detected, SOC above export floor *(illustrative)* | Bidirectional inverter supplies AC load within SOC/temperature/current limits; reverse-power interlock held | `SCN-EN-V2L-005` |
| `UC-EN-006` Wireless charging alignment and foreign/living-object detection *(optional, low-volume)* | `ECU-EN-WPT`, `ECU-EN-ISO15118`, `ECU-EN-BTHERM` | `ECU-PT-BMS`, `ECU-EN-PWR`; off-board supply per IEC 61980 | Pad detected, vehicle stationary, alignment within SAE J2954 Z-class and ±75/±100 mm parking tolerance [SAE J2954_202408] | Resonant transfer starts only after alignment and MOD/FOD/LOD clear with magnetic-field decay on trip per ISO 5474-4:2025; derate on coil overtemperature | `SCN-EN-WPT-006` |
| `UC-EN-007` HV-to-LV conversion and 12 V bus regulation with load dump survival | `ECU-EN-DCDC`, `ECU-EN-IBS`, `ECU-EN-EFUSE` | `ECU-PT-HV-JB`, `ECU-EN-PWR` | HV available, 12 V bus within ISO 16750-2 operating range *(assumption)* | Regulated 12 V rail; critical loads retained through cranking/load-dump transients | `SCN-EN-LV-007` |
| `UC-EN-008` Regenerative braking torque limit and friction blend | `ECU-EN-REGEN`, `ECU-EN-BTHERM` | `ECU-PT-VCU`, `ECU-CH-ESC`, `ECU-PT-BMS`, `ECU-PT-MCU` | Deceleration demand, SOC and cell temperature inside charge-acceptance envelope | Regen torque clamped by BMS/thermal/stability envelope; friction blend covers shortfall with E2E-protected commands | `SCN-EN-REG-008` |
| `UC-EN-009` Staged load shedding and parked quiescent-current control | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-EN-SOLAR` | `ECU-SY-SAFE`, `ZCU-*`, `ECU-EN-DCDC` | IG_OFF, predicted low-voltage startability margin below threshold *(illustrative)* | Comfort eFuse channels shed in stages while `PWR-LV-CRITICAL` retained; OTA and EVSE sessions deferred | `SCN-EN-PWR-009` |
| `UC-EN-010` Cabin versus battery thermal conflict arbitration | `ECU-EN-TSUP`, `ECU-EN-HEAT`, `ECU-EN-CTHERM`, `ECU-EN-COOLP`, `ECU-EN-BTHERM` | `ECU-BD-CLIM-Z`, `ECU-PT-BMS` | Simultaneous battery fast-charge cooling and cabin heating demand | Deterministic priority battery > HV power electronics > cabin > solar; transparent driver notification of derate | `SCN-EN-THM-010` |
| `UC-EN-011` Battery thermal-runaway precursor mitigation | `ECU-EN-BTHERM`, `ECU-EN-TSUP`, `ECU-EN-COOLP` | `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-SY-SAFE` | Cell temperature or rise-rate exceeds precursor threshold *(illustrative)* | Maximum coolant flow, charge/discharge derate, occupant warning, hard-wired HV shutdown on escalation | `SCN-EN-TRM-011` |
| `UC-EN-012` Solar roof trickle support and overcharge prevention | `ECU-EN-SOLAR`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | `ECU-EN-PWR`, `ECU-EN-DCDC` | PV irradiance available, 12 V SOC below ceiling *(illustrative)* | MPPT feed into 12 V bus with reverse-blocking and no overcharge of LV battery | `SCN-EN-SOL-012` |

---

## 3. Mandatory requirement catalogue (all 8 types)

All rows cite canonical D6 IDs. Verification methods map directly to `ATP-EN-*`, `STP-EN-*`, `ITP-EN-*` and `UTP-EN-*` artefacts in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-FUN-001` | SYS.1 / SWE.1 | The vehicle shall supervise CP duty cycle and PP resistance before closing HV contactors and enabling AC or DC power transfer, according to IEC 61851-1 pilot signalling referenced by IEC 62196-2/-3. | Prevent energising an unlatched or incompatible connector | ASIL-D *(illustrative)* / P0 | [IEC 62196-2](https://standards.iteh.ai/catalog/standards/clc/176b8e18-6a02-49a4-891f-4bdb6a478205/en-iec-62196-2-2022) accessed 2026-12-26; `ECU-EN-CCM`, `ECU-EN-OBC` | HIL pilot sweep (`STP-EN-SYS2`) + unit boundary test (`UTP-EN-SWE3`) | `SCN-EN-AC-001`, `SCN-EN-DC-002` |
| `REQ-EN-FUN-002` | SYS.1 / SWE.1 | The vehicle shall execute ISO 15118-20 conductive and bidirectional energy transfer sequences, including `AC_BPT` and `DC_BPT`, using EXI-encoded messages over V2GTP/IPv6. | Standardised bidirectional session and billing interoperability | ASIL-B *(illustrative)* / P1 | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26; `ECU-EN-ISO15118`, `ECU-EN-V2L` | Protocol conformance simulation (`STP-EN-SYS2`) | `SCN-EN-PNC-003`, `SCN-EN-BPT-004` |
| `REQ-EN-FUN-003` | SYS.2 / SWE.1 | `ECU-EN-TSUP` shall arbitrate competing battery, HV power electronics, cabin and solar thermal demands with deterministic priority and issue derate ceilings to `ECU-PT-BMS`, `ECU-EN-OBC`, `ECU-EN-V2L` and `ECU-EN-REGEN`. | Avoid unstable concurrent loop control | ASIL-B *(illustrative)* / P1 | [D6 baseline](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md); `ECU-EN-TSUP`, `ECU-EN-BTHERM` | SIL arbitration matrix (`ITP-EN-SWE2`) | `SCN-EN-THM-010`, `SCN-EN-TRM-011` |
| `REQ-EN-FUN-004` | SYS.2 / SWE.1 | `ECU-EN-PWR` shall implement power-mode state transitions `OFF`..`ACTIVE`, stay-alive timers and staged eFuse load shedding while preserving `PWR-LV-CRITICAL`. | Guarantee startability and crash/egress power availability | ASIL-B *(illustrative)* / P1 | [D6 baseline](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md); `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | HIL wake/sleep and shedding sequence (`STP-EN-SYS2`) | `SCN-EN-PWR-009` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PER-001` | SYS.2 / HWE | HVIL and isolation fault detection plus contactor-open command shall complete within the allocated FTTI of < 20 ms *(illustrative)* without Ethernet dependency. | G1 hard real-time local safety loop | ASIL-D *(illustrative)* / P0 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) G1; `ECU-EN-OBC`, `ECU-EN-V2L`, `ECU-PT-HV-JB` | HIL fault-injection timing measurement (`STP-EN-SYS2`) | `SCN-EN-TRM-011` |
| `REQ-EN-PER-002` | SWE.1 / SWE.2 | Power-stage current control and regen torque-limit runnables shall execute at 1 ms *(illustrative)* with WCET <= 400 us *(illustrative)* on the dedicated core. | Deterministic converter and torque envelope control | ASIL-D *(illustrative)* / P0 | `ECU-EN-OBC`, `ECU-EN-DCDC`, `ECU-EN-REGEN` | WCET measurement and scheduling trace (`ITP-EN-SWE2`) | `SCN-EN-AC-001`, `SCN-EN-REG-008` |
| `REQ-EN-PER-003` | SYS.2 / SWE.1 | ISO 15118-20 EVCC↔SECC supportedAppProtocol negotiation and mandatory TLS 1.3 mutual handshake shall complete within 5 s *(illustrative)* after CP validity, with session-renegotiation bounded to 2 s *(illustrative)*; ISO 15118-2 sessions shall use TLS 1.2 and shall never be negotiated into TLS 1.3. | User-visible charging start latency and TLS-profile interoperability | QM / ASIL-B *(illustrative)* / P2 | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26; [ISO 15118-20 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) accessed 2026-12-26; `ECU-EN-ISO15118` | EVCC/SECC simulator timing and TLS-downgrade negative test (`STP-EN-SYS2`) | `SCN-EN-PNC-003` |
| `REQ-EN-PER-004` | SYS.2 / HWE | Parked quiescent current per D6 control ECU shall stay below 0.1 W *(assumption)* equivalent LV draw, and `ECU-EN-PWR` wake-on-wake-reason latency shall be < 100 ms *(illustrative)*. | Meet OEM parked-drain budget | QM / ASIL-B *(illustrative)* / P2 | [D6 baseline](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md); `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | Sleep/wake current bench measurement (`STP-EN-HWE`) | `SCN-EN-PWR-009` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent unintended HV contactor closure or sustained HV output when HVIL is open, isolation resistance falls below the class-B2 minimum (>= 100 Ohm/V DC, >= 500 Ohm/V AC, 500 Ohm/V combined AC/DC unless additional AC protection is provided per ISO 6469-3 / UN R100) or a thermal-runaway precursor is latched; unmated connectors shall de-energize live parts below 30 V AC / 60 V DC or <= 0.2 J; safe state = gate-driver disable and independent hard-wired HV shutdown request via `ECU-SY-SAFE`, never gated on `ECU-EN-ISO15118` HPC availability. | HARA: electric shock and thermal hazard | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) accessed 2026-12-26; [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) accessed 2026-12-26; [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) accessed 2026-12-26; `ECU-EN-OBC`, `ECU-EN-CCM`, `ECU-EN-V2L`, `ECU-EN-BTHERM` | FTA/FFI analysis + HIL dual-fault injection and isolation-resistance measurement (`ATP-EN-SYS1`, `STP-EN-SYS2`) | `SCN-EN-TRM-011`, `SCN-EN-AC-001` |
| `REQ-EN-SAF-002` | SYS.2 / SWE.1 | `ECU-EN-REGEN` shall clamp regen torque request to min(BMS charge acceptance, cell-temperature derate, ESC stability limit) with E2E-protected CAN FD transmission and local zero-torque fallback on E2E loss. | Prevent loss of vehicle stability or cell overcharge during recuperation | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) accessed 2026-12-26; `ECU-EN-REGEN`, `ECU-PT-VCU`, `ECU-CH-ESC` | HIL envelope violation + E2E corruption (`STP-EN-SYS2`) | `SCN-EN-REG-008` |
| `REQ-EN-SAF-003` | SYS.2 / HWE | `ECU-EN-V2L` shall enforce regional grid-code anti-islanding and reverse-power interlock before and during export, tripping within the certified grid-code limit *(assumption)*; `ECU-EN-WPT` shall enforce metal/foreign-object and living-object detection (MOD/FOD/LOD) with magnetic-field decay before and throughout transfer per SAE J2954 / ISO 5474-4:2025. ISO 15118-20 governs the signalling session, not grid-code or LOD safety limits. | Prevent backfeed to personnel or grid maintenance and unsafe magnetic-field exposure | ASIL-D / ASIL-B *(illustrative)* / P0 | [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408) accessed 2026-12-26; [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) accessed 2026-12-26; [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26; `ECU-EN-V2L`, `ECU-EN-WPT` | Grid-simulator islanding test and WPT MOD/FOD/LOD field-decay bench test (`STP-EN-HWE`) | `SCN-EN-BPT-004`, `SCN-EN-V2L-005`, `SCN-EN-WPT-006` |
| `REQ-EN-SAF-004` | SWE.1 / SWE.3 | `ECU-EN-DCDC` and `ECU-EN-EFUSE` shall retain `PWR-LV-CRITICAL` through 12 V cranking dips and disconnect non-critical channels on short-circuit or overtemperature trip, with dual-inverted safety-enable storage. | Preserve braking, steering and egress loads under LV fault | ASIL-D / ASIL-B *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26; `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | Fault-injection unit test + HIL load-shed check (`UTP-EN-SWE4`, `STP-EN-SYS2`) | `SCN-EN-LV-007`, `SCN-EN-PWR-009` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-SEC-001` | SYS.2 / SWE.1 | `ECU-EN-ISO15118` shall enforce TLS 1.3 with mutual X.509 certificate authentication for all ISO 15118-20 sessions; TLS 1.2 shall be restricted to ISO 15118-2 legacy sessions and ISO 15118-20 shall not be offered over TLS 1.2 or plain TCP. | Mandatory mTLS for V2G and avoidance of downgrade interoperability failures | SEC / ASIL-B *(illustrative)* / P0 | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26; `ECU-EN-ISO15118`, `ECU-SY-PKI` | TLS profile negative test incl. downgrade (`STP-EN-SYS2`) | `SCN-EN-PNC-003`, `SCN-EN-BPT-004` |
| `REQ-EN-SEC-002` | SYS.2 / SWE.2 | Vehicle-certificate private keys and V2G contract certificates shall be stored in `ECU-SY-HSM`; the vehicle **EVCC** shall provide storage space for at least two V2G root CA certificates `[V2G20-1806]` (and should provide one PE private root CA certificate `[V2G20-2355]`), and shall validate SECC certificate chains issued via sub-CA (root CAs do not issue leaf certificates except in PE `[V2G20-867]`). Public SECC storage of >= 2 OEM root CAs `[V2G20-2353]` and private SECC storage of >= 1 OEM or V2G root CA `[V2G20-2354]` are **SECC-side** interoperability requirements to be accounted for in chain design, not vehicle EVCC obligations. | Trust anchor lifecycle and key non-extractability | SEC / P0 | [ISO 15118-20:2022 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) accessed 2026-12-26; `ECU-EN-ISO15118`, `ECU-SY-HSM` | Certificate chain, OCSP/CRL revocation and HSM boundary test (`ITP-EN-SWE2`) | `SCN-EN-PNC-003` |
| `REQ-EN-SEC-003` | SYS.2 / SWE.1 | Safety-relevant CAN FD signals from D6 edge converters shall be SecOC-authenticated and HPC/ZCU Ethernet traffic MACsec-protected; diagnostic security access shall use UDS `0x29` with HSM-backed challenge-response. | Protect command integrity and diagnostic privilege boundaries | SEC / P1 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26; `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-EN-PWR` | Fuzzing and SecOC/MACsec negative test (`ITP-EN-SWE2`) | `SCN-EN-AC-001`, `SCN-EN-PWR-009` |
| `REQ-EN-SEC-004` | SYS.2 / SWE.2 | Authenticated OTA updates of D6 vECUs shall be staged with A/B slots, signature verification, rollback on boot failure and preconditions of PARK, IG_OFF, HV contactors open, SOC >= 30 % *(illustrative)* and 12 V >= 12.4 V *(illustrative)*. | UN R156 SUMS safe-update and rollback requirements | SEC / P1 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 2; `ECU-EN-PWR`, `ECU-EN-ISO15118`, `ECU-EN-TSUP` | OTA campaign fault-injection test (`STP-EN-SYS2`) | `SCN-EN-PWR-009` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DIA-001` | SWE.1 / SWE.3 | Each D6 ECU/vECU shall report latched fault events to Dem with UDS `0x19` ReadDTCInformation, snapshot freeze frame and fault-counter/debounce status. | Field diagnosability and safety-case evidence | QM / ASIL-B *(illustrative)* / P1 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) requirement type 5; all 16 `ECU-EN-*` | UDS `0x19` bench test (`ITP-EN-SWE2`) | `SCN-EN-TRM-011` |
| `REQ-EN-DIA-002` | SWE.1 / SWE.2 | Diagnostic access over DoIP shall expose `0x22` ReadDataByIdentifier for `cp_duty`, `pp_state`, `cell_t_max`, `lv_soc`, `power_mode` and `0x31` RoutineControl for contactor, eFuse and thermal-pump actuation tests. | Workshop test and end-of-line validation | QM / P2 | [D6 baseline](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md); `ECU-EN-CCM`, `ECU-EN-BTHERM`, `ECU-EN-EFUSE` | DoIP DID/RID conformance test (`STP-EN-SYS2`) | `SCN-EN-AC-001`, `SCN-EN-THM-010` |
| `REQ-EN-DIA-003` | SWE.1 / SWE.2 | `ECU-EN-ISO15118` (EVCC) shall log observed EVCC session state, remote SECC identity hash, TLS alert codes and EXI decode errors as diagnostic events without storing certificate private keys or billing secrets. | Interoperability forensics with privacy protection | QM / P2 | [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `ECU-EN-ISO15118` | Negative handshake log review (`ITP-EN-SWE2`) | `SCN-EN-PNC-003` |
| `REQ-EN-DIA-004` | SWE.1 / SWE.3 | `ECU-EN-EFUSE` shall report per-channel current, `trip_flag` and cumulative trip counter, distinguishing overtemperature trip from short-circuit latch-off. | Selective coordination and root-cause isolation | ASIL-B *(illustrative)* / P1 | `ECU-EN-EFUSE`, `ECU-EN-PWR`, `ECU-EN-IBS` | Channel-level injected overcurrent test (`UTP-EN-SWE3`) | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-CFG-001` | DOM / SYS.2 | `VAR-CEV-001` shall enable `ECU-EN-OBC`, `ECU-EN-CCM`, `ECU-EN-ISO15118`, `ECU-EN-BTHERM`, `ECU-EN-DCDC`, `ECU-EN-REGEN` and `ECU-EN-V2L` *(assumption)* and disable `ECU-EN-WPT` by default *(assumption)*. | BEV-specific energy architecture | QM / P1 | [Vehicle variants](../../01b-vehicle-variants/README.md); [D6 baseline](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) | Variant matrix build and HIL smoke test (`STP-EN-SYS2`) | `SCN-EN-DC-002` |
| `REQ-EN-CFG-002` | DOM / SYS.2 | `VAR-PSUV-001` shall enable production-mature V2L AC export (~3.6–3.7 kW class *(assumption)*) with `ECU-EN-V2L`, `ECU-EN-OBC` and `ECU-EN-EFUSE`; bidirectional `DC_BPT`/`AC_BPT` V2G grid export shall be a separate programme-gated option requiring ISO 15118-20 SECC interoperability, certified metering and regional grid-code approval *(assumption)*. | Separate proven V2L feature from ecosystem-gated V2G feature | QM / P1 | [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `ECU-EN-V2L`, `ECU-EN-ISO15118` | Regional grid-code variant and V2L/V2G separation audit (`ATP-EN-DOM`) | `SCN-EN-V2L-005`, `SCN-EN-BPT-004` |
| `REQ-EN-CFG-003` | DOM / SYS.2 | `VAR-CVAN-001` shall enable `ECU-EN-SOLAR`, `ECU-EN-CTHERM` PTC and basic `ECU-EN-HEAT` capability while marking `ECU-EN-CCM` and `ECU-EN-WPT` optional *(assumption)*. | Commercial-van cost and thermal envelope | QM / P2 | [D6 baseline](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md); `ECU-EN-SOLAR`, `ECU-EN-CTHERM` | Config-item checksum and variant test (`STP-EN-SYS2`) | `SCN-EN-SOL-012` |
| `REQ-EN-CFG-004` | SWE.1 / SWE.2 | Variant coding shall be stored as authenticated config items with CRC and monotonic version; an invalid or downgraded calibration shall inhibit HV enable and default thermal loops to safe cooling. | Prevent unsafe calibration mismatch after OTA or service replacement | ASIL-B *(illustrative)* / P0 | `ECU-EN-PWR`, `ECU-EN-TSUP`, `ECU-EN-BTHERM` | Config corruption fault injection (`UTP-EN-SWE4`) | `SCN-EN-THM-010` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IF-001` | SYS.2 / HWE | `ECU-EN-CCM` shall sample CP PWM duty cycle and PP resistance per IEC 61851-1 Annex A / B.2 via IEC 62196-2/-3 pins, and gate HVIL to `ECU-PT-HV-JB`. | Physical connector and pilot standard compliance | ASIL-D *(illustrative)* / P0 | [IEC 62196-3:2022](https://standards.iteh.ai/catalog/standards/iec/86e054c8-de5a-4cb4-a814-907ad14f18cb/iec-62196-3-2022) accessed 2026-12-26; `ECU-EN-CCM` | CP/PP electrical bench and HIL (`STP-EN-HWE`) | `SCN-EN-AC-001`, `SCN-EN-DC-002` |
| `REQ-EN-IF-002` | SYS.2 / SWE.2 | CAN FD signals `cp_duty`, `pp_state`, `lv_bus_v`, `cell_t_max`, `coolant_flow`, `regen_torque_req` and `shed_level` shall carry E2E CRC + sequence counter with timeout supervision *(illustrative)*. | Detect corrupted or stale safety-relevant signals | ASIL-D *(illustrative)* / P0 | `ECU-EN-OBC`, `ECU-EN-REGEN`, `ECU-EN-BTHERM`, `ECU-EN-IBS` | E2E error-injection bus test (`ITP-EN-SWE2`) | `SCN-EN-REG-008`, `SCN-EN-LV-007` |
| `REQ-EN-IF-003` | SYS.2 / SWE.2 | HPC-resident vECUs shall publish SOME/IP services with Service Discovery, gPTP synchronisation and `S2S`/signal-to-service translation at the CAN FD boundary. | Zonal-to-HPC middleware interoperability | ASIL-B *(illustrative)* / P1 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 1; `ECU-EN-PWR`, `ECU-EN-TSUP`, `ECU-EN-ISO15118` | SOME/IP-SD and translator conformance (`ITP-EN-SWE2`) | `SCN-EN-THM-010`, `SCN-EN-PWR-009` |
| `REQ-EN-IF-004` | SYS.2 / SWE.2 | `ECU-EN-ISO15118` shall act as the vehicle **EVCC** (TLS client), exchanging EXI-encoded V2G messages with the external **SECC** over V2GTP/IPv6 with TLS 1.3 for `-20` (TLS 1.2 for legacy `-2`), and map authorised `AC_BPT`/`DC_BPT`/`WPT` energy-transfer schedules to BMS and converter command services; it shall never claim the SECC/station role or enforce G1 HV safety locally. | Standards-compliant EVCC/SECC handshake and placement-gate discipline | QM / ASIL-B *(illustrative)* / P0 | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26; [ISO 15118-20 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) accessed 2026-12-26; `ECU-EN-ISO15118`, `ECU-EN-WPT` | EVCC/SECC interop and role-negative test (`STP-EN-SYS2`) | `SCN-EN-PNC-003`, `SCN-EN-WPT-006` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-ENV-001` | HWE / SYS.2 | Charging and V2L/V2G modes shall satisfy UN R10 conducted and radiated emission and immunity requirements while connected to AC or DC supply networks and while exporting power. | Type-approval EMC for grid-connected operation | QM / P0 | [UN R10](https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf) accessed 2026-12-26; `ECU-EN-OBC`, `ECU-EN-V2L`, `ECU-EN-WPT` | UN R10 EMC chamber test (`STP-EN-HWE`) | `SCN-EN-AC-001`, `SCN-EN-BPT-004` |
| `REQ-EN-ENV-002` | HWE | 12 V-powered D6 control electronics shall withstand ISO 16750-2 transient pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b (load dump) without loss of `PWR-LV-CRITICAL` or uncontrolled reset of HV gate drivers. | Automotive electrical transient robustness | ASIL-B / ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023](https://standards.iteh.ai/catalog/standards/iso/6ba3ffbe-bac2-4715-bdae-3e78e92681e5/iso-16750-2-2023) accessed 2026-12-26; `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | Transient generator bench test (`STP-EN-HWE`) | `SCN-EN-LV-007` |
| `REQ-EN-ENV-003` | HWE / SYS.2 | Converters and thermal actuators shall derate linearly on coolant temperature above the calibrated ceiling *(illustrative)* and trip at overtemperature cut-off *(illustrative)*, with coolant-flow plausibility checked by `ECU-EN-COOLP`. | Prevent semiconductor and cell overheating | ASIL-B / ASIL-D *(illustrative)* / P1 | [D6 baseline](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md); `ECU-EN-OBC`, `ECU-EN-BTHERM`, `ECU-EN-COOLP`, `ECU-EN-CTHERM` | Thermal chamber and coolant-loss HIL (`STP-EN-HWE`) | `SCN-EN-THM-010`, `SCN-EN-TRM-011` |
| `REQ-EN-ENV-004` | HWE | D6 hardware shall meet ISO 16750-4 climatic loads for its mounting location (zone, underbody, charge port) including low/high temperature storage and thermal shock *(assumption)*. | Environmental qualification by installation site | QM / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `ECU-EN-CCM`, `ECU-EN-SOLAR`, `ECU-EN-EFUSE` | Climatic chamber qualification (`STP-EN-HWE`) | `SCN-EN-AC-001`, `SCN-EN-SOL-012` |

---

## 4. V-Model level chain and paired test artefacts

Development artefacts (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) are paired 1:1 with test artefacts (`ATP`, `STP`, `ITP`, `UTP`) under the Spec Kit + `spec-kit-v-model` ID schema. Each row carries `**Status**: Approved` at its exit gate; `Implements`-directive checks enforce that no requirement is implemented without a paired test and vice versa.

| Level | Dev artefact / Spec Kit ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-DOM-001`, `HAZ-EN-001` | Vehicle energy/charging/thermal policy, regulatory envelope (UN R10, ISO 15118-20), variant applicability `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-EN-DOM-001` | Vehicle-level acceptance on public charging, V2L export, parked drain, EMC compliance | All 16 `ECU-EN-*` | G0→G1 |
| `SYS.1` | `REQ-EN-SYS1-001` | Customer-visible functions (`UC-EN-001..012`), Safety Goals (HV unintended energisation, regen envelope, thermal runaway), FTTI *(illustrative)* | `ATP-EN-SYS1-001` | Vehicle HARA/SOTIF acceptance, safety-goal verification, driver notification checks | `ECU-EN-OBC`, `ECU-EN-CCM`, `ECU-EN-REGEN`, `ECU-EN-V2L`, `ECU-EN-BTHERM` | G1 |
| `SYS.2` | `SYS-EN-001`, `HAZ-EN-002` | ECU allocation to EDGE/ZCU/HPC, TSR, FTTI budgets, G1–G4 redundancy, E2E and network topology | `STP-EN-SYS2-001` | HIL system test: pilot faults, isolation trip, thermal conflict, load shedding, E2E loss, OTA precondition | All 16 `ECU-EN-*` | G2 |
| `HWE` | `ARCH-EN-HW-001` | CP/PP analog front end, HVIL loop, contactor drivers, SiC/isolated power stage, eFuse channels, current/thermal sensing, ISO 16750-2/-4 and UN R10 margins | `STP-EN-HWE-001` | Electrical bench, EMC chamber, transient pulse, thermal chamber, isolation measurement | `ECU-EN-OBC`, `ECU-EN-DCDC`, `ECU-EN-CCM`, `ECU-EN-EFUSE`, `ECU-EN-WPT`, `ECU-EN-V2L`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM`, `ECU-EN-IBS`, `ECU-EN-SOLAR` | G2 |
| `SWE.1` | `REQ-EN-SWE1-001` | SSR for E2E, plausibility/rate limiting, Dem reporting, SecOC/TLS/SecureAccess, config CRC | `STP-EN-SWE1-001` | SIL software-requirement verification with fault injection and diagnostic stimulus | All 16 `ECU-EN-*` | G3 |
| `SWE.2` | `ARCH-EN-SW-001` | AUTOSAR CP/AP layering, SWC partitioning, RTE/VFB ports, runnable scheduling, SOME/IP-SD and signal-to-service translation | `ITP-EN-SWE2-001` | Software-in-the-loop / bus integration: RTE wiring, SOME/IP-SD, SecOC/MACsec, UDS `0x19`/`0x22`/`0x29`/`0x31` | All 16 `ECU-EN-*` | G3 |
| `SWE.3` | `MOD-EN-001` | Runnable and state-machine contracts, internal data structures, debounce filters, safe-state branches, return codes | `UTP-EN-SWE3-001` | Module unit test with boundary values, injected ADC faults, E2E CRC corruption, stubbed Dem | All 16 `ECU-EN-*` | G4 |
| `SWE.4` | `MOD-EN-002` | Static-allocation MISRA C:2025 / CERT C constructs, dual-inverted safety enables, bounded loops, explicit initialisation | `UTP-EN-SWE4-001` | Static analysis, MISRA/CERT compliance, MC/DC structural coverage *(illustrative target)*, memory/stack Worst-Case check | All 16 `ECU-EN-*` | G5 |

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-EN-DOM-001` → `REQ-EN-SYS1-001` → `SYS-EN-001` → `REQ-EN-SWE1-001` → `ARCH-EN-SW-001` → `MOD-EN-001` → `MOD-EN-002` | `book/04-requirements/traceability-matrix.md` (domain D6 rows) | **Status**: Approved |
| `ATP-EN-DOM-001` ↔ `REQ-EN-DOM-001`; `ATP-EN-SYS1-001` ↔ `REQ-EN-SYS1-001`; `STP-EN-SYS2-001` ↔ `SYS-EN-001`; `STP-EN-HWE-001` ↔ `ARCH-EN-HW-001`; `ITP-EN-SWE2-001` ↔ `ARCH-EN-SW-001`; `UTP-EN-SWE3-001` ↔ `MOD-EN-001`; `UTP-EN-SWE4-001` ↔ `MOD-EN-002` | `specs/*/v-model/traceability-matrix.md` (D6 slices) | **Status**: Approved |
| `HAZ-EN-001` (HARA/Safety Goals) → `HAZ-EN-002` (TSR/FSR) → `REQ-EN-SWE1-001` (SSR) → `MOD-EN-001` (safety mechanism) → `MOD-EN-002` (defensive guard) | Safety case D6 FTA/FMEA | **Status**: Approved *(pending OEM HARA calibration)* |

### 4.2 `Implements` directives and paired gate status

| Development artefact | `Implements` directive (explicit requirement IDs) | Paired test artefact | Status gate |
|---|---|---|---|
| `REQ-EN-DOM-001` / `HAZ-EN-001` | `Implements: REQ-EN-CFG-001..003`, `UC-EN-001..012`, variant applicability `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-EN-DOM-001` | `**Status**: Approved` |
| `REQ-EN-SYS1-001` | `Implements: REQ-EN-FUN-001..002`, `REQ-EN-SAF-001..003`, `UC-EN-001..012` | `ATP-EN-SYS1-001` | `**Status**: Approved` |
| `SYS-EN-001` / `HAZ-EN-002` | `Implements: REQ-EN-FUN-003..004`, `REQ-EN-PER-001`, `REQ-EN-PER-003..004`, `REQ-EN-SAF-001..004`, `REQ-EN-SEC-001..004`, `REQ-EN-IF-001..004` | `STP-EN-SYS2-001` | `**Status**: Approved` |
| `ARCH-EN-HW-001` | `Implements: REQ-EN-ENV-001..004`, `REQ-EN-IF-001`, `REQ-EN-SAF-003` | `STP-EN-HWE-001` | `**Status**: Approved` |
| `REQ-EN-SWE1-001` | `Implements: REQ-EN-DIA-001..004`, `REQ-EN-SEC-001`, `REQ-EN-SEC-003`, `REQ-EN-CFG-004` | `STP-EN-SWE1-001` | `**Status**: Approved` |
| `ARCH-EN-SW-001` | `Implements: REQ-EN-PER-002`, `REQ-EN-SEC-002`, `REQ-EN-SEC-004`, `REQ-EN-IF-002..004` | `ITP-EN-SWE2-001` | `**Status**: Approved` |
| `MOD-EN-001` | `Implements: MOD-EN-CCM-PILOT`, `MOD-EN-OBC-CTRL`, `MOD-EN-TSUP-ARB`, `MOD-EN-PWR-MODE`, `MOD-EN-EFUSE-DRV`, `MOD-EN-REG-ENV` | `UTP-EN-SWE3-001` | `**Status**: Approved` |
| `MOD-EN-002` | `Implements: REQ-EN-SAF-001`, `REQ-EN-SAF-004`, `REQ-EN-CFG-004` dual-inverted safety enable and defensive C guards | `UTP-EN-SWE4-001` | `**Status**: Approved` |

---

## 5. Function and module design + working concept

### 5.1 Working concept

The working concept is a three-layer closed loop. **Edge layer (G1):** dedicated converter ECUs (`ECU-EN-OBC`, `ECU-EN-DCDC`, `ECU-EN-WPT`, `ECU-EN-V2L`, `ECU-EN-BTHERM`, `ECU-EN-REGEN`) sample currents, voltages, pilot lines and cell temperatures locally and can disable gate drivers or open contactors without any Ethernet or HPC availability. **Zone layer (G2):** `ECU-EN-CCM`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-EN-HEAT`, `ECU-EN-COOLP`, `ECU-EN-CTHERM` and `ECU-EN-SOLAR` execute regional sensing, actuation and protected power switching. **Central layer (G3/G4):** `ECU-EN-ISO15118`, `ECU-EN-TSUP` and `ECU-EN-PWR` handle external protocol sessions, global thermal arbitration and power-mode/quiescent policy, while `ECU-SY-SAFE`, `ECU-PT-BMS` and `ECU-PT-HV-JB` provide an independent safety supervisor path.

During a DC/AC session, `ECU-EN-ISO15118` acts as the vehicle **EVCC** (TLS client), authenticates the external **SECC** with mutual X.509 and OCSP/CRL revocation, and obtains a signed energy-transfer schedule; `ECU-EN-CCM` validates the connector, PP/CP pilot and HVIL; `ECU-PT-BMS` publishes the allowable charge/discharge envelope; `ECU-EN-TSUP` resolves thermal ceilings; and `ECU-EN-V2L`/`ECU-EN-OBC` enforce the local converter envelope. V2L AC export is production-mature, whereas V2G grid export additionally requires grid-code anti-islanding certification, a certified meter and a compatible ISO 15118-20 SECC *(programme-gated)*; WPT additionally requires SAE J2954 alignment and ISO 5474-4:2025 MOD/FOD/LOD supervision. Any loss of TLS trust, pilot validity, E2E freshness, isolation (100 Ohm/V DC / 500 Ohm/V AC minimum per ISO 6469-3 / UN R100), anti-islanding, field-decay or thermal margin drives the local safe state (gate off, contactors open, warning) and a Dem event — never a software-only request routed through the HPC.

### 5.2 Block architecture (SYS.2 / HWE)

Traces `SYS-EN-001`, `ARCH-EN-HW-001`, `REQ-EN-IF-001..004`, `REQ-EN-SAF-001..004`.

```mermaid
flowchart LR
    subgraph EXT["External Interfaces"]
        EVSE["EVSE AC DC or WPT pad"]
        GRID["AC Load or Grid"]
        PV["Roof PV panel"]
    end
    subgraph EDGE["G1 EDGE-LOCAL Hard Real-Time"]
        OBC["ECU-EN-OBC AC DC PFC"]
        DCDC["ECU-EN-DCDC HV to 12V"]
        V2L["ECU-EN-V2L Bidirectional Inverter"]
        WPT["ECU-EN-WPT Resonant Link and FOD"]
        BTH["ECU-EN-BTHERM Battery Thermal Loop"]
        REG["ECU-EN-REGEN Torque Envelope"]
    end
    subgraph ZONE["G2 ZCU Regional I O"]
        CCM["ECU-EN-CCM CP PP Lock HVIL"]
        IBS["ECU-EN-IBS 12V SOC SOH"]
        EFUSE["ECU-EN-EFUSE Smart Channels"]
        COOLP["ECU-EN-COOLP Pump and Valve"]
        HEAT["ECU-EN-HEAT Heat Pump"]
        CTH["ECU-EN-CTHERM PTC Heater"]
        SOL["ECU-EN-SOLAR MPPT"]
    end
    subgraph HPC["G3 HPC-CENTRAL Virtualised"]
        ISO["ECU-EN-ISO15118 EVCC TLS 1.3"]
        TSUP["ECU-EN-TSUP Loop Arbitration"]
        PWR["ECU-EN-PWR Power Mode Shedding"]
    end
    subgraph SAF["G4 Independent Supervisor"]
        SAFE["ECU-SY-SAFE Hardwired HV Shutdown"]
        BMS["ECU-PT-BMS Cell Envelope"]
        HVJB["ECU-PT-HV-JB Contactors HVIL"]
    end
    EVSE --> CCM
    EVSE --> OBC
    EVSE --> WPT
    V2L --> GRID
    PV --> SOL
    CCM --> HVJB
    HVJB --> OBC
    HVJB --> V2L
    HVJB --> DCDC
    DCDC --> EFUSE
    SOL --> EFUSE
    EFUSE --> IBS
    BTH --> COOLP
    TSUP --> BTH
    TSUP --> HEAT
    TSUP --> CTH
    PWR --> EFUSE
    ISO --> TSUP
    ISO --> PWR
    BMS --> OBC
    BMS --> V2L
    BMS --> REG
    BTH --> SAFE
    HVJB --> SAFE
    SAFE -->|"Hardwired gate off and contactor open"| OBC
    SAFE -->|"Hardwired gate off and contactor open"| V2L
```

### 5.3 Charge-session decision flowchart (FR / ALG)

Traces `REQ-EN-FUN-001`, `REQ-EN-FUN-002`, `REQ-EN-SAF-001`, `REQ-EN-SEC-001`, `REQ-EN-IF-001..004`.

```mermaid
flowchart TD
    A["Connector inserted"] --> B{"PP resistance valid per IEC 61851-1?"}
    B -->|"no"| SAFE["Safe state: HV contactors open and DTC"]
    B -->|"yes"| C["CP duty detection and port lock command"]
    C --> D{"CP duty and lock state valid?"}
    D -->|"no"| SAFE
    D -->|"yes"| E["ISO 15118-20 SDP and supportedAppProtocol exchange"]
    E --> F{"TLS 1.3 mutual auth and certificate revocation OK?"}
    F -->|"no"| G["Abort -20 session or start separate ISO 15118-2 TLS 1.2 session"]
    F -->|"yes"| H["BMS envelope and thermal ceiling arbitration"]
    H --> I{"Envelope positive and HVIL closed?"}
    I -->|"no"| SAFE
    I -->|"yes"| J["Contactors closed and power-stage ramp"]
    J --> K{"E2E valid and isolation and temp within limits?"}
    K -->|"no"| SAFE
    K -->|"yes"| L["Closed-loop current and voltage regulation"]
    L --> M{"Session stop or fault?"}
    M -->|"no"| K
    M -->|"yes"| N["Ramp down, open contactors, log Dem and billing record"]
    N --> O["Return to standby"]
    SAFE --> DEM["Dem_SetEventStatus FAILED and freeze frame"]
    DEM --> O
```

### 5.4 Plug & Charge / BPT interaction sequence (SYS.2 / SWE.2)

Traces `REQ-EN-SEC-001..003`, `REQ-EN-IF-002..004`, `REQ-EN-DIA-001`, `REQ-EN-SAF-001`, `REQ-EN-SAF-003`; includes fault injection and recovery.

```mermaid
sequenceDiagram
    actor DRV as "Driver"
    participant CCM as "ECU-EN-CCM"
    participant ISO as "ECU-EN-ISO15118"
    participant HSM as "ECU-SY-HSM"
    participant BMS as "ECU-PT-BMS"
    participant TSUP as "ECU-EN-TSUP"
    participant V2L as "ECU-EN-V2L"
    participant HVJB as "ECU-PT-HV-JB"
    participant SECC as "External SECC EVSE"
    participant DEM as "Dem and Dcm"
    DRV->>CCM: "Plug connector into charge port"
    CCM->>CCM: "Sample PP and CP duty and close port lock"
    CCM->>HVJB: "HVIL closed and pilot valid"
    ISO->>HSM: "Request vehicle contract certificate and TLS 1.3 client key handle"
    HSM-->>ISO: "Signed certificate chain and key handle"
    ISO->>SECC: "TLS 1.3 ClientHello and mutual certificate exchange"
    SECC-->>ISO: "SECC chain verified and vehicle cert accepted"
    ISO->>BMS: "Query charge and discharge envelope via SOME/IP"
    BMS-->>ISO: "Current voltage SOC and temperature limits"
    ISO->>TSUP: "Request thermal ceiling for BPT"
    TSUP-->>ISO: "Approved export power ceiling"
    ISO->>SECC: "ChargeParameterDiscovery and ScheduleSharing for DC_BPT"
    SECC-->>ISO: "Authorised dynamic control setpoint"
    ISO->>V2L: "DC_BPT dynamic control setpoint with E2E"
    V2L->>HVJB: "Gate driver enable request after local plausibility"
    HVJB->>V2L: "Contactors closed and isolation OK"
    Note over ISO,HVJB: "Fault injection: SECC certificate revoked or anti-islanding trip"
    alt "TLS auth failure or anti-islanding trip"
        V2L->>V2L: "Disable gate driver within FTTI"
        V2L->>HVJB: "Hardwired safe-state request"
        ISO->>DEM: "Log session auth or islanding event"
        DEM-->>DRV: "Telltale and charging stop request"
    else "All checks pass"
        V2L->>ISO: "Delivered export power and grid sync status"
        ISO->>DEM: "Session complete and billing record"
    end
```

### 5.5 Power mode and charging state machine (SWE.3)

Traces `REQ-EN-FUN-004`, `REQ-EN-SAF-001`, `REQ-EN-CFG-004`, `REQ-EN-PER-004`.

```mermaid
stateDiagram-v2
    state "OFF Vehicle Asleep" as OFF
    state "STANDBY Stay Alive" as STBY
    state "PRECHARGE Pilot And Auth" as PRE
    state "ACTIVE Transfer" as ACT
    state "DERATE Thermal Or LV Limit" as DER
    state "SAFE_STATE HV Shutdown" as SAFE
    state "SERVICE Diagnostic" as DIAG
    [*] --> OFF
    OFF --> STBY : "Wake reason valid and 12V above threshold"
    STBY --> PRE : "Connector valid and PP CP OK"
    PRE --> ACT : "TLS 1.3 auth and HVIL and envelope OK"
    ACT --> DER : "Cell temp or coolant or 12V limit exceeded"
    DER --> ACT : "Thermal margin recovered and E2E valid"
    ACT --> STBY : "Session complete and contactors open"
    PRE --> SAFE : "Pilot lost or auth failed"
    ACT --> SAFE : "HVIL open or isolation or FOD or E2E fault"
    DER --> SAFE : "Precursor threshold latched"
    SAFE --> STBY : "Fault cleared and service reset"
    STBY --> DIAG : "UDS 0x29 unlocked diagnostic session"
    DIAG --> STBY : "Diagnostic session closed"
    SAFE --> [*] : "Vehicle off and DTC latched"
```

### 5.6 Thermal arbitration decision flowchart (FR / ALG)

Traces `REQ-EN-FUN-003`, `REQ-EN-SAF-004`, `REQ-EN-ENV-003`, `REQ-EN-DIA-002`.

```mermaid
flowchart TD
    A["Heat and cool requests from BMS cabin inverter solar"] --> B{"Battery thermal-runaway precursor?"}
    B -->|"yes"| C["Maximum coolant flow and charge discharge derate"]
    C --> D["Warn occupant and request hardwired HV shutdown"]
    B -->|"no"| E["Apply priority: battery then HV power electronics then cabin then solar"]
    E --> F{"Coolant pump and valve feedback plausible?"}
    F -->|"no"| G["Flag ECU-EN-COOLP DTC and reduce converter power"]
    F -->|"yes"| H["Resolve heat pump versus PTC versus coolant loop mode"]
    H --> I{"Thermal demand exceeds shared loop capacity?"}
    I -->|"yes"| J["Issue derate ceilings to BMS OBC V2L REGEN and notify driver"]
    I -->|"no"| K["Dispatch pump rpm valve position comp rpm and PTC duty"]
    G --> L["Dem event and freeze frame"]
    D --> L
    J --> K
    K --> M["Verify cell_t_max coolant_flow and cabin_t convergence"]
    M --> A
```

### 5.7 Thermal loop interaction sequence (SYS.2 / SWE.2)

Traces `REQ-EN-FUN-003`, `REQ-EN-IF-002`, `REQ-EN-IF-003`, `REQ-EN-DIA-001`.

```mermaid
sequenceDiagram
    participant BMS as "ECU-PT-BMS"
    participant CLIM as "ECU-BD-CLIM-Z"
    participant TSUP as "ECU-EN-TSUP"
    participant BTH as "ECU-EN-BTHERM"
    participant CP as "ECU-EN-COOLP"
    participant HEAT as "ECU-EN-HEAT"
    participant CTH as "ECU-EN-CTHERM"
    participant DEM as "Dem and Dcm"
    BMS->>TSUP: "cell_t_max and max charge current request"
    CLIM->>TSUP: "Cabin heating and cooling setpoint"
    TSUP->>TSUP: "Arbitrate shared loop priority and capacity"
    TSUP->>BTH: "Target coolant inlet temperature"
    TSUP->>CP: "Pump rpm and three-way valve position"
    TSUP->>HEAT: "Heat pump mode and compressor rpm"
    TSUP->>CTH: "PTC duty ceiling"
    CP-->>BTH: "Measured coolant_flow with E2E"
    BTH-->>TSUP: "Thermal precursor status and actual cell_t_max"
    Note over BMS,CTH: "Fault injection: coolant pump stall during fast charge"
    alt "coolant_flow below plausibility floor"
        CP->>DEM: "Dem_SetEventStatus FAILED for pump stall"
        BTH->>TSUP: "Precursor or overtemperature flag"
        TSUP->>BMS: "Derate charge current ceiling"
        TSUP->>CP: "Command redundant pump or fail-safe cooling"
    else "Flow plausible"
        TSUP->>BMS: "Confirmed charge current ceiling"
    end
```

### 5.8 Thermal loop operating state machine (SWE.3)

Traces `REQ-EN-FUN-003`, `REQ-EN-ENV-003`, `REQ-EN-DIA-001`.

```mermaid
stateDiagram-v2
    state "Loop Idle" as IDLE
    state "Battery Cooling Priority" as BAT
    state "Cabin Heating Priority" as CAB
    state "Combined Heat Pump" as COMB
    state "Thermal Derate" as DER
    state "Runaway Mitigation" as RUN
    [*] --> IDLE
    IDLE --> BAT : "cell_t_max above cooling threshold"
    IDLE --> CAB : "cabin setpoint deficit"
    BAT --> COMB : "Cabin demand and loop capacity available"
    CAB --> COMB : "Battery demand and loop capacity available"
    COMB --> DER : "Shared capacity exceeded"
    BAT --> RUN : "Cell temperature rise-rate precursor"
    DER --> RUN : "Precursor escalation"
    RUN --> IDLE : "Contactors open and cell temperature stabilised"
    DER --> BAT : "Demand within capacity again"
    COMB --> IDLE : "All setpoints satisfied"
```

### 5.9 Module and code-level design (SWE.3 / SWE.4)

| Module (`MOD-EN-*`) | Owner canonical ID | Ports and runnable | Internal data structures | Error handling and return codes |
|---|---|---|---|---|
| `MOD-EN-CCM-PILOT` | `ECU-EN-CCM` | `Rte_Read_PP_Resistance`, `Rte_Read_CP_Duty`, `Rte_Write_HVIL_Gate` @ 10 ms *(illustrative)* | Debounce counters, duty/PP lookup table (`const`), latch flags | `EN_OK`, `EN_E_PILOT_RANGE`, `EN_E_E2E`, `EN_E_DEBOUNCE`; Dem event on 3 consecutive invalid cycles *(illustrative)* |
| `MOD-EN-OBC-CTRL` | `ECU-EN-OBC` | `Rte_Read_AC_RMS_I`, `Rte_Read_BMS_Limit`, `Rte_Write_Gate_Enable` @ 1 ms *(illustrative)* | PI state, dual-inverted `enable_a`/`enable_b`, E2E CRC/counter cache | `EN_E_ISO`, `EN_E_OVERTEMP`, `EN_E_PFC`; forces gate-off on any error |
| `MOD-EN-TSUP-ARB` | `ECU-EN-TSUP` | SOME/IP `ThermalDemand` service, CAN FD `cell_t_max`/`coolant_flow`, `Rte_Write_DerateCeiling` @ 20 ms *(illustrative)* | Priority table, capacity matrix, hysteresis timers | `EN_E_SENSOR_PLAUS`, `EN_E_CAPACITY`, `EN_E_CONFIG_CRC`; safe cooling fallback |
| `MOD-EN-PWR-MODE` | `ECU-EN-PWR` | SOME/IP `PowerMode` service, `Rte_Write_ShedLevel`, `Rte_Read_LvSoc` @ 100 ms *(illustrative)* | State enum, stay-alive timer, channel bitmask | `EN_E_LOW_V`, `EN_E_SHED_FAIL`, `EN_E_AUTH`; preserves critical rail |
| `MOD-EN-EFUSE-DRV` | `ECU-EN-EFUSE` | Local SPI switch array, `Rte_Read_EfuseI`, `Rte_Write_TripFlag` @ 5 ms *(illustrative)* | Per-channel current accumulator, trip counter, thermal estimate | `EN_E_SHORT`, `EN_E_OVERTEMP`, `EN_E_SPI`; selective channel latch-off |
| `MOD-EN-REG-ENV` | `ECU-EN-REGEN` | `Rte_Read_BmsChargeLimit`, `Rte_Read_EscStability`, `Rte_Write_RegenTorqueReq` @ 10 ms *(illustrative)* | Min-envelope selector, rate limiter, E2E P00/CRC context | `EN_E_E2E`, `EN_E_TIMEOUT`, `EN_E_ENVELOPE`; zero-torque safe request |

SWE.4 code-level pattern for ASIL-D gate enable (`MOD-EN-OBC-CTRL`, `MOD-EN-EFUSE-DRV`), MISRA C:2025 / CERT C compliant, static allocation, dual-inverted storage, E2E guard and Dem reporting:

```c
/* SWE.4: MOD-EN-OBC-CTRL safety enable guard (illustrative skeleton) */
#include "En_ObcTypes.h"
#include "Dem.h"
#include "E2E_P01.h"

static uint16 obc_enable_a;            /* 0x5A5AU = enabled */
static uint16 obc_enable_b;            /* 0xA5A5U = enabled (dual-inverted) */
static uint32 obc_fault_latch;

Std_ReturnType En_Obc_EnableGate(const uint8 *p_payload, uint16 payload_len,
                                 uint16 bms_limit_raw, uint16 coolant_temp_raw)
{
    E2E_P01CheckStatusType e2e_st;
    Std_ReturnType ret = E_NOT_OK;

    obc_enable_a = 0U;
    obc_enable_b = 0xFFFFU;            /* default safe: gate disabled */
    if ((p_payload == NULL_PTR) || (payload_len != EN_OBC_PAYLOAD_LEN)) {
        obc_fault_latch |= EN_OBC_F_E2E;
        (void)Dem_SetEventStatus(EN_DTC_OBC_E2E, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    (void)E2E_P01Check(&En_Obc_E2EConfig, p_payload, &e2e_st);
    if ((e2e_st.State != E2E_P01STATUS_OK) || (bms_limit_raw == 0U) ||
        (coolant_temp_raw > EN_OBC_TEMP_CEILING_RAW)) { /* (illustrative) */
        obc_fault_latch |= EN_OBC_F_ENVELOPE;
        (void)Dem_SetEventStatus(EN_DTC_OBC_ENVELOPE, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    obc_fault_latch = 0U;
    obc_enable_a = 0x5A5AU;            /* dual-inverted safety storage */
    obc_enable_b = (uint16)(~obc_enable_a);
    ret = E_OK;
    return ret;
}
```

---

## 6. Complete 16-row per-canonical-ID derivation table

DTC identifiers are domain-level *(illustrative)* placeholders to be mapped to OEM/UDS numeric DTCs during `SYS.2`; ASIL and FTTI values are *(illustrative pending OEM HARA)*; SoC classes follow the catalogue *(illustrative selection)*.

| Canonical ID | Role | Host | SoC class | Stack | SWCs | Safety | Gate G1–G5 | Signals / services | Failure modes / DTC |
|---|---|---|---|---|---|---|---|---|---|
| `ECU-EN-OBC` | Onboard charger: AC-to-DC rectification, PFC, pilot supervision | `EDGE-LOCAL` | MCU + SiC power stage *(illustrative)* | CAN FD, ISO 15118-2/-20, SecOC, UDS | `SWC-EN-OBC-PFC`, `SWC-EN-OBC-PILOT`, `SWC-EN-OBC-CTRL`, `SWC-EN-OBC-DIAG` | ASIL-D, FTTI < 20 ms *(illustrative)* | G1, G5 optional *(assumption)* | `cp_duty`, `ac_rms_i`, `hv_dc_v`, `obc_temp`, `obc_enable` | Pilot loss, PFC overcurrent, isolation fault, coolant overtemperature / `DTC-EN-OBC-01..04` *(illustrative)* |
| `ECU-EN-DCDC` | HV-to-LV converter and 12 V bus regulation | `EDGE-LOCAL` | MCU + isolated power stage *(illustrative)* | CAN FD, E2E, UDS | `SWC-EN-DCDC-REG`, `SWC-EN-DCDC-LIM`, `SWC-EN-DCDC-PROT`, `SWC-EN-DCDC-DIAG` | ASIL-D, FTTI < 20 ms *(illustrative)* | G1 | `lv_bus_v`, `dcdc_i`, `dcdc_mode`, `lv_critical_ok` | 12 V collapse, short-circuit, isolated-stage fault, load-dump reset / `DTC-EN-DCDC-01..04` *(illustrative)* |
| `ECU-EN-REGEN` | Regen torque limit and friction-blend arbitration | `EDGE-LOCAL` / `ECU-PT-VCU` | AURIX TC3x class *(illustrative)* | CAN FD, E2E, UDS | `SWC-EN-REG-ENV`, `SWC-EN-REG-BLEND`, `SWC-EN-REG-E2E`, `SWC-EN-REG-DIAG` | ASIL-D, FTTI < 20 ms *(illustrative)* | G1 + G4 *(shared with ESC/VCU)* | `regen_torque_req`, `brake_blend`, `soc_limit`, `esc_stab_limit` | E2E loss, stale BMS limit, envelope violation, negative torque overshoot / `DTC-EN-REG-01..04` *(illustrative)* |
| `ECU-EN-WPT` | Wireless alignment, resonant transfer, MOD/FOD/LOD *(optional, low-volume)* | `EDGE-LOCAL` | MCU + resonant inverter *(illustrative)* | CAN FD, ISO 15118-20 WPT session, SAE J2954_202408 / ISO 5474-4:2025 alignment and safety | `SWC-EN-WPT-ALIGN`, `SWC-EN-WPT-FOD`, `SWC-EN-WPT-INV`, `SWC-EN-WPT-DIAG` | ASIL-B/D *(illustrative)*, FTTI < 20 ms *(illustrative)* | G1 | `wpt_align`, `fod_alarm`, `lod_alarm`, `coil_temp`, `wpt_transfer_kw` | Misalignment, metal/foreign/living object, coil overtemperature, resonant detune / `DTC-EN-WPT-01..04` *(illustrative)* |
| `ECU-EN-SOLAR` | Roof photovoltaic MPPT and 12 V trickle feed | `ZCU-FL` | MPPT MCU *(illustrative)* | LIN / CAN FD | `SWC-EN-SOL-MPPT`, `SWC-EN-SOL-LIM`, `SWC-EN-SOL-GATE`, `SWC-EN-SOL-DIAG` | QM *(illustrative)* | G2 | `solar_v`, `solar_i`, `mppt_point`, `solar_enable` | Reverse current, PV overvoltage, panel overtemperature, MPPT stall / `DTC-EN-SOL-01..03` *(illustrative)* |
| `ECU-EN-CCM` | Charge-port CP/PP sensing, lock, drain, HVIL gate | `ZCU-RR` | S32K3 class *(illustrative)* | CAN FD, ISO 15118, SecOC, UDS | `SWC-EN-CCM-PILOT`, `SWC-EN-CCM-LOCK`, `SWC-EN-CCM-TEMP`, `SWC-EN-CCM-HVIL` | ASIL-D, FTTI < 20 ms *(illustrative)* | G2 + G4 *(hard-wired HVIL)* | `pp_state`, `cp_state`, `port_temp`, `lock_state`, `hvil_ok` | CP duty out of range, PP invalid, lock jam, port water/overtemp / `DTC-EN-CCM-01..05` *(illustrative)* |
| `ECU-EN-HEAT` | Refrigerant compressor and expansion valves, heat-pump mode | `ZCU-FR` | S32K3 + inverter drive *(illustrative)* | CAN FD, LIN | `SWC-EN-HEAT-COMP`, `SWC-EN-HEAT-VALVE`, `SWC-EN-HEAT-MODE`, `SWC-EN-HEAT-DIAG` | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* | G2 | `comp_rpm`, `evap_temp`, `hp_mode`, `refrig_p` | Compressor overcurrent, refrigerant pressure fault, evaporator icing, inverter thermal / `DTC-EN-HEAT-01..04` *(illustrative)* |
| `ECU-EN-BTHERM` | Battery coolant loop and thermal-runaway mitigation | `EDGE-LOCAL` | S32K3 class *(illustrative)* | CAN FD, E2E, UDS | `SWC-EN-BTH-PRECURSOR`, `SWC-EN-BTH-LOOP`, `SWC-EN-BTH-DERATE`, `SWC-EN-BTH-DIAG` | ASIL-D, FTTI < 20 ms *(illustrative)* | G1 + G4 | `cell_t_max`, `coolant_in_t`, `coolant_flow`, `tr_precursor` | Cell overtemperature, high rise rate, coolant leak/flow loss, sensor plausibility / `DTC-EN-BTH-01..04` *(illustrative)* |
| `ECU-EN-CTHERM` | Cabin PTC auxiliary heating and coolant heater stages | `ZCU-FL` | S32K3 + PTC driver *(illustrative)* | LIN, CAN FD | `SWC-EN-CTH-PTC`, `SWC-EN-CTH-CEIL`, `SWC-EN-CTH-SAFE`, `SWC-EN-CTH-DIAG` | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* | G2 | `ptc_i`, `cabin_t`, `ptc_duty`, `ptc_cutout` | PTC overtemperature, overcurrent, stuck relay, heater cut-out / `DTC-EN-CTH-01..04` *(illustrative)* |
| `ECU-EN-PWR` | Power-mode vECU and quiescent/load-shedding manager | `HPC-CENTRAL` | S32G / HPC partition *(illustrative)* | SOME/IP, CAN FD, UDS | `SWC-EN-PWR-MODE`, `SWC-EN-PWR-SHED`, `SWC-EN-PWR-WAKE`, `SWC-EN-PWR-DIAG` | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* | G3 + G4 | `power_mode`, `wake_reason`, `shed_level`, `stay_alive` | Stay-alive expiry, spurious wake, shed command loss, config CRC fault / `DTC-EN-PWR-01..04` *(illustrative)* |
| `ECU-EN-V2L` | V2L/V2G bidirectional inverter, grid-code anti-islanding, reverse interlock *(V2L production; V2G programme-gated)* | `EDGE-LOCAL` | MCU + bidirectional inverter *(illustrative)* | CAN FD, ISO 15118-20, E2E | `SWC-EN-V2L-INV`, `SWC-EN-V2L-SYNC`, `SWC-EN-V2L-ISLAND`, `SWC-EN-V2L-DIAG` | ASIL-D, FTTI < 20 ms *(illustrative)* | G1 + G4 | `export_kw`, `grid_sync`, `anti_island`, `bpt_setpoint` | Islanding failure, grid desync, reverse-power interlock violation, inverter overcurrent / `DTC-EN-V2L-01..05` *(illustrative)* |
| `ECU-EN-IBS` | 12 V intelligent battery sensor: SOC/SOH, startability | `ZCU-RR` | Sensor MCU *(illustrative)* | LIN, CAN FD | `SWC-EN-IBS-INT`, `SWC-EN-IBS-SOC`, `SWC-EN-IBS-START`, `SWC-EN-IBS-DIAG` | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* | G2 | `lv_soc`, `lv_i`, `lv_temp`, `startability_ok` | Current-integrator drift, shunt fault, low-voltage prediction error, LIN timeout / `DTC-EN-IBS-01..04` *(illustrative)* |
| `ECU-EN-EFUSE` | Per-zone smart power distribution and channel trip control | `ZCU-FL/FR/RL/RR` | S32K3 + smart switches *(illustrative)* | CAN FD, local SPI | `SWC-EN-EFUSE-CH`, `SWC-EN-EFUSE-LIM`, `SWC-EN-EFUSE-COORD`, `SWC-EN-EFUSE-DIAG` | ASIL-B *(illustrative)*, FTTI < 20 ms *(illustrative)* | G2 | `efuse_i`, `trip_flag`, `ch_state`, `trip_counter` | Overcurrent latch-off, channel overtemperature, SPI comms loss, stuck-on switch / `DTC-EN-EFUSE-01..04` *(illustrative)* |
| `ECU-EN-COOLP` | Coolant pump speed, three-way valve, flow estimation | `ZCU-FR / ZCU-RR` | S32K3 *(illustrative)* | LIN / PWM, CAN FD | `SWC-EN-COOLP-PWM`, `SWC-EN-COOLP-VALVE`, `SWC-EN-COOLP-FLOW`, `SWC-EN-COOLP-DIAG` | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* | G2 | `pump_rpm`, `valve_pos`, `coolant_flow`, `pump_stall` | Pump stall, valve end-stop fault, flow-sensor plausibility, PWM driver fault / `DTC-EN-COOLP-01..04` *(illustrative)* |
| `ECU-EN-ISO15118` | Vehicle EVCC (TLS client) ISO 15118-20 vECU: EXI, Plug & Charge, billing; external SECC is off-board | `HPC-CENTRAL` | HPC partition *(illustrative)* | TLS 1.3 for `-20` (TLS 1.2 for `-2`), SOME/IP, V2GTP/IPv6 | `SWC-EN-ISO-EXI`, `SWC-EN-ISO-TLS`, `SWC-EN-ISO-PNC`, `SWC-EN-ISO-SESSION` | ASIL-B *(illustrative)*; energy safety enforced at G1/G4, never by EVCC | G3 | `evcc_state`, `pnc_cert`, `session_id`, `bpt_schedule` | TLS downgrade/alert, certificate expiry/revocation, EXI decode failure, SECC timeout / `DTC-EN-ISO-01..05` *(illustrative)* |
| `ECU-EN-TSUP` | Thermal supervisor and cross-loop arbitration vECU | `HPC-CENTRAL` | HPC partition *(illustrative)* | SOME/IP, CAN FD, UDS | `SWC-EN-TSUP-ARB`, `SWC-EN-TSUP-CAP`, `SWC-EN-TSUP-DERATE`, `SWC-EN-TSUP-DIAG` | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* | G3 | `heat_req`, `cool_req`, `loop_priority`, `derate_ceiling` | Conflicting demands, capacity estimate error, sensor plausibility, config CRC / `DTC-EN-TSUP-01..04` *(illustrative)* |

---

## 7. Calibration and open items

1. Vehicle-specific HARA for `ECU-EN-OBC`, `ECU-EN-DCDC`, `ECU-EN-BTHERM`, `ECU-EN-V2L` and `ECU-EN-REGEN`, including FTTI for HVIL and isolation trips *(illustrative today)*.
2. Shared thermal-loop capacity matrix and derate hysteresis for `ECU-EN-TSUP` across `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` *(assumption)*.
3. Grid-code parameter sets per region for `ECU-EN-V2L` and anti-islanding trip times *(assumption)*.
4. eFuse channel list, trip classes, inrush handling and selective coordination with 12 V battery and `ECU-EN-DCDC` *(assumption)*.
5. Mapping from domain placeholder DTCs (`DTC-EN-*`) to OEM numeric UDS DTCs, DID and RID lists.
6. HV electrical-safety thresholds specifiable now from ISO 6469-3:2021 / UN R100 (>= 100 Ohm/V DC, >= 500 Ohm/V AC, <= 0.2 J or < 30 V AC / 60 V DC after unmating) plus DC-link capacitance-driven 5tau precharge time and measurement-uncertainty margin.
7. WPT go/no-go and MOD/FOD/LOD sensor architecture, SAE J2954 power/Z-class, ±75/±100 mm parking tolerance and ISO 5474-4:2025 field-decay shutdown timing; no fixed 50 ms FOD trip is normative *(assumption)*.
8. V2L vs V2G variant gate: separate production V2L (~3.6–3.7 kW AC) from programme-gated V2G requiring grid-code anti-islanding certification, certified metering and ISO 15118-20 SECC interoperability; decide ISO 15118-20/Amd 1:2026 AC DER and MCS scope.

---

## Reality Cross-Check

- **ISO 15118-20:2022 and Amendment 1:2026.** The published standard specifies EVCC/SECC messages for bidirectional power transfer, wireless communication, XML/EXI representation, V2GTP, TLS, TCP and IPv6, plus conductive, WPT and bidirectional service sequences. Amendment 1:2026 adds AC DER service, MCS service and an improved security concept. `ECU-EN-ISO15118` is the vehicle **EVCC** (TLS client) and the SECC is off-board; TLS 1.3 with mutual X.509 is mandatory for every `-20` session while `-2` uses TLS 1.2. The D6 baseline covers `AC_BPT`/`DC_BPT`/WPT and TLS 1.3, but does **not** yet allocate a canonical ID for MCS or AC DER service; this is a documented baseline gap to be resolved in a future catalogue revision *(assumption)*.
- **TLS profile coexistence.** ISO 15118-20 mandates TLS and mutual authentication and forbids offering ISO 15118-20 over TLS 1.2 or plain TCP; ISO 15118-2 deployments commonly use TLS 1.2. Mixed TLS 1.3/ISO 15118-2 combinations are a known interoperability failure class in the field, so `REQ-EN-SEC-001` pins the protocol-to-TLS mapping explicitly rather than relying on library defaults.
- **IEC 62196 / IEC 61851-1 boundary.** IEC 62196-2 and -3 define coupler dimensions and reference IEC 61851-1 Annex A for the control pilot and Clause B.2 for proximity detection. The D6 baseline allocates both to `ECU-EN-CCM`, which is consistent; however, the baseline lists CP/PP supervision on both `ECU-EN-OBC` and `ECU-EN-CCM`, so ownership must be split: `ECU-EN-CCM` owns analog pilot sensing and lock, `ECU-EN-OBC` consumes validated pilot state only.
- **ISO 26262 scope note.** ISO 26262-3:2018 explicitly excludes electric shock, fire, smoke, heat, radiation, toxicity, flammability and energy release hazards unless directly caused by malfunctioning E/E behaviour. HV shock, isolation and thermal-runaway hazards therefore require complementary electrical-safety and thermal standards alongside the ISO 26262 HARA; treating `ECU-EN-ISO15118` (HPC, ASIL-B) as the enforcer of HV safety would contradict G1 placement, so safety enforcement is kept on EDGE-LOCAL controllers and the independent G4 supervisor.
- **UN R10 EMC scope.** UN R10 covers vehicles and electrical/electronic sub-assemblies including conducted and radiated emissions and immunity when connected to AC/DC charging networks, with ongoing work on power export. D6 converter and V2L qualification must therefore test both charging and export modes, not only propulsion mode.
- **ISO 16750 environmental scope.** ISO 16750-2:2023 defines electrical-load tests including transient pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b load dump; ISO 16750-4 defines climatic loads. LV control boards of `ECU-EN-DCDC`, `ECU-EN-EFUSE` and `ECU-EN-IBS` must be qualified for these pulses with `PWR-LV-CRITICAL` retained.
- **ISO 6469-3 / UN R100 HV electrical safety and maturity split.** ISO 6469-3:2021 and UN R100 (2024/1955) fix minimum class-B2 isolation resistance (100 Ohm/V DC, 500 Ohm/V AC) and unmated-connector de-energization (< 30 V AC / 60 V DC or <= 0.2 J), so these thresholds are specifiable now; ISO 15118-20 defines the communications session, not electrical-shock or grid-code protection. V2L (~3.6–3.7 kW AC) is production-mature while V2G grid services remain standards-ready but interoperability-gated (IEA / PNNL), and WPT is standardized (SAE J2954_202408, ISO 5474-4:2025 superseding ISO 19363:2020, IEC 61980) but low-volume *(web-evidence D6 §2.8–2.10)*.
- **Contradictions and calibration ledger.** (1) `ECU-EN-WPT` is listed ASIL-B/D *(illustrative)* without an allocated MOD/FOD/LOD sensor set — needs calibration against SAE J2954 / ISO 5474-4:2025 field-decay requirements; no fixed 50 ms FOD trip is normative. (2) `ECU-EN-EFUSE` is one canonical ID instantiated in four zones; per-instance DTCs and channel maps are unresolved. (3) `ECU-EN-PWR`, `ECU-EN-TSUP` and `ECU-EN-ISO15118` are vECUs on `HPC-CENTRAL`; their ASIL allocation is *(illustrative)* and must not be used to satisfy G1 FTTI. (4) ISO 26262-3:2018 excludes electric shock, fire and thermal hazards unless caused by malfunctioning E/E behaviour, so ISO 6469-3 / UN R100 and thermal-safety standards complement the ISO 26262 HARA.

---
The energy, charging and thermal catalogue (`REQ-EN-FUN-001`, `REQ-EN-SAF-001`, `REQ-EN-SEC-001`) maps to `G4-001`, `G4-002`, `G4-004`, `G4-005`, `G4-006`, `G4-012`, `G4-013`, `G4-018`, `G4-019`, `G4-024`, `G4-030`, `G2-011`, `G2-012` and `G2-013` on estimation drift, runaway detection and containment, Plug & Charge PKI, HV contactor safety and coupled thermal arbitration.

## References

- ISO 15118-20:2022 — Road vehicles — Vehicle to grid communication interface — Part 20: 2nd generation network layer and application layer requirements: https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026 — AC DER service, MCS service, and improved security concept: https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- ISO 15118-20:2022 public copy (USDOT/ANSI permission) — EVCC/SECC TLS [V2G20-1235..1238], root CA requirements [V2G20-2353..2355], WPT and BPT sequences: https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf (accessed 2026-12-26)
- IEC 62196-2:2022 — Plugs, socket-outlets and vehicle connectors for AC conductive charging, CP/PP per IEC 61851-1: https://standards.iteh.ai/catalog/standards/clc/176b8e18-6a02-49a4-891f-4bdb6a478205/en-iec-62196-2-2022 (accessed 2026-12-26)
- IEC 62196-3:2022 — Dimensional compatibility for DC and AC/DC pin and contact-tube vehicle couplers: https://standards.iteh.ai/catalog/standards/iec/86e054c8-de5a-4cb4-a814-907ad14f18cb/iec-62196-3-2022 (accessed 2026-12-26)
- ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase (HARA, Safety Goals): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Product development at the system level (TSR and technical safety concept): https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Product development at the hardware level: https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 10 — Uniform provisions concerning approval of vehicles with regard to electromagnetic compatibility (amendment series): https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf (accessed 2026-12-26)
- UN Regulation No. 10 — Baseline regulation text: https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R010r4e.pdf (accessed 2026-12-26)
- ISO 16750-2:2023 — Road vehicles — Environmental conditions and testing — Part 2: Electrical loads: https://standards.iteh.ai/catalog/standards/iso/6ba3ffbe-bac2-4715-bdae-3e78e92681e5/iso-16750-2-2023 (accessed 2026-12-26)
- ISO 16750-4 — Road vehicles — Environmental conditions and testing — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety (100 Ohm/V DC, 500 Ohm/V AC, de-energization): https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- UN Regulation No. 100 (consolidated EUR-Lex 2024/1955) — Electric power-train safety, Annex 5A isolation measurement: https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583) — EMC including 2–6 GHz and charging-mode grid coupling: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- SAE J2954_202408 — Wireless Power Transfer for Light-Duty Plug-in/Electric Vehicles (WPT1–3, Z-classes, MOD/LOD): https://www.sae.org/standards/content/j2954_202408 (accessed 2026-12-26)
- ISO 5474-4:2025 (replaces ISO 19363:2020) — Functional and safety requirements for magnetic-field WPT: https://www.iso.org/standard/81300.html (accessed 2026-12-26)
- CharIN Implementation Guide for TLS with ISO 15118 (2026-04-18) — ISO 15118-2/TLS 1.2 vs ISO 15118-20/TLS 1.3: https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf (accessed 2026-12-26)
- Production V2L and V2G deployment evidence — OEM V2L documentation: https://www.volkswagen.co.uk/en/electric-and-hybrid/charging-and-range/charging/bidirectional-charging.html (accessed 2026-12-26); IEA Vehicle-to-grid technology: https://www.iea.org/reports/vehicle-to-grid-technology (accessed 2026-12-26); PNNL-36214: https://www.pnnl.gov/main/publications/external/technical_reports/PNNL-36214.pdf (accessed 2026-12-26)
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
