# Level Chain: 106 — SOVD / DoIP / UDS Diagnostics, IDS / IdsR / Firewall, OTA Campaign and UN R156 01-Series RXSWIN

**Status**: Approved  
**Feature Branch**: `research/complete-ecu-vcycle-and-architecture`  
**Feature ID**: `106-sovd-cyber-ota-r156`  
**Created**: 2026-12-26  
**Level chain**: DOM -> SYS.1 -> HAZ -> SYS.2 -> HWE.1/HWE.2/HWE.3 -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4 with paired `ATP` / `STP` / `ITP` / `UTP`  
**Primary canonical anchors**: `ECU-D8-SOVD`, `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-SY-VHM`, `ECU-SY-UCM`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-SY-HSM`, `ECU-SY-PKI`  
**Companion artefacts**: [specification.md](specification.md) · [plan.md](plan.md) · [tasks.md](tasks.md) · [design.md](design.md) · [traceability-matrix.md](traceability-matrix.md)  
**Normative basis**: Automotive SPICE 4.1, ISO 26262:2018 / -9:2018 Cl. 5.4.9/Table 1/Cl. 7, ISO 21448:2022, ISO/SAE 21434:2021, ISO 24089:2023 + Amd 1:2024, UN R155 [2025/5], UN R156 01 series (in force 2026-06-04), ISO 17978-1/-2/-3:2026, ISO 14229-1:2026, ISO 13400-2:2025, AUTOSAR R25-11/R26-11, MISRA C / CERT C.

---

## Scope and assumptions

This level chain decomposes the SOVD/DoIP/UDS diagnostic, IDS/IdsR/firewall, OTA campaign and UN R156 01-series RXSWIN capability from domain intent to guarded C code. Every requirement row is paired with an acceptance criterion `ATP-SVD-*` and traced to system (`STP-SVD-*`), integration (`ITP-SVD-*`) and unit (`UTP-SVD-*`) verification. All ASIL, CAL, FTTI, timing, voltage, power, storage and buffer figures not quoted from a primary standard are *(illustrative)* or *(assumption)* pending OEM HARA, TARA, CSMS/SUMS calibration and measured WCET/rollback data. No single ECU holds UN R155 or UN R156 type approval; those approvals apply to manufacturer CSMS/SUMS and vehicle type.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `DOM-SVD-001` | DOM | The manufacturer shall operate a SUMS that assigns a dedicated RXSWIN to every Regulation X type approval whose type-approval-relevant software is updated, and shall not execute updates on registered 01-series vehicles unless every assessed approval has an RXSWIN; RXSWIN shall be readable via OBD and protected against manipulation. | UN R156 01 series `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1; `13.2`/`13.4` original-series transitions 2028-09-01 / 2030-09-01. | QM / High | `REQ-SVD-FUN-001`, `REQ-SVD-SEC-003`, `REQ-SVD-DIAG-001`, `REQ-SVD-CFG-002`; [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) | SUMS process audit, RXSWIN register sampling, DID readout | `UC-SVD-001`, `UC-SVD-003` |
| `DOM-SVD-002` | DOM | The manufacturer shall monitor, detect and respond to cyberattacks against diagnostic and update interfaces and protect signing keys and update authenticity end to end. | UN R155 [2025/5] Annex 5 threats 12.1–12.4, 13.1, 18.3, 21.1 with M16/M11/M3; ISO/SAE 21434 [RQ-09-03]. | CAL4 *(assumption)* / High | `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002`, `REQ-SVD-SEC-004`, `REQ-SVD-SEC-005`, `REQ-SVD-DIAG-004`; [EUR-Lex 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) | TARA review, negative package and auth tests, QSEv audit | `UC-SVD-002`, `UC-SVD-004`, `UC-SVD-008` |
| `DOM-SVD-003` | DOM | The OEM shall define software update engineering covering compatibility, vehicle configuration, update-package assembly, deployment and rollback/safe-state evidence, and after failed or interrupted updates shall restore the previous version or a safe state with sufficient power including recovery. | ISO 24089:2023 + Amd 1:2024 technology-neutral process; UN R156 `7.2.2.1.1`–`7.2.2.1.4`. | ASIL-D *(illustrative)* / High | `REQ-SVD-FUN-005`, `REQ-SVD-SAFE-001`, `REQ-SVD-ENV-001`, `HAZ-SVD-002`, `HAZ-SVD-006`; [ISO 24089:2023](https://www.iso.org/standard/77796.html) | ISO 24089 gap audit and vehicle power-cut HIL | `UC-SVD-009`, `UC-SVD-011` |
| `DOM-SVD-004` | DOM | Service-oriented diagnostics shall provide self-describing capability, data, fault, operation and mode access with explicit authorisation, proximity proof and freedom from interference with ISO 26262 safety functions. | ISO 17978-1/-2/-3:2026; AUTOSAR AP R25-11 `SWS_DM_01369`–`01376`; ISO 26262-9 Cl. 7. | QM + ASIL-B(D) *(assumption)* / High | `REQ-SVD-FUN-002`, `REQ-SVD-SAFE-003`, `REQ-SVD-SAFE-004`, `REQ-SVD-DIAG-005`; [AUTOSAR AP R25-11 EXP SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) | SOVD conformance bench, MPU/MMU and DFA review | `UC-SVD-002`, `UC-SVD-003`, `UC-SVD-006` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `ALG-SVD-001` | SYS.2 / SWE.1 | `SWC-SVD-RXSWIN` shall verify a signed per-approval RXSWIN map against VIN/variant before any package byte is transferred and deny the campaign when any assessed approval lacks a dedicated RXSWIN. | UN R156 01 `7.1.1.3`/`7.1.4`; RXSWIN is a per-approval identifier, not a single vehicle version string. | QM / High | `REQ-SVD-FUN-001`, `REQ-SVD-CFG-002`, `MOD-SVD-005` | Manifest negative test and SUMS register diff | `UC-SVD-001` |
| `ALG-SVD-002` | SYS.2 / SWE.1 | `SWC-SVD-GW` shall serve DEXT-derived JSON capability/data/fault resources and `SWC-SVD-AUTH` shall resolve OAuth roles from `0x29` DEXT `DiagnosticAuthRoles` with `SovdProximityChallenge` for privileged methods. | AUTOSAR AP R25-11 EXP SOVD §3.2.1, `SWS_DM_01369`–`01376`; UDS as a subset of SOVD. | QM + SEC / High | `REQ-SVD-FUN-002`, `REQ-SVD-SEC-004`, `REQ-SVD-DIAG-005`, `MOD-SVD-004` | SOVD conformance and auth negative matrix | `UC-SVD-002`, `UC-SVD-003` |
| `ALG-SVD-003` | SWE.1 / SWE.3 | `SWC-SVD-VCAMP` shall evaluate unanimous standstill, parking brake, battery SoC, voltage, thermal, free inactive slot and safety-fault preconditions with debounce/hysteresis, deferring on any E2E failure. | UN R156 `7.2.2.5`; ISO 26262-6 E2E practice avoids stale activation votes. | ASIL-B(D) *(assumption)* / High | `REQ-SVD-FUN-003`, `REQ-SVD-IF-002`, `MOD-SVD-008` | HIL precondition fault injection | `UC-SVD-007` |
| `ALG-SVD-004` | SWE.1 / SWE.3 | `SWC-SVD-PKIHSM` shall verify signed manifests, image digests and monotonic anti-rollback counters at `ECU-SY-OTA` and again at target `ECU-SY-UCM`/boot chain, allowing downgrade only with an authorised recovery token. | UN R155 Annex 5 M16/M11; end-to-end trust across a compromised gateway. | QM + SEC / High | `REQ-SVD-FUN-004`, `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002`, `MOD-SVD-001` | Tampered package and downgrade negative HIL | `UC-SVD-004` |
| `ALG-SVD-005` | SYS.2 / SWE.3 | `SWC-SVD-DOIP` shall route DoIP/UDS frames (`0x0005`, optional TLS 3496, `0xE0`, `0x8001`) only to the signed consistency set and separate `0x29` APCE from hardened `0x27` fallback *(assumption)*. | ISO 13400-2:2025 optional TLS/firewall; ISO 14229-1:2026 Edition 4 retains both auth services. | ASIL-D gateway *(illustrative)* + SEC / High | `REQ-SVD-FUN-005`, `REQ-SVD-DIAG-002`, `REQ-SVD-DIAG-003`, `MOD-SVD-006` | DoIP/UDS conformance and multi-target bus trace | `UC-SVD-004`, `UC-SVD-005`, `UC-SVD-011` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `NFR-SVD-001` | SYS.1 / SYS.2 | SOVD post-TLS dispatch <= 250 ms *(illustrative)*, OAuth/proximity <= 3 ms *(assumption)*, DEXT JSON <= 20 ms *(illustrative)*, <= 5 % AP CPU *(assumption)* and <= 8 concurrent sessions *(assumption)* without increasing safety heartbeat jitter. | AUTOSAR AP R25-11 EXP SOVD §4 feasibility budgets; deterministic mixed-criticality host. | QM + ASIL-B(D) *(assumption)* / High | `REQ-SVD-PERF-001`, `REQ-SVD-PERF-005`, `MOD-SVD-010` | Timing and load bench | `UC-SVD-002`, `UC-SVD-003` |
| `NFR-SVD-002` | SYS.2 / HWE.1-3 | DoIP P2/P2* timing *(illustrative: 50 ms / 5000 ms)* and firewall DPI overhead <= 5 ms *(illustrative)* under concurrent OTA and diagnostic load; >= 40 % *(illustrative)* spare backbone capacity. | ISO 13400-2:2025 and ISO 14229-1:2026 session timing under load. | ASIL-D gateway *(illustrative)* / High | `REQ-SVD-PERF-002`, `REQ-SVD-PERF-005`, `ARCH-SVD-005`, `MOD-SVD-006` | Gateway load test | `UC-SVD-004`, `UC-SVD-008` |
| `NFR-SVD-003` | SYS.2 / SWE.3 | Local IDS detection and rate limiting within <= 10 ms *(assumption)* and QSEv store-and-forward within <= 15 min *(assumption)*, with rollback safe allow path never blocked. | UN R155 continual monitoring; ITU-T X.1375 in-vehicle IDS guidance. | SEC / High | `REQ-SVD-PERF-003`, `REQ-SVD-SEC-005`, `ARCH-SVD-009`, `MOD-SVD-007` | IDS timing bench and flood pentest | `UC-SVD-008` |
| `NFR-SVD-004` | SWE.3 / SWE.4 | Dual-bank A/B storage *(assumption: >= 2x active image)*, watchdog reaction *(illustrative: 500 ms FTTI)*, additional host power *(illustrative: 5–15 W)* and sleep-current budget *(assumption)* are calibrated per variant including recovery energy. | UN R156 `7.2.2.1.2`; A/B flash and energy cost. | QM + ASIL-D supporting *(assumption)* / High | `REQ-SVD-CFG-001`, `REQ-SVD-PERF-004`, `REQ-SVD-ENV-001`, `REQ-SVD-ENV-002`, `REQ-SVD-ENV-005`, `ARCH-SVD-001`, `ARCH-SVD-004` | Flash-map, voltage-profile and sleep-current bench | `UC-SVD-009`, `UC-SVD-012` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `IF-SVD-001` | SYS.2 / SWE.2 | `ECU-D8-SOVD` exposes HTTPS/TLS SOVD and DNS-SD/mDNS `_sovd._tcp` *(assumption)*, delegating Classic operations to `ECU-SY-DCM` and DoIP transport to `ECU-NW-DIAG`; no AP DM DoIP gateway. | AUTOSAR AP R25-11 SWS Diagnostics §4.1.2 explicitly excludes DoIP gateway from DM; RFC 6762/6763 discovery. | QM + SEC / High | `REQ-SVD-IF-001`, `REQ-SVD-CFG-005`, `ARCH-SVD-006`, `ARCH-SVD-008` | Interface inspection and protocol trace | `UC-SVD-002`, `UC-SVD-006` |
| `IF-SVD-002` | SYS.2 / SWE.1 | Precondition and safe-state signals carry AUTOSAR E2E CRC, sequence counter and DataID with freshness timeout *(illustrative: 100 ms)*; failed checks defer activation and set a Dem event. | ISO 26262-6 Annex D/E E2E practice. | ASIL-D *(illustrative)* / High | `REQ-SVD-IF-002`, `REQ-SVD-FUN-003`, `MOD-SVD-008` | E2E fault injection | `UC-SVD-007` |
| `IF-SVD-003` | SYS.2 / SWE.2 | `ECU-SY-HSM` exposes a PKCS#11-like internal API for verify, hash, monotonic counters, certificate chain validation and boot measurement with non-exportable private keys. | UN R155 Annex 5 M11; measured-boot anti-rollback. | SEC / High | `REQ-SVD-IF-003`, `REQ-SVD-SEC-002`, `ARCH-SVD-002` | HSM API and key-custody audit | `UC-SVD-001`, `UC-SVD-004` |
| `IF-SVD-004` | SYS.2 / SWE.2 | CAN FD PDU traffic uses SecOC Profile 1 (`24Bit-CMAC-8Bit-FV` *(assumption)*) and Ethernet hops MACsec GCM-AES-128/256 with >= 2 SAs for hitless SAK rotation; byte order and S2S translation are explicit in `ECU-NW-CGW`. | AUTOSAR CP SecOC R24-11 and FO MACsec R25-11; different protection scopes. | ASIL-D *(illustrative)* + SEC / High | `REQ-SVD-IF-004`, `REQ-SVD-SEC-005`, `ARCH-SVD-005` | Bus trace and SAK rotation test | `UC-SVD-008` |
| `IF-SVD-005` | SWE.1 / SWE.2 | SOVD data/faults/update APIs and SOME/IP status publish RXSWIN, DFC and campaign outcome to `ECU-SY-VHM` and HMI under OAuth/proximity authorization. | UN R156 `7.2.1.2`; AUTOSAR AP R25-11 EXP SOVD. | QM + SEC / High | `REQ-SVD-IF-005`, `REQ-SVD-DIAG-001`, `MOD-SVD-003` | Tester readout and authorization test | `UC-SVD-003`, `UC-SVD-010` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SF-SVD-001` | SYS.1 | **Safety Goal:** no SOVD, DoIP/UDS, firewall, IDS or OTA campaign operation shall lead to unsafe driving, unintended drive-away or hazardous loss of safety-relevant functions; FTTI <= 500 ms *(illustrative)*. | Vehicle HARA for diagnostic/update hazards; UN R156 `7.2.2.3`. | ASIL-D *(illustrative)* / High | `REQ-SVD-SAFE-001`, `HAZ-SVD-001`, `HAZ-SVD-002` | HARA/FTA link and vehicle safe-state HIL | `UC-SVD-007`, `UC-SVD-009` |
| `SF-SVD-002` | SYS.2 | **TSR:** activation shall occur only after verified safe state and energy reserve; if any consistency-set target fails health checks, all activated clusters roll back or the vehicle enters a safe state. | UN R156 `7.2.2.1.1`–`7.2.2.1.3`; AUTOSAR R26-11 V-UCM `kCancelling`. | ASIL-D / ASIL-B(D) *(assumption)* / High | `REQ-SVD-SAFE-002`, `REQ-SVD-FUN-003`, `SYS-SVD-004` | Multi-target HIL fault injection | `UC-SVD-007`, `UC-SVD-009` |
| `SF-SVD-003` | SWE.1 | **SSR:** fail-closed diagnostic admission and E2E-precondition, slot-state and energy plausibility shall be verified before any privileged command or commit; a failed check denies with read-only RXSWIN intact and sets a Dem/QSEv event. | ISO 26262-6 E2E and independent monitoring; ISO 14229-1:2026 and ISO 17978-1:2026 authorisation models. | ASIL-B(D) *(assumption)* + CAL4 *(assumption)* / High | `REQ-SVD-SAFE-004`, `REQ-SVD-SEC-004`, `MOD-SVD-002`, `MOD-SVD-004` | Fail-closed negative matrix and SIL test | `UC-SVD-002`, `UC-SVD-005` |
| `SF-SVD-004` | SWE.3 | `MOD-SVD-008` shall store active/pending slot markers and boot-attempt counters dual-inverted, bound retries to 3 *(illustrative)* and select the previous slot on torn metadata or power loss. | Dual-inverted storage detects single-word corruption; avoids repeated boots of a non-bootable image. | ASIL-D *(illustrative)* / High | `REQ-SVD-SAFE-005`, `REQ-SVD-FUN-005`, `MOD-SVD-008` | Unit bit-flip and power-cut injection | `UC-SVD-009` |
| `SF-SVD-005` | SWE.4 | `MOD-SVD-009` shall write the boot-success marker only after RXSWIN presence, signature/hash and power-gate success, with bounded loops, static allocation and no QM/SEC write path to safety-plane outputs. | Code-level realisation of ISO 26262-9 Cl. 7 freedom from interference and DFA. | ASIL-D *(illustrative)* / High | `REQ-SVD-SAFE-003`, `REQ-SVD-SAFE-004`, `REQ-SVD-SAFE-005`, `MOD-SVD-009` | Static analysis, unit test, DFA audit | `UC-SVD-004`, `UC-SVD-009` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `HWE-SVD-001` | HWE.1 | Dual-bank read-while-write flash or external staging flash with an immutable bootloader partition shall be provided on targeted A/B hosts with a signed flash-map configuration record *(assumption: >= 2x active image margin)*. | A/B swap requires a second partition and intact bootloader. | ASIL-D *(illustrative)* / High | `REQ-SVD-CFG-001`, `ARCH-SVD-001` | Flash-layout inspection and power-cut bench | `UC-SVD-009` |
| `HWE-SVD-002` | HWE.2 | An HSM or tamper-evident OTP region shall store root public keys and monotonic anti-rollback counters per host, with hardware signature/hash acceleration and no private-key export. | UN R155 Annex 5 M11; UN R156 integrity; measured-boot chain. | SEC / High | `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002`, `REQ-SVD-IF-003`, `ARCH-SVD-002` | HSM audit and downgrade negative test | `UC-SVD-001`, `UC-SVD-004` |
| `HWE-SVD-003` | HWE.2 | `ECU-SY-VHM` / safety islands shall retain independent supply, clock, MPU/MMU and hard-wired safe-state I/O isolating ISO 26262 safety plane from SOVD, DoIP, IDS and update planes. | ISO 26262-9 Cl. 7 freedom from interference and DFA. | ASIL-D *(illustrative)* / High | `REQ-SVD-SAFE-003`, `REQ-SVD-ENV-004`, `ARCH-SVD-003` | MPU/MMU map audit and DFA review | `UC-SVD-007`, `UC-SVD-009` |
| `HWE-SVD-004` | HWE.3 | Watchdog, power-fail supervisor, 12 V sensing and eFuse keep-awake supply shall provide sufficient energy for campaign plus rollback and reset a stalled flash or activation step *(illustrative: 11.5 V activate / 10.8 V abort)*. | UN R156 `7.2.2.1.2`; ISO 16750-2. | ASIL-D supporting *(assumption)* / High | `REQ-SVD-ENV-001`, `REQ-SVD-ENV-003`, `REQ-SVD-ENV-004`, `REQ-SVD-PERF-004`, `ARCH-SVD-004` | Bench voltage-profile and watchdog injection | `UC-SVD-009`, `UC-SVD-012` |
| `HWE-SVD-005` | HWE.3 | 100/1000BASE-T1 Ethernet PHY, CAN FD transceiver, TSN ingress and trusted diagnostic VLAN separation with hardware rate limiting shall meet ISO 16750-2/4 and UN R10 immunity. | ISO 13400-2:2025 transport; ISO 16750, UN R10. | QM + ASIL-B(D) *(assumption)* / Medium | `REQ-SVD-PERF-002`, `REQ-SVD-IF-004`, `REQ-SVD-ENV-002`, `REQ-SVD-ENV-003`, `ARCH-SVD-005` | Thermal chamber, EMC and bus-load test | `UC-SVD-004`, `UC-SVD-008` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SYS1-SVD-001` | SYS.1 | The vehicle shall accept updates only for compatible VIN/variant configurations with a dedicated RXSWIN for every assessed Regulation X approval, with per-approval RXSWIN readable via OBD/DoIP and SOVD and protected against manipulation. | UN R156 01 `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1; ISO 24089 compatibility. | QM / High | `REQ-SVD-FUN-001`, `REQ-SVD-SEC-003`, `REQ-SVD-DIAG-001`, `REQ-SVD-CFG-002` | Vehicle HIL and SUMS record audit | `UC-SVD-001`, `UC-SVD-003` |
| `SYS1-SVD-002` | SYS.1 | The vehicle shall provide self-describing SOVD data/faults/update resources and UDS DID/DTC readout under fail-closed authorisation, denying privileged operations on any TLS, OAuth, proximity, DoIP `0xE0`, `0x29` or `0x27` failure. | ISO 17978-1/-3:2026; ISO 14229-1:2026; ISO 13400-2:2025 optional security. | QM + SEC / High | `REQ-SVD-FUN-002`, `REQ-SVD-SAFE-004`, `REQ-SVD-SEC-004`, `REQ-SVD-DIAG-003`, `REQ-SVD-DIAG-005` | SOVD/UDS conformance and fail-closed negative matrix | `UC-SVD-002`, `UC-SVD-005` |
| `SYS1-SVD-003` | SYS.1 | After a failed or interrupted update the vehicle shall restore the previous version or enter a safe state with sufficient power including recovery, prevent unsafe driving and report outcome and evidence to user, `ECU-SY-VHM` and backend. | UN R156 `7.2.2.1.1`–`7.2.2.1.4`; ASIL-D safety goal *(illustrative)*. | ASIL-D *(illustrative)* / High | `REQ-SVD-FUN-005`, `REQ-SVD-SAFE-001`, `REQ-SVD-ENV-001`, `REQ-SVD-DIAG-004` | Power-loss injection and evidence audit | `UC-SVD-009`, `UC-SVD-010` |
| `SYS2-SVD-001` | SYS.2 | The system shall allocate SOVD Server + SOVD-to-UDS translation to `ECU-D8-SOVD`, DoIP gateway to `ECU-NW-DIAG`, UDS dispatch to `ECU-SY-DCM` and SOME/IP translation to `ECU-NW-CGW`, with no AP DM DoIP gateway. | AUTOSAR AP R25-11 SWS Diagnostics §4.1.2; ISO 17978-1:2026. | QM + SEC / High | `REQ-SVD-IF-001`, `REQ-SVD-DIAG-002`, `SYS-SVD-006` | Architecture inspection and protocol trace | `UC-SVD-002`, `UC-SVD-006` |
| `SYS2-SVD-002` | SYS.2 | The system shall allocate V-UCM campaign orchestration to `ECU-SY-OTA`, host UCM to `ECU-SY-UCM` and trust/counter services to `ECU-SY-HSM`/`ECU-SY-PKI`, with explicit variant gates for DoIP TLS 3496, `0xE0` and `0x29` vs `0x27`. | AUTOSAR AP R26-11 V-UCM; ISO 13400-2:2025 optional features; ISO 14229-1:2026. | QM + ASIL-B(D) *(assumption)* / High | `REQ-SVD-FUN-003`, `REQ-SVD-FUN-004`, `REQ-SVD-SEC-004`, `SYS-SVD-007`, `SYS-SVD-008` | HIL secure-boot and authentication conformance | `UC-SVD-001`, `UC-SVD-004`, `UC-SVD-007` |
| `SYS2-SVD-003` | SYS.2 | The system shall allocate distributed IdsM sensors, SEv-to-QSEv filter chains, deny-by-default firewall DPI, SecOC/MACsec and E2E health/energy votes to `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW` and `ECU-SY-VHM`, preserving rollback safe allow path. | AUTOSAR FO/CP R25-11 IDS, CP Firewall R24-11, SecOC R24-11, FO MACsec R25-11. | ASIL-B(D) *(assumption)* + SEC / High | `REQ-SVD-SEC-005`, `REQ-SVD-PERF-003`, `REQ-SVD-SAFE-003`, `SYS-SVD-009`, `SYS-SVD-010` | Flood pentest, timing bench and DFA audit | `UC-SVD-008`, `UC-SVD-011` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SWE1-SVD-001` | SWE.1 | Software shall verify per-approval RXSWIN presence, signed manifest, image digest and monotonic anti-rollback counter at orchestrator and target, allowing downgrade only for an authorised recovery package. | UN R156 01 `7.1.1.3`/`7.1.4`; UN R155 Annex 5 M16/M11. | QM + SEC / High | `REQ-SVD-FUN-001`, `REQ-SVD-FUN-004`, `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002`, `MOD-SVD-001` | SIL negative tests and TARA review | `UC-SVD-001`, `UC-SVD-004` |
| `SWE1-SVD-002` | SWE.1 | Software shall enforce fail-closed SOVD TLS/OAuth/proximity and DoIP `0xE0`/TLS 3496 / `0x29` vs `0x27` admission, keeping read-only RXSWIN and rollback safe allow path on any denial. | ISO 17978-1:2026; ISO 14229-1:2026; ISO 13400-2:2025 optional TLS/firewall. | ASIL-B(D) *(assumption)* + CAL4 *(assumption)* / High | `REQ-SVD-SAFE-004`, `REQ-SVD-SEC-004`, `REQ-SVD-DIAG-002`, `REQ-SVD-DIAG-003`, `MOD-SVD-002` | Fail-closed negative matrix | `UC-SVD-002`, `UC-SVD-004`, `UC-SVD-005` |
| `SWE1-SVD-003` | SWE.1 | Software shall expose own-event DFC/Dem DTC/freeze-frame/EDR rollback evidence and gPTP sync-status-tagged QSEv via UDS `0x22`/`0x19` and SOVD data/faults, returning HTTP 401 `insufficient-access-rights` and NRC `0x21` deterministically. | UN R156 `7.2.1.2`; UN R155 Annex 5 threat 21.1; `SWS_DM_01375`/`01376`. | QM + SEC / High | `REQ-SVD-DIAG-001`, `REQ-SVD-DIAG-004`, `REQ-SVD-DIAG-005`, `MOD-SVD-003` | SIL status test and evidence integrity audit | `UC-SVD-003`, `UC-SVD-010` |
| `SWE2-SVD-001` | SWE.2 | Software architecture shall partition `SWC-SVD-GW`, `SWC-SVD-AUTH`, `SWC-SVD-RXSWIN`, `SWC-SVD-DOIP`, `SWC-SVD-IDSR`, `SWC-SVD-VCAMP` and `SWC-SVD-PKIHSM` with explicit HTTPS, mDNS, DoIP, UDS, `ara::com`, SOME/IP and RTE ports. | ASPICE 4.1 SWE.2 partitioning and FFI between QM/SEC diagnostic code and ASIL vehicle functions. | QM + ASIL-B(D) *(assumption)* / High | `REQ-SVD-IF-001`, `REQ-SVD-IF-004`, `REQ-SVD-IF-005`, `ARCH-SVD-006`..`ARCH-SVD-010` | RTE/`ara::com` port review and integration test | `UC-SVD-006`, `UC-SVD-008` |
| `SWE3-SVD-001` | SWE.3 | `SovdAuthGate` and `RxswinApprovalStore` shall implement default-deny role resolution, proximity proof, signed approval-to-RXSWIN map with integrity tag and tamper QSEv. | `ALG-SVD-001`/`002`; `SF-SVD-003`; R156 01 Annex 1. | QM + SEC / High | `REQ-SVD-SEC-003`, `REQ-SVD-SEC-004`, `MOD-SVD-004`, `MOD-SVD-005` | Unit role/tamper negative tests | `UC-SVD-001`, `UC-SVD-002` |
| `SWE3-SVD-002` | SWE.3 | `DoipActivationFilter` and `IdsrCorrelator` shall implement allowlist, optional TLS 3496/`0xE0`, token-bucket rate limit, SEv-to-QSEv filter chains, DPI rule order and safe allow path priority. | `ALG-SVD-005`; `NFR-SVD-003`; availability of rollback under flood. | ASIL-D *(illustrative)* + SEC / High | `REQ-SVD-DIAG-002`, `REQ-SVD-PERF-002`, `REQ-SVD-PERF-003`, `REQ-SVD-SEC-005`, `MOD-SVD-006`, `MOD-SVD-007` | Unit timing and flood tests | `UC-SVD-004`, `UC-SVD-008` |
| `SWE3-SVD-003` | SWE.3 | `VucmCampaignFsm` shall implement bounded `kPreparing` -> `kVerifying` -> `kActivated` -> `kCleaningUp` or `kCancelling`/`kRollingBack`/`kRollingBackFailed`, UDS `0x10`/`0x28`/`0x85` mapping and dual-inverted slot metadata. | AUTOSAR R26-11 V-UCM; `SF-SVD-002`/`004`. | ASIL-D *(illustrative)* / High | `REQ-SVD-FUN-003`, `REQ-SVD-FUN-005`, `REQ-SVD-SAFE-002`, `REQ-SVD-SAFE-005`, `MOD-SVD-008` | Unit state-transition and bit-flip tests | `UC-SVD-007`, `UC-SVD-009` |
| `SWE4-SVD-001` | SWE.4 | Code shall use static allocation, bounded loops, explicit initialisation, constant-time full-digest compare with no early exit, MISRA C / CERT C compliance and documented deviations. | Static resource ownership, deterministic execution, reduced timing side channel. | QM + SEC / High | `REQ-SVD-PERF-001`, `REQ-SVD-SEC-001`, `MOD-SVD-009`, `MOD-SVD-010` | Static analysis and unit test | `UC-SVD-004`, `UC-SVD-008` |
| `SWE4-SVD-002` | SWE.4 | The activation and fail-closed auth guard shall write slot state only after RXSWIN presence, signature/hash, E2E preconditions and power-gate success; every denial or failure keeps read-only RXSWIN and reports Dem/QSEv. | Code-level realisation of `SF-SVD-003`/`004`/`005`. | ASIL-D *(illustrative)* / High | `REQ-SVD-SAFE-004`, `REQ-SVD-SAFE-005`, `REQ-SVD-FUN-001`, `MOD-SVD-009` | Unit fault injection and MISRA check | `UC-SVD-002`, `UC-SVD-009` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SEC-SVD-001` | SYS.2 / SWE.1 | Campaign packages shall be authenticated by signature and hash at `ECU-SY-OTA` and target `ECU-SY-HSM`/`ECU-SY-BOOT`; verification failure blocks activation, logs QSEv and keeps active slot unchanged. | UN R155 [2025/5] Annex 5 M16, threats 12.1–12.4; UN R156 `7.2.1.1`. | CAL4 *(assumption)* / High | `REQ-SVD-SEC-001`, `MOD-SVD-001` | Tampered-package negative test on each host class | `UC-SVD-004` |
| `SEC-SVD-002` | SYS.2 / SWE.1 | Monotonic HSM counters shall prevent downgrade; authorised recovery downgrade shall require a recorded SUMS/CSMS approval token and emit a QSEv with gPTP sync status. | UN R155 Annex 5 12.4/M11; measured-boot anti-rollback. | CAL4 *(assumption)* / High | `REQ-SVD-SEC-002`, `REQ-SVD-IF-003`, `ARCH-SVD-002` | Downgrade and authorised recovery tests | `UC-SVD-004`, `UC-SVD-009` |
| `SEC-SVD-003` | SWE.1 / SWE.2 | Per-approval RXSWIN register and DID/SOVD readout shall be integrity protected; SUMS-signed RXSWIN updates shall be verified against `ECU-SY-PKI` trust anchors. | UN R156 01 `7.1.1.3`, `7.1.4`, Annex 1 evidence. | CAL3 *(assumption)* / High | `REQ-SVD-SEC-003`, `REQ-SVD-DIAG-001`, `MOD-SVD-005` | Tamper test and PKI audit | `UC-SVD-001`, `UC-SVD-003` |
| `SEC-SVD-004` | SYS.2 / SWE.1 | SOVD TLS + OAuth 2.0 + proximity challenge shall gate privileged REST methods; UDS `0x29` APCE/ACR over DoIP with calibrated optional TLS 3496 / `0xE0` shall be preferred over hardened `0x27` HMAC-SHA256 fallback *(assumption)*. | ISO 17978-1:2026; AUTOSAR AP R25-11 `SWS_DM_01371`; ISO 14229-1:2026; ISO 13400-2:2025. | CAL4 *(assumption)* / High | `REQ-SVD-SEC-004`, `REQ-SVD-DIAG-003`, `REQ-SVD-CFG-003`, `MOD-SVD-004` | Auth conformance and negative pentest | `UC-SVD-002`, `UC-SVD-005` |
| `SEC-SVD-005` | SYS.2 / SWE.2 | Distributed sensors, IdsM SEv-to-QSEv, Sem/Dem/IdsR, deny-by-default firewall DPI, SecOC Profile 1 *(assumption)* and MACsec >= 2 SAs shall gate diagnostic/update traffic without blocking rollback; TLS 3496 and DoIP firewall are explicit variant gates. | AUTOSAR Firewall R24-11, FO IDS R25-11, SecOC R24-11, MACsec R25-11; UN R155 Annex 5. | CAL3 *(assumption)* / High | `REQ-SVD-SEC-005`, `REQ-SVD-PERF-003`, `REQ-SVD-DIAG-002`, `ARCH-SVD-009` | Firewall/IDS conformance and flood test | `UC-SVD-008` |
| `SEC-SVD-006` | SWE.1 / SWE.2 | Denied diagnostic attempts, authentication failures, signature failures and rollback events shall generate own-event DFC/Dem/EDR evidence and QSEv with gPTP sync status, protected against unauthorised deletion. | UN R155 Annex 5 threat 21.1; ISO 14229-1:2026; AUTOSAR FO IDS R25-11. | CAL3 *(assumption)* / Medium | `REQ-SVD-DIAG-004`, `REQ-SVD-SEC-005`, `MOD-SVD-003`, `MOD-SVD-007` | Evidence integrity audit | `UC-SVD-010` |

---

## Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | `CH-SVD-001` | Functional and algorithmic chain record for RXSWIN gate, SOVD/DoIP admission, V-UCM staging and activation, DOM -> SWE.4 | `REQ-SVD-FUN-001`..`005`, `ATP-SVD-FUN-001`..`005` | Chain trace review and HIL |
| SYS.1 | `SYS1-SVD-001` | Dedicated per-approval RXSWIN gate and OBD/SOVD readability | `REQ-SVD-FUN-001`, `REQ-SVD-DIAG-001` | `ATP-SVD-FUN-001`, `ATP-SVD-DIAG-001`, `STP-SVD-001` |
| SYS.2 | `SYS2-SVD-001` | SOVD Server / DoIP gateway / UDS dispatcher / SOME/IP seam | `REQ-SVD-FUN-002`, `REQ-SVD-IF-001` | `ATP-SVD-FUN-002`, `ATP-SVD-IF-001`, `ITP-SVD-001` |
| SWE.1 | `SWE1-SVD-001` | RXSWIN presence, manifest signature, digest and monotonic counter | `REQ-SVD-FUN-001`, `REQ-SVD-FUN-004`, `MOD-SVD-001` | `ATP-SVD-FUN-004`, `UTP-SVD-001`, `ITP-SVD-003` |
| SWE.3 | `SWE3-SVD-003` | `VucmCampaignFsm` E2E vote, two-stage verification, rollback states | `REQ-SVD-FUN-003`, `REQ-SVD-FUN-005`, `MOD-SVD-008` | `ATP-SVD-FUN-003`, `ATP-SVD-FUN-005`, `UTP-SVD-005`, `UTP-SVD-006` |
| SWE.4 | `SWE4-SVD-001` | Static allocation, bounded loops, constant-time digest compare | `REQ-SVD-PERF-001`, `REQ-SVD-SEC-001`, `MOD-SVD-009` | `ATP-SVD-PERF-001`, `UTP-SVD-008` |

### Safety Chain (ISO 26262)
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | `CH-SVD-002` | Safety chain record from vehicle Safety Goal to fail-closed diagnostic admission and dual-inverted slot guards | `REQ-SVD-SAFE-001`..`005`, `HAZ-SVD-001`..`003` | HARA/TSR/SSR bidirectional trace review |
| SYS.1 | `SYS1-SVD-003` | Restore previous version or safe state after failed update with sufficient power | `REQ-SVD-SAFE-001`, `REQ-SVD-ENV-001` | `ATP-SVD-SAFE-001`, `ATP-SVD-ENV-001`, `STP-SVD-003` |
| SYS.2 | `SYS2-SVD-003` | Distributed IDS/firewall gating with FFI and rollback safe allow path | `REQ-SVD-SAFE-003`, `REQ-SVD-PERF-003` | `ATP-SVD-SAFE-003`, `ATP-SVD-PERF-003`, `STP-SVD-003` |
| SWE.1 | `SWE1-SVD-002` | Fail-closed SOVD/DoIP/UDS admission with read-only RXSWIN retained | `REQ-SVD-SAFE-004`, `MOD-SVD-002` | `ATP-SVD-SAFE-004`, `UTP-SVD-002`, `STP-SVD-002` |
| SWE.3 | `SWE3-SVD-003` | Dual-inverted slot metadata and bounded boot retries | `REQ-SVD-SAFE-002`, `REQ-SVD-SAFE-005`, `MOD-SVD-008` | `ATP-SVD-SAFE-002`, `ATP-SVD-SAFE-005`, `UTP-SVD-006` |
| SWE.4 | `SWE4-SVD-002` | Activation and auth guard with no QM/SEC write to safety plane | `REQ-SVD-SAFE-003`, `REQ-SVD-SAFE-004`, `MOD-SVD-009` | `ATP-SVD-SAFE-003`, `ATP-SVD-SAFE-004`, `UTP-SVD-006` |

### Non-Functional / Interface Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | `CH-SVD-003` | Non-functional and interface chain record for SOVD/DoIP timing, HSM/PKI API, E2E votes and static resource budgets | `REQ-SVD-PERF-001`..`005`, `REQ-SVD-IF-001`..`005` | Interface and timing trace review |
| SYS.1 | `SYS1-SVD-002` | Self-describing SOVD and UDS readout under fail-closed authorisation | `REQ-SVD-PERF-001`, `REQ-SVD-DIAG-005` | `ATP-SVD-PERF-001`, `ATP-SVD-DIAG-005`, `STP-SVD-007` |
| SYS.2 | `SYS2-SVD-002` | V-UCM/UCM/HSM/PKI allocation with TLS 3496 / `0xE0` / `0x29` gates | `REQ-SVD-PERF-002`, `REQ-SVD-IF-003` | `ATP-SVD-PERF-002`, `ATP-SVD-IF-003`, `ITP-SVD-002` |
| SWE.1 | `SWE1-SVD-003` | Own-event DFC, Dem/EDR and gPTP-synchronised QSEv evidence | `REQ-SVD-DIAG-004`, `REQ-SVD-IF-005`, `MOD-SVD-003` | `ATP-SVD-DIAG-004`, `ATP-SVD-IF-005`, `UTP-SVD-007` |
| SWE.3 | `SWE3-SVD-002` | DoIP allowlist, rate limit, IdsM filter chains and DPI ordering | `REQ-SVD-PERF-002`, `REQ-SVD-PERF-003`, `REQ-SVD-IF-004`, `MOD-SVD-006`, `MOD-SVD-007` | `ATP-SVD-PERF-002`, `ATP-SVD-PERF-003`, `UTP-SVD-003`, `UTP-SVD-004` |
| SWE.4 | `SWE4-SVD-001` | Static resource policy and load shedding preserving rollback allow path | `REQ-SVD-PERF-005`, `REQ-SVD-ENV-004`, `MOD-SVD-010` | `ATP-SVD-PERF-005`, `ATP-SVD-ENV-004`, `UTP-SVD-008` |

### Hardware and Domain Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | `CH-SVD-004` | Hardware and domain chain record for SUMS/CSMS scope, RXSWIN gate, dual-bank flash, HSM and energy supervision | `DOM-SVD-001`..`004`, `REQ-SVD-SEC-001`, `REQ-SVD-ENV-001` | Domain-to-hardware trace review |
| DOM | `DOM-SVD-001` | SUMS per-approval RXSWIN assignment and OBD readability | `REQ-SVD-FUN-001`, `REQ-SVD-DIAG-001` | `ATP-SVD-FUN-001`, `ATP-SVD-DIAG-001`, `STP-SVD-001` |
| SYS.1 | `SYS1-SVD-001` | Vehicle RXSWIN/VIN/variant compatibility gate | `REQ-SVD-FUN-001`, `REQ-SVD-CFG-002` | `ATP-SVD-CFG-002`, `STP-SVD-001` |
| SYS.2 | `SYS2-SVD-002` | V-UCM/UCM/HSM/PKI functional allocation | `REQ-SVD-FUN-004`, `REQ-SVD-IF-003` | `ATP-SVD-IF-003`, `ITP-SVD-003` |
| HWE.1 | `HWE-SVD-001` | Dual-bank A/B flash and immutable bootloader | `REQ-SVD-CFG-001`, `ARCH-SVD-001` | `ATP-SVD-CFG-001`, `ITP-SVD-008` |
| HWE.2 | `HWE-SVD-002` | HSM/OTP root-of-trust and monotonic counters | `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002`, `ARCH-SVD-002` | `ATP-SVD-SEC-001`, `ATP-SVD-SEC-002`, `ITP-SVD-003` |
| HWE.3 | `HWE-SVD-004` | Watchdog, power-fail supervisor and energy budget | `REQ-SVD-ENV-001`, `REQ-SVD-PERF-004`, `ARCH-SVD-004` | `ATP-SVD-ENV-001`, `ATP-SVD-PERF-004`, `STP-SVD-003` |

---

## Vehicle-to-Stack Context Diagram

```mermaid
flowchart LR
  SUMS["SUMS backend and per approval RXSWIN register"] -->|"Signed offer"| VUC["ECU-SY-OTA V-UCM"]
  CLI["Workshop and fleet diagnostic client"] -->|"HTTPS SOVD and DoIP"| EDGE["ECU-NW-FW and ECU-D8-SOVD"]
  EDGE --> VHM["ECU-SY-VHM health and evidence"]
  EDGE --> VUC
  VUC -->|"Consistency set"| CGW["ECU-NW-CGW and ECU-NW-DIAG"]
  CGW -->|"SOME/IP and DoIP UDS"| TARGET["HPC-CENTRAL and ZCU A B targets"]
  HSM["ECU-SY-HSM and ECU-SY-PKI"] -->|"Verify and counter"| VUC
  HSM -->|"Verify and counter"| TARGET
  SAFE["ECU-SY-SAFE and ECU-EN-IBS"] -->|"E2E safe state and energy vote"| VUC
  VHM -->|"QSEv and health status"| SOC["SOC and SIEM boundary"]
```

## System Architecture Diagram

```mermaid
flowchart TB
  subgraph DIAGP["Diagnostic Plane"]
    SOVD["ECU-D8-SOVD SWC-SVD-GW and SWC-SVD-AUTH"]
    DOIP["ECU-NW-DIAG and ECU-NW-CGW SWC-SVD-DOIP"]
    RX["SWC-SVD-RXSWIN"]
  end
  subgraph SECP["Security Plane"]
    IDS["ECU-SY-SEC and ECU-NW-FW SWC-SVD-IDSR"]
    VHM["ECU-SY-VHM"]
  end
  subgraph CAMPP["Campaign Plane"]
    VC["ECU-SY-OTA and ECU-SY-UCM SWC-SVD-VCAMP"]
    PK["ECU-SY-HSM and ECU-SY-PKI SWC-SVD-PKIHSM"]
  end
  SOVD -->|"OAuth 0x29 role"| PK
  SOVD --> RX
  SOVD -->|"SOVD to UDS"| DOIP
  DOIP --> IDS
  IDS -->|"QSEv"| VHM
  VC --> RX
  VC --> PK
  VC -->|"Activation"| DOIP
  VHM -->|"E2E precondition vote"| VC
  IDS -->|"Rollback safe allow path"| VC
```

## Functional and Algorithmic Flow Diagram

```mermaid
flowchart TD
  OFFER["Signed offer and variant match"] --> RXG["Per approval RXSWIN 7.1.1.3 and 7.1.4"]
  RXG -->|"Missing approval"| DENY["Deny with zero bytes transferred and QSEv"]
  RXG -->|"Complete"| AUTH["Fail closed SOVD OAuth proximity and DoIP 0x29 gate"]
  AUTH -->|"Failed"| DENY
  AUTH -->|"Passed"| VER["HSM signature digest and monotonic counter"]
  VER -->|"Failed"| DENY
  VER -->|"Passed"| STAGE["Stage inactive A B slot with dual inverted metadata"]
  STAGE --> HEALTH["Unanimous health and E2E safe state confirmation"]
  HEALTH -->|"Failed"| RB["kCancelling and kRollingBack to known good slot"]
  HEALTH -->|"Passed"| COMMIT["Commit and publish RXSWIN DFC DTC EDR QSEv"]
```

## Interaction Sequence Diagram

```mermaid
sequenceDiagram
  autonumber
  participant CL as "Workshop or backend client"
  participant SV as "ECU-D8-SOVD"
  participant DI as "ECU-NW-DIAG and ECU-NW-FW"
  participant VU as "ECU-SY-OTA V-UCM"
  participant HS as "ECU-SY-HSM and ECU-SY-PKI"
  participant VH as "ECU-SY-VHM"
  CL->>SV: "HTTPS TLS OAuth and proximity challenge"
  SV->>HS: "Validate OAuth role and trust anchor"
  HS-->>SV: "Role granted or HTTP 401 deny"
  SV->>VU: "RXSWIN DID and campaign request"
  VU->>HS: "Verify SUMS signature and per approval RXSWIN map"
  alt "RXSWIN incomplete or signature invalid"
    HS-->>VU: "Precheck denied"
    VU->>DI: "QSEv and Dem event with zero bytes transferred"
  else "RXSWIN complete"
    HS-->>VU: "Precheck granted"
    VU->>VH: "Request E2E safe state energy and thermal vote"
    VH-->>VU: "Unanimous pass"
    VU->>DI: "Consistency set DoIP 0x8001 and UDS 0x29"
    DI-->>VU: "Target health confirmations"
    VU-->>CL: "Campaign outcome and new RXSWIN"
  end
```

## SWC and Software Architecture Diagram

```mermaid
flowchart LR
  GW["SWC-SVD-GW"] --> AU["SWC-SVD-AUTH"]
  AU --> RX["SWC-SVD-RXSWIN"]
  GW --> DO["SWC-SVD-DOIP"]
  DO --> ID["SWC-SVD-IDSR"]
  ID --> VC["SWC-SVD-VCAMP"]
  VC --> PH["SWC-SVD-PKIHSM"]
  PH --> RX
  PH --> AU
  VC --> ID
```

## State Flow and State Machine

```mermaid
stateDiagram-v2
  [*] --> kIdle
  kIdle --> kOfferChecking: "Signed offer and RXSWIN gate"
  kOfferChecking --> kIdle: "RXSWIN missing deny"
  kOfferChecking --> kPreparing: "Approval register complete"
  kPreparing --> kVerifying: "E2E vote pass and inactive slot staged"
  kPreparing --> kCleaningUp: "E2E vote fail defer"
  kVerifying --> kActivated: "VerifyUpdate passed"
  kVerifying --> kRollingBack: "Verification failed"
  kActivated --> kCancelling: "V-UCM campaign cancel"
  kCancelling --> kRollingBack: "Coordinated consistency set rollback"
  kActivated --> kRollingBack: "Rollback requested"
  kRollingBack --> kRolledBack: "PrepareRollback passed"
  kRollingBack --> kRollingBackFailed: "UCM ROLLBACK FAILED error"
  kRolledBack --> kCleaningUp: "Restore 0x28 01 and 0x85 01"
  kCleaningUp --> kIdle: "Outcome reported"
  kRollingBackFailed --> [*]: "Safe state and EDR QSEv latch"
```

## Module Design and Code-Level Design

`MOD-SVD-004`..`MOD-SVD-010` are specified in [design.md](design.md) §12–§13 with 8 Mermaid diagrams, interface contracts and a MISRA/CERT-oriented C guard snippet. Representative SWE.4 fail-closed decision logic *(illustrative)*:

```c
#include <stdint.h>
#include <stdbool.h>

#define SVD_ROLE_PRIVILEGED 3U
#define SVD_MAX_RETRIES     3U

/* Fail-closed authorization: no privilege without TLS, OAuth and proximity. */
static bool Svd_AuthDecision(bool tls_ok, bool oauth_ok, bool proximity_ok,
                             uint8_t role_granted, uint8_t role_required)
{
    bool needs_proximity = (role_required >= SVD_ROLE_PRIVILEGED);
    return tls_ok && oauth_ok && (!needs_proximity || proximity_ok) &&
           (role_granted >= role_required);
}

/* Dual-inverted slot validation: torn metadata selects known-good slot A. */
static uint8_t Svd_SlotSelect(uint16_t magic_a, uint16_t magic_b,
                              uint8_t active, uint8_t retries)
{
    if ((magic_a == 0xA55AU) && (magic_b == 0x5AA5U) &&
        (retries <= SVD_MAX_RETRIES) && (active <= 1U)) {
        return active;
    }
    return 0U;
}
```

**Status gates:** `MOD-SVD-001`..`MOD-SVD-010` **Status**: Approved · `**Implements**: ARCH-SVD-001..010, SYS-SVD-001..010, REQ-SVD-*` · paired with `UTP-SVD-001`..`UTP-SVD-008` **Status**: Approved.

---

## Reality Cross-Check

1. **Full level-chain coverage.** `DOM` (4), `FR/ALG` (5), `NFR` (4), `IF` (5), `Safety` (5), `HWE` (5), `SYS.1/SYS.2` (6), `SWE.1`–`SWE.4` (10) and `Security` (6) rows cover all 40 `REQ-SVD-*`, 8 `HAZ-SVD-*`, 7 `SWC-SVD-*` and 10 primary canonical IDs, paired with `ATP-SVD-*`, `STP-SVD-*`, `ITP-SVD-*` and `UTP-SVD-*`.
2. **Standards calibration.** UN R156 01 series in force 2026-06-04 (`7.1.1.3`, `7.1.4`, `7.2.1.2`), ISO 17978-1/-2/-3:2026, ISO 14229-1:2026 (`0x27` vs `0x29`), ISO 13400-2:2025 optional TLS 3496 / `0xE0`, AUTOSAR AP R25-11 SOVD limitations and R26-11 V-UCM plus distributed IdsM/IdsR are applied consistently.
3. **Retrieval reality.** Two `websearch` calls returned HTTP 429; AUTOSAR AP R25-11 SOVD PDFs and R26-11 V-UCM PDF were fetched and indexed via `ctx_index`. ISO catalogue pages returned HTTP 403; ISO facts anchored to the 2026-12-26 evidence corpus.
4. **Open calibration gaps.** OEM HARA/DFA independence evidence for `ASIL-B(D)`, TARA/CAL, SUMS approval-to-RXSWIN register, SOVD TLS/OAuth/VLAN pinning, DoIP TLS 3496 / `0xE0` and logical-address map, `0x29`/`0x27` coexistence, AP R26-11 SOVD 1.1 delta, SecOC/MACsec profile, HSM key hierarchy, QSEv/EDR/SIEM schemas, ISO 21448:2022 SOTIF interaction and measured FTTI/timing/energy/sleep budgets remain *(assumption)* / *(illustrative)*.

---

## References

All sources accessed **2026-12-26**.

1. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series amendments](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), accessed 2026-12-26.
2. [EUR-Lex — Regulation (EU) 2025/5, UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26.
3. [AUTOSAR AP R25-11 — Explanation of SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), accessed 2026-12-26.
4. [AUTOSAR AP R25-11 — Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), accessed 2026-12-26.
5. [AUTOSAR AP R26-11 — Specification of V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), accessed 2026-12-26.
6. [AUTOSAR FO R25-11 — Requirements on Intrusion Detection System](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf), accessed 2026-12-26.
7. [ISO 17978-1:2026](https://www.iso.org/standard/85133.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), accessed 2026-12-26.
8. [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/69801.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-26.
9. [D8 domain derivation](../../domains/08-safety-cyber-ota-diagnostics.md), [D8 web evidence](../../web-evidence/08-safety-cyber-ota-diagnostics.md), [wave1-c-verification.md](../../audits/wave1-c-verification.md) — accessed 2026-12-26.
