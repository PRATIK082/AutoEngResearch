# Level Chain: 102 — SDV OTA Software Campaign, A/B Rollback and RXSWIN Gate

**Status**: Approved  
**Feature Branch**: `research/domain-ecu-vmodel-deep-research`  
**Feature ID**: `102-sdv-ota-rollback-campaign`  
**Created**: 2026-12-26  
**Level chain**: DOM -> SYS.1 -> SYS.2 -> HWE.1/HWE.2/HWE.3 -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors**: `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-CGW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `ECU-IF-TEL`  
**Supporting canonical anchors**: `ECU-SY-UCM`, `ECU-SY-HSM`, `ECU-SY-BOOT`, `ECU-SY-VHM`, `ECU-SY-PKI`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-SAFE`, `ECU-SY-SOC`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-NW-SW`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-CH-EPB`  
**Companion artefacts**: [specification.md](specification.md) · [plan.md](plan.md) · [tasks.md](tasks.md) · [design.md](design.md) · [traceability-matrix.md](traceability-matrix.md)  
**Normative basis**: Automotive SPICE 4.1, ISO 26262:2018, ISO/SAE 21434:2021, ISO 24089:2023 + Amd 1:2024, UN R155 [2025/5], UN R156 + 01 series (in force 2026-06-04), AUTOSAR R24-11/R25-11, MISRA C / CERT C.

---

## Scope and assumptions

This level chain decomposes the SDV OTA software campaign from regulatory domain intent to guarded C code: per-approval RXSWIN preconditions (UN R156 01 series `7.1.1.3` and `7.1.4`), V-UCM campaign orchestration, TLS 1.3 tunnel via `ECU-IF-TEL`, DoIP/SOME/IP gateway distribution, SecOC/MACsec/firewall/IDS gating, A/B inactive-slot staging, atomic activation, rollback to previous version or safe state (UN R156 `7.2.2.1.1`–`7.2.2.1.3`), and UDS/SOVD diagnostics. All ASIL, CAL, FTTI, timing, voltage, power and storage figures not quoted from a cited standard are *(illustrative)* or *(assumption)* pending OEM HARA, TARA, SUMS calibration and measured WCET/rollback data. No single ECU holds R155/R156 type approval; those approvals apply to manufacturer CSMS/SUMS and vehicle type.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `DOM-OTA-001` | DOM | The manufacturer shall operate a Software Update Management System that assigns a dedicated RXSWIN to every Regulation X type approval whose type-approval-relevant software is updated, and shall not execute updates on registered 01-series vehicles unless every assessed approval has an RXSWIN. | UN R156 01 series `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1 and 2028/2030 original-series transitional provisions. | QM / High | `REQ-OTA-FUN-001`, `REQ-OTA-DIAG-001`, `REQ-OTA-SEC-003`, `REQ-OTA-CFG-002`; [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) | SUMS process audit and RXSWIN register sampling | `UC-OTA-001`, `UC-OTA-009` |
| `DOM-OTA-002` | DOM | Software update procedures shall protect authenticity and integrity end to end, protect provider signing keys, and mitigate update and diagnostic threats through CSMS monitoring and incident response. | UN R155 [2025/5] Annex 5 threats 12.1–12.4, 13.1, 18.3, 21.1 with M16/M11/M3; ISO/SAE 21434:2021 [RQ-09-03] and Clause 13. | QM / High | `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002`, `REQ-OTA-SEC-005`, `REQ-OTA-DIAG-004`; [EUR-Lex 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) | TARA review, negative package test, QSEv audit | `UC-OTA-004`, `UC-OTA-010` |
| `DOM-OTA-003` | DOM | The OEM shall define organisational and project-level software update engineering covering campaign compatibility, vehicle configuration, update-package assembly, deployment and rollback/safe-state evidence. | ISO 24089:2023 + Amd 1:2024 is technology-neutral and supports SUMS evidence; R156 does not prescribe A/B slots. | QM / High | `REQ-OTA-CFG-001`, `REQ-OTA-CFG-002`, `REQ-OTA-CFG-004`; [ISO 24089:2023](https://www.iso.org/standard/77796.html) | ISO 24089 gap audit and configuration inspection | `UC-OTA-001`, `UC-OTA-013` |
| `DOM-OTA-004` | DOM | After a failed or interrupted OTA update the vehicle shall restore the previous version or enter a safe state, with sufficient power including recovery, prevention of unsafe driving and user information before and after execution. | UN R156 `7.2.2.1.1`–`7.2.2.1.4`; ISO 26262 HARA for activation and rollback hazards. | ASIL-D *(illustrative)* / High | `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-001`, `REQ-OTA-ENV-001`, `HAZ-OTA-001`, `HAZ-OTA-003`; [R156 base](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) | Vehicle HIL power-cut test and HMI review | `UC-OTA-008`, `UC-OTA-011` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `ALG-OTA-001` | SYS.2 / SWE.1 | `SWC-OTA-RXSWIN` shall verify a signed per-approval RXSWIN map against VIN and variant before any package byte is transferred, and deny the campaign when any assessed approval lacks a dedicated RXSWIN. | UN R156 01 `7.1.1.3`/`7.1.4`; RXSWIN is a per-approval identifier, not a single vehicle version string. | QM / High | `REQ-OTA-FUN-001`, `REQ-OTA-CFG-002`, `MOD-OTA-006` | Manifest negative test and SUMS register diff | `UC-OTA-001` |
| `ALG-OTA-002` | SWE.1 / SWE.3 | `SWC-OTA-CAMPAIGN` shall evaluate unanimous standstill, parking brake, battery state of charge, voltage, thermal, free inactive slot and safety-fault preconditions with debounce and hysteresis, deferring on any failed E2E check. | R156 `7.2.2.5` preconditions and ISO 26262-6 E2E practice; avoids activation on stale or corrupted signals. | ASIL-B(D) *(assumption)* / High | `REQ-OTA-FUN-002`, `REQ-OTA-IF-002`, `MOD-OTA-002`, `MOD-OTA-004` | HIL precondition fault injection | `UC-OTA-002` |
| `ALG-OTA-003` | SWE.3 | `SWC-OTA-TUNNEL` and `SWC-OTA-CAMPAIGN` shall perform resumable chunked transfer with per-chunk hash and full-package two-stage signature/digest verification via `ECU-SY-HSM`, plus delta base-version applicability check with full-package fallback. | R156 `7.2.1.1` authenticity and integrity; prevents partial package staging. | QM + SEC / High | `REQ-OTA-FUN-003`, `REQ-OTA-FUN-004`, `REQ-OTA-CFG-002`, `MOD-OTA-004` | Network-loss and tampered-chunk tests | `UC-OTA-003`, `UC-OTA-013` |
| `ALG-OTA-004` | SYS.2 / SWE.3 | `SWC-OTA-GWDIST` shall distribute packages only to the signed consistency set over SOME/IP and DoIP/UDS, suppressing programming frames to non-targets and translating CAN FD/Ethernet addressing in `ECU-NW-CGW`. | AUTOSAR V-UCM R24-11 campaign coordination; a mismatched target must never be programmed. | ASIL-D gateway *(illustrative)* / High | `REQ-OTA-FUN-005`, `REQ-OTA-IF-001`, `MOD-OTA-007` | Multi-ECU HIL bus trace | `UC-OTA-005` |
| `ALG-OTA-005` | SYS.2 / SWE.3 | `SWC-OTA-SLOTMGR` shall write only the inactive A/B slot with dual-inverted primary/complement metadata and bounded boot-attempt counter *(illustrative: 3)*, selecting the previous slot on torn metadata or exhausted retries. | AUTOSAR UCM R24-11 `ProcessSwPackage`/`Activate`/`Finish`/`Rollback`; A/B fallback keeps active slot bootable. | ASIL-D *(illustrative)* / High | `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-004`, `MOD-OTA-005` | Unit bit-flip and power-cut injection | `UC-OTA-006`, `UC-OTA-008` |
| `ALG-OTA-006` | SYS.2 / SWE.3 | `SWC-OTA-CAMPAIGN` and `SWC-OTA-WATCHDOG` shall commit only after unanimous `VerifyUpdate` health checks and shall invoke V-UCM `kCancelling` / `PrepareRollback` across the activated consistency set on any failure. | R156 `7.2.2.1.1` and AUTOSAR V-UCM `kRollingBackFailed` semantics. | ASIL-D *(illustrative)* / High | `REQ-OTA-SAFE-002`, `REQ-OTA-FUN-006`, `MOD-OTA-008` | Multi-target HIL with one failing target | `UC-OTA-007`, `UC-OTA-012` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `NFR-OTA-001` | SYS.1 / SYS.2 | Campaign task period 20 ms, verification WCET <= 15 ms per slice, RAM <= 8 KiB, >= 40 % *(illustrative)* spare backbone capacity, and deferred sleep-current budget shall not degrade driving functions. | R156 `7.2.2.3`; deterministic resource ownership for mixed-criticality hosts. | QM + ASIL-B(D) *(assumption)* / High | `REQ-OTA-PERF-001`, `MOD-OTA-010` | WCET measurement and bus-load bench | `UC-OTA-003`, `UC-OTA-005` |
| `NFR-OTA-002` | SYS.2 / HWE.1-3 | Dual-bank A/B flash approximately doubles updated-partition storage; download, verify, write, activate and recovery energy including rollback reserve shall be budgeted per variant *(assumption: >= 2x active image size per A/B host)*. | R156 `7.2.2.1.2` sufficient power including recovery; A/B flash cost. | QM / High | `REQ-OTA-CFG-001`, `REQ-OTA-ENV-001`, `ARCH-OTA-001`, `ARCH-OTA-004` | Flash-map review and voltage-profile bench | `UC-OTA-006`, `UC-OTA-008` |
| `NFR-OTA-003` | SYS.2 / SWE.3 | Local IDS detection and rate limiting shall complete within <= 10 ms *(assumption)* and store-and-forward QSEv upload within <= 15 min *(assumption)* without blocking the rollback safe allow path. | UN R155 continual monitoring; ITU-T X.1375 in-vehicle IDS guidance. | SEC / High | `REQ-OTA-PERF-002`, `REQ-OTA-SEC-005`, `REQ-OTA-CFG-003`, `SWC-OTA-SECURITY` | IDS timing bench and flood pentest | `UC-OTA-010` |
| `NFR-OTA-004` | SWE.3 / SWE.4 | DoIP routing activation and SOME/IP forwarding shall meet calibrated P2/P2* timing *(illustrative: P2 50 ms, P2* 5000 ms)* with firewall DPI overhead <= 5 ms *(illustrative)* per routed frame. | ISO 13400-2:2025 and ISO 14229-2:2021 session timing under concurrent traffic. | ASIL-D gateway *(illustrative)* / Medium | `REQ-OTA-PERF-003`, `REQ-OTA-DIAG-002`, `MOD-OTA-007` | Gateway load test | `UC-OTA-005`, `UC-OTA-009` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `IF-OTA-001` | SYS.2 / SWE.2 | `ECU-IF-TEL` shall provide certificate-pinned TLS 1.3 mTLS to the backend and publish status over SOME/IP; `ECU-NW-CGW` shall expose SOME/IP service distribution and DoIP/UDS/ISO-TP translation to `ZCU-FL/FR/RL/RR` and `HPC-CENTRAL`. | AUTOSAR AP R24-11 `ara::com` and V-UCM backend interfaces; ISO 13400-2:2025 routing. | QM + SEC / High | `REQ-OTA-IF-001`, `REQ-OTA-FUN-005`, `ARCH-OTA-008`, `ARCH-OTA-010` | Interface integration test | `UC-OTA-003`, `UC-OTA-005` |
| `IF-OTA-002` | SYS.2 / SWE.1 | Precondition and safe-state signals shall carry AUTOSAR E2E CRC, sequence counter and DataID with freshness timeout *(illustrative: 100 ms)*; a failed check shall defer activation and set a Dem event. | ISO 26262-6 E2E practice; activation must not proceed on stale signals. | ASIL-D *(illustrative)* / High | `REQ-OTA-IF-002`, `REQ-OTA-SAFE-002`, `MOD-OTA-002` | E2E fault injection | `UC-OTA-002` |
| `IF-OTA-003` | SYS.2 / SWE.2 | `ECU-SY-HSM` shall expose a PKCS#11-like internal API for verify, hash, monotonic counter read/increment and boot measurement to `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-PKI`, `ECU-SY-SEC` and zone bootloaders, with private keys non-exportable. | UN R155 Annex 5 M11 key protection and measured-boot chain. | SEC / High | `REQ-OTA-IF-003`, `REQ-OTA-SEC-002`, `ARCH-OTA-002` | HSM API and key-custody audit | `UC-OTA-004` |
| `IF-OTA-004` | SYS.2 / SWE.2 | CAN FD PDU traffic shall use SecOC Profile 1 (`24Bit-CMAC-8Bit-FV`) *(assumption)* and Ethernet switch-to-host hops shall use MACsec GCM-AES-128/256 with >= 2 SAs for hitless SAK rotation; byte order and S2S translation shall be explicit in `ECU-NW-CGW`. | AUTOSAR CP SecOC R24-11 and FO MACsec R25-11; point-to-point L2 and PDU protection scopes differ. | ASIL-D *(illustrative)* + SEC / High | `REQ-OTA-IF-004`, `REQ-OTA-SEC-004`, `ARCH-OTA-010` | Bus trace and SAK rotation test | `UC-OTA-005`, `UC-OTA-010` |
| `IF-OTA-005` | SWE.1 / SWE.2 | `ECU-SY-DCM` shall expose RXSWIN, versions, integrity data, DTC/freeze frame and campaign history via UDS `0x22`/`0x19` on OBD/DoIP and via SOVD data/faults/software-update APIs with authorization. | UN R156 `7.2.1.2` and 01 Annex 1 readability; AUTOSAR AP Diagnostics R24-11 SOVD. | QM + SEC / High | `REQ-OTA-DIAG-001`, `REQ-OTA-IF-005`, `MOD-OTA-003` | Tester readout and SOVD conformance | `UC-OTA-009` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SF-OTA-001` | SYS.1 | **Safety Goal:** an OTA download, verification, installation, activation or rollback shall not lead to unsafe driving, unintended drive-away or hazardous loss of safety-relevant functions; FTTI <= 500 ms *(illustrative)*. | Vehicle HARA for activation and rollback hazards; R156 `7.2.2.3` prevention of unsafe driving. | ASIL-D *(illustrative)* / High | `REQ-OTA-SAFE-001`, `HAZ-OTA-001`, `HAZ-OTA-002` | HARA/FTA link and vehicle safe-state test | `UC-OTA-007`, `UC-OTA-008` |
| `SF-OTA-002` | SYS.2 | **TSR:** activation shall occur only after a verified safe state and energy reserve; if any consistency-set target fails health checks, all activated clusters shall roll back or the vehicle shall enter a safe state. | R156 `7.2.2.1.1`–`7.2.2.1.3`; AUTOSAR V-UCM `kCancelling`. | ASIL-D / ASIL-B(D) *(assumption)* / High | `REQ-OTA-SAFE-002`, `REQ-OTA-FUN-002`, `SYS-OTA-003` | Multi-target HIL fault injection | `UC-OTA-007`, `UC-OTA-012` |
| `SF-OTA-003` | SWE.1 | **SSR:** E2E-protected preconditions, slot-state plausibility and energy measurements shall be verified before commit; a failed check shall defer activation, keep the active slot unchanged and report a Dem event. | ISO 26262-6 Annex D/E E2E and independent monitoring practice. | ASIL-B(D) *(assumption)* / High | `REQ-OTA-IF-002`, `REQ-OTA-SAFE-003`, `MOD-OTA-002` | SIL fault injection and MPU/MMU audit | `UC-OTA-002` |
| `SF-OTA-004` | SWE.3 | `MOD-OTA-005` shall store active/pending slot markers and boot-attempt counters dual-inverted, bound retries to 3 *(illustrative)*, and select the previous slot on torn metadata or power loss during write. | Dual-inverted storage detects single-word corruption; prevents repeated boots of a non-bootable image. | ASIL-D *(illustrative)* / High | `REQ-OTA-SAFE-004`, `REQ-OTA-FUN-006`, `MOD-OTA-005` | Unit bit-flip and power-cut injection | `UC-OTA-006`, `UC-OTA-008` |
| `SF-OTA-005` | SWE.4 | `MOD-OTA-009` shall write the boot-success marker only after full-digest verification, RXSWIN presence and power-gate success, with bounded loops, static allocation and no write path from QM security/update code to safety-plane outputs. | Code-level realisation of ISO 26262-9 Clause 7 freedom from interference and dependent failure analysis. | ASIL-D *(illustrative)* / High | `REQ-OTA-SAFE-003`, `REQ-OTA-SAFE-004`, `REQ-OTA-SEC-001`, `MOD-OTA-009` | Static analysis, unit test, DFA audit | `UC-OTA-004`, `UC-OTA-008` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `HWE-OTA-001` | HWE.1 | Dual-bank read-while-write flash or external staging flash with an immutable bootloader partition shall be provided on `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR` and `ECU-IF-TEL` with a signed flash-map configuration record. | A/B swap requires a second partition and intact bootloader *(assumption: >= 2x active image margin)*. | ASIL-D *(illustrative)* / High | `REQ-OTA-CFG-001`, `ARCH-OTA-001` | Flash-layout inspection and power-cut bench | `UC-OTA-006` |
| `HWE-OTA-002` | HWE.2 | An HSM or tamper-evident OTP region shall store the root public key and monotonic anti-rollback counters per A/B host, with hardware signature/hash acceleration and no private-key export. | UN R155 Annex 5 M11; R156 download integrity; measured boot chain. | SEC / High | `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002`, `REQ-OTA-IF-003`, `ARCH-OTA-002` | HSM audit and downgrade negative test | `UC-OTA-004` |
| `HWE-OTA-003` | HWE.2 | `ECU-SY-SAFE` and zone safety islands shall retain independent supply, clock, memory protection and hard-wired safe-state I/O, isolating the ISO 26262 safety plane from the update, diagnostic and connectivity plane. | ISO 26262-9 Clause 7 freedom from interference and dependent failure analysis. | ASIL-D *(illustrative)* / High | `REQ-OTA-SAFE-003`, `ARCH-OTA-003` | MPU/MMU map audit and DFA review | `UC-OTA-007`, `UC-OTA-008` |
| `HWE-OTA-004` | HWE.3 | A watchdog and power-fail supervisor with `ECU-EN-IBS` sensing and `ECU-EN-EFUSE` keep-awake supply shall provide sufficient energy for campaign completion plus recovery and reset a stalled flash or activation step. | R156 `7.2.2.1.2`; voltage thresholds *(illustrative: 11.5 V activate floor, 10.8 V abort floor)*. | ASIL-D supporting *(assumption)* / High | `REQ-OTA-ENV-001`, `REQ-OTA-ENV-003`, `REQ-OTA-PERF-004`, `ARCH-OTA-004` | Bench voltage-profile and watchdog injection | `UC-OTA-008` |
| `HWE-OTA-005` | HWE.3 | Update transport PHYs (CAN FD ISO 11898, Ethernet 1000BASE-T1, LIN where used) shall meet ISO 16750-2/4 and UN R10 EMC immunity with thermal headroom *(illustrative: 5–15 W additional host power)* so disturbance cannot interrupt a write without watchdog fallback. | UN R10 EMC, ISO 16750 environmental and power requirements. | QM + ASIL-B(D) *(assumption)* / Medium | `REQ-OTA-ENV-002`, `REQ-OTA-ENV-003`, `ARCH-OTA-004` | Thermal chamber and EMC test | `UC-OTA-003`, `UC-OTA-008` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SYS1-OTA-001` | SYS.1 | The vehicle shall accept updates only for compatible VIN/variant configurations with a dedicated RXSWIN for every assessed Regulation X approval, and shall inform the user of purpose, changes, duration and unavailable functions before execution. | UN R156 01 `7.1.1.3`, `7.1.4`, `7.2.2.2`; ISO 24089 compatibility assessment. | QM / High | `REQ-OTA-FUN-001`, `REQ-OTA-CFG-002`, `REQ-OTA-SEC-003` | Vehicle HIL and SUMS record audit | `UC-OTA-001`, `UC-OTA-011` |
| `SYS1-OTA-002` | SYS.1 | The vehicle shall maintain readable RXSWIN, installed versions, integrity validation data and campaign history via OBD/DoIP and SOVD, and reject any package whose authenticity or integrity cannot be verified. | UN R156 `7.2.1.1`, `7.2.1.2` and 01 Annex 1; R155 Annex 5 M16. | QM + SEC / High | `REQ-OTA-DIAG-001`, `REQ-OTA-SEC-001`, `REQ-OTA-IF-005` | OBD/DoIP readout and tampered-package test | `UC-OTA-009` |
| `SYS1-OTA-003` | SYS.1 | After a failed or interrupted update the vehicle shall restore the previous software version or enter a safe state with sufficient power including recovery, prevent unsafe driving and report the outcome to user and backend. | UN R156 `7.2.2.1.1`–`7.2.2.1.4`; ASIL-D safety goal *(illustrative)*. | ASIL-D *(illustrative)* / High | `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-001`, `REQ-OTA-ENV-001` | Power-loss injection and HMI report check | `UC-OTA-008`, `UC-OTA-011` |
| `SYS2-OTA-001` | SYS.2 | The system shall allocate V-UCM campaign orchestration to `ECU-SY-OTA` on `HPC-CENTRAL`, host UCM/secure boot to `HPC-CENTRAL` and `ZCU-FL/FR/RL/RR`, and gateway distribution to `ECU-NW-CGW` with a signed consistency set. | AUTOSAR R24-11 UCM (document 888) and V-UCM (document 1090) split. | QM + ASIL-B(D) *(assumption)* / High | `REQ-OTA-FUN-001`, `REQ-OTA-FUN-005`, `SYS-OTA-006` | Architecture inspection and multi-target HIL | `UC-OTA-001`, `UC-OTA-005` |
| `SYS2-OTA-002` | SYS.2 | The system shall allocate the backend TLS 1.3 mTLS tunnel to `ECU-IF-TEL`, explicit TLS 3496 / `0xE0` diagnostic gates to `ECU-NW-DIAG`, and firewall/SecOC/MACsec/IdsM to `ECU-NW-FW` and `ECU-SY-SEC`, with a rollback safe allow path. | ISO 13400-2:2025 marks TLS and DoIP firewall optional; AUTOSAR UCM provides no client authentication. | SEC / High | `REQ-OTA-SEC-004`, `REQ-OTA-SEC-005`, `REQ-OTA-DIAG-002`, `SYS-OTA-007`, `SYS-OTA-008` | Protocol conformance and pentest | `UC-OTA-003`, `UC-OTA-010` |
| `SYS2-OTA-003` | SYS.2 | The system shall allocate E2E-protected safe-state, energy and thermal votes to `ECU-SY-SAFE`, `ECU-EN-IBS`, `ECU-EN-EFUSE` and `ECU-SY-VHM`, enforcing separation from the update plane under ISO 26262-9 Clause 7. | R156 `7.2.2.1.2`, `7.2.2.5`; dependent failure analysis prerequisite. | ASIL-D *(illustrative)* / High | `REQ-OTA-SAFE-003`, `REQ-OTA-IF-002`, `REQ-OTA-ENV-002`, `SYS-OTA-009`, `SYS-OTA-010` | HIL fault injection and DFA audit | `UC-OTA-002`, `UC-OTA-012` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SWE1-OTA-001` | SWE.1 | Software shall verify RXSWIN presence, signed manifest, image digest and monotonic anti-rollback counter at the orchestrator and again at the target secure boot chain, allowing downgrade only for an authorised recovery package. | End-to-end trust across a compromised gateway; R155 Annex 5 M16/M11. | QM + SEC / High | `REQ-OTA-FUN-001`, `REQ-OTA-FUN-004`, `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002`, `MOD-OTA-001` | SIL negative tests and TARA review | `UC-OTA-001`, `UC-OTA-004` |
| `SWE1-OTA-002` | SWE.1 | Software shall expose per-target download, staging, activation, health and rollback status, set Dem/EDR evidence on failure, and report RXSWIN and campaign history via UDS DID and SOVD. | R156 `7.2.1.2` and `7.2.2.4`; UN R155 forensic logging. | QM + ASIL-B *(illustrative)* / High | `REQ-OTA-DIAG-001`, `REQ-OTA-DIAG-003`, `REQ-OTA-DIAG-004`, `MOD-OTA-003` | SIL status test and Dem/EDR inspection | `UC-OTA-009`, `UC-OTA-011` |
| `SWE2-OTA-001` | SWE.2 | Software architecture shall partition `SWC-OTA-CAMPAIGN`, `SWC-OTA-SLOTMGR`, `SWC-OTA-RXSWIN`, `SWC-OTA-GWDIST`, `SWC-OTA-WATCHDOG`, `SWC-OTA-SECURITY` and `SWC-OTA-TUNNEL` with explicit `ara::com`, SOME/IP, DoIP, UDS and RTE ports. | ASPICE 4.1 SWE.2 partitioning and freedom from interference between QM update code and ASIL vehicle functions. | QM + ASIL-B(D) *(assumption)* / High | `REQ-OTA-IF-001`, `REQ-OTA-IF-004`, `REQ-OTA-IF-005`, `ARCH-OTA-005`..`ARCH-OTA-010` | RTE/ara::com port review and integration test | `UC-OTA-005`, `UC-OTA-010` |
| `SWE3-OTA-001` | SWE.3 | `CampaignOrchestrator` shall implement a bounded state machine with chunk accumulation, RXSWIN gate, two-stage verification, cancellation and `kRollingBackFailed` production-error handling before any boot-flag modification. | Detailed design of `ALG-OTA-001`..`004` and `ALG-OTA-006`. | QM + SEC / High | `REQ-OTA-FUN-002`, `REQ-OTA-FUN-003`, `REQ-OTA-DIAG-003`, `MOD-OTA-004` | Unit state-transition and negative tests | `UC-OTA-002`, `UC-OTA-012` |
| `SWE3-OTA-002` | SWE.3 | `SlotManager` shall maintain dual-inverted active/pending slot metadata and bounded boot-attempt counters, selecting the previous slot on power loss, torn metadata or retry exhaustion. | Detailed design of `SF-OTA-004` and `ALG-OTA-005`. | ASIL-D *(illustrative)* / High | `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-004`, `MOD-OTA-005` | Unit bit-flip and reset injection | `UC-OTA-006`, `UC-OTA-008` |
| `SWE3-OTA-003` | SWE.3 | `RxswinDidStore` shall hold a signed approval-to-RXSWIN map with integrity tag and monotonic generation counter, refusing DID writes from non-SUMS actors and emitting a QSEv on tampering. | UN R156 01 Annex 1 manipulation protection and `7.1.4` precondition. | QM + SEC / High | `REQ-OTA-FUN-001`, `REQ-OTA-SEC-003`, `REQ-OTA-DIAG-001`, `MOD-OTA-006` | Unit tamper test and DID conformance | `UC-OTA-001`, `UC-OTA-009` |
| `SWE3-OTA-004` | SWE.3 | `GatewayDistributor` and `RollbackWatchdog` shall enforce DoIP allowlist, token-bucket rate limiting, DPI rule order, supervision timeout and safe-state request while preserving the rollback safe allow path. | Availability of rollback under flood or DoS (UN R155 Annex 5 threat 13.1). | ASIL-D *(illustrative)* + SEC / High | `REQ-OTA-PERF-002`, `REQ-OTA-PERF-003`, `REQ-OTA-PERF-004`, `MOD-OTA-007`, `MOD-OTA-008` | Unit timing and flood tests | `UC-OTA-010`, `UC-OTA-012` |
| `SWE4-OTA-001` | SWE.4 | Code shall use static allocation, explicit initialisation, bounded loops, full fixed-length digest comparison with no early exit, MISRA C / CERT C compliance and documented deviations. | Static resource ownership, deterministic execution and reduced timing side channel. | QM + SEC / High | `REQ-OTA-PERF-001`, `REQ-OTA-SEC-001`, `MOD-OTA-009`, `MOD-OTA-010` | Static analysis and unit test | `UC-OTA-004`, `UC-OTA-008` |
| `SWE4-OTA-002` | SWE.4 | The activation guard shall write dual-inverted slot state only after RXSWIN presence, signature/hash and power-gate success; every failure path keeps the active slot unchanged and reports a Dem event. | Code-level realisation of `SF-OTA-005` and `SF-OTA-004`. | ASIL-D *(illustrative)* / High | `REQ-OTA-FUN-001`, `REQ-OTA-SAFE-004`, `REQ-OTA-FUN-006`, `MOD-OTA-009` | Unit fault injection and MISRA check | `UC-OTA-008` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SEC-OTA-001` | SYS.2 / SWE.1 | Campaign packages shall be authenticated by signature and hash at both `ECU-SY-OTA` and target `ECU-SY-HSM`/`ECU-SY-BOOT`; verification failure shall block activation, log a QSEv and keep the active slot unchanged. | UN R155 [2025/5] Annex 5 M16, threats 12.1–12.4; R156 `7.2.1.1`. | CAL4 *(assumption)* / High | `REQ-OTA-SEC-001`, `MOD-OTA-001` | Tampered-package negative test on each host class | `UC-OTA-004` |
| `SEC-OTA-002` | SYS.2 / SWE.1 | Monotonic HSM counters shall prevent downgrade on `HPC-CENTRAL` and `ZCU-FL/FR/RL/RR`; any authorised recovery downgrade shall require a recorded SUMS/CSMS approval token. | UN R155 Annex 5 12.4/M11; measured-boot anti-rollback. | CAL4 *(assumption)* / High | `REQ-OTA-SEC-002`, `REQ-OTA-IF-003`, `ARCH-OTA-002` | Downgrade and authorised recovery tests | `UC-OTA-004`, `UC-OTA-008` |
| `SEC-OTA-003` | SWE.1 / SWE.2 | Per-approval RXSWIN register and DID shall be integrity protected against unauthorised manipulation; SUMS-signed RXSWIN updates shall be verified against `ECU-SY-PKI` trust anchors. | UN R156 01 `7.1.1.3`, `7.1.4` and Annex 1 evidence. | CAL3 *(assumption)* / High | `REQ-OTA-SEC-003`, `REQ-OTA-DIAG-001`, `MOD-OTA-006` | Tamper test and PKI audit | `UC-OTA-001`, `UC-OTA-009` |
| `SEC-OTA-004` | SYS.2 / HWE | Backend tunnel shall enforce certificate-pinned TLS 1.3 mTLS; in-vehicle CAN FD shall use SecOC Profile 1 (`24Bit-CMAC-8Bit-FV`) *(assumption)* and Ethernet hops MACsec with GCM-AES-128/256 and >= 2 SAs for hitless SAK rotation. | UN R155 Annex 5 M11/M16; AUTOSAR SecOC R24-11 and FO MACsec R25-11. | CAL4 *(assumption)* / High | `REQ-OTA-SEC-004`, `REQ-OTA-IF-004`, `ARCH-OTA-010` | Protocol conformance and SAK rotation test | `UC-OTA-003`, `UC-OTA-005` |
| `SEC-OTA-005` | SYS.2 / SWE.2 | Distributed security sensors, `ECU-SY-SEC` IdsM filter chains, `ECU-NW-FW` stateless/stateful/DPI rules and `ECU-SY-SOC` QSEv reporting shall gate campaign traffic without blocking rollback; TLS 3496 and DoIP firewall shall be explicit variant gates. | AUTOSAR Firewall R24-11, FO IDS R25-11, AP IdsM R24-11; ISO 13400-2:2025 optional features. | CAL3 *(assumption)* / High | `REQ-OTA-SEC-005`, `REQ-OTA-PERF-002`, `REQ-OTA-DIAG-002`, `ARCH-OTA-010` | Firewall/IDS conformance and flood test | `UC-OTA-010` |
| `SEC-OTA-006` | SWE.1 / SWE.2 | Diagnostic authorisation shall use `0x29` APCE over TLS DoIP / `0xE0` secured routing activation with calibrated `0x27` HMAC-SHA256 fallback *(assumption)*; authentication, signature and rollback failures shall generate QSEv with gPTP sync status. | ISO 14229-1:2026 Edition 4 retains `0x29` and `0x27`; UN R155 continual monitoring and forensic data. | CAL3 *(assumption)* / Medium | `REQ-OTA-SEC-006`, `REQ-OTA-DIAG-003`, `REQ-OTA-DIAG-004`, `MOD-OTA-003` | Diagnostic security test and QSEv audit | `UC-OTA-009`, `UC-OTA-010` |

---

## Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | `CH-OTA-001` | Functional and algorithmic chain record for RXSWIN-gated OTA campaign, gateway distribution, A/B staging and activation, DOM -> SWE.4 | `REQ-OTA-FUN-001`, `REQ-OTA-FUN-003`, `REQ-OTA-FUN-005`, `REQ-OTA-FUN-006` | Chain trace review (`ATP-OTA-FUN-001`..`006`) |
| SYS.1 | `SYS1-OTA-001` | Accept compatible updates only with per-approval RXSWIN, user notice and rollback or safe state | `REQ-OTA-FUN-001`, `REQ-OTA-FUN-006` | Vehicle HIL + SUMS audit |
| SYS.1 | `SYS1-OTA-003` | Restore previous version or safe state after failed or interrupted update with sufficient power including recovery | `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-001`, `REQ-OTA-ENV-001` | Power-cut HIL and HMI report check |
| SYS.2 | `SYS2-OTA-001` | Allocate V-UCM to `ECU-SY-OTA`, host UCM to `HPC-CENTRAL` and zones, distribution to `ECU-NW-CGW` | `REQ-OTA-FUN-001`, `REQ-OTA-FUN-005`, `SYS-OTA-006` | Architecture inspection and multi-target HIL |
| SWE.1 | `SWE1-OTA-001` | Verify RXSWIN presence, signature, digest and monotonic counter at orchestrator and target | `REQ-OTA-FUN-001`, `REQ-OTA-FUN-004`, `REQ-OTA-SEC-001` | SIL negative tests |
| SWE.2 | `SWE2-OTA-001` | Partition seven `SWC-OTA-*` components with explicit `ara::com`, SOME/IP, DoIP and RTE ports | `REQ-OTA-IF-001`, `ARCH-OTA-005`..`ARCH-OTA-010` | Port review and integration test |
| SWE.3 | `SWE3-OTA-001` | Bounded campaign state machine with RXSWIN gate, chunk verification and `kCancelling` path | `REQ-OTA-FUN-002`, `REQ-OTA-FUN-003`, `MOD-OTA-004` | Unit state-transition tests |
| SWE.4 | `SWE4-OTA-001` | Static allocation, full-digest compare without early exit and bounded loops | `REQ-OTA-PERF-001`, `REQ-OTA-SEC-001`, `MOD-OTA-009` | Static analysis and unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | `CH-OTA-002` | Safety chain record from vehicle Safety Goal to code-level activation and rollback guards | ASIL-D *(illustrative)* / <= 500 ms *(illustrative)* | `REQ-OTA-SAFE-001`, `REQ-OTA-SAFE-002`, `REQ-OTA-SAFE-004` | HARA/TSR/SSR bidirectional trace review |
| SYS.1 | `SF-OTA-001` | Safety Goal: no unsafe driving or hazardous function loss from OTA download, activation or rollback | ASIL-D *(illustrative)* / <= 500 ms *(illustrative)* | `REQ-OTA-SAFE-001`, `HAZ-OTA-001`, `HAZ-OTA-002` | HARA/FTA link and vehicle test |
| SYS.1 | `SYS1-OTA-003` | Vehicle safe-state and recovery obligation after failed or interrupted activation with sufficient energy reserve | ASIL-D *(illustrative)* / <= 500 ms *(illustrative)* | `REQ-OTA-FUN-006`, `REQ-OTA-ENV-001`, `HAZ-OTA-003` | Power-loss injection and HMI review |
| SYS.2 | `SF-OTA-002` | TSR: E2E safe-state and energy vote, drive inhibit, consistency-set rollback or safe state | ASIL-D / ASIL-B(D) *(assumption)* / <= 500 ms *(illustrative)* | `REQ-OTA-SAFE-002`, `REQ-OTA-FUN-002`, `SYS-OTA-003` | Multi-target HIL fault injection |
| SWE.1 | `SF-OTA-003` | SSR: E2E-protected preconditions, slot-state plausibility and Dem reporting with activation inhibit | ASIL-B(D) *(assumption)* / <= 100 ms E2E *(illustrative)* | `REQ-OTA-IF-002`, `REQ-OTA-SAFE-003`, `MOD-OTA-002` | SIL fault injection and MPU/MMU audit |
| SWE.3 | `SF-OTA-004` | Dual-inverted slot metadata and bounded boot retry counter *(illustrative: 3 retries)* | ASIL-D *(illustrative)* / boot cycle | `REQ-OTA-SAFE-004`, `MOD-OTA-005` | Unit bit-flip and power-cut injection |
| SWE.4 | `SF-OTA-005` | Boot-success marker written only after RXSWIN, signature/hash and power gate; FFI preserved | ASIL-D *(illustrative)* / WCET <= 15 ms *(illustrative)* | `REQ-OTA-SAFE-003`, `REQ-OTA-SAFE-004`, `MOD-OTA-009` | Static analysis, unit test, DFA audit |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | `CH-OTA-003` | Non-functional and interface chain record for TLS tunnel, V-UCM/UCM, DoIP/SOME/IP, E2E and resource budgets | `REQ-OTA-PERF-001`, `REQ-OTA-PERF-003`, `REQ-OTA-IF-001`, `REQ-OTA-IF-002` | Interface and timing trace review |
| SYS.1 | `NFR-OTA-001` | Bounded drive-inhibit reaction <= 500 ms *(illustrative)*; background campaign does not degrade driving | `REQ-OTA-PERF-001`, `REQ-OTA-PERF-004` | Vehicle test and bus-load bench |
| SYS.1 | `SYS1-OTA-002` | RXSWIN, installed versions and integrity data readable via OBD/DoIP and SOVD with tamper protection | `REQ-OTA-DIAG-001`, `REQ-OTA-SEC-003` | Tester readout and SUMS register diff |
| SYS.2 | `IF-OTA-001` | TLS 1.3 mTLS tunnel via `ECU-IF-TEL`; SOME/IP and DoIP/UDS distribution via `ECU-NW-CGW` | `REQ-OTA-IF-001`, `REQ-OTA-IF-004`, `ARCH-OTA-008` | Interface integration test |
| SWE.1 | `IF-OTA-002` | E2E-protected safe-state and energy inputs with *(illustrative: 100 ms)* freshness timeout | `REQ-OTA-IF-002`, `MOD-OTA-002` | E2E fault injection |
| SWE.3 | `NFR-OTA-003` | Bounded hash workspace, dual-slot flash mapping, IDS detection <= 10 ms *(assumption)* and rollback safe allow path | `REQ-OTA-PERF-002`, `REQ-OTA-CFG-001`, `MOD-OTA-007` | Flash/RAM review and IDS timing bench |
| SWE.4 | `NFR-OTA-004` | Static allocation, bounded loops, deterministic P2/P2* status and DPI overhead <= 5 ms *(illustrative)* | `REQ-OTA-PERF-003`, `MOD-OTA-010` | Static analysis and gateway load test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | `CH-OTA-004` | Hardware and domain chain record for SUMS/CSMS scope, RXSWIN gate, dual-bank flash, HSM and energy supervision | `DOM-OTA-001`, `REQ-OTA-FUN-001`, `REQ-OTA-ENV-001`, `REQ-OTA-SEC-002` | Domain-to-hardware trace review |
| DOM | `DOM-OTA-001` | SUMS per-approval RXSWIN duty (`7.1.1.3`, `7.1.4`) and CSMS update-threat mitigations | `REQ-OTA-FUN-001`, `REQ-OTA-SEC-001`, `REQ-OTA-SEC-003` | SUMS/CSMS process audit |
| DOM | `DOM-OTA-004` | Previous-version restoration or safe state after failed or interrupted update with sufficient power | `REQ-OTA-FUN-006`, `REQ-OTA-ENV-001`, `HAZ-OTA-003` | SUMS process and vehicle HIL audit |
| SYS.1 | `SYS1-OTA-002` | Vehicle authenticity/integrity, RXSWIN inventory and recovery or safe state | `REQ-OTA-DIAG-001`, `REQ-OTA-FUN-006`, `REQ-OTA-SEC-001` | OBD readout and tampered-image test |
| SYS.2 | `SYS2-OTA-003` | Safe-state, energy-reserve and drive-inhibit gate allocation with FFI | `REQ-OTA-SAFE-003`, `REQ-OTA-IF-002`, `SYS-OTA-009` | HIL precondition injection |
| HWE.1 | `HWE-OTA-001` | Dual-bank read-while-write flash with immutable bootloader on `HPC-CENTRAL` and four ZCUs | `REQ-OTA-CFG-001`, `ARCH-OTA-001` | Flash-map review and power-cut bench |
| HWE.2 | `HWE-OTA-002` | HSM/OTP root-key storage and monotonic counters; independent safety-island supply and clock | `REQ-OTA-SEC-002`, `REQ-OTA-SAFE-003`, `ARCH-OTA-002`, `ARCH-OTA-003` | HSM audit and DFA review |
| HWE.3 | `HWE-OTA-004` | Watchdog, power-fail supervisor, 12 V sensing and eFuse keep-awake for campaign plus recovery | `REQ-OTA-ENV-001`, `REQ-OTA-ENV-002`, `REQ-OTA-ENV-003`, `ARCH-OTA-004` | Bench voltage-profile and EMC test |

---

## Vehicle-to-Stack Context Diagram

Traces `DOM-OTA-001`, `SYS1-OTA-001`, `SYS2-OTA-001`, `HWE-OTA-002`, `SWE2-OTA-001` and `SWE4-OTA-002` from regulatory intent to guarded code.

```mermaid
flowchart TD
  V["Vehicle driver and SUMS backend"] --> DOM["DOM OTA: R156 01 RXSWIN and R155 CSMS"]
  DOM --> S1["SYS.1 OTA: compatible campaign notice safe update rollback"]
  S1 --> S2["SYS.2 OTA: TEL tunnel CGW distribution V-UCM UCM and safety island"]
  S2 --> HWE["HWE OTA: dual bank flash HSM counters watchdog and 12 V sensing"]
  S2 --> SWE1["SWE.1 OTA: RXSWIN signature hash E2E and SSR gates"]
  SWE1 --> SWE2["SWE.2 OTA: seven SWC OTA components with explicit ports"]
  SWE2 --> SWE3["SWE.3 OTA: campaign slot RXSWIN gateway and watchdog modules"]
  SWE3 --> SWE4["SWE.4 OTA: MISRA C guarded activation and rollback"]
```

## System Architecture Diagram

Traces `SYS2-OTA-001`, `SYS2-OTA-002`, `SYS2-OTA-003`, `HWE-OTA-001`..`HWE-OTA-004`, showing backend tunnel, gateway distribution, A/B targets and independent safety plane.

```mermaid
flowchart LR
  CLOUD["SUMS backend and signing PKI"] -->|"TLS 1.3 mTLS and signed offer"| TEL["ECU-IF-TEL TUNNEL"]
  TEL --> FW["ECU-NW-FW firewall and MACsec"]
  FW --> IDS["ECU-SY-SEC IdsM and ECU-SY-SOC"]
  FW --> VU["ECU-SY-OTA V-UCM CAMPAIGN"]
  VU --> RX["SWC-OTA-RXSWIN DID store"]
  VU --> CGW["ECU-NW-CGW GWDIST and DoIP router"]
  CGW -->|"SOME/IP and DoIP UDS"| HPC["HPC-CENTRAL UCM and A B slots"]
  CGW -->|"SOME/IP and DoIP UDS"| ZFL["ZCU-FL UCM and A B slots"]
  CGW -->|"SOME/IP and DoIP UDS"| ZFR["ZCU-FR UCM and A B slots"]
  CGW -->|"SOME/IP and DoIP UDS"| ZRL["ZCU-RL UCM and A B slots"]
  CGW -->|"SOME/IP and DoIP UDS"| ZRR["ZCU-RR UCM and A B slots"]
  HSM["ECU-SY-HSM root of trust and counters"] --> HPC
  HSM --> ZFL
  HSM --> ZFR
  HSM --> ZRL
  HSM --> ZRR
  IBS["ECU-EN-IBS and ECU-EN-EFUSE"] --> WD["SWC-OTA-WATCHDOG"]
  SAFE["ECU-SY-SAFE independent safety island"] --> WD
  WD -->|"E2E precondition vote"| VU
  WD -->|"hard wired inhibit request only"| HPC
  WD -->|"hard wired inhibit request only"| ZFL
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-OTA-001`..`ALG-OTA-006`, `SF-OTA-002` and `SEC-OTA-001` with RXSWIN denial, signature failure and power-loss rollback branches.

```mermaid
flowchart TD
  A["Signed campaign offer and per approval RXSWIN map"] --> B{"Dedicated RXSWIN for every assessed approval"}
  B -->|"no"| R0["Deny campaign zero bytes transferred and log SUMS event"]
  B -->|"yes"| C{"E2E safe state energy thermal and slot gate pass"}
  C -->|"no"| W["Defer campaign before destructive step"]
  C -->|"yes"| D["Resumable TLS 1.3 download and two stage HSM verification"]
  D --> E{"Signature digest and monotonic counter valid"}
  E -->|"no"| R1["Reject package keep active slot and emit QSEv"]
  E -->|"yes"| F["Write inactive A B slot with dual inverted metadata"]
  F --> G{"VerifyUpdate and health across consistency set"}
  G -->|"yes"| H["Commit via Finish and report RXSWIN versions"]
  G -->|"no"| J["kCancelling and PrepareRollback to previous slot or safe state"]
  F -.->|"power loss during inactive slot write"| K["Bootloader detects torn metadata"]
  K --> J
  J --> L["Latch Dem EDR and QSEv evidence"]
```

## Interaction Sequence Diagram

Traces `SWE1-OTA-001`, `SWE2-OTA-001`, `SWE3-OTA-001`, `IF-OTA-001`, `SF-OTA-002`, `SEC-OTA-001` and `ALG-OTA-006`, including RXSWIN denial, signature failure and rollback injection.

```mermaid
sequenceDiagram
  autonumber
  participant BE as "SUMS backend"
  participant TEL as "ECU-IF-TEL TUNNEL"
  participant FW as "ECU-NW-FW and ECU-SY-SEC"
  participant VU as "ECU-SY-OTA V-UCM CAMPAIGN"
  participant RX as "SWC-OTA-RXSWIN"
  participant CGW as "ECU-NW-CGW GWDIST"
  participant SM as "SWC-OTA-SLOTMGR"
  participant SAFE as "ECU-SY-SAFE WD"
  participant DEM as "ECU-SY-DEM and ECU-SY-EDR"
  BE->>TEL: "Signed offer and per approval RXSWIN map"
  TEL->>FW: "TLS 1.3 mTLS gated offer"
  FW->>VU: "SEv checked offer"
  VU->>RX: "01 series 7.1.1.3 and 7.1.4 RXSWIN precheck"
  alt "RXSWIN missing for an assessed approval"
    RX-->>VU: "Precheck denied"
    VU->>DEM: "Log SUMS denial event"
    VU-->>BE: "Defer with zero bytes transferred"
  else "RXSWIN complete"
    RX-->>VU: "Precheck granted"
    VU->>SAFE: "Request E2E safe state and energy vote"
    SAFE-->>VU: "Unanimous precondition pass"
    BE->>TEL: "Resumable signed package chunks"
    TEL->>FW: "Chunks under SecOC and MACsec policy"
    FW->>CGW: "Rate limited package chunks"
    CGW->>VU: "Consistency set handover"
    VU->>SM: "Verify manifest digest counter and stage inactive B slot"
    alt "Verification fails"
      SM-->>VU: "Signature or hash rejection"
      VU->>DEM: "Latch verification failure evidence"
      VU->>FW: "Emit QSEv and keep active slot"
    else "Power loss or health failure after activation"
      SAFE->>VU: "Safe state request within FTTI"
      VU->>SM: "PrepareRollback across activated targets"
      SM-->>VU: "Previous A slot bootable within one power cycle"
      VU->>DEM: "Latch rollback evidence"
    else "Normal activation"
      SM-->>VU: "VerifyUpdate passed on all targets"
      VU->>SM: "Finish commit"
      VU-->>BE: "Report new versions and RXSWIN"
    end
  end
```

## SWC and Software Architecture Diagram

Traces `SWE2-OTA-001`, `IF-OTA-001`, `IF-OTA-003`, `IF-OTA-005`, `SF-OTA-003` and `SEC-OTA-004`, showing seven SWCs and the safety-plane boundary.

```mermaid
flowchart TD
  subgraph AP["AUTOSAR Adaptive Platform and HPC"]
    CAM["SWC-OTA-CAMPAIGN V-UCM state machine"]
    RXW["SWC-OTA-RXSWIN DID store"]
    SLT["SWC-OTA-SLOTMGR UCM A B slots"]
    COM["ara::com SOME/IP and State Management"]
    CRY["ECU-SY-HSM crypto and monotonic counters"]
    DCM["ECU-SY-DCM UDS and SOVD"]
  end
  subgraph GW["Gateway and Connectivity"]
    TUN["SWC-OTA-TUNNEL on ECU-IF-TEL"]
    GWD["SWC-OTA-GWDIST on ECU-NW-CGW"]
    SEC["SWC-OTA-SECURITY firewall DPI and IdsM"]
  end
  subgraph ZONE["Zone Targets"]
    ZFL["ZCU-FL UCM and SLOTMGR"]
    ZFR["ZCU-FR UCM and SLOTMGR"]
    ZRL["ZCU-RL UCM and SLOTMGR"]
    ZRR["ZCU-RR UCM and SLOTMGR"]
  end
  subgraph SAF["Safety Plane"]
    WD["SWC-OTA-WATCHDOG"]
    SAFE["ECU-SY-SAFE inhibit and safe state"]
  end
  TUN --> CAM
  TUN --> SEC
  SEC --> GWD
  CAM --> RXW
  CAM --> COM
  RXW --> DCM
  COM --> SLT
  SLT --> CRY
  GWD --> SLT
  GWD --> ZFL
  GWD --> ZFR
  GWD --> ZRL
  GWD --> ZRR
  ZFL --> CRY
  ZFR --> CRY
  ZRL --> CRY
  ZRR --> CRY
  SAFE --> WD
  WD --> CAM
  WD -->|"read only safe state request"| SAFE
```

## State Flow and State Machine

Traces `ALG-OTA-005`, `ALG-OTA-006`, `SF-OTA-002`, `SF-OTA-004` and AUTOSAR V-UCM/UCM state aliases.

```mermaid
stateDiagram-v2
  [*] --> kIdle
  kIdle --> kSyncing: "RXSWIN and configuration precheck passed"
  kSyncing --> kVehiclePackageTransferring: "signed manifest authenticated"
  kVehiclePackageTransferring --> kSoftwarePackage_Transferring: "chunks and chunk hashes verified"
  kSoftwarePackage_Transferring --> kProcessing: "ProcessSwPackage into inactive B slot"
  kProcessing --> kDeferred: "energy or safe state gate lost"
  kDeferred --> kProcessing: "preconditions satisfied again"
  kProcessing --> kActivating: "Activate after unanimous precondition vote"
  kActivating --> kVerifying: "PrepareUpdate and secure boot check"
  kVerifying --> kActivated: "VerifyUpdate passed"
  kVerifying --> kRollingBack: "VerifyUpdate failed or boot retries exhausted"
  kActivated --> kVehicleChecking: "Finish swaps A and B slots"
  kVehicleChecking --> kCommitted: "health checks passed and boot marker written"
  kCommitted --> kIdle: "report RXSWIN and versions"
  kActivated --> kCancelling: "one target failed consistency set"
  kActivating --> kCancelling: "power loss or watchdog timeout"
  kCancelling --> kRollingBack: "PrepareRollback on activated targets"
  kRollingBack --> kRolledBack: "previous known good slot selected"
  kRolledBack --> kIdle: "Dem EDR and QSEv evidence latched"
  kRollingBack --> kRollingBackFailed: "UCM ROLLBACK FAILED production error"
  kRollingBackFailed --> SafeState: "drive inhibit and service escalation"
  SafeState --> kIdle: "service recovery confirmed"
  kVehiclePackageTransferring --> kIdle: "RXSWIN rejected"
  kCommitted --> [*]
  SafeState --> [*]
```

## Module Design and Code-Level Design

**SWE.3 module contract (illustrative budgets):** `CampaignGate_Run` and `Supervise_Run`, 20 ms cyclic scheduling *(illustrative)*, WCET <= 15 ms per verification slice, RAM <= 8 KiB *(illustrative)*.

| Contract element | Design |
|---|---|
| Input ports | `Rte_Read_VSM_SafeStateAndEnergy` (E2E CRC + counter + DataID), `Rte_Read_Rxswin_Map`, `Rte_Read_Pkg_ChunkData`, `Rte_Read_Slot_ActiveVersion`, `Rte_Read_HSM_Counter` |
| Output ports | `Rte_Write_Slot_ActivateRequest`, `Rte_Write_GW_DistributionList`, `Rte_Write_SAFE_SafeStateRequest`, `Dem_SetEventStatus`, `IdsM_ReportQSEv` |
| Internal data | `static OtaRxswinEntry_t s_astRxswin[OTA_MAX_RXSWIN_ENTRIES]`, `static uint8_t s_au8ExpectedHash[OTA_HASH_LEN]`, `static uint8_t s_au8StagedHash[OTA_HASH_LEN]`, `static uint16_t s_au16SlotState[2U][2U]` dual-inverted, `static uint32_t s_u32BootAttemptCnt` |
| Error handling | `OTA_OK`, `OTA_ERR_RXSWIN`, `OTA_ERR_SIGNATURE`, `OTA_ERR_HASH`, `OTA_ERR_POWER_GATE`, `OTA_ERR_SLOT_STATE`, `OTA_ERR_ROLLBACK`; every error path leaves the active slot unchanged and reports Dem/QSEv evidence |
| Safety mechanism | RXSWIN 01-series `7.1.1.3`/`7.1.4` gate before transfer, full-digest comparison without early exit, dual-inverted slot metadata, bounded boot retries, FFI from safety plane (traces `SF-OTA-003`, `SF-OTA-004`, `SF-OTA-005`, `SEC-OTA-003`) |

**SWE.3 / SWE.4 module data-flow and guard chain:**

```mermaid
flowchart TD
  RX["RXSWIN DID store and SUMS signature"] --> GATE["Ota_GuardActivate RXSWIN 7.1.1.3 7.1.4 presence"]
  E2E["E2E safe state energy and thermal vote"] --> GATE
  SIG["HSM signature and monotonic counter"] --> GATE
  HASH["Ota_HashEqual full 32 byte digest no early exit"] --> GATE
  GATE -->|"pass"| SLOT["Ota_WriteDualSlotState active and pending markers"]
  GATE -->|"fail"| KEEP["Keep active slot unchanged and Dem EDR QSEv latch"]
  SLOT --> WD["RollbackWatchdog boot confirmation supervision"]
  WD -->|"timeout or boot retries exhausted"| KEEP
  WD -->|"confirmed"| COMMIT["Finish commit and report RXSWIN versions"]
```

**SWE.4 code-level guard (MISRA C / CERT C oriented, *illustrative*):**

```c
#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>

#define OTA_HASH_LEN           32U
#define OTA_MAX_RXSWIN_ENTRIES 16U
#define OTA_MAX_BOOT_RETRIES   3U
#define OTA_SLOT_COUNT         2U
#define OTA_SLOT_A             0U
#define OTA_SLOT_B             1U
#define OTA_SLOT_PRIMARY       0U
#define OTA_SLOT_INVERSE       1U
#define OTA_SUPPLY_MIN_MV      11500U

typedef enum {
    OTA_OK = 0,
    OTA_ERR_RXSWIN = 1,
    OTA_ERR_SIGNATURE = 2,
    OTA_ERR_HASH = 3,
    OTA_ERR_POWER_GATE = 4,
    OTA_ERR_SLOT_STATE = 5,
    OTA_ERR_ROLLBACK = 6
} OtaResult_t;

typedef struct {
    uint32_t u32ApprovalId;
    uint32_t u32Rxswin;
    uint8_t  au8IntegrityTag[OTA_HASH_LEN];
    bool     bSigned;
} OtaRxswinEntry_t;

extern void Dem_SetEventStatus(uint32_t u32EventId, uint8_t u8Status);

static OtaRxswinEntry_t s_astRxswin[OTA_MAX_RXSWIN_ENTRIES] = {{0U, 0U, {0U}, false}};
static uint8_t s_au8ExpectedHash[OTA_HASH_LEN] = {0U};
static uint8_t s_au8StagedHash[OTA_HASH_LEN] = {0U};
static uint16_t s_au16SlotState[OTA_SLOT_COUNT][2U] = {{0U, 0U}, {0U, 0U}};
static uint32_t s_u32BootAttemptCnt = 0U;
static uint32_t s_u32RequiredApprovalCnt = 0U;

static bool Ota_HashEqual(const uint8_t *pu8Expected, const uint8_t *pu8Actual)
{
    bool bEqual = true;
    uint32_t u32Idx;

    for (u32Idx = 0U; u32Idx < OTA_HASH_LEN; ++u32Idx)
    {
        if ((pu8Expected == NULL) || (pu8Actual == NULL))
        {
            bEqual = false;
        }
        else if (pu8Expected[u32Idx] != pu8Actual[u32Idx])
        {
            bEqual = false;
        }
        else
        {
            /* Continue over full fixed length digest. */
        }
    }
    return bEqual;
}

static bool Ota_RxswinComplete(uint32_t u32ApprovalCnt)
{
    bool bComplete = (u32ApprovalCnt <= OTA_MAX_RXSWIN_ENTRIES);
    uint32_t u32Idx;

    for (u32Idx = 0U; (u32Idx < OTA_MAX_RXSWIN_ENTRIES) && (u32Idx < u32ApprovalCnt); ++u32Idx)
    {
        if ((!s_astRxswin[u32Idx].bSigned) || (s_astRxswin[u32Idx].u32Rxswin == 0U))
        {
            bComplete = false;
        }
    }
    return bComplete;
}

static bool Ota_SlotStateValid(uint16_t u16Primary, uint16_t u16Inverse)
{
    return ((uint16_t)(u16Primary ^ 0xFFFFU) == u16Inverse);
}

static void Ota_WriteDualSlotState(uint8_t u8Slot, uint16_t u16Value)
{
    if (u8Slot < OTA_SLOT_COUNT)
    {
        s_au16SlotState[u8Slot][OTA_SLOT_PRIMARY] = u16Value;
        s_au16SlotState[u8Slot][OTA_SLOT_INVERSE] = (uint16_t)(u16Value ^ 0xFFFFU);
    }
}

static OtaResult_t Ota_GuardActivate(uint32_t u32SupplyMv,
                                     bool bSignatureOk,
                                     bool bSafeStateOk,
                                     uint8_t u8ActiveSlot)
{
    OtaResult_t eResult = OTA_ERR_SLOT_STATE;
    uint8_t u8TargetSlot = OTA_SLOT_A;

    if ((u8ActiveSlot == OTA_SLOT_A) || (u8ActiveSlot == OTA_SLOT_B))
    {
        u8TargetSlot = (u8ActiveSlot == OTA_SLOT_A) ? OTA_SLOT_B : OTA_SLOT_A;

        if (!Ota_RxswinComplete(s_u32RequiredApprovalCnt))
        {
            eResult = OTA_ERR_RXSWIN;
        }
        else if (!bSignatureOk)
        {
            eResult = OTA_ERR_SIGNATURE;
        }
        else if (!Ota_HashEqual(s_au8ExpectedHash, s_au8StagedHash))
        {
            eResult = OTA_ERR_HASH;
        }
        else if ((u32SupplyMv < OTA_SUPPLY_MIN_MV) || (!bSafeStateOk))
        {
            eResult = OTA_ERR_POWER_GATE;
        }
        else if (Ota_SlotStateValid(s_au16SlotState[u8TargetSlot][OTA_SLOT_PRIMARY],
                                    s_au16SlotState[u8TargetSlot][OTA_SLOT_INVERSE]) &&
                 (s_u32BootAttemptCnt < OTA_MAX_BOOT_RETRIES))
        {
            Ota_WriteDualSlotState(u8TargetSlot,
                                   (uint16_t)(s_au16SlotState[u8TargetSlot][OTA_SLOT_PRIMARY] + 1U));
            s_u32BootAttemptCnt = 0U;
            eResult = OTA_OK;
        }
        else
        {
            eResult = OTA_ERR_ROLLBACK;
        }
    }

    if (eResult != OTA_OK)
    {
        Ota_WriteDualSlotState(u8ActiveSlot, s_au16SlotState[u8ActiveSlot][OTA_SLOT_PRIMARY]);
        (void)Dem_SetEventStatus(1U, 1U);
    }

    return eResult;
}
```

---

## Reality Cross-Check

| Claim / value | Primary source (accessed 2026-12-26) | Status |
|---|---|---|
| UN R156 01 series `7.1.1.3` dedicated RXSWIN per Regulation X approval, `7.1.4` update precondition for registered 01-series vehicles, `7.2.1.2` RXSWIN requirements, Annex 1 manipulation protection, entry into force 2026-06-04, original-series transition 2028-09-01 / 2030-09-01 | [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [C.N.237.2026](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf), [GRVA-23-26e](https://unece.org/sites/default/files/2025-09/GRVA-23-26e.pdf) | Standard / Verified |
| UN R156 `7.2.2.1.1` previous version or safe state, `7.2.2.1.2` sufficient power including recovery, `7.2.2.1.3` safe execution state, `7.2.2.2`–`7.2.2.5` user information and preconditions; no A/B or rollback-time mandate | [R156 base](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) | Standard / Verified; A/B is implementation choice |
| UN R155 [2025/5] CSMS phases, continual monitoring, Annex 5 threats 12.1–12.4/13.1/18.3/21.1 and M16/M11/M3 | [EUR-Lex 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) | Standard / Verified |
| ISO/SAE 21434:2021 TARA [RQ-09-03], risk values 1–5, CAL1–4 Annex E; technology-neutral | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) | Standard / Verified; CAL3/CAL4 are *(assumption)* |
| ISO 24089:2023 + Amd 1:2024 organisational and project update engineering, no prescribed technology | [ISO 24089:2023](https://www.iso.org/standard/77796.html) | Standard / Verified |
| AUTOSAR R24-11 UCM (document 888) and V-UCM (document 1090) split, `ProcessSwPackage`/`Activate`/`Finish`/`Rollback`, UCM no client authentication and no calibration/variant coding | [SWS UCM R24-11](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) | Standard / Verified |
| SecOC Profile 1 (`24Bit-CMAC-8Bit-FV`), MACsec GCM-AES-128/256 with >= 2 SAs, Firewall stateless/stateful/DPI, IDS 8-byte Event Frame and recommended 16 kByte QSEv max, SOVD software update | [SecOC R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [MACsec R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf), [Firewall R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_Firewall.pdf), [FO IDS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf), [AP Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) | Standard / Verified; Profile 1 is *(assumption)* |
| ISO 13400-2:2025 TLS (TCP 3496) and DoIP entity firewall optional; ISO 14229-1:2026 Edition 4 retains `0x29` and `0x27` | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) | Standard / Verified; explicit variant gate required |
| ISO 26262-9 Table 1 decomposes safety requirements only, with DFA and independence evidence | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) | Standard / Verified; ASIL-B(D), ASIL-D, FTTI <= 500 ms are *(illustrative)* / *(assumption)* |
| 20 ms task, <= 15 ms WCET, 8 KiB RAM, 3 retries, 11.5 V/10.8 V floors, <= 120 s rollback, 5–15 W power, <= 10 ms IDS detection, <= 15 min upload, 100 ms E2E timeout, 50 ms P2 / 5000 ms P2*, <= 5 ms DPI overhead | Engineering estimates for chain design; not fixed by cited standards | *(illustrative)* / *(assumption)*; replace with HARA, TARA and measured data |

## References

1. [specification.md](specification.md), [plan.md](plan.md), [tasks.md](tasks.md), [design.md](design.md), [traceability-matrix.md](traceability-matrix.md) — accessed 2026-12-26 (this feature set).
2. [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [08-safety-cyber-ota-diagnostics.md](../../domains/08-safety-cyber-ota-diagnostics.md), [08-safety-cyber-ota-diagnostics.md](../../web-evidence/08-safety-cyber-ota-diagnostics.md), [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) — accessed 2026-12-26 (repository baseline).
3. [UNECE ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [UN Depositary Notification C.N.237.2026](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf), [GRVA-23-26e](https://unece.org/sites/default/files/2025-09/GRVA-23-26e.pdf), [R156 base](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) — accessed 2026-12-26 (Standard).
4. [EUR-Lex UN Regulation No. 155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 26262-6:2018](https://www.iso.org/standard/68392.html) — accessed 2026-12-26 (Standard).
5. [AUTOSAR AP R24-11 SWS UCM](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AUTOSAR AP R24-11 SWS V-UCM](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [AUTOSAR AP R24-11 SWS Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AUTOSAR AP R24-11 SWS IdsM](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IntrusionDetectionSystemManager.pdf) — accessed 2026-12-26 (Standard).
6. [AUTOSAR CP R24-11 SWS SecOC](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [AUTOSAR CP R24-11 SWS Firewall](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_Firewall.pdf), [AUTOSAR FO R25-11 RS MACsec](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf), [AUTOSAR FO R25-11 RS IDS](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf) — accessed 2026-12-26 (Standard).
7. [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-2:2021](https://www.iso.org/standard/77322.html), [ISO 16750-2](https://www.iso.org/standard/71675.html), [ISO 16750-4](https://www.iso.org/standard/71678.html), [MISRA C](https://www.misra.org.uk/), [SEI CERT C](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) — accessed 2026-12-26 (Standard).
