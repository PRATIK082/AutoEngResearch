# Level Chain - Connectivity Domain (TCU / V2X / Gateway / OTA Distribution)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, TARA and project-specific architecture)  
**Owner:** Connectivity domain / TCU and OTA platform owner  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Chain records:** `CH-CON-001` (Functional / Algorithmic Chain), `CH-CON-002` (Safety Chain), `CH-CON-003` (Non-Functional / Interface Chain), `CH-CON-004` (Hardware and Domain Chain)  
**Canonical anchors:** `REQ-CONN-*-001` (illustrative ID patterns in [Connectivity domain README](README.md) section 6), the defined `REQ-OTA-*` requirement records and `SCN-CONN-*` / `SCN-OTA-*` scenario records in [Connectivity domain README](README.md) and [OTA Software Update Platform](../../03-platform/ota/README.md)  
**Normative basis:** [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262:2018, ISO/SAE 21434:2021, MISRA C:2025, CERT C); [Communication and Diagnostic Standards](../../08-standards/communication-and-diagnostic-standards.md)

## 1. Feature scope and assumptions

This level chain expands the connectivity domain into an unbroken, bidirectional chain from OEM and regulatory intent (DOM / SYS.1) through TCU, V2X OBU, cybersecurity gateway, central gateway/HPC, antennas, backup battery and HSM allocation (SYS.2 / HWE), software requirements and Adaptive AUTOSAR plus Linux architecture (SWE.1 / SWE.2), module design (SWE.3) and code-level security and safety guards (SWE.4). Covered functions are TCU/telematics (112 eCall, remote services, fleet telemetry), V2X messaging, cellular/Wi-Fi/Bluetooth/GNSS and eSIM management, the cybersecurity/DoIP gateway, cloud/fleet interface, and OTA download, verification, activation and rollback distribution. Non-goals: ADAS actuation decisions from V2X, infotainment HMI/apps, crash sensing in the ACU, and backend campaign policy (all referenced at the interface boundary only, per [Connectivity domain README](README.md) section 1.2).

**ASIL assumption:** eCall availability after a severe crash is treated as ASIL B *(assumption)* with an ASIL B *(assumption)* safety goal; remote services, V2X message transport, hotspot and OTA distribution are QM with a safety interface to eCall and to drive-inhibit during installation (see `REQ-OTA-EXE-002`). All numeric thresholds, FTTI values, task periods, WCET/RAM budgets, DTC event names, pin assignments and current limits in this document are *(illustrative)* or *(assumption)* unless explicitly labelled Standard with a cited public source. The `REQ-CONN-*-001` identifiers are illustrative patterns published in [Connectivity domain README](README.md) section 6, not allocated requirement records; traces to them are explicitly marked as illustrative patterns. The `REQ-OTA-*` and `SCN-CONN-*` / `SCN-OTA-*` traces point to defined canonical records. Per `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, SWE.3 denotes module/detailed design and SWE.4 denotes code-level design and implementation constructs, reported with their ASPICE 4.1 mapping so no process claim contradicts ASPICE.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-CON-001 | DOM | EU 112 eCall is mandatory for new M1/N1 vehicle types from 31 March 2018 with automatic and manual triggering and Galileo/EGNOS-compatible receivers; packet-switched 4G/5G IMS eCall is required for new vehicles approved after 31 March 2018 from 1 January 2027 (Regulation (EU) 2015/758 and Delegated Regulation (EU) 2024/1180, Standard). | Statutory emergency-call availability across 2G/3G phase-out. | ASIL B *(assumption)* / Critical | `REQ-CONN-ECALL-001` *(illustrative pattern)*, `SCN-CONN-ECALL-001`, `SCN-CONN-ROAM-001` | Regulation review, type-approval and roaming vehicle test | `SCN-CONN-ECALL-001`, `SCN-CONN-ROAM-001` |
| DOM-CON-002 | DOM | eCall backup power shall support 5 minutes of voice, 60 minutes of call-back idle mode and another 5 minutes of voice; eCall logs follow T9 (1 hour no auto-answer), deletion within 13 hours, at most three stored locations and separation from third-party service (TPS) data (Delegated Regulations (EU) 2017/79 and 2025/1871, Standard). | Post-crash survivability and statutory privacy protection. | ASIL B *(assumption)* / Critical | `REQ-CONN-ECALL-001` *(illustrative pattern)*, `REQ-CONN-PRIV-001` *(illustrative pattern)*, `SCN-CONN-ECALL-003` | Backup-power test after deceleration, privacy log audit | `SCN-CONN-ECALL-001`, `SCN-CONN-ECALL-003` |
| DOM-CON-003 | DOM | UNECE R155 (CSMS) and R156 (SUMS) entered into force on 22 January 2021, with EU application from July 2022 for new types and July 2024 for all new vehicles; ISO/SAE 21434:2021 governs TARA and operations/maintenance, and ISO 24089:2023 is voluntary support for SUMS (Standard). OEM policy separates vehicle-side connectivity/OTA transport from backend campaign creation and approval. | Regulatory cybersecurity and software-update obligations with clear domain ownership. | Security / Critical | `REQ-CONN-SEC-001` *(illustrative pattern)*, `REQ-OTA-LEG-001` | CSMS/SUMS audit, R155/R156 gap review | `SCN-CONN-OTA-001`, `SCN-OTA-SEC-001` |
| DOM-CON-004 | DOM | Regional spectrum and identity policy: EU harmonises 5.875-5.935 GHz for ITS and the US transitions 5.850-5.925 GHz to C-V2X; eSIM provisioning follows GSMA SGP.02, SGP.22 or SGP.32 (Standard); connectivity owns radio transport and validation while ADAS owns V2X application decisions. | Avoids non-compliant regional radio use and duplicated authority. | QM / High | `REQ-CONN-V2X-001` *(illustrative pattern)*, `SCN-CONN-V2X-001`, `SCN-CONN-ROAM-001` | Market variant review, regulatory spectrum check | `SCN-CONN-V2X-001`, `SCN-CONN-ESIM-001`, `SCN-CONN-ROAM-001` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-CON-001 | SWE.1 / SWE.3 | Arbitrate automatic eCall from an E2E-protected ACU crash signal plus hardwire crash input and manual SOS with 200 ms debounce *(illustrative)*; switch to backup power when main supply fails, assemble MSD with GNSS validity and age, and set AIeC or MIeC indication. | Deterministic crash-call trigger with safe power source and valid location data. | ASIL B *(assumption)* / Critical | `REQ-CONN-ECALL-001` *(illustrative pattern)*, `SCN-CONN-ECALL-001`, `SCN-CONN-ECALL-002` | SIL state coverage, HIL crash/power-cut injection | `SCN-CONN-ECALL-001`, `SCN-CONN-ECALL-002` |
| ALG-CON-002 | SWE.1 / SWE.3 | Network/session manager selects PLMN by home-then-visited priority, retries eSIM profile download and restores the last working profile on failure, caps hotspot clients and reserves cellular QoS for eCall and V2X traffic, and marks GNSS position stale when fix age exceeds 10 s *(illustrative)*. | Maintains service continuity without starving safety-relevant traffic. | QM with safety interface / High | `REQ-CONN-REMOTE-001` *(illustrative pattern)*, `SCN-CONN-NET-001`, `SCN-CONN-HOT-001`, `SCN-CONN-ESIM-001` | Network simulator test, roaming and hotspot load test | `SCN-CONN-NET-001`, `SCN-CONN-HOT-001`, `SCN-CONN-ESIM-001`, `SCN-CONN-GNSS-001` |
| ALG-CON-003 | SWE.1 / SWE.3 | Generate CAM at 10 Hz and event-triggered DENM *(illustrative)*; verify received IEEE 1609.2 / ETSI signatures and certificate expiry or revocation, check position plausibility against GNSS and vehicle speed, and forward warnings to ADAS/HMI as advisory only. | Prevents spoofed or implausible V2X messages from influencing vehicle behaviour. | QM with safety interface / High | `REQ-CONN-V2X-001` *(illustrative pattern)*, `SCN-CONN-V2X-001`, `SCN-CONN-CERT-001` | V2X conformance test, spoofing/replay fault injection | `SCN-CONN-V2X-001`, `SCN-CONN-CERT-001`, `SCN-CONN-GNSS-001` |
| ALG-CON-004 | SWE.1 / SWE.3 | OTA downloader verifies the hash of each received block, resumes from the last contiguous verified block after network loss, applies exponential backoff with 30 s cap *(illustrative)*, and throttles background bandwidth so driving functions are not degraded. | Avoids re-download of large packages and protects cellular safety traffic. | QM / High | `REQ-OTA-PERF-001`, `SCN-CONN-OTA-001` | Network-loss injection, throughput and resume test | `SCN-CONN-OTA-001`, `SCN-OTA-CAM-001` |
| ALG-CON-005 | SWE.1 / SWE.3 | OTA verifier checks Director and Image repository metadata following the Uptane framework (Standard), validates manifest signature, image hash, compatibility, dependency set and delta base, enforces monotonic version anti-rollback, and triggers atomic activation or rollback of the consistency set. | Prevents tampered, incompatible or downgraded software from becoming active. | QM with safety interface / Critical | `REQ-OTA-PKG-001`, `REQ-OTA-PKG-002`, `REQ-OTA-COORD-001`, `REQ-OTA-SEC-002` | Negative verification tests, downgrade test, power-loss during activation | `SCN-OTA-SEC-001`, `SCN-OTA-REC-001`, `SCN-CONN-OTA-001` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-CON-001 | SYS.1 / SYS.2 | Complete eCall initiation and MSD delivery within the type-approval timing envelope, and detect loss of the crash signal path within FTTI <= 1000 ms *(assumption)* with occupant warning and DTC. | Bounds emergency-call reaction and informs the occupant of degraded availability. | ASIL B *(assumption)* / Critical | `REQ-CONN-PERF-001` *(illustrative pattern)*, `REQ-CONN-SAFE-001` *(illustrative pattern)*, `SCN-CONN-ECALL-003` | Vehicle timing trace, CAN fault injection | `SCN-CONN-ECALL-001`, `SCN-CONN-ECALL-003` |
| NFR-CON-002 | SYS.2 / SWE.1 | Wake from sleep to serve a remote command <= 2 s, cellular attach <= 10 s, remote command end-to-end latency <= 5 s, and GNSS cold time-to-first-fix <= 30 s *(all assumption)*. | Allocates a measurable timing budget across modem, cloud and vehicle bus. | QM / Medium | `REQ-CONN-PERF-001` *(illustrative pattern)*, `SCN-CONN-PWR-001` | Network simulator and bench timing measurement | `SCN-CONN-PWR-001`, `SCN-CONN-NET-001` |
| NFR-CON-003 | SWE.2 / SWE.3 | TCU main task period 10 ms, connectivity-management WCET <= 200 us, RAM <= 2 MB and ROM <= 8 MB *(all illustrative)*; V2X HSM signs at 10 Hz *(illustrative)* without exceeding message-generation deadline. | Deterministic real-time execution inside cost-constrained TCU hardware. | QM with safety interface / High | `REQ-CONN-PERF-001` *(illustrative pattern)*, `REQ-OTA-PERF-001` | WCET measurement, linker map review, HSM throughput bench | `SCN-CONN-V2X-001`, `SCN-OTA-CAM-001` |
| NFR-CON-004 | HWE / SWE.3 | Maintain OEM sleep quiescent current target *(assumption; OEM-specific, no single industry number published)* while supporting key-off wake on paging, timer or in-vehicle event, plus backup-battery self-test and cold-temperature margin *(assumption)*. | Protects 12 V battery while keeping eCall and remote wake available. | ASIL B *(assumption)* / Medium | `REQ-CONN-ENV-001` *(illustrative pattern)*, `SCN-CONN-PWR-001`, `SCN-CONN-ECALL-003` | Quiescent-current bench, cold-chamber self-test | `SCN-CONN-PWR-001`, `SCN-CONN-ECALL-003` |
| NFR-CON-005 | SWE.1 / SWE.3 | Report estimated and actual campaign duration per vehicle and pause a campaign when the failure or rollback rate exceeds an OEM threshold *(assumption)*; background download shall not degrade driving functions. | Limits fleet-wide exposure to a faulty package (ISO 24089 campaign monitoring). | QM / High | `REQ-OTA-PERF-002`, `REQ-OTA-PERF-001` | Campaign simulation, bus-load HIL test | `SCN-OTA-CAM-001`, `SCN-CONN-OTA-001` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-CON-001 | SYS.2 / HWE | Terminate cellular main and diversity/MIMO, GNSS, V2X, Wi-Fi/Bluetooth antennas via coaxial connectors with antenna-disconnect detection; acquire SOS discrete input and ACU crash hardwire plus CAN FD crash signal per ISO 11898-1/2 *(pin allocation illustrative)*. | Physical path diversity and fault detection for safety-relevant radio and crash inputs. | ASIL B *(assumption)* / Critical | `REQ-CONN-IF-001` *(illustrative pattern)*, `SCN-CONN-ECALL-003` | RF bench, antenna unplug test, HIL I/O test | `SCN-CONN-ECALL-001`, `SCN-CONN-ECALL-003`, `SCN-CONN-GNSS-001` |
| IF-CON-002 | SYS.2 / SWE.2 | Exchange vehicle state, ignition and crash signals on CAN FD, and SOME/IP services over 100/1000BASE-T1 Automotive Ethernet with DoIP (ISO 13400-2) edge routing and UDS (ISO 14229-1) services; protect crash and vehicle-state signals with AUTOSAR E2E CRC/counter and 50 ms timeout *(illustrative)*. | Segmented in-vehicle transport with integrity and timeout supervision. | ASIL B *(assumption)* with QM gateway / High | `REQ-CONN-IF-001` *(illustrative pattern)*, `REQ-CONN-DIAG-001` *(illustrative pattern)*, `SCN-CONN-DIAG-001` | E2E bus fault injection, DoIP/UDS conformance, gateway firewall test | `SCN-CONN-DIAG-001`, `SCN-CONN-ECALL-001` |
| IF-CON-003 | SYS.2 / SWE.1 | Connect to OEM cloud/TSP, OTA backend, eSIM SM-DP+/eIM and V2X PKI/SCMS over mTLS (TLS 1.3 *(assumption)*) with certificate pinning, revocation checking and freshness nonce; apply GDPR privacy rules to telemetry batches. | Authenticates both endpoints and protects location and fleet data. | Security / High | `REQ-CONN-SEC-001` *(illustrative pattern)*, `REQ-CONN-PRIV-001` *(illustrative pattern)*, `SCN-CONN-CERT-001` | TLS interception test, revoked-certificate test, privacy review | `SCN-CONN-CERT-001`, `SCN-CONN-ESIM-001` |
| IF-CON-004 | SWE.1 / SWE.2 | Consume OTA package manifest with unique identity, version, integrity hash and signature; provide resumable block download, ara::com UCM/V-UCM install-activate interface, A/B slot selection, RXSWIN reporting and UDS 0x22/0x19/0x14/0x29 services *(services per ISO 14229-1)*. | Standardised vehicle-side interface for authenticated update and diagnostics. | QM with safety interface / High | `REQ-OTA-PKG-001`, `REQ-OTA-INV-001`, `REQ-OTA-DIAG-001`, `SCN-OTA-CAM-001` | UCM integration test, UDS tester read test | `SCN-OTA-CAM-001`, `SCN-CONN-OTA-001` |
| IF-CON-005 | SYS.2 / SWE.2 | Broadcast and receive CAM/BSM and DENM over LTE-V2X PC5 or ITS-G5 at 5.9 GHz with IEEE 1609.2 security and Uu-based certificate provisioning; forward validated warnings over SOME/IP to ADAS/HMI. | Interoperable, authenticated cooperative messaging across markets. | QM / High | `REQ-CONN-V2X-001` *(illustrative pattern)*, `SCN-CONN-V2X-001` | V2X radio conformance, certificate-expiry and spoofing test | `SCN-CONN-V2X-001`, `SCN-CONN-CERT-001` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-CON-001 | SYS.1 | **Safety Goal:** Preserve 112 eCall availability after a severe crash and main-power loss, including backup-power operation, self-test coverage and occupant warning; FTTI <= 1000 ms for crash-path loss detection *(assumption)*; safe state = eCall armed on backup power with occupant warning if self-test fails. | Loss of emergency call after crash is a severe safety concern. | ASIL B *(assumption)* / Critical | `REQ-CONN-SAFE-001` *(illustrative pattern)*, `SCN-CONN-ECALL-001`, `SCN-CONN-ECALL-003` | HARA, FTA, FMEA, crash and power-cut vehicle test | `SCN-CONN-ECALL-001`, `SCN-CONN-ECALL-003` |
| SF-CON-002 | SYS.2 | **TSR:** Provide an independent backup-power and hardwire crash trigger path into the TCU, E2E-protected CAN crash signal, priority eCall audio path, independence from the QM infotainment guest and hotspot traffic (freedom from interference), and a hardware watchdog on the eCall host. | Single-fault tolerance and FFI between ASIL eCall and QM connectivity functions per ISO 26262 Part 4/6. | ASIL B *(assumption)* / Critical | `REQ-CONN-SAFE-001` *(illustrative pattern)*, `REQ-CONN-IF-001` *(illustrative pattern)* | HIL fault injection, FFI budget analysis, hardware bench test | `SCN-CONN-ECALL-003`, `SCN-CONN-HOT-001` |
| SF-CON-003 | SWE.1 | **SSR:** Validate crash-signal E2E CRC/counter and hardwire agreement, execute power-on self-test of GNSS antenna, modem and backup battery, set `Dem_SetEventStatus(EVENT_ECALL_SELFTEST, FAILED)` *(illustrative event)* and occupant warning on failure, and reject remote diagnostics or OTA activation while eCall is active. | Prevents silent loss of emergency-call capability and interference during a call. | ASIL B *(assumption)* / Critical | `REQ-CONN-SAFE-001` *(illustrative pattern)*, `SCN-CONN-ECALL-003`, `SCN-CONN-DIAG-001` | SIL fault injection, self-test and interlock test | `SCN-CONN-ECALL-003`, `SCN-CONN-DIAG-001` |
| SF-CON-004 | SWE.3 | **Module safety mechanism:** `ConECall` and `ConOtaVerify` gate eCall-armed and OTA activation-enable flags behind independent plausibility checks; on any integrity or power fault the OTA activation path stays on the running slot and eCall remains armed. | Keeps safe state independent of the failing update or QM connectivity path. | ASIL B *(assumption)* with QM interface / Critical | `REQ-OTA-REC-001`, `REQ-OTA-EXE-002`, `SCN-OTA-REC-001` | SIL fault injection, A/B slot fallback test | `SCN-OTA-REC-001`, `SCN-CONN-OTA-001` |
| SF-CON-005 | SWE.4 | **Code-level safety guard:** Store the eCall-armed and OTA activation enables as dual-inverted 16-bit words (`0xA55AU` / `0x5AA5U`, *(illustrative)*) checked before any state change; use bounded loops and static allocation, and report failed checks to Dem and SecLog. | Detects stuck-at and single-bit corruption before acting on safety or update state. | ASIL B *(assumption)* / Critical | `REQ-OTA-REC-001`, `REQ-CONN-SAFE-001` *(illustrative pattern)* | Static analysis, bit-flip/stuck-at fault injection | `SCN-OTA-REC-001`, `SCN-CONN-ECALL-003` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-CON-001 | HWE.1 | TCU hardware integrates an automotive application processor with HSM (SHE or EVITA class), LTE/5G modem, multi-constellation GNSS receiver, Wi-Fi/Bluetooth, MFF2 eUICC, CAN FD transceiver and 100/1000BASE-T1 Ethernet PHY; withstands 12 V cold-crank and load-dump transients in the ISO 16750 / ISO 7637 envelope and UNECE R10 EMC limits *(normative reference)*. | Base hardware platform for robust connected operation. | ASIL B *(assumption)* with QM blocks / High | `REQ-CONN-ENV-001` *(illustrative pattern)*, `REQ-CONN-IF-001` *(illustrative pattern)* | Bench supply transient, thermal and EMC qualification | `SCN-CONN-PWR-001`, `SCN-CONN-ECALL-003` |
| HWE-CON-002 | HWE.1 / HWE.2 | Provide a backup battery with charge and health monitoring and an independent power switch to modem and audio amplifier that supports the normative 5 min voice + 60 min call-back idle + 5 min voice profile (Delegated Regulation (EU) 2017/79 / 2025/1871, Standard), plus SOS discrete input and eCall failure telltale output. | Guarantees eCall survivability when main power is lost after a crash. | ASIL B *(assumption)* / Critical | `SCN-CONN-ECALL-001`, `SCN-CONN-ECALL-003`, `REQ-CONN-ECALL-001` *(illustrative pattern)* | Backup-power endurance test after deceleration, ageing test | `SCN-CONN-ECALL-001`, `SCN-CONN-ECALL-003` |
| HWE-CON-003 | HWE.2 | V2X module or OBU provides PC5 sidelink or ITS-G5 radio, dual V2X antennas, GNSS timing input and a dedicated V2X HSM capable of signing CAM/DENM at the configured message rate *(illustrative)*. | Meets message-rate signing and regional RF requirements without host CPU contention. | QM / High | `REQ-CONN-V2X-001` *(illustrative pattern)*, `SCN-CONN-V2X-001` | RF and HSM throughput bench, V2X conformance | `SCN-CONN-V2X-001` |
| HWE-CON-004 | HWE.3 | Hardware safety and security mechanisms: independent watchdog, secure boot root of trust in HSM/eFuse, tamper-evident monotonic anti-rollback counter storage, and hardware isolation of QM hotspot and V2X guest workloads from the ASIL eCall power and CPU domain *(architecture assumption)*. | Supports ISO 26262 FFI and ISO/SAE 21434 secure boot and anti-rollback. | ASIL B *(assumption)* / Critical | `REQ-CONN-SEC-001` *(illustrative pattern)*, `REQ-OTA-SEC-002`, `SCN-OTA-SEC-001` | Secure-boot negative test, rollback counter tamper test, FFI review | `SCN-OTA-SEC-001`, `SCN-CONN-HOT-001` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-CON-001 | SYS.1 | Deliver customer-visible automatic and manual 112 eCall, remote lock/status/climate services, advisory V2X warnings, privacy-compliant fleet telemetry and authenticated OTA updates with user notice and outcome reporting. | Vehicle-level connected-services intent across the domain. | ASIL B *(assumption)* for eCall, QM otherwise / High | `REQ-CONN-REMOTE-001` *(illustrative pattern)*, `REQ-CONN-ECALL-001` *(illustrative pattern)*, `REQ-OTA-CAM-001`, `REQ-OTA-USER-001` | Vehicle test, HMI review, campaign pilot | `SCN-CONN-ECALL-001`, `SCN-OTA-CAM-001` |
| SYS1-CON-002 | SYS.1 | Preserve eCall availability after a severe crash and main-power loss; block driving and safety-relevant function use while unsafe OTA installation is in progress, inform the user before execution and report success or failure afterwards. | Combines the safety goal with R156 7.2.2.2 and 7.2.2.3 obligations (Standard). | ASIL B *(assumption)* with QM update / Critical | `REQ-CONN-SAFE-001` *(illustrative pattern)*, `REQ-OTA-EXE-002`, `REQ-OTA-USER-002` | HARA review, drive-inhibit vehicle test, user-notice check | `SCN-OTA-EXE-002`, `SCN-CONN-ECALL-003` |
| SYS2-CON-001 | SYS.2 | Allocate TCU/telematics, V2X OBU, central/cybersecurity gateway, HPC/OTA master, antennas, backup battery and HSM to HW/SW elements; segment cellular, Wi-Fi, V2X, CAN FD and Ethernet domains with firewall rules, E2E checks and UCM/V-UCM campaign coordination. | Concrete ECU, network and HW/SW allocation with clear authority boundaries. | ASIL B *(assumption)* with QM gateway / High | `REQ-OTA-COORD-001`, `REQ-CONN-IF-001` *(illustrative pattern)*, `SCN-CONN-DIAG-001` | Architecture review, network segmentation test, HIL campaign test | `SCN-CONN-DIAG-001`, `SCN-OTA-CAM-001` |
| SYS2-CON-002 | SYS.2 | Allocate backup-power switch, hardwire and CAN crash acquisition, DoIP edge and secure diagnostic gateway, resumable download, A/B slot fallback, RXSWIN reporting and DTC plus security-event logging to the identified ECUs. | Decomposes SYS.1 timing, safety and regulatory obligations to system elements. | ASIL B *(assumption)* / High | `REQ-OTA-REC-001`, `REQ-OTA-INV-001`, `SCN-CONN-OTA-001` | HIL fault injection, power-loss during activation test | `SCN-CONN-OTA-001`, `SCN-OTA-REC-001` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-CON-001 | SWE.1 | Manage cellular attach, PLMN/roaming selection, eSIM profile switch, GNSS fix quality, Wi-Fi/Bluetooth client limits and QoS reservation; fail closed cloud and V2X sessions on expired or revoked certificates. | Software-level realisation of continuous, bounded connectivity. | QM / High | `REQ-CONN-PERF-001` *(illustrative pattern)*, `SCN-CONN-CERT-001`, `SCN-CONN-NET-001` | SIL test, network-simulator and certificate-expiry test | `SCN-CONN-NET-001`, `SCN-CONN-CERT-001`, `SCN-CONN-HOT-001` |
| SWE1-CON-002 | SWE.1 | Implement eCall state machine, AIeC/MIeC and MSD content generation, callback window, auto-answer inhibit after T9 and log deletion within 13 hours with at most three locations. | Maps statutory emergency-call behaviour to software requirements. | ASIL B *(assumption)* / Critical | `REQ-CONN-ECALL-001` *(illustrative pattern)*, `REQ-CONN-PRIV-001` *(illustrative pattern)* | SIL requirements-based test, privacy log inspection | `SCN-CONN-ECALL-001`, `SCN-CONN-ECALL-002` |
| SWE1-CON-003 | SWE.1 | Verify package signature, integrity hash, compatibility, dependencies and delta base version; start installation only when safe vehicle state, energy including recovery reserve, user notice or approval and no blocking mode are present. | Direct software decomposition of R156 preconditions and Uptane verification. | QM with safety interface / Critical | `REQ-OTA-PKG-001`, `REQ-OTA-PKG-002`, `REQ-OTA-EXE-001` | SIL negative test, precondition matrix test | `SCN-OTA-EXE-001`, `SCN-OTA-SEC-001` |
| SWE2-CON-001 | SWE.2 | Partition Adaptive AUTOSAR (EM, SM, PHM, UCM/V-UCM, ara::com/SOME/IP) on TCU/HPC and Linux or QNX hypervisor QM guest workloads, with Classic AUTOSAR BSW Com/Dem/Dcm/SecOC/CryIf/Csm on the gateway; enforce ASIL/QM memory, CPU and network FFI. | Gives deterministic service architecture and safety/security isolation. | ASIL B *(assumption)* with QM guest / High | `REQ-OTA-COORD-001`, `REQ-CONN-SEC-001` *(illustrative pattern)* | Integration test, FFI budget review, hypervisor isolation test | `SCN-CONN-HOT-001`, `SCN-CONN-DIAG-001` |
| SWE2-CON-002 | SWE.2 | Decompose application SWCs into `ConNetMgr`, `ConECall`, `ConV2x`, `ConSecChannel`, `ConOtaDownload`, `ConOtaVerify` and `ConSecLog`, with defined ara::com/RTE ports, 10 ms task *(illustrative)*, Dem events and WdgM checkpoints. | Clean SWC boundaries enable independent verification and ASIL/QM separation. | ASIL B *(assumption)* with QM SWCs / High | `REQ-CONN-IF-001` *(illustrative pattern)*, `REQ-OTA-DIAG-001` | RTE/ara::com integration test, WdgM checkpoint audit | `SCN-CONN-ECALL-003`, `SCN-OTA-CAM-001` |
| SWE3-CON-001 | SWE.3 | `ConOtaVerify_Main()` verifies metadata, manifest signature and image hash via `Csm_VerifySignature()` and `Csm_Hash()`, reads the monotonic rollback counter from NvM/HSM, and returns typed status codes with Dem and SecLog reporting on failure. | Detailed module design for the update security gate. | QM with safety interface / Critical | `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002`, `SCN-OTA-SEC-001` | Unit test, signature/hash fault injection | `SCN-OTA-SEC-001`, `SCN-OTA-REC-001` |
| SWE4-CON-001 | SWE.4 | Implement static-only C with explicit initialization, bounded loops, no dynamic allocation, dual-inverted anti-rollback version storage, HSM/Csm verification-result gate before activation, `Dem_SetEventStatus()` and security-event logging per MISRA C:2025 / CERT C *(assumption)*. | Code-level defence against tampering, downgrade and memory faults. | QM with safety interface / Critical | `REQ-OTA-SEC-001`, `REQ-OTA-REC-001`, `REQ-OTA-SEC-002` | Static analysis, MC/DC unit test, bit-flip injection | `SCN-OTA-SEC-001`, `SCN-OTA-REC-001` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-CON-001 | SYS.2 / SWE.1 | Perform TARA covering R155 Annex 5 threats (V2X/GNSS spoofing, man-in-the-middle, replay/downgrade, DoS, malicious CAM/DENM or diagnostic messages); mitigate with HSM-backed secure boot, protected key slots, mTLS cloud authentication, certificate rotation/revocation, IEEE 1609.2 V2X signing and Uptane Director/Image verification (Standard). | Addresses externally exposed cellular, V2X, Wi-Fi and diagnostic attack surfaces. | Security / Critical | `REQ-CONN-SEC-001` *(illustrative pattern)*, `REQ-OTA-SEC-001`, `SCN-CONN-CERT-001` | TARA review, penetration test, cryptographic negative test | `SCN-CONN-CERT-001`, `SCN-CONN-V2X-001`, `SCN-OTA-SEC-001` |
| SEC-CON-002 | SYS.2 / SWE.1 | Cybersecurity gateway enforces network segmentation, firewall and intrusion detection, UDS SecurityAccess (0x27) or Authentication (0x29), debug-port lockout, remote diagnostic session gating (read-only while moving or during eCall) and security-event logging with secure upload. | Protects in-vehicle buses from remote and workshop misuse. | Security / High | `REQ-CONN-DIAG-001` *(illustrative pattern)*, `REQ-OTA-DIAG-001`, `SCN-CONN-DIAG-001` | UDS fuzzing, firewall/IDS test, diagnostic session test | `SCN-CONN-DIAG-001` |
| SEC-CON-003 | SYS.2 / SWE.1 | Authenticate and integrity-protect every OTA package before activation and reject versions older than the installed version unless an authorised recovery package is explicitly permitted; store rollback counters in tamper-evident hardware and log verification failures (R155 Annex 5 M16 and M11, Standard). | Prevents malicious or downgraded firmware and supports auditability. | Security / Critical | `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002`, `SCN-OTA-SEC-001` | Tampered-image test, downgrade test, counter tamper test | `SCN-OTA-SEC-001`, `SCN-OTA-REC-001` |
| SEC-CON-004 | SYS.1 / SWE.1 | Enforce purpose limitation, consent, data minimisation, retention and deletion for telemetry and location, and eCall-specific rules (T9 1 h, 13 h log deletion, max three locations, no personal-data exchange with TPS; GDPR and Delegated Regulation (EU) 2017/79, Standard). | Legal privacy compliance for connected fleet data. | Security / High | `REQ-CONN-PRIV-001` *(illustrative pattern)*, `REQ-CONN-ECALL-001` *(illustrative pattern)* | Privacy impact review, backend data-retention audit | `SCN-CONN-ECALL-001`, `SCN-CONN-OTA-001` |
| SEC-CON-005 | SYS.2 / SWE.3 | Retain SUMS documentation, per-campaign and per-update records, readable installed software versions and RXSWIN via OBD or declared version readout, and run a post-update eCall self-test (R156 and ISO 24089, Standard). | Provides type-approval evidence and verifies eCall after update. | Security / High | `REQ-OTA-LEG-001`, `REQ-OTA-INV-001`, `SCN-CONN-OTA-001` | Records audit, OBD readout test, post-update self-test | `SCN-OTA-CAM-001`, `SCN-CONN-OTA-001`, `SCN-CONN-ECALL-003` |

## Level chains

Chain record index: `CH-CON-001` (Functional / Algorithmic Chain), `CH-CON-002` (Safety Chain), `CH-CON-003` (Non-Functional / Interface Chain), `CH-CON-004` (Hardware and Domain Chain).

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-CON-001 | Record | Chain record for connectivity functional and algorithmic decomposition | `REQ-OTA-PKG-001`, `REQ-CONN-ECALL-001` *(illustrative pattern)* | Bidirectional trace review |
| SYS.1 | SYS1-CON-001 | Deliver automatic and manual 112 eCall, remote services, advisory V2X, fleet telemetry and authenticated OTA distribution with user notice. | `REQ-CONN-REMOTE-001` *(illustrative pattern)*, `REQ-CONN-ECALL-001` *(illustrative pattern)*, `REQ-OTA-CAM-001` | Vehicle test, HMI and campaign pilot |
| SYS.2 | SYS2-CON-001 | Allocate TCU, V2X OBU, cybersecurity gateway, HPC/OTA master, antennas, backup battery, HSM, segmented networks and UCM/V-UCM campaign coordination. | `REQ-OTA-COORD-001`, `REQ-CONN-IF-001` *(illustrative pattern)* | Architecture review, HIL campaign test |
| SWE.1 | SWE1-CON-003 | Verify manifest signature, hash, compatibility and delta base; gate installation on safe state, energy reserve and user approval. | `REQ-OTA-PKG-001`, `REQ-OTA-PKG-002`, `REQ-OTA-EXE-001` | SIL negative test, precondition matrix |
| SWE.3 | SWE3-CON-001 | `ConOtaVerify_Main()` calls `Csm_VerifySignature()` and `Csm_Hash()`, checks monotonic rollback counter and returns typed status codes. | `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002`, `SCN-OTA-SEC-001` | Unit test, signature and counter fault injection |
| SWE.4 | SWE4-CON-001 | Static-only guarded code checks HSM verification result and dual-inverted version words before setting activation enable; reports Dem/SecLog on failure. | `REQ-OTA-SEC-001`, `REQ-OTA-REC-001` | Static analysis, MC/DC and bit-flip injection |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CH-CON-002 | Record | Chain record for ISO 26262 eCall safety goal to code guard decomposition | `REQ-CONN-SAFE-001` *(illustrative pattern)*, `REQ-OTA-REC-001` | HARA / FTA / FMEA review |
| SYS.1 | SF-CON-001 | Safety Goal: preserve 112 eCall availability after severe crash and main-power loss; safe state is eCall armed on backup power with occupant warning on self-test failure. | ASIL B *(assumption)* / <= 1000 ms *(assumption)* | `REQ-CONN-SAFE-001` *(illustrative pattern)*, `SCN-CONN-ECALL-003` | HARA/FTA, crash and power-cut test |
| SYS.2 | SF-CON-002 | TSR: independent backup-power and hardwire crash trigger, E2E-protected CAN crash signal, priority audio path, ASIL/QM freedom from interference, hardware watchdog. | ASIL B *(assumption)* / <= 1000 ms *(assumption)* | `REQ-CONN-SAFE-001` *(illustrative pattern)*, `REQ-CONN-IF-001` *(illustrative pattern)* | HIL fault injection, FFI analysis |
| SWE.1 | SF-CON-003 | SSR: validate crash E2E CRC/counter and hardwire agreement, self-test GNSS/modem/backup battery, set `EVENT_ECALL_SELFTEST` failed and warn occupant, inhibit OTA activation during eCall. | ASIL B *(assumption)* / <= 1000 ms *(assumption)* | `REQ-CONN-SAFE-001` *(illustrative pattern)*, `SCN-CONN-DIAG-001` | SIL fault injection, self-test and interlock test |
| SWE.3 | SF-CON-004 | Module safety mechanism: gate eCall-armed and OTA activation enables behind plausibility checks; keep running slot active and eCall armed on any integrity or power fault. | ASIL B *(assumption)* with QM interface | `REQ-OTA-REC-001`, `REQ-OTA-EXE-002`, `SCN-OTA-REC-001` | SIL fault injection, A/B slot fallback test |
| SWE.4 | SF-CON-005 | Defensive code guard: dual-inverted 16-bit enable words (`0xA55AU` / `0x5AA5U`, *(illustrative)*) checked before state change, static allocation and bounded loops. | ASIL B *(assumption)* | `REQ-OTA-REC-001`, `REQ-CONN-SAFE-001` *(illustrative pattern)* | Static analysis, bit-flip/stuck-at injection |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-CON-003 | Record | Chain record for timing, resource and interface decomposition | `REQ-CONN-PERF-001` *(illustrative pattern)*, `REQ-OTA-PKG-001` | Timing analysis / interface review |
| SYS.1 | NFR-CON-001 | eCall call setup and MSD delivery within type-approval envelope; detect crash-path loss within FTTI <= 1000 ms *(assumption)*. | `REQ-CONN-PERF-001` *(illustrative pattern)*, `SCN-CONN-ECALL-001` | Vehicle timing trace, CAN fault injection |
| SYS.2 | IF-CON-001 | Antenna RF, SOS discrete input, ACU crash hardwire and CAN FD crash signal per ISO 11898-1/2 with antenna-disconnect detection *(pin allocation illustrative)*. | `REQ-CONN-IF-001` *(illustrative pattern)*, `SCN-CONN-ECALL-003` | RF bench, antenna unplug and HIL I/O test |
| SWE.1 | IF-CON-004 | Manifest identity/version/hash/signature, resumable block download, ara::com UCM/V-UCM interface, A/B slot and RXSWIN reporting, UDS 0x22/0x19/0x14/0x29. | `REQ-OTA-PKG-001`, `REQ-OTA-INV-001`, `REQ-OTA-DIAG-001` | UCM integration test, UDS tester read test |
| SWE.3 | NFR-CON-003 | 10 ms task, WCET <= 200 us, RAM <= 2 MB, ROM <= 8 MB, V2X HSM signing at 10 Hz *(all illustrative)*. | `REQ-CONN-PERF-001` *(illustrative pattern)*, `REQ-OTA-PERF-001` | WCET measurement, linker map, HSM bench |
| SWE.4 | SWE4-CON-001 | Static-only C, bounded loops, explicit initialization, no heap, Dem/SecLog guards and dual-inverted anti-rollback storage (MISRA C:2025 / CERT C). | `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002` | Static analysis, MC/DC and bit-flip injection |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CH-CON-004 | Record | Chain record for domain, regulation and hardware allocation | `REQ-CONN-SEC-001` *(illustrative pattern)*, `REQ-OTA-LEG-001` | Regulation and architecture review |
| DOM | DOM-CON-003 | UNECE R155/R156, ISO/SAE 21434 and ISO 24089 set cybersecurity and software-update obligations; OEM separates transport from campaign policy. | `REQ-CONN-SEC-001` *(illustrative pattern)*, `REQ-OTA-LEG-001` | CSMS/SUMS audit, regulatory gap review |
| SYS.1 | SYS1-CON-002 | Preserve eCall after crash; block driving and unsafe function use during OTA execution; inform user before and after execution. | `REQ-CONN-SAFE-001` *(illustrative pattern)*, `REQ-OTA-EXE-002`, `REQ-OTA-USER-002` | HARA review, vehicle drive-inhibit test |
| SYS.2 | SYS2-CON-002 | Allocate backup-power switch, crash acquisition, DoIP edge, resumable download, A/B fallback, RXSWIN and DTC/SecLog to ECUs. | `REQ-OTA-REC-001`, `REQ-OTA-INV-001`, `SCN-CONN-OTA-001` | HIL fault injection, power-loss during activation |
| HWE.1 | HWE-CON-001 | TCU MCU/SoC with HSM, LTE/5G modem, GNSS, Wi-Fi/BT, eUICC, CAN FD and Ethernet PHY within ISO 16750 / ISO 7637 and UNECE R10 envelope. | `REQ-CONN-ENV-001` *(illustrative pattern)*, `REQ-CONN-IF-001` *(illustrative pattern)* | Transient, thermal and EMC qualification |
| HWE.2 | HWE-CON-002 | Backup battery with charge/health monitoring and independent power switch meeting normative 5 min voice + 60 min idle + 5 min voice profile. | `SCN-CONN-ECALL-001`, `SCN-CONN-ECALL-003` | Backup-power endurance and ageing test |
| HWE.3 | HWE-CON-004 | Independent watchdog, HSM secure boot root of trust, tamper-evident monotonic anti-rollback storage, hardware isolation of QM workloads from eCall. | `REQ-CONN-SEC-001` *(illustrative pattern)*, `REQ-OTA-SEC-002`, `SCN-OTA-SEC-001` | Secure-boot and counter tamper test, FFI review |

## Vehicle-to-Stack Context Diagram

This context diagram traces `DOM-CON-001`, `DOM-CON-003` and `SYS1-CON-001` from vehicle intent down to the concrete TCU/V2X/gateway stack and the SWE.4 code guards.

```mermaid
flowchart TD
    V["Vehicle / Driver / ACU"] --> D["Connectivity Domain: DOM-CON-001, DOM-CON-003"]
    D --> S1["SYS.1: eCall, remote services, V2X, OTA, fleet telemetry"]
    S1 --> S2["SYS.2: TCU, V2X OBU, Cybersecurity Gateway, HPC / OTA Master"]
    S2 --> HW["HWE: antennas, modem, GNSS, eUICC, HSM, backup battery"]
    S2 --> SW["SWE.2: Adaptive AUTOSAR and Linux SWCs"]
    SW --> MOD["SWE.3: ConECall, ConSecChannel, ConOtaVerify runnables"]
    MOD --> CODE["SWE.4: HSM verify gate, anti-rollback, Dem and SecLog guards"]
    CODE --> VEH["Safe state: eCall armed, running slot retained"]
```

## System Architecture Diagram

Connectivity architecture showing antennas, TCU, cybersecurity gateway, HPC/OTA master, vehicle buses, off-board cloud/backend and the safe-state path, derived from `SYS2-CON-001`, `SYS2-CON-002`, `HWE-CON-001` and `HWE-CON-004`.

```mermaid
flowchart LR
    ANT["Antennas: Cellular, GNSS, V2X, WiFi / BT"] --> TCU["TCU / Telematics: modem, GNSS, eUICC, HSM"]
    BATT["Backup Battery + Power Switch"] --> TCU
    SOS["SOS Button + ACU Crash Hardwire"] --> TCU
    TCU --> V2X["V2X OBU / PC5 or ITS-G5 + V2X HSM"]
    TCU --> CGW["Cybersecurity and Central Gateway: Firewall, DoIP Edge, UDS"]
    CGW --> CAN["CAN FD: crash, ignition, vehicle state"]
    CGW --> ETH["Automotive Ethernet: SOME/IP, UCM / V-UCM"]
    ETH --> HPC["HPC / OTA Master: A/B Slots, Rollback"]
    CAN --> TARGET["Target ECUs and Cluster HMI"]
    HPC --> TARGET
    TCU --> CLOUD["OEM Cloud / TSP and OTA Backend"]
    V2X --> RSU["V2X Peers / RSU and PKI"]
    TCU --> SAFE["Safe-State Path: eCall on Backup Power, Install Inhibited"]
    CGW --> SAFE
```

## Functional and Algorithmic Flow Diagram

Functional flow with secure channel, mutual authentication, package verification, precondition and plausibility gates, and the safe-state branch with DTC and security-event logging, derived from `ALG-CON-001`, `ALG-CON-004`, `ALG-CON-005`, `SEC-CON-001` and `SEC-CON-003`.

```mermaid
flowchart TD
    A["Crash / Remote / OTA Trigger"] --> B{"Secure Channel mTLS and Auth OK?"}
    B -->|no| X["Reject + SecLog + Dem"]
    B -->|yes| C{"Crash E2E and Hardwire Plausible?"}
    C -->|no| Y["Inhibit Action + Safe State + DTC"]
    C -->|yes| D["Route: eCall / Remote / V2X / OTA"]
    D --> E["Download Blocks + Per-Block Hash"]
    E --> F{"Manifest Signature and Anti-Rollback OK?"}
    F -->|no| X
    F -->|yes| G{"Preconditions: Parked, Energy, User Approval?"}
    G -->|no| H["Defer Install + Notify User"]
    G -->|yes| I["Atomic Activation on Inactive Slot"]
    I --> J{"Post-Activation Self-Test OK?"}
    J -->|no| K["Rollback to Running Slot + DTC + SecLog"]
    J -->|yes| L["Commit + Report RXSWIN and Result"]
```

## Interaction Sequence Diagram

OTA download, verification and rollback sequence with fault injection (network loss, tampered image, power loss during activation), derived from `SCN-CONN-OTA-001`, `SCN-OTA-SEC-001`, `SCN-OTA-REC-001`, `IF-CON-004`, `SEC-CON-003` and `SWE3-CON-001`.

```mermaid
sequenceDiagram
    participant CLD as OTA Backend
    participant TCU as TCU and ConOtaDownload
    participant GW as Cybersecurity Gateway
    participant UCM as HPC V-UCM and ConOtaVerify
    participant LOG as Dem and SecLog
    participant ECU as Target ECU
    CLD->>TCU: mTLS auth and campaign offer
    TCU->>GW: Validate certificate and firewall policy
    GW-->>TCU: Session allowed
    TCU->>CLD: Request signed manifest and blocks
    CLD-->>TCU: Manifest plus block stream
    Note over TCU: Fault injection 1: network loss after block N
    TCU->>CLD: Resume from last verified block N
    TCU->>UCM: Verify manifest signature, hash and rollback version
    Note over UCM: Fault injection 2: tampered image signature
    UCM->>LOG: Report verification failure and security event
    UCM-->>TCU: Reject activation
    CLD-->>TCU: Re-signed authorised package
    TCU->>UCM: Verify package and check preconditions
    UCM->>ECU: Install on inactive A/B slot
    Note over ECU: Fault injection 3: power loss during activation
    ECU-->>UCM: Boot on previous slot
    UCM->>LOG: Report rollback and DTC
    UCM-->>CLD: Report failure via TCU and RXSWIN
    CLD->>UCM: Authorised retry campaign
    UCM->>ECU: Activate and run eCall self-test
    ECU-->>UCM: Self-test passed
    UCM-->>CLD: Commit and report success
```

## SWC and Software Architecture Diagram

Adaptive AUTOSAR and Linux SWC architecture with ara::com/SOME/IP, Classic AUTOSAR gateway BSW, runnables and ASIL/QM freedom from interference, derived from `SWE2-CON-001`, `SWE2-CON-002`, `SWE3-CON-001` and `SF-CON-002`.

```mermaid
flowchart TD
    subgraph AP["Adaptive AUTOSAR and Linux TCU / HPC"]
        SWC1["ConNetMgr: PLMN, eSIM, GNSS, QoS"]
        SWC2["ConECall: ASIL B self-test, MSD, audio"]
        SWC3["ConV2x: CAM / DENM sign and verify"]
        SWC4["ConSecChannel: mTLS, certs, SecOC"]
        SWC5["ConOtaDownload: resumable blocks"]
        SWC6["ConOtaVerify: signature, anti-rollback"]
        SWC7["ConSecLog: security events"]
        ARA["ara::com / SOME/IP, EM, SM, PHM, UCM / V-UCM"]
        SWC1 --> ARA
        SWC2 --> ARA
        SWC3 --> ARA
        SWC4 --> ARA
        SWC5 --> ARA
        SWC6 --> ARA
        SWC7 --> ARA
    end
    subgraph GW["Classic AUTOSAR Cybersecurity Gateway"]
        BSW["Com, Dem, Dcm, SecOC, CryIf, Csm, WdgM"]
        MCAL["MCAL: CanIf, EthIf, Dio, Adc, CryIf drivers"]
        BSW --> MCAL
    end
    subgraph HW["HWE and Hypervisor Isolation"]
        HSM["HSM: secure boot, keys, signing, monotonic counter"]
        RF["Modem, GNSS, V2X, WiFi / BT, eUICC"]
    end
    ARA --> BSW
    ARA --> HSM
    ARA --> RF
    BSW --> HSM
```

## State Flow and State Machine

Connectivity network and OTA/session state machine with operational, degraded, safe and rollback states, derived from `ALG-CON-001`, `ALG-CON-002`, `ALG-CON-005` and `SWE2-CON-002`.

```mermaid
stateDiagram-v2
    [*] --> SLEEP
    SLEEP --> NET_ATTACH: wake or crash event
    SLEEP --> ECALL_ACTIVE: hardwire crash trigger
    NET_ATTACH --> NO_SERVICE: no PLMN
    NET_ATTACH --> ROAMING: visited PLMN
    NET_ATTACH --> AUTHENTICATED: mTLS success
    AUTHENTICATED --> ROAMING: border crossing
    AUTHENTICATED --> DEGRADED: cert expired or GNSS stale
    NO_SERVICE --> NET_ATTACH: service recovered
    ROAMING --> AUTHENTICATED: home network or eSIM restored
    DEGRADED --> AUTHENTICATED: cert rotated and fix valid
    AUTHENTICATED --> OTA_DOWNLOAD: campaign accepted
    OTA_DOWNLOAD --> VERIFY: all blocks received
    OTA_DOWNLOAD --> OTA_DOWNLOAD: resume from verified block
    OTA_DOWNLOAD --> DEGRADED: network lost beyond retry
    VERIFY --> PRECOND_CHECK: signature and anti-rollback pass
    VERIFY --> SAFE_STATE: signature or version invalid
    PRECOND_CHECK --> INSTALL: parked energy user approval
    PRECOND_CHECK --> DEGRADED: preconditions not met
    INSTALL --> ACTIVATE: slot written
    INSTALL --> ROLLBACK: power loss or write fault
    ACTIVATE --> COMMITTED: self-test passed
    ACTIVATE --> ROLLBACK: self-test failed
    ROLLBACK --> SAFE_STATE: previous slot restored
    SAFE_STATE --> AUTHENTICATED: fault cleared and self-test pass
    ECALL_ACTIVE --> SAFE_STATE: call ended with warning
    COMMITTED --> SLEEP: idle timeout
    [*] --> SAFE_STATE
```

## Module Design and Code-Level Design

**SWE.3 module contract - `ConOtaVerify` (traces `SWE3-CON-001`, `SF-CON-004`, `SEC-CON-003`, `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002`):**
- Runnable and scheduling: `ConOtaVerify_Main()` invoked by the 10 ms connectivity security task *(illustrative)*; WCET <= 200 us *(illustrative)*; RAM <= 2 KB *(illustrative)*; static allocation only.
- Input ports: `Rte_Read_OtaManifest()` (signature, version, dependencies, hash), `Rte_Read_OtaBlockHash()`, `Rte_Read_MonotonicVersion()` from NvM/HSM, `Rte_Read_VehState()` (park, speed, energy), `Csm_VerifySignature()` and `Csm_Hash()` results.
- Output ports: `Rte_Write_ActivationEnable()`, `Dem_SetEventStatus()` (`EVENT_OTA_VERIFY_FAIL`, `EVENT_OTA_ROLLBACK`, *(illustrative DTC events)*) and `ConSecLog_Report()`.
- Internal data: static `st_OtaVerifyCtx` with `u32_ExpectedVersion`, `u32_BlockHash`, `u16_ActivationEnable`, `u16_ActivationEnableInv` and `e_VerifyState`; dual-inverted storage in NvM/HSM for the monotonic rollback version.
- Error handling and return codes: `OTA_VERIFY_OK`, `OTA_VERIFY_SIG_FAIL`, `OTA_VERIFY_HASH_FAIL`, `OTA_VERIFY_DOWNGRADE`, `OTA_VERIFY_PRECOND_FAIL`, `OTA_VERIFY_HSM_ERR`; every failure keeps the running slot active, disables activation, reports Dem and writes a security event.

**SWE.4 code-level security and safety pattern (MISRA C:2025 / CERT C, illustrative; traces `SWE4-CON-001`, `SF-CON-005`, `SEC-CON-003`):**
```c
/* Static allocation, explicit init, bounded checks; no dynamic memory */
#define CON_ENABLE_OK_U16      (0xA55AU)
#define CON_ENABLE_INV_U16     (0x5AA5U)

static uint16 u16_ActivationEnable = 0x0000U;
static uint16 u16_ActivationEnableInv = 0xFFFFU;

boolean ConOtaVerify_IsActivationAllowed(uint32 u32_CandidateVersion,
                                         uint32 u32_StoredVersion,
                                         boolean b_SigOk,
                                         boolean b_HashOk,
                                         boolean b_HsmOk)
{
    boolean b_Allowed = FALSE;

    if ((b_SigOk == TRUE) && (b_HashOk == TRUE) && (b_HsmOk == TRUE) &&
        (u32_CandidateVersion >= u32_StoredVersion))
    {
        u16_ActivationEnable = CON_ENABLE_OK_U16;
        u16_ActivationEnableInv = CON_ENABLE_INV_U16;
        if ((u16_ActivationEnable == CON_ENABLE_OK_U16) &&
            (u16_ActivationEnableInv == CON_ENABLE_INV_U16))
        {
            b_Allowed = TRUE;
        }
        else
        {
            (void)Dem_SetEventStatus(CON_EVT_OTA_ROLLBACK,
                                     DEM_EVENT_STATUS_FAILED);
            (void)ConSecLog_Report(CON_SEC_EVT_INTEGRITY_FAULT);
        }
    }
    else
    {
        u16_ActivationEnable = 0x0000U;
        u16_ActivationEnableInv = 0xFFFFU;
        (void)Dem_SetEventStatus(CON_EVT_OTA_VERIFY_FAIL,
                                 DEM_EVENT_STATUS_FAILED);
        (void)ConSecLog_Report(CON_SEC_EVT_PKG_REJECTED);
    }
    return b_Allowed;
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| EU 112 eCall mandatory for new M1/N1 types from 31 March 2018 with Galileo/EGNOS; packet-switched 4G/5G IMS from 1 January 2027 | [Regulation (EU) 2015/758](https://eur-lex.europa.eu/eli/reg/2015/758/2018-03-31/eng), [Delegated Regulation (EU) 2024/1180](https://eur-lex.europa.eu/eli/reg_del/2024/1180/oj/eng) (accessed 2026-12-25) | Standard; mirrored in [Connectivity domain README](README.md) |
| eCall backup power 5 min voice + 60 min callback idle + 5 min voice; T9 1 h, 13 h log deletion, max three locations, TPS separation | [Delegated Regulation (EU) 2017/79](https://eur-lex.europa.eu/eli/reg_del/2017/79/oj/eng), [Delegated Regulation (EU) 2025/1871](https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng) (accessed 2026-12-25) | Standard |
| UNECE R155/R156 entered into force 22 January 2021; EU new types July 2022 and all new vehicles July 2024; R155 Annex 5 lists V2X/GNSS spoofing, MITM, replay/downgrade, DoS and malicious CAM/DENM/diagnostic threats with M16 and M11 mitigations | [EUR-Lex R155 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), [EUR-Lex R156 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), [UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/352397) (accessed 2026-12-25) | Standard; mirrored in [OTA README](../../03-platform/ota/README.md) |
| ISO/SAE 21434:2021 is technology-agnostic for road-vehicle E/E with Clause 13 operations/maintenance and Clause 15 TARA; backend servers are outside its scope | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-25) | Standard |
| ISO 24089:2023 Edition 1 published February 2023 with Amd 1:2024; voluntary and supportive for R156 SUMS, not referenced as mandatory by R156 | [ISO 24089:2023](https://www.iso.org/standard/77796.html), [ISO 24089:2023/Amd 1:2024](https://www.iso.org/standard/87522.html), [UNECE WP.29 document](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf) (accessed 2026-12-25) | Standard and UN guidance |
| Uptane model with Image and Director repositories, full verification on primary ECUs and default rejection of older metadata/images; AUTOSAR Adaptive UCM/V-UCM atomic activation and rollback; A/B slots and Android verified boot rollback protection | [Uptane Standard](https://uptane.org/docs/latest/standard/uptane-standard.html), [AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [AOSP A/B](https://source.android.com/docs/core/ota/ab), [AOSP verified boot](https://source.android.com/docs/security/features/verifiedboot/verified-boot) (accessed 2026-12-25) | Normative framework / Vendor documentation |
| Ethernet DoIP (ISO 13400-2), UDS (ISO 14229-1), CAN FD (ISO 11898) and SOME/IP (AUTOSAR Foundation, not ISO) stack placement; ISO 17987:2025 replaces LIN master/slave with commander/responder | [Communication and Diagnostic Standards](../../08-standards/communication-and-diagnostic-standards.md) (accessed 2026-12-25) | Standard; repository reality-check correction applied |
| EU 5.875-5.935 GHz ITS band vs US 5.850-5.925 GHz C-V2X; GSMA SGP.02/SGP.22/SGP.32 eSIM families | [Commission Implementing Decision (EU) 2020/1426](https://eur-lex.europa.eu/eli/dec_impl/2020/1426/oj/eng), [FCC 5.9 GHz Second Report and Order](https://www.federalregister.gov/documents/2024/12/13/2024-28980/use-of-the-5850-5925-ghz-band), [GSMA eSIM specifications](https://www.gsma.com/solutions-and-impact/technologies/esim/esim-specification) (accessed 2026-12-25) | Standard / Regulatory |
| ASIL B eCall assumption, FTTI <= 1000 ms, 10 ms task, WCET/RAM/ROM, debounce, timeouts, DTC event names, anti-rollback enable words | Engineering estimates in this document | (illustrative) / (assumption); confirm against OEM HARA, TARA and project architecture |

## References
1. [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (accessed 2026-12-26) - Standard (repository baseline).
2. Spec Kit + V-Model Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) (accessed 2026-12-26) - repository authoring rules.
3. [Connectivity Domain README](README.md) (accessed 2026-12-26) - canonical domain context, scenario IDs and illustrative `REQ-CONN-*` patterns.
4. [OTA Software Update Platform](../../03-platform/ota/README.md) (accessed 2026-12-26) - canonical `REQ-OTA-*` and `SCN-OTA-*` records.
5. [OTA Update Lifecycle](../../03-platform/ota/update-lifecycle.md) (accessed 2026-12-26) - campaign and A/B fallback lifecycle.
6. [Communication and Diagnostic Standards](../../08-standards/communication-and-diagnostic-standards.md) (accessed 2026-12-26) - stack mapping and reality-check corrections.
7. [ISO 26262:2018 Part 1](https://www.iso.org/standard/68383.html) (accessed 2026-12-25) - Standard.
8. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-25) - Standard.
9. [UNECE R155 OJ 2021/387](https://eur-lex.europa.eu/eli/reg/2021/387/oj) and [consolidated R155 OJ 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) (accessed 2026-12-25) - Standard.
10. [UNECE R156 OJ 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng) (accessed 2026-12-25) - Standard.
11. [ISO 24089:2023](https://www.iso.org/standard/77796.html) and [Amd 1:2024](https://www.iso.org/standard/87522.html) (accessed 2026-12-25) - Standard.
12. [Regulation (EU) 2015/758](https://eur-lex.europa.eu/eli/reg/2015/758/2018-03-31/eng), [Delegated Regulation (EU) 2017/79](https://eur-lex.europa.eu/eli/reg_del/2017/79/oj/eng), [Delegated Regulation (EU) 2024/1180](https://eur-lex.europa.eu/eli/reg_del/2024/1180/oj/eng), [Delegated Regulation (EU) 2025/1871](https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng) (accessed 2026-12-25) - Standard.
13. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [SWS V-UCM R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [CP EXP FOTA R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf) (accessed 2026-12-25) - Standard.
14. [Uptane Standard 2.1.0](https://uptane.org/docs/latest/standard/uptane-standard.html) (accessed 2026-12-25) - Normative update framework.
15. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) and [ISO 13400-2:2025](https://www.iso.org/standard/13400-2) (accessed 2026-12-25) - Standard.
16. [IEEE 1609.2-2022](https://standards.ieee.org/ieee/1609.2/10258), [ETSI EN 302 637-2](https://www.etsi.org/deliver/etsi_en/302600_302699/30263702/01.04.01_60/en_30263702v010401p.pdf), [ETSI EN 302 637-3](https://www.etsi.org/deliver/etsi_en/302600_302699/30263703/01.03.01_60/en_30263703v010301p.pdf) (accessed 2026-12-25) - Standard.
17. [AOSP A/B seamless updates](https://source.android.com/docs/core/ota/ab), [AOSP verified boot](https://source.android.com/docs/security/features/verifiedboot/verified-boot) (accessed 2026-12-25) - Vendor documentation.
18. [GSMA eSIM specifications](https://www.gsma.com/solutions-and-impact/technologies/esim/esim-specification) (accessed 2026-12-25) - Standard.

---
*See also: [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
