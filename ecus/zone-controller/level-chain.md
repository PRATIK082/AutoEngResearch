# Level Chain - Zonal Controller (ECU-ZONE-ZCU)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, network matrix and project-specific architecture)  
**Chain record ID:** `CH-ECU-ZC-001`  
**Owner:** Zone Controller / Body E/E architecture  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-ZC-POWER-001..009`, `REQ-ZC-GATEWAY-001..009`, `REQ-ZC-IO-001..009`, `REQ-ZC-UPDATE-001..009`, `REQ-BODY-SYS-001..030`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; ISO 24089:2023; MISRA C:2025; CERT C; AUTOSAR Classic/Adaptive)

## Feature Scope and Assumptions

This document gives the unbroken, bidirectional requirement chain for `ECU-ZONE-ZCU` across its four canonical software components: `SWC-ZC-POWER`, `SWC-ZC-GATEWAY`, `SWC-ZC-IO` and `SWC-ZC-UPDATE`. The zone controller sits at the vehicle rim, aggregates local hardwired I/O and smart eFuse power distribution, routes CAN FD / LIN / automotive Ethernet traffic to the central HPC, and coordinates local OTA campaigns (reference ZCU-H variant with Classic partitions P1/P2 and Adaptive partition P3 plus security partition P4; ZCU-L/ZCU-P variants omit P3 per `ecus/zone-controller/architecture.md`). ASIL B(D) with ASIL B(D)+B(D) eFuse decomposition, all FTTI, task periods, current limits, debounce times, battery thresholds and 1000BASE-T1 physical-layer choice are **(illustrative)** or **(assumption)** until the project HARA, DFA, load list and OEM timing specification are approved; numeric DTC values are not allocated here. Non-goals: upstream vehicle power-mode arbitration (VCU/BCM/HPC), primary anti-pinch/window decision logic, primary authentication of external RF commands, and OEM CSMS/SUMS organisational certification (UNECE R155/R156 are type-approval management-system regulations). Repo mapping follows ASPICE 4.1 with the documented convention SWE.3 = module/detailed design and SWE.4 = code-level design and implementation constructs.

## Domain Requirements (DOM)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-ZC-001 | DOM | Zonal E/E placement: the ZCU aggregates rim sensors, actuators and power and connects to the central HPC over an automotive Ethernet backbone (1000BASE-T1 illustrative). | Reduces harness length and moves gateway/power to the physical periphery; domain-vs-zonal boundary is pragmatic (Bosch "geometrically oriented extended body domain controllers"). | QM / High | `REQ-BODY-SYS-020`, `REQ-ZC-GATEWAY-001`; `book/01-vehicle-ee-architecture/domain-vs-zonal.md` | Architecture inspection | `SCN-BODY-SYS-020` |
| DOM-ZC-002 | DOM | Vehicle power-mode intent (OFF, ACC, RUN, CRANK, SLEEP, WAKE) is arbitrated upstream by VCU/BCM/HPC; the zone applies the request and reports status within 200 ms (illustrative). | Single coordinated zone mode prevents conflicting load energisation across SWCs. | QM / High | `REQ-BODY-SYS-001`, `REQ-ZC-POWER-001` | HIL transition matrix / vehicle test | `SCN-BODY-SYS-001` |
| DOM-ZC-003 | DOM | SUMS and CSMS context: software update campaigns shall preserve safe operation, identify installed software (RXSWIN where required) and restore the previous version or a safe state; cybersecurity engineering follows ISO/SAE 21434. | UNECE R156 and ISO 24089 are OEM SUMS obligations; UNECE R155 requires a certified CSMS for vehicle type approval, not ECU-level certification. | QM / High | `REQ-BODY-SYS-030`, `REQ-BODY-SYS-016`, `REQ-ZC-UPDATE-001` | SUMS audit / inspection | `SCN-BODY-SYS-030` |
| DOM-ZC-004 | DOM | Cross-domain body functions (lighting, door, seat, wiper, HVAC, mirror) execute co-located in the zone or are forwarded to the central HPC according to variant coding; primary function logic may remain upstream. | Allows one zonal hardware platform across vehicle lines without duplicating function ownership. | QM / Medium | `REQ-BODY-SYS-029`, `REQ-ZC-IO-006`, `REQ-BODY-CLI-001`, `REQ-BODY-SEAT-001` | Variant config review / allocation equivalence test | `SCN-BODY-SYS-029`, `SCN-BODY-CLI-001` |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-ZC-001 | SWE.1 / SWE.3 | Power-mode arbitration: validate mode range and E2E, debounce wake sources 20 ms (illustrative), resolve priorities (UCM sleep veto, keep-alive retention, load-shed level) and publish to all zone SWCs and eFuse groups. | Prevents unintended sleep entry during an update and unintended energisation on a corrupted mode. | ASIL B(D) (illustrative) | `REQ-ZC-POWER-001`, `REQ-ZC-POWER-003`, `REQ-BODY-SYS-001` | SIL / HIL power-mode matrix | `SCN-ZC-POWER-001`, `SCN-ZC-POWER-005` |
| ALG-ZC-002 | SWE.1 / SWE.3 | Battery and thermal load-shed algorithm: step COMFORT_2 -> COMFORT_1 -> SAFETY_ONLY against voltage/SoC and eFuse die/board temperature with hysteresis dwell (illustrative). | Keeps safety-relevant feeders supplied and avoids oscillation at threshold boundaries. | QM / High | `REQ-ZC-POWER-006`, `REQ-ZC-POWER-007`, `REQ-BODY-SYS-011` | HIL load stepping / thermal injection | `SCN-ZC-POWER-004` |
| ALG-ZC-003 | SWE.1 / SWE.3 | Gateway routing and E2E translation: CRC-protected route table, per-signal cycle and timeout supervision (100 ms illustrative), DataID/counter/CRC check on receipt, recompute E2E on bus translation, never forward invalid protected data. | Stops corrupted or stale safety signals from crossing the zone boundary. | ASIL B (illustrative) | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-021` | HIL E2E fault injection | `SCN-ZC-GATEWAY-001`, `SCN-ZC-GATEWAY-003` |
| ALG-ZC-004 | SWE.1 / SWE.3 | IO acquisition and plausibility: digital debounce 20 ms (illustrative), analog range/filter check, LIN frame timeout after 3 missed frames (illustrative), safety drive current/position/stall monitor at 10 ms (illustrative) with stop in safe direction. | Rejects bounce, open/short sensors and stalled motors before actuation leaves safe bounds. | ASIL B(D) (illustrative) | `REQ-ZC-IO-001`, `REQ-ZC-IO-002`, `REQ-ZC-IO-003`, `REQ-ZC-IO-004` | HIL bounce / open-short / stall injection | `SCN-ZC-IO-001`, `SCN-ZC-IO-003` |
| ALG-ZC-005 | SWE.1 / SWE.3 | UCM update precondition gate: standstill 0 km/h, update-permitting power mode, SoC >= 50 percent or charger connected (illustrative), no active safety actuation, HSM signature and anti-rollback check before staging. | Ensures a campaign cannot start in a state where power loss or drive activity could leave an unsafe or unrecoverable image. | QM / High | `REQ-ZC-UPDATE-001`, `REQ-ZC-UPDATE-003`, `REQ-ZC-UPDATE-006` | HIL precondition and tamper matrix | `SCN-ZC-UPDATE-001`, `SCN-ZC-UPDATE-003` |
| ALG-ZC-006 | SWE.1 / SWE.3 | A/B bank download and rollback algorithm: inactive-bank-only chunk write with offset and CRC, resume from last committed offset, atomic swap marker, bounded trial-boot counter (3 attempts illustrative), rollback on health failure. | Makes erase, write, swap and trial boot power-fail-safe. | QM / High | `REQ-ZC-UPDATE-002`, `REQ-ZC-UPDATE-004` | HIL power-cut matrix | `SCN-ZC-UPDATE-002`, `SCN-ZC-UPDATE-004` |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-ZC-001 | SYS.2 / SWE.3 | Power-mode transition <= 200 ms (illustrative), wake-to-network-ready <= 100 ms (illustrative), sleep entry <= 1 s after 5 s NM NO_COMMUNICATION (illustrative). | Bounds vehicle wake and quiet-current behaviour. | QM / High | `REQ-ZC-POWER-001`, `REQ-ZC-POWER-002`, `REQ-ZC-POWER-003` | HIL timing measurement | `SCN-ZC-POWER-001`, `SCN-ZC-POWER-002` |
| NFR-ZC-002 | SYS.2 / SWE.3 | Safety monitor period 10 ms and software fault reaction <= 100 ms (illustrative); eFuse hardware fast trip < 1 ms (illustrative); CAN FD to CAN FD forwarding <= 20 ms (illustrative); CAN FD to SOME/IP <= 100 ms (illustrative). | Meets FTTI assumptions and bounds zonal latency contribution. | ASIL B(D) (illustrative) | `REQ-ZC-POWER-005`, `REQ-ZC-IO-003`, `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-002` | WCET analysis / HIL fault injection | `SCN-ZC-POWER-003`, `SCN-ZC-IO-003`, `SCN-ZC-GATEWAY-001` |
| NFR-ZC-003 | SYS.2 / SWE.3 | P2 WCET <= 5 ms in every 10 ms task and static RAM only with no dynamic allocation; ROM/RAM/CPU budgets to be allocated by the project (assumption). | Guarantees schedulability and freedom from heap-induced nondeterminism. | ASIL B(D) (illustrative) | `REQ-BODY-SYS-026`, `REQ-ZC-POWER-005`, `REQ-ZC-IO-003` | Static analysis / timing analysis | `SCN-ZC-POWER-003` |
| NFR-ZC-004 | SYS.2 / SWE.3 | Sleep quiescent current within the OEM-allocated share of the body budget; the 100 uA per ECU catalogue placeholder is illustrative and a ZCU with Ethernet wake and keep-alive eFuses likely needs a larger explicit allocation (assumption). | Keeps vehicle parasitic drain within the OEM target. | QM / High | `REQ-ZC-POWER-002`, `REQ-ZC-IO-009`, `REQ-BODY-SYS-005` | Bench current measurement / vehicle soak | `SCN-ZC-POWER-002`, `SCN-ZC-IO-004` |
| NFR-ZC-005 | SWE.2 / SWE.4 | Static hypervisor scheduling (illustrative): guaranteed P2 time slice per 1 ms minor cycle, P1 priority above P3/P4, interrupt rate limiting, WdgM deadline supervision and PMIC external window watchdog. | Provides temporal FFI and independent watchdog coverage. | ASIL B(D) (illustrative) | `REQ-BODY-SYS-026`, `REQ-ZC-POWER-009`, `REQ-ZC-POWER-005` | Timing fault injection / config audit | `SCN-ZC-POWER-003` |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-ZC-001 | SYS.2 / SWE.2 | CAN FD data link per ISO 11898-1/2; CRC-protected routing table with per-signal cycle/timeout supervision (100 ms illustrative), ISO-TP DoCAN and UDS P2/P2* timing preserved (routing overhead <= 10 ms per direction illustrative). | Deterministic cross-bus signal and diagnostic routing. | QM / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-004`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-015` | HIL routing matrix / diagnostic timing | `SCN-ZC-GATEWAY-001`, `SCN-ZC-GATEWAY-004` |
| IF-ZC-002 | SYS.2 / SWE.2 | LIN master per ISO 17987 / LIN 2.x with configured schedule tables (10-50 ms illustrative), frame timeout after 3 missed frames (illustrative), checksum/range check, go-to-sleep command and NAD assignment only in authenticated diagnostic session. | Integrates legacy body slaves and preserves LIN sleep current. | QM / Medium | `REQ-ZC-IO-004`, `REQ-ZC-IO-009`, `IF-ZC-IO-004` | HIL rest-bus simulation | `SCN-ZC-IO-004`, `SCN-ZC-IO-006` |
| IF-ZC-003 | SYS.2 / SWE.2 | Automotive Ethernet backbone (1000BASE-T1 illustrative; 100BASE-T1 alternative): SOME/IP R25-11 events/methods/fields/service discovery with authorised subscription, DoIP ISO 13400-2 diagnostic transport, gPTP IEEE 802.1AS time base with sync-status reporting. | Connects the zone to central HPC, OTA master and tester. | QM / High | `REQ-ZC-GATEWAY-002`, `REQ-ZC-GATEWAY-004`, `REQ-ZC-GATEWAY-005` | HIL SOME/IP, DoIP and gPTP conformance | `SCN-ZC-GATEWAY-002`, `SCN-ZC-GATEWAY-006`, `SCN-ZC-GATEWAY-007` |
| IF-ZC-004 | SYS.2 / SWE.1 | E2E protection per AUTOSAR E2E PRS R22-11 (DataID, counter, CRC) on safety-related signals and P1->P2 shared channels; invalid values are never forwarded and are replaced by configured safe defaults. | Implements ISO 26262 communication FFI and freshness checks. | ASIL B (illustrative) | `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-021`, `REQ-ZC-POWER-005` | HIL E2E CRC/counter/repetition/masquerade fault injection | `SCN-ZC-GATEWAY-003`, `SCN-ZC-POWER-003` |
| IF-ZC-005 | SYS.2 / SWE.2 | UDS ISO 14229-1 services 0x10/0x11/0x19/0x22/0x27/0x29/0x2E/0x2F/0x31/0x3E/0x85 and 0x34-0x37 programming; Dcm/Dem BSW owns the UDS server, SWCs supply data, routines and access checks; symbolic DTC classes with Dem snapshot. | Standardised diagnostics, configuration and flashing access. | QM / High | `REQ-ZC-POWER-008`, `REQ-ZC-IO-008`, `REQ-ZC-GATEWAY-004`, `REQ-ZC-UPDATE-005` | UDS conformance and negative security tests | `SCN-ZC-POWER-003`, `SCN-ZC-IO-005`, `SCN-ZC-GATEWAY-004` |
| IF-ZC-006 | SYS.2 / SWE.2 | Cross-SWC interfaces (illustrative timing): IF-ZC-POWER-004 `ZonePowerMode`/`LoadShedLevel` (on change plus 100 ms cyclic, 500 ms consumer timeout), IF-ZC-POWER-005 `LoadEnableReq` (300 ms request timeout), IF-ZC-UPDATE-006 `PowerModeHoldReq` (renew every 1 s, expiry releases hold). | Makes inter-partition timing and timeout defaults explicit. | QM / High | `IF-ZC-POWER-004`, `REQ-ZC-POWER-001`, `REQ-ZC-UPDATE-006` | Interface inspection / timeout injection | `SCN-ZC-POWER-001`, `SCN-ZC-UPDATE-005` |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-ZC-001 | SYS.1 | Safety Goal: no unintended actuation of zone safety loads (low beam, wiper, anti-pinch drive path) and no loss of the safe state on a detected feeder or drive fault. ASIL B(D) illustrative pending HARA. | Prevents hazardous motion or loss of exterior lighting caused by zonal power/IO faults. | ASIL B(D) (illustrative) / FTTI 100 ms (illustrative) | `REQ-BODY-SYS-027`, `REQ-BODY-SYS-026`, `REQ-ZC-POWER-005`, `REQ-ZC-IO-003` | HARA / FTA / HIL fault injection | `SCN-BODY-SYS-027`, `SCN-ZC-POWER-003` |
| SF-ZC-002 | SYS.2 | TSR: two independent eFuse protection elements - hardware current-limit/thermal-shutdown path plus P2 software monitor; ASIL B(D)+B(D) decomposition element with DFA and FFI evidence. | Hardware fast trip remains effective even if software or hypervisor fails. | ASIL B(D)+B(D) (illustrative) / FTTI < 1 ms hardware, 100 ms software (illustrative) | `REQ-ZC-POWER-005`, `REQ-BODY-SYS-025`, `REQ-BODY-SYS-026` | DFA / FFI audit / HIL overcurrent injection | `SCN-ZC-POWER-003` |
| SF-ZC-003 | SYS.2 | TSR: safety-relevant drive stops in the safe direction on stall, obstruction or plausibility fault with current/position feedback checked at 10 ms (illustrative) and reaction within 100 ms (illustrative). | Limits pinching/stall hazard on window and wiper paths. | ASIL B(D) (illustrative) / FTTI 100 ms (illustrative) | `REQ-ZC-IO-003`, `REQ-BODY-WIN-001`, `REQ-BODY-WIP-003` | HIL stall bench / FMEA | `SCN-ZC-IO-003`, `SCN-BODY-WIN-001` |
| SF-ZC-004 | SWE.1 | SSR: verify E2E DataID/counter/CRC before applying P1->P2 mode or load commands, range/plausibility check, timeout to safe default and Dem event reporting. | Protects P2 from corrupted, stale or replayed QM-domain requests. | ASIL B(D) (illustrative) / FTTI 100 ms (illustrative) | `REQ-ZC-GATEWAY-003`, `REQ-ZC-POWER-005`, `REQ-BODY-SYS-021` | SIL E2E fault injection | `SCN-ZC-GATEWAY-003`, `SCN-ZC-POWER-003` |
| SF-ZC-005 | SWE.3 | Module safety mechanism: dual-inverted enable/inhibit safety storage, latched fault state, single-writer bounded shared-memory channel, CRC-protected static config tables and P2-only eFuse inhibit GPIO access. | Detects single-cell corruption and prevents QM writes to the safe-state path. | ASIL B(D) (illustrative) | `REQ-ZC-POWER-005`, `REQ-ZC-POWER-009`, `REQ-BODY-SYS-026` | Unit test / configuration audit | `SCN-ZC-POWER-003` |
| SF-ZC-006 | SWE.4 | Code-level safety guard: MISRA C:2025 / CERT C patterns with E2E CRC/counter, range/debounce and dual-inverted enable checks before actuation, guarded Dem_SetEventStatus calls, no dynamic allocation and bounded loops in P2. | Ensures the compiler-visible implementation enforces the SSR. | ASIL B(D) (illustrative) | `REQ-ZC-POWER-005`, `REQ-ZC-IO-003` | Static analysis / unit test | `SCN-ZC-POWER-003`, `SCN-ZC-IO-003` |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-ZC-001 | HWE.1-HWE.3 | Smart eFuse / high-side switch array with SPI control, analog current/voltage/temperature feedback, hardware current limit and thermal shutdown independent of software; load groups safety, comfort 1, comfort 2 and keep-alive (illustrative). | Provides the independent hardware element and staged load shedding. | ASIL B(D) (illustrative) | `REQ-ZC-POWER-004`, `REQ-ZC-POWER-005`, `REQ-ZC-POWER-007` | Bench inrush / short-circuit / open-load test | `SCN-ZC-POWER-002`, `SCN-ZC-POWER-003` |
| HWE-ZC-002 | HWE.1 | KL30 reverse-polarity and load-dump protection, SBC/PMIC with external window watchdog independent of the hypervisor, lockstep safety MCU or safety island plus optional application SoC (ZCU-H). | Survives automotive supply transients and provides an independent reset path. | QM / High | `REQ-BODY-SYS-009`, `REQ-BODY-SYS-010`, `REQ-ZC-POWER-006` | Hardware design review / EMC and supply test | `SCN-ZC-POWER-004` |
| HWE-ZC-003 | HWE.2 | CAN FD transceivers per ISO 11898-2 with partial-networking wake, LIN transceivers with sleep/wake capability, automotive Ethernet PHY/switch (1000BASE-T1 illustrative) and HSM/SHE root of trust. | Hardware basis for selective wake, backbone connectivity and secure boot. | QM / High | `REQ-ZC-GATEWAY-006`, `REQ-ZC-IO-009`, `REQ-ZC-UPDATE-003` | Bench wake-current / PHY link test | `SCN-ZC-GATEWAY-005`, `SCN-ZC-IO-004` |
| HWE-ZC-004 | HWE.2 | Board thermal design keeps eFuse junction temperature within limits at worst-case ambient; board NTC and die temperature sensed into P2; enclosure/zone location (cabin vs engine bay) determines the envelope. | Avoids thermal shutdown of safety feeders under high comfort load. | QM / High | `REQ-BODY-SYS-011`, `REQ-ZC-POWER-007` | Thermal simulation / temperature soak | `SCN-ZC-POWER-004` |
| HWE-ZC-005 | HWE.3 | Hardware safety mechanisms: eFuse comparator fast trip (< 1 ms illustrative) and dedicated P2 inhibit GPIO path not dependent on HSM or hypervisor; clock/voltage monitors and boot/periodic BIST. | Keeps the safe state reachable under dependent failures. | ASIL B(D) (illustrative) | `REQ-ZC-POWER-005`, `REQ-ZC-POWER-009` | Fault injection / DFA | `SCN-ZC-POWER-003` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-ZC-001 | SYS.1 | Vehicle body power-mode coordination, deterministic sleep/wake and signal timeout handling are satisfied with the zone contribution; arbitration remains upstream. | Preserves a single vehicle power-mode owner. | QM / High | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003` | Vehicle test / HIL | `SCN-BODY-SYS-001`, `SCN-BODY-SYS-002` |
| SYS1-ZC-002 | SYS.1 | Zone safe state on detected feeder or drive fault and no unintended actuation from mixed-criticality partitions. | Vehicle-level safety goal allocation to the zone. | ASIL B(D) (illustrative) | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` | HARA / HIL fault injection | `SCN-BODY-SYS-027` |
| SYS1-ZC-003 | SYS.1 | Vehicle OTA campaign reaches a verified new version or restores the previous version / safe state with SUMS reporting and RXSWIN where required. | Meets update safety and traceability intent at vehicle level. | QM / High | `REQ-BODY-SYS-030`, `REQ-ZC-UPDATE-001`, `REQ-ZC-UPDATE-005` | SUMS audit / HIL power-cut test | `SCN-BODY-SYS-030` |
| SYS2-ZC-001 | SYS.2 | Allocate SWC-ZC-POWER to P1 plus P2 safety element, SWC-ZC-GATEWAY to P1 plus P3 (ZCU-H), SWC-ZC-IO to P1 plus P2 drive monitor, SWC-ZC-UPDATE to P3 UCM with P1 power-hold coordination. | Maps software to mixed-criticality partitions and hardware. | ASIL B(D) (illustrative) | `REQ-ZC-POWER-005`, `REQ-ZC-GATEWAY-001`, `REQ-ZC-IO-003`, `REQ-ZC-UPDATE-006` | Architecture inspection / FFI analysis | `SCN-ZC-POWER-003`, `SCN-ZC-UPDATE-005` |
| SYS2-ZC-002 | SYS.2 | Freedom from interference across memory (MMU/MPU/SMMU), timing (dedicated slice, interrupt affinity) and communication (single-writer bounded queues, E2E, timeouts) per ISO 26262-6 Annex D; no cross-partition blocking on the safety path. | QM partitions must not corrupt or delay P2. | ASIL B(D) (illustrative) | `REQ-BODY-SYS-026`, `REQ-ZC-POWER-009`, `REQ-ZC-POWER-005` | FFI audit / fault injection | `SCN-ZC-POWER-003` |
| SYS2-ZC-003 | SYS.2 | CAN FD partial networking, LIN sleep and Ethernet NM are coordinated; NM NO_COMMUNICATION for 5 s (illustrative) gates sleep entry; UCM holds a sleep veto during an active campaign. | Prevents bus false wake and sleep during update. | QM / High | `REQ-ZC-GATEWAY-006`, `REQ-ZC-POWER-002`, `REQ-ZC-UPDATE-006` | HIL NM / sleep-wake test | `SCN-ZC-GATEWAY-005`, `SCN-ZC-POWER-002` |
| SYS2-ZC-004 | SYS.2 | DoIP and CAN FD diagnostic routing enforces address/session allowlists, preserves P2/P2* timing and cannot bypass the firewall. | Diagnostics are a known attack and timing path. | QM / High | `REQ-ZC-GATEWAY-004`, `REQ-ZC-GATEWAY-008`, `REQ-BODY-SYS-015` | HIL diagnostic timing / negative test | `SCN-ZC-GATEWAY-004`, `SCN-ZC-GATEWAY-006` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-ZC-001 | SWE.1 | SWC-ZC-POWER software requirements: mode validation, eFuse soft-start and inrush control, current/voltage/temperature monitoring, battery load shedding, DTC snapshot and secured 0x2F/0x31 actuation. | Captures all observable power behaviour at software level. | ASIL B(D) (illustrative) | `REQ-ZC-POWER-001`, `REQ-ZC-POWER-004`, `REQ-ZC-POWER-008` | SIL / inspection | `SCN-ZC-POWER-001`, `SCN-ZC-POWER-003` |
| SWE1-ZC-002 | SWE.1 | SWC-ZC-GATEWAY software requirements: CRC-protected route table, E2E verify/recompute, SOME/IP proxy, DoIP/UDS routing, gPTP time sync, NM/sleep coordination and firewall allowlist/rate limits. | Defines signal, service and diagnostic software contracts. | QM / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-008` | SIL / fuzz test | `SCN-ZC-GATEWAY-001`, `SCN-ZC-GATEWAY-003` |
| SWE1-ZC-003 | SWE.1 | SWC-ZC-IO and SWC-ZC-UPDATE software requirements: IO debounce/plausibility/stall monitor and LIN master scheduling; UCM preconditions, A/B staging, signature check, rollback and audit log. | Defines safety IO and update software behaviour. | ASIL B(D) / QM (illustrative) | `REQ-ZC-IO-001`, `REQ-ZC-IO-003`, `REQ-ZC-UPDATE-001`, `REQ-ZC-UPDATE-004` | SIL / HIL | `SCN-ZC-IO-001`, `SCN-ZC-UPDATE-001` |
| SWE2-ZC-001 | SWE.2 | AUTOSAR Classic on P1/P2 with RTE/VFB sender-receiver and client-server ports; Adaptive on P3 with ara::com / ara::exec / ara::log / PHM; security partition P4 queries HSM without exposing keys. | Realises Classic/Adaptive coexistence with a clear partition boundary. | QM / High | `REQ-ZC-GATEWAY-002`, `REQ-ZC-UPDATE-003`, `REQ-BODY-SYS-018` | Software architecture inspection | `SCN-ZC-GATEWAY-002`, `SCN-ZC-UPDATE-003` |
| SWE2-ZC-002 | SWE.2 | Runnable scheduling: P1 10 ms IO/power task, 5 ms fast CAN routing task, P2 10 ms safety monitor with guaranteed 1 ms minor-cycle slice (illustrative), P3 event-driven UCM and SOME/IP proxy. | Maps SWC runnables to static timing windows. | ASIL B(D) (illustrative) | `REQ-ZC-IO-001`, `REQ-ZC-POWER-005`, `REQ-ZC-GATEWAY-001` | Timing analysis / integration test | `SCN-ZC-POWER-003`, `SCN-ZC-IO-003` |
| SWE3-ZC-001 | SWE.3 | Module design: static const route/power/config tables with CRC; runnables Zc_PowerArbitrate, Zc_GwRouteAndCheckE2E, Zc_IoAnalogPlausibility and Zc_UcmSafetyGate with explicit return codes and safe-state branches. | Provides detailed design for all four SWCs. | ASIL B(D) (illustrative) | `REQ-ZC-POWER-001`, `REQ-ZC-GATEWAY-003`, `REQ-ZC-IO-002`, `REQ-ZC-UPDATE-001` | Unit test / design inspection | `SCN-ZC-POWER-001`, `SCN-ZC-GATEWAY-003`, `SCN-ZC-UPDATE-001` |
| SWE3-ZC-002 | SWE.3 | Error handling: debounce counters, E2E state (OK / DEAD / WRONG_DATAID / REPEATED / MASQUERADE illustrative), latched safety fault, NvM configuration CRC fallback and Dem_SetEventStatus reporting with snapshot data. | Ensures deterministic degradation and diagnostic evidence. | ASIL B(D) (illustrative) | `REQ-ZC-GATEWAY-003`, `REQ-ZC-IO-005`, `REQ-ZC-POWER-009` | Unit fault-injection test | `SCN-ZC-GATEWAY-003`, `SCN-ZC-IO-005` |
| SWE4-ZC-001 | SWE.4 | MISRA C:2025 / CERT C code patterns: no malloc/free, bounded loops with compile-time bounds, explicit initialisation, fixed-width integer types, no implicit narrowing, dual-inverted safety enable and guarded Dem calls. | Prevents undefined behaviour and unsafe actuation in P2 units. | ASIL B(D) (illustrative) | `REQ-ZC-POWER-005`, `REQ-ZC-IO-003` | Static analysis / MISRA check | `SCN-ZC-POWER-003` |
| SWE4-ZC-002 | SWE.4 | Code-level update safety gate: dual-inverted atomic swap marker, bounded boot-attempt counter, inactive-bank-only write offset and CRC check before staging, no activation while power hold or preconditions are invalid. | Protects the active bank and prevents activation in an unsafe state. | QM / High | `REQ-ZC-UPDATE-002`, `REQ-ZC-UPDATE-004`, `REQ-ZC-UPDATE-006` | Static analysis / unit test | `SCN-ZC-UPDATE-002`, `SCN-ZC-UPDATE-004` |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-ZC-001 | SYS.2 / SWE.1 | Gateway firewall enforces allowlists for CAN FD identifiers, SOME/IP services and DoIP addresses plus payload format checks and rate limits; violations are dropped and sent to P4 as timestamped security events. | Contains floods, spoofing and unauthorised diagnostic traffic (DoIP has no built-in authentication). | High | `REQ-ZC-GATEWAY-008`, `REQ-BODY-SYS-016` | Fuzz / penetration test | `SCN-ZC-GATEWAY-006` |
| SEC-ZC-002 | SYS.2 / SWE.1 | Diagnostic actuation and secured reconfiguration only after SecurityAccess 0x27 or Authentication 0x29, with standstill interlock (< 5 km/h illustrative), 30 s actuation limit (illustrative) and audit log. | Prevents arbitrary actuator or configuration writes while driving. | High | `REQ-ZC-POWER-008`, `REQ-ZC-IO-008`, `REQ-ZC-GATEWAY-009`, `REQ-BODY-SYS-014` | Negative security test | `SCN-ZC-POWER-003`, `SCN-ZC-IO-005` |
| SEC-ZC-003 | SWE.1 / SWE.3 | Update authenticity, integrity and anti-rollback: verify package hash and signature against OEM keys in HSM, check monotonic version counter and HW/SW compatibility, authenticate the central OTA master session; reject tampered, downgraded and replayed packages. | Mitigates malicious or corrupted update campaigns. | High | `REQ-ZC-UPDATE-003`, `REQ-ZC-UPDATE-007`, `REQ-BODY-SYS-018` | Penetration test / HIL | `SCN-ZC-UPDATE-003`, `SCN-ZC-UPDATE-007` |
| SEC-ZC-004 | SYS.2 / SWE.3 | Secure boot, debug lock and tamper-evident non-volatile update history (campaign id, version/hash, previous/new bank, result, timestamp) surviving power loss and rollback; P4 failure disables updates but never blocks the P2 safe state. | Preserves forensic traceability and safety availability under security failure. | High | `REQ-ZC-UPDATE-009`, `REQ-BODY-SYS-016`, `REQ-BODY-SYS-018` | Inspection / power-cut test | `SCN-ZC-UPDATE-004`, `SCN-ZC-UPDATE-008` |

## Level Chains

### Functional / Algorithmic Chain

Each block gives the explicit full progression for one canonical SWC, including the HWE and SWE.2 levels.

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-ZC-101 | [SWC-ZC-POWER] Zone executes upstream vehicle power modes and provides deterministic sleep/wake and safe load de-energisation. | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003` | Vehicle test / HIL |
| SYS.2 | SYS2-ZC-101 | [SWC-ZC-POWER] P1 mode/shedding plus P2 eFuse safety element; NM NO_COMMUNICATION gate; 200 ms mode transition and 100 ms wake (illustrative). | `REQ-ZC-POWER-001`, `REQ-ZC-POWER-002`, `REQ-ZC-POWER-003` | HIL transition matrix |
| HWE | HWE-ZC-101 | [SWC-ZC-POWER] Smart eFuse array with SPI control, analog feedback, independent hardware current limit and thermal shutdown. | `REQ-ZC-POWER-004`, `REQ-ZC-POWER-005` | Bench inrush / short-circuit test |
| SWE.1 | SWE1-ZC-101 | [SWC-ZC-POWER] Validate mode range, soft-start/inrush control, battery/thermal monitoring, Dem DTC snapshot, secured 0x2F/0x31 actuation. | `REQ-ZC-POWER-004`, `REQ-ZC-POWER-006`, `REQ-ZC-POWER-008` | SIL / inspection |
| SWE.2 | SWE2-ZC-101 | [SWC-ZC-POWER] RTE ports `ZonePowerMode`, `LoadShedLevel`, `EfuseChannelCtrl`/`Status`, `LoadEnableReq`, `PowerModeHoldReq`; P1 10 ms task, P2 10 ms monitor. | `IF-ZC-POWER-002`, `IF-ZC-POWER-004`, `IF-ZC-POWER-005`, `IF-ZC-UPDATE-006` | Integration test / timing analysis |
| SWE.3 | SWE3-ZC-101 | [SWC-ZC-POWER] `Zc_PowerArbitrate` with mode debounce, UCM sleep veto, shedding order COMFORT_2 -> COMFORT_1 -> SAFETY_ONLY and dual-inverted enable/inhibit storage. | `REQ-ZC-POWER-001`, `REQ-ZC-POWER-005`, `REQ-ZC-POWER-007` | Unit test |
| SWE.4 | SWE4-ZC-101 | [SWC-ZC-POWER] MISRA C:2025 E2E CRC/counter check, range/debounce guards, dual-inverted safety word and Dem_SetEventStatus before any eFuse energisation. | `REQ-ZC-POWER-005`, `REQ-ZC-POWER-009` | Static analysis / unit test |
| SYS.1 | SYS1-ZC-201 | [SWC-ZC-GATEWAY] Vehicle signals, diagnostics and services cross the zone boundary with defined supervision, timeout and safe defaults. | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-022` | HIL routing matrix |
| SYS.2 | SYS2-ZC-201 | [SWC-ZC-GATEWAY] P1 CAN FD/LIN routing and NM; P3 SOME/IP proxy and gPTP (ZCU-H); firewall allowlist; bus-off containment and CanSM recovery. | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-006`, `REQ-ZC-GATEWAY-007`, `REQ-ZC-GATEWAY-008` | HIL bus-off / NM / fuzz test |
| HWE | HWE-ZC-201 | [SWC-ZC-GATEWAY] ISO 11898-2 CAN FD partial-networking transceivers, ISO 17987 LIN transceivers and 1000BASE-T1 Ethernet PHY/switch (illustrative). | `REQ-ZC-GATEWAY-006`, `REQ-BODY-SYS-004` | Bench wake / PHY link test |
| SWE.1 | SWE1-ZC-201 | [SWC-ZC-GATEWAY] CRC-protected routing table, per-signal cycle/timeout supervision, E2E verify/recompute, DoIP/UDS routing, authorised SOME/IP and rate limits. | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-004`, `REQ-ZC-GATEWAY-008` | SIL / fuzz test |
| SWE.2 | SWE2-ZC-201 | [SWC-ZC-GATEWAY] AUTOSAR PduR/Com/CanIf/LinIf/CanSM/Dcm in P1, ara::com service proxy in P3, bounded shared-memory queue, 5 ms fast routing task. | `IF-ZC-GATEWAY-001`, `IF-ZC-GATEWAY-002`, `IF-ZC-GATEWAY-004` | Integration test / timing analysis |
| SWE.3 | SWE3-ZC-201 | [SWC-ZC-GATEWAY] `Zc_GwRouteAndCheckE2E`: static const route table, DataID/counter/CRC verification, translation with E2E recomputation, safe-default substitution on timeout. | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-009` | Unit fault-injection test |
| SWE.4 | SWE4-ZC-201 | [SWC-ZC-GATEWAY] Bounded loop over <= 16 static route entries (illustrative), no dynamic allocation, explicit CRC/counter and allowlist check before `Rte_Write_*` or `ara::com` publish. | `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-008` | Static analysis / unit test |
| SYS.1 | SYS1-ZC-301 | [SWC-ZC-IO] Acquire rim inputs, drive local actuators and protect occupants on safety-relevant body paths. | `REQ-BODY-WIN-001`, `REQ-BODY-WIP-003`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` | HIL / vehicle test |
| SYS.2 | SYS2-ZC-301 | [SWC-ZC-IO] P1 acquisition, debounce and LIN master; P2 drive/stall monitor; local-or-forwarded execution selected by variant coding. | `REQ-ZC-IO-001`, `REQ-ZC-IO-003`, `REQ-ZC-IO-004`, `REQ-ZC-IO-006` | HIL / bench motor test |
| HWE | HWE-ZC-301 | [SWC-ZC-IO] Hardwired switch and NTC/potentiometer inputs, high-side/PWM motor drivers with current sense, LIN transceivers. | `REQ-ZC-IO-002`, `REQ-ZC-IO-003`, `REQ-ZC-IO-005` | Bench open/short/stall test |
| SWE.1 | SWE1-ZC-301 | [SWC-ZC-IO] 20 ms debounce (illustrative), analog range/plausibility, 3-frame LIN timeout (illustrative), 10 ms motor stall monitor, degraded substitution and secured 0x2F/0x31 control. | `REQ-ZC-IO-001`, `REQ-ZC-IO-002`, `REQ-ZC-IO-005`, `REQ-ZC-IO-008` | SIL / HIL fault injection |
| SWE.2 | SWE2-ZC-301 | [SWC-ZC-IO] IoHwAb/ADC/PWM/DIO/LinIf BSW, RTE ports `LinMasterFrame`, `IoFaultStatus`, `LoadEnableReq`; P1 10 ms task and P2 safety drive monitor. | `IF-ZC-IO-004`, `IF-ZC-IO-006`, `IF-ZC-POWER-005` | Integration test |
| SWE.3 | SWE3-ZC-301 | [SWC-ZC-IO] `Zc_IoAnalogPlausibility` and drive monitor with debounce counters, substitute values, stuck/open/short detection and Dem snapshot. | `REQ-ZC-IO-002`, `REQ-ZC-IO-003`, `REQ-ZC-IO-005` | Unit test |
| SWE.4 | SWE4-ZC-301 | [SWC-ZC-IO] Fixed-width unsigned comparisons, explicit bounds checks and safe-direction stop before PWM update; guarded Dem reporting without dynamic allocation. | `REQ-ZC-IO-003`, `REQ-ZC-IO-005` | Static analysis / unit test |
| SYS.1 | SYS1-ZC-401 | [SWC-ZC-UPDATE] Vehicle OTA campaign preserves safety, identifies software and restores previous version or safe state on failure. | `REQ-BODY-SYS-030`, `REQ-BODY-SYS-016`, `REQ-BODY-SYS-018` | SUMS audit / HIL power-cut test |
| SYS.2 | SYS2-ZC-401 | [SWC-ZC-UPDATE] P3 UCM campaign with HSM signature/anti-rollback checks, P1 power-hold coordination and Classic bootloader/FOTA path for P1/P2. | `REQ-ZC-UPDATE-001`, `REQ-ZC-UPDATE-003`, `REQ-ZC-UPDATE-006` | HIL precondition / tamper test |
| HWE | HWE-ZC-401 | [SWC-ZC-UPDATE] HSM/SHE root of trust, dual A/B flash banks, non-volatile swap marker and battery/charger sensing via KL30 and SBC. | `REQ-ZC-UPDATE-003`, `REQ-ZC-UPDATE-004`, `REQ-ZC-UPDATE-006` | Bench power-cut / HSM test |
| SWE.1 | SWE1-ZC-401 | [SWC-ZC-UPDATE] Standstill/SoC/power-mode preconditions, inactive-bank-only chunk CRC and resume, signature verification, atomic activation, trial boot and rollback, RXSWIN and audit history. | `REQ-ZC-UPDATE-001`, `REQ-ZC-UPDATE-002`, `REQ-ZC-UPDATE-004`, `REQ-ZC-UPDATE-005`, `REQ-ZC-UPDATE-009` | SIL / HIL power-cut matrix |
| SWE.2 | SWE2-ZC-401 | [SWC-ZC-UPDATE] Adaptive UCM/PHM/StateManagement on P3, ara::com `UpdateStatus` and `PowerModeHoldReq` to P1, HSM crypto via P4, secure channel to OTA master. | `IF-ZC-UPDATE-003`, `IF-ZC-UPDATE-006`, `REQ-ZC-UPDATE-007` | Integration / penetration test |
| SWE.3 | SWE3-ZC-401 | [SWC-ZC-UPDATE] `Zc_UcmSafetyGate` evaluates preconditions, power-hold validity, signature and anti-rollback; campaign state machine with bounded 3-attempt trial boot (illustrative). | `REQ-ZC-UPDATE-001`, `REQ-ZC-UPDATE-004`, `REQ-ZC-UPDATE-006` | Unit test |
| SWE.4 | SWE4-ZC-401 | [SWC-ZC-UPDATE] Dual-inverted atomic swap marker, monotonic counter check, inactive-bank offset bounds and CRC check before marking staged; no activation while hold is expired. | `REQ-ZC-UPDATE-002`, `REQ-ZC-UPDATE-004`, `REQ-ZC-UPDATE-009` | Static analysis / unit test |

### Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| HWE | HWE-ZC-105 | Hardware eFuse comparator fast trip independent of software as the decomposed safety element (illustrative < 1 ms). | ASIL B(D) (illustrative) / FTTI < 1 ms (illustrative) | `REQ-ZC-POWER-005`, `REQ-BODY-SYS-025` | Bench short-circuit fault injection |
| SYS.1 | SF-ZC-101 | Safety Goal: no unintended actuation of zone safety loads and no loss of safe state on detected feeder or drive fault (illustrative pending HARA). | ASIL B(D) (illustrative) / FTTI 100 ms (illustrative) | `REQ-BODY-SYS-027`, `REQ-BODY-SYS-026` | HARA / FTA / HIL fault injection |
| SYS.2 | SF-ZC-102 | TSR: ASIL B(D)+B(D) eFuse decomposition with hardware comparator fast trip independent of P2 software monitor; DFA and FFI evidence for shared PMIC, clock, hypervisor and SPI bus. | ASIL B(D)+B(D) (illustrative) / FTTI < 1 ms hardware, 100 ms software (illustrative) | `REQ-ZC-POWER-005`, `REQ-BODY-SYS-025`, `REQ-BODY-SYS-026` | DFA / FFI audit / HIL overcurrent injection |
| SWE.1 | SF-ZC-103 | SSR: E2E DataID/counter/CRC and plausibility check on P1->P2 mode/load requests, bounded timeout to safe default, Dem reporting; drive stop in safe direction on stall. | ASIL B(D) (illustrative) / FTTI 100 ms (illustrative) | `REQ-ZC-POWER-005`, `REQ-ZC-IO-003`, `REQ-ZC-GATEWAY-003` | SIL E2E and stall fault injection |
| SWE.3 | SF-ZC-104 | Module safety mechanism: dual-inverted safety enable/inhibit words, latched fault state, single-writer E2E channel, CRC-protected static config and P2-only inhibit GPIO. | ASIL B(D) (illustrative) | `REQ-ZC-POWER-005`, `REQ-ZC-POWER-009` | Unit test / configuration audit |
| SWE.4 | SF-ZC-105 | Defensive code guard: verify E2E CRC/counter, range/debounce and complementary enable/inhibit words before actuation; no malloc/free or unbounded loops in P2. | ASIL B(D) (illustrative) | `REQ-ZC-POWER-005`, `REQ-ZC-IO-003` | MISRA C:2025 static analysis / unit test |

### Non-Functional / Interface Chain

| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SWE.2 | IF-ZC-101 | RTE/VFB sender-receiver and client-server ports in P1/P2 plus ara::com service interfaces in P3; static bounded shared-memory queues with no dynamic allocation on the safety path. | `IF-ZC-POWER-004`, `IF-ZC-GATEWAY-004`, `REQ-BODY-SYS-026` | Interface inspection / integration test |
| SYS.1 | NFR-ZC-101 | Vehicle wake-to-function and power-mode response within the OEM-allocated body timing budget (100 ms / 200 ms illustrative). | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-003` | Vehicle / HIL timing measurement |
| SYS.2 | NFR-ZC-102 | CAN FD to CAN FD <= 20 ms (illustrative), CAN FD to SOME/IP <= 100 ms (illustrative), DoIP routing overhead <= 10 ms per direction (illustrative), P2/P2* preserved. | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-002`, `REQ-ZC-GATEWAY-004` | HIL timing measurement |
| SWE.1 | NFR-ZC-103 | 10 ms safety monitor period, 20 ms input debounce and 100 ms signal timeout (illustrative); static RAM only in P2 (no dynamic allocation). | `REQ-ZC-POWER-005`, `REQ-ZC-IO-001`, `REQ-ZC-GATEWAY-001` | SIL / static analysis |
| SWE.3 | NFR-ZC-104 | P2 runnable WCET <= 5 ms in 10 ms task (illustrative); bounded route table <= 16 entries (illustrative); static const tables with CRC. | `REQ-BODY-SYS-026`, `REQ-ZC-GATEWAY-009`, `REQ-ZC-POWER-005` | Timing analysis / unit test |
| SWE.4 | NFR-ZC-105 | Fixed-width integer arithmetic, compile-time loop bounds, explicit initialisation and guarded Dem_SetEventStatus calls in all safety-related C units. | `REQ-ZC-POWER-005`, `REQ-ZC-IO-003` | MISRA C:2025 / CERT C static analysis |

### Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| SYS.3 | SYS2-ZC-103 | ASPICE SYS.3 allocation of system requirements to ECU-ZONE-ZCU hardware elements, P1/P2/P3/P4 partitions and CAN FD / LIN / 1000BASE-T1 networks. | `REQ-ZC-POWER-005`, `REQ-ZC-GATEWAY-001`, `REQ-ZC-IO-003`, `REQ-ZC-UPDATE-006` | Architecture allocation review |
| DOM | DOM-ZC-101 | Zonal E/E places gateway, I/O and power distribution at the vehicle rim with an Ethernet backbone to the central HPC; UNECE R156 / ISO 24089 frame OTA and R155 / ISO/SAE 21434 frame security. | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-030`, `REQ-BODY-SYS-016` | Architecture review / SUMS inspection |
| SYS.1 | SYS1-ZC-102 | Vehicle requires coordinated power modes, deterministic sleep/wake and safe state on detected body faults with OTA fallback. | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-030` | Vehicle test / HARA |
| SYS.2 | SYS2-ZC-102 | Allocate smart eFuse groups, safety MCU/SoC partitions, CAN FD / LIN / 1000BASE-T1 transceivers and HSM; FFI across memory, timing and communication. | `REQ-ZC-POWER-005`, `REQ-ZC-GATEWAY-001`, `REQ-BODY-SYS-026` | FFI audit / HIL |
| HWE.1 | HWE-ZC-102 | KL30 supply with reverse-polarity and load-dump protection, SBC/PMIC with external window watchdog, lockstep safety MCU and HSM/SHE. | `REQ-BODY-SYS-009`, `REQ-ZC-POWER-006`, `REQ-ZC-UPDATE-003` | Hardware review / supply transient test |
| HWE.2 | HWE-ZC-103 | eFuse array with SPI control and analog current/voltage/temperature feedback; CAN FD, LIN and Ethernet PHY/switch; board NTC thermal sensing and A/B flash. | `REQ-ZC-POWER-004`, `REQ-ZC-POWER-007`, `REQ-ZC-GATEWAY-006`, `REQ-ZC-UPDATE-002` | Bench / thermal test |
| HWE.3 | HWE-ZC-104 | Independent hardware comparator fast trip (< 1 ms illustrative) and dedicated P2 inhibit GPIO, BIST and clock/voltage monitors as the decomposed safety element. | `REQ-ZC-POWER-005`, `REQ-ZC-POWER-009` | Fault injection / DFA |

## Vehicle-to-Stack Context Diagram

Traces `DOM-ZC-001`, `DOM-ZC-003`, `SYS1-ZC-101`, `SYS1-ZC-201`, `SYS1-ZC-301`, `SYS1-ZC-401` down to `SWE4-ZC-101`/`201`/`301`/`401`.

```mermaid
flowchart TD
    V["Vehicle / Driver / OEM OTA backend"] --> DOM["DOM: zonal E/E intent, UNECE R156, R155"]
    DOM --> S1["SYS.1: power mode, safe state, E2E, SUMS"]
    S1 --> S2["SYS.2: ECU and partition allocation, FFI"]
    S2 --> ECU["ECU-ZONE-ZCU: safety MCU and application SoC"]
    ECU --> HW["HWE: KL30, eFuse array, CAN FD / LIN / 1000BASE-T1 PHY, HSM"]
    ECU --> SWC["SWC-ZC-POWER / GATEWAY / IO / UPDATE"]
    HW --> SWC
    SWC --> RTE["AUTOSAR RTE / VFB and ara::com"]
    RTE --> MOD["SWE.3 runnables, state machines, CRC tables"]
    MOD --> CODE["SWE.4 MISRA C:2025 guards and Dem reporting"]
```

## System Architecture Diagram

Traces `SYS2-ZC-001`, `SYS2-ZC-002`, `HWE-ZC-001`, `HWE-ZC-003`, `IF-ZC-001`, `IF-ZC-002`, `IF-ZC-003` and the safe-state path of `SF-ZC-002`.

```mermaid
flowchart LR
    subgraph RIM["Vehicle zone rim"]
        SW["Hardwired switches and analog NTC sensors"]
        LINN["LIN slaves: rain-light sensor, HVAC panel, seat panel, mirror"]
        CANN["CAN FD body bus and other body ECUs"]
        LOAD["Zone loads: lamps, wiper, seat heater, blower, pumps"]
    end
    subgraph ZCU["ECU-ZONE-ZCU"]
        PHY["1000BASE-T1 Ethernet PHY and switch"]
        TRX["CAN FD and LIN transceivers"]
        P1["Classic P1: POWER, GATEWAY, IO"]
        P2["Classic P2: safety monitor and eFuse inhibit"]
        P3["Adaptive P3: SOME/IP proxy and UCM"]
        P4["Security P4 and HSM"]
        EF["Smart eFuse array with HW fast trip"]
        SBC["SBC / PMIC and external watchdog"]
    end
    KL30["KL30 battery with reverse polarity and load dump protection"] --> EF
    KL30 --> SBC
    SBC --> P1
    SBC --> P2
    SBC --> P3
    P1 <-->|"E2E protected shared memory channel"| P2
    P1 <-->|"bounded queue"| P3
    P4 <-->|"policy and crypto verdicts"| P1
    P4 <-->|"policy and crypto verdicts"| P3
    P2 -->|"dedicated inhibit pin - safe state path"| EF
    EF --> LOAD
    EF -.->|"current voltage temperature feedback"| P2
    SW --> P1
    LINN <--> TRX
    TRX <--> P1
    CANN <--> TRX
    PHY <--> P3
    PHY <--> P1
    HPC["Central HPC and OTA master"] <-->|"1000BASE-T1 backbone"| PHY
```

## Functional and Algorithmic Flow Diagram

Decision gates and safe-state branch for `ALG-ZC-001` through `ALG-ZC-006`, `IF-ZC-004`, `SF-ZC-004` and `SWE3-ZC-001`.

```mermaid
flowchart TD
    IN["Inputs: mode request, CAN FD / LIN / SOME/IP, IO, OTA package"] --> V{"Range and E2E CRC / counter valid?"}
    V -->|"no"| SF["Safe state: substitute default, stop unsafe drive, Dem DTC"]
    V -->|"yes"| DB{"Debounce and plausibility pass?"}
    DB -->|"no"| SF
    DB -->|"yes"| PW["Power-mode arbitration and priority check"]
    PW --> UCM{"OTA safety gate: standstill, SoC, power hold, signature?"}
    UCM -->|"no"| ABORT["Reject campaign; active A/B bank unchanged"]
    UCM -->|"yes"| ROUTE["Gateway E2E recompute, IO mapping, inactive bank staging"]
    ROUTE --> MON["10 ms safety monitor: eFuse current, thermal, drive stall"]
    MON --> LIM{"Limit or timeout exceeded?"}
    LIM -->|"yes"| SF
    LIM -->|"no"| OUT["Apply command and publish status with gPTP timestamp"]
    SF --> REC["Recovery: hysteresis, healing, CanSM retry, bootloader rollback"]
```

## Interaction Sequence Diagram

Traces `REQ-ZC-UPDATE-006`, `REQ-ZC-POWER-005`, `REQ-ZC-GATEWAY-003`, `REQ-ZC-UPDATE-004` and `SEC-ZC-003` with two injected faults: E2E/power-mode corruption and power cut during trial boot.

```mermaid
sequenceDiagram
    participant OTA as OTA Master / Tester
    participant HPC as Central HPC
    participant P3 as ECU P3 SWC-ZC-UPDATE
    participant P1 as ECU P1 POWER / GATEWAY / IO
    participant P2 as ECU P2 Safety Element
    participant RTE as RTE / ara com
    participant DEM as Dem / Dcm
    OTA->>HPC: Start authenticated campaign
    HPC->>P3: UCM transfer to inactive A/B bank
    P3->>P1: PowerModeHoldReq and sleep veto
    P1->>P2: E2E protected mode and load request
    P2-->>P1: E2E status OK
    Note over P1,P2: Fault injection 1 - E2E CRC error on power mode channel
    P2-->>P1: E2E invalid - inhibit eFuse safe state
    P2->>DEM: Report feeder and E2E fault snapshot
    P1-->>P3: Power hold rejected - abort before activation
    P3-->>HPC: Campaign rejected - active bank unchanged
    Note over HPC,P3: Fault injection 2 - power cut during trial boot
    HPC->>P3: Retry campaign after preconditions restored
    P3->>RTE: Verify signature and anti-rollback via HSM
    RTE->>P3: Package verified - atomic swap marker set
    P3-->>HPC: Confirm image or rollback after 3 boot attempts
    P3->>DEM: Log campaign result and RXSWIN
```

## SWC and Software Architecture Diagram

Classic/Adaptive coexistence, RTE/VFB and runnable allocation for `SWE2-ZC-001`, `SWE2-ZC-002`, `IF-ZC-006` and `SEC-ZC-001`.

```mermaid
flowchart TD
    subgraph CLASSIC["AUTOSAR Classic - safety MCU or safety island"]
        APP1["SWC-ZC-POWER P1: Zc_PowerArbitrate, Zc_LoadShed"]
        APP2["SWC-ZC-GATEWAY P1: Zc_GwRoute, Zc_NmCoord"]
        APP3["SWC-ZC-IO P1: Zc_DiDebounce, Zc_LinMaster"]
        SAF1["SWC-ZC-POWER P2: Zc_EfuseSafetyMonitor"]
        SAF2["SWC-ZC-IO P2: Zc_DriveStallMonitor"]
        RTE["AUTOSAR RTE and VFB"]
        BSW["BSW: Com, PduR, CanIf, LinIf, CanSM, Dcm, Dem, NvM, WdgM"]
        MCAL["MCAL and IoHwAb: ADC, PWM, SPI, DIO"]
    end
    subgraph ADAPTIVE["AUTOSAR Adaptive - application SoC, Type 1 hypervisor"]
        UCM["SWC-ZC-UPDATE P3: UCM campaign and A/B activation"]
        GW3["SWC-ZC-GATEWAY P3: SOME/IP proxy and gPTP"]
        ARA["ara::com, ara::exec, ara::log, PHM"]
        SEC["P4 security partition and HSM crypto"]
    end
    APP1 --> RTE
    APP2 --> RTE
    APP3 --> RTE
    SAF1 --> RTE
    SAF2 --> RTE
    RTE --> BSW
    BSW --> MCAL
    UCM --> ARA
    GW3 --> ARA
    ARA <-->|"bounded shared memory queue"| RTE
    ARA <-->|"policy verdicts"| SEC
```

## State Flow and State Machine

Zone power-mode state machine for `ALG-ZC-001`, `ALG-ZC-005`, `NFR-ZC-001`, `REQ-ZC-POWER-001` and `REQ-ZC-UPDATE-006`; all timing values are (illustrative).

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> WAKE: valid wake source after 20 ms debounce
    WAKE --> RUN: mode request RUN and E2E valid
    WAKE --> ACC: mode request ACC and E2E valid
    WAKE --> SLEEP: no wake source and NM no communication
    RUN --> CRANK: crank request and voltage profile valid
    CRANK --> RUN: crank end and voltage recovered
    RUN --> ACC: ACC request and power hold inactive
    ACC --> SLEEP_PREP: NM no communication for 5 s
    RUN --> SLEEP_PREP: NM no communication for 5 s
    SLEEP_PREP --> SLEEP: outputs parked and eFuses open
    SLEEP_PREP --> WAKE: wake source or UCM sleep veto
    SLEEP --> WAKE: wake source validated
    RUN --> UPDATE_HOLD: UCM power hold and preconditions OK
    UPDATE_HOLD --> RUN: campaign complete or hold expired
    UPDATE_HOLD --> DEGRADED: battery below abort threshold
    RUN --> DEGRADED: feeder or drive fault latched
    DEGRADED --> SAFE_STATE: safety monitor trip or E2E invalid
    DEGRADED --> RUN: hysteresis recovery and fault cleared
    SAFE_STATE --> WAKE: reset and re-test passed
```

## Module Design and Code-Level Design

**SWE.3 module contract (illustrative budgets; mapped to `SWE3-ZC-001`, `SWE3-ZC-002`):**

| Runnable / SWC | Partition and period | Ports | Internal static data | Error handling and return codes | Budget (illustrative) |
|---|---|---|---|---|---|
| `Zc_PowerArbitrate` / `SWC-ZC-POWER` | P1/P2, 10 ms | `Rte_Read_ZonePowerMode`, `Rte_Read_PowerModeHoldReq`, `Rte_Write_LoadShedLevel`, `Rte_Write_EfuseChannelCtrl` | `Zc_PowerStateType` debounce counters; `Zc_SafetyEnableType` dual-inverted words; static const shed table with CRC | `ZC_RET_OK`, `ZC_RET_E2E_FAIL`, `ZC_RET_RANGE`, `ZC_RET_DEBOUNCE`, `ZC_RET_SAFE`; Dem event on failure | WCET <= 5 ms, static RAM <= 256 byte |
| `Zc_GwRouteAndCheckE2E` / `SWC-ZC-GATEWAY` | P1, 5 ms; P3 event | `Rte_Read_CanFdFrame`, `Rte_Write_RoutedSignal`, `ara::com` SOME/IP events | static const 16-entry route table with CRC; per-signal last counter and timeout tick | E2E state OK / DEAD / WRONG_DATAID / REPEATED / MASQUERADE; safe-default substitution and Dem event | WCET <= 3 ms, 16 static entries |
| `Zc_IoAnalogPlausibility` and `Zc_DriveStallMonitor` / `SWC-ZC-IO` | P1/P2, 10 ms | `Rte_Read_DiRaw`, `Rte_Read_AdcMv`, `Rte_Read_MotorCurrent`, `Rte_Write_PwmCmd`, `Rte_Write_IoFaultStatus` | per-channel 8-bit debounce counter, filtered mV, latched fault mask | Range/stuck/open/short/stall detection, substitute value, safe-direction stop, Dem snapshot | WCET <= 4 ms, static RAM <= 512 byte |
| `Zc_UcmSafetyGate` / `SWC-ZC-UPDATE` | P3, event | `Rte_Write_PowerModeHoldReq`, `ara::com` `UpdateStatus`, HSM verify client | atomic dual-inverted swap marker, boot-attempt counter, campaign record | Reject on failed precondition, signature, anti-rollback or expired hold; rollback on trial-boot failure; NvM audit log | Non-real-time; bounded by power hold |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C aligned, illustrative - `SWE4-ZC-001`, `SWE4-ZC-002`, `SF-ZC-006`):**

```c
/* Static allocation, bounded loops, explicit init, dual-inverted safety storage. */
#include <stdint.h>
#include <stdbool.h>

#define ZC_E2E_DATA_ID_PWR      (0x1021U)
#define ZC_E2E_DATA_ID_GW       (0x1022U)
#define ZC_E2E_MAX_DELTA        (2U)
#define ZC_MODE_SLEEP           (5U)
#define ZC_DBC_REQ_CNT          (2U)
#define ZC_ANALOG_MIN_MV        (450U)
#define ZC_ANALOG_MAX_MV        (4950U)
#define ZC_UCM_MIN_SOC_PERCENT  (50U)
#define ZC_CFG_CRC_SEED         (0xFFFFU)

typedef enum {
    ZC_RET_OK       = 0,
    ZC_RET_E2E_FAIL = 1,
    ZC_RET_RANGE    = 2,
    ZC_RET_DEBOUNCE = 3,
    ZC_RET_SAFE     = 4
} Zc_ReturnType;

typedef struct {
    uint16_t u16_DataId;
    uint8_t  u8_Counter;
    uint8_t  u8_Mode;
    uint16_t u16_Crc;
} Zc_PowerModePduType;

typedef struct {
    uint8_t  u8_DebounceCnt;
    uint8_t  u8_LastRawMode;
    bool     b_PowerHoldValid;
} Zc_PowerStateType;

/* Dual-inverted safety storage: both words must be complementary before actuation. */
typedef struct {
    uint16_t u16_Enable;
    uint16_t u16_Inhibit;
} Zc_SafetyEnableType;

static Zc_PowerStateType   s_PowerState = { 0U, 0U, false };
static Zc_SafetyEnableType s_SafeEnable = { 0x0000U, 0xFFFFU };

static uint16_t Zc_CalcCrc16(const uint8_t *pu8_Data, uint8_t u8_Len)
{
    uint16_t u16_Crc = ZC_CFG_CRC_SEED;
    uint8_t  u8_Idx;
    for (u8_Idx = 0U; u8_Idx < u8_Len; ++u8_Idx)
    {
        u16_Crc ^= (uint16_t)pu8_Data[u8_Idx];
        u16_Crc = (uint16_t)((u16_Crc << 1) ^
                  (((u16_Crc & 0x8000U) != 0U) ? 0x1021U : 0U));
    }
    return u16_Crc;
}

/* SWE.3: Zc_GwCheckE2E (P1) - verify DataID, bounded counter delta and CRC. */
static Zc_ReturnType Zc_GwCheckE2E(uint16_t u16_DataId, uint8_t u8_Counter,
                                   uint8_t u8_LastCounter, uint16_t u16_Crc,
                                   const uint8_t *pu8_Payload, uint8_t u8_Len)
{
    Zc_ReturnType e_Ret = ZC_RET_E2E_FAIL;
    uint8_t u8_Delta;
    if (pu8_Payload != NULL)
    {
        if ((u16_DataId != ZC_E2E_DATA_ID_GW) ||
            (Zc_CalcCrc16(pu8_Payload, u8_Len) != u16_Crc))
        {
            e_Ret = ZC_RET_E2E_FAIL;
        }
        else
        {
            u8_Delta = (uint8_t)((u8_Counter - u8_LastCounter) & 0x0FU);
            if ((u8_Delta == 0U) || (u8_Delta > ZC_E2E_MAX_DELTA))
            {
                e_Ret = ZC_RET_E2E_FAIL;
            }
            else
            {
                e_Ret = ZC_RET_OK;
            }
        }
    }
    return e_Ret;
}

/* SWE.3: Zc_PowerArbitrate (P2, 10 ms) - E2E, debounce, UCM sleep veto, dual-inverted gate. */
static Zc_ReturnType Zc_PowerArbitrate(const Zc_PowerModePduType *pst_Rx,
                                       Zc_SafetyEnableType *pst_Out)
{
    Zc_ReturnType e_Ret = ZC_RET_SAFE;
    uint8_t au8_Payload[2];

    if ((pst_Rx != NULL) && (pst_Out != NULL))
    {
        au8_Payload[0] = pst_Rx->u8_Mode;
        au8_Payload[1] = pst_Rx->u8_Counter;
        if ((pst_Rx->u16_DataId != ZC_E2E_DATA_ID_PWR) ||
            (Zc_CalcCrc16(au8_Payload, 2U) != pst_Rx->u16_Crc))
        {
            e_Ret = ZC_RET_E2E_FAIL;
        }
        else if (pst_Rx->u8_Mode > ZC_MODE_SLEEP)
        {
            e_Ret = ZC_RET_RANGE;
        }
        else
        {
            if (pst_Rx->u8_Mode == s_PowerState.u8_LastRawMode)
            {
                if (s_PowerState.u8_DebounceCnt < 0xFFU)
                {
                    s_PowerState.u8_DebounceCnt++;
                }
            }
            else
            {
                s_PowerState.u8_LastRawMode = pst_Rx->u8_Mode;
                s_PowerState.u8_DebounceCnt = 1U;
            }
            if (s_PowerState.u8_DebounceCnt >= ZC_DBC_REQ_CNT)
            {
                if ((pst_Rx->u8_Mode == ZC_MODE_SLEEP) &&
                    (s_PowerState.b_PowerHoldValid == true))
                {
                    e_Ret = ZC_RET_SAFE;
                }
                else
                {
                    pst_Out->u16_Enable  = (uint16_t)(0x5A5AU | (uint16_t)pst_Rx->u8_Mode);
                    pst_Out->u16_Inhibit = (uint16_t)(~pst_Out->u16_Enable);
                    e_Ret = ZC_RET_OK;
                }
            }
            else
            {
                e_Ret = ZC_RET_DEBOUNCE;
            }
        }
        if (e_Ret != ZC_RET_OK)
        {
            s_SafeEnable.u16_Enable  = 0x0000U;
            s_SafeEnable.u16_Inhibit = 0xFFFFU;
            pst_Out->u16_Enable      = s_SafeEnable.u16_Enable;
            pst_Out->u16_Inhibit     = s_SafeEnable.u16_Inhibit;
            (void)Dem_SetEventStatus(ZC_DEM_E2E_POWER_MODE, DEM_EVENT_STATUS_FAILED);
        }
        else
        {
            (void)Dem_SetEventStatus(ZC_DEM_E2E_POWER_MODE, DEM_EVENT_STATUS_PASSED);
        }
    }
    return e_Ret;
}

/* SWE.3: Zc_IoAnalogPlausibility (P1, 10 ms) - range check before signal publication. */
static Zc_ReturnType Zc_IoAnalogPlausibility(uint16_t u16_RawMv, uint16_t *pu16_SafeValue)
{
    Zc_ReturnType e_Ret = ZC_RET_OK;
    if (pu16_SafeValue == NULL)
    {
        e_Ret = ZC_RET_RANGE;
    }
    else if ((u16_RawMv < ZC_ANALOG_MIN_MV) || (u16_RawMv > ZC_ANALOG_MAX_MV))
    {
        *pu16_SafeValue = ZC_ANALOG_MIN_MV;
        (void)Dem_SetEventStatus(ZC_DEM_IO_PLAUS, DEM_EVENT_STATUS_FAILED);
        e_Ret = ZC_RET_RANGE;
    }
    else
    {
        *pu16_SafeValue = u16_RawMv;
        (void)Dem_SetEventStatus(ZC_DEM_IO_PLAUS, DEM_EVENT_STATUS_PASSED);
    }
    return e_Ret;
}

/* SWE.3: Zc_UcmSafetyGate (P3) - no activation without preconditions and power hold. */
static bool Zc_UcmSafetyGate(bool b_Standstill, uint8_t u8_SocPercent,
                             bool b_PowerHold, bool b_SignatureOk,
                             uint32_t u32_AntiRollback, uint32_t u32_MinVersion)
{
    bool b_Gate = false;
    if ((b_Standstill == true) && (b_PowerHold == true) &&
        (b_SignatureOk == true) && (u8_SocPercent >= ZC_UCM_MIN_SOC_PERCENT) &&
        (u32_AntiRollback >= u32_MinVersion))
    {
        b_Gate = true;
    }
    else
    {
        (void)Dem_SetEventStatus(ZC_DEM_UPDATE_PRECOND, DEM_EVENT_STATUS_FAILED);
    }
    return b_Gate;
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ASPICE 4.1 defines SYS.1-SYS.5, SWE.1-SWE.6 and HWE.1-HWE.4; repository convention uses SWE.3 = module design and SWE.4 = code-level design. | [Automotive SPICE](https://www.automotivespice.com/) - accessed 2026-12-26; `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` | Standard |
| ISO 26262:2018 HARA (Part 3), software and FFI (Part 6), ASIL decomposition (Part 9); ISO 21448:2022 SOTIF. | [ISO 26262-3](https://www.iso.org/standard/68385.html), [ISO 26262-6](https://www.iso.org/standard/68388.html), [ISO 26262-9](https://www.iso.org/standard/68391.html), [ISO 21448](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 | Standard |
| ISO 24089:2023 covers organisational and project-level software update engineering without prescribing a technology; UNECE R156 is an OEM SUMS type-approval management-system obligation, not an ECU certificate. | [ISO 24089:2023](https://www.iso.org/standard/77796.html), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [VCA CSMS/SUMS guidance](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) - accessed 2026-12-25 | Standard / Reference |
| ISO/SAE 21434:2021 cybersecurity engineering and UNECE R155 CSMS frame firewall, authentication and secure update controls; DoIP has no built-in authentication. | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ITU-T X.1381 via gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md), [VCA CSMS/SUMS guidance](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) - accessed 2026-12-25 | Standard / Reference |
| CAN FD per ISO 11898-1/2, LIN per ISO 17987, UDS per ISO 14229-1, DoIP per ISO 13400-2, gPTP per IEEE 802.1AS, AUTOSAR E2E/SOME/IP/UCM specifications. | [ISO 11898-2](https://www.iso.org/standard/67244.html), [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), [ISO 14229-1](https://www.iso.org/standard/72439.html), [ISO 13400-2](https://www.iso.org/standard/74785.html), [IEEE 802.1AS-2020](https://standards.ieee.org/ieee/802.1AS/7134/), [AUTOSAR E2E PRS](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), [AUTOSAR SOME/IP PRS](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [AUTOSAR AP UCM SWS](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) - accessed 2026-12-25 | Standard |
| MISRA C:2025 and CERT C static-allocation, bounded-loop and defensive-guard patterns used in SWE.4 snippet. | [MISRA](https://www.misra.org.uk/), [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 | Standard |
| Zonal gateway topology with CAN FD/LIN at the rim, 1000BASE-T1 Ethernet backbone to HPC, and local power distribution. | [Domain vs Zonal E/E](../../book/01-vehicle-ee-architecture/domain-vs-zonal.md), [Gateways and Networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md) - accessed 2026-12-25 | Verified (repo synthesis of Bosch and Continental vendor statements) |
| All ASIL B(D) / B(D)+B(D) allocations, FTTI, 10 ms monitor period, 100/200 ms power timings, 20 ms debounce, 50 percent SoC, 3 boot attempts, current limits, 1000BASE-T1 PHY and symbolic DTC names. | Engineering assumptions in `ecus/zone-controller/README.md`, `architecture.md`, `working-concept.md` and `requirements-trace.md`; OEM HARA, load list and DTC specification not attached. | (illustrative) / (assumption) |

## References

1. [ASPICE 4.1 - Automotive SPICE](https://www.automotivespice.com/) - accessed 2026-12-26 (Standard)
2. [ISO 26262-3:2018 Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25 (Standard)
3. [ISO 26262-6:2018 Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25 (Standard)
4. [ISO 26262-9:2018 ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) - accessed 2026-12-25 (Standard)
5. [ISO 21448:2022 Safety of the intended functionality](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 (Standard)
6. [ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 (Standard)
7. [ISO 24089:2023 Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25 (Standard)
8. [UNECE Regulation No. 156 - Software update and SUMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25 (Standard)
9. [VCA - Cyber Security and Software Updating, UN R155/R156](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) - accessed 2026-12-25 (Reference)
10. [MISRA](https://www.misra.org.uk/) - accessed 2026-12-26 (Standard; MISRA C:2025)
11. [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (Standard)
12. [ISO 11898-2:2016 CAN high-speed physical layer](https://www.iso.org/standard/67244.html) - accessed 2026-12-25 (Standard)
13. [ISO 17987-1:2025 LIN](https://www.iso.org/standard/85125.html) - accessed 2026-12-25 (Standard)
14. [ISO 14229-1:2020 UDS application layer](https://www.iso.org/standard/72439.html) - accessed 2026-12-25 (Standard)
15. [ISO 13400-2 DoIP](https://www.iso.org/standard/74785.html) - accessed 2026-12-25 (Standard)
16. [IEEE 802.1AS-2020 gPTP](https://standards.ieee.org/ieee/802.1AS/7134/) - accessed 2026-12-25 (Standard)
17. [AUTOSAR FO PRS E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) - accessed 2026-12-25 (Standard)
18. [AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) - accessed 2026-12-25 (Standard)
19. [AUTOSAR AP SWS Update and Configuration Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) - accessed 2026-12-25 (Standard)
20. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) and [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform/) - accessed 2026-12-25 (Standard)
21. [Domain, Zonal, and Central-HPC E/E Architectures](../../book/01-vehicle-ee-architecture/domain-vs-zonal.md) and [Gateways and In-Vehicle Networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md) - accessed 2026-12-25 (Verified repo synthesis)
22. Internal canonical sources: `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, `docs/reality-check/SOURCES.md`, `ecus/zone-controller/README.md`, `ecus/zone-controller/architecture.md`, `ecus/zone-controller/working-concept.md`, `ecus/zone-controller/requirements-trace.md`, `ecus/zone-controller/swcs/SWC-ZC-POWER.md`, `ecus/zone-controller/swcs/SWC-ZC-GATEWAY.md`, `ecus/zone-controller/swcs/SWC-ZC-IO.md`, `ecus/zone-controller/swcs/SWC-ZC-UPDATE.md`
