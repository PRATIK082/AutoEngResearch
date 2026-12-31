# Level Chain - HPC and OS/Hypervisor Mixed-Criticality Platform

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, hypervisor safety manual and SoC safety package)  
**Owner:** Platform / HPC architecture  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-HPC-FUNC-001`, `REQ-HPC-PERF-001`, `REQ-HPC-SAF-001`, `REQ-HPC-SAF-002`, `REQ-HPC-SAF-003`, `REQ-HPC-SEC-001`, `REQ-HPC-DIAG-001`, `REQ-HPC-IF-001`, `SCN-HPC-NORM-001`, `SCN-HPC-FFI-001`, `SCN-HPC-FAIL-001`, `SCN-HPC-UPD-001`, `SCN-HPC-SEC-001`, `StR-CHASSIS-SAFE-001`, `REQ-BODY-DOOR-014`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018 Parts 1/3/6/8/9; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; CERT C; AUTOSAR Classic/Adaptive; ISO 14229; ISO 13400; ISO 11898; ISO 17987; ISO 24089; UNECE R155/R156).

## 1. Feature scope and assumptions

This level chain decomposes the central HPC and OS/hypervisor platform that hosts QM, ASIL A, ASIL B, ASIL C and ASIL D software on one heterogeneous SoC, with a Type 1 hypervisor, statically partitioned safety VM(s), a QM rich-OS VM, an on-die safety island, an HSM root of trust and a companion safety MCU. It covers mixed-criticality partitioning, freedom from interference (FFI), temporal and spatial isolation, hypervisor scheduling, ASIL A-D containment, safe/secure boot, partition launch and memory protection, inter-partition communication, health monitoring and VM fault/restart isolation. Canonical platform context is in [HPC platform](README.md), [HPC software stack](hpc-software-stack.md), [OS and hypervisor landscape](../os-and-hypervisor/README.md) and [Hypervisors and mixed-criticality integration](../os-and-hypervisor/hypervisor-and-mixed-criticality.md); `REQ-HPC-*`, `SCN-HPC-*` and `StR-CHASSIS-SAFE-001` are existing canonical-page IDs, with `REQ-HPC-*` / `SCN-HPC-*` explicitly marked illustrative placeholders in `book/03-platform/hpc/README.md` until a domain ID block is allocated.

**Assumptions:** all ASIL allocations, FTTI values, boot budgets, WCET budgets, memory-map addresses, DTC numbers, current limits and pin assignments in this document are `(illustrative)` or `(assumption)` pending the item HARA, the selected SoC safety manual and the hypervisor safety manual. No OEM-specific allocation or certificate number is implied. Vendor safety claims are labelled as such in the Reality Cross-Check.

**Non-goals:** item-level hazard analysis and safety sign-off (OEM responsibility), ISO 21448 SOTIF validation of individual ADAS algorithms, and the design of a specific vehicle function such as walk-away locking (`REQ-BODY-DOOR-014`) or chassis actuation (`StR-CHASSIS-SAFE-001`). The platform supplies isolation and supervision mechanisms consumed by those functions.

**Chain record index (`CH-PLAT-HPC-NNN`):**

| Chain record | Scope | Primary level-tagged ID prefixes |
|---|---|---|
| CH-PLAT-HPC-001 | Vehicle-to-stack context and domain intent | `DOM-HPC-NNN`, `SYS1-HPC-NNN` |
| CH-PLAT-HPC-002 | HPC and hypervisor system architecture | `SYS2-HPC-NNN`, `HWE-HPC-NNN` |
| CH-PLAT-HPC-003 | Partition launch and memory-protection flow | `ALG-HPC-NNN`, `SF-HPC-NNN` |
| CH-PLAT-HPC-004 | VM fault and restart isolation sequence | `IF-HPC-NNN`, `SF-HPC-NNN`, `SEC-HPC-NNN` |
| CH-PLAT-HPC-005 | SWC, OS and hypervisor software architecture | `SWE1-HPC-NNN`, `SWE2-HPC-NNN` |
| CH-PLAT-HPC-006 | HPC boot and partition state machine | `NFR-HPC-NNN`, `ALG-HPC-NNN` |
| CH-PLAT-HPC-007 | SWE.3 module contract and SWE.4 code guards | `SWE3-HPC-NNN`, `SWE4-HPC-NNN` |
| CH-PLAT-HPC-008 | Non-functional and interface budget chain | `NFR-HPC-NNN`, `IF-HPC-NNN` |

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-HPC-001 | DOM | The HPC platform shall host QM through ASIL D software elements on shared hardware only with documented freedom-from-interference evidence per interference channel; absent such evidence, the lower-ASIL element inherits the highest ASIL it shares with. | ISO 26262 coexistence rule; consolidation is otherwise unsafe | ASIL D (illustrative) / High | `REQ-HPC-SAF-002`, `SCN-HPC-FFI-001`; ISO 26262-9:2018 Clause 6 | Safety case and FFI evidence inspection | `SCN-HPC-FFI-001`, `SCN-HPC-NORM-001` |
| DOM-HPC-002 | DOM | Central decision logic and sensor fusion shall run on the HPC while hard real-time actuation loops remain on dedicated real-time MCUs or zone controllers with an independent fail-safe path. | HPC CPUs optimise average throughput; each network hop adds latency | ASIL D (illustrative) / High | `REQ-HPC-FUNC-002`, `StR-CHASSIS-SAFE-001` | Architecture review and vehicle test | `SCN-HPC-NORM-001`, `SCN-HPC-FAIL-001` |
| DOM-HPC-003 | DOM | The platform shall provide evidence inputs for UNECE R155 CSMS and R156 SUMS, including verified boot, signed and rollback-protected OTA, access control and security-event logging. | Regulatory lifecycle obligations for E/E architectures | Security / High | `REQ-HPC-SEC-001`, `REQ-HPC-SEC-002`, `REQ-HPC-UPD-002` | Compliance audit and penetration test | `SCN-HPC-SEC-001`, `SCN-HPC-UPD-001` |
| DOM-HPC-004 | DOM | Vehicle power modes (drive, park, charge, update) shall allow selective shut-off of unused partitions; under thermal or power stress QM workload shall be limited before safety partition budgets are touched. | Power/thermal envelope shapes platform availability | QM / High (assumption) | `REQ-HPC-PWR-001`, `REQ-HPC-THM-001`, `REQ-HPC-PWR-002` | Vehicle and thermal bench test | `SCN-HPC-PWR-001`, `SCN-HPC-THM-001`, `SCN-HPC-PWR-002` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-HPC-001 | SWE.1 / SWE.3 | Boot ordering algorithm: HSM verifies each stage, hypervisor configures isolation, the safety VM is launched and reaches READY before any ASIL B/C or QM VM is started. | Safety function must never depend on a rich OS at start-up | ASIL D (illustrative) | `REQ-HPC-SAF-002`, `REQ-HPC-PERF-002`, `SCN-HPC-NORM-001` | Boot trace and SIL test | `SCN-HPC-NORM-001` |
| ALG-HPC-002 | SWE.3 | Static partition assignment algorithm shall pin vCPUs, assign exclusive physical memory ranges, exclusive devices and SMMU/IOMPU contexts, and lock the configuration before VM launch. | Spatial FFI including DMA containment | ASIL D (illustrative) | `REQ-HPC-PERF-001`, `REQ-HPC-SAF-002`, `SCN-HPC-FFI-001` | Configuration audit and DMA fault injection | `SCN-HPC-FFI-001` |
| ALG-HPC-003 | SWE.3 | Temporal scheduling algorithm shall use cyclic time windows or budgeted priority scheduling with per-partition execution budgets, deadline monitoring and QM budget throttling on overload. | Temporal FFI under worst-case QM load | ASIL D (illustrative) | `REQ-HPC-PERF-001`, `REQ-HPC-PERF-003`, `SCN-HPC-FFI-001` | Worst-case response-time analysis and load test | `SCN-HPC-FFI-001`, `SCN-HPC-THM-001` |
| ALG-HPC-004 | SWE.1 / SWE.3 | Inter-partition channel validation shall check descriptor length, bounds, sequence counter, freshness and E2E CRC; stale, malformed or flooding messages shall be rejected and reported. | Exchange-of-information FFI and attack surface reduction | ASIL B-D (illustrative) | `REQ-HPC-IF-001`, `REQ-HPC-DIAG-003`, `SCN-HPC-FFI-001` | Negative test, fuzz test and interface inspection | `SCN-HPC-FFI-001`, `SCN-HPC-DIAG-001` |
| ALG-HPC-005 | SWE.3 | Health monitor state machine shall classify a fault, contain a QM-only fault by throttling or restarting that VM, escalate a safety-partition fault to the safety island and companion MCU, and never reset unrelated partitions. | Fault containment preserves availability of remaining partitions | ASIL D (illustrative) | `REQ-HPC-SAF-001`, `REQ-HPC-SAF-003`, `SCN-HPC-FAIL-001` | Fault injection on QM and safety partitions | `SCN-HPC-FAIL-001` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-HPC-001 | SYS.2 / SWE.3 | Fault detection to safe-state request via safety island and companion MCU shall be <= 50 ms (illustrative); isolated QM VM restart shall complete within 200 ms (illustrative). | Bounded fault reaction supports FTTI allocation | ASIL D (illustrative) / High | `REQ-HPC-SAF-001`, `REQ-HPC-PERF-001`, `SCN-HPC-FAIL-001` | Fault injection and timing measurement | `SCN-HPC-FAIL-001` |
| NFR-HPC-002 | SYS.2 | Boot to safety VM READY shall be <= 2000 ms (illustrative) and boot to QM VM READY <= 5000 ms (illustrative) after power-on reset; hypervisor TCB shall remain statically configured. | Deterministic start-up and auditable TCB | ASIL D / QM (illustrative) | `REQ-HPC-PERF-002`, `SCN-HPC-NORM-001` | Boot-time measurement and configuration review | `SCN-HPC-NORM-001` |
| NFR-HPC-003 | SWE.3 / SWE.4 | MPU/IOMPU configuration validation and health-monitor cycle WCET shall be <= 100 us (illustrative) with static RAM allocation only and no dynamic memory allocation. | Bounded execution and deterministic memory use | ASIL D (illustrative) | `REQ-HPC-PERF-001`, `REQ-HPC-PERF-003` | Static analysis, stack analysis and timing test | `SCN-HPC-FFI-001`, `SCN-HPC-FAIL-001` |
| NFR-HPC-004 | SYS.2 / SWE.1 | Under peak QM CPU, cache and memory-bandwidth contention and thermal throttling, safety partition deadlines shall be met with no missed execution window. | Shared-fabric interference is part of temporal FFI | ASIL D (illustrative) | `REQ-HPC-PERF-003`, `SCN-HPC-FFI-001`, `SCN-HPC-THM-001` | Stress test, interference measurement and analysis | `SCN-HPC-THM-001`, `SCN-HPC-FFI-001` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-HPC-001 | SYS.2 / SWE.2 | Inter-partition communication shall use explicitly declared bounded shared-memory windows or validated virtio/para-virtual devices with access control, sequence counters and E2E CRC; implicit sharing is prohibited. | Information-exchange FFI and least privilege | ASIL B-D (illustrative) | `REQ-HPC-IF-001`, `REQ-HPC-DIAG-003` | Interface control document audit and fuzz test | `SCN-HPC-FFI-001`, `SCN-HPC-DIAG-001` |
| IF-HPC-002 | SYS.2 / SWE.2 | The platform shall route TSN Ethernet VLANs, SOME/IP and DDS services, and UDS over DoIP (ISO 14229-1 / ISO 13400-2) to per-VM logical ECU addresses. | Service-oriented HPC and diagnostics access | QM / Security High | `REQ-HPC-IF-001`, `REQ-HPC-DIAG-002`, `SCN-HPC-DIAG-001` | Integration test and DoIP tester session | `SCN-HPC-DIAG-001`, `SCN-HPC-NET-001` |
| IF-HPC-003 | SYS.2 | Zone-link supervision shall detect Ethernet, CAN FD (ISO 11898) and LIN (ISO 17987) path loss via ZCU bridging and set a diagnostic event within an illustrative 100 ms timeout. | Degraded-mode detection on network loss | ASIL B (illustrative) | `REQ-HPC-IF-002`, `SCN-HPC-NET-001` | HIL bus fault injection | `SCN-HPC-NET-001` |
| IF-HPC-004 | SWE.1 / SWE.2 | The safety island shall expose an independent watchdog and error-pin interface to the companion safety MCU; the safe-state request path shall not traverse a QM VM or a shared-device back-end. | Independent fail-safe path on SoC failure | ASIL D (illustrative) | `REQ-HPC-SAF-003`, `REQ-HPC-IF-003`, `SCN-HPC-FAIL-001` | Bench fault injection and schematic review | `SCN-HPC-FAIL-001` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-HPC-001 | SYS.1 | Safety Goal: no cascading failure from a QM or lower-ASIL partition shall violate the safety requirements of an ASIL D safety function hosted on the shared HPC SoC (ASIL D illustrative pending HARA). | Mixed-criticality safety goal derived from item HARA | ASIL D (illustrative) / FTTI <= 50 ms (illustrative) | `REQ-HPC-SAF-002`, `StR-CHASSIS-SAFE-001` | Item safety analysis and FFI verification | `SCN-HPC-FFI-001`, `SCN-HPC-FAIL-001` |
| SF-HPC-002 | SYS.2 | TSR: stage-2 MMU plus MPU/IOMPU and SMMU, pinned cores, cyclic time windows and deadline monitors shall address all three ISO 26262-6 Annex D interference channels (memory, timing and execution, exchange of information). | ASIL D decomposition to system architecture | ASIL D (illustrative) / FTTI <= 50 ms (illustrative) | `REQ-HPC-SAF-002`, `REQ-HPC-PERF-001`, `REQ-HPC-SAF-003` | Register/map audit and fault injection | `SCN-HPC-FFI-001`, `SCN-HPC-FAIL-001` |
| SF-HPC-003 | SWE.1 | SSR: the platform software shall verify launch-time memory-map integrity, apply E2E protection on every inter-partition channel, and report isolation violations to Dem with frozen context. | Software safety requirements from TSR | ASIL D and ASIL B (illustrative) | `REQ-HPC-SAF-001`, `REQ-HPC-DIAG-001`, `REQ-HPC-DIAG-003` | SIL test and negative-channel test | `SCN-HPC-FFI-001`, `SCN-HPC-DIAG-001` |
| SF-HPC-004 | SWE.3 | The MPU/IOMPU configuration module shall store dual-inverted enable words and read back locked region descriptors before VM launch; the health monitor shall supervise deadlines and escalate faults. | Detection of configuration corruption and deadline violation | ASIL D (illustrative) | `REQ-HPC-SAF-003`, `REQ-HPC-DIAG-003`, `SCN-HPC-FAIL-001` | Unit test and fault injection | `SCN-HPC-FAIL-001`, `SCN-HPC-FFI-001` |
| SF-HPC-005 | SWE.4 | Code-level safety guards shall use bounds-checked static region tables, dual-inverted enable storage, explicit initialisation and Dem reporting on mismatch, and shall transition to the defined safe state on unrecoverable fault. | MISRA C:2025 / CERT C defensive implementation | ASIL D (illustrative) | `REQ-HPC-SAF-001`, `REQ-HPC-SAF-003` | MISRA static analysis and unit test | `SCN-HPC-FAIL-001` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-HPC-001 | HWE.1 | The SoC shall provide stage-2 MMU translation, SMMU/IOMMU DMA containment, MPU regions on real-time cores, a hardware resource firewall and per-domain reset capability. | Hardware backing is required for ASIL D partitioning and DMA containment | ASIL D (illustrative) | `REQ-HPC-SAF-002`; TI TDA4VM select part numbers distinguish MCU-domain ASIL D/SIL3 from main-domain ASIL B/SIL2 (vendor claim, accessed 2026-12-25) | Datasheet review and DMA containment bench test | `SCN-HPC-FFI-001` |
| HWE-HPC-002 | HWE.1 / HWE.2 | The safety island shall provide dual-core lockstep real-time cores, dedicated SRAM, independent timers and an error pin to a companion safety MCU for watchdog service and safe-state signalling. | Independent supervision of the application SoC | ASIL D (illustrative) | `REQ-HPC-SAF-003`, `REQ-HPC-IF-003`, `SCN-HPC-FAIL-001` | Hardware fault injection and watchdog test | `SCN-HPC-FAIL-001` |
| HWE-HPC-003 | HWE.2 | An HSM root of trust shall provide immutable boot ROM, secure key storage, crypto acceleration and debug-access control for verified boot and secure firmware update. | Security and boot-integrity anchor | Security / High | `REQ-HPC-SEC-001`, `REQ-HPC-SEC-003` | Boot-chain test and debug-lock test | `SCN-HPC-SEC-001`, `SCN-HPC-NORM-001` |
| HWE-HPC-004 | HWE.3 | Power and memory hardware shall provide ECC on external DRAM, supply/voltage and temperature monitoring, redundant supply path and a defined brownout reaction that protects storage and update metadata. | Thermal and power faults change timing and integrity | ASIL D (illustrative) | `REQ-HPC-PWR-002`, `REQ-HPC-THM-001`, `REQ-HPC-ENV-002` | Bench power dip and thermal test | `SCN-HPC-PWR-002`, `SCN-HPC-THM-001` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-HPC-001 | SYS.1 | The vehicle-level HPC item shall host QM through ASIL D software with demonstrable FFI and an independent safe-state path; final ASIL values come from the item HARA and are illustrative here. | Vehicle safety goal allocation to the HPC item | ASIL D (illustrative) | `REQ-HPC-SAF-002`, `StR-CHASSIS-SAFE-001` | Item safety case and hazard analysis | `SCN-HPC-NORM-001`, `SCN-HPC-FFI-001` |
| SYS1-HPC-002 | SYS.1 | Safety-relevant partition services shall remain available during QM workload peaks, shared-fabric contention and thermal throttling, with degraded behaviour explicitly defined. | Availability is part of the vehicle-level safety concept | ASIL D (illustrative) | `REQ-HPC-PERF-001`, `REQ-HPC-PERF-003` | Vehicle and HIL stress test | `SCN-HPC-THM-001`, `SCN-HPC-FFI-001` |
| SYS2-HPC-001 | SYS.2 | System architecture shall allocate a Type 1 hypervisor on application cores, a safety RTOS or AUTOSAR Classic on the safety island, a QM Linux/Android Automotive guest, and a companion safety MCU for reset and safe-state control. | Small TCB and independent safety element | ASIL D / QM (illustrative) | `REQ-HPC-FUNC-002`, `REQ-HPC-SAF-003`, `SCN-HPC-NORM-001` | Architecture inspection and boot test | `SCN-HPC-NORM-001`, `SCN-HPC-FAIL-001` |
| SYS2-HPC-002 | SYS.3 | Hardware/software allocation shall fix pinned cores, physical RAM carveouts, SMMU contexts, TSN VLAN priorities, interrupt routes and error-pin routing in a version-controlled configuration baseline. | Configuration drift invalidates FFI evidence | ASIL D (illustrative) | `REQ-HPC-PERF-001`, `REQ-HPC-IF-001`, `REQ-HPC-IF-002` | Configuration audit and timing test | `SCN-HPC-FFI-001`, `SCN-HPC-NET-001` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-HPC-001 | SWE.1 | Software shall verify hypervisor and VM image integrity before launch, lock the memory map and report a Dem event plus fail-safe request on mismatch. | Secure and safe partition launch | ASIL D (illustrative) | `REQ-HPC-SEC-001`, `REQ-HPC-DIAG-003` | SIL test and boot tamper test | `SCN-HPC-NORM-001`, `SCN-HPC-SEC-001` |
| SWE2-HPC-001 | SWE.2 | Software architecture shall place AUTOSAR Classic MCAL/OS/RTE on the safety island, a safety guest with QNX OS for Safety or AUTOSAR Adaptive functional clusters (EM, SM, PHM, Diag, UCM, ara::com), and Linux/Android Automotive in the QM guest under the hypervisor. | Standardised layers with clear criticality boundaries | ASIL D / B / QM (illustrative) | `REQ-HPC-FUNC-001`, `REQ-HPC-FUNC-002`, `SCN-HPC-NORM-001` | Architecture review and integration test | `SCN-HPC-NORM-001` |
| SWE2-HPC-002 | SWE.2 | The safety VM and safety island shall not depend on a QM VM, Service VM or shared-device back-end for any critical output; all inter-partition channels shall be bounded and consumer-validated. | Prevents undeclared dependency on QM software | ASIL D (illustrative) | `REQ-HPC-SAF-002`, `REQ-HPC-IF-001`, `SCN-HPC-FFI-001` | Dependency analysis and QM fault injection | `SCN-HPC-FFI-001`, `SCN-HPC-FAIL-001` |
| SWE3-HPC-001 | SWE.3 | `HpcPartitionMgr` and `HpcHealthMonitor` runnables shall validate MPU/IOMPU descriptor tables and dual-inverted enable words, supervise deadlines and return defined error codes to the health state machine. | Detailed design for memory protection and monitoring | ASIL D (illustrative) | `REQ-HPC-SAF-003`, `REQ-HPC-DIAG-003`, `SCN-HPC-FAIL-001` | Unit test and design inspection | `SCN-HPC-FAIL-001`, `SCN-HPC-FFI-001` |
| SWE4-HPC-001 | SWE.4 | Code shall use static const configuration tables, bounded loops, explicit initialisation, dual-inverted safety storage, bounds checks and Dem guards, with no dynamic allocation, in compliance with MISRA C:2025 and CERT C. | Deterministic, analysable safety-related implementation | ASIL D (illustrative) | `REQ-HPC-SAF-001`, `REQ-HPC-SAF-003` | Static analysis and unit test | `SCN-HPC-FAIL-001` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-HPC-001 | SYS.2 / SWE.1 | The boot chain (ROM -> HSM -> first/second-stage bootloader -> hypervisor -> guests) shall verify the signature of each stage before execution and enter a defined recovery or fail-safe state on failure. | R155 and ISO/SAE 21434 boot integrity | Security / High | `REQ-HPC-SEC-001`, `SCN-HPC-NORM-001` | Boot-chain tamper test | `SCN-HPC-SEC-001`, `SCN-HPC-NORM-001` |
| SEC-HPC-002 | SWE.1 / SWE.2 | Guests shall receive least-privilege device assignment enforced by SMMU; debug ports shall be locked in production; UDS over DoIP and SecurityAccess 0x29 (ISO 14229-1) shall gate privileged diagnostics. | Hypervisor and diagnostic attack surface | Security / High | `REQ-HPC-SEC-003`, `REQ-HPC-DIAG-002` | Penetration test and configuration audit | `SCN-HPC-SEC-001`, `SCN-HPC-DIAG-001` |
| SEC-HPC-003 | SYS.2 / SWE.1 | OTA packages shall be signed, integrity-checked and rollback-protected via UCM/V-UCM with A/B slots, activated only at standstill, with software inventory and RXSWIN reporting. | UNECE R156 and ISO 24089 update integrity | Security / High | `REQ-HPC-SEC-002`, `REQ-HPC-UPD-001`, `REQ-HPC-UPD-002`, `REQ-HPC-UPD-003` | Update campaign test including rollback | `SCN-HPC-UPD-001`, `SCN-HPC-SEC-001` |
| SEC-HPC-004 | SWE.2 / SWE.3 | Rejected inter-partition traffic, hypervisor traps, debug attempts and Ethernet anomalies shall be logged and reported to the companion MCU or persistent store for incident analysis. | Detection and monitoring under CSMS | Security / High | `REQ-HPC-DIAG-001`, `REQ-HPC-IF-001`, `SCN-HPC-SEC-001` | Log verification and IDS fault test | `SCN-HPC-SEC-001`, `SCN-HPC-FFI-001` |

## Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-PLAT-HPC-001 | Record | Chain record for vehicle-to-stack functional and algorithmic decomposition | `REQ-HPC-FUNC-001`, `REQ-HPC-FUNC-002` | Requirements review and integration test |
| SYS.1 | SYS1-HPC-001 | Vehicle HPC hosts service discovery, state management and mixed-criticality functions with FFI and an independent safe-state path | `REQ-HPC-FUNC-002`, `StR-CHASSIS-SAFE-001` | Item safety case and vehicle test |
| SYS.2 | SYS2-HPC-001 | Allocate Type 1 hypervisor, safety VM, QM VM, safety island and companion MCU with static partition ownership | `REQ-HPC-FUNC-001`, `REQ-HPC-FUNC-002`, `SCN-HPC-NORM-001` | Architecture review and boot test |
| SWE.1 | SWE1-HPC-001 | Verify image integrity and lock memory map before partition launch; reject mismatch with Dem event | `REQ-HPC-SEC-001`, `REQ-HPC-DIAG-003` | SIL test and tamper test |
| SWE.3 | ALG-HPC-003 | Static vCPU pinning, cyclic time windows, execution budgets, deadline monitor and QM throttling; bounded E2E-checked channels | `REQ-HPC-PERF-001`, `SCN-HPC-FFI-001` | WCET analysis, load and fault-injection test |
| SWE.4 | SWE4-HPC-001 | Static const region tables, bounded loops, dual-inverted enable words and Dem guards in MISRA C:2025 | `REQ-HPC-SAF-001`, `REQ-HPC-SAF-003` | Static analysis and unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CH-PLAT-HPC-003 | Record | Chain record for ISO 26262 safety goal to code guard decomposition | `REQ-HPC-SAF-001`, `REQ-HPC-SAF-002` | HARA / FFI / fault-injection review |
| SYS.1 | SF-HPC-001 | Safety Goal: no cascading QM/lower-ASIL failure violates ASIL D safety function on shared SoC | ASIL D (illustrative) / FTTI <= 50 ms (illustrative) | `REQ-HPC-SAF-002`, `StR-CHASSIS-SAFE-001` | Item safety analysis and FFI verification |
| SYS.2 | SF-HPC-002 | TSR: stage-2 MMU/MPU/SMMU isolation, pinned cores, time windows, deadline monitors covering Annex D memory, timing and information channels | ASIL D (illustrative) / FTTI <= 50 ms (illustrative) | `REQ-HPC-SAF-002`, `REQ-HPC-PERF-001`, `REQ-HPC-SAF-003` | Register/map audit and fault injection |
| SWE.1 | SF-HPC-003 | SSR: launch-time map verification, E2E protection on inter-partition channels, Dem reporting and fail-safe request | ASIL D / B (illustrative) | `REQ-HPC-SAF-001`, `REQ-HPC-DIAG-001`, `REQ-HPC-DIAG-003` | SIL test and negative test |
| SWE.3 | SF-HPC-004 | Module mechanism: dual-inverted MPU/IOMPU config mirror with readback before VM launch; health monitor deadline supervision and fault escalation | ASIL D (illustrative) | `REQ-HPC-SAF-003`, `REQ-HPC-DIAG-003`, `SCN-HPC-FAIL-001` | Unit test and fault injection |
| SWE.4 | SF-HPC-005 | Code guard: bounds-checked static descriptor table, no malloc, dual-inverted enable, Dem event on mismatch and safe-state transition | ASIL D (illustrative) | `REQ-HPC-SAF-001`, `REQ-HPC-SAF-003` | MISRA C:2025 static analysis and unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-PLAT-HPC-008 | Record | Chain record for timing, resource and interface decomposition | `REQ-HPC-PERF-001`, `REQ-HPC-IF-001` | Timing analysis and interface review |
| SYS.1 | SYS1-HPC-002 | Safety partition service availability under QM peak load and thermal throttling | `REQ-HPC-PERF-001`, `REQ-HPC-PERF-003` | Vehicle and HIL stress test |
| SYS.2 | NFR-HPC-002 | Boot to safety READY <= 2000 ms (illustrative); boot to QM READY <= 5000 ms (illustrative); TSN VLAN and DoIP routing configured | `REQ-HPC-PERF-002`, `REQ-HPC-DIAG-002`, `SCN-HPC-NORM-001` | Boot measurement and DoIP integration test |
| SWE.1 | IF-HPC-003 | Zone-link supervision for Ethernet/CAN FD/LIN paths, E2E checks and diagnostic event on timeout (illustrative 100 ms) | `REQ-HPC-IF-002`, `SCN-HPC-NET-001` | HIL bus fault injection |
| SWE.3 | NFR-HPC-003 | MPU/IOMPU validation and health monitor WCET <= 100 us (illustrative); static RAM only | `REQ-HPC-PERF-001`, `REQ-HPC-PERF-003` | Static/timing analysis and unit test |
| SWE.4 | IF-HPC-004 | Bounded loops over static descriptor table and independent error-pin fail-safe guard | `REQ-HPC-SAF-003`, `REQ-HPC-IF-003` | Static analysis and bench fault injection |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CH-PLAT-HPC-002 | Record | Chain record for domain, regulation and hardware allocation | `REQ-HPC-SAF-002`, `REQ-HPC-SEC-001` | Architecture and hardware review |
| DOM | DOM-HPC-001 | Consolidate QM through ASIL D with documented FFI and R155/R156 evidence inputs | `REQ-HPC-SAF-002`, `REQ-HPC-SEC-001` | Safety case and compliance audit |
| SYS.1 | SYS1-HPC-001 | Vehicle-level safety goal allocation; ASIL pending item HARA | `REQ-HPC-SAF-002`, `StR-CHASSIS-SAFE-001` | Hazard analysis and item review |
| SYS.2 | SYS2-HPC-002 | Pinned cores, RAM carveouts, SMMU contexts, VLAN priorities and error-pin routing baseline | `REQ-HPC-PERF-001`, `REQ-HPC-IF-001`, `REQ-HPC-IF-002` | Configuration audit and timing test |
| HWE.1 | HWE-HPC-001 | Stage-2 MMU, SMMU/IOMMU, MPU, resource firewall and per-domain reset; TI TDA4VM select-part ASIL D MCU / ASIL B main split is a vendor claim | `REQ-HPC-SAF-002`; [TI TDA4VM](https://www.ti.com/product/TDA4VM) accessed 2026-12-25 | Datasheet review and DMA containment test |
| HWE.2 | HWE-HPC-002 | Lockstep safety island with dedicated SRAM, timers and error pin to companion MCU; HSM root of trust | `REQ-HPC-SAF-003`, `REQ-HPC-SEC-001`, `REQ-HPC-IF-003` | Hardware fault injection and boot-chain test |
| HWE.3 | HWE-HPC-004 | ECC DRAM, power/thermal supervision, brownout and cooling monitoring protecting safety partitions and update metadata | `REQ-HPC-PWR-002`, `REQ-HPC-THM-001`, `REQ-HPC-ENV-002` | Bench power/thermal test |

## Vehicle-to-Stack Context Diagram

Chain record `CH-PLAT-HPC-001` traces `DOM-HPC-001..004` and `SYS1-HPC-001..002` through vehicle intent to SWE.4 code-level guards.

```mermaid
flowchart TD
    VEH["Vehicle / Driver / OEM cloud"] --> DOM["Domain intent<br/>QM to ASIL D consolidation and R155 R156"]
    DOM --> ECU["Central HPC ECU<br/>SoC, safety island, HSM, companion MCU"]
    ECU --> HWE["HW isolation<br/>stage-2 MMU, SMMU IOMPU, MPU, lockstep, error pin"]
    HWE --> HYP["Type 1 hypervisor<br/>spatial and temporal partitioning"]
    HYP --> VM["Guest OS and SWC<br/>safety VM and QM Android Linux VM"]
    VM --> MOD["Module<br/>PartitionMgr and HealthMonitor"]
    MOD --> CODE["SWE.4 guards<br/>static config, dual-inverted enable, Dem"]
```

## System Architecture Diagram

Chain record `CH-PLAT-HPC-002` traces `SYS2-HPC-001..002` and `HWE-HPC-001..004`. Partition ASIL labels are `(illustrative)` pending item HARA; the companion MCU and safety island provide the independent safe-state path for `SCN-HPC-FAIL-001`.

```mermaid
flowchart LR
    CLOUD["OEM cloud / OTA backend"] --> TEL["Connectivity module"]
    TEL --> SW["TSN Ethernet switch and gateway"]
    ZCU["Zone controllers<br/>CAN FD and LIN edge I O"] --> SW
    subgraph HPC["Central HPC unit"]
        HSM["HSM root of trust<br/>secure boot and keys"]
        subgraph APP["Application SoC"]
            HYP["Type 1 hypervisor<br/>stage-2 MMU, SMMU, scheduler"]
            subgraph PD["ASIL D partition - illustrative"]
                SVM["Safety VM<br/>QNX OS for Safety or AUTOSAR Classic"]
            end
            subgraph PB["ASIL B C partition - illustrative"]
                ADASVM["ADAS and cluster VM<br/>AUTOSAR Adaptive"]
            end
            subgraph PQ["QM partition"]
                QMVM["Linux or Android Automotive VM"]
            end
        end
        SI["Safety island<br/>lockstep R52, AUTOSAR Classic"]
        HSM --> HYP
        HYP --> SVM
        HYP --> ADASVM
        HYP --> QMVM
        SI --> HYP
    end
    SW --> QMVM
    SW --> ADASVM
    SW --> SI
    SVM -->|"dedicated device path"| SAFE["Companion safety MCU<br/>error pin, reset, safe state"]
    SI -->|"watchdog and error pin"| SAFE
    SAFE -->|"safe-state request"| ZCU
```

## Functional and Algorithmic Flow Diagram

Chain record `CH-PLAT-HPC-003` traces `ALG-HPC-001..005`, `SF-HPC-002..004`, `SWE1-HPC-001` and `SCN-HPC-FFI-001`. Decision gates cover secure boot, memory-protection lock, safety-first launch, E2E validation and safe-state branching.

```mermaid
flowchart TD
    A["Boot ROM and HSM verify chain"] --> B{"Signature valid?"}
    B -->|"no"| SAFE["Fail-safe: hold reset, report Dem, MCU safe state"]
    B -->|"yes"| C["Hypervisor init: stage-2 MMU, SMMU, IRQ routing"]
    C --> D["Load static partition config"]
    D --> E{"MPU IOMPU and<br/>dual-inverted mirror match?"}
    E -->|"no"| SAFE
    E -->|"yes"| F["Launch safety VM first with pinned cores"]
    F --> G{"Safety VM READY<br/>within boot budget?"}
    G -->|"no"| SAFE
    G -->|"yes"| H["Launch ASIL B C and QM VMs<br/>with time windows and budgets"]
    H --> I["Runtime: schedule windows, validate channel E2E"]
    I --> J{"Fault: trap, deadline miss<br/>or bad E2E?"}
    J -->|"QM only"| K["Contain: throttle or restart QM VM<br/>log Dem event"]
    J -->|"safety partition"| SAFE
    K --> I
```

## Interaction Sequence Diagram

Chain record `CH-PLAT-HPC-004` traces `IF-HPC-001`, `IF-HPC-004`, `ALG-HPC-005`, `SF-HPC-002`, `SEC-HPC-004`, `SCN-HPC-FAIL-001` and `SCN-HPC-FFI-001`. The sequence shows QM VM fault/restart isolation and separate escalation to the companion safety MCU on a safety-partition deadline miss.

```mermaid
sequenceDiagram
    participant HW as SoC hardware and HSM
    participant HYP as Type 1 hypervisor
    participant SVM as Safety VM ASIL D
    participant QVM as QM VM Linux or AAOS
    participant SI as Safety island
    participant MCU as Companion safety MCU
    participant DEM as Dem and Diag
    HW->>HYP: Verified boot chain and locked memory map
    HYP->>SVM: Start pre-launched safety VM with dedicated CPU and RAM
    SVM-->>HYP: Safety READY
    HYP->>QVM: Start QM VM after safety READY
    QVM->>HYP: Bounded message and notification
    HYP->>SVM: Deliver within time window
    SVM->>SVM: Validate length, counter and E2E CRC
    Note over QVM,HYP: Fault injection - QM VM stage-2 trap and notification storm
    QVM->>HYP: MMU fault and notification flood
    HYP->>HYP: Throttle interrupts, isolate and restart QM VM
    HYP-->>DEM: Report isolation event and DTC illustrative
    HYP-->>SVM: Safety VM continues unaffected
    SVM->>SI: Health heartbeat
    SI->>MCU: Watchdog service and error pin status
    Note over HYP,MCU: Fault injection - safety partition deadline miss
    HYP-->>SI: Safety deadline violation
    SI->>MCU: Request safe-state transition
    MCU-->>DEM: Log safe-state event
```

## SWC and Software Architecture Diagram

Chain record `CH-PLAT-HPC-005` traces `SWE2-HPC-001`, `SWE2-HPC-002` and `SWE3-HPC-001`. AUTOSAR Classic (safety island/safety VM), AUTOSAR Adaptive (POSIX safety VM) and QM Android/Linux are separated by the hypervisor with explicitly bounded channels.

```mermaid
flowchart TD
    subgraph SAFEVM["Safety VM - ASIL D to ASIL B illustrative"]
        SSWC["SWC: SafetySupervision and Cluster"]
        SRTE["AUTOSAR Classic RTE and OS-Applications"]
        SBSW["Classic BSW: Dem, Dcm, WdgIf, E2E"]
        SMAL["MCAL and safety VM device drivers"]
        SSWC --> SRTE --> SBSW --> SMAL
    end
    subgraph APVM["AUTOSAR Adaptive VM - ASIL B illustrative"]
        ASWC["Adaptive Applications ara::com"]
        AEM["EM, SM, PHM, Diag, UCM"]
        APOS["POSIX PSE51 OS: QNX OS for Safety"]
        ASWC --> AEM --> APOS
    end
    subgraph QMV["QM VM - QM"]
        AAOS["Android Automotive or Linux IVI apps"]
        VHAL["Vehicle HAL or SOME/IP service stack"]
        AAOS --> VHAL
    end
    HYP["Type 1 hypervisor: vCPU scheduling, stage-2 MMU, SMMU, virtual devices"]
    CHAN["Bounded shared memory and virtio channel with E2E CRC"]
    SI["Safety island: AUTOSAR Classic PartitionMgr and HealthMonitor"]
    SRTE --> CHAN
    AEM --> CHAN
    CHAN --> VHAL
    SMAL --> HYP
    APOS --> HYP
    VHAL --> HYP
    SI --> HYP
```

## State Flow and State Machine

Chain record `CH-PLAT-HPC-006` traces `ALG-HPC-001`, `ALG-HPC-005`, `NFR-HPC-001..002` and `SCN-HPC-NORM-001`, `SCN-HPC-FAIL-001`, `SCN-HPC-FFI-001`. All transition thresholds are `(illustrative)`.

```mermaid
stateDiagram-v2
    [*] --> HW_RESET
    HW_RESET --> BOOT_VERIFY: HSM immutable ROM starts
    BOOT_VERIFY --> FAIL_SAFE: signature or config mismatch
    BOOT_VERIFY --> HYPER_INIT: verified chain
    HYPER_INIT --> SAFETY_BOOT: lock MMU SMMU and memory map
    SAFETY_BOOT --> FAIL_SAFE: safety VM not READY within budget
    SAFETY_BOOT --> SAFETY_READY: safety VM READY
    SAFETY_READY --> QM_LAUNCH: start ASIL B C and QM VMs
    QM_LAUNCH --> NOMINAL: all partitions within budgets
    NOMINAL --> QM_CONTAINED: QM trap or overload detected
    QM_CONTAINED --> NOMINAL: QM VM restarted and budgets restored
    QM_CONTAINED --> DEGRADED: repeated QM fault or thermal limit
    NOMINAL --> DEGRADED: zone link loss or sensor degradation
    DEGRADED --> NOMINAL: fault cleared and verification passed
    DEGRADED --> FAIL_SAFE: safety deadline miss or island fault
    NOMINAL --> FAIL_SAFE: safety partition fault
    FAIL_SAFE --> HW_RESET: reset and verified rollback or restart
```

## Module Design and Code-Level Design

Chain record `CH-PLAT-HPC-007` traces `SWE3-HPC-001`, `SWE4-HPC-001`, `SF-HPC-004` and `SF-HPC-005`.

**SWE.3 module contract (illustrative):**
- Modules: `HpcPartitionMgr` (launch-time MPU/IOMPU configuration and readback) and `HpcHealthMonitor` (runtime deadline supervision and fault escalation).
- Runnable / task: `Hpc_HealthMonitor_Main`, 10 ms cyclic on the safety-island AUTOSAR Classic OS core (illustrative), WCET <= 100 us, static RAM <= 4 KB (illustrative).
- Ports: `Rte_Read_Hpc_PartitionStatus`, `Rte_Read_Hpc_ChannelE2EState`, `Rte_Write_Hpc_SafeStateRequest`, `Com_Receive_SafetyHeartbeat`, `Dem_SetEventStatus`, `WdgIf_SetTriggerCondition`, `Hpc_RequestCompanionMcSafeState`.
- Internal data structures: `Hpc_MpuRegionType {uint32 base, size, access}`, `s_RegionTable[HPC_MPU_REGION_MAX]` (static const), dual-inverted safety words `s_u32_Enable` (`HPC_ENABLE_MAGIC`) and `s_u32_EnableInv` (`HPC_ENABLE_INVERSE`), bounded fault counter `s_u32_MissedDeadlines`.
- Error handling and return codes: `HPC_OK`, `HPC_E_NULL_PTR`, `HPC_E_RANGE`, `HPC_E_CFG_MISMATCH`, `HPC_E_TIMEOUT`; any non-OK status reports a Dem event (DTC numbers illustrative) and requests the companion MCU safe state.

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative):**

```c
/* Static allocation only; no malloc; MPU IOMPU config and health monitor guards */
#include <stdint.h>
#include <stddef.h>
#include "Dem.h"

#define HPC_MPU_REGION_MAX   8U
#define HPC_ENABLE_MAGIC     0xA5A5A5A5UL
#define HPC_ENABLE_INVERSE   0x5A5A5A5AUL
#define HPC_DEADLINE_TICKS   50UL       /* illustrative */
#define HPC_E_OK             0U
#define HPC_E_RANGE          1U
#define HPC_E_CFG_MISMATCH   2U

typedef struct
{
    uint32_t u32_Base;
    uint32_t u32_Size;
    uint32_t u32_Access;
} Hpc_MpuRegionType;

/* Base and size values are illustrative placeholders for the SoC memory map */
static const Hpc_MpuRegionType s_RegionTable[HPC_MPU_REGION_MAX] =
{
    { 0x80000000UL, 0x00040000UL, 0x03UL },
    { 0x90000000UL, 0x00010000UL, 0x01UL },
    { 0x0UL, 0x0UL, 0x0UL },
    { 0x0UL, 0x0UL, 0x0UL },
    { 0x0UL, 0x0UL, 0x0UL },
    { 0x0UL, 0x0UL, 0x0UL },
    { 0x0UL, 0x0UL, 0x0UL },
    { 0x0UL, 0x0UL, 0x0UL }
};

static uint32_t s_u32_Enable = 0UL;
static uint32_t s_u32_EnableInv = ~0UL;
static uint32_t s_u32_MissedDeadlines = 0UL;

static uint8_t Hpc_ValidateAndLockMpu(const Hpc_MpuRegionType * const p_Region,
                                      uint8_t u8_Count,
                                      uint32_t * const pu32_Enable,
                                      uint32_t * const pu32_EnableInv)
{
    uint8_t u8_Idx;
    uint8_t u8_Ret = HPC_E_CFG_MISMATCH;

    if ((p_Region != NULL) && (pu32_Enable != NULL) && (pu32_EnableInv != NULL) &&
        (u8_Count <= HPC_MPU_REGION_MAX))
    {
        u8_Ret = HPC_E_OK;
        for (u8_Idx = 0U; u8_Idx < u8_Count; ++u8_Idx)
        {
            if ((p_Region[u8_Idx].u32_Size == 0UL) ||
                ((p_Region[u8_Idx].u32_Base & 0x00000003UL) != 0UL))
            {
                u8_Ret = HPC_E_RANGE;
                break;
            }
        }
        if (u8_Ret == HPC_E_OK)
        {
            (void)Hpc_MpuWriteRegisters(p_Region, u8_Count);
            *pu32_Enable = HPC_ENABLE_MAGIC;
            *pu32_EnableInv = HPC_ENABLE_INVERSE;
        }
    }
    return u8_Ret;
}

void Hpc_HealthMonitor_Main(void)
{
    uint8_t u8_Status;

    u8_Status = Hpc_ValidateAndLockMpu(&s_RegionTable[0], HPC_MPU_REGION_MAX,
                                       &s_u32_Enable, &s_u32_EnableInv);
    if ((s_u32_Enable != HPC_ENABLE_MAGIC) ||
        (s_u32_EnableInv != HPC_ENABLE_INVERSE) ||
        (u8_Status != HPC_E_OK))
    {
        (void)Dem_SetEventStatus(DEM_HPC_MPU_CFG_FAILED,
                                 DEM_EVENT_STATUS_FAILED); /* DTC illustrative */
        (void)Hpc_RequestCompanionMcSafeState();
    }
    else if (Hpc_GetPartitionDeadlineTicks() > HPC_DEADLINE_TICKS)
    {
        s_u32_MissedDeadlines++;
        (void)Dem_SetEventStatus(DEM_HPC_PARTITION_TIMEOUT,
                                 DEM_EVENT_STATUS_FAILED); /* DTC illustrative */
        if (s_u32_MissedDeadlines >= 2UL)
        {
            (void)Hpc_RestartQmPartitionOnly();
            s_u32_MissedDeadlines = 0UL;
        }
    }
    else
    {
        s_u32_MissedDeadlines = 0UL;
        (void)Dem_SetEventStatus(DEM_HPC_MPU_CFG_FAILED,
                                 DEM_EVENT_STATUS_PASSED);
    }
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ISO 26262-6:2018 Clause 7 requires software partitioning, with ASIL D partitioning backed by dedicated hardware such as an MPU or equivalent means, and effectiveness shown during integration and verification | [ISO 26262-6:2018](https://www.iso.org/standard/68388.html); [iso26262.academy FFI guide](https://iso26262.academy/blog/freedom-from-interference-qm-code-shares-an-ecu-with-asil-d) | Standard (clause text via secondary guide; standard paywalled) |
| ISO 26262-6:2018 Annex D groups interference into memory, timing and execution, and exchange of information; Annex D is informative | [ANSI Webstore TOC preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-6-2018.pdf); [iso26262.academy FFI concept](https://iso26262.academy/features/concepts/freedom-from-interference) | Standard / Verified |
| ISO 26262-9:2018 Clause 6 lets a QM element remain QM only with evidence it cannot violate higher-ASIL requirements, otherwise it inherits the highest ASIL shared | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html); [iso26262.academy FFI blog](https://iso26262.academy/blog/freedom-from-interference-qm-code-shares-an-ecu-with-asil-d) | Standard / Verified (secondary guide) |
| ISO 26262-8:2018 covers requirements management, verification, confirmation, documentation and change/configuration control supporting bidirectional traceability; ASPICE 4.1 maps SYS.1-SYS.5 and SWE.1-SWE.6 | [ISO 26262 series overview](https://www.iso.org/publication/PUB200262.html); [ASPICE 4.1](https://www.automotivespice.com/) | Standard (catalogue/overview scope; clause text paywalled) |
| TI TDA4VM distinguishes MCU-domain ASIL D / IEC 61508 SIL 3 from main-domain ASIL B / SIL 2 on select part numbers; does not generalise to all SoCs | [TI TDA4VM product page](https://www.ti.com/product/TDA4VM), accessed 2026-12-25; [REALITY_CHECK_REPORT.md](../../../docs/reality-check/REALITY_CHECK_REPORT.md) SRC-055 | Vendor claim |
| QNX product page states ASIL D / IEC 61508 SIL 3, while a 2026 press release claims SIL 4; both are vendor statements with undisclosed certificate scope and must be checked against the exact certificate | [QNX OS and OS for Safety](https://qnx.software/en/software/products-and-solutions/qnx-os-and-os-for-safety); [QNX Hypervisor 8.0 press release](https://qnx.software/en/press-release/2026/qnx-hypervisor-8-0-for-safety-powers-the-industry-shift-toward-physical-ai-through-deterministic-safety-certified-virtualization); [REALITY_CHECK_REPORT.md](../../../docs/reality-check/REALITY_CHECK_REPORT.md) section 4.1, SRC-049..051 | Vendor claim - discrepancy flagged; treat as unverified until certificate is inspected |
| QNX Hypervisor for Safety 8.0 is pre-certified to ISO 26262 ASIL D, IEC 61508 SIL 3 and IEC 62304 Class C, with SMMU manager service; this is an SEooC product claim, not a vehicle-item certificate | [QNX Hypervisor and Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety); [OS and hypervisor README](../os-and-hypervisor/README.md) section 7 | Vendor claim / Verified as published claim only |
| Hypervisor software isolation alone does not guarantee full FFI; hardware measures (stage-2 MMU, SMMU, resource domains, QoS) plus safety island are needed and the OEM must build the system-level FFI argument | [Renesas 3 nm multi-domain SoC release](https://www.renesas.com/en/about/newsroom/renesas-unveils-industry-s-first-automotive-multi-domain-soc-built-3-nm-process-technology); [Hypervisors and mixed-criticality](../os-and-hypervisor/hypervisor-and-mixed-criticality.md) section 4 | Vendor position + Standard-aligned |
| ACRN received TUV SUD concept approval for IEC 61508 SIL 3 suitability; it is not a completed product certificate | [Linux Foundation press release](https://www.linuxfoundation.org/press/press-release/the-acrn-open-source-hypervisor-for-iot-development-announces-acrn-v2-0-and-functional-safety-certification-concept-approval); [OS and hypervisor README](../os-and-hypervisor/README.md) | Concept approval only |
| ISO 21448:2022 SOTIF addresses absence of unreasonable risk from functional insufficiencies and is separate from ISO 26262 fault-based safety | [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25 | Standard |
| UNECE R155 / R156 are manufacturer CSMS / SUMS type-approval regulations; no OS or hypervisor product is "R155 certified" by itself | [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [REALITY_CHECK_REPORT.md](../../../docs/reality-check/REALITY_CHECK_REPORT.md) section 4.1 | Normative / Verified |
| FTTI <= 50 ms, boot budgets, WCET <= 100 us, memory-map addresses, DTC numbers and ASIL A-D partition allocation in this document | Engineering examples in this level chain; no OEM allocation cited | (illustrative) / (assumption) |

## References

1. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 - Standard (process reference model).
2. [ISO 26262:2018 series overview](https://www.iso.org/publication/PUB200262.html) - accessed 2026-12-25 - Standard.
3. [ISO 26262-1:2018 Vocabulary](https://www.iso.org/standard/68383.html) - accessed 2026-12-25 - Standard.
4. [ISO 26262-3:2018 Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25 - Standard.
5. [ISO 26262-6:2018 Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25 - Standard.
6. [ISO 26262-9:2018 ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) - accessed 2026-12-25 - Standard.
7. [ISO 21448:2022 Safety of the intended functionality](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 - Standard.
8. [ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 - Standard.
9. [ISO 24089 Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25 - Standard.
10. [ISO 14229-1 Road vehicles - Unified diagnostic services](https://www.iso.org/standard/87962.html) - accessed 2026-12-25 - Standard.
11. [ISO 13400-2 DoIP](https://www.iso.org/standard/13400-2) - accessed 2026-12-25 - Standard.
12. [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) and [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25 - Normative.
13. [iso26262.academy - Freedom from Interference concept](https://iso26262.academy/features/concepts/freedom-from-interference) and [FFI: When QM Code Shares an ECU with ASIL D](https://iso26262.academy/blog/freedom-from-interference-qm-code-shares-an-ecu-with-asil-d) - accessed 2026-12-25 - Verified secondary guide.
14. [ANSI Webstore - ISO 26262-6:2018 TOC preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-6-2018.pdf) - accessed 2026-12-25 - Verified preview.
15. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [AUTOSAR SWS OS R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_OS.pdf), [AUTOSAR AP OS Interface R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf) - accessed 2026-12-25 - Standard / Verified.
16. [QNX Hypervisor and Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety), [QNX OS and OS for Safety](https://qnx.software/en/software/products-and-solutions/qnx-os-and-os-for-safety), [QNX Hypervisor 8.0 press release](https://qnx.software/en/press-release/2026/qnx-hypervisor-8-0-for-safety-powers-the-industry-shift-toward-physical-ai-through-deterministic-safety-certified-virtualization) - accessed 2026-12-25 - Vendor claim (SIL 3 vs SIL 4 discrepancy flagged).
17. [TI TDA4VM automotive processor](https://www.ti.com/product/TDA4VM) - accessed 2026-12-25 - Vendor claim (select-part ASIL D MCU / ASIL B main).
18. [Renesas 3 nm multi-domain SoC](https://www.renesas.com/en/about/newsroom/renesas-unveils-industry-s-first-automotive-multi-domain-soc-built-3-nm-process-technology), [Renesas R-Car Gen 5 FFI blog](https://www.renesas.com/en/blogs/advance-development-centralized-car-compute-and-sdv-architectures-r-car-gen-5-soc) - accessed 2026-12-25 - Vendor claim / vendor position.
19. [OpenSynergy COQOS Virtual Platform](https://opensynergy.com/coqos-virtual-platform), [Green Hills INTEGRITY Multivisor](https://www.ghs.com/products/rtos/integrity_virtualization.html), [Project ACRN introduction](https://projectacrn.github.io/latest/introduction/), [Xen Embedded and Automotive](https://xenproject.org/projects/embedded-and-automotive/) - accessed 2026-12-25 - Vendor claim / project documentation.
20. [ZVEI New E/E Vehicle Architecture whitepaper](https://www.zvei.org/fileadmin/user_upload/Presse_und_Medien/Publikationen/2026/Juni/Whitepaper_Neue_E-E-Architektur/2026-06-23_Whitepaper_-_New_EE_Architecture.pdf) - accessed 2026-12-25 - Industry whitepaper.
21. Internal witnesses: [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Reality check report](../../../docs/reality-check/REALITY_CHECK_REPORT.md), [SOURCES.md](../../../docs/reality-check/SOURCES.md), [HPC README](README.md), [HPC software stack](hpc-software-stack.md), [OS and hypervisor README](../os-and-hypervisor/README.md), [Hypervisors and mixed-criticality](../os-and-hypervisor/hypervisor-and-mixed-criticality.md).

---
*Chain records `CH-PLAT-HPC-001..008` are additive level-chain records; all `REQ-HPC-*` and `SCN-HPC-*` anchors are existing illustrative placeholders from `book/03-platform/hpc/README.md` pending domain ID block allocation.*
