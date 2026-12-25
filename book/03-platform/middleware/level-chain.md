# Level Chain - Platform Middleware (Classic and Adaptive AUTOSAR)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA and project-specific architecture)  
**Owner:** Platform / Middleware architect  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Chain index:** `CH-PLAT-MW-001` (functional/service-discovery chain), `CH-PLAT-MW-002` (safety/FFI and health chain), `CH-PLAT-MW-003` (non-functional/interface chain), `CH-PLAT-MW-004` (hardware and domain chain, including diagnostics, update and coexistence)  
**Canonical anchors:** `REQ-MW-CP-*`, `REQ-MW-AP-*`, `REQ-MW-SEL-*`, `REQ-MW-SOA-*`, `REQ-MW-EHM-*`, `REQ-MW-COEX-*` (proposed handbook IDs local to `book/03-platform/middleware/`, not normative AUTOSAR requirement IDs)  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; ISO 14229-1; ISO 11898; ISO 17987; ISO 24089; MISRA C:2025; CERT C; AUTOSAR Classic/Adaptive)

## 1. Feature scope and assumptions

This level chain decomposes the vehicle middleware platform from OEM/domain intent down to module design and code-level constructs for Classic AUTOSAR on zonal/body MCU ECUs and Adaptive AUTOSAR on central high-performance compute (HPC) ECUs. It covers Classic vs Adaptive selection, SOME/IP and DDS service discovery, Execution/State/Health Management (EM/SM/PHM, with Classic EcuM/BswM/WdgM counterparts), UDS/DoIP/SOVD diagnostics and UCM/V-UCM update interfaces, and Classic+Adaptive coexistence in zonal E/E architectures. Operational states are boot/startup, normal service operation, degraded service availability, health-restart, update/verify, safe state and shutdown.

ASIL allocation is not fixed by the platform name; ASIL values, FTTI, service TTLs, task periods, watchdog windows, memory budgets and update durations in this document are `(illustrative)` or `(assumption)` pending project HARA, timing analysis and OEM architecture approval. Protocol constants explicitly drawn from AUTOSAR Foundation/Classic/Adaptive specifications (for example the 16-byte SOME/IP header, SOME/IP-SD Message ID `0xFFFF8100`, UDP port `30490`, 24-bit TTL in seconds and 0-1400 byte recommended UDP payload) are cited rather than illustrative.

Non-goals: this document is not an ISO 26262 safety case, not a UNECE R155/R156 type-approval claim, not a proof of freedom from interference (FFI) by isolation alone, and does not claim a single standardized OTA campaign manager spanning Classic UDS reprogramming and Adaptive UCM.

## 2. Requirement groups

> Table columns for every group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-MW-001 | DOM | The vehicle E/E domain shall allocate hard real-time zone I/O to statically configured Classic AUTOSAR ECUs and high-bandwidth, updateable service-oriented functions to Adaptive AUTOSAR HPCs, with coexistence in one vehicle. | Matches differing determinism, compute and update needs; OEM policy, not a standard mandate. | QM / High | REQ-MW-SEL-001, REQ-MW-COEX-001 | Architecture inspection | CH-PLAT-MW-001, CH-PLAT-MW-003 |
| DOM-MW-002 | DOM | Vehicle update and cybersecurity obligations (UNECE R155 CSMS, R156 SUMS, ISO 24089 software update engineering) shall be satisfied at OEM/vehicle level; no individual middleware ECU is certified by these regulations alone. | R155/R156 are manufacturer audit-based management-system approvals; ISO 24089 prescribes processes, not one technology. | QM / High | REQ-MW-EHM-030, REQ-MW-COEX-060 | Compliance audit / Inspection | CH-PLAT-MW-003 |
| DOM-MW-003 | DOM | Cross-domain policy: Classic zone signals shall be exposed to Adaptive consumers through a governed signal-to-service (S2S) boundary, and loss of the central HPC shall not terminate local zone control. | Zonal architecture requires graceful degradation and clear safety-data ownership. | QM / High | REQ-MW-COEX-001, REQ-MW-COEX-020 | Architecture review / HIL | CH-PLAT-MW-001, CH-PLAT-MW-003 |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-MW-001 | SWE.1 / SWE.3 | Classic shall execute statically mapped SWC runnables via the RTE on OS tasks, with EcuM startup/shutdown/sleep sequences and COM signal update plus E2E checking. | Deterministic signal-oriented baseline for zone control. | ASIL D (illustrative) / High | REQ-MW-CP-001, REQ-MW-CP-002, REQ-MW-CP-020 | SIL / HIL | CH-PLAT-MW-001 |
| ALG-MW-002 | SWE.1 / SWE.3 | Adaptive EM shall start first, transition MachineFG from Off to Startup, and start modelled processes; State Management shall arbitrate Function Group States and EM shall execute the requested transitions. | Standard Adaptive lifecycle; EM executes SM decisions rather than choosing applications. | ASIL B (illustrative) / High | REQ-MW-AP-001, REQ-MW-AP-002, REQ-MW-EHM-001, REQ-MW-EHM-002 | Integration test | CH-PLAT-MW-001, CH-PLAT-MW-002 |
| ALG-MW-003 | SWE.3 | SOME/IP-SD shall implement Initial Wait, Repetition, Main and Down phases; OfferService TTL shall be at least the cyclic offer delay; FindService shall be sent on missing offer and TTL 0 shall withdraw the offer. | Prevents false service availability and chattering at startup. | QM / High | REQ-MW-SOA-001, REQ-MW-SOA-010, REQ-MW-CP-050 | Protocol test / HIL | CH-PLAT-MW-001 |
| ALG-MW-004 | SWE.3 | DDS shall provide data-centric publish-subscribe with per-topic QoS (reliability, deadline, durability, history, partition) and DDS-IDL service mapping, with DDS-RPC for methods where selected. | Fits many-to-many data distribution and mixed AUTOSAR/non-AUTOSAR participants. | QM / Medium | REQ-MW-SOA-002, REQ-MW-SOA-011, REQ-MW-SEL-060 | Integration test | CH-PLAT-MW-001 |
| ALG-MW-005 | SWE.3 | PHM and WdgM shall evaluate Alive, Deadline and Logical supervision from fault-hypothesis-driven checkpoints; local and global statuses shall drive SM/BswM recovery, and S2S translation shall validate signal versions before mapping. | Detects stalled, out-of-window or out-of-sequence execution and stale gateway data. | ASIL D (illustrative) / High | REQ-MW-EHM-020, REQ-MW-CP-020, REQ-MW-COEX-001 | Fault injection / Unit test | CH-PLAT-MW-002 |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-MW-001 | SYS.1 / SYS.2 | Platform availability budgets: service discovery completion <= 1000 ms, supervision cycle 10 ms, middleware fault detection and safe reaction within FTTI 100 ms (all illustrative). | Co-designs SD timing with startup and failure-detection requirements. | ASIL D (illustrative) / High | REQ-MW-SOA-010, REQ-MW-EHM-010, REQ-MW-SEL-010 | Timing analysis / HIL | CH-PLAT-MW-001, CH-PLAT-MW-002 |
| NFR-MW-002 | SYS.2 / SWE.3 | Classic deterministic execution: static runnable-to-task mapping, bounded task WCET and interrupt latency, RAM/ROM budget (illustrative: 10 ms task period, WCET <= 200 us). | Hard real-time zone I/O needs bounded timing without dynamic scheduling. | ASIL D (illustrative) / High | REQ-MW-CP-010, REQ-MW-CP-011 | WCET analysis / Trace | CH-PLAT-MW-001 |
| NFR-MW-003 | SYS.2 / SWE.3 | Adaptive startup and transition budget: process startup timeout, Function Group switch time and watchdog window (illustrative: machine startup <= 2000 ms, FG switch <= 500 ms). | Adaptive R24-11 removed deterministic execution requirements from EM; budgets must be measured per project. | ASIL B (illustrative) / High | REQ-MW-AP-010, REQ-MW-EHM-010, REQ-MW-EHM-011 | Boot trace / Stress test | CH-PLAT-MW-002 |
| NFR-MW-004 | SWE.2 / SWE.3 | Resource efficiency: A/B flash or eMMC footprint, zero-copy IPC for high-bandwidth Adaptive data paths, and update duration budget (illustrative). | Constrains memory cost and CPU load on HPC and zone ECUs. | QM / Medium | REQ-MW-AP-011, REQ-MW-EHM-011, REQ-MW-SOA-011 | Resource profiling | CH-PLAT-MW-003 |
| NFR-MW-005 | HWE / SYS.2 | Environmental and power constraints on flash programming and SoC operation: supply voltage window, thermal throttling, brown-out behaviour (illustrative). | Programming must be aborted safely on voltage/temperature excursion. | QM / High | REQ-MW-CP-070, REQ-MW-AP-070, REQ-MW-EHM-070 | Bench test / Environmental test | CH-PLAT-MW-003 |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-MW-001 | SYS.2 / SWE.2 | SOME/IP shall use the 16-byte big-endian header (Message ID, Length, Request ID, Protocol Version 0x01, Interface Version, Message Type, Return Code); UDP payload 0-1400 bytes recommended, larger payloads via TCP or SOME/IP-TP. | AUTOSAR Foundation SOME/IP wire contract shared by Classic and Adaptive. | QM / High | REQ-MW-SOA-050, REQ-MW-CP-050, REQ-MW-AP-050 | Wire capture / Conformance test | CH-PLAT-MW-001 |
| IF-MW-002 | SYS.2 / SWE.2 | SOME/IP-SD shall use UDP Message ID 0xFFFF8100 and port 30490 with OfferService, FindService, SubscribeEventgroup/Ack/Nack and 24-bit TTL in seconds (0 = stop, 0xFFFFFF = valid until reboot); cyclic offer delay <= TTL. | Standardized discovery semantics and expiry detection. | QM / High | REQ-MW-SOA-050, REQ-MW-SOA-040, REQ-MW-SOA-001 | Protocol conformance test | CH-PLAT-MW-001, CH-PLAT-MW-002 |
| IF-MW-003 | SWE.2 / SWE.3 | `ara::com` shall abstract SOME/IP, DDS, IPC/zero-copy and signal-based bindings, including multi-binding, selected by manifest rather than application source changes. | Binding portability between Adaptive deployments and Classic interworking. | QM / High | REQ-MW-AP-050, REQ-MW-SOA-051, REQ-MW-SEL-060 | Integration test / Inspection | CH-PLAT-MW-001 |
| IF-MW-004 | SYS.2 / SWE.2 | E2E protection (CRC, sequence counter, data ID) shall be verified before consuming safety-relevant SOME/IP events or Classic COM signals; offer expiry, StopOffer or missing events shall raise a service timeout. | Prevents stale or corrupted data from reaching control functions. | ASIL D (illustrative) / High | REQ-MW-SOA-020, REQ-MW-SOA-040, REQ-MW-CP-050 | Fault injection / Unit test | CH-PLAT-MW-002 |
| IF-MW-005 | SYS.2 / SWE.2 | Diagnostics shall support UDS (ISO 14229-1) over DoCAN (ISO 15765-2) and DoIP (ISO 13400-2), plus SOVD over HTTP/REST; Classic uses Dcm/Dem, Adaptive uses `ara::diag` with DEXT and one diagnostic server per Software Cluster, with SOVD-to-UDS translation. | Common workshop and fleet diagnostic access across platforms. | QM / High | REQ-MW-CP-040, REQ-MW-AP-040, REQ-MW-SOA-040, REQ-MW-COEX-040 | Diagnostic conformance test | CH-PLAT-MW-003 |
| IF-MW-006 | SYS.2 / SWE.2 | Update interfaces shall use SM `UpdateRequest` (PrepareUpdate, VerifyUpdate, PrepareRollback) from UCM on Adaptive and UDS services 0x27/0x34/0x36/0x37/0x29 on Classic; time synchronization shall use AUTOSAR time sync derived from IEEE 802.1AS (gPTP) without BMCA. | Coordinates activation/rollback and a common vehicle time base. | QM / High | REQ-MW-EHM-050, REQ-MW-EHM-060, REQ-MW-COEX-050, REQ-MW-COEX-060 | Integration test / Time-sync measurement | CH-PLAT-MW-003 |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-MW-001 | SYS.1 | Safety Goal: no undetected loss, delay or corruption of safety-relevant middleware communication or supervision shall lead to violation of a vehicle-level safety goal; safe state is defined per consuming function. | Derived from HARA, not from platform choice; ASIL illustrative pending HARA. | ASIL D (illustrative) / High | REQ-MW-SEL-020, REQ-MW-SOA-020, REQ-MW-EHM-020 | HARA / FTA / FMEA | CH-PLAT-MW-002 |
| SF-MW-002 | SYS.2 | TSR: enforce FFI between ASIL D and QM software on shared HPC/zone hardware via memory/timing protection, spatial isolation (MPU/IOMMU/hypervisor) and budgeted CPU/network access; FTTI 100 ms (illustrative). | ISO 26262-9 FFI requires evidence for all relevant interference channels; isolation alone is not proof of FFI. | ASIL D (illustrative) / High | REQ-MW-SEL-020, REQ-MW-CP-020, REQ-MW-AP-020, REQ-MW-COEX-020 | FFI analysis / Fault injection | CH-PLAT-MW-002 |
| SF-MW-003 | SWE.1 | SSR: E2E CRC/counter/data ID check before actuation, checkpoint coverage derived from the fault hypothesis, and transition to a defined degraded or safe state on supervision failure or service timeout. | Software safety requirements refining SYS.2 TSRs. | ASIL D (illustrative) / High | REQ-MW-CP-020, REQ-MW-AP-020, REQ-MW-SOA-020, REQ-MW-EHM-020 | SIL / Requirements review | CH-PLAT-MW-002 |
| SF-MW-004 | SWE.3 | Safety mechanism: dual-inverted safe-state storage, service availability/TTL monitor, PHM/WdgM Alive+Deadline+Logical supervision, Dem/`ara::diag` fault reporting; WdgM inherits at least the highest ASIL of the SWCs it supervises (AUTOSAR FO RS Safety). | Module-level detection and safe reaction, with independent watchdog path. | ASIL D (illustrative) / High | REQ-MW-EHM-021, REQ-MW-CP-021, REQ-MW-AP-021 | Unit test / Fault injection | CH-PLAT-MW-002 |
| SF-MW-005 | SWE.4 | Code-level guard: static allocation, bounded loops, explicit initialization, E2E validation before state commit, fail-safe default on invalid state/enum, and watchdog service only after supervision checks pass. | MISRA C:2025 / CERT C defensive patterns for safety-related units. | ASIL D (illustrative) / High | REQ-MW-CP-020, REQ-MW-AP-020, REQ-MW-EHM-021 | Static analysis / Unit test | CH-PLAT-MW-002 |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-MW-001 | HWE.1 | Classic zone MCU shall provide MPU, memory/timing protection, on-chip hardware watchdog and HSM for SecOC/freshness keys, plus CAN FD (ISO 11898-1/2) and LIN (ISO 17987) interfaces. | Hardware basis for Classic BSW safety and security mechanisms. | ASIL D (illustrative) / High | REQ-MW-CP-020, REQ-MW-CP-030, REQ-MW-CP-070 | Datasheet inspection / Bench test | CH-PLAT-MW-002 |
| HWE-MW-002 | HWE.1 / HWE.2 | Adaptive HPC SoC shall provide POSIX-capable multicore compute, MPU/IOMMU or Type 1 hypervisor spatial isolation, hardware timestamping for gPTP and Ethernet TSN switch/PHY on the backbone. | Supports mixed-criticality partitions and synchronized SOA communication. | ASIL B (illustrative) / High | REQ-MW-AP-020, REQ-MW-AP-070, REQ-MW-COEX-011 | Architecture inspection / Bench test | CH-PLAT-MW-002, CH-PLAT-MW-003 |
| HWE-MW-003 | HWE.2 | Provision A/B flash or eMMC partitions with write protection and power-fail durability, and an external SBC/PMIC watchdog supervised independently of OS/PHM. | Enables atomic update activation/rollback and independent reset. | ASIL D (illustrative) / High | REQ-MW-EHM-060, REQ-MW-EHM-070, REQ-MW-CP-060 | Board test / Fault injection | CH-PLAT-MW-002, CH-PLAT-MW-003 |
| HWE-MW-004 | HWE.3 | Hardware safety mechanisms shall include lockstep or safety-island supervision where required by HARA and an independent hardware reset path to the zone safe state; supply/EMC window for programming shall be enforced. | Independent hardware reaction when software supervision fails. | ASIL D (illustrative) / High | REQ-MW-AP-021, REQ-MW-SEL-020, REQ-MW-CP-021, REQ-MW-CP-070 | FMEA / Bench fault injection | CH-PLAT-MW-002 |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-MW-001 | SYS.1 | The vehicle system shall provide deterministic zone I/O and updateable high-performance SOA services with a defined safe state on middleware, network or supervision failure. | Customer-visible availability and safety intent at vehicle level. | ASIL D (illustrative) / High | REQ-MW-SEL-001, REQ-MW-CP-001, REQ-MW-AP-001 | Vehicle test / Inspection | CH-PLAT-MW-001, CH-PLAT-MW-002 |
| SYS1-MW-002 | SYS.1 | Platform selection shall be function-driven; ASIL comes from HARA and not from the platform label, and neither platform alone implies ASIL D compliance. | Prevents incorrect safety claims from stack selection. | QM / High | REQ-MW-SEL-001, REQ-MW-SEL-020, REQ-MW-SEL-021 | Safety review | CH-PLAT-MW-002 |
| SYS2-MW-001 | SYS.2 | Allocate Classic RTE, COM, Dcm/Dem, WdgM/WdgIf, EcuM/BswM, Sd/SomeIpXf/SoAd to the zone ECU and Adaptive EM, SM, PHM, `ara::com`, `ara::diag`, UCM to the central HPC. | Concrete system allocation across the two AUTOSAR platforms. | ASIL D (illustrative) / High | REQ-MW-CP-001, REQ-MW-AP-001, REQ-MW-EHM-001, REQ-MW-COEX-001 | Architecture inspection / HIL | CH-PLAT-MW-001 |
| SYS2-MW-002 | SYS.2 | A gateway shall translate Classic signals to SOME/IP or DDS services and back (S2S), enforce interface version compatibility and an unmapped-signal policy, and expose a gPTP-derived common time base. | Enables signal-oriented zone ECUs to interwork with service-oriented HPC applications. | QM / High | REQ-MW-COEX-001, REQ-MW-COEX-050, REQ-MW-COEX-011 | Gateway HIL / Conformance test | CH-PLAT-MW-001, CH-PLAT-MW-003 |
| SYS2-MW-003 | SYS.2 | On HPC loss, zone ECUs shall continue local control with services unavailable, diagnostics shall fall back to a local DoIP gateway, and Classic NM / Adaptive network handles shall coordinate partial networking and wakeup. | Avoids a central HPC becoming a single point of failure for zone functions. | ASIL B (illustrative) / High | REQ-MW-COEX-020, REQ-MW-COEX-040, REQ-MW-COEX-070 | Fault injection / Network test | CH-PLAT-MW-003 |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-MW-001 | SWE.1 | Specify Classic SWC runnable/RTE port requirements with E2E and Dem behaviour, and Adaptive service requirements with manifest parameters and `ara::com` find/offer/subscribe error handling. | Software requirement baseline for both stacks. | ASIL D (illustrative) / High | REQ-MW-CP-001, REQ-MW-AP-001, REQ-MW-SOA-001, REQ-MW-EHM-050 | SIL / Inspection | CH-PLAT-MW-001 |
| SWE2-MW-001 | SWE.2 | Classic architecture shall layer Application SWC -> RTE/VFB -> BSW (Com, SomeIpXf, Sd, SoAd, Dcm, Dem, WdgM, WdgIf, EcuM, BswM, NvM) -> MCAL. | ASPICE SWE.2 architectural decomposition for Classic. | ASIL D (illustrative) / High | REQ-MW-CP-001, REQ-MW-CP-040, REQ-MW-CP-050 | Integration test | CH-PLAT-MW-001 |
| SWE2-MW-002 | SWE.2 | Adaptive architecture shall layer Adaptive Applications -> ARA functional clusters (`ara::com`, `ara::exec`, `ara::sm`, `ara::phm`, `ara::diag`, `ara::crypto`, UCM) -> POSIX OS -> SoC drivers, with software clusters for update. | ASPICE SWE.2 architectural decomposition for Adaptive. | ASIL B (illustrative) / High | REQ-MW-AP-001, REQ-MW-AP-020, REQ-MW-AP-040, REQ-MW-AP-060 | Integration test | CH-PLAT-MW-001, CH-PLAT-MW-003 |
| SWE3-MW-001 | SWE.3 | Module design of the service-health supervisor shall define TTL/timeout counters, checkpoint placement, local/global supervision status, degraded/safe-state transition and Dem reporting. | Detailed design input for SWE.4 implementation. | ASIL D (illustrative) / High | REQ-MW-SOA-020, REQ-MW-EHM-020, REQ-MW-EHM-021, REQ-MW-CP-021 | Unit test / Design review | CH-PLAT-MW-002 |
| SWE3-MW-002 | SWE.3 | Update module design shall cover UCM transfer/verify/activate/rollback via SM `UpdateRequest`, power/version preconditions, and Classic UDS programming state machine with flash write protection. | Coordinates mixed-platform campaign ordering and rollback. | QM / High | REQ-MW-EHM-060, REQ-MW-EHM-061, REQ-MW-CP-060, REQ-MW-COEX-060 | Unit test / HIL | CH-PLAT-MW-003 |
| SWE4-MW-001 | SWE.4 | Code shall use MISRA C:2025 / CERT C compliant static allocation, bounded loops, explicit initialization, E2E/Dem guards and dual-inverted safety storage; C++ Adaptive units shall avoid dynamic allocation and unguarded exceptions in safety paths. | Code-level realisation of safety and FFI constraints. | ASIL D (illustrative) / High | REQ-MW-CP-020, REQ-MW-AP-020, REQ-MW-EHM-021 | Static analysis / Unit test | CH-PLAT-MW-002 |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-MW-001 | SYS.2 / SWE.1 | Secure boot and HSM-protected key storage shall be used with anti-rollback version counters for Adaptive clusters and Classic images. | Establishes trust anchor for signed software. | QM / High | REQ-MW-AP-030, REQ-MW-CP-030, REQ-MW-EHM-030, REQ-MW-EHM-031 | Boot test / Inspection | CH-PLAT-MW-003 |
| SEC-MW-002 | SYS.2 / SWE.2 | Protect service traffic with SecOC freshness/MAC on Classic PDUs, TLS or MACsec on the SOME/IP/DDS backbone, and DDS Security authentication and access control where DDS is used. | Mitigates spoofing, replay and tampering (TARA-driven). | QM / High | REQ-MW-CP-030, REQ-MW-SOA-030, REQ-MW-SOA-031, REQ-MW-COEX-030 | Penetration test / Wire test | CH-PLAT-MW-001, CH-PLAT-MW-003 |
| SEC-MW-003 | SWE.1 / SWE.2 | SOME/IP-SD has no built-in authentication; discovery shall be isolated to a trusted VLAN/subnet with gateway firewall rules and backbone IDS monitoring. | Defense in depth for unauthenticated SD messages. | QM / High | REQ-MW-SOA-031, REQ-MW-COEX-030, REQ-MW-SEL-030 | Network penetration test | CH-PLAT-MW-001 |
| SEC-MW-004 | SWE.1 / SWE.3 | Diagnostic authorization shall enforce UDS 0x27 SecurityAccess lockout, UDS 0x29 Authentication where supported, SOVD authorization at the edge gateway, and signed/encrypted update packages per ISO 24089. | Protects diagnostic and update entry points. | QM / High | REQ-MW-CP-031, REQ-MW-AP-030, REQ-MW-SOA-030, REQ-MW-COEX-040 | Penetration test / Inspection | CH-PLAT-MW-003 |
| SEC-MW-005 | SYS.2 / SWE.3 | Log security and update-failure events with tamper-resistant storage and link mitigations to TARA; R155/R156 remain OEM management-system obligations. | Supports incident analysis and SUMS/CSMS evidence. | QM / Medium | REQ-MW-EHM-040, REQ-MW-COEX-030, REQ-MW-COEX-060 | Log review / Audit | CH-PLAT-MW-003 |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-PLAT-MW-001 | Functional and algorithmic chain from vehicle middleware intent to SWE.4 guards, covering Classic/Adaptive selection, SOME/IP-SD and DDS discovery, EM/PHM supervision and S2S gateway | REQ-MW-SEL-001, REQ-MW-SOA-001, REQ-MW-AP-001, REQ-MW-COEX-001 | Architecture inspection / HIL |
| SYS.1 | SYS1-MW-001 | Vehicle requires deterministic zone I/O plus updateable SOA services and a defined middleware failure safe state | REQ-MW-SEL-001, REQ-MW-CP-001, REQ-MW-AP-001 | Vehicle test / Inspection |
| SYS.2 | SYS2-MW-001 | Allocate Classic zone BSW/RTE and Adaptive HPC ARA clusters; gateway performs S2S translation | REQ-MW-CP-001, REQ-MW-AP-001, REQ-MW-COEX-001 | Architecture inspection / HIL |
| SWE.1 | SWE1-MW-001 | Specify runnable/RTE ports and `ara::com` offer/find/subscribe with E2E and Dem behaviour | REQ-MW-CP-001, REQ-MW-AP-001, REQ-MW-SOA-001 | SIL / Inspection |
| SWE.3 | SWE3-MW-001 | Service-health supervisor: SD phase/TTL state machine, checkpoint placement, degraded/safe-state decision and Dem reporting | REQ-MW-SOA-010, REQ-MW-EHM-020, REQ-MW-CP-021 | Unit test / Fault injection |
| SWE.4 | SWE4-MW-001 | Static, bounded implementation with E2E check before state commit, dual-inverted state storage and WdgM/PHM checkpoint call | REQ-MW-CP-020, REQ-MW-AP-020, REQ-MW-EHM-021 | Static analysis / Unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-PLAT-MW-002 | Safety chain from Safety Goal to code-level guards, including E2E, FFI analysis, PHM/WdgM supervision, watchdog reset and safe state | REQ-MW-SEL-020, REQ-MW-SOA-020, REQ-MW-EHM-020, REQ-MW-CP-020 | HARA / FFI analysis / Fault injection |
| SYS.1 | SF-MW-001 | Safety Goal: no undetected loss, delay or corruption of safety-relevant middleware communication or supervision | ASIL D (illustrative) / FTTI 100 ms (illustrative) | REQ-MW-SEL-020, REQ-MW-SOA-020, REQ-MW-EHM-020 | HARA / FTA / FMEA |
| SYS.2 | SF-MW-002 | TSR: FFI via memory/timing protection, spatial isolation and budgeted resources, plus E2E over S2S/gateway | ASIL D (illustrative) / FTTI 100 ms (illustrative) | REQ-MW-SEL-020, REQ-MW-CP-020, REQ-MW-AP-020, REQ-MW-COEX-020 | FFI analysis / Fault injection |
| SWE.1 | SF-MW-003 | SSR: E2E CRC/counter/data ID check, fault-hypothesis checkpoint coverage, safe state on timeout | ASIL D (illustrative) / FTTI 100 ms (illustrative) | REQ-MW-CP-020, REQ-MW-AP-020, REQ-MW-SOA-020, REQ-MW-EHM-020 | SIL / Requirements review |
| SWE.3 | SF-MW-004 | Module mechanism: TTL/service monitor, PHM/WdgM Alive+Deadline+Logical supervision, Dem report, independent watchdog path | ASIL D (illustrative) / supervision cycle 10 ms (illustrative) | REQ-MW-EHM-021, REQ-MW-CP-021, REQ-MW-AP-021 | Unit test / Fault injection |
| SWE.4 | SF-MW-005 | Code guard: static allocation, bounded loops, dual-inverted state check, fail-safe default, watchdog service only after checks pass | ASIL D (illustrative) / WCET <= 200 us (illustrative) | REQ-MW-CP-020, REQ-MW-AP-020, REQ-MW-EHM-021 | Static analysis / Unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-PLAT-MW-003 | Non-functional and interface chain covering SOME/IP/DDS bindings, UDS/DoIP/SOVD diagnostics, UCM/V-UCM update, timing budgets and resource limits | REQ-MW-SOA-010, REQ-MW-AP-040, REQ-MW-EHM-050, REQ-MW-COEX-040 | Timing analysis / Conformance test |
| SYS.1 | NFR-MW-001 | Availability and detection budget: discovery <= 1000 ms, supervision 10 ms, FTTI 100 ms (all illustrative) | REQ-MW-SOA-010, REQ-MW-EHM-010, REQ-MW-SEL-010 | Timing analysis / HIL |
| SYS.2 | IF-MW-002 | SOME/IP-SD UDP 0xFFFF8100 port 30490, 24-bit TTL in seconds, cyclic offer delay <= TTL, TTL 0 = StopOffer | REQ-MW-SOA-050, REQ-MW-SOA-040, REQ-MW-SOA-001 | Protocol conformance test |
| SWE.1 | IF-MW-005 | UDS over DoCAN/DoIP and SOVD over HTTP, Dcm/Dem vs `ara::diag` with DEXT, SOVD-to-UDS translation | REQ-MW-CP-040, REQ-MW-AP-040, REQ-MW-COEX-040 | Diagnostic conformance test |
| SWE.3 | NFR-MW-003 | Adaptive startup <= 2000 ms and FG switch <= 500 ms; Classic 10 ms task period, WCET <= 200 us (illustrative) | REQ-MW-AP-010, REQ-MW-CP-010, REQ-MW-EHM-010 | Boot trace / WCET analysis |
| SWE.4 | NFR-MW-004 | Zero-copy IPC and static buffers; A/B partition footprint and update duration budget (illustrative) | REQ-MW-AP-011, REQ-MW-EHM-011, REQ-MW-SOA-011 | Resource profiling / Static analysis |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-PLAT-MW-004 | Hardware and domain chain from OEM zonal policy to MCU/SoC hardware safety mechanisms, independent watchdog and A/B storage | REQ-MW-COEX-001, REQ-MW-CP-070, REQ-MW-AP-070, REQ-MW-EHM-070 | Architecture inspection / Bench test |
| DOM | DOM-MW-001 | Vehicle policy: Classic zone ECUs for hard real-time I/O, Adaptive HPC for updateable SOA services | REQ-MW-SEL-001, REQ-MW-COEX-001 | Architecture inspection |
| SYS.1 | SYS1-MW-002 | Function-driven platform selection; ASIL from HARA, not from stack name | REQ-MW-SEL-001, REQ-MW-SEL-020, REQ-MW-SEL-021 | Safety review |
| SYS.2 | SYS2-MW-002 | Gateway S2S translation, interface versioning, unmapped-signal policy and gPTP time base | REQ-MW-COEX-001, REQ-MW-COEX-050, REQ-MW-COEX-011 | Gateway HIL |
| HWE.1 | HWE-MW-001 | Classic MCU with MPU, timing protection, hardware watchdog, HSM, CAN FD/LIN interfaces | REQ-MW-CP-020, REQ-MW-CP-030, REQ-MW-CP-070 | Datasheet inspection / Bench test |
| HWE.2 | HWE-MW-002 | Adaptive SoC with MPU/IOMMU or hypervisor isolation, gPTP timestamping, TSN Ethernet | REQ-MW-AP-020, REQ-MW-AP-070, REQ-MW-COEX-011 | Architecture inspection / Bench test |
| HWE.3 | HWE-MW-004 | Lockstep/safety island, independent hardware watchdog reset to zone safe state, supply/EMC programming window | REQ-MW-AP-021, REQ-MW-SEL-020, REQ-MW-CP-021, REQ-MW-CP-070 | FMEA / Bench fault injection |

## Vehicle-to-Stack Context Diagram

Traces `DOM-MW-001`, `SYS1-MW-001`, `SYS2-MW-001`, `SWE2-MW-001`, `SWE2-MW-002`, `SWE3-MW-001` and `SWE4-MW-001` from vehicle intent down to code-level guards.

```mermaid
flowchart TD
    V["Vehicle / Driver / OEM policy"] --> D["Zonal E/E Domain"]
    D --> Z["Classic Zone ECU: hard real-time I/O"]
    D --> H["Adaptive HPC: SOA and updateable services"]
    Z --> ZHW["MCU: MPU, HSM, watchdog, CAN FD / LIN"]
    H --> HHW["SoC: isolation, TSN Ethernet, A/B storage"]
    ZHW --> ZSW["SWC runnables / RTE / Classic BSW"]
    HHW --> HSW["Adaptive Apps / ara::com / EM SM PHM UCM"]
    ZSW --> MOD["MW Service-Health Supervisor module"]
    HSW --> MOD
    MOD --> CODE["SWE.4: static guards, E2E check, Dem report"]
    CODE --> SAFE["Defined degraded or safe state"]
    SAFE --> ZHW
```

## System Architecture Diagram

Traces `SYS2-MW-001`, `SYS2-MW-002`, `SYS2-MW-003`, `HWE-MW-001`, `HWE-MW-002`, `HWE-MW-003` and `HWE-MW-004`, including power, networks and the independent safe-state path.

```mermaid
flowchart LR
    TST["External tester: DoIP / SOVD"] --> ETH["Automotive Ethernet backbone: SOME/IP, SD, gPTP"]
    OTA["OTA backend: signed package"] --> ETH
    ETH --> ZCU["Classic zone ECU"]
    ETH --> HPC["Adaptive central HPC"]
    ZCU --> ZAPP["Zone SWCs: RTE, COM, S2S gateway"]
    ZAPP --> ZBSW["Dcm, Dem, WdgM, WdgIf, EcuM, BswM"]
    ZBSW --> ZHW["MCU, MPU, HSM, CAN FD / LIN transceivers"]
    ZHW --> ACT["Zone sensors / actuators"]
    HPC --> HAPP["Adaptive Apps: ara::com, ara::exec, ara::sm"]
    HAPP --> HBSW["PHM, ara::diag, UCM, SOVD edge"]
    HBSW --> HHW["SoC partitions, hypervisor, A/B flash"]
    ZAPP --> SAFE["Safe-state path: watchdog reset to zone safe output"]
    HBSW --> SAFE
    HHW --> SAFE
    SAFE --> ACT
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-MW-003` (SOME/IP-SD phases), `ALG-MW-004` (DDS QoS), `ALG-MW-005` (supervision), `IF-MW-004` (E2E/timeout) and `SF-MW-003` (SSR) with decision gates and safe-state branch.

```mermaid
flowchart TD
    A["Incoming service offer or Classic signal"] --> B{"E2E CRC and counter valid"}
    B -->|no| ERR["Report Dem event and discard"]
    B -->|yes| C{"Binding selected by manifest"}
    C -->|SOME/IP SD| D["OfferService / FindService and TTL check"]
    C -->|DDS| E["QoS deadline and reliability check"]
    C -->|Classic COM| F["S2S mapping and version check"]
    D --> G{"Offer TTL > 0 and not expired"}
    E --> G
    F --> G
    G -->|no| TO["Service unavailable: start timeout debounce"]
    G -->|yes| H["Report Alive and Deadline checkpoints"]
    H --> I{"Logical supervision sequence ok"}
    I -->|no| PHM["PHM / WdgM local status failed"]
    I -->|yes| J["Deliver service data to consuming SWC"]
    TO --> K{"Debounce limit reached"}
    K -->|no| DEG["Degraded mode: last valid data with age limit"]
    K -->|yes| SAFE["Safe state for consuming function"]
    PHM --> SAFE
    ERR --> SAFE
```

## Interaction Sequence Diagram

Traces `IF-MW-002` (SD offer/TTL), `IF-MW-004` (E2E timeout), `ALG-MW-005` (PHM supervision), `ALG-MW-002` (EM/SM health restart), `IF-MW-005` (UDS/SOVD diagnostics) and `HWE-MW-003` (hardware watchdog). Includes service timeout and health-restart recovery.

```mermaid
sequenceDiagram
    participant TST as External tester DoIP or SOVD
    participant HPC as Adaptive HPC EM SM PHM ara::com
    participant GW as Zone gateway S2S
    participant ZCU as Classic zone ECU RTE WdgM Dem
    participant HW as Hardware watchdog
    HPC->>GW: FindService for zone signal service
    GW->>ZCU: Read Classic COM signals over internal bus
    ZCU-->>GW: Signal PDU with E2E CRC and counter
    GW->>HPC: OfferService plus SubscribeEventgroupAck
    HPC->>HPC: Report PHM Alive checkpoint
    Note over HPC,GW: Service timeout: OfferService TTL expires or StopOffer received
    GW--xHPC: No refreshed offer before TTL expiry
    HPC->>HPC: Mark service unavailable and set degraded state
    HPC->>HPC: Report PHM Deadline failure after supervision window
    HPC->>GW: FindService retry during health restart
    alt PHM failure persists beyond configured recovery budget
        HPC->>HW: Stop servicing hardware watchdog
        HW->>HPC: Hardware reset to defined restart state
        HW->>ZCU: Independent hardware safe-state path
    else Health restart succeeds
        HPC->>HPC: SM requests Function Group Restart through EM
        HPC-->>GW: SubscribeEventgroup after re-offer
    end
    ZCU->>ZCU: WdgM global status failed and Dem event stored
    TST->>HPC: UDS over DoIP or SOVD read DTC
    HPC->>ZCU: SOVD-to-UDS or DoIP diagnostic request
    ZCU-->>HPC: UDS response with DTC status
    HPC-->>TST: Diagnostic response
```

## SWC and Software Architecture Diagram

Traces `SWE2-MW-001` (Classic layers), `SWE2-MW-002` (Adaptive ARA clusters), `IF-MW-001`, `IF-MW-002`, `IF-MW-003` and `ALG-MW-001` / `ALG-MW-002`, showing SWC/RTE/VFB and `ara::com` architecture.

```mermaid
flowchart TD
    subgraph CP["Classic AUTOSAR zone ECU"]
        CSWC["Application SWCs and runnables"]
        CRTE["RTE and VFB"]
        CBSW["BSW: Com, SomeIpXf, Sd, SoAd, Dcm, Dem, WdgM, WdgIf, EcuM, BswM, NvM"]
        CMCAL["MCAL and drivers"]
        CSWC --> CRTE --> CBSW --> CMCAL
    end
    subgraph AP["Adaptive AUTOSAR central HPC"]
        AAPP["Adaptive Applications and service instances"]
        ARA["ara::com, ara::exec, ara::sm, ara::phm, ara::diag, ara::crypto"]
        BIND["Bindings: SOME/IP, DDS, IPC zero-copy, signal-based"]
        POS["POSIX OS and ARA functional clusters"]
        ADRV["SoC drivers and hypervisor or MPU partitions"]
        UCM["UCM and software clusters"]
        AAPP --> ARA
        ARA --> BIND
        ARA --> POS --> ADRV
        UCM --> POS
    end
    BIND <-->|"SOME/IP SD and DoIP"| CBSW
    BIND <-->|"S2S gateway"| CRTE
    ARA -->|"checkpoints and supervision"| CBSW
```

## State Flow and State Machine

Traces `ALG-MW-002` (mandatory Adaptive MachineFG states `Off`, `Verify`, `Startup`, `Shutdown`, `Restart`), `ALG-MW-005` (PHM/WdgM statuses), `SF-MW-004` (recovery) and `SWE3-MW-001` (supervisor states). Classic counterpart lifecycle states are EcuM `STARTUP`, `SHUTDOWN`, `SLEEP` and wakeup with BswM mode arbitration; PHM local/global supervision status maps to WdgM local/global status.

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> VERIFY: EM boot verification
    VERIFY --> STARTUP: verified image
    STARTUP --> ACTIVE: processes report running
    ACTIVE --> DEGRADED: service TTL expired
    DEGRADED --> ACTIVE: offer refreshed and E2E valid
    DEGRADED --> SAFE_STATE: debounce limit or E2E failure
    ACTIVE --> SAFE_STATE: PHM or WdgM global failure
    SAFE_STATE --> RESTART: SM recovery request
    SAFE_STATE --> SHUTDOWN: vehicle shutdown request
    RESTART --> STARTUP: health restart complete
    ACTIVE --> SHUTDOWN: vehicle shutdown request
    SHUTDOWN --> [*]
```

## Module Design and Code-Level Design

**SWE.3 module contract (illustrative budget):** `MW_SvcHealthMon`, runnable `MW_SvcHealthMon_MainFunction`, period 10 ms on Classic task `Task_MwHealth` and as Adaptive process `MW_HEALTH_MONITOR` reporting `ara::exec::ExecutionState::Running`.

| Contract item | Definition |
|---|---|
| Input ports | `Rte_Read_SvcOffer_TtlMs`, `Rte_Read_E2E_Counter`, `Rte_Read_E2E_Crc`, `ara::com` subscription state and event reception timestamp |
| Output ports | `Rte_Write_SvcAvail`, `Rte_Write_DegradedFlag`, `Dem_SetEventStatus`, `WdgM_CheckpointReached` / `ara::phm::SupervisedEntity::ReportCheckpoint` |
| Internal data | static `MW_SvcStateType` with `u8_State` and `u8_StateInv` dual-inverted safety storage, `u32_TtlRemainingMs`, `u8_ExpectedCounter`, `u8_DebounceCnt`, static const timeout table |
| Error handling | `MW_E_OK`, `MW_E_TIMEOUT`, `MW_E_E2E_MISMATCH`, `MW_E_INVALID_STATE`, `MW_E_PHM_FAULT`; on any error write safe state and report Dem event |
| Budgets (illustrative) | WCET <= 200 us, RAM <= 2 KiB, ROM <= 8 KiB; MPU partition isolated from QM applications |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative, not a certified compliance claim):**

```c
#include "MW_SvcHealthMon.h"

#define MW_TTL_TIMEOUT_MS      1000U
#define MW_DEBOUNCE_LIMIT      3U
#define MW_STATE_ACTIVE        0xA5U
#define MW_STATE_SAFE          0x5AU
#define MW_STATE_INVERT_MASK   0xFFU

static MW_SvcStateType st_Svc;

Std_ReturnType MW_SvcHealthMon_MainFunction(uint32 u32_ElapsedMs,
                                            uint8 u8_RecvCounter,
                                            uint16 u16_RecvCrc,
                                            uint16 u16_ExpectedCrc)
{
    Std_ReturnType e_Ret = E_OK;
    uint8 u8_NewState = MW_STATE_SAFE;

    if ((st_Svc.u8_State ^ st_Svc.u8_StateInv) != MW_STATE_INVERT_MASK)
    {
        st_Svc.u8_State = MW_STATE_SAFE;
        st_Svc.u8_StateInv = (uint8)(MW_STATE_SAFE ^ MW_STATE_INVERT_MASK);
        (void)Dem_SetEventStatus(MW_DEM_INVALID_STATE, DEM_EVENT_STATUS_FAILED);
        e_Ret = E_NOT_OK;
    }
    else
    {
        if (u32_ElapsedMs < st_Svc.u32_TtlRemainingMs)
        {
            st_Svc.u32_TtlRemainingMs -= u32_ElapsedMs;
        }
        else
        {
            st_Svc.u32_TtlRemainingMs = 0U;
        }

        if ((u8_RecvCounter == st_Svc.u8_ExpectedCounter) &&
            (u16_RecvCrc == u16_ExpectedCrc) &&
            (st_Svc.u32_TtlRemainingMs > 0U))
        {
            if (st_Svc.u8_DebounceCnt < MW_DEBOUNCE_LIMIT)
            {
                st_Svc.u8_DebounceCnt = (uint8)(st_Svc.u8_DebounceCnt + 1U);
            }
            st_Svc.u8_ExpectedCounter = (uint8)((st_Svc.u8_ExpectedCounter + 1U) & MW_STATE_INVERT_MASK);
            if (st_Svc.u8_DebounceCnt >= MW_DEBOUNCE_LIMIT)
            {
                u8_NewState = MW_STATE_ACTIVE;
            }
        }
        else
        {
            st_Svc.u8_DebounceCnt = 0U;
            u8_NewState = MW_STATE_SAFE;
            (void)Dem_SetEventStatus(MW_DEM_SVC_TIMEOUT, DEM_EVENT_STATUS_FAILED);
            e_Ret = E_NOT_OK;
        }

        if (u8_NewState == MW_STATE_ACTIVE)
        {
            st_Svc.u8_State = MW_STATE_ACTIVE;
            st_Svc.u8_StateInv = (uint8)(MW_STATE_ACTIVE ^ MW_STATE_INVERT_MASK);
        }
        else
        {
            st_Svc.u8_State = MW_STATE_SAFE;
            st_Svc.u8_StateInv = (uint8)(MW_STATE_SAFE ^ MW_STATE_INVERT_MASK);
        }

        if (e_Ret == E_OK)
        {
            (void)WdgM_CheckpointReached(MW_SE_ID, MW_CP_MAIN_END);
        }
    }

    return e_Ret;
}
```

**Adaptive C++ counterpart pattern (illustrative):** fixed-size `std::array` service cache, no `new`/`delete` in safety paths, no unguarded exceptions, `noexcept` timeout handler reporting one `ara::phm::SupervisedEntity` checkpoint; SM decides Function Group restart on PHM notification.

```cpp
void MW_AdaptiveHealth::OnServiceTimeout(std::size_t idx) noexcept
{
    if (idx < svcCache_.size())
    {
        svcCache_[idx].available = false;
        supervisedEntity_.ReportCheckpoint(MW_CP_SVC_TIMEOUT);
    }
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| Classic uses statically configured SWC/RTE/BSW layering; Adaptive uses POSIX and ARA functional clusters; Foundation provides shared specs and both coexist in one vehicle | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform/), [AUTOSAR Foundation](https://www.autosar.org/standards/foundation/) | Standard / Verified |
| AP EM is the first process, initiates `Off` to `Startup`, mandatory MachineFG states are `Off`, `Verify`, `Startup`, `Shutdown`, `Restart`; EM does not decide which application runs nor perform shutdown/restart itself; deterministic execution requirements were removed in R24-11 | [AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf) | Standard / Verified |
| PHM and Classic WdgM provide Alive, Deadline and Logical supervision via checkpoints, local/global status and watchdog chain; checkpoints are not a proof of software correctness; WdgM inherits at least the highest ASIL of supervised SWCs | [AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), [AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf) | Standard / Verified |
| SOME/IP 16-byte header, UDP payload 0-1400 bytes recommended; SOME/IP-SD Message ID 0xFFFF8100, UDP port 30490, 24-bit TTL in seconds, TTL 0 = stop offer; Initial Wait, Repetition and Main phases | [FO PRS SOME/IP R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_SOMEIPProtocol.pdf), [FO PRS SOME/IP-SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) | Standard / Verified |
| DDS is a data-centric publish-subscribe standard with QoS policies, DDSI-RTPS wire protocol and DDS Security; AUTOSAR bindings map service events to DDS topics | [OMG DDS 1.4](https://www.omg.org/spec/DDS/1.4/) | Standard / Verified |
| UCM is a machine-level update and rollback functional cluster using SM `UpdateRequest`, not the complete OTA ecosystem or R156 compliance; ISO 24089 is process-oriented and R155/R156 are OEM management-system approvals | [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf), [ISO 24089:2023](https://www.iso.org/standard/77796.html), [VCA R155/R156 guidance](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) | Standard / Verified |
| UDS over DoCAN/DoIP and SOVD diagnostics, Classic Dcm/Dem and Adaptive `ara::diag` with DEXT; DoIP TLS and firewall are optional features | [ISO 14229-1:2020](https://www.iso.org/standard/72439.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [CP SWS Dcm R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [CP SWS Dem R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) | Standard / Verified |
| Zonal coexistence uses Classic zone ECUs plus Adaptive HPC, S2S translation, AUTOSAR time sync derived from IEEE 802.1AS without BMCA, SOVD-to-UDS translation; a unified campaign manager for both platforms is not standardized in reviewed documents | [AUTOSAR FO Time Synchronization](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_TimeSynchronization.pdf), [AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), [AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [KPIT coexistence article](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/) | Standard / Vendor claim / Verified |
| ISO 26262 ASIL comes from HARA; FFI requires analysis of timing, memory, power and communication interference, and spatial/temporal isolation alone does not prove FFI | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [SAE 2025-01-8074 FFI for Adaptive AUTOSAR](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074) | Standard / Verified |
| Vendor stacks claim ISO 26262 support up to ASIL D; such claims are SEooC/product-scope and require project-level confirmation | [Vector MICROSAR Classic](https://www.vector.com/en/product/microsar-classic/), [Vector MICROSAR Adaptive](https://www.vector.com/en/product/microsar-adaptive/) | Vendor claim |
| All ASIL, FTTI, TTL, task period, WCET, watchdog-window, memory and update-duration numbers except the cited protocol constants | Engineering assumptions in this document | (illustrative) / (assumption) |

## References
1. [ASPICE 4.1 - Automotive SPICE](https://www.automotivespice.com/) - accessed 2026-12-25
2. [ISO 26262-1:2018 Vocabulary](https://www.iso.org/standard/68383.html) - accessed 2026-12-25
3. [ISO 26262-3:2018 Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25
4. [ISO 26262-6:2018 Software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25
5. [ISO 26262-9:2018 ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) - accessed 2026-12-25
6. [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html) - accessed 2026-12-25
7. [ISO/SAE 21434:2021 Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25
8. [ISO 24089:2023 Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25
9. [ISO 14229-1:2020 UDS](https://www.iso.org/standard/72439.html) - accessed 2026-12-25
10. [ISO 11898-1:2015 CAN data link layer](https://www.iso.org/standard/63648.html) - accessed 2026-12-25
11. [ISO 17987 LIN catalogue search](https://www.iso.org/search.html?q=17987) - accessed 2026-12-26
12. [ISO 13400-2:2025 DoIP](https://www.iso.org/standard/13400-2) - accessed 2026-12-25
13. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25
14. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform/) - accessed 2026-12-25
15. [AUTOSAR Foundation](https://www.autosar.org/standards/foundation/) - accessed 2026-12-25
16. [AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf) - accessed 2026-12-25
17. [AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf) - accessed 2026-12-25
18. [AP SWS Platform Health Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf) - accessed 2026-12-25
19. [AP SWS Update and Configuration Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) - accessed 2026-12-25
20. [AP SWS Vehicle Update and Configuration Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) - accessed 2026-12-25
21. [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) - accessed 2026-12-25
22. [AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) - accessed 2026-12-25
23. [CP SWS Diagnostic Communication Manager R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-25
24. [CP SWS Diagnostic Event Manager R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25
25. [CP SWS Watchdog Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) - accessed 2026-12-25
26. [FO SOME/IP Protocol Specification R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_SOMEIPProtocol.pdf) - accessed 2026-12-25
27. [FO SOME/IP-SD Protocol Specification R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) - accessed 2026-12-25
28. [FO Time Synchronization R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_TimeSynchronization.pdf) - accessed 2026-12-25
29. [FO Safety Requirements R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf) - accessed 2026-12-25
30. [OMG DDS 1.4](https://www.omg.org/spec/DDS/1.4/) - accessed 2026-12-25
31. [ASAM SOVD](https://www.asam.net/standards/detail/sovd/) - accessed 2026-12-25
32. [SAE 2025-01-8074 Freedom from Interference Challenges for Adaptive AUTOSAR](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074) - accessed 2026-12-25
33. [MISRA C Guidelines](https://www.misra.org.uk/) - accessed 2026-12-26
34. [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26
35. [Vector MICROSAR Classic](https://www.vector.com/en/product/microsar-classic/) - accessed 2026-12-25
36. [Vector MICROSAR Adaptive](https://www.vector.com/en/product/microsar-adaptive/) - accessed 2026-12-25
37. [KPIT Classic and Adaptive Coexistence](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/) - accessed 2026-12-25
38. [UK VCA Cyber Security and Software Updating](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) - accessed 2026-12-25

---
*See also: [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | [Playbook](../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md) | [Middleware README](./README.md)*
