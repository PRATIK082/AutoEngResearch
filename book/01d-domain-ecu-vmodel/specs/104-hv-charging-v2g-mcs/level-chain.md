<!-- **Implements**: DOM-CHG-001, DOM-CHG-002, DOM-CHG-003, DOM-CHG-004, SYS1-CHG-001, SYS1-CHG-002, SYS2-CHG-001, SYS2-CHG-002, SYS2-CHG-003, SYS2-CHG-004, HAZ-CHG-01, HAZ-CHG-12, HWE-CHG-001, HWE-CHG-004, SWE1-CHG-001, SWE1-CHG-003, ARCH-CHG-001, ARCH-CHG-003, MOD-CHG-001, MOD-CHG-008, SWE4-CHG-001, REQ-CHG-FUN-001, REQ-CHG-PER-001, REQ-CHG-SAF-001, REQ-CHG-SEC-001, REQ-CHG-DIA-001, REQ-CHG-CFG-001, REQ-CHG-IF-001, REQ-CHG-ENV-001 -->

# Level Chain - HV Conductive Charging, V2G / DER, MCS and WPT / FOD (DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4)

**Status**: Approved  
**Owner**: HV charging architect with EVCC/security, conductive power hardware, grid interconnection, WPT/FOD, HV safety and diagnostics owners  
**Feature branch**: `research/complete-ecu-vcycle-and-architecture`  
**Canonical anchors**: [153-ID Master Catalogue](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [specification.md](./specification.md), [plan.md](./plan.md), [tasks.md](./tasks.md), [design.md](./design.md), [traceability-matrix.md](./traceability-matrix.md)  
**Level-chain records**: `CH-CHG-001` (Functional / Algorithmic Chain), `CH-CHG-002` (Safety Chain), `CH-CHG-003` (Non-Functional / Interface Chain), `CH-CHG-004` (Hardware and Domain Chain)  
**Normative basis (accessed 2026-12-26)**: ISO 15118-20:2022 + Amd 1:2026, IEC TS 63379:2026, SAE J2954_202408, ISO 5474-4:2025, UN R100 Rev.3, ISO 6469-3:2021, IEEE 1547-2018, UL 2202 Ed.3, ISO 14229-1:2026, AUTOSAR CP R24-11, ISO 26262-9:2018 Table 1, ISO 21448:2022, ISO/SAE 21434:2021, ISO 16750-2:2023, UN R10 07 series. All unsourced ASIL, FTTI, thresholds, currents, voltages and timers are *(illustrative)* or *(assumption)* pending OEM HARA/TARA and calibration sign-off.

---

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `DOM-CHG-001` | DOM | The vehicle shall authorise AC, DC, MCS and WPT energy transfer only through a multi-party enable gate combining EVCC session authority, BMS envelope, physical pilot/coupler/isolation supervision and independent hard-wired shutdown. | Prevent unintended HV energisation, shock and fire across all charging paths. | ASIL-D *(illustrative)* / P0 | `UC-CHG-01`..`UC-CHG-07`, `REQ-CHG-FUN-001`..`007`; [D6 domain](../../domains/06-energy-charging-thermal.md) | Vehicle HIL + `STP-CHG-001`, `ATP-CHG-FUN-001`..`007` | `UC-CHG-01`, `UC-CHG-05`, `UC-CHG-07` |
| `DOM-CHG-002` | DOM | V2G/DER export shall comply with IEEE 1547-2018 interconnection and anti-islanding, and WPT shall comply with ISO 5474-4:2025 / SAE J2954_202408 MOD and LOD with field-decay verification. | Grid-code and EMF-exposure obligations are distinct from conductive AC charging. | ASIL-D *(illustrative)* / P0 | IEEE 1547-2018 [IEEE](https://standards.ieee.org/standard/1547-2018.html); ISO 5474-4:2025 [ISO](https://www.iso.org/standard/81300.html); `REQ-CHG-PER-002`, `REQ-CHG-PER-004` | Certified grid simulator + two-phase LOD bench, `ATP-CHG-PER-002`, `ATP-CHG-PER-004` | `UC-CHG-03`, `UC-CHG-04`, `UC-CHG-08` |
| `DOM-CHG-003` | DOM | HV isolation shall meet **100 Ω/V DC** and **500 Ω/V AC** minimums, accessible live parts shall de-energize below **30 V AC / 60 V DC** or **<= 0.2 J** with touch current **<= 2 mA AC / <= 10 mA DC**, and MCS coupler/cable shall follow IEC TS 63379:2026 thermal architecture up to **1,500 V DC / 3,000 A**. | Electrical shock protection and megawatt coupler thermal safety. | ASIL-D / P0 | UN R100 Rev.3 5.1.3.1 [UNECE](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf); ISO 6469-3:2021 [ISO](https://www.iso.org/standard/81746.html); IEC TS 63379:2026 [IEC](https://webstore.iec.ch/en/publication/67975) | Isolation/discharge bench + MCS thermal chamber, `ATP-CHG-IF-002`, `ATP-CHG-ENV-002` | `UC-CHG-02`, `UC-CHG-05`, `UC-CHG-09` |
| `DOM-CHG-004` | DOM | Charging communication shall use ISO 15118-20:2022 + Amd 1:2026 TLS 1.3 mutual X.509, and UDS diagnostics shall use ISO 14229-1:2026 with `0x29` PKI Authentication preferred and `0x27` SecurityAccess coexisting for legacy tools. | External session trust boundary and diagnostic privilege separation. | SEC / ASIL-B / P1 | ISO 15118-20/Amd 1 [ISO](https://www.iso.org/standard/87920.html); ISO 14229-1:2026; `REQ-CHG-SEC-001`, `REQ-CHG-SEC-002` | EVCC/SECC conformance + UDS auth matrix, `ATP-CHG-SEC-001`, `ATP-CHG-SEC-002` | `UC-CHG-13`, `UC-CHG-15` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `FR-CHG-001` | SWE.1 / SWE.3 | Validate CP PWM state/duty, PP coding, lock, inlet temperature and HVIL; compute the multi-party current minimum from signed EVCC schedule, BMS acceptance, thermal ceiling, MCS coupler derate and grid PQ capability. | Deterministic single export/import authority. | ASIL-D / P0 | `REQ-CHG-FUN-001`..`004`, `MOD-CHG-002`..`005` | `UTP-CHG-002-A`, `UTP-CHG-003-A`, `UTP-CHG-004-A`, `UTP-CHG-005-A` | `UC-CHG-01`, `UC-CHG-03`, `UC-CHG-05` |
| `FR-CHG-002` | SWE.1 / SWE.3 | Execute continuous MOD/FOD and LOD supervision with 13-object reference basis, dual inverted inverter inhibit and residual-field decay confirmation before any restart. | Close two-phase LOD safety case and prevent metal heating. | ASIL-D / P0 | `REQ-CHG-FUN-005`, `REQ-CHG-SAF-004`, `MOD-CHG-006` | `UTP-CHG-006-A`, `UTP-CHG-006-B`, `ATP-CHG-PER-004` | `UC-CHG-07`, `UC-CHG-08` |
| `FR-CHG-003` | SWE.2 / SWE.3 | On any safety trip, send authenticated EVCC `SessionStop`, drop CP enable, gate off converter locally, open contactors and latch Dem/EDR without Ethernet or HPC dependency. | Fail-safe energy cut independent of session stack. | ASIL-D / P0 | `REQ-CHG-FUN-006`, `ARCH-CHG-002`, `MOD-CHG-001` | `ITP-CHG-002`, `ITP-CHG-006`, `UTP-CHG-001-A` | `UC-CHG-11`, `UC-CHG-16` |
| `FR-CHG-004` | SWE.2 / SWE.3 | Protect charge-auxiliary LV feeds with I2t curves and selective coordination while sustaining IMD, pyro, FOD/LOD and lock critical rails. | Prevent loss of shock protection from LV short. | ASIL-B / P1 | `REQ-CHG-FUN-007`, `MOD-CHG-008` | `UTP-CHG-008-A`, `ATP-CHG-ENV-004` | `UC-CHG-12` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `NFR-CHG-001` | SYS.2 / SWE.4 | G1 E2E/safety-loss to gate-off within OEM HARA FTTI *(illustrative: <= 20 ms)*; deterministic 2 ms safety task *(illustrative)*, bounded loops, no dynamic allocation. | Hard real-time HV protection. | ASIL-D / P0 | `REQ-CHG-PER-001`, `SWE4-CHG-001`; [D6 domain §3.2](../../domains/06-energy-charging-thermal.md) | Timestamped fault-injection HIL, WCET, `UTP-CHG-008-B` | `UC-CHG-06`, `UC-CHG-11` |
| `NFR-CHG-002` | SYS.1 / SYS.2 | IEEE 1547-2018 anti-islanding trip within **2 s** of island formation *(Standard)*; UDS `P2Server = 50 ms` and `P2*Server = 5000 ms` *(Standard)*; ROCOF averaging >= **0.1 s** *(Standard)*. | Grid-code and diagnostic responsiveness. | ASIL-D grid / ASIL-B diag / P0 | `REQ-CHG-PER-002`, `REQ-CHG-PER-005`; IEEE 1547-2018 [IEEE](https://standards.ieee.org/standard/1547-2018.html); [NREL summary](https://docs.nlr.gov/docs/fy20osti/75184.pdf) | Grid-simulator sequence + UDS timing, `ATP-CHG-PER-002`, `ATP-CHG-PER-005` | `UC-CHG-04`, `UC-CHG-13` |
| `NFR-CHG-003` | SYS.2 / HWE | `C_CHG_FOD_FTTI_MS` derived from ISO 5474-4:2025 / SAE J2954_202408 two-phase LOD shutdown and field-decay safety case; MCS thermal-decay time from supplier PDS; fixed 50 ms / 20 ms FOD trip targets rejected. | Standards-faithful timing instead of uncalibrated constants. | ASIL-D / P0 | `REQ-CHG-PER-003`, `REQ-CHG-PER-004`; [FOD review](https://www.mdpi.com/2079-9292/9/5/805) | Two-phase LOD bench + thermal chamber, `ATP-CHG-PER-003`, `ATP-CHG-PER-004` | `UC-CHG-06`, `UC-CHG-08` |
| `NFR-CHG-004` | HWE / SYS.2 | ISO 16750-2:2023 code A **6–16 V**, **18 V / 60 min** overvoltage; UN R10 07-series immunity; IEC TS 63379:2026 ambient **-30 °C to +40 °C** *(Standard)*. | Environmental and transient robustness. | ASIL-D / P0 | `REQ-CHG-ENV-001`..`003`; ISO 16750-2 preview [PDF](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf); IEC TS 63379 preview [PDF](https://assets.vde-verlag.de/iec-normen/preview-pdf/info_iects63379%7Bed1.0%7Den.pdf) | EMC/thermal/transient lab, `ATP-CHG-ENV-001`..`003` | `UC-CHG-12` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `IF-CHG-001` | SYS.2 / SWE.2 | EVCC ↔ SECC uses V2GTP/IPv6/TCP + TLS 1.3 + EXI; MCS uses 10BASE-T1S via ISO 15118-10 and forbids ISO 15118-2 backward compatibility (`[V2G20-3009]`, `[V2G20-3010]`). | Interoperable and authenticated service selection. | SEC / P0 | `REQ-CHG-IF-001`, `REQ-CHG-SEC-001`; ISO 15118-20/Amd 1 [ISO](https://www.iso.org/standard/87920.html) | EVCC/SECC conformance, `ATP-CHG-IF-001`, `ITP-CHG-002` | `UC-CHG-01`, `UC-CHG-05` |
| `IF-CHG-002` | SYS.2 / HWE | CAN FD signals use little-endian byte order, explicit scaling, E2E P01 or SecOC freshness *(profile illustrative)*; SOME/IP carries MACsec and sequence numbers. | Detects corruption, loss and replay. | ASIL-D / P0 | `REQ-CHG-IF-003`, `REQ-CHG-SEC-003`; [protocol and stack matrix](../../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md) | Interface conformance + bus fuzzing, `ATP-CHG-IF-003` | `UC-CHG-15` |
| `IF-CHG-003` | HWE / SYS.2 | `ECU-EN-IMD` dual hard-wired inhibits to `ECU-PT-BMS` and `ECU-SY-SAFE`; closure inhibited unless isolation >= 100 Ω/V DC and >= 500 Ω/V AC *(Standard)*, HVIL closed and dual-inverted contactor feedback agrees OPEN. | Prevents unsafe HV energisation. | ASIL-D / P0 | `REQ-CHG-IF-002`, `REQ-CHG-SAF-001`; UN R100 Rev.3 5.1.3.1 | Isolation/welded-contact bench, `ATP-CHG-IF-002` | `UC-CHG-02`, `UC-CHG-09` |
| `IF-CHG-004` | HWE / SYS.2 | `ECU-EN-WPTFOD` dual inverted inverter-inhibit lines and residual-field probe to `ECU-EN-WPT` / `ECU-SY-SAFE`; MOD coil array and LOD pod inside selected Z-class air gap (±75 / ±100 mm XY) *(geometry assumption)*. | Independent WPT safety interface. | ASIL-D / P0 | `REQ-CHG-IF-005`, `REQ-CHG-SAF-004`; ISO 5474-4:2025; IEC 61980-3:2022 | GA/VA air-gap bench, `ATP-CHG-IF-005` | `UC-CHG-07`, `UC-CHG-08` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SF-CHG-001` / `HAZ-CHG-01`, `HAZ-CHG-02` | SYS.1 (Safety Goal) | Prevent unintended HV energisation, electric shock and fire during charging; safe state = gate off, contactors open, active discharge, < 30 V AC / < 60 V DC or <= 0.2 J with touch current <= 2 mA AC / <= 10 mA DC *(Standard)*. | HARA electric-shock and arc-flash hazard. | ASIL-D *(illustrative)* / P0 | `REQ-CHG-SAF-001`, `REQ-CHG-FUN-001`, `REQ-CHG-IF-002`; ISO 6469-3:2021 6.3.4 [ISO](https://www.iso.org/standard/81746.html) | HARA/FTA, `ATP-CHG-SAF-001`, `STP-CHG-HWE-001` | `UC-CHG-01`, `UC-CHG-09` |
| `SF-CHG-002` / `HAZ-CHG-03` | SYS.2 (TSR) | Diverse passive and active anti-islanding channels independently cease EPS energisation within IEEE 1547-2018 2 s *(Standard)*; trip latched until authorised reset. | Prevent utility backfeed. | ASIL-D *(illustrative)* / P0 | `REQ-CHG-SAF-002`, `REQ-CHG-PER-002`; IEEE 1547-2018 8.1.1 | Islanding HIL + DFA, `ATP-CHG-SAF-002`, `UTP-CHG-005-B` | `UC-CHG-04` |
| `SF-CHG-003` / `HAZ-CHG-04`, `HAZ-CHG-05` | SYS.2 (TSR) | MCS redundant coupler thermal channels and WPT MOD/FOD/LOD channels fail silent to zero transfer on disagreement, open/short or object detection; field decay verified before restart. | Prevent contact overheating, metal heating and EMF exposure. | ASIL-D *(illustrative)* / P0 | `REQ-CHG-SAF-003`, `REQ-CHG-SAF-004`; IEC TS 63379:2026; ISO 5474-4:2025 | 13-object MOD + two-phase LOD + thermal sensor faults, `ATP-CHG-SAF-003`, `ATP-CHG-SAF-004` | `UC-CHG-06`, `UC-CHG-08` |
| `SF-CHG-004` / `HAZ-CHG-06`, `HAZ-CHG-07` | SYS.1 / SYS.2 | Irreversible `ECU-EN-PYRO` cut on two-channel fault and `ASIL B(D) + ASIL B(D)` decomposition *(illustrative)* with DFA freedom per ISO 26262-9 5.4.3 and parent-ASIL-D hardware metrics. | Charging into runaway and common-cause violations. | `ASIL B(D) + ASIL B(D)` *(illustrative; parent ASIL D)* / P0 | `REQ-CHG-SAF-005`, `REQ-CHG-SAF-006`; ISO 26262-9:2018 5.4.9 Table 1 | DFA/FTA + independent-supply pyro bench, `ATP-CHG-SAF-005`, `ATP-CHG-SAF-006` | `UC-CHG-10` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `HWE-CHG-001` | HWE.1 | `ECU-EN-IMD` dual isolation channels; `ECU-PT-HV-JB` precharge, active discharge and contactor weld detection; `ECU-SY-SAFE` independent supply/clock and hard-wired gate-off. | Hardware shock protection and safe state. | ASIL-D / P0 | `REQ-CHG-IF-002`, `REQ-CHG-SAF-001`; `ARCH-CHG-HW-001` | Isolation/discharge/weld bench, `STP-CHG-HWE-001` | `UC-CHG-02`, `UC-CHG-09` |
| `HWE-CHG-002` | HWE.2 | IEC TS 63379:2026 redundant contact-tube/cable thermal channels, coolant flow and override switch; SAE J2954 MOD coil array, LOD pod and residual-field probe. | Coupler certification and two-phase LOD evidence. | ASIL-D / P0 | `REQ-CHG-IF-004`, `REQ-CHG-IF-005`, `REQ-CHG-SAF-003`; `ARCH-CHG-HW-002` | Thermal + GA/VA air-gap bench, `STP-CHG-HWE-002` | `UC-CHG-05`, `UC-CHG-07` |
| `HWE-CHG-003` | HWE.3 | `ECU-EN-EFUSE` I2t selective coordination on 12 V / 24 V domain *(assumption)*; ISO 16750-2:2023 code A, UN R10, SAE J2954 EMC/EMF, -30 °C to +40 °C MCS ambient. | LV survivability and EMC immunity. | ASIL-B / ASIL-D safety rail / P0 | `REQ-CHG-ENV-001`..`004`; `ARCH-CHG-HW-003` | EMC/transient/selectivity lab, `STP-CHG-HWE-003` | `UC-CHG-12` |
| `HWE-CHG-004` | HWE.2 | `ECU-EN-PYRO` independent trigger and supply; `ECU-EN-V2G` independent AC disconnect output. | Irreversible pack cut and local grid disconnect. | ASIL-D / P0 | `REQ-CHG-SAF-002`, `REQ-CHG-SAF-005`; `ARCH-CHG-HW-004` | Pyro + grid-disconnect bench, `STP-CHG-HWE-004` | `UC-CHG-04`, `UC-CHG-10` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SYS-CHG-001` | SYS.1 | Vehicle-level conductive AC/DC, MCS, WPT and V2G/DER energy transfer with multi-party enable gate and five safety goals SG1–SG5. | Item definition and customer-visible behaviour. | ASIL-D *(illustrative)* / P0 | `REQ-CHG-FUN-001`..`007`, `REQ-CHG-SAF-001`, `HAZ-CHG-01`..`06` | `STP-CHG-001`, `ATP-CHG-FUN-001`..`007` | `UC-CHG-01`..`UC-CHG-12` |
| `SYS-CHG-002` | SYS.2 | Allocation to `ECU-EN-OBC`, `ECU-EN-CCM`, `ECU-EN-ISO15118`, `ECU-EN-MCS`, `ECU-EN-V2G`, `ECU-EN-WPTFOD`, `ECU-EN-IMD`, `ECU-EN-PYRO`, `ECU-PT-BMS`, `ECU-EN-EFUSE`, `ECU-SY-SAFE`, `ECU-PT-HV-JB`, `ZCU-RR`, `HPC-CENTRAL`. | Placement gates G1–G5 and ASIL allocation. | ASIL-D / P0 | `REQ-CHG-FUN-002`..`007`, `REQ-CHG-SAF-006`, `SYS2-CHG-001` | `STP-CHG-002`, `ITP-CHG-001` | `UC-CHG-01`..`UC-CHG-16` |
| `SYS-CHG-003` | SYS.2 | Timing safety case: `C_CHG_FOD_FTTI_MS` from ISO 5474-4:2025 field decay, IEEE 1547-2018 2 s island trip, MCS supplier thermal model and G1 FTTI *(illustrative <= 20 ms)*. | Replace uncalibrated fixed timing with safety-case basis. | ASIL-D / P0 | `REQ-CHG-PER-001`..`004`, `SYS2-CHG-004` | `STP-CHG-005`, `ATP-CHG-PER-002`, `ATP-CHG-PER-004` | `UC-CHG-04`, `UC-CHG-06`, `UC-CHG-08` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SWE1-CHG-001` | SWE.1 | SSR for TLS 1.3 mutual X.509, EXI schema validation, PnC, Amd 1 service namespace selection, signed schedule minima and `SessionStop`. | EVCC trust and deterministic setpoints. | SEC / ASIL-B / P0 | `REQ-CHG-SEC-001`, `REQ-CHG-IF-001`, `SWE1-CHG-001` | `STP-CHG-SWE1-001`, `UTP-CHG-001-A` | `UC-CHG-01`, `UC-CHG-15` |
| `SWE1-CHG-002` | SWE.1 | SSR for CP/PP, IMD, MCS dual thermal derate, V2G passive+active islanding, MOD/FOD/LOD, field-decay latch and pyro two-channel trigger with E2E/SecOC safe-default substitution. | Local protection correctness. | ASIL-D / P0 | `REQ-CHG-FUN-001`..`005`, `REQ-CHG-SAF-002`..`005`, `SWE1-CHG-002` | `STP-CHG-SWE1-002`, `UTP-CHG-002-A`..`UTP-CHG-007-B` | `UC-CHG-02`..`UC-CHG-10` |
| `SWE1-CHG-003` | SWE.1 | SSR for UDS `0x29` PKI role vs `0x27` SecurityAccess, Dem freeze frames, FiM inhibition, EDR latch and CRC-checked NvM coding. | Authentication, evidence and configuration integrity. | ASIL-B / SEC / P1 | `REQ-CHG-DIA-001`..`005`, `REQ-CHG-CFG-001`..`004`, `SWE1-CHG-003` | `STP-CHG-SWE1-003`, `UTP-CHG-008-A`, `UTP-CHG-008-B` | `UC-CHG-13`, `UC-CHG-14`, `UC-CHG-16` |
| `SWE2-CHG-001` | SWE.2 | AUTOSAR CP/AP partitioning across named SWCs and CP-to-AP boundary at isolated `HPC-CENTRAL` with MACsec SOME/IP and no direct contactor/pyro write path. | Architecture enforces authority separation. | ASIL-D / P0 | `ARCH-CHG-001`..`003`, `REQ-CHG-FUN-006` | `ITP-CHG-001`..`003` | `UC-CHG-11` |
| `SWE3-CHG-001` | SWE.3 | Module design `MOD-CHG-001`..`008` for session, pilot, envelope, MCS derate, V2G grid, WPT FOD/LOD, IMD/pyro and eFuse/diagnostics. | Deterministic module contracts. | ASIL-D / P0 | `MOD-CHG-001`..`008`; [design.md](./design.md) §8 | `UTP-CHG-001-A`..`UTP-CHG-008-B` | `UC-CHG-01`..`UC-CHG-16` |
| `SWE4-CHG-001` | SWE.4 | `Chg_EnableGate_Guard()` dual-inverted enables, E2E checks before output, IMD/HVIL/FOD/grid/MCS gating, bounded loops and no dynamic allocation. | Code-level guard against spurious enable. | ASIL-D / P0 | `SWE4-CHG-001`; [design.md](./design.md) §9 | `UTP-CHG-008-A`, `UTP-CHG-008-B`, static analysis | `UC-CHG-09`, `UC-CHG-11` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SEC-CHG-001` | SYS.2 / SWE.2 | TLS 1.3 mutual X.509, certificate status checking, Amd 1 improved security concept; TLS 1.2 restricted to ISO 15118-2 and prohibited for `-20`, MCS and AC DER. | Protect external session trust boundary. | SEC / P0 | `REQ-CHG-SEC-001`; ISO 15118-20/Amd 1 [ISO](https://www.iso.org/standard/87920.html) | `ATP-CHG-SEC-001`, `ITP-CHG-002` | `UC-CHG-15` |
| `SEC-CHG-002` | SYS.2 / SWE.1 | UDS `0x29` PKI Authentication preferred over legacy `0x27` SecurityAccess with independent role bitmaps, NRC `0x33` or configured generic NRC, and no diagnostic/OTA/V2G path clearing a latched trip. | Prevent privilege escalation and unsafe re-energisation. | SEC / ASIL-D interface / P0 | `REQ-CHG-SEC-002`, `REQ-CHG-SEC-004`, `REQ-CHG-DIA-004`; ISO 14229-1:2026 | `ATP-CHG-SEC-002`, `ATP-CHG-SEC-004`, `UTP-CHG-008-B` | `UC-CHG-13`, `UC-CHG-16` |
| `SEC-CHG-003` | SYS.2 / SWE.1 | E2E/SecOC freshness on CAN FD and MACsec on SOME/IP with safe-default substitution; PnC private keys and billing secrets excluded from diagnostic logs. | Bus integrity and privacy. | SEC / P0 | `REQ-CHG-SEC-003`, `REQ-CHG-DIA-003`; ISO/SAE 21434 [ISO](https://www.iso.org/standard/70918.html) | `ATP-CHG-SEC-003`, `ATP-CHG-DIA-003`, `ITP-CHG-001` | `UC-CHG-15` |

---

## Level chains

Chain record index: `CH-CHG-001` (Functional / Algorithmic Chain), `CH-CHG-002` (Safety Chain), `CH-CHG-003` (Non-Functional / Interface Chain), `CH-CHG-004` (Hardware and Domain Chain). Rows aggregate the bidirectional decomposition from vehicle intent down to code guards; every level carries paired `ATP` / `STP` / `ITP` / `UTP` verification.

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | `SYS-CHG-004` | Vehicle-level customer-visible charging modes: AC Mode 2/3, DC CCS, V2G/DER export, MCS depot charge and WPT with PnC. | `DOM-CHG-001`, `DOM-CHG-002`, `UC-CHG-01`..`16` | `STP-CHG-001`, `ATP-CHG-FUN-001`..`007` |
| SYS.1 | `SYS-CHG-001` | Vehicle-level conductive AC/DC, MCS, WPT and V2G/DER transfer with multi-party enable gate. | `REQ-CHG-FUN-001`..`007`, `UC-CHG-01`..`12` | `STP-CHG-001`, `ATP-CHG-FUN-001`..`007` |
| SYS.2 | `SYS-CHG-002` | Allocation to 10 canonical ECUs plus `ECU-SY-SAFE`, `ECU-PT-HV-JB`, `ZCU-RR`, `HPC-CENTRAL`. | `REQ-CHG-FUN-002`..`007`, `SYS2-CHG-001`, `ARCH-CHG-001` | `STP-CHG-002`, `ITP-CHG-001` |
| SWE.1 | `SWE1-CHG-001` | SSR for TLS 1.3 EVCC, signed schedule minima, CP/PP, IMD, MCS derate, V2G P/Q, MOD/LOD and abort. | `REQ-CHG-FUN-001`..`006`, `REQ-CHG-IF-001`, `MOD-CHG-001`..`006` | `STP-CHG-SWE1-001`, `STP-CHG-SWE1-002`, `UTP-CHG-001-A`..`007-A` |
| SWE.3 | `SWE3-CHG-001` | `ChgEvcc_SessionManage`, `ChgCcm_PilotValidate`, `ChgBms_EnvelopeMin`, `ChgMcs_ThermalDerate`, `ChgV2G_GridPermit`, `ChgFod_TripAndDecay`, `ChgImdPyro_Supervise`, `ChgEfuseDiag_Arbitrate` in 2 ms G1 tasks *(illustrative)*. | `MOD-CHG-001`..`008`, `REQ-CHG-FUN-001`..`007` | `UTP-CHG-001-A`..`008-A`, `ITP-CHG-001`, `ITP-CHG-006` |
| SWE.4 | `SWE4-CHG-001` | `Chg_EnableGate_Guard()` verifies E2E, IMD, HVIL, FOD/LOD decay, grid permit, MCS thermal and dual-inverted enables before output. | `MOD-CHG-008`, `REQ-CHG-FUN-006`, `REQ-CHG-IF-002`, `REQ-CHG-IF-005` | `UTP-CHG-008-A`, `UTP-CHG-008-B`, static analysis |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| SYS.1 | `SF-CHG-000` | Item-level electrical-safety envelope complementary to ISO 26262: UN R100 Rev.3 / ISO 6469-3 isolation and de-energization limits. | ASIL-D *(illustrative)* / 5 min egress where UN R100 6.15 applies | `REQ-CHG-SAF-001`, `HAZ-CHG-01`, `HAZ-CHG-02`, `DOM-CHG-003` | HARA, isolation/discharge bench, `ATP-CHG-SAF-001` |
| SYS.1 | `SF-CHG-001` | Safety Goal SG1–SG5: no unintended energisation, shock, island backfeed, coupler overheating, WPT FOD/LOD or charging into pack thermal fault; de-energization < 30 V AC / < 60 V DC or <= 0.2 J *(Standard)*. | ASIL-D *(illustrative)* / <= 20 ms G1 *(illustrative)*; IEEE 1547-2018 2 s island ceiling *(Standard)* | `REQ-CHG-SAF-001`, `HAZ-CHG-01`..`06` | HARA, FTA, `ATP-CHG-SAF-001`, `ATP-CHG-PER-002` |
| SYS.2 | `SF-CHG-002` | TSR: `ASIL B(D)` EVCC/authorisation + `ASIL B(D)` local G1/G4 hardware protection *(illustrative)*; diverse anti-islanding, dual MCS thermal channels, MOD/FOD+LOD, pyro cut, DFA per ISO 26262-9 5.4.3. | `ASIL B(D) + ASIL B(D)` *(illustrative; parent ASIL D)* / `C_CHG_FOD_FTTI_MS` | `REQ-CHG-SAF-002`..`006`, `HAZ-CHG-07` | `STP-CHG-003`, `ATP-CHG-SAF-002`..`006`, `ATP-CHG-SAF-006` |
| SWE.1 | `SF-CHG-003` | SSR: two-channel corroboration, E2E/SecOC timeout and plausibility, safe-default substitution, field-decay latch and EVCC `SessionStop` on trip. | ASIL-D / within SYS.2 FTTI | `REQ-CHG-SAF-003`, `REQ-CHG-SAF-004`, `REQ-CHG-IF-003` | `STP-CHG-SWE1-002`, `UTP-CHG-004-A`, `UTP-CHG-006-B` |
| SWE.3 | `SF-CHG-004` | Safety gate ordering ahead of output writes, Dem report and FiM inhibition of AC/DC/MCS/WPT/V2G enable entities, forensic latch in EDR. | ASIL-D / 2 ms cycle *(illustrative)* | `REQ-CHG-DIA-003`, `REQ-CHG-DIA-004`, `MOD-CHG-006`..`008` | `ITP-CHG-003`, `ITP-CHG-006`, `UTP-CHG-008-A` |
| SWE.4 | `SF-CHG-005` | Dual-inverted `0xAAU` / `0x55U` enables *(illustrative)*, E2E OK, isolation >= 100 Ω/V DC / 500 Ω/V AC and field-decay OK before output; bounded loops and static allocation. | ASIL-D / before output transition | `REQ-CHG-FUN-007`, `REQ-CHG-IF-002`, `SWE4-CHG-001` | `UTP-CHG-008-A`, `UTP-CHG-008-B`, bit-flip injection |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | `NFR-CHG-002` | IEEE 1547-2018 2 s island trip, ROCOF >= 0.1 s averaging, UDS `P2Server = 50 ms` and `P2*Server = 5000 ms` *(Standard)*. | `REQ-CHG-PER-002`, `REQ-CHG-PER-005` | `ATP-CHG-PER-002`, `ATP-CHG-PER-005` |
| SYS.1 | `NFR-CHG-004` | ISO 16750-2:2023 code A 6–16 V and 18 V / 60 min, UN R10 07 series, IEC TS 63379:2026 -30 °C to +40 °C *(Standard)*. | `REQ-CHG-ENV-001`..`003` | `ATP-CHG-ENV-001`..`003` |
| SYS.2 | `NFR-CHG-001` | G1 safety-loss to gate-off <= 20 ms *(illustrative pending OEM HARA)*; `C_CHG_FOD_FTTI_MS` derived from ISO 5474-4:2025 field decay. | `REQ-CHG-PER-001`, `REQ-CHG-PER-004`, `SYS-CHG-003` | `ATP-CHG-PER-001`, `ATP-CHG-PER-004`, `STP-CHG-005` |
| SWE.1 | `IF-CHG-001` | V2GTP/TLS 1.3/EXI, 10BASE-T1S MCS, CAN FD little-endian E2E P01 or SecOC, SOME/IP MACsec *(profiles illustrative)*. | `REQ-CHG-IF-001`, `REQ-CHG-IF-003`, `REQ-CHG-SEC-003` | `ATP-CHG-IF-001`, `ATP-CHG-IF-003`, `ITP-CHG-001`, `ITP-CHG-002` |
| SWE.3 | `NFR-CHG-003` | 2 ms G1 protection task, WCET <= 400 us, bounded loops, no dynamic allocation, supplier MCS thermal model and two-phase LOD timing *(all illustrative except standard envelopes)*. | `MOD-CHG-004`, `MOD-CHG-006`, `SWE4-CHG-001` | `UTP-CHG-004-B`, `UTP-CHG-006-B`, WCET analysis |
| SWE.4 | `IF-CHG-003` | `E2E_P01Check()` and timeout checks before `Rte_Write_*`, `Dem_SetEventStatus()` on failure, CRC-checked NvM coding *(API names illustrative)*. | `REQ-CHG-IF-002`, `REQ-CHG-CFG-002`, `MOD-CHG-008` | `UTP-CHG-007-A`, `UTP-CHG-008-A`, NvM corruption test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| DOM | `DOM-CHG-001` | Multi-party HV charging enable gate across AC, DC, MCS, WPT and V2G/DER with independent hard-wired safe state. | `UC-CHG-01`..`16`, `REQ-CHG-FUN-001`..`007` | Vehicle HIL, `STP-CHG-001`, `ATP-CHG-FUN-001`..`007` |
| DOM | `DOM-CHG-002` | IEEE 1547-2018 interconnection, ISO 5474-4:2025 / SAE J2954_202408 MOD/LOD with field decay, UN R100 / ISO 6469-3 isolation and de-energization *(Standard)*. | `REQ-CHG-PER-002`, `REQ-CHG-PER-004`, `REQ-CHG-IF-002` | Grid simulator, LOD bench, isolation bench |
| SYS.1 | `SYS-CHG-001` | Safety Goals SG1–SG5, hazard list `HAZ-CHG-01`..`12`, ISO 15118-20+Amd 1 and UL 2202 boundary (on-board chargers excluded from UL 2202 clause 1.6). | `REQ-CHG-SAF-001`, `REQ-CHG-SEC-001`, [UL 2202](https://webstore.ansi.org/standards/ul/ul2202ed20222026) | HARA/TARA, `ATP-CHG-SAF-001`, `ATP-CHG-SEC-001` |
| SYS.2 | `SYS-CHG-002` | Allocation to G1 edge, G2 zones, G3 isolated EVCC partition, G4 hard-wired supervisor and G5 MCS/grid certification boundaries. | `REQ-CHG-FUN-002`..`007`, `REQ-CHG-SEC-001`..`004` | `STP-CHG-002`, `STP-CHG-003`, `ITP-CHG-001` |
| HWE.1 | `HWE-CHG-001` | `ECU-EN-IMD` dual isolation channels, `ECU-PT-HV-JB` precharge/discharge/weld, `ECU-SY-SAFE` independent supply and hard-wired cut. | `REQ-CHG-IF-002`, `REQ-CHG-SAF-001`, `ARCH-CHG-HW-001` | `STP-CHG-HWE-001`, `ATP-CHG-IF-002` |
| HWE.2 | `HWE-CHG-002` | IEC TS 63379:2026 contact-tube/cable thermal channels, coolant and override switch; SAE J2954 MOD coil array, LOD pod, residual-field probe; pyro trigger and V2G AC disconnect. | `REQ-CHG-IF-004`, `REQ-CHG-IF-005`, `REQ-CHG-SAF-003`..`005`, `ARCH-CHG-HW-002`, `ARCH-CHG-HW-004` | `STP-CHG-HWE-002`, `STP-CHG-HWE-004` |
| HWE.3 | `HWE-CHG-003` | `ECU-EN-EFUSE` I2t and selective coordination, ISO 16750-2 code A, UN R10, SAE J2954 EMC/EMF, -30 °C to +40 °C MCS ambient. | `REQ-CHG-ENV-001`..`004`, `ARCH-CHG-HW-003` | `STP-CHG-HWE-003`, `ATP-CHG-ENV-001`..`004` |

---

## Vehicle-to-Stack Context Diagram

```mermaid
flowchart TD
    EVSE["Off board EVSE SECC UL 2202 cabinet outside vehicle"] -->|"ISO 15118 20 TLS 1.3"| EVCC["ECU-EN-ISO15118 EVCC isolated HPC partition"]
    GRID["Area EPS grid"] -->|"AC power and sensing"| V2G["ECU-EN-V2G Grid authority"]
    PAD["Off board WPT ground assembly"] -.->|"79 to 90 kHz field"| WPT["ECU-EN-WPT and ECU-EN-WPTFOD"]
    EVCC -->|"MACsec SOME IP schedule"| G1["G1 charging safety island"]
    V2G -->|"E2E P Q and hardwired trip"| G1
    G1 --> BMS["ECU-PT-BMS Pack envelope"]
    G1 --> JB["ECU-PT-HV-JB Contactor and HVIL"]
    G1 --> SAFE["ECU-SY-SAFE Independent cut"]
    CCM["ECU-EN-CCM ZCU-RR CP PP lock"] -->|"E2E CAN FD"| G1
    IMD["ECU-EN-IMD Isolation monitor"] -->|"Dual hardwired inhibit"| SAFE
    PYRO["ECU-EN-PYRO Irreversible cut"] --> BMS
    EFUSE["ECU-EN-EFUSE ZCU LV feeds"] --> CCM
    EFUSE --> IMD
    EFUSE --> WPT
    BMS --> DIAG["ECU-SY-DCM DEM FIM EDR and DoIP"]
```

## System Architecture Diagram

```mermaid
flowchart LR
    AUTH["EVCC TLS 1.3 EXI PnC Amd 1 services"] --> ENVEL["BMS multi party current minimum"]
    PILOT["CCM CP PP lock HVIL"] --> ENVEL
    ISOL["IMD 100 ohm/V DC and 500 ohm/V AC"] --> ENVEL
    THERM["MCS contact tube cable thermal derate"] --> ENVEL
    GRIDP["V2G IEEE 1547 anti islanding and PQ"] --> ENVEL
    FIELDP["WPTFOD MOD FOD LOD and field decay"] --> ENVEL
    ENVEL --> PRECHG["HV JB precharge and dual feedback"]
    PRECHG --> CONV["OBC AC_BPT MCS or WPT converter gate"]
    ISOL --> HWCUT["ECU-SY-SAFE hardwired cut"]
    FIELDP --> HWCUT
    GRIDP --> HWCUT
    HWCUT --> CONV
    HWCUT --> PRECHG
    BMSPYRO["BMS and IMD two channel fault"] --> PYROCUT["ECU-EN-PYRO irreversible disconnect"]
```

## Functional and Algorithmic Flow Diagram

```mermaid
flowchart TD
    S1["Mate inlet and sense CP PP lock HVIL"] --> S2["Authenticate EVCC TLS 1.3 and select service"]
    S2 --> S3["Check IMD BMS envelope and variant CRC"]
    S3 --> S4["Evaluate path specific MOD FOD LOD MCS thermal or grid permit"]
    S4 --> S5["Compute monotonic multi party minimum"]
    S5 --> S6["Verify precharge and assert dual inverted enable"]
    S6 --> S7["Continuous supervision and trip to safe state"]
    S7 --> S3
```

## Interaction Sequence Diagram

```mermaid
sequenceDiagram
    participant CCM as "ECU-EN-CCM"
    participant EVCC as "ECU-EN-ISO15118"
    participant BMS as "ECU-PT-BMS"
    participant IMD as "ECU-EN-IMD"
    participant V2G as "ECU-EN-V2G"
    participant JB as "ECU-PT-HV-JB"
    participant SAFE as "ECU-SY-SAFE"
    CCM->>EVCC: "cp_state pp_state lock_state hvil_state"
    EVCC->>BMS: "Signed AC DER or MCS or AC schedule"
    IMD->>BMS: "isolation_ohm_per_v and dual inhibit status"
    V2G->>BMS: "grid_permit and bounded P Q setpoints"
    BMS->>JB: "Precharge and contactor enable demand"
    JB-->>BMS: "Dual inverted feedback and DC link converged"
    IMD->>SAFE: "Hardwired isolation floor violation"
    SAFE->>JB: "Independent emergency contactor cut"
    SAFE->>V2G: "Hardwired AC disconnect demand"
    EVCC->>EVCC: "SessionStop and Dem DTC-CHG-02 latch"
```

## SWC and Software Architecture Diagram

```mermaid
flowchart TD
    AP["AUTOSAR AP isolated HPC partition"] --> EVTLS["SWC-CHG-EVCC-SESSION MOD-CHG-001"]
    EVTLS -->|"MACsec SOME IP sequence"| RTE["RTE VFB and BSW Com E2E SecOC"]
    RTE --> PILOT["SWC-CHG-CCM-PILOT MOD-CHG-002"]
    RTE --> BMSL["SWC-CHG-BMS-LIM MOD-CHG-003"]
    RTE --> MCS["SWC-CHG-MCS-COUPL MOD-CHG-004"]
    RTE --> V2G["SWC-CHG-V2G-GRID MOD-CHG-005"]
    RTE --> FODM["SWC-CHG-WPTFOD-MOD MOD-CHG-006"]
    RTE --> FODL["SWC-CHG-WPTFOD-LOD MOD-CHG-006"]
    RTE --> IMD["SWC-CHG-IMD-MON MOD-CHG-007"]
    RTE --> PYRO["SWC-CHG-PYRO-DIS MOD-CHG-007"]
    RTE --> EFUSE["SWC-CHG-EFUSE-PROT MOD-CHG-008"]
    RTE --> DIAG["SWC-CHG-DIAG-AUTH MOD-CHG-008"]
    DIAG --> DCM["Dcm 0x29 and 0x27"]
    DCM --> DEM["Dem DFC freeze frame"]
    DEM --> FIM["FiM inhibit charge enable"]
    DEM --> EDR["EDR forensic latch"]
```

## State Flow and State Machine

```mermaid
stateDiagram-v2
    [*] --> UNPLUGGED
    UNPLUGGED --> DETECTED : "Proximity and CP valid"
    DETECTED --> TLS_AUTH : "TLS 1.3 mutual X.509 and EXI valid"
    TLS_AUTH --> PRECHARGE : "Variant IMD HVIL and thermal precheck pass"
    TLS_AUTH --> ABORTED : "Certificate or OCSP failure"
    PRECHARGE --> TRANSFER : "DC link converged and dual feedback ok"
    PRECHARGE --> ABORTED : "Precharge timeout"
    TRANSFER --> DERATE : "Thermal grid or BMS ceiling reduced"
    DERATE --> TRANSFER : "Ceiling recovers with hysteresis"
    TRANSFER --> SAFE_STOP : "CP drop IMD low MCS thermal or FOD LOD trip"
    DERATE --> SAFE_STOP : "Floor violated or safety trip"
    SAFE_STOP --> LOCKOUT : "Dem and EDR forensic latch"
    LOCKOUT --> UNPLUGGED : "Authenticated service clear and standstill"
    UNPLUGGED --> [*]
```

## Module Design and Code-Level Design

`MOD-CHG-001` .. `MOD-CHG-008` contracts are given in [design.md](./design.md) §8. `SWE4-CHG-001` implements the code-level dual-inverted safety gate below (MISRA C / CERT C oriented).

```c
#include <stdint.h>
#include "ChgTypes.h"
#include "E2E_P01.h"
#include "Dem.h"

#define CHG_ENABLE_A         (0xAAU)  /* illustrative dual-inverted encoding */
#define CHG_ENABLE_B         (0x55U)  /* illustrative dual-inverted encoding */
#define CHG_IMD_DC_OHM_PER_V (100U)   /* UN R100 Rev.3 5.1.3.1 / ISO 6469-3 6.3.2 */
#define CHG_IMD_AC_OHM_PER_V (500U)   /* UN R100 Rev.3 5.1.3.1 / ISO 6469-3 6.3.2 */
#define CHG_GUARD_TICKS      (10U)    /* illustrative >= 5 ms at 2 ms cycle */

static uint8_t Chg_AllGatesConsistent(const ChgGateInputType *in)
{
    uint8_t ok = 0U;
    E2E_P01CheckStatusType e2e_status;

    if (in == NULL_PTR) {
        ok = 0U;
    } else {
        (void)E2E_P01Check(&in->e2e_cfg, &e2e_status, in->p01_data);
        if ((e2e_status.State == E2E_P01STATUS_OK) &&
            (in->imd_dc_ohm_per_v >= CHG_IMD_DC_OHM_PER_V) &&
            (in->imd_ac_ohm_per_v >= CHG_IMD_AC_OHM_PER_V) &&
            (in->hvil_closed == 1U) &&
            (in->cp_valid == 1U) &&
            (in->pp_valid == 1U) &&
            (in->lock_closed == 1U) &&
            (in->fod_lod_clear == 1U) &&
            (in->field_decay_ok == 1U) &&
            (in->grid_permit == 1U) &&
            (in->mcs_thermal_ok == 1U) &&
            (in->bms_envelope_valid == 1U) &&
            (in->evcc_tls13_auth == 1U) &&
            (in->guard_ticks >= CHG_GUARD_TICKS)) {
            ok = 1U;
        } else {
            (void)Dem_SetEventStatus(DEM_CHG_SAFETY_GATE, DEM_EVENT_STATUS_FAILED);
            ok = 0U;
        }
    }
    return ok;
}

void Chg_EnableGate_Guard(const ChgGateInputType *in,
                          uint16_t *enable_a,
                          uint16_t *enable_b)
{
    if ((enable_a == NULL_PTR) || (enable_b == NULL_PTR)) {
        return;
    }
    if (Chg_AllGatesConsistent(in) == 1U) {
        *enable_a = CHG_ENABLE_A;
        *enable_b = CHG_ENABLE_B;
    } else {
        *enable_a = 0U;
        *enable_b = 0U;
    }
}
```

## Reality Cross-Check

| Claim in this level chain | Primary evidence (accessed 2026-12-26) | Verdict and limitation |
|---|---|---|
| ISO 15118-20:2022/Amd 1 adds AC DER, MCS and improved security; MCS forbids ISO 15118-2 backward compatibility | ISO 15118-20:2022/Amd 1:2026 [ISO](https://www.iso.org/standard/87920.html), `[V2G20-3009]`, `[V2G20-3010]`, Annexes B, H, K, L, M | Confirmed; per-variant service baseline and trust-anchor operations are open calibration |
| IEC TS 63379:2026 coupler/cable <= 1,500 V DC / <= 3,000 A with thermal sensing or thermal transport and thermal sensing (4.100), -30 °C to +40 °C | IEC TS 63379:2026 [IEC](https://webstore.iec.ch/en/publication/67975); preview [PDF](https://assets.vde-verlag.de/iec-normen/preview-pdf/info_iects63379%7Bed1.0%7Den.pdf) | Confirmed envelope and architecture; 100 °C / 50 °C / 60 °C / >= 5 s figures are secondary-source and require supplier PDS confirmation |
| IEEE 1547-2018 anti-islanding trip within 2 s and category-based voltage/frequency trip and ride-through | IEEE 1547-2018 clauses 6.4, 6.5, 8.1.1 [IEEE](https://standards.ieee.org/standard/1547-2018.html); [NREL summary](https://docs.nlr.gov/docs/fy20osti/75184.pdf) | 2 s ceiling confirmed; regional category and tables 11–19 remain open calibration |
| SAE J2954_202408 + ISO 5474-4:2025 require MOD/LOD with two-phase validation and field decay; no universal 50 ms or 20 ms limit | SAE J2954_202408 [SAE](https://www.sae.org/standards/content/j2954_202408); ISO 5474-4:2025 [ISO](https://www.iso.org/standard/81300.html); [FOD review](https://www.mdpi.com/2079-9292/9/5/805) | Confirmed; `C_CHG_FOD_FTTI_MS` must be derived per installation |
| UL 2202 excludes on-board chargers and applies to off-board DC charging equipment | UL 2202 Ed.3 clause 1.6 [ANSI](https://webstore.ansi.org/standards/ul/ul2202ed20222026) | Confirmed; vehicle-side ECUs do not claim UL 2202 compliance |
| UDS `0x29` PKI Authentication coexists with `0x27` SecurityAccess; Dem triggers FiM | ISO 14229-1:2026; AUTOSAR CP R24-11 Dcm [SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); Dem [SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | Confirmed; `0x29` ACR challenge-response needs a custom callout; numeric DTC/DID/RID allocation open |

## References

1. ISO 15118-20:2022 — https://www.iso.org/standard/77845.html ; ISO 15118-20:2022/Amd 1:2026 — https://www.iso.org/standard/87920.html — accessed 2026-12-26.
2. IEC TS 63379:2026 — https://webstore.iec.ch/en/publication/67975 ; preview https://assets.vde-verlag.de/iec-normen/preview-pdf/info_iects63379%7Bed1.0%7Den.pdf ; CharIN MCS https://www.charin.global/technology/mcs/ — accessed 2026-12-26.
3. SAE J2954_202408 — https://www.sae.org/standards/content/j2954_202408 ; ISO 5474-4:2025 — https://www.iso.org/standard/81300.html ; FOD/LOD review https://www.mdpi.com/2079-9292/9/5/805 — accessed 2026-12-26.
4. UN R100 Rev.3 — https://unece.org/sites/default/files/2024-01/R0100r3e.pdf ; ISO 6469-3:2021 — https://www.iso.org/standard/81746.html — accessed 2026-12-26.
5. IEEE Std 1547-2018 — https://standards.ieee.org/standard/1547-2018.html ; NREL clause summary https://docs.nlr.gov/docs/fy20osti/75184.pdf — accessed 2026-12-26.
6. UL 2202 Ed.3 — https://webstore.ansi.org/standards/ul/ul2202ed20222026 — accessed 2026-12-26.
7. ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm/Dem/FiM — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf ; https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf ; https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf — accessed 2026-12-26.
8. ISO 26262-9:2018, ISO 21448:2022, ISO/SAE 21434:2021 — https://www.iso.org/publication/PUB200262.html ; https://www.iso.org/standard/77490.html ; https://www.iso.org/standard/70918.html — accessed 2026-12-26.
9. ISO 16750-2:2023 — https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf ; UN R10 07 series https://eur-lex.europa.eu/eli/reg/2026/2583/oj — accessed 2026-12-26.
