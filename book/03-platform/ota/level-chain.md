# Level Chain - OTA Software Update Platform (Platform / OTA)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, TARA and SUMS process)  
**Owner:** OTA / platform engineering  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-OTA-CAM-001`, `REQ-OTA-PKG-001`, `REQ-OTA-EXE-001`, `REQ-OTA-REC-001`, `REQ-OTA-SEC-001`, `SCN-OTA-SEC-001`, `SCN-OTA-REC-001`  
**Context IDs (this document):** `CH-PLAT-OTA-001` .. `CH-PLAT-OTA-008`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1, ISO 26262:2018, ISO/SAE 21434, ISO 24089:2023, UNECE R155/R156, MISRA C:2025)  
**Existing canonical pages:** [OTA Software Update Platform](README.md) | [OTA Update Lifecycle](update-lifecycle.md)

## Scope and assumptions

This chain expresses the vehicle-to-code decomposition of the OTA software update platform: campaign management, signed package verification, A/B partition staging and rollback, power and voltage gating, AUTOSAR Adaptive UCM versus full-OTA scope, the secure boot chain, and ISO 24089 / UNECE R156 conformance evidence. The platform is typically QM for its own update agent, while any safety mechanism that relies on activation gating, drive inhibit or rollback inherits the ASIL of the affected vehicle function **(assumption)**; all ASIL, FTTI, voltage, timing and storage figures below are `(illustrative)` unless quoted from a cited standard or public source. Non-goals: calibration and variant coding that do not change the software version (excluded from AUTOSAR UCM scope), workshop diagnostic flashing as a replacement for OTA, and certification claims (R155/R156 certificates apply to the manufacturer CSMS/SUMS, not to an individual ECU).

| Context ID | Chain scope |
|---|---|
| CH-PLAT-OTA-001 | Campaign targeting, waves, pause and abort (UNECE R156 7.1.2.5; ISO 24089) |
| CH-PLAT-OTA-002 | Signed Vehicle Package and Software Package verification, anti-rollback |
| CH-PLAT-OTA-003 | A/B inactive-slot staging, commit marker, rollback and consistency set |
| CH-PLAT-OTA-004 | Power, voltage, safe-state and user-approval gating |
| CH-PLAT-OTA-005 | AUTOSAR Adaptive UCM/V-UCM versus full-image OTA scope |
| CH-PLAT-OTA-006 | Immutable secure boot chain from ROM root of trust to application |
| CH-PLAT-OTA-007 | ISO 24089 engineering processes and UNECE R156 SUMS evidence |
| CH-PLAT-OTA-008 | Diagnostics, RXSWIN inventory, user notice and reporting |

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-OTA-001 | DOM | The manufacturer shall operate a Software Update Management System covering target identification, compatibility, integrity validation data, RXSWIN register and per-campaign records, and shall provide records to the approval authority on request. | UNECE R156 type-approval obligation; ISO 24089 organisational and project processes support SUMS implementation without being named as mandatory by R156. | QM / High | REQ-OTA-LEG-001, REQ-OTA-INV-001, REQ-OTA-CAM-001 | Process audit; records sampling | SCN-OTA-CAM-001 |
| DOM-OTA-002 | DOM | Vehicle software updates shall protect authenticity and integrity end to end, protect provider signing keys, and be integrated with CSMS threat analysis and incident response. | R155 Annex 5 update threats 12.1-12.4 and 13.1 with mitigations M16, M11 and M3; ISO/SAE 21434 Clause 13. | QM / High | REQ-OTA-SEC-001, REQ-OTA-SEC-002 | TARA review; penetration test | SCN-OTA-SEC-001 |
| DOM-OTA-003 | DOM | The OEM shall distinguish Adaptive UCM Software Cluster updates from full-image OTA and Classic flash updates in the vehicle package manifest and release policy. | AUTOSAR UCM does not cover calibration or variant coding that keeps the software version; Classic ECUs depend on OEM-specific bootloaders and memory layout. | QM / High | REQ-OTA-PKG-002, REQ-OTA-COORD-001 | Architecture inspection; manifest review | SCN-OTA-CAM-001 |
| DOM-OTA-004 | DOM | The OEM shall define user information, approval, scheduled installation and drive-inhibit policy before any safety-relevant activation, including recall, safety or security criticality. | R156 7.2.2.2 and 7.2.2.3 require user information and prevention of driving where execution while driving may be unsafe. | QM / High | REQ-OTA-USER-001, REQ-OTA-EXE-002 | HMI review; vehicle test | SCN-OTA-EXE-002 |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-OTA-001 | SYS.2 / SWE.1 | The campaign engine shall select vehicles by VIN and configuration, evaluate compatibility and the multi-ECU consistency set, and support staged rollout waves with pause and abort. | A mismatched target must never receive an inapplicable package; R156 7.1.1 requires compatibility and interdependency assessment. | QM / High | REQ-OTA-CAM-001, REQ-OTA-CAM-002 | Rules analysis; mismatched-configuration test | SCN-OTA-CAM-001 |
| ALG-OTA-002 | SWE.1 / SWE.3 | Download shall be chunked and resumable: each chunk hash is checked on receipt, completed chunks are retained across network loss, and the complete package is re-verified before staging. | Resumability limits bandwidth waste and avoids partial-package staging (R156 7.1.4.1 of the 00 series; 7.1.5.1 after 01-series renumbering). | QM / High | REQ-OTA-PERF-001 | Network-loss and handover test | SCN-OTA-CAM-001 |
| ALG-OTA-003 | SWE.1 / SWE.3 | Verification shall be two-stage: authenticate the signed Vehicle Package manifest and Software Package signature, then compare the calculated image hash against the signed digest; any mismatch aborts before any inactive-slot boot flag is set. | R156 7.2.1.1 and REQ-OTA-PKG-001 require authenticity and integrity even when the transport channel is compromised. | QM / High | REQ-OTA-PKG-001, REQ-OTA-SEC-001 | Tampered package, manifest and signature negative tests | SCN-OTA-SEC-001 |
| ALG-OTA-004 | SWE.1 / SWE.3 | Delta packages shall be gated by declared base version and source-slot hash; on mismatch the agent shall fall back to the complete package or reject before write. | Delta generation from a modified current slot fails verification; AUTOSAR V-UCM models this with `DeltaPackageApplicableVersion`. | QM / High | REQ-OTA-PKG-002 | Delta base mismatch test | SCN-OTA-REC-001 |
| ALG-OTA-005 | SYS.2 / SWE.3 | Staging shall write only the inactive A/B slot; after reboot the boot verifier marks the new slot successful only after integrity and health checks pass, otherwise the previous slot is selected. | A/B fallback keeps the running slot untouched during write; Android `update_verifier` marks success only after dm-verity passes. | ASIL D (illustrative) / High | REQ-OTA-REC-001, REQ-OTA-EXE-001 | Power-loss injection during write and activation | SCN-OTA-REC-001 |
| ALG-OTA-006 | SYS.2 / SWE.3 | Activation shall be gated on a unanimous safe-state and energy vote; on failure of any target in the consistency set, the campaign shall roll back the activated set and revert processed packages. | R156 7.2.2.1.1-7.2.2.1.3 and AUTOSAR V-UCM `kCancelling` rollback semantics. | ASIL D (illustrative) / High | REQ-OTA-COORD-001, REQ-OTA-EXE-001 | Multi-target HIL test with one failing target | SCN-OTA-EXE-001, SCN-OTA-REC-001 |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-OTA-001 | SYS.1 / SYS.2 | The drive-inhibit reaction to an unsafe activation attempt shall complete within 500 ms `(illustrative)` and package verification WCET shall be bounded per release target `(illustrative)`. | Bounded reaction time supports the vehicle safe state without fixing an OEM FTTI. | ASIL D (illustrative) / High | REQ-OTA-EXE-002, REQ-OTA-EXE-001 | HIL fault injection; WCET measurement | SCN-OTA-EXE-002 |
| NFR-OTA-002 | SYS.2 / HWE.1-3 | Dual-bank A/B storage approximately doubles flash for updated partitions; the staging buffer, RAM hash workspace and keep-awake energy shall be budgeted for download, verify, write, activate and recovery. | AOSP A/B and AUTOSAR CP FOTA note the doubled memory and recovery-energy cost; R156 7.2.2.1.2 requires enough power including recovery. | QM / High | REQ-OTA-REC-001, REQ-OTA-EXE-001 | Flash map review; energy budget analysis | SCN-OTA-EXE-001 |
| NFR-OTA-003 | SWE.1 / SWE.3 | Background download and inactive-slot write shall not degrade driving functions, and quiescent current during deferred campaigns shall stay within the vehicle sleep budget `(illustrative)`. | R156 7.2.2.3 requires that driving functions are unaffected where installation runs in the background. | QM / High | REQ-OTA-PERF-001 | Bus-load and sleep-current bench test | SCN-OTA-CAM-001 |
| NFR-OTA-004 | SYS.2 / SWE.3 | The campaign shall report estimated and actual duration per vehicle and pause rollout when a failure or rollback rate threshold is exceeded `(illustrative)`. | Campaign monitoring and pause limits fleet exposure to a defective package. | QM / Medium | REQ-OTA-PERF-002, REQ-OTA-DIAG-001 | Campaign simulation; dashboard audit | SCN-OTA-CAM-001 |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-OTA-001 | SYS.2 / SWE.2 | The TCU OTA client shall exchange the signed Vehicle Package and Software Packages with the backend over TLS using resumable range requests; V-UCM shall reject non-ARXML manifests with `kPackageManifestInvalid`. | Transport protection does not replace end-to-end signature verification; AUTOSAR V-UCM defines ARXML manifests. | QM / High | REQ-OTA-PKG-001, REQ-OTA-PERF-001 | Protocol conformance test; negative manifest test | SCN-OTA-SEC-001 |
| IF-OTA-002 | SYS.2 / SWE.2 | V-UCM shall stream Software Packages to Adaptive UCMs and to flashing adapters for Classic targets, using UDS (ISO 14229-1) routines and transfer services toward Classic bootloaders. | Classic ECUs cannot see other ECUs' update status; a FOTA Master in the Adaptive Platform coordinates activation. | QM / High | REQ-OTA-COORD-001, REQ-OTA-DIAG-001 | Multi-ECU HIL integration test | SCN-OTA-CAM-001 |
| IF-OTA-003 | SYS.2 / SWE.1 | Vehicle State Manager safety conditions, standstill, park brake, engine-off and battery-state signals shall be E2E protected (CRC, sequence counter, timeout) with a freshness timeout of 100 ms `(illustrative)`. | Activation must not proceed on stale or corrupted precondition signals (ISO 26262 Part 6 E2E practice). | ASIL D (illustrative) / High | REQ-OTA-EXE-001 | E2E fault injection; signal-loss test | SCN-OTA-EXE-001 |
| IF-OTA-004 | SYS.2 / SWE.2 | Diagnostics shall expose installed versions, RXSWIN and integrity data via UDS services 0x22 and 0x2E, download via 0x34-0x37, activation checks via 0x31, and authenticated diagnostics via 0x29 SecureAccess. | R156 7.2.1.2 and REQ-OTA-DIAG-001 require readable installation status and diagnosable interrupted updates; R155 governs diagnostic access. | QM / High | REQ-OTA-DIAG-001, REQ-OTA-INV-001, REQ-OTA-SEC-001 | Diagnostic tester read and security-access test | SCN-OTA-EXE-002 |
| IF-OTA-005 | SYS.2 / SWE.1 | The HMI interface shall present purpose, changes, expected duration, unavailable functions and instructions before execution, and success, failure and DTC outcome after execution. | R156 7.2.2.2 and 7.2.2.4 make user information a legal deliverable. | QM / High | REQ-OTA-USER-001, REQ-OTA-USER-002 | HMI review; fault-injection notice test | SCN-OTA-CAM-001, SCN-OTA-REC-001 |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-OTA-001 | SYS.1 | Safety Goal: an OTA download, verification, installation, activation or rollback shall not lead to unsafe driving, unintended drive-away or hazardous loss of safety-relevant functions; FTTI <= 500 ms `(illustrative)`. | Derived from vehicle-level HARA for activation and rollback hazards; ASIL is illustrative until a project HARA assigns it. | ASIL D (illustrative) / High | REQ-OTA-EXE-002, REQ-OTA-REC-001 | HARA/FTA link; vehicle safe-state test | SCN-OTA-EXE-002, SCN-OTA-REC-001 |
| SF-OTA-002 | SYS.2 | TSR: activation shall occur only after a verified vehicle safe state and energy reserve; if any target in the consistency set fails activation or health checks, all activated clusters shall be rolled back or the vehicle placed in a safe state. | R156 7.2.2.1.1-7.2.2.1.3 and AUTOSAR V-UCM `kCancelling` / `kRollingBackFailed` behaviour. | ASIL D (illustrative) / High | REQ-OTA-EXE-001, REQ-OTA-COORD-001 | HIL fault injection on one target | SCN-OTA-EXE-001, SCN-OTA-REC-001 |
| SF-OTA-003 | SWE.1 | SSR: precondition signals, slot state and energy measurements shall be checked for E2E correctness and plausibility; a failed check shall defer activation and report a Dem event without changing the active slot. | ISO 26262 Part 6 Annex D/E E2E and independent monitoring practice. | ASIL D (illustrative) / High | REQ-OTA-EXE-001, REQ-OTA-DIAG-001 | SIL fault injection; Dem event check | SCN-OTA-EXE-001 |
| SF-OTA-004 | SWE.3 | The slot-state module shall store active, pending and boot-attempt counters in dual-inverted form, bound boot retries to 3 `(illustrative)`, and fall back to the previous slot on exhausted retries or power loss during write. | Dual-inverted storage detects single-word corruption; boot counters prevent repeated boots of a non-bootable image. | ASIL D (illustrative) / High | REQ-OTA-REC-001 | Unit test with bit-flip and power-cut injection | SCN-OTA-REC-001 |
| SF-OTA-005 | SWE.4 | Code-level guard: the boot-success marker shall be written only after signature/hash verification and health checks pass; loops shall be bounded and safety ECU RAM/flash shall be protected by FFI from update buffers. | Prevents a torn or unverified image from being marked permanent and preserves freedom from interference with ASIL software. | ASIL D (illustrative) / High | REQ-OTA-SEC-001, REQ-OTA-REC-001 | Static analysis; unit test; memory-protection audit | SCN-OTA-SEC-001, SCN-OTA-REC-001 |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-OTA-001 | HWE.1-3 | The 12 V battery sensor, BMS and DC/DC keep-awake supply shall provide energy for download, verification, flash, activation and recovery; voltage gate thresholds and hysteresis are `(illustrative)` pending OEM battery validation. | R156 7.2.2.1.2 requires enough power including recovery; a public vendor example requires at least 10% state of charge and a healthy 12 V battery. | QM / High | REQ-OTA-EXE-001 | Bench voltage-profile test; HIL low-battery test | SCN-OTA-EXE-001 |
| HWE-OTA-002 | HWE.1-3 | Classic and HPC targets shall provide dual-bank flash with read-while-write or an external staging flash; an immutable bootloader partition shall remain intact during slot writes. | A/B swaps require a second partition and an intact bootloader; AUTOSAR CP FOTA lists read-while-write flash as a prerequisite. | ASIL D (illustrative) / High | REQ-OTA-REC-001, REQ-OTA-SEC-002 | Flash-layout inspection; power-loss bench test | SCN-OTA-REC-001 |
| HWE-OTA-003 | HWE.1-3 | An HSM or tamper-evident OTP region shall store the root public key and monotonic anti-rollback version counters for the boot chain. | R155 Annex 5 M11 requires key protection; AOSP verified boot uses tamper-evident storage to refuse lower versions. | QM / High | REQ-OTA-SEC-001, REQ-OTA-SEC-002 | HSM key-storage audit; downgrade test | SCN-OTA-SEC-001 |
| HWE-OTA-004 | HWE.1-3 | A hardware watchdog and power-fail supervisor shall reset the target if a flash or activation step stalls beyond its supervision window `(illustrative)`. | A stalled update must not leave the vehicle in an undefined state; the bootloader can be restarted after interruption. | ASIL D (illustrative) / High | REQ-OTA-REC-001 | Watchdog timeout and reset injection test | SCN-OTA-REC-001 |
| HWE-OTA-005 | HWE.1-3 | Update transport PHYs shall meet ISO 11898 (CAN FD), ISO 17987 (LIN) and Automotive Ethernet physical-layer requirements with EMC immunity for the vehicle operating environment. | Multi-ECU campaigns use gateway, CAN FD, LIN and Ethernet paths; bus faults must not corrupt flash staging. | QM / Medium | REQ-OTA-COORD-001, REQ-OTA-PERF-001 | EMC and bus fault-injection test | SCN-OTA-CAM-001 |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-OTA-001 | SYS.1 | The vehicle shall offer updates only to compatible configurations, inform the user of purpose, changes, duration and unavailable functions, and obtain approval or schedule where required. | R156 7.1.1, 7.1.2.5 and 7.2.2.2; vehicle-level intent before any destructive step. | QM / High | REQ-OTA-CAM-001, REQ-OTA-USER-001 | Vehicle test; HMI review | SCN-OTA-CAM-001 |
| SYS1-OTA-002 | SYS.1 | The vehicle shall maintain readable installed software versions, integrity data and RXSWIN where used, and reject a package whose authenticity or integrity cannot be verified. | R156 7.2.1.1-7.2.1.2 and 7.1.1.2; R155 Annex 5 M16. | QM / High | REQ-OTA-PKG-001, REQ-OTA-INV-001 | OBD read test; tampered-image test | SCN-OTA-SEC-001 |
| SYS1-OTA-003 | SYS.1 | After a failed or interrupted update the vehicle shall restore the previous software version or enter a safe state, and report the outcome to the user and backend. | R156 7.2.2.1.1 and 7.2.2.4. | ASIL D (illustrative) / High | REQ-OTA-REC-001, REQ-OTA-USER-002 | Power-loss injection; report check | SCN-OTA-REC-001 |
| SYS2-OTA-001 | SYS.2 | The system shall allocate campaign orchestration to one V-UCM or OEM OTA master in the TCU/gateway/HPC, stream packages to Adaptive UCMs and Classic flashing adapters, and define the consistency set before activation. | V-UCM uniqueness is a specification constraint; a Classic target cannot coordinate other ECUs. | QM / High | REQ-OTA-COORD-001, REQ-OTA-CAM-002 | Architecture inspection; multi-target HIL | SCN-OTA-CAM-001 |
| SYS2-OTA-002 | SYS.2 | The system shall allocate Adaptive UCM to Software Cluster and OS updates and full-image OTA or bootloader flash to Classic/infotainment targets, with delta applicability gated by base version. | AUTOSAR UCM excludes calibration/variant coding; there is no single standardised Classic A/B scheme. | QM / High | REQ-OTA-PKG-002, REQ-OTA-COORD-001 | Platform mapping review; delta mismatch test | SCN-OTA-CAM-001 |
| SYS2-OTA-003 | SYS.2 | The Vehicle State Manager, battery management and body systems shall supply gated safe-state, drive-inhibit and energy-reserve inputs to the OTA master; activation shall be deferred or aborted if any gate fails. | R156 7.2.2.1.2, 7.2.2.1.3, 7.2.2.3 and 7.2.2.5. | ASIL D (illustrative) / High | REQ-OTA-EXE-001, REQ-OTA-EXE-002 | HIL fault injection on each precondition | SCN-OTA-EXE-001, SCN-OTA-EXE-002 |
| SYS2-OTA-004 | SYS.2 | The system shall establish a secure boot chain from immutable ROM root of trust through bootloader and verified slot image to application, with monotonic version counters checked at each stage. | Protects against persistent tampering and downgrade across the update path (R155 M16, M11). | QM / High | REQ-OTA-SEC-001, REQ-OTA-SEC-002 | Secure-boot negative test; downgrade test | SCN-OTA-SEC-001 |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-OTA-001 | SWE.1 | The software shall verify package signature and hash at the OTA master and again at the target bootloader or image verifier, and reject versions older than the installed version unless an authorised recovery package is allowed. | End-to-end trust covers a compromised gateway or storage area; anti-rollback must still permit authorised safety recovery. | QM / High | REQ-OTA-PKG-001, REQ-OTA-SEC-001, REQ-OTA-SEC-002 | SIL negative tests; TARA review | SCN-OTA-SEC-001 |
| SWE1-OTA-002 | SWE.1 | The software shall report per-target transfer, staging, activation, health and rollback status, set a DTC on failure, and keep an action history for version reporting. | REQ-OTA-DIAG-001, REQ-OTA-PERF-002 and AUTOSAR RS_UCM_00033/00034. | QM / High | REQ-OTA-DIAG-001, REQ-OTA-PERF-002, REQ-OTA-USER-002 | SIL status test; Dem event check | SCN-OTA-REC-001 |
| SWE1-OTA-003 | SWE.1 | The software shall evaluate E2E-protected safe-state and energy inputs before activation, request driver approval when `ApprovalRequired` is set, and inhibit driving where required. | R156 7.2.2.2-7.2.2.5; V-UCM safety-condition subscription. | ASIL D (illustrative) / High | REQ-OTA-EXE-001, REQ-OTA-EXE-002 | SIL gate test; HIL drive-inhibit test | SCN-OTA-EXE-001, SCN-OTA-EXE-002 |
| SWE2-OTA-001 | SWE.2 | The software architecture shall place V-UCM and FOTA Master in the Adaptive Platform, UCM per Adaptive Machine, and a FOTA Handler as a Complex Device Driver plus UDS bootloader on Classic targets. | AUTOSAR CP EXP FOTA 2.2 and 5.1.1; AUTOSAR SWS V-UCM. | QM / High | REQ-OTA-COORD-001, REQ-OTA-PKG-002 | Architecture inspection; integration test | SCN-OTA-CAM-001 |
| SWE2-OTA-002 | SWE.2 | The software architecture shall partition downloader, manifest parser, verifier, slot manager, precondition gate, campaign state machine and Dem reporter into SWCs with explicit RTE/VFB ports and bounded task scheduling. | ASPICE 4.1 SWE.2 partitioning and FFI between QM update code and ASIL vehicle functions. | QM / High | REQ-OTA-PERF-001, REQ-OTA-EXE-001 | RTE port review; integration test | SCN-OTA-CAM-001, SCN-OTA-EXE-001 |
| SWE2-OTA-003 | SWE.2 | The software architecture shall provide a verified-boot service that checks root key, manifest signature, image hash and anti-rollback counter before handing control to the application. | Secure boot chain from ROM root of trust (R156 7.2.1.1, R155 Annex 5 M16). | QM / High | REQ-OTA-SEC-001, REQ-OTA-SEC-002 | Boot-chain negative test | SCN-OTA-SEC-001 |
| SWE3-OTA-001 | SWE.3 | The verification module shall implement a bounded state machine with chunk accumulation, two-stage signature/hash check, error codes and abort before boot-flag modification on any failure. | Detailed design of ALG-OTA-002 and ALG-OTA-003 before code construction. | QM / High | REQ-OTA-PKG-001, REQ-OTA-SEC-001 | Unit test with corrupted chunk and signature | SCN-OTA-SEC-001 |
| SWE3-OTA-002 | SWE.3 | The slot-state module shall maintain dual-inverted active/pending slot metadata and boot attempt counters, and select the previous slot on power loss or boot failure. | Detailed design of SF-OTA-004 and ALG-OTA-005. | ASIL D (illustrative) / High | REQ-OTA-REC-001 | Unit test with bit-flip and reset injection | SCN-OTA-REC-001 |
| SWE3-OTA-003 | SWE.3 | The precondition module shall apply hysteresis and debounce to voltage and standstill inputs, and pause or defer the campaign when the energy or safe-state gate is lost before commit. | Prevents activation on marginal battery voltage or transient vehicle motion `(illustrative)` debounce values. | ASIL D (illustrative) / High | REQ-OTA-EXE-001, REQ-OTA-PERF-002 | Unit test with voltage ramp and signal dropout | SCN-OTA-EXE-001 |
| SWE4-OTA-001 | SWE.4 | Code shall use static allocation, explicit initialisation, bounded loops and no dynamic memory in safety-related update units, with MISRA C:2025 and CERT C compliance. | Static resource ownership and deterministic execution for the update path. | QM / High | REQ-OTA-PKG-001, REQ-OTA-PERF-001 | Static analysis; unit test | SCN-OTA-CAM-001 |
| SWE4-OTA-002 | SWE.4 | The signature and hash comparison shall iterate over the full fixed-length digest with no early exit on mismatch, report a Dem event, and leave the active slot unchanged on failure. | Reduces timing side channels and guarantees no boot flag is set on invalid software. | QM / High | REQ-OTA-SEC-001, REQ-OTA-USER-002 | Unit test; static analysis | SCN-OTA-SEC-001 |
| SWE4-OTA-003 | SWE.4 | The activation guard shall write dual-inverted slot state only after verification and power-gate success, and fall back to the previously active slot with rollback reporting when any guard fails. | Code-level realisation of SF-OTA-005 and SF-OTA-004. | ASIL D (illustrative) / High | REQ-OTA-REC-001 | Unit test; fault injection; MISRA check | SCN-OTA-REC-001 |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-OTA-001 | SYS.2 / SWE.1 | The OTA master and each target shall verify package authenticity and integrity before activation; verification failure shall block activation, log a security event and report failure. | R156 7.2.1.1 and R155 Annex 5 M16; TARA update threats 12.1-12.4 and 13.1. | QM / High | REQ-OTA-PKG-001, REQ-OTA-SEC-001 | Tampered-image negative test on each target class | SCN-OTA-SEC-001 |
| SEC-OTA-002 | SYS.2 / SWE.1 | Targets shall reject software versions older than the installed version using monotonic counters, with an explicitly authorised recovery path documented in the TARA and safety case. | R155 Annex 5; AOSP verified boot rollback protection; AUTOSAR V-UCM `kOldVersion`. | QM / High | REQ-OTA-SEC-002 | Downgrade attempt and authorised rollback test | SCN-OTA-REC-001 |
| SEC-OTA-003 | SYS.2 / SWE.2 | Signing keys shall be protected in an HSM or KMS with separation of duties, rotation and revocation, and backend access shall follow CSMS controls. | R155 Annex 5 Table B2 mitigations M11 and M3. | QM / High | REQ-OTA-SEC-001, REQ-OTA-LEG-001 | Key-management audit; penetration test | SCN-OTA-SEC-001 |
| SEC-OTA-004 | SYS.2 / HWE | The secure boot chain shall anchor in an immutable ROM root of trust and verify each stage before execution, including the inactive A/B slot at activation. | Prevents execution of an unverified or manipulated image after power cycle. | QM / High | REQ-OTA-SEC-001, REQ-OTA-SEC-002 | Secure-boot chain negative test | SCN-OTA-SEC-001 |
| SEC-OTA-005 | SWE.1 / SWE.2 | Diagnostic access to update routines and version data shall require SecureAccess 0x29 where applicable, and failed verification or rollback events shall be logged for CSMS monitoring. | R155 continual monitoring and incident response; ISO/SAE 21434 Clause 13. | QM / High | REQ-OTA-DIAG-001, REQ-OTA-USER-002 | Diagnostic security test; log inspection | SCN-OTA-EXE-002, SCN-OTA-SEC-001 |

## Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-PLAT-OTA-001 | Functional and algorithmic chain record for OTA campaign, signed verification, A/B staging and activation, DOM -> SWE.4 | REQ-OTA-CAM-001, REQ-OTA-PKG-001, REQ-OTA-REC-001 | Chain trace review |
| SYS.1 | SYS1-OTA-001 | Offer compatible updates, inform the user and execute only under vehicle safe-state and energy preconditions | REQ-OTA-CAM-001, REQ-OTA-USER-001 | Vehicle test; HMI review |
| SYS.2 | SYS2-OTA-002 | Allocate Adaptive UCM Software Cluster updates and full-image Classic/infotainment OTA with gated delta applicability | REQ-OTA-PKG-002, REQ-OTA-COORD-001 | Architecture inspection; delta mismatch test |
| SWE.1 | SWE1-OTA-001 | Verify manifest signature and image hash at master and target, with anti-rollback version check | REQ-OTA-PKG-001, REQ-OTA-SEC-001 | SIL negative tests |
| SWE.2 | SWE2-OTA-001 | Realise V-UCM/FOTA Master, UCM SWCs, FOTA Handler CDD and bootloader with explicit RTE/UDS ports | REQ-OTA-COORD-001, REQ-OTA-DIAG-001 | Integration test |
| SWE.3 | SWE3-OTA-001 | Bounded chunk, signature/hash and slot-state state machines with explicit error codes and abort before boot flag | REQ-OTA-PKG-001, REQ-OTA-REC-001 | Unit test; fault injection |
| SWE.4 | SWE4-OTA-003 | Guarded dual-inverted slot-state write and fallback to previous active slot after check failure | REQ-OTA-REC-001 | Unit test; static analysis |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-PLAT-OTA-002 | Safety chain record from vehicle Safety Goal to code-level activation and rollback guards | REQ-OTA-EXE-001, REQ-OTA-EXE-002, REQ-OTA-REC-001 | HARA/TSR/SSR bidirectional trace review |
| SYS.1 | SF-OTA-001 | Safety Goal: no unsafe driving or hazardous function loss from update, activation or rollback | ASIL D (illustrative) / <= 500 ms (illustrative) | REQ-OTA-EXE-002, REQ-OTA-REC-001 | HARA/FTA link; vehicle test |
| SYS.2 | SF-OTA-002 | TSR: safe-state and energy gating, drive inhibit, consistency-set rollback or safe state | ASIL D (illustrative) / <= 500 ms (illustrative) | REQ-OTA-EXE-001, REQ-OTA-COORD-001 | Multi-target HIL fault injection |
| SWE.1 | SF-OTA-003 | SSR: E2E-protected preconditions, slot-state plausibility, Dem reporting and activation inhibit | ASIL D (illustrative) / <= 100 ms (illustrative) | REQ-OTA-EXE-001, REQ-OTA-DIAG-001 | SIL fault injection |
| SWE.3 | SF-OTA-004 | Dual-inverted slot metadata and boot-attempt counter with bounded 3 retries (illustrative) | ASIL D (illustrative) / boot cycle | REQ-OTA-REC-001 | Unit test; bit-flip and power-cut injection |
| SWE.4 | SF-OTA-005 | Boot-success marker written only after signature/hash and health checks; bounded loops and FFI | ASIL D (illustrative) / WCET budget (illustrative) | REQ-OTA-SEC-001, REQ-OTA-REC-001 | Static analysis; unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-PLAT-OTA-003 | Non-functional and interface chain record for cloud-TCU, V-UCM/UCM, UDS, E2E and resource budgets | REQ-OTA-PERF-001, REQ-OTA-DIAG-001, REQ-OTA-EXE-001 | Interface and timing trace review |
| SYS.1 | NFR-OTA-001 | Bounded drive-inhibit reaction <= 500 ms (illustrative); background update does not degrade driving | REQ-OTA-EXE-002, REQ-OTA-PERF-001 | Vehicle test; bus-load test |
| SYS.2 | IF-OTA-001 | TLS cloud-TCU transfer with resumable range requests; V-UCM ARXML manifest validation | REQ-OTA-PKG-001, REQ-OTA-PERF-001 | Protocol conformance test |
| SWE.1 | IF-OTA-003 | E2E-protected Vehicle State Manager inputs with 100 ms freshness timeout (illustrative) | REQ-OTA-EXE-001 | E2E fault injection |
| SWE.3 | NFR-OTA-003 | Bounded hash workspace, dual-slot flash mapping and deferred-campaign sleep budget (illustrative) | REQ-OTA-REC-001, REQ-OTA-PERF-001 | Flash/RAM budget review; sleep-current test |
| SWE.4 | NFR-OTA-004 | Static allocation, bounded loops and deterministic duration/rollback status reporting | REQ-OTA-PERF-002, REQ-OTA-DIAG-001 | Static analysis; SIL status test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-PLAT-OTA-004 | Hardware and domain chain record for SUMS scope, power gating, dual-bank flash and HSM root of trust | REQ-OTA-LEG-001, REQ-OTA-EXE-001, REQ-OTA-SEC-001 | Domain-to-hardware trace review |
| DOM | DOM-OTA-001 | SUMS and CSMS regulatory scope under R156/R155 with ISO 24089 engineering support | REQ-OTA-LEG-001, REQ-OTA-SEC-001 | Process audit |
| SYS.1 | SYS1-OTA-002 | Vehicle authenticity/integrity, RXSWIN inventory and recovery or safe state | REQ-OTA-PKG-001, REQ-OTA-REC-001, REQ-OTA-INV-001 | Vehicle and OBD read test |
| SYS.2 | SYS2-OTA-003 | Safe-state, energy-reserve and drive-inhibit gate allocation to VSM, BCM and battery management | REQ-OTA-EXE-001, REQ-OTA-EXE-002 | HIL precondition injection |
| HWE.1 | HWE-OTA-001 | 12 V sensor, BMS and DC/DC keep-awake supply sized for full update plus recovery reserve | REQ-OTA-EXE-001 | Bench voltage-profile test |
| HWE.2 | HWE-OTA-002 | Dual-bank read-while-write flash, immutable bootloader partition and watchdog supervision | REQ-OTA-REC-001 | Flash layout review; power-cut bench test |
| HWE.3 | HWE-OTA-003 | HSM/OTP root-key storage and monotonic anti-rollback counters for the secure boot chain | REQ-OTA-SEC-001, REQ-OTA-SEC-002 | HSM audit; downgrade test |

## Vehicle-to-Stack Context Diagram

Traces `DOM-OTA-001`, `SYS1-OTA-001`, `SYS2-OTA-001`, `HWE-OTA-002`, `SWE2-OTA-001`, `SWE3-OTA-001` and `SWE4-OTA-003` from vehicle intent down to guarded code.

```mermaid
flowchart TD
    V["Vehicle / Driver / Cloud Backend"] --> DOM["DOM-OTA: R156 SUMS, R155 CSMS, ISO 24089"]
    DOM --> S1["SYS.1-OTA: campaign, safe update, recovery, user notice"]
    S1 --> S2["SYS.2-OTA: TCU, gateway, HPC UCM, Classic ECU"]
    S2 --> HWE["HWE-OTA: dual-bank flash, HSM, battery sensor, watchdog"]
    S2 --> SWE1["SWE.1-OTA: signature, hash, SSR and E2E gates"]
    SWE1 --> SWE2["SWE.2-OTA: V-UCM, UCM SWC, FOTA Handler, bootloader"]
    SWE2 --> SWE3["SWE.3-OTA: verify and slot-state runnables"]
    SWE3 --> SWE4["SWE.4-OTA: MISRA C guarded activation and rollback"]
```

## System Architecture Diagram

Traces `SYS2-OTA-001`, `SYS2-OTA-003`, `SYS2-OTA-004`, `HWE-OTA-001`, `HWE-OTA-002`, `HWE-OTA-003` and `SF-OTA-002`, showing cloud-to-TCU-to-gateway-to-ECU A/B slots, power gating and the safe-state path.

```mermaid
flowchart LR
    CLOUD["Cloud Backend / SUMS / Signing HSM"] -->|"TLS + signed Vehicle Package"| TCU["TCU OTA Client"]
    TCU --> GW["Central Gateway / FOTA Master"]
    GW --> VSM["Vehicle State Manager"]
    GW --> HPC["HPC Adaptive Machine"]
    HPC --> UCM["UCM Software Cluster Manager"]
    UCM --> SLOTA["HPC A/B Slots + Verified Boot"]
    GW -->|"CAN FD / Ethernet / UDS"| CLASSIC["Classic ECU Bootloader"]
    CLASSIC --> SLOTB["Classic Inactive Slot"]
    CLASSIC --> ACTB["Classic Active Slot"]
    IBS["12 V Battery Sensor / BMS / DC-DC"] --> GATE["Power and Voltage Gate"]
    VSM --> GATE
    GATE -->|"safe-state and energy pass"| UCM
    GATE -->|"safe-state and energy pass"| CLASSIC
    GATE -->|"gate lost or rollback failed"| SAFE["Vehicle Safe State / Drive Inhibit"]
    HSM["HSM / OTP Anti-Rollback Counter"] --> SLOTA
    HSM --> CLASSIC
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-OTA-001` through `ALG-OTA-006`, `SF-OTA-002`, `SF-OTA-004` and `SEC-OTA-001` with signature-failure and power-loss rollback branches.

```mermaid
flowchart TD
    A["Campaign Offer / VIN and Config Compatibility"] --> B["Resumable Chunk Download + Chunk Hash"]
    B --> C{"Manifest Signature and Image Hash OK"}
    C -->|"no"| R1["Reject Package, Log Security Event, Keep Active Slot, Dem"]
    C -->|"yes"| D{"Delta Base Version Applicable"}
    D -->|"no"| F["Fall Back to Full Package or Reject"]
    D -->|"yes"| E["Write Inactive A/B Slot and Verify"]
    E --> P{"Power, Voltage and Safe-State Gate OK"}
    P -->|"no"| W["Defer or Abort Before Destructive Step"]
    P -->|"yes"| G["Activate Slot and Reboot"]
    G --> H{"Boot Verifier and Health Checks OK"}
    H -->|"yes"| I["Mark Slot Successful, Commit, Report Versions"]
    H -->|"no"| J["Select Previous Slot, Roll Back Consistency Set, Dem"]
    E -.->|"power loss during write"| K["Bootloader Detects Incomplete Slot"]
    K --> J
```

## Interaction Sequence Diagram

Traces `SWE1-OTA-002`, `SWE2-OTA-002`, `SWE3-OTA-001`, `IF-OTA-002`, `SF-OTA-002` and `SCN-OTA-SEC-001` / `SCN-OTA-REC-001`, including signature-failure and power-loss rollback injection.

```mermaid
sequenceDiagram
    autonumber
    participant DRV as Driver / HMI
    participant BE as Cloud Backend
    participant TCU as TCU OTA Client
    participant VU as V-UCM or FOTA Master
    participant VSM as Vehicle State Manager
    participant SWC as UCM Verify and Slot SWC
    participant ECU as Adaptive UCM / Classic Bootloader
    participant DEM as Dem / Diag
    participant TST as Diagnostic Tester

    BE->>TCU: Offer signed Vehicle Package
    TCU->>VU: Transfer manifest and packages
    VU->>VSM: Subscribe to safe-state and energy conditions
    VU->>DRV: Request approval and show notice
    DRV-->>VU: Approval granted
    VU->>SWC: Rte_Write_PackageVerifyRequest with E2E
    SWC->>ECU: Verify signature and hash, stage inactive A/B slot
    alt Signature failure injection
        ECU-->>SWC: kAuthenticationFailed
        SWC-->>VU: Reject package, keep active slot
        VU->>DEM: Report verification failure event
        VU->>BE: Report campaign cancelled
    else Power loss during inactive slot write
        ECU-->>SWC: Reset and incomplete slot marker detected
        VSM-->>VU: Energy gate lost
        VU->>ECU: Select previous active slot and rollback set
        ECU-->>VU: Previous version bootable
        VU->>DEM: Report interrupted update and rollback
        VU->>DRV: Show failure notice
    else Normal activation
        VSM-->>VU: Standstill and energy reserve valid
        VU->>ECU: Activate inactive slot via UCM Finish or UDS routine
        ECU-->>SWC: Boot verifier and health result OK
        SWC-->>VU: Activation confirmed
        VU->>DEM: Clear pending update DTC
        VU->>BE: Report success and installed versions
    end
    TST->>ECU: UDS 0x22 read version and RXSWIN
    ECU-->>TST: Version and integrity data
```

## SWC and Software Architecture Diagram

Traces `SWE2-OTA-001`, `SWE2-OTA-002`, `SWE2-OTA-003`, `IF-OTA-002`, `SWE1-OTA-003` and `SEC-OTA-004`, contrasting Adaptive UCM with the Classic bootloader path.

```mermaid
flowchart TD
    subgraph AP["AUTOSAR Adaptive Platform / HPC"]
        VUCM["V-UCM SWC: Campaign State Machine"]
        UCM["ara::ucm UCM SWC: Software Cluster Processing"]
        SM["State Management and Vehicle State Manager Adapter"]
        VER["Verify and Slot-State Runnable Group"]
        APCOM["ara::com / SomeIP and RTE VFB"]
        CRYPTO["Crypto Service: Signature and Hash"]
        DEMAP["Dem and Diagnostic Service"]
    end
    subgraph CP["AUTOSAR Classic Platform ECU"]
        FOTH["FOTA Handler CDD"]
        DCM["UDS Dcm and Dsp"]
        BL["Flash Bootloader: Verify and A/B Switch"]
        ASET["Active Slot Application SWCs"]
        PSET["Inactive Slot Staging Area"]
        WDGM["WdgM and Hardware Watchdog"]
    end
    VUCM --> APCOM
    UCM --> APCOM
    SM --> VUCM
    APCOM --> VER
    VER --> CRYPTO
    VER --> DEMAP
    APCOM -->|"Vehicle Package and Software Packages"| FOTH
    DCM --> FOTH
    FOTH --> BL
    BL --> PSET
    BL --> ASET
    BL --> WDGM
```

## State Flow and State Machine

Traces `ALG-OTA-006`, `SF-OTA-002`, `SWE3-OTA-001` and `SWE3-OTA-003`. Campaign states follow the AUTOSAR V-UCM R26-11 aliases used in [OTA Update Lifecycle](update-lifecycle.md): `VPTransfer` = `kVehiclePackageTransferring`, `SWTransfer` = `kSoftwarePackage_Transferring`, `RollbackFailed` = `kRollingBackFailed`; commit happens through the UCM `Finish` call in `VehicleChecking`.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Deferred: offer incompatible or energy low
    Deferred --> Syncing: preconditions satisfied
    Idle --> Syncing: campaign start
    Syncing --> VPTransfer: send signed vehicle package
    VPTransfer --> Idle: manifest invalid or signature failed
    VPTransfer --> SWTransfer: vehicle package authenticated
    SWTransfer --> Processing: packages transferred and chunks verified
    Processing --> Activating: staging verified and safe state granted
    Processing --> Deferred: voltage or safe-state gate lost
    Activating --> VehicleChecking: slots activated and rebooted
    VehicleChecking --> Committed: boot verifier and health checks pass
    Committed --> Idle: report versions and close campaign
    VehicleChecking --> Cancelling: health check failed on any target
    Activating --> Cancelling: power loss or verification failed
    Processing --> Cancelling: write failed or user cancelled
    Cancelling --> Idle: previous slot and consistency set restored
    Cancelling --> RollbackFailed: one UCM failed to revert
    RollbackFailed --> SafeState: drive inhibit and service escalation
    SafeState --> Idle: service recovery confirmed
```

## Module Design and Code-Level Design

**SWE.3 module contract (illustrative budgets):** `OTA_VerifyAndActivate` runnable group, 20 ms cyclic scheduling `(illustrative)`, WCET <= 15 ms per verification slice and RAM <= 8 KiB `(illustrative)`.

| Contract element | Design |
|---|---|
| Input ports | `Rte_Read_VSM_SafeStateAndEnergy` (E2E CRC + counter), `Rte_Read_Pkg_ChunkData`, `Rte_Read_Pkg_SignedManifest`, `Rte_Read_Slot_ActiveVersion` |
| Output ports | `Rte_Write_Slot_ActivateRequest`, `Rte_Write_Campaign_Status`, `Rte_Write_HMI_Notice`, `Dem_SetEventStatus` |
| Internal data | `static uint8_t s_au8ExpectedHash[OTA_HASH_LEN]`, `static OtaSlotState_t s_astSlotState[2]` (dual-inverted primary and complement), `static uint32_t s_u32BootAttemptCnt`, `static OtaCampaignPhase_t s_ePhase` |
| Error handling | `OTA_OK`, `OTA_ERR_SIGNATURE`, `OTA_ERR_HASH`, `OTA_ERR_POWER_GATE`, `OTA_ERR_SLOT_STATE`, `OTA_ERR_ROLLBACK`; every error path keeps the active slot unchanged and reports a Dem event |
| Safety mechanism | Dual-inverted slot-state storage, bounded boot retry counter, activation only after signature/hash/gate success (traces `SF-OTA-003`, `SF-OTA-004`, `SF-OTA-005`) |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative):**

```c
#include <stdint.h>
#include <stdbool.h>

#define OTA_HASH_LEN 32U
#define OTA_MAX_BOOT_RETRIES 3U
#define OTA_SLOT_A 0U
#define OTA_SLOT_B 1U
#define OTA_SLOT_PRIMARY 0U
#define OTA_SLOT_INVERSE 1U
#define OTA_VOLTAGE_MIN_MV 11500U

typedef enum {
    OTA_PHASE_IDLE = 0,
    OTA_PHASE_STAGED = 1,
    OTA_PHASE_VERIFYING = 2,
    OTA_PHASE_ROLLED_BACK = 3
} OtaCampaignPhase_t;

typedef enum {
    OTA_OK = 0,
    OTA_ERR_SIGNATURE = 1,
    OTA_ERR_HASH = 2,
    OTA_ERR_POWER_GATE = 3,
    OTA_ERR_SLOT_STATE = 4,
    OTA_ERR_ROLLBACK = 5
} OtaResult_t;

static uint8_t s_au8ExpectedHash[OTA_HASH_LEN] = {0U};
static uint8_t s_au8StagedHash[OTA_HASH_LEN] = {0U};
static uint16_t s_au16SlotState[2U][2U] = {{0U, 0U}, {0U, 0U}};
static uint32_t s_u32BootAttemptCnt = 0U;
static OtaCampaignPhase_t s_ePhase = OTA_PHASE_IDLE;

static bool Ota_SlotStateValid(uint16_t u16Primary, uint16_t u16Inverse)
{
    return ((uint16_t)(u16Primary ^ 0xFFFFU) == u16Inverse);
}

static bool Ota_HashEqual(const uint8_t *pu8Expected, const uint8_t *pu8Actual)
{
    bool bEqual = true;
    uint32_t u32Idx;

    for (u32Idx = 0U; u32Idx < OTA_HASH_LEN; ++u32Idx)
    {
        if (pu8Expected[u32Idx] != pu8Actual[u32Idx])
        {
            bEqual = false;
        }
    }
    return bEqual;
}

static void Ota_WriteDualSlotState(uint8_t u8Slot, uint16_t u16Value)
{
    if (u8Slot < 2U)
    {
        s_au16SlotState[u8Slot][OTA_SLOT_PRIMARY] = u16Value;
        s_au16SlotState[u8Slot][OTA_SLOT_INVERSE] = (uint16_t)(u16Value ^ 0xFFFFU);
    }
}

static OtaResult_t Ota_VerifyAndActivate(uint32_t u32SupplyMv,
                                         bool bSignatureOk,
                                         bool bSafeStateOk,
                                         uint8_t u8ActiveSlot)
{
    OtaResult_t eResult = OTA_ERR_SLOT_STATE;

    if ((u8ActiveSlot == OTA_SLOT_A) || (u8ActiveSlot == OTA_SLOT_B))
    {
        s_ePhase = OTA_PHASE_VERIFYING;
        if (!bSignatureOk)
        {
            eResult = OTA_ERR_SIGNATURE;
            (void)Dem_SetEventStatus(OTA_DEM_SIGNATURE_FAIL, DEM_EVENT_STATUS_FAILED);
        }
        else if (!Ota_HashEqual(s_au8ExpectedHash, s_au8StagedHash))
        {
            eResult = OTA_ERR_HASH;
            (void)Dem_SetEventStatus(OTA_DEM_HASH_FAIL, DEM_EVENT_STATUS_FAILED);
        }
        else if ((u32SupplyMv < OTA_VOLTAGE_MIN_MV) || (!bSafeStateOk))
        {
            eResult = OTA_ERR_POWER_GATE;
            (void)Dem_SetEventStatus(OTA_DEM_POWER_GATE_FAIL, DEM_EVENT_STATUS_FAILED);
        }
        else
        {
            uint8_t u8TargetSlot = (u8ActiveSlot == OTA_SLOT_A) ? OTA_SLOT_B : OTA_SLOT_A;
            uint16_t u16Primary = s_au16SlotState[u8TargetSlot][OTA_SLOT_PRIMARY];
            uint16_t u16Inverse = s_au16SlotState[u8TargetSlot][OTA_SLOT_INVERSE];

            if (Ota_SlotStateValid(u16Primary, u16Inverse) &&
                (s_u32BootAttemptCnt < OTA_MAX_BOOT_RETRIES))
            {
                Ota_WriteDualSlotState(u8TargetSlot, (uint16_t)(u16Primary + 1U));
                eResult = OTA_OK;
                (void)Dem_SetEventStatus(OTA_DEM_ACTIVATE_OK, DEM_EVENT_STATUS_PASSED);
            }
            else
            {
                eResult = OTA_ERR_ROLLBACK;
            }
        }
    }

    if (eResult != OTA_OK)
    {
        s_ePhase = OTA_PHASE_ROLLED_BACK;
        Ota_WriteDualSlotState(u8ActiveSlot, s_au16SlotState[u8ActiveSlot][OTA_SLOT_PRIMARY]);
        (void)Dem_SetEventStatus(OTA_DEM_ROLLBACK_REPORT, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        s_ePhase = OTA_PHASE_STAGED;
    }

    return eResult;
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| UNECE R156 (00 series, in force 22 January 2021) requires authenticity and integrity (7.2.1.1), restoration or safe state after failed/interrupted update (7.2.2.1.1), enough power including recovery (7.2.2.1.2), safe execution state (7.2.2.1.3), user information (7.2.2.2), no driving when unsafe (7.2.2.3) and preconditions (7.2.2.5); 01 series in force 4 June 2026 adds RXSWIN gating 7.1.1.3 and 7.1.4 | [EUR-Lex R156 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [C.N.237.2026](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf) | Standard / Verified |
| ISO 24089:2023 + Amd 1:2024 is voluntary software update engineering guidance; R156 does not cite it as mandatory and UNECE guidance calls it supportive for SUMS | [ISO 24089:2023](https://www.iso.org/standard/77796.html), [ECE/TRANS/WP.29/2026/46](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf) | Standard / Verified |
| UNECE R155 Annex 5 lists update threats 12.1-12.4 and 13.1 and mitigations M16 (secure software update procedures), M11 (key protection), M3 (back-end controls); CSMS certificate valid at most three years | [EUR-Lex R155 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) | Standard / Verified |
| AUTOSAR AP R26-11 V-UCM campaign states `kIdle`, `kSyncing`, `kVehiclePackageTransferring`, `kSoftwarePackage_Transferring`, `kProcessing`, `kActivating`, `kVehicleChecking`, `kCancelling`, `kRollingBackFailed`, one V-UCM per vehicle, and Software Cluster unit excluding calibration/variant coding | [AUTOSAR SWS V-UCM R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [AUTOSAR RS UCM R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf) | Standard / Verified |
| AUTOSAR Classic FOTA installs in the background over several driving cycles, activates in a vehicle safe state, keeps previous software for ECU-internal rollback, restores user data on rollback, and realises FOTA Handler as a CDD steered by a FOTA Master in the Adaptive Platform | [AUTOSAR CP EXP FOTA R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf) | Standard / Verified |
| A/B slots keep the unused slot as fallback, roughly double flash for updated partitions, and Android verified boot records the most recent version in tamper-evident storage to refuse lower versions | [AOSP A/B](https://source.android.com/docs/core/ota/ab), [AOSP Verify boot](https://source.android.com/docs/security/features/verifiedboot/verified-boot) | Vendor claim / Verified |
| Tesla scheduled automatic install requires parked at Home with more than 10% energy; a service bulletin requires at least 10% state of charge and a healthy 12 V battery; vehicle cannot be driven during installation | [Tesla Software Updates](https://www.tesla.com/support/software-updates), [NHTSA Tesla Service Bulletin SB-20-00-001](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172384-9999.pdf) | Vendor claim / Verified |
| ASIL D goals, 500 ms drive-inhibit FTTI, 100 ms E2E timeout, 11.5 V voltage gate, 20 ms task period, 15 ms WCET, 8 KiB RAM, 3 boot retries and campaign pause thresholds | Not fixed by the cited standards; engineering estimates for chain design | (illustrative) |
| R155/R156 are manufacturer CSMS/SUMS type-approval regulations, not ECU certificates; ISO 26262 impact analysis must be re-run when safety-related software changes | [Real reality-check report](../../../docs/reality-check/REALITY_CHECK_REPORT.md), [ISO 26262-1:2018](https://www.iso.org/standard/68383.html) | Verified / (assumption) |

## References

1. [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and [Level-Chain Template](../../../templates/level-chain-template.md) - accessed 2026-12-26 (repository baseline).
2. [OTA Software Update Platform](README.md) and [OTA Update Lifecycle](update-lifecycle.md) - accessed 2026-12-26 (canonical `REQ-OTA-*` and `SCN-OTA-*` IDs).
3. [Reality Check Report](../../../docs/reality-check/REALITY_CHECK_REPORT.md) and [Sources](../../../docs/reality-check/SOURCES.md) - accessed 2026-12-26.
4. ASPICE 4.1, [Automotive SPICE](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard).
5. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 21448:2022](https://www.iso.org/standard/89949.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 (Standard).
6. [ISO 24089:2023](https://www.iso.org/standard/77796.html) and [ISO 24089:2023/Amd 1:2024](https://www.iso.org/standard/87522.html) - accessed 2026-12-25 (Standard).
7. [EUR-Lex UN R156 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [C.N.237.2026](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf), [ECE/TRANS/WP.29/2026/46](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf) - accessed 2026-12-25 (Standard).
8. [EUR-Lex UN R155 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) - accessed 2026-12-25 (Standard).
9. [AUTOSAR AP SWS V-UCM R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [AUTOSAR AP RS UCM R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf), [AUTOSAR CP EXP FOTA R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf) - accessed 2026-12-25 (Standard).
10. [AOSP A/B Updates](https://source.android.com/docs/core/ota/ab), [AOSP Verified Boot](https://source.android.com/docs/security/features/verifiedboot/verified-boot) - accessed 2026-12-25 (Vendor claim).
11. [MISRA C:2025](https://www.misra.org.uk/) and [CERT C](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (Standard).
12. [ISO 14229-1](https://www.iso.org/standard/72439.html), [ISO 11898-1](https://www.iso.org/standard/86384.html), [ISO 17987-1](https://www.iso.org/standard/65186.html) - accessed 2026-12-25 (Standard).
13. [Tesla Software Updates](https://www.tesla.com/support/software-updates), [NHTSA Tesla Service Bulletin SB-20-00-001](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172384-9999.pdf) - accessed 2026-12-25 (Vendor claim).

---
*See also: [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Spec Kit V-Model Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
