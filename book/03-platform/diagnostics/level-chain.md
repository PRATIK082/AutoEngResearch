# Level Chain - Diagnostics Platform (UDS, DoCAN, DoIP, UDSonLIN, Dem/Dcm)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, TARA and project-specific diagnostic specification)  
**Owner:** Diagnostics platform / body ECU diagnostic owner  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Chain records:** `CH-PLAT-DIAG-001` (Functional / Algorithmic Chain), `CH-PLAT-DIAG-002` (Safety Chain), `CH-PLAT-DIAG-003` (Non-Functional / Interface Chain), `CH-PLAT-DIAG-004` (Hardware and Domain Chain)  
**Canonical anchors:** `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-022`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030`, `REQ-BCM-DIAG-001`..`REQ-BCM-DIAG-009`, `REQ-DDM-DIAG-001`..`REQ-DDM-DIAG-020`, `SWC-BCM-DIAG`, `SWC-DDM-DIAG`, `SWC-ZC-GATEWAY`, `PP-BODY-001`  
**Normative basis:** [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), [Reality-check sources](../../../docs/reality-check/SOURCES.md) (ASPICE 4.1, ISO 26262:2018, ISO 21448, ISO/SAE 21434, MISRA C:2025, CERT C, AUTOSAR Classic/Adaptive, ISO 14229, ISO 15765-2, ISO 11898, ISO 17987, ISO 13400-2, ISO 24089)

## 1. Feature scope and assumptions

This level chain expands the diagnostics platform into an unbroken, bidirectional chain from OEM/service intent (DOM / SYS.1) through gateway, network and ECU allocation (SYS.2 / HWE), software requirements and AUTOSAR architecture (SWE.1 / SWE.2), module design (SWE.3) and code-level guards (SWE.4). Operational scope covers DoIP/DoCAN/UDSonLIN transport and gateway routing, UDS services 0x10/0x11/0x14/0x19/0x22/0x27/0x2E/0x31/0x3E/0x85 (plus 0x28, 0x29, 0x2F and 0x34-0x37 at the programming boundary), Dcm/Dem event processing, the ISO 14229-1 Annex D.2 DTC status byte, snapshot/freeze-frame and extended data, debounce, confirmation, healing, aging and manual clear, receiver-side `U0140-87` lost-communication handling, and SecurityAccess (0x27) versus Authentication (0x29) under ISO/SAE 21434. `U0140` is a generic receiver-side lost-communication DTC ("Lost Communication With Body Control Module") recorded by receiving ECUs such as door modules, gateway, cluster and lighting nodes, **not** a BCM self-fault.

**ASIL assumption:** diagnostics itself is QM in the cited body requirements, but it can command or suppress ASIL B baseline body actuator and ajar-warning paths; this document therefore takes ASIL B *(assumption, pending project HARA)* for the safety goal of preventing diagnostic-induced unsafe actuation or masked faults, inheriting `REQ-BODY-SYS-027` and `REQ-BODY-SYS-026`. All non-standard thresholds (200 ms CAN FD supervision, 100 ms LIN loss window, 2-cycle confirmation, 40 aging cycles, 5 km/h actuator-test limit, 3 attempts / 10 s lockout, task periods and WCET/RAM budgets) are *(illustrative)* or *(assumption)* unless cited from a named standard or verified source. Non-goals: OTA campaign orchestration and A/B partition policy (platform OTA), XCP/calibration protocols, and emissions OBD-II certification; only the UDS programming services and the OBD-II/UDS boundary are referenced. Per the repository convention in `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, SWE.3 denotes module/detailed design and SWE.4 denotes code-level design and implementation constructs, with ASPICE 4.1 mapping reported explicitly.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-DIAG-001 | DOM | The vehicle shall expose a standardised OEM/service diagnostic channel for identification, fault memory, coding, actuator tests, calibration routines and update support across body and zone ECUs (Standard: ISO 14229-1). | Workshop serviceability, end-of-line test and warranty diagnosis require interoperable UDS behaviour. | QM / High | `StR-BODY-PWR-004`, `REQ-BODY-SYS-012`, `SCN-BODY-SYS-012` | Architecture review, diagnostic conformance test | `SCN-BODY-SYS-012`, `SCN-BCM-DIAG-001` |
| DOM-DIAG-002 | DOM | Domain policy shall bind UDS application services to DoCAN (ISO 15765-2 over ISO 11898-1/2 CAN FD), DoIP (ISO 13400-2 over automotive Ethernet) and UDSonLIN (ISO 14229-7 over ISO 17987) with gateway routing, while keeping generic OBD-II emissions services at the powertrain boundary (Standard). | Prevents confusion between body UDS fault memory and legislated OBD-II modes. | QM / High | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-ZC-GATEWAY-004` | Standards conformance review, gateway integration test | `SCN-BODY-SYS-012`, `SCN-ZC-GATEWAY-004` |
| DOM-DIAG-003 | DOM | Cross-domain network-fault attribution shall assign generic lost-communication codes such as `U0140-87` to the receiving ECU; repeated wake/sleep bursts may leave `U0140` as passive/history in gateway, cluster and door modules without proving a BCM self-fault (Verified). | Avoids misdiagnosis and unnecessary BCM replacement in field and problem patterns. | QM / High | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-022`, `REQ-DDM-DIAG-017`, `PP-BODY-001` | Field-data review, HIL network-loss injection | `SCN-DDM-DIAG-010`, `SCN-BODY-SYS-022` |
| DOM-DIAG-004 | DOM | OEM cybersecurity and update policy shall treat the diagnostic interface as an externally reachable asset under ISO/SAE 21434 TARA and UNECE R155/R156 management-system interfaces, requiring authenticated access for protected services (Standard). | Diagnostic writes, DTC clearing and flashing are high-value attack surfaces. | Security (QM with safety interface) / High | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016`, `StR-BODY-ACCESS-005` | TARA review, CSMS/SUMS interface audit, penetration test | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-016` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-DIAG-001 | SWE.1 / SWE.3 | Dcm shall implement session transitions between default (0x01), programming (0x02) and extended (0x03), refresh S3Server on any valid request or TesterPresent (0x3E 0x00 / 0x3E 0x80), return to default on S3 timeout, and answer slow operations with NRC 0x78 before P2Server expires (Standard: ISO 14229-1/2). | Deterministic session and security state prevents stale privileges. | QM / High | `REQ-BODY-SYS-015`, `REQ-BCM-DIAG-003`, `REQ-DDM-DIAG-003` | UDS conformance test, timer injection | `SCN-BODY-SYS-015`, `SCN-BCM-DIAG-003` |
| ALG-DIAG-002 | SWE.1 / SWE.3 | Dem shall debounce monitor results with a signed 8-bit FDC (-128..+127, Standard) or time/counter debouncing, evaluate the ISO 14229-1 Annex D.2 status byte bits 0-7, clear pendingDTC only after a clean completed operation cycle, and store a snapshot plus extended data on confirmation after the configured failed-cycle count (illustrative: 2 cycles). | Eliminates single-sample false DTCs while preserving ISO 14229-1 status semantics. | QM / High | `REQ-BODY-SYS-013`, `REQ-BCM-DIAG-002`, `REQ-BCM-DIAG-007` | SIL fault injection, DTC lifecycle test, status-mask read-back | `SCN-BODY-SYS-013`, `SCN-BCM-DIAG-002` |
| ALG-DIAG-003 | SWE.1 / SWE.3 | Healing and aging shall follow AUTOSAR Dem ordering: after configured tested-and-passed cycles warningIndicatorRequested clears (healing), aging counting starts only after healing, and after `DemAgingCycleCounterThreshold` fault-free cycles confirmedDTC is cleared and the event memory entry plus snapshot and extended data are deleted (illustrative: 40 cycles; `0x14` clears immediately). | Distinguishes indicator recovery, stored-fault removal and manual clear. | QM / High | `REQ-BODY-SYS-013`, `REQ-DDM-DIAG-008`, `REQ-BCM-DIAG-002` | Aging/healing cycle simulation, 0x14 clear test | `SCN-BODY-SYS-013`, `SCN-DDM-DIAG-005` |
| ALG-DIAG-004 | SWE.1 / SWE.3 | A receiving ECU shall supervise expected BCM frames and, after timeout (illustrative: 200 ms CAN FD or 100 ms LIN), set `U0140-87` (FTB 0x87 missing message) with snapshot data (message age, bus-off count, supply voltage), request the local safe reaction, and heal after restored valid frames plus fault-free cycles. | Detects loss of central coordination without asserting a BCM internal failure. | QM / High | `REQ-DDM-DIAG-017`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-022`, `PP-BODY-001` | HIL bus-off/frame-loss injection, DTC read and heal test | `SCN-DDM-DIAG-010`, `SCN-BODY-SYS-022` |
| ALG-DIAG-005 | SWE.2 / SWE.3 | Dcm shall dispatch SID + 0x40 positive responses and standard NRCs (0x11 serviceNotSupported, 0x22 conditionsNotCorrect, 0x31 requestOutOfRange, 0x33 securityAccessDenied, 0x78 responsePending), while gateway routing activates DoIP payload 0x0006 response code 0x10 before forwarding payload 0x8001 UDS messages over ISO-TP or UDSonLIN 0x3C/0x3D frames (Standard). | Interoperable request/response handling across three transports. | QM / High | `REQ-BODY-SYS-012`, `REQ-BCM-DIAG-001`, `REQ-DDM-DIAG-002`, `REQ-ZC-GATEWAY-004` | UDS/DoIP/ISO-TP/LIN conformance test, NRC fuzzing | `SCN-BODY-SYS-012`, `SCN-ZC-GATEWAY-004` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-DIAG-001 | SYS.1 | A diagnostic tester shall receive an immediate response within P2Server = 50 ms or a response pending (NRC 0x78) followed by the final response within P2*Server = 5000 ms, and a non-default session shall expire after S3Server = 5000 ms without TesterPresent (Standard: ISO 14229-2:2021). | Normative timing for workshop tool interoperability. | QM / High | `REQ-BODY-SYS-015`, `REQ-BCM-DIAG-003`, `SCN-BODY-SYS-015` | Diagnostic timing measurement, HIL S3/P2 timeout test | `SCN-BODY-SYS-015` |
| NFR-DIAG-002 | SYS.2 | Allocate the timing budget so gateway routing plus LIN diagnostic schedule slots do not violate P2Server_max; UDSonLIN responder timing shall include multi-frame segmentation latency (Standard: ISO 14229-7; illustrative slot budget <= 20 ms). | LIN slots are significant relative to the 50 ms P2 default. | QM / High | `REQ-BODY-SYS-015`, `REQ-DDM-DIAG-018`, `REQ-ZC-GATEWAY-004` | End-to-end timing trace over DoIP-CAN-LIN | `SCN-DDM-DIAG-001`, `SCN-BODY-SYS-015` |
| NFR-DIAG-003 | SWE.1 | Dcm_MainFunction and Dem_MainFunction shall run in a 10 ms OS task *(illustrative)* with WCET <= 500 us combined and RAM <= 4 KB for diagnostic state and FDC storage *(illustrative)*; NVM writes shall be CRC-protected and power-loss atomic. | Bounded real-time resource use and durable fault memory. | QM / Medium | `REQ-BCM-DIAG-003`, `REQ-DDM-DIAG-007`, `REQ-BODY-SYS-013` | WCET measurement, linker map review, power-cut NVM test | `SCN-DDM-DIAG-007`, `SCN-BCM-DIAG-002` |
| NFR-DIAG-004 | SWE.3 | Snapshot and extended-data capture shall complete within the P2*Server budget *(assumption)*; on event-memory overflow, displacement and `DemResetConfirmedBitOnOverflow` shall follow OEM retention priority (Standard: AUTOSAR Dem configuration). | Preserves highest-priority fault evidence under bounded NVM. | QM / Medium | `REQ-BCM-DIAG-002`, `REQ-DDM-DIAG-007`, `REQ-BODY-SYS-013` | Overflow fault injection, snapshot completeness test | `SCN-BCM-DIAG-002`, `SCN-DDM-DIAG-005` |
| NFR-DIAG-005 | SWE.4 | Diagnostic code shall use static allocation only (no malloc/free), bounded loops, explicit initialization, no dynamic string formatting, and CONST flash lookup tables per MISRA C:2025 / CERT C *(assumption)*. | Deterministic execution and freedom from heap fragmentation. | QM with safety interface / High | `REQ-BCM-DIAG-005`, `REQ-DDM-DIAG-020`, `REQ-BODY-SYS-026` | Static analysis, MISRA/CERT rule check, unit test | `SCN-BCM-DIAG-005`, `SCN-DDM-DIAG-012` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-DIAG-001 | SYS.2 / SWE.2 | Support UDS services 0x10 DiagnosticSessionControl, 0x11 ECUReset, 0x14 ClearDiagnosticInformation, 0x19 ReadDTCInformation, 0x22 ReadDataByIdentifier, 0x27 SecurityAccess, 0x2E WriteDataByIdentifier, 0x31 RoutineControl, 0x3E TesterPresent and 0x85 ControlDTCSetting, plus 0x28 CommunicationControl, 0x29 Authentication, 0x2F IOControl and 0x34-0x37 where applicable (Standard: ISO 14229-1). | Covers identification, coding, fault memory, actuator tests and programming. | QM / High | `REQ-BODY-SYS-012`, `REQ-BCM-DIAG-001`, `SCN-BODY-SYS-012` | UDS service inventory conformance test | `SCN-BODY-SYS-012`, `SCN-BCM-DIAG-001` |
| IF-DIAG-002 | SYS.2 / HWE | Transport bindings shall be DoCAN over ISO-TP SF/FF/CF/FC on CAN FD (ISO 15765-2, ISO 11898-1/2), DoIP over Ethernet with vehicle discovery, routing activation and optional TLS (ISO 13400-2), and UDSonLIN with 0x3C request / 0x3D response and configured NAD (ISO 14229-7, ISO 17987). | Single UDS application layer over three vehicle networks. | QM / High | `REQ-BCM-DIAG-001`, `REQ-DDM-DIAG-002`, `REQ-ZC-GATEWAY-004` | Bus-level protocol trace, ISO-TP/DoIP/LIN conformance test | `SCN-BODY-SYS-012`, `SCN-ZC-GATEWAY-004` |
| IF-DIAG-003 | SWE.1 / SWE.2 | Report 3-byte UDS DTCs with Failure Type Byte and 8-bit status byte (bit 0 testFailed 0x01, bit 1 testFailedThisOperationCycle 0x02, bit 2 pendingDTC 0x04, bit 3 confirmedDTC 0x08, bit 4 testNotCompletedSinceLastClear 0x10, bit 5 testFailedSinceLastClear 0x20, bit 6 testNotCompletedThisOperationCycle 0x40, bit 7 warningIndicatorRequested 0x80); expose `DTCStatusAvailabilityMask`, snapshot DIDs and extended-data record numbers via 0x19 (Standard: ISO 14229-1 Annex D.2). | Testers must interpret supported status bits and event-related data consistently. | QM / High | `REQ-BODY-SYS-013`, `REQ-BCM-DIAG-002`, `REQ-DDM-DIAG-005`, `SCN-BODY-SYS-013` | 0x19 subfunction test, status-mask and record decode test | `SCN-BODY-SYS-013`, `SCN-DDM-DIAG-005` |
| IF-DIAG-004 | SYS.2 / SWE.1 | Protect safety-relevant exchanged signals with AUTOSAR E2E CRC/counter/DataID and supervision timeouts; on loss report the receiver-side network DTC (for example `U0140-87`); pair 0x28 CommunicationControl with `0x85 02` DTC-setting suspend during programming and restore `0x85 01` afterwards (illustrative policy). | Prevents spoofed or stale signals and spurious induced DTCs during flashing. | QM + ASIL B baseline *(assumption)* / High | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-020`, `REQ-BCM-DIAG-007`, `REQ-DDM-DIAG-017` | E2E fault injection, U0140 injection, 0x85 restore audit | `SCN-BODY-SYS-021`, `SCN-BODY-SYS-022` |
| IF-DIAG-005 | SWE.2 / SWE.3 | Expose AUTOSAR ports and BSW APIs: `Rte_Read_*`/`Rte_Write_*` for diagnostic requests and actuator-override approval, `Dem_SetEventStatus`, `Dem_SetDTCFilter`, `Dem_SelectFreezeFrameData`, `Dem_SelectExtendedDataRecord`, `Dem_GetDTCStatusAvailabilityMask`, `Dcm_GetSecurityLevel`, `NvM_WriteBlock`, `WdgM_CheckpointReached` *(illustrative API set per AUTOSAR CP SWS Dcm/Dem)*. | Clean SWC/BSW boundary for VFB integration and verification. | QM with safety interface / High | `SWC-BCM-DIAG`, `SWC-DDM-DIAG`, `REQ-BCM-DIAG-002`, `REQ-BODY-SYS-012` | RTE integration test, API call-trace audit | `SCN-BCM-DIAG-002`, `SCN-DDM-DIAG-001` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-DIAG-001 | SYS.1 | **Safety Goal:** Prevent the diagnostic channel from causing or masking unsafe body actuation (unintended window, sunroof, seat, mirror or door motion, or suppressed ajar warning); FTTI <= 100 ms *(illustrative)*; safe state = actuator outputs de-energised in high-Z with normal local control restored. | Diagnostics can drive real actuators and suppress fault reporting. | ASIL B *(assumption; inherits body baseline)* / Critical | `REQ-BODY-SYS-027`, `REQ-BODY-SYS-026`, `StR-BODY-WIN-001`, `SCN-BODY-SYS-027` | HARA, FTA/FMEA review, HIL fault injection | `SCN-BODY-SYS-027`, `SCN-BCM-DIAG-005` |
| SF-DIAG-002 | SYS.2 | **TSR:** Gate 0x2F/0x31/0x2E on standstill (< 5 km/h *(illustrative)*), valid supply voltage and authenticated session; supervise each actuator override with a timeout (illustrative: 10 s) and abort on S3 loss, power-mode change or precondition violation; `0x85` shall not suppress safety-relevant DTCs; enforce FFI between QM diagnostic tasks and ASIL B actuator control. | Provides system-level interlocks and freedom from interference. | ASIL B *(assumption)* / FTTI <= 100 ms *(illustrative)* | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-027`, `REQ-BCM-DIAG-005`, `REQ-DDM-DIAG-013` | HIL interlock test, abort-condition test, FFI analysis | `SCN-BODY-SYS-014`, `SCN-DDM-DIAG-007` |
| SF-DIAG-003 | SWE.1 | **SSR:** Validate E2E CRC/counter and frame age before consuming supervision signals; on lost BCM frames set `U0140-87` and request the defined safe local reaction; suppress secondary undervoltage-induced DTCs while `LOW_VOLTAGE` is active. | Prevents corrupted or missing data from enabling unsafe motion or flooding fault memory. | ASIL B *(assumption)* / Within SYS.2 FTTI | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-DDM-DIAG-017`, `REQ-BCM-DIAG-007` | SIL fault injection, E2E conformance test | `SCN-DDM-DIAG-010`, `SCN-BODY-SYS-020` |
| SF-DIAG-004 | SWE.3 | Execute the communication-loss and E2E monitor runnable before actuator-command arbitration; on `PREFAILED`/`FAILED` call `Dem_SetEventStatus` and force the local safe-state request to the application SWC; check a WdgM alive checkpoint each cycle. | Positions the safety gate ahead of any diagnostic-driven actuation. | ASIL B *(assumption)* / Within 20 ms monitor cycle *(illustrative)* | `REQ-DDM-DIAG-017`, `REQ-BCM-DIAG-007`, `REQ-BODY-SYS-027` | SIL integration fault injection, WdgM checkpoint test | `SCN-DDM-DIAG-010`, `SCN-BCM-DIAG-005` |
| SF-DIAG-005 | SWE.4 | Store the diagnostic override/dtc-setting enable as dual-inverted bytes (`0xAA` / `0x55` *(illustrative)*) and require both to be complementary before an RTE command or Dem suppression takes effect; guard every `Dem_SetEventStatus` call with explicit init and return-code checks. | Detects single-bit/stuck-at corruption of safety-relevant diagnostic enables. | ASIL B *(assumption)* / Before command issue | `REQ-BCM-DIAG-005`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` | Static analysis, bit-flip/stuck-at injection, MC/DC unit test | `SCN-BCM-DIAG-005`, `SCN-DDM-DIAG-012` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-DIAG-001 | HWE.1 | Provide an ISO 11898-2 CAN FD transceiver and CAN controller with bus-off detection and AUTOSAR CanSM fast/slow recovery path, plus an ISO 17987 LIN transceiver with dominant/idle and sleep-fault detection *(illustrative pin allocation)*. | Physical-layer faults must be detectable and recoverable without unintended bus traffic. | QM / High | `REQ-BODY-SYS-022`, `REQ-BCM-DIAG-007`, `REQ-DDM-DIAG-020` | Bus-off injection, LIN fault bench test | `SCN-BODY-SYS-022`, `SCN-DDM-DIAG-010` |
| HWE-DIAG-002 | HWE.1 / HWE.2 | Provide an independent hardware safe-state disable gate for actuator drivers on diagnostic override timeout or watchdog expiry, plus supply-voltage sense via ADC for voltage interlocks and snapshot capture *(illustrative thresholds)*. | Software-independent safe-state path for diagnostic-driven outputs. | ASIL B *(assumption)* / High | `REQ-BODY-SYS-027`, `REQ-BCM-DIAG-005`, `REQ-DDM-DIAG-013` | Hardware bench fault injection, supply-dip HIL | `SCN-BODY-SYS-027`, `SCN-DDM-DIAG-007` |
| HWE-DIAG-003 | HWE.3 | Provide HSM/secure element or hardware random source for per-ECU key material, 0x27 seed generation and 0x29 challenge/response, plus secure boot and reset supervision *(illustrative implementation choice)*. | Prevents shared-secret extraction and unauthorized diagnostic privilege escalation. | Security / High | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016`, `REQ-BCM-DIAG-004`, `REQ-DDM-DIAG-010` | HSM/secure-boot test, key-extraction resistance review | `SCN-BODY-SYS-014`, `SCN-DDM-DIAG-004` |
| HWE-DIAG-004 | HWE.2 / HWE.3 | Provide CRC-capable NVM (EEPROM or flash-emulated EEPROM) sized for the configured DTC event memory, snapshots and extended data, with ADC reference monitoring and operation within the body environmental/EMC envelope (-40 degC to +125 degC *(illustrative)*, ISO 11452 / CISPR 25 levels per `REQ-BODY-SYS-011`). | Fault evidence must survive power loss and harsh environments. | QM / Medium | `REQ-DDM-DIAG-007`, `REQ-DDM-DIAG-020`, `REQ-BODY-SYS-011` | NVM endurance/power-cycle test, thermal and EMC chamber | `SCN-DDM-DIAG-007`, `SCN-BODY-SYS-011` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-DIAG-001 | SYS.1 | A service technician shall identify ECUs, read and clear DTCs with status byte, snapshot and extended data, read DIDs, perform coding, actuator tests and routines over DoIP/DoCAN/UDSonLIN through the gateway, and observe postsession return to normal vehicle behaviour. | Customer-visible diagnostic capability and workshop workflow. | QM / High | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `SCN-BODY-SYS-012`, `SCN-BODY-SYS-013` | Vehicle diagnostic test with workshop tester | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-013` |
| SYS1-DIAG-002 | SYS.1 | The vehicle shall refuse diagnostic actuation or coding while in motion or at unsafe supply voltage and shall preserve safety-relevant fault evidence throughout a diagnostic session. | Protects occupants and tamper evidence. | QM with ASIL B safety interface *(assumption)* / Critical | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-027`, `SCN-BODY-SYS-014`, `SCN-BODY-SYS-027` | HIL moving-vehicle injection, diagnostic audit | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-027` |
| SYS2-DIAG-001 | SYS.2 | Allocate the Dcm/Dem/FiM/NvM UDS server stack to gateway/zone, BCM, door, lighting and seat ECUs; allocate DoIP edge routing to the gateway/zone controller, ISO-TP to CAN FD body ECUs, and UDSonLIN 0x3C/0x3D routing through the LIN commander; assign `U0140-87` ownership to the receiving ECU. | Concrete ECU, network and HW/SW allocation with unambiguous DTC ownership. | QM / High | `REQ-BODY-SYS-012`, `REQ-ZC-GATEWAY-004`, `REQ-DDM-DIAG-017`, `SWC-ZC-GATEWAY`, `SWC-BCM-DIAG` | Architecture review, HIL multi-ECU routing test | `SCN-ZC-GATEWAY-004`, `SCN-DDM-DIAG-010` |
| SYS2-DIAG-002 | SYS.2 | Allocate P2/P2*/S3 timing, 0x27 or 0x29 security gating with session re-lock, 0x85 suppression policy, diagnostic keep-awake and sleep release to Dcm, Dem, ComM and ECU power management across all participating ECUs. | End-to-end timing, security and power-mode consistency. | QM / High | `REQ-BODY-SYS-015`, `REQ-BODY-SYS-014`, `REQ-BCM-DIAG-003`, `REQ-BCM-DIAG-008` | HIL session/keep-awake test, timing budget trace | `SCN-BODY-SYS-015`, `SCN-BCM-DIAG-005` |
| SYS2-DIAG-003 | SYS.3 | Allocate update and EOL coordination: programming session (0x10 0x02), 0x28/0x85 around flashing, 0x34/0x36/0x37 transfer, 0x31 erase/check routines, signature verification, 0x11 reset and post-update `0x22` version read-back with safe outputs and rollback. | Links UDS programming services to ISO 24089 / UN R156 update engineering without duplicating OTA orchestration. | QM / High | `REQ-BODY-SYS-030`, `REQ-BCM-DIAG-006`, `REQ-DDM-DIAG-014`, `SCN-BODY-SYS-030` | HIL flashing sequence, interrupted-transfer and rollback test | `SCN-BODY-SYS-030`, `SCN-BCM-DIAG-006` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-DIAG-001 | SWE.1 | Implement ISO 14229-1 service dispatch, session/security state, NRC generation, Dem event configuration (status availability mask, debounce, operation cycles, confirmation/healing/aging thresholds), snapshot DIDs and extended-data records per ECU variant. | Software decomposition of SYS.1/SYS.2 diagnostic capability. | QM / High | `REQ-BCM-DIAG-001`, `REQ-BCM-DIAG-002`, `REQ-DDM-DIAG-005`, `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013` | SIL conformance test, diagnostic specification inspection | `SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-002` |
| SWE1-DIAG-002 | SWE.1 | Monitor BCM frame age and E2E status in the receiver; on timeout (illustrative: 200 ms CAN FD / 100 ms LIN) call `Dem_SetEventStatus(EVENT_U0140, PREFAILED/FAILED)` with snapshot (message age, last alive counter, bus-off count, supply voltage) and request the safe local reaction from application SWCs. | Software-level U0140 receiver-side detection and evidence. | QM + ASIL B interface *(assumption)* / High | `REQ-DDM-DIAG-017`, `REQ-BCM-DIAG-007`, `REQ-BODY-SYS-020` | SIL/HIL network-loss injection, snapshot decode | `SCN-DDM-DIAG-010`, `SCN-BCM-DIAG-006` |
| SWE2-DIAG-001 | SWE.2 | Partition Classic AUTOSAR software into application diagnostic SWCs (`SWC-BCM-DIAG`, `SWC-DDM-DIAG`, `SWC-LIGHT-DIAG`) over RTE/VFB, BSW Dcm (DSL/DSD/DSP), Dem, FiM, NvM, CanTp/DoIP/LinTp, CanSM, ComM and WdgM, and MCAL Can/Lin/Adc/Dio; use Adaptive Diagnostic Management (DM) on HPC/domain controllers. | Clean layering, ASIL/QM separation and reuse across ECUs. | QM with safety interface / High | `SWC-BCM-DIAG`, `SWC-DDM-DIAG`, `SWC-ZC-GATEWAY`, `REQ-BCM-DIAG-001`, `REQ-ZC-GATEWAY-004` | RTE integration test, architecture and FFI review | `SCN-BCM-DIAG-001`, `SCN-ZC-GATEWAY-004` |
| SWE3-DIAG-001 | SWE.3 | `Dcm_MainFunction` and `Dem_MainFunction` run in a 10 ms task *(illustrative)*; `DiagMonitorRunnable` runs every 20 ms *(illustrative)* and owns session/security state, an FDC array, DTC status cache, bounded error handling and standardized return codes (`E_OK`, `E_NOT_OK`, `DEM_E_NODATAAVAILABLE`). | Detailed module contract with deterministic scheduling and explicit error semantics. | QM / High | `REQ-BCM-DIAG-003`, `REQ-DDM-DIAG-017`, `REQ-DDM-DIAG-018` | Unit test, scheduler trace, return-code coverage | `SCN-BCM-DIAG-003`, `SCN-DDM-DIAG-010` |
| SWE3-DIAG-002 | SWE.3 | Implement the U0140 lost-communication state machine: NO_DTC -> DEBOUNCING (PREFAILED) -> PENDING -> CONFIRMED_WITH_SNAPSHOT (FAILED, `U0140-87`) -> HEALING (valid frames) -> AGED_CLEARED; abort the sequence on 0x14 manual clear or `0x85 02` DTC suspension. | Deterministic lifecycle from fault detection to healing/aging. | QM / High | `REQ-DDM-DIAG-017`, `REQ-DDM-DIAG-008`, `REQ-BODY-SYS-013` | State-machine coverage test, HIL fault/repair cycle | `SCN-DDM-DIAG-010`, `SCN-BODY-SYS-013` |
| SWE4-DIAG-001 | SWE.4 | Implement MISRA C:2025 / CERT C-compliant guards: static allocation only, bounded loops, explicit initialization, dual-inverted DTC-setting/override enable, E2E/timeout check before `Dem_SetEventStatus`, Dem/NvM return-code handling and CRC-protected NVM records. | Code-level realization of safety, security and fault-memory integrity. | QM with ASIL B interface *(assumption)* / High | `REQ-BCM-DIAG-005`, `REQ-DDM-DIAG-007`, `REQ-BODY-SYS-026` | Static analysis, MC/DC unit test, bit-flip injection | `SCN-BCM-DIAG-005`, `SCN-DDM-DIAG-012` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-DIAG-001 | SYS.2 / SWE.1 | SecurityAccess (0x27) shall use odd requestSeed / even sendKey subfunctions with HSM-seeded random, per-ECU key derivation, NRC 0x35/0x36/0x37, an attempt counter with lockout (illustrative: 3 attempts, 10 s delay), and re-lock on session change, S3 timeout or reset; 0x27 is unidirectional and weak by itself (Standard: ISO 14229-1; Verified weakness). | Baseline legacy gate for 0x2E/0x2F/0x31/0x34-0x37 with documented limits. | Security / High | `REQ-BODY-SYS-014`, `REQ-BCM-DIAG-004`, `REQ-DDM-DIAG-010`, `SCN-BODY-SYS-014` | HIL seed/key test, lockout and reset test, penetration test | `SCN-BODY-SYS-014`, `SCN-DDM-DIAG-004` |
| SEC-DIAG-002 | SYS.2 / SWE.1 | Where supported, use Authentication (0x29, ISO 14229-1:2020) with certificate/mutual authentication, NRC 0x34 authenticationRequired, and bind access rights to the authenticated identity and session; enable TLS on DoIP where supported, firewall diagnostic routing at the gateway and restrict functional diagnostic requests. | Closes 0x27 replay/shared-algorithm exposure under ISO/SAE 21434 TARA. | Security / High | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016`, `REQ-BCM-DIAG-004`, `REQ-ZC-GATEWAY-005` | 0x29 conformance test, DoIP TLS test, gateway fuzzing | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-016` |
| SEC-DIAG-003 | SWE.1 / SWE.3 | Gate 0x2E coding writes with range and checksum validation before NVM commit and startup safe-default fallback; require signature verification, secure boot and rollback protection in the programming path for 0x34-0x37; lock debug interfaces in production; document TARA per ISO/SAE 21434 clause 15. | Protects configuration integrity and firmware authenticity. | Security / High | `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030`, `REQ-BCM-DIAG-009`, `REQ-BODY-SYS-016` | Coding checksum fault test, signature-rejection test, TARA audit | `SCN-BODY-SYS-029`, `SCN-BCM-DIAG-002` |
| SEC-DIAG-004 | SYS.2 | Log security-relevant diagnostic events (failed unlock attempts, 0x2E writes, 0x14 clears, 0x85 DTC suppression and programming sessions) in protected non-volatile storage; treat UNECE R155 CSMS and R156 SUMS as manufacturer-level approval interfaces, not an ECU-level certificate. | Provides tamper evidence and supports CSMS/SUMS auditability. | Security / Medium | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-017`, `REQ-BCM-DIAG-004`, `REQ-BODY-SYS-030` | Audit-log review, power-cycle persistence test, compliance gap review | `SCN-BODY-SYS-016`, `SCN-BODY-SYS-030` |

## Level chains

Chain record index: `CH-PLAT-DIAG-001` (Functional / Algorithmic Chain), `CH-PLAT-DIAG-002` (Safety Chain), `CH-PLAT-DIAG-003` (Non-Functional / Interface Chain), `CH-PLAT-DIAG-004` (Hardware and Domain Chain).

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-PLAT-DIAG-001 | Record | Chain record for nominal diagnostics functional and algorithmic decomposition | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-DDM-DIAG-017` | Bidirectional trace audit |
| SYS.1 | SYS1-DIAG-001 | Workshop identifies ECUs, reads/clears DTCs with status byte, snapshot and extended data, performs coding, actuator tests and routines over DoIP/DoCAN/UDSonLIN. | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `SCN-BODY-SYS-012` | Vehicle diagnostic test |
| SYS.2 | SYS2-DIAG-001 | Allocate Dcm/Dem/FiM/NvM to gateway/zone and body ECUs; DoIP edge, ISO-TP to CAN FD, UDSonLIN via LIN commander; receiver owns `U0140-87`. | `REQ-BODY-SYS-012`, `REQ-ZC-GATEWAY-004`, `REQ-DDM-DIAG-017` | HIL multi-ECU routing test |
| SWE.1 | SWE1-DIAG-002 | Supervise BCM frame age and E2E; on timeout call `Dem_SetEventStatus(EVENT_U0140, PREFAILED/FAILED)` with snapshot and request safe local reaction. | `REQ-DDM-DIAG-017`, `REQ-BCM-DIAG-007` | SIL/HIL network-loss injection |
| SWE.2 | SWE2-DIAG-001 | Application diagnostic SWCs over RTE/VFB with BSW Dcm (DSL/DSD/DSP), Dem, FiM, NvM, CanTp/DoIP/LinTp, CanSM, ComM and WdgM. | `SWC-BCM-DIAG`, `SWC-DDM-DIAG`, `SWC-ZC-GATEWAY` | RTE integration test, FFI review |
| SWE.3 | SWE3-DIAG-002 | U0140 state machine NO_DTC -> DEBOUNCING -> PENDING -> CONFIRMED_WITH_SNAPSHOT -> HEALING -> AGED_CLEARED with 0x14 and 0x85 abort paths. | `REQ-DDM-DIAG-017`, `REQ-DDM-DIAG-008`, `REQ-BODY-SYS-013` | State-machine coverage, HIL repair cycle |
| SWE.4 | SWE4-DIAG-001 | Static, bounded `Diag_ReportLostComm` guard with dual-inverted enable, E2E/timeout check and checked `Dem_SetEventStatus` call (MISRA C:2025 / CERT C). | `REQ-BCM-DIAG-005`, `REQ-DDM-DIAG-007` | Static analysis, MC/DC and bit-flip unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CH-PLAT-DIAG-002 | Record | Chain record for ISO 26262 safety goal to code guard decomposition | ASIL B *(assumption)* / FTTI <= 100 ms *(illustrative)* | `REQ-BODY-SYS-027`, `REQ-BODY-SYS-026` | HARA / FTA / FMEA review |
| SYS.1 | SF-DIAG-001 | Safety Goal: prevent diagnostic channel from causing or masking unsafe body actuation or suppressed ajar warning; safe state = outputs high-Z. | ASIL B *(assumption)* / FTTI <= 100 ms *(illustrative)* | `REQ-BODY-SYS-027`, `REQ-BODY-SYS-026`, `StR-BODY-WIN-001` | HARA, FTA/FMEA, vehicle fault injection |
| SYS.2 | SF-DIAG-002 | TSR: standstill (< 5 km/h *(illustrative)*), voltage and authentication gates on 0x2F/0x31/0x2E; override timeout 10 s *(illustrative)*; FFI from QM diagnostics; `0x85` cannot hide safety DTCs. | ASIL B *(assumption)* / FTTI <= 100 ms *(illustrative)* | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-027`, `REQ-BCM-DIAG-005` | HIL interlock/abort test, FFI analysis |
| SWE.1 | SF-DIAG-003 | SSR: E2E CRC/counter and frame-age validation; `U0140-87` plus safe local reaction on lost BCM frames; suppress secondary undervoltage DTCs in `LOW_VOLTAGE`. | ASIL B *(assumption)* / Within SYS.2 FTTI | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-DDM-DIAG-017` | SIL fault injection, E2E conformance test |
| SWE.3 | SF-DIAG-004 | Communication-loss/E2E monitor runnable ahead of actuator arbitration; calls `Dem_SetEventStatus` and forces local safe state; WdgM checkpoint. | ASIL B *(assumption)* / 20 ms monitor cycle *(illustrative)* | `REQ-DDM-DIAG-017`, `REQ-BCM-DIAG-007`, `REQ-BODY-SYS-027` | SIL integration injection, WdgM test |
| SWE.4 | SF-DIAG-005 | Dual-inverted override/dtc-setting enable (`0xAA` / `0x55`, *(illustrative)*) checked before command issue; explicit init and Dem return-code checks. | ASIL B *(assumption)* / Before command issue | `REQ-BCM-DIAG-005`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` | Static analysis, bit-flip/stuck-at injection |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-PLAT-DIAG-003 | Record | Chain record for diagnostic timing, resource and interface decomposition | `REQ-BODY-SYS-015`, `REQ-BODY-SYS-012` | Timing analysis / UDS conformance test |
| SYS.1 | NFR-DIAG-001 | P2Server = 50 ms, P2*Server = 5000 ms, S3Server = 5000 ms (Standard: ISO 14229-2:2021). | `REQ-BODY-SYS-015`, `REQ-BCM-DIAG-003` | Diagnostic timing measurement |
| SYS.2 | NFR-DIAG-002 | Gateway routing plus LIN slots fit P2Server_max; UDSonLIN multi-frame latency included (illustrative slot budget <= 20 ms). | `REQ-BODY-SYS-015`, `REQ-DDM-DIAG-018`, `REQ-ZC-GATEWAY-004` | End-to-end DoIP-CAN-LIN timing trace |
| SWE.1 | NFR-DIAG-003 | 10 ms Dcm/Dem task, WCET <= 500 us combined, RAM <= 4 KB *(illustrative)*; CRC-protected atomic NVM writes. | `REQ-BCM-DIAG-003`, `REQ-DDM-DIAG-007` | WCET measurement, map review, power-cut test |
| SWE.3 | NFR-DIAG-004 | Snapshot/extended-data capture within P2*Server *(assumption)*; overflow displacement and `DemResetConfirmedBitOnOverflow` per OEM policy. | `REQ-BCM-DIAG-002`, `REQ-DDM-DIAG-007` | Overflow injection, snapshot completeness test |
| SWE.4 | NFR-DIAG-005 | Static allocation only, bounded loops, explicit initialization, CONST flash tables (MISRA C:2025 / CERT C *(assumption)*). | `REQ-BCM-DIAG-005`, `REQ-DDM-DIAG-020` | Static analysis, linker map inspection |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CH-PLAT-DIAG-004 | Record | Chain record for domain policy, vehicle allocation and hardware constraints | `StR-BODY-PWR-004`, `REQ-BODY-SYS-012`, `REQ-BODY-SYS-022` | Architecture and hardware review |
| DOM | DOM-DIAG-001 | OEM/service policy for interoperable UDS diagnostics across body and zone ECUs (Standard: ISO 14229-1). | `StR-BODY-PWR-004`, `REQ-BODY-SYS-012` | Diagnostic specification review |
| SYS.1 | SYS1-DIAG-002 | Vehicle refuses diagnostic actuation/coding while in motion or at unsafe voltage and preserves safety-relevant fault evidence. | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-027` | HIL moving-vehicle injection |
| SYS.2 | SYS2-DIAG-001 | DoIP edge in gateway/zone, ISO-TP to CAN FD body ECUs, UDSonLIN via LIN commander; receiver owns `U0140-87`. | `REQ-ZC-GATEWAY-004`, `REQ-DDM-DIAG-017`, `SWC-ZC-GATEWAY` | HIL routing and DTC ownership test |
| HWE.1 | HWE-DIAG-001 | CAN FD transceiver/controller with bus-off detection and CanSM recovery; LIN transceiver with dominant/idle fault detection. | `REQ-BODY-SYS-022`, `REQ-BCM-DIAG-007` | Bus-off and LIN fault bench test |
| HWE.2 | HWE-DIAG-002 | Independent hardware safe-state disable gate for actuator drivers, ADC supply-voltage sense, CRC-capable NVM storage. | `REQ-BODY-SYS-027`, `REQ-DDM-DIAG-007`, `REQ-DDM-DIAG-013` | Bench disable test, NVM power-cycle test |
| HWE.3 | HWE-DIAG-003 | HSM/secure element for per-ECU keys, 0x27 seed and 0x29 challenge, secure boot and watchdog supervision. | `REQ-BODY-SYS-014`, `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-009` | HSM/secure-boot test, debug-lock audit |

## Vehicle-to-Stack Context Diagram

Traces `DOM-DIAG-001`..`DOM-DIAG-004`, `SYS1-DIAG-001`, `SYS2-DIAG-001` down to `SWE4-DIAG-001`: external service tester through vehicle networks and ECU hardware to AUTOSAR diagnostic software and code-level guards.

```mermaid
flowchart TD
    V["Vehicle / Driver / Service Tester"] --> D["Diagnostics Domain / OEM Service Policy"]
    D --> GW["Gateway / Zone Controller: DoIP Edge"]
    GW --> CAN["CAN FD Bus: DoCAN ISO-TP"]
    GW --> LIN["LIN Cluster: UDSonLIN 0x3C / 0x3D"]
    CAN --> ECU["Body ECU: BCM / Door Module / Lighting Driver"]
    LIN --> ECU
    ECU --> HW["HWE: CAN FD + LIN Transceivers, HSM, Watchdog, NVM"]
    HW --> BSW["AUTOSAR BSW: Dcm / Dem / FiM / NvM / CanTp"]
    BSW --> SWC["Application SWCs: SWC-BCM-DIAG / SWC-DDM-DIAG"]
    SWC --> MOD["Module: DiagMonitorRunnable / Dcm_MainFunction"]
    MOD --> CODE["SWE.4 Code Guards: E2E, Debounce, Dual-Inverted Enable"]
```

## System Architecture Diagram

Traces `SYS2-DIAG-001`, `IF-DIAG-001`..`IF-DIAG-004`, `HWE-DIAG-001`..`HWE-DIAG-003` and `SF-DIAG-002`: tester-to-gateway-to-ECU topology with Dcm/Dem allocation and the independent safe-state path. `U0140-87` is raised by the receiving door module when BCM frames are lost.

```mermaid
flowchart LR
    T["External Tester: DoIP / DoCAN"] -->|"0x10 0x27 0x19 0x14 0x2E 0x31"| GW["Central Gateway / Zone Controller"]
    GW -->|"DoIP over Ethernet"| ETH["DoIP Edge / Routing Activation"]
    GW -->|"CAN FD ISO-TP"| CAN["CAN FD Network"]
    GW -->|"LIN Commander Path"| LIN["LIN Network"]
    CAN --> BCM["BCM UDS Server"]
    CAN --> DDM["Door Module UDS Server"]
    LIN --> LDR["Lighting Driver / LIN Responder"]
    BCM --> DCM["Dcm: DSL / DSD / DSP"]
    DDM --> DCM
    DCM --> DEM["Dem: Debounce / Status / Snapshot / Aging"]
    DEM --> NVM["NvM: CRC DTC Memory"]
    BCM --> HWG["HWE: Transceiver, HSM, Watchdog"]
    DDM --> HWG
    DDM -->|"U0140-87 when BCM frames lost"| SAFE["Safe State Path: Outputs High-Z + Local Control"]
    HWG -->|"Independent Disable Gate"| SAFE
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-DIAG-001`..`ALG-DIAG-005`, `SF-DIAG-003`, `SWE3-DIAG-002`: session/security gates, monitor debounce, status-byte updates, snapshot capture, healing/aging and the U0140 lost-communication safe-state branch.

```mermaid
flowchart TD
    REQ["UDS Request or Monitor Sample"] --> G{"Session / Security / Preconditions OK?"}
    G -- "No" --> NRC["Dcm NRC: 0x22 / 0x33 / 0x31"]
    G -- "Yes" --> MON["Dem Event Monitor + E2E / Frame-Age Check"]
    MON --> DEB{"Debounce / FDC Threshold Reached?"}
    DEB -- "Pass" --> CLR["testFailed = 0; pending clears after clean cycle"]
    DEB -- "PREFAILED" --> PEND["pendingDTC = 1; confirmedDTC = 0"]
    DEB -- "FAILED" --> CONF["confirmedDTC = 1; store Snapshot + Extended Data in NVM"]
    PEND --> CONF{"Confirmation Criteria Met?"}
    CONF -- "No" --> PEND
    CONF -- "Yes" --> CONF
    CONF --> HEAL{"Tested + Passed Healing Cycles?"}
    HEAL -- "No, fault recurs" --> CONF
    HEAL -- "Yes" --> WIR["warningIndicatorRequested = 0"]
    WIR --> AGE{"Aging Cycles Reached?"}
    AGE -- "No" --> WIR
    AGE -- "Yes" --> ERASE["Erase Event Memory Entry; confirmedDTC = 0"]
    CONF -->|"U0140-87 lost BCM comm"| SAFE["Request Local Safe State; Hold Latch; De-energise Motors"]
    ERASE --> DONE["End of DTC Lifecycle"]
    CONF -->|"0x14 ClearDiagnosticInformation"| DONE
```

## Interaction Sequence Diagram

Traces `ALG-DIAG-001`, `ALG-DIAG-004`, `IF-DIAG-001`..`IF-DIAG-003`, `SEC-DIAG-001`..`SEC-DIAG-002`, `SF-DIAG-003`..`SF-DIAG-004`: a full diagnostic session with SecurityAccess, `0x29` alternative, U0140 lost-communication handling, DTC read and recovery.

```mermaid
sequenceDiagram
    participant T as Tester
    participant GW as Gateway / DoIP Edge
    participant DCM as Dcm / Dsd
    participant DEM as Dem
    participant SWC as SWC-DDM-DIAG
    participant ACT as Door Actuator SWC
    T->>GW: DoIP RoutingActivation 0x0004
    GW-->>T: 0x0006 RoutingActivationResponse code 0x10
    T->>DCM: 0x10 0x03 ExtendedDiagnosticSession
    DCM-->>T: 0x50 0x03 P2 50 ms P2* 5000 ms
    T->>DCM: 0x27 0x01 requestSeed
    DCM-->>T: 0x67 0x01 Seed from HSM RNG
    T->>DCM: 0x27 0x02 sendKey
    DCM-->>T: 0x67 0x02 SecurityLevel unlocked
    Note over T,DCM: 0x29 Authentication with NRC 0x34 replaces 0x27 where supported
    T->>DCM: 0x2E DID Write or 0x31 RoutineControl
    DCM->>ACT: Check standstill and voltage gates
    ACT-->>DCM: Preconditions OK or NRC 0x22
    Note over T,DCM: 0x3E TesterPresent refreshes S3Server
    GW--xSWC: BCM frames absent beyond 200 ms illustrative
    SWC->>DEM: Dem_SetEventStatus EVENT_U0140 PREFAILED then FAILED
    DEM->>DEM: Store U0140-87 status byte snapshot and extended data
    SWC->>ACT: Request safe state hold latch de-energise motors
    T->>DCM: 0x19 0x02 ReadDTCByStatusMask
    DCM->>DEM: Dem_SetDTCFilter and Dem_GetDTCStatusAvailabilityMask
    DEM-->>DCM: U0140-87 status 0x2F illustrative snapshot records
    DCM-->>T: 0x59 DTC list status snapshot and extended data
    GW->>SWC: Valid BCM frames restored
    SWC->>DEM: Dem_SetEventStatus EVENT_U0140 PASSED
    DEM->>DEM: Clear pending heal indicator then age after configured cycles
    T->>DCM: 0x14 ClearDiagnosticInformation 0xFFFFFF
    DCM->>DEM: Clear DTC group and delete related data
    DEM-->>T: 0x54 Clear positive response
    T->>DCM: S3Server expires without TesterPresent
    DCM-->>T: Return to defaultSession and re-lock security
```

## SWC and Software Architecture Diagram

Traces `SWE2-DIAG-001`, `IF-DIAG-005`, `NFR-DIAG-003`: AUTOSAR Classic application/BSW/MCAL layers with diagnostic SWCs and the Adaptive Diagnostic Management path for HPC/domain controllers.

```mermaid
flowchart TD
    APP1["Application SWC: SWC-BCM-DIAG"] --> RTE["AUTOSAR RTE / VFB"]
    APP2["Application SWC: SWC-DDM-DIAG"] --> RTE
    APP3["Application SWC: SWC-LIGHT-DIAG"] --> RTE
    APP4["Function SWCs: Lighting / Door / Window"] --> RTE
    RTE --> DSL["Dcm DSL: Session / S3 / Security"]
    RTE --> DSD["Dcm DSD: Service Dispatch"]
    RTE --> DSP["Dcm DSP: DID / Routine / DTC Adapter"]
    DSL --> DEM["Dem: Events / Debounce / Status / Aging / NvM"]
    DSD --> DEM
    DSP --> DEM
    DEM --> FIM["FiM: Function Inhibition"]
    DSD --> TP["CanTp / DoIP / LinTp"]
    TP --> CANIF["CanIf / LinIf / CanSM / ComM"]
    DEM --> NVM["NvM: CRC DTC Memory"]
    DEM --> WDG["WdgM: Alive and Deadline Supervision"]
    CANIF --> MCAL["MCAL: CAN / LIN / ADC / DIO"]
    NVM --> MCAL
    WDG --> MCAL
    ADAPT["Adaptive Platform HPC: Diagnostic Management DM"] --> DOIP["DoIP Edge / SOVD Boundary"]
```

## State Flow and State Machine

Traces `ALG-DIAG-001`, `SWE3-DIAG-002`, `SF-DIAG-004`: combined UDS session/security and DTC lifecycle state machine, including degraded/safe U0140 reaction, healing, aging and clear transitions.

```mermaid
stateDiagram-v2
    [*] --> DEFAULT_SESSION
    DEFAULT_SESSION --> EXTENDED_LOCKED: 0x10 0x03
    DEFAULT_SESSION --> PROGRAMMING_LOCKED: 0x10 0x02
    EXTENDED_LOCKED --> AUTHENTICATED: 0x27 seed key or 0x29
    PROGRAMMING_LOCKED --> AUTHENTICATED: 0x27 or 0x29
    AUTHENTICATED --> EXTENDED_LOCKED: S3 timeout or 0x10
    EXTENDED_LOCKED --> DEFAULT_SESSION: S3 timeout
    PROGRAMMING_LOCKED --> DEFAULT_SESSION: S3 timeout
    DEFAULT_SESSION --> NO_DTC
    NO_DTC --> DEBOUNCING: monitor sample
    DEBOUNCING --> NO_DTC: passed test
    DEBOUNCING --> PENDING_DTC: PREFAILED threshold
    DEBOUNCING --> CONFIRMED_DTC: FAILED and confirmation met
    PENDING_DTC --> CONFIRMED_DTC: failed cycle threshold
    PENDING_DTC --> NO_DTC: clean completed cycle
    CONFIRMED_DTC --> DEGRADED_SAFE_U0140: U0140-87 lost comm
    DEGRADED_SAFE_U0140 --> CONFIRMED_DTC: valid BCM frames restored
    CONFIRMED_DTC --> HEALING: tested and passed cycles
    HEALING --> CONFIRMED_DTC: fault recurs
    HEALING --> AGED_CLEARED: aging threshold reached
    AGED_CLEARED --> NO_DTC: new operation cycle
    CONFIRMED_DTC --> CLEARED_0x14: 0x14 ClearDiagnosticInformation
    PENDING_DTC --> CLEARED_0x14: 0x14 ClearDiagnosticInformation
    CLEARED_0x14 --> NO_DTC: monitor completed
```

## Module Design and Code-Level Design

**SWE.3 module contract (traces `SWE3-DIAG-001`, `SWE3-DIAG-002`, `SF-DIAG-004`, `IF-DIAG-005`):**
- `DiagMonitorRunnable()` in 20 ms task *(illustrative)*; `Dcm_MainFunction()` and `Dem_MainFunction()` in 10 ms task *(illustrative)*.
- Input ports: `Rte_Read_BcmFrameAge_ms`, `Rte_Read_BcmAliveCounter`, `Rte_Read_E2E_State`, `Rte_Read_VehSpd_kph`, `Rte_Read_SupplyVoltage_mV`, `Dcm_GetSecurityLevel`, `Dem_GetDTCStatusAvailabilityMask`.
- Output ports: `Rte_Write_DiagSafeStateReq`, `Rte_Write_WdgM_Checkpoint`, `Dem_SetEventStatus(EVENT_U0140_LOST_COMM, ...)`, `Dem_SetFreezeFrameData` / `Dem_SetExtendedDataRecord` *(illustrative AUTOSAR API names)*.
- Internal static data: `s_u8_DebounceCnt` clamped to `DIAG_DEBOUNCE_MAX_U8`, `s_u16_MissedFrames`, `s_st_DtcSnapshot`, dual-inverted `s_u8_DtcSettingEnable` / `s_u8_DtcSettingEnableInv` (`0xAA` / `0x55`, *(illustrative)*).
- Error handling and return codes: `E_OK` / `E_NOT_OK` for RTE calls; `DEM_E_NOT_INITIALIZED` or `DEM_E_NODATAAVAILABLE` for Dem calls; on any API error keep safe-state request asserted and suppress snapshot commit.
- Budgets *(illustrative)*: WCET <= 200 us for `DiagMonitorRunnable`, RAM <= 1 KB; no dynamic allocation, bounded loops only.

**SWE.4 code-level pattern (MISRA C:2025 / CERT C, illustrative; traces `SWE4-DIAG-001`, `SF-DIAG-005`):**
```c
/* Static allocation only; no malloc; bounded loops; explicit initialization */
#include "Dem.h"
#include "Rte_Diag.h"

#define DIAG_DEBOUNCE_LIMIT_U8   (5U)
#define DIAG_BCM_TIMEOUT_MS_U16  (200U)
#define DIAG_SPD_GATE_KPH_U16    (5U)
#define DIAG_ENABLE_OK_U8        (0xAAU)
#define DIAG_ENABLE_INV_U8       (0x55U)

typedef enum
{
    DIAG_MON_PASS = 0,
    DIAG_MON_PREFAILED = 1,
    DIAG_MON_FAILED = 2
} Diag_MonResultType;

static uint8 s_u8_DebounceCnt = 0U;
static uint16 s_u16_MissedFrames = 0U;
static uint8 s_u8_DtcSettingEnable = DIAG_ENABLE_OK_U8;
static uint8 s_u8_DtcSettingEnableInv = DIAG_ENABLE_INV_U8;

Std_ReturnType Diag_ReportLostComm(uint16 u16_FrameAge_ms,
                                   uint8 u8_E2EState,
                                   uint16 u16_VehSpd_kph)
{
    Std_ReturnType e_Ret = E_NOT_OK;
    Dem_EventStatusType e_EventStatus = DEM_EVENT_STATUS_PASSED;
    Diag_MonResultType e_Mon = DIAG_MON_PASS;

    /* Dual-inverted enable check before any Dem status update */
    if ((s_u8_DtcSettingEnable == DIAG_ENABLE_OK_U8) &&
        (s_u8_DtcSettingEnableInv == DIAG_ENABLE_INV_U8))
    {
        if ((u8_E2EState != 0U) || (u16_FrameAge_ms >= DIAG_BCM_TIMEOUT_MS_U16))
        {
            if (s_u16_MissedFrames < 0xFFFU)
            {
                s_u16_MissedFrames++;
            }
            if (s_u8_DebounceCnt < DIAG_DEBOUNCE_LIMIT_U8)
            {
                s_u8_DebounceCnt++;
            }
            else
            {
                e_Mon = DIAG_MON_FAILED;
            }
        }
        else
        {
            s_u16_MissedFrames = 0U;
            if (s_u8_DebounceCnt > 0U)
            {
                s_u8_DebounceCnt--;
            }
        }

        /* Debounce counter drives PREFAILED/FAILED/PASSED reporting to Dem */
        if (e_Mon == DIAG_MON_FAILED)
        {
            e_EventStatus = DEM_EVENT_STATUS_FAILED;
        }
        else if (s_u8_DebounceCnt > 0U)
        {
            e_EventStatus = DEM_EVENT_STATUS_PREFAILED;
        }
        else
        {
            e_EventStatus = DEM_EVENT_STATUS_PASSED;
        }

        if (Dem_SetEventStatus(DEM_EVENT_ID_U0140, e_EventStatus) == E_OK)
        {
            e_Ret = E_OK;
        }

        /* Safety interlock: gate diagnostic override on standstill */
        if ((e_EventStatus == DEM_EVENT_STATUS_FAILED) &&
            (u16_VehSpd_kph < DIAG_SPD_GATE_KPH_U16))
        {
            (void)Rte_Write_DiagSafeStateReq(1U);
        }
    }
    else
    {
        /* Corrupted DTC-setting enable: force safe-state request */
        (void)Rte_Write_DiagSafeStateReq(1U);
    }

    return e_Ret;
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| `U0140` is a generic receiver-side "Lost Communication With Body Control Module" DTC, not a BCM self-fault; `U0140-87` uses FTB 0x87 missing message. | [OBD-Codes U0140](https://www.obd-codes.com/u0140), [Repo DTC Catalogue](../../02-domains/body/07-diagnostics/dtc-catalogue.md), [Reality-check report](../../../docs/reality-check/REALITY_CHECK_REPORT.md) | Verified (repo) / Reference (secondary) |
| DTC status byte bits 0-7 and masks 0x01..0x80 per ISO 14229-1 Annex D.2; `DTCStatusAvailabilityMask` read via `Dem_GetDTCStatusAvailabilityMask`. | [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf), [py-uds DTC](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [DBC Utility status byte](https://dbcutility.com/blog/uds-dtc-0x19-status-byte/), [AUTOSAR CP SWS Dcm R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) | Standard / Verified |
| FDC is signed 8-bit -128..+127; `testFailed` sets at +127 and clears at -128; reportType 0x14 returns positive FDCs. | [py-uds DTC](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [py-uds Diagnostic services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html) | Verified |
| AUTOSAR Dem aging starts after healing (WIR = 0); `DemAgingCycleCounterThreshold`, `DemAgingCycleRef`, `DemAgingRequiresTestedCycle`, `DemAgingRequiresNotFailedCycle` and `DemIndicatorHealingCycleCounterThreshold` govern healing/aging; aging deletes snapshot and extended data. | [AUTOSAR CP SWS Dem R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | Standard / Verified |
| 40 fault-free operation cycles is an OEM/regulation example, not a standard default; confirmation and operation-cycle definitions are OEM/regulation specific. | [ISO 14229-1:2013 preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+14229-1-2013.pdf), [py-uds DTC](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html) | Verified / (illustrative) |
| P2Server = 50 ms, P2*Server = 5000 ms, S3Server = 5000 ms and S3Client = 2000 ms default; NRC 0x78 for response pending. | [py-uds Time parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html), [Repo UDS Services](uds-services.md), `REQ-BODY-SYS-015` | Standard / Verified |
| UDS service inventory 0x10/0x11/0x14/0x19/0x22/0x27/0x2E/0x31/0x3E/0x85 plus 0x28/0x29/0x2F/0x34-0x37; positive response = SID + 0x40. | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [AUTOSAR CP SWS Dcm R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [Repo UDS Services](uds-services.md) | Standard / Verified |
| DoCAN uses ISO-TP SF/FF/CF/FC (ISO 15765-2) on CAN FD (ISO 11898-1/2); DoIP uses ISO 13400-2 routing activation (0x0004/0x0006) and payload 0x8001 with optional TLS; UDSonLIN uses ISO 14229-7 with LIN 0x3C/0x3D frames. | [ISO 15765-2:2016](https://www.iso.org/standard/66574.html), [ISO 13400-2:2019](https://www.iso.org/standard/74785.html), [ISO 14229-7:2022 sample](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf), [Linux ISO-TP docs](https://docs.kernel.org/networking/iso15765-2.html) | Standard / Verified |
| Dcm DSL/DSD/DSP split and Dem event memory/debounce/aging division of labour; Adaptive AUTOSAR Diagnostic Management (DM). | [AUTOSAR CP SWS Dcm R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR CP SWS Dem R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [AUTOSAR AP SWS Diagnostics R23-11](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) | Standard / Verified |
| SecurityAccess 0x27 is a one-off unidirectional seed/key unlock with replay/shared-secret weaknesses; ISO 14229-1:2020 added Authentication 0x29 and NRC 0x34, with ISO/SAE 21434 TARA and UNECE R155 CSMS context. | [ACM Formal Security Analysis](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184), [Diadrom 0x29 Authentication](https://diadrom.com/insights/securing-the-diagnostic-channel), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/sites/default/files/2021-03/R155e.pdf) | Standard / Verified / Vendor claim (Diadrom) |
| R155/R156 are manufacturer CSMS/SUMS type-approval management systems; an ECU or feature is not "R155 certified" by itself; ISO 24089 addresses software update engineering. | [VCA guidance](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/), [ISO 24089:2023](https://www.iso.org/standard/77796.html), [Reality-check report](../../../docs/reality-check/REALITY_CHECK_REPORT.md) | Verified |
| ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018 HARA -> Safety Goal -> TSR -> SSR -> safety mechanism -> code guard; MISRA C:2025 / CERT C static allocation and bounded-loop practices. | [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [Reality-check sources](../../../docs/reality-check/SOURCES.md) | Standard / (assumption) for ASIL and code pattern |
| Thresholds 200 ms CAN FD / 100 ms LIN supervision, 2-cycle confirmation, 40 aging cycles, 5 km/h actuator-test speed, 10 s override timeout, 3 attempts / 10 s lockout, 10 ms/20 ms tasks, WCET and RAM budgets and dual-inverted `0xAA`/`0x55` storage. | [Repo DTC Catalogue](../../02-domains/body/07-diagnostics/dtc-catalogue.md), [SWC-BCM-DIAG](../../../ecus/bcm/swcs/SWC-BCM-DIAG.md), [SWC-DDM-DIAG](../../../ecus/door-module/swcs/SWC-DDM-DIAG.md) | (illustrative) / (assumption) |

## References
1. [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26, Standard (repo baseline).
2. Spec Kit + V-Model Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26, Standard (repo baseline).
3. [Reality-check report](../../../docs/reality-check/REALITY_CHECK_REPORT.md) and [SOURCES.md](../../../docs/reality-check/SOURCES.md) - accessed 2026-12-25, Verified source register.
4. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25, Standard.
5. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html) - accessed 2026-12-25, Standard.
6. [ISO 14229-1:2020 sample PDF](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf) and [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) - accessed 2026-12-25, Standard.
7. [ISO 14229-7:2022 UDSonLIN sample PDF](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf) - accessed 2026-12-25, Standard.
8. [ISO 15765-2:2016 DoCAN](https://www.iso.org/standard/66574.html), [ISO 11898-1:2015 CAN](https://www.iso.org/standard/63648.html), [ISO 13400-2:2019 DoIP](https://www.iso.org/standard/74785.html) - accessed 2026-12-25, Standard.
9. [AUTOSAR CP SWS Diagnostic Communication Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-25, Standard.
10. [AUTOSAR CP SWS Diagnostic Event Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25, Standard.
11. [AUTOSAR AP R23-11 Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) - accessed 2026-12-25, Standard.
12. [py-uds DTC](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [py-uds Diagnostic services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [py-uds Time parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html) - accessed 2026-12-25, Verified.
13. [DBC Utility - UDS DTCs explained: service 0x19 and the DTC status byte](https://dbcutility.com/blog/uds-dtc-0x19-status-byte/) - accessed 2026-12-25, Verified.
14. [SAE J2012-DA](https://www.sae.org/standards/j2012da_202607-digital-annex-diagnostic-trouble-code-definitions-failure-type-byte-definitions) - accessed 2026-12-25, Standard title (clause text paywalled).
15. [OBD-Codes U0140](https://www.obd-codes.com/u0140) - accessed 2026-12-25, Reference (secondary; official ISO 15031-6 / SAE J2012 text not fetched).
16. [ACM - Formal Security Analysis of Vehicle Diagnostic Protocols](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184), [Diadrom - UDS 0x29 authentication and ISO 21434](https://diadrom.com/insights/securing-the-diagnostic-channel) - accessed 2026-12-25, Verified / Vendor claim.
17. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/sites/default/files/2021-03/R155e.pdf), [VCA cyber security and software updating](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/), [ISO 24089:2023](https://www.iso.org/standard/77796.html) - accessed 2026-12-25, Standard / Reference.
18. [Repo canonical pages: Diagnostics Platform README](README.md), [UDS Services](uds-services.md), [DTC and DEM/DCM](dtc-and-dem.md), [Body Diagnostics README](../../02-domains/body/07-diagnostics/README.md), [DTC Catalogue](../../02-domains/body/07-diagnostics/dtc-catalogue.md) - accessed 2026-12-26, Verified (repo).
19. [Repo ECU/SWC anchors: SWC-BCM-DIAG](../../../ecus/bcm/swcs/SWC-BCM-DIAG.md), [SWC-DDM-DIAG](../../../ecus/door-module/swcs/SWC-DDM-DIAG.md), [SWC-ZC-GATEWAY](../../../ecus/zone-controller/swcs/SWC-ZC-GATEWAY.md) - accessed 2026-12-26, Verified (repo).
20. MISRA C:2025 and CERT C coding standards - accessed 2026-12-26, Standard (titles and practice per [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md); normative clauses not reproduced).

---
*See also: [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | [UDS Services](uds-services.md) | [DTC and DEM/DCM](dtc-and-dem.md)*
