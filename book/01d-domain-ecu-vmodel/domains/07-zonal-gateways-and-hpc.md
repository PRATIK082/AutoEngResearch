# D7 — Zonal Gateways, Central HPC & Networking: Full V-Model Domain Derivation

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Status:** Approved (domain derivation baseline, 2026-12-26)  
**Parent:** [01d Domain- and ECU-Based V-Model Deep Research](../README.md)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Baseline:** [153-entry canonical ECU catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D7 architecture baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) · [SDV architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)  
**Toolchain (`Spec Kit` + `spec-kit-v-model` v0.7.2, plain-code references, local-only):** `specify`, `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement`, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `**Status**: Approved`, `Implements`-directive guard.

---

## 1. Scope, canonical coverage and placement gates

This page derives the complete Spec Kit + V-Model specification for **all 14 canonical D7 IDs**: six networking/time/diagnostics vECUs/ECUs (`ECU-NW-CGW`, `ECU-NW-FW`, `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-NW-TSYNC`, `ECU-NW-DIAG`), one baseline software reference (`ECU-ZC-REF`), four physical zone controllers (`ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`) and three high-performance compute hosts (`HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`). It preserves every ID from the 153-entry catalogue and the D7 architecture baseline without renumbering, and extends them into a bidirectional requirement-to-test chain.

Governing architectural rule: **determinism before consolidation**. D7 supplies transport, time, segmentation, service discovery, orchestration and supervision; it is never the sole execution path for a time-critical actuator loop. Placement gates from [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) section 4:

| Gate | Decision criterion | Placement outcome in D7 |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | Keep on local edge ECU; D7 transports supervision only |
| `G2` | Regional I/O, LIN/CAN FD rim buses, high channel count, local power switching | `ZCU-FL/FR/RL/RR`, `ECU-ZC-REF` software baseline |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign, ADAS planning | `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-*` vECU partitions |
| `G4` | Safety redundancy or OEM variant portability required | Shared: primary on HPC/ZCU plus independent safety-island supervisor |
| `G5` | Legacy certified black-box algorithm | Retain dedicated ECU, integrate through secured D7 gateway |

Trace anchors: `DOM-SDV-001`, `DOM-SDV-003`, `DOM-SDV-004`, `DOM-NET-001`..`DOM-NET-004`, `SYS1-SDV-001`/`SYS1-SDV-002`, `SYS1-NET-001`..`003`, `SYS2-SDV-001`..`003`, `SYS2-NET-001`..`005`, `IF-SDV-001`..`004`, `IF-NET-005`/`IF-NET-006`, `SF-SDV-001`..`004`, `NFR-SDV-001`..`004`, `ALG-SDV-001`..`004`, `SWE1-SDV-001`, `SWE2-SDV-001`, `SWE3-SDV-001`, `SEC-SDV-002`/`SEC-SDV-003`, `NET-TOPO-001`..`NET-TOPO-016`, `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`.

---

## 2. Use-case catalogue (`UC-NW-*`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Canonical ID coverage | Trace |
|---|---|---|---|---|---|---|---|
| `UC-NW-001` | Deterministic boot, wake and network attribution | Wake source, `ZCU-*`, `ECU-NW-CGW`, `HPC-CENTRAL` | Authenticated door/PEPS wake or scheduled timer *(assumption)* | Partial-networking wake frame → ZCU eFuse rail enable → `ECU-NW-CGW` wake attribution → TSN plane enable → gPTP convergence → secure boot and SOME/IP-SD offers | All four zones heartbeating, grandmaster elected, A/B slot confirmed | `ZCU-FL/FR/RL/RR`, `ECU-NW-CGW`, `ECU-NW-TSYNC`, `HPC-CENTRAL` | `NFR-SDV-003`, `NET-TOPO-016` |
| `UC-NW-002` | Regional I/O aggregation and rim actuation | Body/thermal sensors, `ZCU-*`, rim actuators | Driver request or closed-loop control | CAN FD/LIN rim frame → ZCU COM/PduR → E2E + SecOC check → local actuation or S2S translation to SOME/IP | Rim load driven or safe default substituted | `ZCU-FL/FR/RL/RR`, `ECU-ZC-REF` | `IF-SDV-001`, `HWE-SDV-001` |
| `UC-NW-003` | Signal-to-service and service-to-signal translation | CP zone SWC, `ECU-NW-CGW`, AP HPC services | Signal update or service event | Translation SWC maps CP Sender/Receiver PDU ↔ SOME/IP serialized event; E2E transformer and SOME/IP serializer applied | AP consumer sees event; CP actuator sees valid PDU | `ECU-NW-CGW`, `ZCU-*`, `HPC-CENTRAL` | `REQ-NW-IF-003`, `AUTOSAR R24-11 S2S` |
| `UC-NW-004` | Deterministic TSN forwarding and FRER failover | `ECU-NW-SW`, talkers/listeners | Periodic class-A window or link fault | 802.1AS time base → 802.1Qbv gate schedule → 802.1Qci per-stream policing → 802.1CB replication over rings A/B → elimination at listener | Bounded latency preserved on plane B loss | `ECU-NW-SW`, `HPC-ADAS`, `ZCU-*` | `NFR-SDV-002`, `NET-TOPO-012` |
| `UC-NW-005` | Grandmaster time distribution, dual-domain hot standby and holdover | `ECU-NW-TSYNC`, `HPC-ADAS`, sensors | GNSS 1PPS valid or lost, or secondary domain selected | BMCA election (or statically configured dual-domain hot standby per IEEE 802.1ASdm / 802.1AS-2025) → Sync/Follow_Up/Announce → StbM time base → interworking function and skew check → holdover on 1PPS loss → peer re-election | Sensor fusion receives valid sync-status flag or rejects frames | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-NW-SW` | `IF-SDV-004`, `NFR-SDV-002` |
| `UC-NW-006` | Zone failure detection, isolation and degraded recovery | `ZCU-*`, `ECU-SY-SAFE`, safety island | Heartbeat miss, eFuse trip or bus-off | E2E check → 3-miss debounce *(illustrative)* → channel isolation → safe default → bounded restart → state resync | Comfort shed in corner; braking/steering/HV retained locally | `ZCU-FL/FR/RL/RR`, `ECU-NW-CGW` | `ALG-SDV-002`, `SF-SDV-003` |
| `UC-NW-007` | ADAS sensor-to-actuator and minimal risk manoeuvre | `HPC-ADAS`, `ECU-NW-SW`, `ECU-NW-TSYNC`, safety island | Sensor disagreement or fusion deadline miss | gPTP-stamped DDS feeds → fusion/planner → safety-island cross-check → MRM request over independent channel | Safe stop with hazard lamps; EDR evidence latched | `HPC-ADAS`, `ECU-NW-SW`, `ECU-NW-TSYNC` | `SYS2-SDV-002`, `SF-SDV-002` |
| `UC-NW-008` | Trust-zone segmentation and intrusion mitigation | `ECU-NW-FW`, `ECU-NW-BGW`, IDS mirror | Inter-zone frame, SOME/IP-SD offer or DoIP activation | VLAN/CAN ID/service ID/address allowlist → MACsec/SecOC verification → token bucket → deny-by-default → security event log | Unauthorised traffic dropped without actuation | `ECU-NW-FW`, `ECU-NW-BGW`, `ECU-NW-CGW` | `SEC-SDV-002`, `SEC-NET-101`..`105` |
| `UC-NW-009` | Service discovery and SOME/IP ↔ DDS bridging | `ECU-NW-BGW`, AP services | OfferService / SubscribeEvent or DDS participant discovery | Allowlist validation → service-instance mapping → QoS compatibility check → health monitoring | Only authorised service paths active | `ECU-NW-BGW`, `HPC-CENTRAL`, `HPC-ADAS` | `REQ-NW-IF-004`, `AUTOSAR R24-11` |
| `UC-NW-010` | DoIP/UDS diagnostic routing and authenticated writes | Workshop tester, `ECU-NW-DIAG`, `ECU-NW-CGW`, target ECU | OBD plug-in and UDP discovery | Vehicle announcement → TCP 13400 / TLS 3496 *(assumption)* → routing activation `0x0005` → `0x29` Authentication → UDS translation to UDSonCAN/UDSonLIN | Target diagnostic response with preserved P2/P2* timing | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ZCU-*` | `IF-SDV-003`, `IF-NET-005` |
| `UC-NW-011` | OTA campaign staging, activation and rollback | `HPC-CENTRAL`, `ZCU-*`, `HPC-ADAS`, `HPC-COCKPIT` | Signed campaign manifest | Inactive A/B slot staging → `0x10 0x02` / `0x28` / `0x85 02` → CRC + signature check → confirmation or rollback | Updated slot active or previous known-good slot retained | `HPC-CENTRAL`, `ZCU-*`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-CGW` | `NFR-SDV-004`, `NET-TOPO-015` |
| `UC-NW-012` | Central orchestration, energy/thermal arbitration and HMI warning | `HPC-CENTRAL`, `HPC-COCKPIT`, `ZCU-*` | Power-mode change or thermal demand | Zone telemetry → arbitration → SOME/IP distribution → ZCU rim demand; ASIL-B warning overlay in isolated VM | Authoritative mode held; warning displayed even if QM guest fails | `HPC-CENTRAL`, `HPC-COCKPIT`, `ZCU-*` | `ALG-SDV-003`, `SYS2-SDV-003`, `HWE-SDV-003` |

---

## 3. Mandatory requirement catalogue (8 types, 32 rows)

Every requirement row uses a stable `REQ-NW-*` identifier compatible with the `REQ` schema of `spec-kit-v-model` and is traced to canonical IDs and baseline requirement IDs. All numeric values not defined by a cited standard are explicitly marked *(illustrative)* or *(assumption)*.

### 3.1 Functional requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-NW-FR-001` | Each `ZCU-*` shall aggregate regional CAN FD/LIN rim signals and expose zone state as SOME/IP events; invalid PDU shall be substituted by configured safe default, never forwarded. | HIL injection of corrupt PDU; verify safe-default substitution and `Dem` event. | ASIL-D / P1 | `ZCU-FL/FR/RL/RR`; `IF-SDV-001`, `ALG-NET-001` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §5 |
| `REQ-NW-FR-002` | `ECU-NW-CGW` and `ECU-ZC-REF` shall translate between CP signal-based PDUs and AP SOME/IP services via the Translation Software Component, preserving payload serialisation and E2E protection. | CP-to-AP and AP-to-CP conformance test on event and method calls. | ASIL-B(D) / P1 | `ECU-NW-CGW`, `ECU-ZC-REF`; `SWE1-SDV-001` | AUTOSAR CP R24-11 Layered SW Architecture [URL](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) — accessed 2026-12-26 |
| `REQ-NW-FR-003` | `ECU-NW-SW` shall perform time-aware forwarding with per-stream filtering/policing and frame replication/elimination over rings A and B *(assumption)*. | Traffic-matrix test; inject oversized stream, verify class-A window retained and plane-B elimination. | ASIL-B / P1 | `ECU-NW-SW`; `NFR-SDV-002`, `NET-TOPO-012` | IEEE 802.1Qci [URL](https://1.ieee802.org/tsn/802-1qci) — accessed 2026-12-26 |
| `REQ-NW-FR-004` | `HPC-CENTRAL` shall arbitrate power-mode, energy and thermal demands and `HPC-COCKPIT` shall render ASIL-B warning overlays independent of the QM guest. | Fault-inject QM guest hang; verify warning overlay and last authoritative mode hold. | ASIL-B / P1 | `HPC-CENTRAL`, `HPC-COCKPIT`; `ALG-SDV-003`, `HWE-SDV-003` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §3.1 |

### 3.2 Performance and timing requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-NW-PERF-001` | `ECU-NW-TSYNC` shall maintain a gPTP time base over the automotive TSN profile with sub-microsecond class accuracy *(illustrative target; verify profile selection)* and publish sync-status (synced / holdover / free-running); ADS variants shall additionally support dual-domain hot standby with a secondary time domain at `HPC-ADAS`, an interworking function and time-integrity skew rejection per IEEE 802.1ASdm-2024 consolidated into IEEE 802.1AS-2025 *(variant selection, not a universal volume requirement)*. | Grandmaster and listener offset measurement across both switch planes, plus secondary-domain failover and skew-injection test. | ASIL-D (fusion timebase) / P1 | `ECU-NW-TSYNC`, `HPC-ADAS`; `IF-SDV-004`, `NFR-SDV-002` | IEEE 802.1AS-2025 [URL](https://standards.ieee.org/ieee/802.1AS/11968); IEEE 802.1ASdm-2024 [URL](https://ieeexplore.ieee.org/document/10707145); IEEE 802.1DG-2025 [URL](https://standards.ieee.org/ieee/802.1DG/7480) — accessed 2026-12-26 |
| `REQ-NW-PERF-002` | Critical control and gPTP traffic shall be scheduled by 802.1Qbv protected windows; backbone steady-state utilisation <= 50 percent of 1 Gbit/s and CAN FD body bus <= 45 percent at 2 Mbit/s data phase *(illustrative)*. | Worst-case traffic-matrix load and latency trace on HIL. | ASIL-B(D) / P1 | `ECU-NW-SW`, `ZCU-*`; `NFR-SDV-001`, `NFR-SDV-002` | IEEE TSN task group [URL](https://1.ieee802.org/tsn) — accessed 2026-12-26; [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §11 |
| `REQ-NW-PERF-003` | `ZoneHeartbeat` shall be emitted at 20 ms period with 3 consecutive missed frames / 60 ms debounce before zone degradation *(illustrative)*; wake propagation to `HPC-CENTRAL` <= 250 ms *(illustrative)*. | Timestamped heartbeat loss and wake-latency bench test. | ASIL-D / P1 | `ZCU-*`, `HPC-CENTRAL`, `ECU-SY-SAFE`; `ALG-SDV-002` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §7–§8 |
| `REQ-NW-PERF-004` | `ECU-NW-DIAG` and `ECU-NW-CGW` shall add <= 10 ms routing overhead per direction while preserving ISO 14229-2 P2/P2* timing *(illustrative)*. | DoIP-to-UDSonCAN round-trip timing measurement with functional and physical addressing. | ASIL-B / P2 | `ECU-NW-DIAG`, `ECU-NW-CGW`; `IF-NET-005` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.3 Safety requirements (ISO 26262)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-NW-SF-001` | A single `ZCU-*` loss shall not remove braking, steering, airbag, HV contactor or propulsion-inhibition paths; those loops remain on G1/G4 safety islands with independent supply and clock. | FMEA/FTA plus HIL power-cut of one ZCU; verify local actuator path intact. | ASIL-D / P1 | `ZCU-FL/FR/RL/RR`, `HPC-ADAS`, `HPC-CENTRAL`; `SF-SDV-001`, `SF-SDV-002`, `HWE-SDV-002` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §1, §15 |
| `REQ-NW-SF-002` | `ZCU-*` safety island shall implement lockstep/program-flow monitoring and dual-inverted safety state detection within FTTI <= 20 ms *(illustrative)*. | Fault injection on lockstep core and safety state storage. | ASIL-D / P1 | `ZCU-FL/FR/RL/RR`; `SF-SDV-004`, `SWE3-SDV-001` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §12 |
| `REQ-NW-SF-003` | `HPC-ADAS` shall reject sensor fusion frames when gPTP sync status is invalid and request minimal risk manoeuvre over the independent safety channel on deadline miss or sensor disagreement. | Timebase fault injection and sensor disagreement test; verify MRM request. | ASIL-D / SIL-3 *(assumption)* / P1 | `HPC-ADAS`, `ECU-NW-TSYNC`; `SF-SDV-002`, `IF-SDV-004` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §10, §15 |
| `REQ-NW-SF-004` | Freedom from interference shall be preserved between QM services and ASIL control by hypervisor/partition separation, TSN class-A windows and firewall restriction (no direct actuator assertion). | FFI audit and resource-starvation stress test. | ASIL-B(D) / P1 | `HPC-CENTRAL`, `HPC-COCKPIT`, `ECU-NW-FW`, `ECU-NW-SW`; `HWE-SDV-003`, `SEC-NET-106` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §12 |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-NW-SEC-001` | `ECU-NW-FW` shall enforce deny-by-default rules on VLAN membership, CAN IDs, SOME/IP service IDs and DoIP logical addresses, with CRC-protected HSM-backed rule tables and last-known-good fallback. | Negative test of unauthorised offers/frames; policy CRC corruption test. | ASIL-B / SEC / P1 | `ECU-NW-FW`; `SEC-SDV-002`, `SEC-NET-104` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §13 |
| `REQ-NW-SEC-002` | Backbone links shall be authenticated/encrypted with MACsec and legacy CAN FD PDU groups with SecOC; AUTOSAR AP Communication Management shall support MACsec cryptographic protection. | Wire capture verifies MACsec/SecOC ICV; tampered frame dropped. | SEC / P1 | `ECU-NW-FW`, `ECU-NW-CGW`, `ZCU-*`, `HPC-*`; `SEC-SDV-002` | AUTOSAR AP R24-11 Communication Management [URL](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf) — accessed 2026-12-26 |
| `REQ-NW-SEC-003` | `ECU-NW-DIAG` shall gate write/actuator/flash UDS services with `0x29` Authentication (preferred over `0x27` SecurityAccess), standstill < 5 km/h *(illustrative)* and voltage checks; DoIP TLS on port 3496 is an explicit optional enablement *(assumption)*. | Unauthenticated `0x2E`/`0x2F`/`0x31`/`0x34` return NRC `0x34`; TLS handshake verified. | ASIL-B / SEC / P1 | `ECU-NW-DIAG`, `ECU-NW-CGW`; `SEC-SDV-003`, `IF-NET-005` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html); AUTOSAR CP R24-11 Dcm [URL](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) — accessed 2026-12-26 |
| `REQ-NW-SEC-004` | `ECU-NW-BGW` shall validate SOME/IP-SD offers/subscriptions and DDS participants against a signed service allowlist and forward mirrored traffic plus StbM-synchronised security event timestamps to IDS. | Inject unlisted service; verify rejection and timestamped security event. | SEC / P2 | `ECU-NW-BGW`, `ECU-NW-FW`; `SEC-NET-105` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §13 |

### 3.5 Diagnostics requirements (UDS / DoIP / DTC / DID / RID)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-NW-DIAG-001` | `ECU-NW-DIAG` shall terminate ISO 13400-2 DoIP on the OBD connector: UDP discovery on port 13400, TCP 13400 / TLS 3496 *(assumption)* routing activation payload `0x0005`, alive check `0x0007`/`0x0008`, diagnostic message `0x8001`..`0x8003`. | DoIP conformance test with discovery, activation, inactive-socket release and negative header acknowledgement. | ASIL-B / P1 | `ECU-NW-DIAG`; `IF-SDV-003`, `NET-TOPO-014` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-NW-DIAG-002` | `ECU-NW-CGW` shall translate DoIP/UDSonIP into UDSonCAN (ISO 15765-2) and UDSonLIN via logical-address mapping and support `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x34`–`0x37`, `0x3E`, `0x84`, `0x85`. | Service matrix test across CAN FD and LIN targets with NRC wrapping. | ASIL-B / P1 | `ECU-NW-CGW`, `ZCU-*`, `ECU-ZC-REF`; `IF-NET-005` | ISO 14229-1:2020 [URL](https://www.iso.org/standard/72439.html?browse=tc); AUTOSAR Dcm [URL](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) — accessed 2026-12-26 |
| `REQ-NW-DIAG-003` | D7 nodes shall not generate target-ECU DTCs on proxy paths; each receiving node shall log its own network-loss DTC such as `U0140-87` (FTB 0x87) *(illustrative OEM-specific mapping)*, and D7 shall report its own `Dem` events for route CRC, FRER elimination gap, sync status, firewall policy and heartbeat loss. | Disconnect a CAN FD branch; verify receiver-side DTC only plus D7 `Dem` event. | ASIL-B / P2 | `ZCU-*`, `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-NW-SW`, `ECU-NW-TSYNC`; `SF-SDV-003` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §5, §14 |
| `REQ-NW-DIAG-004` | During OTA programming, `ECU-NW-DIAG`/`ECU-NW-CGW` shall route `0x10 0x02`, `0x28` CommunicationControl and `0x85 02` DTC suspension and guarantee `0x85 01`/`0x28 01` restoration on session end or timeout. | Campaign test with forced abort; verify communication and DTC restored. | ASIL-B / P1 | `ECU-NW-DIAG`, `ECU-NW-CGW`, `HPC-CENTRAL`; `IF-NET-006`, `NET-TOPO-015` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §14 |

### 3.6 Configuration and variant requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-NW-CFG-001` | D7 vECU partition split and switch plane count shall be variant-configurable for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` without changing canonical IDs; `ECU-ZC-REF` is always a software baseline on `ZCU-FL`, never a second hardware box *(assumption)*. | VariantManifest review and build-matrix check. | QM / P2 | All 14 D7 IDs; `DOM-SDV-003` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-NW-CFG-002` | `ECU-NW-SW` 802.1Qbv gate schedules, 802.1Qci filters and FRER stream identifiers shall be generated from the signed traffic matrix per IEEE 802.1DG-2025 profile tuning *(illustrative pending measurement)*. | Generated configuration diff against measured traffic matrix; schedule-simulation sign-off. | ASIL-B / P1 | `ECU-NW-SW`, `ECU-NW-TSYNC`; `NFR-SDV-002` | IEEE 802.1DG-2025 [URL](https://standards.ieee.org/ieee/802.1DG/7480) — accessed 2026-12-26 |
| `REQ-NW-CFG-003` | `ECU-NW-CGW` and `ZCU-*` shall load a CRC-protected static route table with signed update and last-known-good fallback; a CRC mismatch shall inhibit forwarding. | Corrupt route table in bench; verify fail-no-forward and `Dem` event. | ASIL-D / P1 | `ECU-NW-CGW`, `ZCU-*`; `ALG-NET-001` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §5, §3.1 |
| `REQ-NW-CFG-004` | DoIP TLS enablement, routing-activation policy, diagnostic logical-address map and security-level assignment shall be configurable per OEM CSMS/TARA policy *(assumption pending sign-off)*. | CSMS configuration audit and DoIP policy conformance test. | SEC / P2 | `ECU-NW-DIAG`, `ECU-NW-FW`; `SEC-SDV-003` | ISO 13400-2:2025 optional TLS/firewall [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.7 Interface requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-NW-IF-001` | `VehicleSpeed` (20 ms period, 100 ms timeout *(illustrative)*), `DoorLockCommand` (100 ms timeout *(illustrative)*), `ZoneHeartbeat` and `eFuseStatus` shall carry AUTOSAR E2E CRC, alive counter and DataID; CAN FD 64-byte payload per ISO 11898-1 and LIN at 20 kbit/s per ISO 17987. | E2E profile conformance check; bus-load measurement. | ASIL-B(D) / P1 | `ZCU-*`, `ECU-NW-CGW`, `HPC-CENTRAL`; `IF-SDV-001`, `IF-SDV-002` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §5; ISO 11898-1 / ISO 17987 |
| `REQ-NW-IF-002` | SOME/IP and SOME/IP-SD services shall use big-endian wire serialisation per AUTOSAR SOME/IP protocol; service discovery controls OfferService/SubscribeEvent and eventgroups. | SOME/IP conformance capture of header, serialization and SD entries. | ASIL-B / P1 | `ECU-NW-CGW`, `ECU-NW-BGW`, `HPC-*`, `ZCU-*`; `IF-SDV-002` | AUTOSAR FO R24-11 SOME/IP [URL](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf); SOME/IP-SD [URL](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) — accessed 2026-12-26 |
| `REQ-NW-IF-003` | CP/AP interoperability shall be realised via the Translation Software Component in CP using PortInterfaces and SOME/IP serialisation *(baseline)*, or via IEEE 1722 TSCF/NTSCF mapping where bus frames are encapsulated in TSN streams *(forward-compatible option; AUTOSAR AP R24-11 `RS_CM_00004` and `RS_CM_00006` are labelled DRAFT and CP `IEEE1722Tp` R24-11 has CDD-only limitations without RTE)*. | AP-CP S2S system test (`STS_S2S_00001`) and, where enabled, IEEE 1722 ACF subtype check. | ASIL-B / P1 | `ECU-NW-CGW`, `ECU-ZC-REF`, `ZCU-*`; `SWE1-SDV-001` | AUTOSAR AP R24-11 Com Mgmt Requirements `RS_CM_00004`, `RS_CM_00006` (DRAFT) [URL](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf); AUTOSAR CP R24-11 `IEEE1722Tp` SWS [URL](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf); AUTOSAR FO R24-11 Requirements on IEEE 1722 [URL](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_IEEE1722.pdf) — accessed 2026-12-26 |
| `REQ-NW-IF-004` | `ECU-NW-TSYNC` shall distribute `StbM` time over IEEE 802.1AS Sync/Follow_Up/Announce and provide CAN time-sync reference; `HPC-ADAS` DDS participants shall consume the same time base, with dual-domain interworking and time-integrity skew rejection where hot standby is configured. | BMCA convergence, cross-node timestamp offset, dual-domain failover and skew-rejection test. | ASIL-D / P1 | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-NW-SW`; `IF-SDV-004` | IEEE 802.1AS-2025 [URL](https://standards.ieee.org/ieee/802.1AS/11968); IEEE 802.1ASdm-2024 [URL](https://ieeexplore.ieee.org/document/10707145) — accessed 2026-12-26 |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-NW-ENV-001` | Active power budgets *(illustrative)*: `ZCU-*` 6–10 W each (16 W peak during eFuse inrush), `HPC-CENTRAL` 25–45 W (65 W peak), `HPC-ADAS` 60–110 W (160 W peak), `HPC-COCKPIT` 35–70 W (95 W peak), switch planes 4–8 W total. | Bench power measurement at worst-case ambient and load. | QM / P2 | `ZCU-*`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-SW` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §11 |
| `REQ-NW-ENV-002` | Parked whole-vehicle quiescent target <= 30 mA *(illustrative, `NFR-SDV-003`)* with TC10 sleep on 1000BASE-T1 PHYs, partial networking on CAN FD and <= 5 mA per ZCU *(illustrative)*. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `ZCU-*`, `HPC-*`, `ECU-NW-SW`, `ECU-NW-TSYNC` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §7, §11 |
| `REQ-NW-ENV-003` | D7 hardware shall meet UN R10 EMC, ISO 16750 environmental/electrical load and LV 124 component requirements *(variant-specific test plan pending)*; safety and consumer trunks shall be physically separated. | EMC chamber, thermal cycling, supply transient and load-dump tests. | ASIL-D (supporting) / P2 | `ZCU-*`, `HPC-*`, `ECU-NW-SW`, `ECU-NW-CGW` | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §2 |
| `REQ-NW-ENV-004` | `HPC-ADAS` shall use a liquid cold plate *(assumption)* and all HPCs shall throttle non-safety workloads before safety-plane degradation; thermal-throttle thresholds remain variant calibration *(assumption)*. | Thermal soak with stress workload; verify ASIL-B warning and safety island remain active. | ASIL-B(D) / P2 | `HPC-ADAS`, `HPC-CENTRAL`, `HPC-COCKPIT`; `HWE-SDV-003` | [D7 baseline](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md) §4, §11 |

---

## 4. V-Model level chain with paired ATP / STP / ITP / UTP

`**Status**: Approved`. Development artefacts use the ASPICE 4.1 / ISO 26262 level labels of [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1 and the `spec-kit-v-model` ID schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`). Every development level has a paired acceptance, system, integration or unit test artefact with bidirectional traceability; no `Implements`-directive guard bypass is used.

| Level | Development ID | Artefact / design statement | Paired test ID | Test level and verification focus | Trace to requirements / canonical IDs | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-NW-001` | Four-zone plus three-HPC superset, G1–G5 placement policy, variant families `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-NW-001` | Acceptance: OEM feature policy, regulatory scope and variant coverage review | `REQ-NW-CFG-001`, `DOM-SDV-001`, `DOM-SDV-003`, all 14 IDs | **Approved** |
| `SYS.1` | `SYS1-NW-001` | Vehicle-level use cases `UC-NW-001`..`012`, Safety Goals (zone loss, timebase loss, FFI), timing envelopes | `ATP-NW-002` | Acceptance: vehicle HIL scenario verification of safety goals and use-case outcomes | `REQ-NW-FR-001`..`004`, `REQ-NW-SF-001`..`004`, `UC-NW-001`..`012` | **Approved** |
| `SYS.1` / HARA | `HAZ-NW-001` | HARA for zone loss, gPTP loss, switch plane loss, firewall policy fault, diagnostic misuse; ASIL targets *(illustrative)* | `ATP-NW-003` | Acceptance: HARA/FTA/FMEA review and safety-goal coverage sign-off | `REQ-NW-SF-001`..`004`, `SF-SDV-001`..`004` | **Approved** |
| `SYS.2` | `SYS2-NW-001` | Allocation of functions to `ZCU-*`, `HPC-*`, `ECU-NW-*`; TSR, FTTI, redundant signal paths, independent `ECU-SY-SAFE` gate | `STP-NW-001` | System test: end-to-end timing, failover, safe-state assertion on full vehicle network | `REQ-NW-PERF-001`..`004`, `REQ-NW-SF-001`..`004`, `SYS2-SDV-001`..`003` | **Approved** |
| `SYS.2` | `SYS2-NW-002` | Network topology rings A/B, trust-zone segmentation, DoIP/UDS routing and OTA campaign boundary | `STP-NW-002` | System test: FRER failover, BMCA re-election, VLAN/MACsec/SecOC policy, DoIP conformance | `REQ-NW-SEC-001`..`004`, `REQ-NW-DIAG-001`..`004`, `NET-TOPO-012`/`014`/`015` | **Approved** |
| `HWE` | `HWE-NW-001` | Zone board app MCU + lockstep safety island, CAN FD/LIN PHYs, 1000BASE-T1 TC10 PHY, eFuse drivers, PMIC, HSM; dual TSN switch devices; GNSS 1PPS + holdover oscillator; liquid cold plate *(assumption)* | `STP-NW-003` | System/hardware test: lockstep fault injection, eFuse trip, EMC/ISO 16750/LV 124, power and thermal | `REQ-NW-ENV-001`..`004`, `REQ-NW-SF-002`, `HWE-SDV-001`/`003` | **Approved** |
| `SWE.1` | `SWE1-NW-001` | Software requirements and SSR: E2E, plausibility, route CRC, heartbeat debounce, sync-status gating, `0x29` auth gate | `STP-NW-004` | System test of software safety requirements and diagnostic behaviour with fault injection | `REQ-NW-IF-001`..`004`, `REQ-NW-DIAG-001`..`004`, `SWE1-SDV-001` | **Approved** |
| `SWE.2` | `ARCH-NW-001` (`SWE2-NW-001`) | AUTOSAR CP/AP software architecture: SWCs, RTE/VFB, Translation SWC, COM/PduR, SOME/IP-SD, DDS bridge, StbM, Dem/Dcm, hypervisor partitions | `ITP-NW-001` | Integration test: SWC-to-RTE/BSW and CP↔AP S2S integration (`STS_S2S_00001`), service discovery, DTC propagation | `REQ-NW-FR-002`, `REQ-NW-IF-002`..`003`, `SWE2-SDV-001`, `MOD-NW-001`..`008` | **Approved** |
| `SWE.2` | `SWE2-NW-002` | TSN switch firmware, gPTP grandmaster/BMCA, firewall rule engine and DoIP router partitioning | `ITP-NW-002` | Integration test: Qbv/Qci/CB interaction, BMCA convergence, rule-table fallback, DoIP-to-CAN translation | `REQ-NW-FR-003`, `REQ-NW-PERF-001`, `REQ-NW-SEC-001`, `REQ-NW-DIAG-001` | **Approved** |
| `SWE.3` | `MOD-NW-001` (`SWE3-NW-001`) | Module design: runnables, state machines, E2E checks, CRC-protected route table, dual-inverted safety state, error return codes | `UTP-NW-001` | Unit test: E2E CRC/counter/DataID, safe-default substitution, dual-inverted storage, Dem guard | `REQ-NW-FR-001`, `REQ-NW-SF-002`, `REQ-NW-CFG-003`, `SWE3-SDV-001` | **Approved** |
| `SWE.3` | `MOD-NW-002` (`SWE3-NW-002`) | Module design: gPTP BMCA/holdover state machine, 802.1Qbv schedule loader, 802.1Qci policer configuration | `UTP-NW-002` | Unit test: holdover timer expiry, BMCA tie-break, invalid schedule rejection | `REQ-NW-PERF-001`..`002`, `REQ-NW-IF-004`, `REQ-NW-CFG-002` | **Approved** |
| `SWE.4` | `SWE4-NW-001` | Code-level design: static allocation, bounded loops, explicit initialisation, MISRA C:2025 / CERT C guards, no dynamic memory in safety-related units | `UTP-NW-003` | Unit test + static analysis: MC/DC on safety guards, boundary values, no undefined behaviour | `REQ-NW-SF-001`..`004`, `REQ-NW-IF-001`, `SWE4` rules of [standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | **Approved** |

Paired chain summary: `DOM/SYS.1 -> ATP`, `SYS.2/HWE/SWE.1 -> STP`, `SWE.2 -> ITP`, `SWE.3/SWE.4 -> UTP`, with `HAZ` linked to `ATP` and `ARCH`/`MOD` to `ITP`/`UTP` respectively.

---

## 5. Working concept

### 5.1 End-to-end operating principle

On authenticated wake (`UC-NW-001`), `ZCU-FL/FR/RL/RR` attribute the wake source, enable regional eFuse rails and notify `ECU-NW-CGW`, which activates the TSN planes and requests `ECU-NW-TSYNC` to elect a gPTP grandmaster. Once the `StbM` time base is valid and all four `ZoneHeartbeat` streams pass E2E checks, `HPC-CENTRAL` transitions to `ACTIVE`, publishes SOME/IP-SD offers through `ECU-NW-BGW` and enables deterministic 802.1Qbv windows on `ECU-NW-SW`. Legacy rim CAN FD/LIN signals are translated to services by the CP Translation Software Component and E2E/SecOC protected; `ECU-NW-FW` enforces deny-by-default VLAN, CAN ID, service ID and DoIP logical-address rules; `ECU-NW-DIAG` remains the sole external diagnostic boundary.

During normal running (`UC-NW-002`, `UC-NW-003`, `UC-NW-004`, `UC-NW-009`, `UC-NW-012`), safety-critical control never depends solely on the backbone: G1/G4 safety islands keep braking, steering, airbag, HV contactor and propulsion inhibition on local paths. Ethernet carries supervision, time, sensor fusion and orchestration. If a zone heartbeat fails the 3-frame / 60 ms debounce *(illustrative)* or an eFuse trips (`UC-NW-006`), the failed channel is isolated, safe defaults are substituted, and `ECU-SY-SAFE` plus the safety island assert the safe-state gate independently of `HPC-CENTRAL`. If `ECU-NW-SW` loses plane A, 802.1CB FRER switches critical streams to plane B; if `ECU-NW-TSYNC` loses GNSS 1PPS, holdover *(illustrative: <= 30 s)* precedes BMCA peer re-election, and `HPC-ADAS` rejects fusion frames carrying an invalid sync flag (`UC-NW-005`, `UC-NW-007`). On ADS-grade variants, a statically configured secondary gPTP domain created at `HPC-ADAS` provides hot standby without BMCA dependency (IEEE 802.1ASdm-2024 consolidated into IEEE 802.1AS-2025); the interworking function selects the valid domain and rejects high-skew updates before `StbM` consumers see a discontinuity. Diagnostics and OTA (`UC-NW-010`, `UC-NW-011`) are authenticated, rate-limited and gated on standstill and voltage; A/B inactive-slot staging with signed manifests guarantees rollback.

### 5.2 Block architecture (SYS.2 / HWE)

Traces `REQ-NW-FR-001`..`004`, `REQ-NW-SF-001`, `REQ-NW-IF-001`..`004`.

```mermaid
flowchart LR
  subgraph UPPER["Upper HPC tier G3 and G4"]
    HD["HPC-ADAS fusion planning and safety supervisor"]
    HC["HPC-COCKPIT IVI cluster and warning VM"]
  end
  subgraph MIDDLE["Middle orchestration tier G3"]
    HCE["HPC-CENTRAL vehicle orchestration"]
    CGW["ECU-NW-CGW S2S translation and PDU routing"]
    FWL["ECU-NW-FW firewall MACsec and IDS mirror"]
    SWI["ECU-NW-SW dual TSN plane switch"]
    BGW["ECU-NW-BGW SOME-IP-SD and DDS bridge"]
    TSG["ECU-NW-TSYNC primary gPTP grandmaster and StbM"]
    GM2["Secondary gPTP domain hot standby at HPC-ADAS"]
    DIA["ECU-NW-DIAG DoIP router"]
  end
  subgraph CORNERS["Four corner zones G2"]
    ZFL["ZCU-FL plus ECU-ZC-REF baseline SWCs"]
    ZFR["ZCU-FR front-right I/O"]
    ZRL["ZCU-RL rear-left I/O"]
    ZRR["ZCU-RR rear-right I/O"]
  end
  subgraph SAFETY["G1 and G4 independent safety island"]
    SAF["ECU-SY-SAFE hard-wired safe-state gate"]
    EDG["Local brake steer HV and airbag ECUs"]
  end
  TST["Workshop diagnostic tester"] -->|"DoIP 13400 or TLS 3496"| DIA
  HD -->|"10GBASE-T1 class A and B"| SWI
  HC -->|"1000BASE-T1 class C"| SWI
  HCE --- CGW
  HCE --- FWL
  HCE --- SWI
  HCE --- BGW
  HCE --- TSG
  HCE --- DIA
  DIA --> CGW
  CGW --- SWI
  BGW --- SWI
  FWL --- SWI
  TSG -->|"802.1AS primary domain Sync Follow-Up Announce"| SWI
  GM2 -->|"802.1ASdm secondary domain hot standby"| SWI
  SWI -->|"1000BASE-T1 rings A and B"| ZFL
  SWI -->|"1000BASE-T1 rings A and B"| ZFR
  SWI -->|"1000BASE-T1 rings A and B"| ZRL
  SWI -->|"1000BASE-T1 rings A and B"| ZRR
  ZFL -->|"CAN FD LIN eFuse"| EDG
  ZFR -->|"CAN FD LIN eFuse"| EDG
  ZRL -->|"CAN FD LIN eFuse"| EDG
  ZRR -->|"CAN FD LIN eFuse"| EDG
  ZFL -->|"ZoneHeartbeat"| SAF
  ZFR -->|"ZoneHeartbeat"| SAF
  ZRL -->|"ZoneHeartbeat"| SAF
  ZRR -->|"ZoneHeartbeat"| SAF
  HD -.->|"Independent ASIL-D channel illustrative"| EDG
  SAF -->|"Hard-wired safe state"| EDG
```

### 5.3 Operating-mode state machine (SWE.3)

Traces `REQ-NW-FR-001`, `REQ-NW-SF-001`, `REQ-NW-PERF-003`, `ALG-SDV-002`.

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> SLEEP_KEEP_ALIVE: "Authenticated wake or timer"
  SLEEP_KEEP_ALIVE --> WAKE_VEHICLE: "IG_ON or attributed door wake"
  WAKE_VEHICLE --> BOOT: "eFuse rails stable"
  BOOT --> ACTIVE: "Four heartbeats valid and grandmaster OK"
  ACTIVE --> DEGRADED_ZONE: "Three heartbeats missed or eFuse trip"
  ACTIVE --> DEGRADED_BACKBONE: "Ring A loss and FRER switchover"
  ACTIVE --> DEGRADED_TIME: "GNSS invalid or sync status false"
  ACTIVE --> DEGRADED_ADAS: "Sensor disagreement or deadline miss"
  DEGRADED_ZONE --> ACTIVE: "Zone restart and state resync"
  DEGRADED_BACKBONE --> ACTIVE: "Redundant ring restored"
  DEGRADED_TIME --> ACTIVE: "1PPS restored or peer elected"
  DEGRADED_ADAS --> SAFE_STOP: "Minimal risk manoeuvre complete"
  DEGRADED_ZONE --> SAFE_STOP: "Local safety path unavailable"
  DEGRADED_TIME --> SAFE_STOP: "Timebase invalid during ADS"
  ACTIVE --> PARK: "IG_OFF with stay-alive retention"
  PARK --> SLEEP_KEEP_ALIVE: "Quiescent timer elapsed"
  SLEEP_KEEP_ALIVE --> OFF: "12V low or sleep counter expired"
  SAFE_STOP --> PARK: "Hazard cleared and driver acknowledgement"
```

---

## 6. Function and module design

### 6.1 SWC and software architecture (SWE.2)

AUTOSAR Classic Platform runs on `ZCU-*`, `ECU-ZC-REF` and `ECU-NW-CGW` with COM/PduR, CanSM/LinSM, SecOC, E2E Transformer, SOME/IP Serializer, Dcm and Dem; AUTOSAR Adaptive Platform runs on `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-BGW` and `ECU-NW-TSYNC` with `ara::com` (SOME/IP, S2S, DDS), StbM, UCM and `ara::log`. Hypervisor partitions isolate QM and ASIL-B/ASIL-D workloads per `HWE-SDV-003`. Traces `REQ-NW-FR-002`, `REQ-NW-IF-002`..`004`, `REQ-NW-SF-004`, `SWE2-SDV-001`.

```mermaid
flowchart LR
  subgraph AP["AUTOSAR Adaptive Platform HPC"]
    APP["Adaptive applications orchestration fusion HMI"]
    ACOM["ara::com SOME-IP S2S and DDS bindings"]
    STBM["StbM time base and sync status"]
    UCM["UCM signed A/B campaign"]
    DEM["Dem and Dcm UDSonIP"]
  end
  subgraph CP["AUTOSAR Classic Platform ZCU and CGW"]
    TSWC["Translation Software Component CP signal to service"]
    RTE["RTE and VFB"]
    COM["COM PduR CanSM LinSM"]
    E2E["E2E Transformer and SecOC"]
    BSW["Dcm Dem and SOME-IP Serializer"]
  end
  subgraph HW["Board and fabric"]
    CAN["CAN FD and LIN rim transceivers"]
    PHY["1000BASE-T1 TC10 PHY and TSN switch"]
    ISL["Lockstep safety island and eFuse drivers"]
  end
  APP --> ACOM
  APP --> STBM
  APP --> UCM
  APP --> DEM
  ACOM -->|"SOME-IP and S2S over Ethernet"| BSW
  BSW --> TSWC
  TSWC --> RTE
  RTE --> COM
  COM --> E2E
  E2E --> CAN
  COM --> BSW
  BSW --> PHY
  PHY --> ACOM
  STBM --> PHY
  ISL --> CAN
```

**SWC allocation (function design, canonical-ID mapped):**

| SWC | Host canonical ID | Function | Safety / security | Trace |
|---|---|---|---|---|
| `SWC-ZC-RIM-IO` | `ZCU-FL/FR/RL/RR`, `ECU-ZC-REF` | Rim CAN FD/LIN I/O, PDU supervision, safe-default substitution | ASIL-D *(illustrative)* / SecOC | `REQ-NW-FR-001` |
| `SWC-ZC-HB-SUP` | `ZCU-FL/FR/RL/RR` | `ZoneHeartbeat`, 3-miss debounce, `Dem` reporting | ASIL-D / E2E | `REQ-NW-PERF-003`, `REQ-NW-SF-002` |
| `SWC-ZC-PWR-EFUSE` | `ZCU-FL/FR/RL/RR`, `ECU-ZC-REF` | eFuse channel control, overcurrent trip, wake attribution | ASIL-D / channel lock | `UC-NW-001`, `REQ-NW-ENV-002` |
| `SWC-NW-S2S-TRANS` | `ECU-NW-CGW`, `ECU-ZC-REF` | CP Translation SWC, SOME/IP serialization, E2E transformer | ASIL-B(D) / MACsec | `REQ-NW-FR-002`, `REQ-NW-IF-003` |
| `SWC-NW-ROUTE-MATRIX` | `ECU-NW-CGW`, `ZCU-*` | CRC-protected static route table, logical-address mapping, PDU firewall | ASIL-D / SecOC | `REQ-NW-CFG-003`, `REQ-NW-DIAG-002` |
| `SWC-NW-TSN-CFG` | `ECU-NW-SW` | 802.1Qbv schedule generation, 802.1Qci policers, 802.1CB FRER | ASIL-B / ACLs | `REQ-NW-FR-003`, `REQ-NW-CFG-002` |
| `SWC-NW-GPTP-GM` | `ECU-NW-TSYNC` | GNSS 1PPS plausibility, BMCA, holdover, StbM distribution | ASIL-D timebase | `REQ-NW-PERF-001`, `REQ-NW-IF-004` |
| `SWC-NW-FW-POLICY` | `ECU-NW-FW` | Deny-by-default VLAN/CAN ID/service ID rules, token buckets, IDS mirror | ASIL-B / SEC / MACsec | `REQ-NW-SEC-001`..`002` |
| `SWC-NW-BGW-SD` | `ECU-NW-BGW` | SOME/IP-SD allowlist, DDS participant bridge, endpoint health | ASIL-B / TLS | `REQ-NW-SEC-004`, `UC-NW-009` |
| `SWC-NW-DOIP-ROUTER` | `ECU-NW-DIAG` | UDP discovery, routing activation, `0x29` auth gate, UDS gateway | ASIL-B / SEC | `REQ-NW-DIAG-001`..`004` |
| `SWC-HPC-ORCH` | `HPC-CENTRAL` | Power/energy/thermal arbitration, VHM/OTA orchestration | ASIL-D supervisor | `REQ-NW-FR-004`, `UC-NW-012` |
| `SWC-HPC-ADS-SUP` | `HPC-ADAS` | Fusion timebase check, deadline monitor, MRM request | ASIL-D / SIL-3 *(assumption)* | `REQ-NW-SF-003` |
| `SWC-HPC-VM-ISO` | `HPC-COCKPIT` | Hypervisor isolation, ASIL-B warning overlay | ASIL-B / FFI | `REQ-NW-SF-004`, `REQ-NW-FR-004` |

### 6.2 Functional and algorithmic flow (FR / ALG)

Decision gates implement E2E CRC/counter/DataID/freshness, route-table CRC, SecOC MAC, trust-zone policy and TSN policing before any forward or actuation. Traces `REQ-NW-FR-001`..`003`, `REQ-NW-SF-001`..`002`, `REQ-NW-SEC-001`, `REQ-NW-IF-001`.

```mermaid
flowchart TD
  START["Receive PDU or SOME-IP event"] --> E2E{"E2E CRC counter DataID and freshness valid"}
  E2E -- "No" --> DEF["Substitute safe default and report Dem event"]
  E2E -- "Yes" --> SEC{"MACsec or SecOC and policy allowlist pass"}
  SEC -- "No" --> DROP["Drop frame and log security event"]
  SEC -- "Yes" --> ROUTE{"Route table CRC and logical address valid"}
  ROUTE -- "No" --> NOFWD["Inhibit forwarding and restore last-known-good table"]
  ROUTE -- "Yes" --> HB{"ZoneHeartbeat within 3-miss 60 ms debounce illustrative"}
  HB -- "No" --> ISOL["Isolate zone channel and inhibit affected rim outputs"]
  HB -- "Yes" --> QBV{"802.1Qci policer and Qbv window accept"}
  QBV -- "No" --> SHED["Police or shed best-effort traffic"]
  QBV -- "Yes" --> FRER{"802.1CB FRER duplicate or primary path"}
  FRER -- "Duplicate" --> ELIM["Eliminate duplicate at listener"]
  FRER -- "Primary" --> S2S{"Translation required CP to AP"}
  S2S -- "Yes" --> TRANS["Translation SWC serialize SOME-IP"]
  S2S -- "No" --> DELIVER["Deliver to application SWC"]
  TRANS --> DELIVER
  ISOL --> CHECK{"Braking steering and HV paths local and available"}
  CHECK -- "Yes" --> DEG["Degraded zone mode with safety island active"]
  CHECK -- "No" --> SAFE["Assert hard-wired safe state and minimal risk manoeuvre"]
  DEF --> CHECK
  NOFWD --> CHECK
```

### 6.3 Zone failure decision flowchart (ALG-SDV-002)

Traces `REQ-NW-PERF-003`, `REQ-NW-SF-001`, `UC-NW-006`.

```mermaid
flowchart TD
  MON["Monitor ZCU heartbeat and eFuse status"] --> VAL{"E2E CRC counter and freshness valid"}
  VAL -- "No" --> SUB["Substitute safe default and report Dem event"]
  VAL -- "Yes" --> MISS{"Three consecutive heartbeats missed within 60 ms illustrative"}
  MISS -- "No" --> NOM["Continue normal routing and TSN schedule"]
  MISS -- "Yes" --> EF{"eFuse overcurrent or CAN bus-off present"}
  EF -- "Yes" --> ISO["Isolate failed channel and inhibit rim outputs"]
  EF -- "No" --> RST["Bounded restart with independent watchdog"]
  ISO --> LOC{"Local braking steering and HV contactor paths available"}
  RST --> LOC
  LOC -- "Yes" --> DEG["Degraded zone mode and bounded state resync"]
  LOC -- "No" --> STOP["Hard-wired safe state and minimal risk manoeuvre"]
  DEG --> VER["Fault-free cycles and valid frames verified"]
  VER --> NOM
  STOP --> EDR["Latch EDR evidence and restrict DoIP to read access"]
```

### 6.4 SWE.3 module design and SWE.4 code-level pattern

**Module `MOD-NW-001` — `SWC-ZC-RIM-IO` / `SWC-NW-ROUTE-MATRIX` contract:**

| Attribute | Design |
|---|---|
| Provided ports | `ZoneStateOut` (SOME/IP event), `SafeDefaultRequest`, `DemEventOut` |
| Required ports | `RimPduIn` (CAN FD/LIN ISignalPDU), `E2EStatusIn`, `RouteTableIn`, `HeartbeatTick` |
| Runnables | `RE_RimRxIndication`, `RE_RouteAndSupervise`, `RE_SafeStateGuard`, `RE_DebounceHeartbeat` |
| Internal data | Static PDU shadow buffer, `uint32` alive-counter window, CRC-checked route table copy, dual-inverted 8-bit safety enable (`safety_ok` / `~safety_ok`), `Dem` event bitfield |
| Error handling | `E_OK`, `E_E2E_FAIL`, `E_ROUTE_CRC_FAIL`, `E_SEC_MAC_FAIL`, `E_TIMEOUT`; any non-`E_OK` inhibits forwarding, substitutes configured safe default and raises `Dem` event |
| SWE.4 rules | Static allocation only, bounded loops, explicit initialisation, no dynamic memory, MISRA C:2025 / CERT C compliant, E2E before actuation, dual-inverted safety storage, `Dem` guard |

```c
/* SWE.4 illustrative skeleton; MISRA C:2025 / CERT C oriented, static allocation */
#include "nw_route_types.h"

static RimPduBufferType rim_shadow[NW_RIM_CHANNELS];
static uint8 safety_enable;
static uint8 safety_enable_inv;

Std_ReturnType Nw_ForwardRimPdu(const PduIdType rx_id,
                                const PduInfoType *rx_pdu,
                                const RouteTableEntryType *route)
{
    Std_ReturnType ret = E_E2E_FAIL;

    if ((rx_pdu == NULL) || (route == NULL) || (rx_id >= NW_RIM_CHANNELS)) {
        return E_NOT_OK;
    }
    /* E2E CRC, alive counter, DataID and freshness checked before any forward */
    if (Nw_E2e_Check(rx_pdu, route->data_id, &rx_pdu->metadata) == E_OK) {
        if (Nw_Secoc_Verify(rx_pdu, route->secoc_group) == E_OK) {
            if (Nw_RouteTableCrcValid(route) == E_OK) {
                rim_shadow[rx_id] = *rx_pdu;
                if ((safety_enable == 0xA5U) && (safety_enable_inv == 0x5AU)) {
                    ret = Nw_SomeIpPublish(route->service_id, &rim_shadow[rx_id]);
                } else {
                    ret = E_SAFE_STATE_ACTIVE;
                }
            } else {
                ret = E_ROUTE_CRC_FAIL;
            }
        } else {
            ret = E_SEC_MAC_FAIL;
        }
    }
    if (ret != E_OK) {
        Nw_SubstituteSafeDefault(rx_id);
        Dem_SetEventStatus(NW_DFC_ROUTE_OR_E2E, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## 7. Interaction sequences and time synchronisation

### 7.1 Boot, wake, heartbeat and safe-state sequence (SYS.2 / SWE.2)

Traces `REQ-NW-PERF-001`..`003`, `REQ-NW-SF-001`..`002`, `UC-NW-001`, `UC-NW-006`. Heartbeats terminate at `ECU-SY-SAFE` and the safety island, not solely at `HPC-CENTRAL`, so loss of the central orchestration host cannot suppress the safe-state gate.

```mermaid
sequenceDiagram
  participant WS as "Wake source PEPS or timer"
  participant ZFL as "ZCU-FL and ZCU-FR RL RR"
  participant CGW as "ECU-NW-CGW"
  participant SW as "ECU-NW-SW and ECU-NW-TSYNC"
  participant HPC as "HPC-CENTRAL"
  participant SAF as "ECU-SY-SAFE"
  participant EDG as "Local safety island ECU"
  WS->>ZFL: "Partial networking wake frame with PNC vector"
  ZFL->>CGW: "Wake attribution and Ethernet NM wake"
  CGW->>SW: "Enable TSN plane and request gPTP sync"
  SW->>HPC: "Sync valid and grandmaster elected"
  HPC->>ZFL: "Secure boot and A/B slot confirmation request"
  ZFL->>HPC: "A slot verified and ZoneHeartbeat started"
  HPC->>SAF: "Heartbeat supervision enabled"
  loop Every 20 ms illustrative
    ZFL->>SAF: "ZoneHeartbeat with sequence counter"
    SAF->>EDG: "Plausibility and watchdog check"
  end
  ZFL--xSAF: "Three missed heartbeats illustrative"
  SAF->>HPC: "Zone fault reported and Dem event latched"
  SAF->>EDG: "Independent safe-state gate asserted if actuator path lost"
  HPC->>ZFL: "Bounded restart and state resync command"
```

### 7.2 DoIP, UDS and OTA staging sequence (SYS.2 / SWE.2)

Traces `REQ-NW-DIAG-001`..`004`, `REQ-NW-SEC-003`, `REQ-NW-CFG-004`, `UC-NW-010`, `UC-NW-011`.

```mermaid
sequenceDiagram
  participant TST as "Workshop diagnostic tester"
  participant DIA as "ECU-NW-DIAG"
  participant CGW as "ECU-NW-CGW"
  participant ZCU as "ZCU-FL target ECU"
  participant HPC as "HPC-CENTRAL UCM"
  TST->>DIA: "UDP 13400 vehicle discovery request"
  DIA-->>TST: "Vehicle announcement VIN and logical address"
  TST->>DIA: "TCP 13400 or TLS 3496 handshake"
  TST->>DIA: "Routing activation 0x0005 with source address"
  DIA->>DIA: "Allowlist and rate-limit check"
  DIA-->>TST: "Routing activation response 0x10 or denial 0x07"
  TST->>DIA: "UDS 0x29 Authentication certificate or challenge"
  DIA-->>TST: "Authentication granted or NRC 0x34"
  TST->>CGW: "UDS 0x10 0x02 and 0x28 02 and 0x85 02"
  CGW->>ZCU: "Translate to UDSonCAN ISO-TP or UDSonLIN"
  ZCU-->>CGW: "Positive response with preserved P2 timing"
  HPC->>ZCU: "Signed A/B inactive-slot image staging"
  ZCU->>HPC: "CRC and signature verification result"
  alt "Verification OK"
    HPC->>ZCU: "Confirm activation and restore 0x28 01 and 0x85 01"
  else "Verification failed"
    HPC->>ZCU: "Rollback to known-good slot and latch Dem event"
  end
  CGW-->>DIA: "Aggregated UDS response"
  DIA-->>TST: "DoIP diagnostic message 0x8001"
```

### 7.3 gPTP grandmaster BMCA and holdover state machine (SWE.3)

Traces `REQ-NW-PERF-001`, `REQ-NW-IF-004`, `REQ-NW-SF-003`, `UC-NW-005`.

```mermaid
stateDiagram-v2
  [*] --> FREE_RUN: "Power-on before GNSS lock"
  FREE_RUN --> GRANDMASTER: "GNSS 1PPS valid and BMCA won"
  GRANDMASTER --> DUAL_DOMAIN: "Static secondary domain configured 802.1ASdm"
  DUAL_DOMAIN --> HOT_STANDBY: "Primary GM or 1PPS lost and skew valid"
  HOT_STANDBY --> DUAL_DOMAIN: "Primary requalified via interworking function"
  HOT_STANDBY --> HOLDOVER: "Secondary domain quality invalid"
  DUAL_DOMAIN --> HOLDOVER: "Secondary domain disabled on variant"
  GRANDMASTER --> HOLDOVER: "GNSS lost or Announce interval expired"
  HOLDOVER --> GRANDMASTER: "1PPS and Announce restored within 30 s illustrative"
  HOLDOVER --> BMCA_REELECT: "Holdover timer expired illustrative"
  BMCA_REELECT --> SLAVE: "Peer elected as new grandmaster"
  BMCA_REELECT --> GRANDMASTER: "Local clock wins BMCA"
  SLAVE --> GRANDMASTER: "Peer failure and local holdover valid"
  GRANDMASTER --> FREE_RUN: "Clock fault or sync status invalid"
  FREE_RUN --> INVALID_TIME: "Fusion timebase invalid flag"
  DUAL_DOMAIN --> INVALID_TIME: "Both domains fail skew or quality check"
  INVALID_TIME --> GRANDMASTER: "Valid time restored"
```

---

## 8. Complete 14-row per-canonical-ID derivation table

All 14 canonical IDs are covered exactly once. SoC classes are generic classes *(illustrative)* aligned with the catalogue's illustrative silicon selections; no OEM part-number commitment is made. Gate notation lists the primary placement gate first and any additional gate in parentheses.

| Canonical ID | Role | Host | SoC class *(illustrative)* | Stack | SWCs | Safety *(illustrative)* | Gates G1–G5 | Signals / services | Failure modes / DTC |
|---|---|---|---|---|---|---|---|---|---|
| `ECU-NW-CGW` | Central gateway: CAN/Ethernet PDU routing, S2S translation, diagnostic address mapping | `HPC-CENTRAL` | ASIL-D capable gateway MCU with HSM and multi-bus PHYs | CAN FD, LIN, 1000BASE-T1, SOME/IP, DoIP, SecOC, ISO-TP, AUTOSAR CP | `SWC-NW-S2S-TRANS`, `SWC-NW-ROUTE-MATRIX`, `SWC-NW-DOIP-ROUTER` | ASIL-D | G3 + G4 (SHARED with independent safety gate), G1/G5 boundary | `VehicleSpeed` SOME/IP event, CAN FD↔SOME/IP translation, DoIP/UDSonCAN/UDSonLIN routing, logical-address table | Route-table CRC failure, PDU E2E failure, trunk bus-off; no invalid PDU forwarded; `Dem` route/E2E DFC, receiver-side `U0140-87` *(illustrative)* |
| `ECU-NW-FW` | Firewall and security policy enforcement, MACsec/IPsec, rate limiting, IDS mirror | `HPC-CENTRAL` | Gateway security MCU/SoC with HSM and TCAM rule engine | MACsec, IPsec, VLAN trust zones, SecOC, IDS mirror | `SWC-NW-FW-POLICY` | ASIL-B / SEC | G3 (HPC), G4 safety allowlist preserved | Inter-zone frame filter rules, SOME/IP service-ID and DoIP logical-address ACLs, token buckets, security events | Policy CRC mismatch, rule-engine health fault, DoIP activation flood; fail-closed with safety allowlist; security-event log (no traffic DTC by design) |
| `ECU-NW-SW` | Deterministic TSN switch fabric, ring A/B FRER, gPTP transit, mirror port | `HPC-CENTRAL` | Dual TSN switch devices with 1000/10GBASE-T1 PHYs, redundant supplies | IEEE 802.1AS, 802.1Qbv, 802.1Qci, 802.1CB, VLAN | `SWC-NW-TSN-CFG` | ASIL-B | G3 (HPC), G4 via dual-plane redundancy | Class A–D scheduled streams, `gPTP Sync/Follow_Up/Announce`, FRER R-TAG replication/elimination, IDS mirror | Plane A link loss, Qbv schedule drift, Announce timeout, elimination gap; switch to plane B; `Dem` link/FRER DFC |
| `ECU-NW-BGW` | Backbone service gateway: SOME/IP-SD arbitration, SOME/IP ↔ DDS bridge, service allowlist | `HPC-CENTRAL` | HPC virtual partition with HSM-backed config | SOME/IP-SD, DDS, AUTOSAR AP, TLS | `SWC-NW-BGW-SD` | ASIL-B | G3 (HPC partition) | `OfferService`, `SubscribeEvent`, eventgroups, DDS participant discovery, service-health status | Unauthorised service offer, DDS participant liveness loss; reject unlisted service; `Dem` service-endpoint DFC |
| `ECU-NW-TSYNC` | gPTP grandmaster, `StbM` time base, GNSS 1PPS plausibility, CAN time-sync reference | `HPC-CENTRAL` | HPC partition plus GNSS receiver and OCXO/TCXO holdover | IEEE 802.1AS, BMCA, StbM, CAN time sync | `SWC-NW-GPTP-GM` | ASIL-D (fusion timebase) *(illustrative)* | G3 (HPC), G4 peer election for ADS timebase | `Sync`, `Follow_Up`, `Announce`, 1PPS, sync-status flag (synced/holdover/free-running), CAN time-sync reference | GNSS spoof/loss, oscillator fault, Announce timeout; holdover then BMCA re-election; `Dem` sync-status DFC, invalid-time fusion flag |
| `ECU-NW-DIAG` | Diagnostics / DoIP router: OBD termination, activation, UDS gateway and `0x29` auth gate | `HPC-CENTRAL` | Gateway MCU with DoIP PHY, OBD activation circuitry, CAN FD transceiver | DoIP ISO 13400-2, UDS ISO 14229, TLS 1.3 *(optional)*, ISO-TP | `SWC-NW-DOIP-ROUTER` | ASIL-B / SEC | G3 (HPC), external-diagnostic trust boundary | UDP 13400 discovery, TCP 13400/TLS 3496 *(assumption)*, `0x0005` activation, `0x8001` diagnostic message, NRC wrapping | Routing-table CRC failure, activation flood, OBD line fault; reject/rate-limit, read-only workshop diagnostics; `Dem` DoIP DFC |
| `ECU-ZC-REF` | Baseline zone-controller software package reference (legacy BCM I/O, gateway, power, update), **not a second hardware box** *(assumption)* | `ZCU-FL` | Shared `ZCU-FL` zone application MCU class | CAN FD, LIN, 100/1000BASE-T1, SOME/IP, PduR/Com, AUTOSAR CP | `SWC-ZC-RIM-IO`, `SWC-ZC-PWR-EFUSE`, `SWC-NW-S2S-TRANS`, baseline update SWC | ASIL-B | G2 (ZCU software baseline on `ZCU-FL`), no independent G1/G4 path | Legacy BCM PDU gateway, rim I/O adapters, baseline UDS/Dem handling, update staging | Legacy BCM PDU timeout, baseline SWC fault on shared host; inherits `ZCU-FL` degraded-zone safe state; receiver-side `U0140-87` *(illustrative)* |
| `ZCU-FL` | Front-left zone controller/gateway: left headlamp, FL door/latch, FL wheel speed, FL radar/camera, V2X front radio | `ZCU-FL` | Zone application processor plus independent lockstep safety island, 2x CAN FD + LIN, 1000BASE-T1 TC10 PHY, eFuse drivers, HSM, PMIC | 1000BASE-T1, CAN FD, LIN, TSN 802.1Qbv, SOME/IP-SD, AUTOSAR CP | `SWC-ZC-RIM-IO`, `SWC-ZC-HB-SUP`, `SWC-ZC-PWR-EFUSE`, plus `ECU-ZC-REF` baseline SWCs | ASIL-D | G2 (+ G4 for safety-island supervision); G1 actuators stay local | `ZoneHeartbeat`, `eFuseStatus`, FL rim PDUs, sensor pre-aggregation, SOME/IP zone state, Dem/OTA staging | eFuse trip, bus-off, heartbeat 3-miss / 60 ms *(illustrative)*, undervoltage; FL comfort loads off, brake/steer/HV on safety island; `U0140-87` *(illustrative)*, `Dem` zone/efuse DFC |
| `ZCU-FR` | Front-right zone controller/gateway: right headlamp, FR door/mirror, steering-column switches, FR corner radar | `ZCU-FR` | Zone application processor plus independent lockstep safety island, CAN FD/LIN, 1000BASE-T1 TC10 PHY, eFuse drivers, HSM | 1000BASE-T1, CAN FD, LIN, TSN, SOME/IP-SD, AUTOSAR CP | `SWC-ZC-RIM-IO`, `SWC-ZC-HB-SUP`, `SWC-ZC-PWR-EFUSE` | ASIL-D | G2 (+ G4 for safety-island supervision) | `ZoneHeartbeat`, `eFuseStatus`, FR rim PDUs, steering-column interface, SOME/IP zone state | Rim bus-off, heartbeat loss, steering-column stuck/plausibility fault; FR comfort off, `ECU-CH-EPS` stays local; `Dem` zone/efuse DFC |
| `ZCU-RL` | Rear-left zone controller/gateway: RL door/seat, EPB status, fuel/supply module, RL wheel speed, rear-left lighting | `ZCU-RL` | Zone application processor plus independent lockstep safety island, CAN FD/LIN, 1000BASE-T1 TC10 PHY, eFuse groups, HSM | 1000BASE-T1, CAN FD, LIN, TSN, SOME/IP-SD, AUTOSAR CP | `SWC-ZC-RIM-IO`, `SWC-ZC-HB-SUP`, `SWC-ZC-PWR-EFUSE` | ASIL-D | G2 (+ G4 for EPB safety gateway) | `ZoneHeartbeat`, `eFuseStatus`, RL rim PDUs, EPB gateway command authentication, SOME/IP zone state | eFuse trip, heartbeat loss, EPB gateway timeout; RL comfort off, EPB applied/held by `ECU-CH-EPB` local path; `Dem` zone/efuse DFC |
| `ZCU-RR` | Rear-right zone controller/gateway: tailgate, RR door/seat, rear lighting, SCR/AEX, RR wheel speed, charge port on EV variants | `ZCU-RR` | Zone application processor plus independent lockstep safety island, CAN FD/LIN, 1000BASE-T1 TC10 PHY, eFuse groups, HSM | 1000BASE-T1, CAN FD, LIN, TSN, SOME/IP-SD, AUTOSAR CP | `SWC-ZC-RIM-IO`, `SWC-ZC-HB-SUP`, `SWC-ZC-PWR-EFUSE` | ASIL-D | G2 (+ G4 for charge-port HVIL gateway) | `ZoneHeartbeat`, `eFuseStatus`, RR rim PDUs, tailgate and aftertreatment gateway, HVIL interlock feedback | Tailgate anti-pinch fault, heartbeat loss, charge-port gateway timeout; RR comfort off, HV contactors on local path; `Dem` zone/efuse DFC |
| `HPC-CENTRAL` | Central vehicle/orchestration HPC: power-mode arbitration, energy/thermal strategy, VHM, OTA, diagnostics orchestration | `HPC-CENTRAL` | Dual high-performance compute SoC plus safety MCU, ECC DDR, A/B UFS/eMMC, dual 1000BASE-T1 PHY, HSM, cold plate | AUTOSAR AP, SOME/IP, TSN, gPTP client, TLS 1.3, UCM/Dcm/Dem | `SWC-HPC-ORCH`, `SWC-NW-S2S-TRANS`, `SWC-NW-ROUTE-MATRIX`, `SWC-NW-FW-POLICY`, `SWC-NW-TSN-CFG`, `SWC-NW-GPTP-GM`, `SWC-NW-BGW-SD`, `SWC-NW-DOIP-ROUTER` | ASIL-D supervisor *(illustrative)* | G3 (+ G4 with `ECU-SY-SAFE`), hosts `ECU-NW-*` vECUs | Power-mode arbitration, `ThermalDemand`, `DoorLockCommand`, VHM aggregation, OTA campaign manifest, SOME/IP-SD offers | Heartbeat loss at `ECU-SY-SAFE`, A/B slot CRC failure, thermal throttle; last authoritative mode held, safe state by `ECU-SY-SAFE`; `Dem` supervisor/OTA DFC |
| `HPC-ADAS` | ADAS / automated driving HPC: sensor fusion, behaviour planning, ADS supervision, constrained requests | `HPC-ADAS` | Dual ADAS SoC with lockstep safety island, 10GBASE-T1 PHY, camera deserialisers, ECC DDR, A/B flash, liquid cold plate | DDS, AUTOSAR AP, TSN 802.1Qbv/Qci, SOME/IP, E2E, MACsec | `SWC-HPC-ADS-SUP`, DDS fusion/planning SWCs, safety-island supervisor | ASIL-D / SIL-3 *(illustrative / assumption)* | G3 + G4 (supervisor on safety island), G1 direct ASIL-D channel | gPTP-stamped camera/radar/LiDAR feeds, HD map, V2X, `TorqueRequestArb`, `BrakeDecelReq`, MRM request | Sensor disagreement, invalid gPTP timebase, fusion deadline miss; MRM to `ECU-CH-BBW`/`ECU-CH-EPS`, safe stop, EDR latch; `Dem`/`DFC` fusion/timebase fault |
| `HPC-COCKPIT` | Cockpit / infotainment HPC: graphics compositing, ASIL-B warning overlay, HMI state, rear-seat services | `HPC-COCKPIT` | Cockpit-class SoC with hypervisor, GPU, display/audio bridges, 1000BASE-T1 PHY, A/B flash | SOME/IP, AUTOSAR AP, hardened POSIX guest plus safety VM *(assumption)*, MACsec | `SWC-HPC-VM-ISO`, compositor, warning-overlay and HMI-state SWCs | ASIL-B (warning/tell-tales) | G3 (+ G4 for ASIL-B partition), FFI by hypervisor | Cluster/HUD/IVI requests, tell-tales, warning overlay, `VehicleSpeed` display, HMI state to `HPC-CENTRAL` | Compositor hang, display link loss, thermal throttle; ASIL-B warning overlay on independent safety VM, QM media shed; `Dem` display/VM DFC |

---

## 9. Failure modes, safe states and DTC discipline

| Failure | Detection | Immediate reaction | Safe state | Recovery | Trace |
|---|---|---|---|---|---|
| Single `ZCU-*` power loss or eFuse trip | `ZoneHeartbeat` timeout, eFuse status, bus guardian | Isolate rim outputs, mark signals invalid, `Dem`/EDR event | Corner comfort off; braking/steering/HV on local safety island | Bounded restart, valid-frame and fault-free cycle check | `REQ-NW-SF-001`, `REQ-NW-PERF-003` |
| `HPC-CENTRAL` loss | Heartbeat loss at `ECU-SY-SAFE` and ZCUs | Freeze orchestration, hold last authoritative mode | Controlled deceleration via `ECU-CH-BBW`/`ECU-CH-ESC`; no OTA or diagnostic writes | Redundant compute or reboot with UCM confirmation | `UC-NW-012`, `SF-SDV-001` |
| `HPC-ADAS` loss or sensor disagreement | Safety-island cross-check, DDS liveness, gPTP status | MRM request to `ECU-CH-BBW`/`ECU-CH-EPS` | Safe stop with hazard lamps over independent path | Driver acknowledgement and fault clearance | `REQ-NW-SF-003` |
| `ECU-NW-SW` plane A loss | Link down, FRER elimination gap, Announce loss | Switch critical streams to plane B; timebase holdover | Degraded bandwidth; ASIL-D local loops unaffected | Replace switch plane, resync gPTP | `REQ-NW-FR-003` |
| `ECU-NW-TSYNC` grandmaster loss | GNSS spoof/plausibility fault, Announce timeout | Holdover then BMCA re-election; fusion rejects unsynchronised frames | ADS degrades to safe stop if timebase invalid | Restore 1PPS or elect peer grandmaster | `REQ-NW-PERF-001`, `REQ-NW-IF-004` |
| Dual-domain gPTP skew or secondary domain loss *(ADS variants)* | Interworking-function quality check, time-integrity skew threshold *(illustrative)*, Announce timeout | Reject high-skew updates and select valid time domain; disable fusion on both-domain failure | `HPC-ADAS` rejects unsynchronised sensor frames and requests MRM | Requalify primary GM or restore secondary hot-standby domain | `REQ-NW-PERF-001`, `REQ-NW-IF-004`, `UC-NW-005` |
| `ECU-NW-FW` policy engine fault | Fail-silent health check, policy CRC mismatch | Fail-closed for external/consumer zones with safety allowlist preserved | No external writes; local safety unaffected | Last-known-good CRC-checked rule table | `REQ-NW-SEC-001` |
| `ECU-NW-DIAG` / `ECU-NW-CGW` routing fault | Route table CRC failure, DoIP activation flood | Reject activation, rate-limit, log security event | Read-only workshop diagnostics | Restore signed routing table | `REQ-NW-CFG-003`, `REQ-NW-DIAG-001` |
| CAN FD bus-off at ZCU rim | CanSM / bus-off interrupt | Stop transmission on that channel, substitute defaults | Affected rim actuators hold or release per safe-state table | CanSM bus-off recovery sequence | `REQ-NW-FR-001` |

DTC discipline: proxies (`ECU-NW-DIAG`, `ECU-NW-CGW`, `ZCU-*`) do **not** fabricate target-ECU DTCs; receiving nodes log their own network-loss DTC (generic `U0140-87`, FTB 0x87 *(illustrative)*), while D7 nodes report their own `Dem` faults for E2E, route CRC, heartbeat, sync status, FRER gap and firewall policy. DIDs/RIDs for route-table version, sync status, switch port counters and DoIP activation counters are allocated at variant freeze *(assumption)*.

---

## 10. Open calibration items and trace governance

- Confirm zone-to-HPC uplink data rate, switch plane count and 802.1Qbv gate schedules from the measured production traffic matrix; all latency, bus-load and power numbers above are *(illustrative)* or *(assumption)*.
- Calibrate heartbeat period, debounce window and receiver supervision timeouts against OEM HARA FTTI and ISO 26262 timing analysis.
- Confirm gPTP grandmaster boundary, GNSS holdover duration, dual-domain hot-standby topology (primary GM plus HPC secondary domain), interworking-function placement, drift-tracking TLV use, skew-rejection threshold and PHY asymmetry compensation per IEEE 802.1ASdm-2024 / IEEE 802.1AS-2025 and IEEE 802.1DG-2025.
- Fix DoIP TLS enablement, routing-activation policy, UDS security-level assignment and logical-address map with the OEM CSMS/TARA team.
- Measure active/quiescent current and thermal path of selected silicon at worst-case ambient; confirm liquid-cooling duty cycle.
- Confirm the vECU partition split between `HPC-CENTRAL`, `ECU-NW-CGW`, `ECU-NW-FW`, `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-NW-TSYNC` and `ECU-NW-DIAG` per `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`.
- Fix the S2S realisation per variant: baseline CP Translation SWC + SOME/IP with E2E/SecOC; enable IEEE 1722 ACF TSCF/NTSCF tunneling only after resolving the DRAFT status of AUTOSAR AP `RS_CM_00004`/`RS_CM_00006` and the CP `IEEE1722Tp` CDD-only limitation (no RTE).
- Record HARA and dependent failure analysis (DFA) evidence for every `ASIL-B(D)` requirement (`REQ-NW-FR-002`, `REQ-NW-PERF-002`, `REQ-NW-SF-004`, `REQ-NW-IF-001`): ISO 26262-9 Clause 5 Table 1 decomposes safety requirements only, not safety goals, hardware metric targets stay at the parent ASIL, and independence over shared power, clock, bus and key material must be demonstrated.
- Trace governance: `REQ-NW-*` ↔ `ATP-NW-*`/`STP-NW-*`/`ITP-NW-*`/`UTP-NW-*` bidirectional matrix is maintained under the `spec-kit-v-model` `**Status**: Approved` gate; changes to any canonical ID require re-running the paired test artefact before status promotion.

---

## Reality Cross-Check

- The four-zone plus three-HPC topology is a **derived engineering reference architecture**, not a bill of materials of a single production vehicle; variant subsets are selected from the 153-entry [canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001`.
- **Standard-defined facts** verified against primary sources: AUTOSAR R24-11 CP Translation Software Component for signal-to-service translation and AP `ara::com` S2S/DDS/MACsec support; IEEE 1722 TSCF/NTSCF and ACF handling in `RS_CM_00006`; IEEE 802.1AS-2025 gPTP timing and best timeTransmitter selection; IEEE 802.1DG-2025 automotive TSN profile; IEEE 802.1Qci per-stream filtering/policing; IEEE 802.1Qbv time-aware shaping and IEEE 802.1CB FRER; ISO 13400-2:2025 mandatory DoIP gateway functions with **optional** TLS and firewall; ISO 14229-1 `0x29` Authentication and `0x27` SecurityAccess.
- **Contradiction resolved:** DoIP base transport provides no authentication or encryption by itself; therefore `REQ-NW-SEC-003` and `REQ-NW-CFG-004` make TLS on port 3496 *(assumption)* and `0x29` Authentication explicit engineering decisions rather than assumed standard properties.
- **Contradiction resolved:** AUTOSAR R24-11 S2S is specified for CP↔AP signal/service interoperability via the CP Translation SWC and SOME/IP, while DDS is a separate middleware binding; `ECU-NW-BGW` therefore performs allowlisted service bridging rather than treating DDS and SOME/IP-SD as one protocol. **DRAFT boundary:** AUTOSAR AP R24-11 `RS_CM_00004` (signal/service translation) and `RS_CM_00006` (IEEE 1722 ACF NTSCF/TSCF S2S handling) are labelled `Status: DRAFT`, and CP `IEEE1722Tp` R24-11 interacts only with CDDs (no RTE); therefore IEEE 1722 S2S / ACF tunneling is a forward-compatible option rather than a series-proven baseline.
- **Production reality upgrade (dual-domain gPTP):** IEEE 802.1ASdm-2024 ("Hot Standby and Clock Drift Error Reduction", consolidated into IEEE 802.1AS-2025) specifies two gPTP domains, static hot-standby grandmaster selection without BMCA dependency, an interworking function, quality/skew checks and a drift-tracking TLV enabling 1 us accuracy over 100 hops. Production automated-driving deployments run two domains with primary and HPC-created secondary time sources; `ECU-NW-TSYNC` therefore supports dual-domain hot standby as the ADS-grade variant selection while retaining BMCA/holdover for volume variants.
- **ASIL decomposition discipline:** `ASIL-B(D)` in `REQ-NW-FR-002`, `REQ-NW-PERF-002`, `REQ-NW-SF-004` and `REQ-NW-IF-001` is valid only with a parent safety requirement, sufficient independence evidence and dependent failure analysis per ISO 26262-9 Clause 5 Table 1 and Clause 7; hardware metric targets stay at the original ASIL.
- No ASIL rating, FTTI, bus load, latency, current, power, memory or threshold in this page is a certified OEM value; all unsourced numbers are marked *(illustrative)* or *(assumption)* and require HARA, TARA, timing, traffic-matrix and thermal verification on the selected silicon and variant.
- Keeping ASIL-D actuation local while consolidating orchestration and transport on ZCU/HPC matches placement gates G1–G5 of [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) and `DOM-SDV-003`; `ECU-ZC-REF` remains a software baseline on `ZCU-FL`, not a second hardware controller.
`REQ-NW-FR-001`, `REQ-NW-PERF-001` and `REQ-NW-SF-001` address `G5-001`, `G5-002`, `G5-003`, `G5-025`, `G5-026`, `G5-027`, `G5-029`, `G5-030`, `G5-031`, `W1-016`, `W1-018`, `W2-002`, `W2-007`, `W7-006`, `W7-019` and `G1-044` on gateway translation, deterministic time sync, service versioning, zonal/HPC interference evidence and storage lifetime.

## References

1. AUTOSAR AP R24-11 — Adaptive Platform Release Overview (DDS protocols, IEEE 1722 TSCF/NTSCF and S2S, deterministic TSN) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf> — accessed 2026-12-26.
2. AUTOSAR CP R24-11 — Explanations of Layered Software Architecture (Signal-Service-Translation and Translation Software Component) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
3. AUTOSAR AP R24-11 — Requirements on Communication Management (`RS_CM_00004`, `RS_CM_00006`) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf> — accessed 2026-12-26.
4. AUTOSAR AP R24-11 — Specification of Communication Management (IEEE 1722 S2S binding, MACsec, DDS) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf> — accessed 2026-12-26.
5. AUTOSAR FO R24-11 — Requirements on IEEE 1722 (IEEE Std 1722-2016 transport for time-sensitive applications) — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_IEEE1722.pdf> — accessed 2026-12-26.
6. AUTOSAR FO R24-11 — SOME/IP Protocol Specification and SOME/IP Service Discovery Protocol Specification — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf> ; <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf> — accessed 2026-12-26.
7. IEEE SA — IEEE 802.1AS-2025, Timing and Synchronization for Time-Sensitive Applications — <https://standards.ieee.org/ieee/802.1AS/11968> — accessed 2026-12-26.
8. IEEE SA — IEEE 802.1DG-2025, TSN Profile for Automotive In-Vehicle Ethernet Communications — <https://standards.ieee.org/ieee/802.1DG/7480> — accessed 2026-12-26.
9. IEEE 802.1 TSN Task Group — base standards including 802.1Q-2022, 802.1AS-2025 and 802.1Qci — <https://1.ieee802.org/tsn> ; IEEE 802.1Qci Per-Stream Filtering and Policing — <https://1.ieee802.org/tsn/802-1qci> — accessed 2026-12-26.
10. IEEE SA — TSN for Automotive (gPTP sub-microsecond accuracy range) — <https://engagestandards.ieee.org/rs/211-FYL-955/images/IEEE-SA_TSN_8.5x11_auto_flyer_2026_web.pdf?version=0> — accessed 2026-12-26.
11. ISO — ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP), Part 2 (mandatory gateway functions; optional TLS and firewall) — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
12. ISO — ISO 14229-1:2020 (superseded by ISO 14229-1:2026), Unified diagnostic services, Part 1 — <https://www.iso.org/standard/72439.html?browse=tc> ; <https://iso.org/standard/87962.html> — accessed 2026-12-26.
13. AUTOSAR CP R24-11 — Specification of Diagnostic Communication Manager (UDS `0x29` Authentication and `0x27` SecurityAccess) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
14. ISO — ISO 26262:2018 (Parts 2–9) — <https://www.iso.org/standard/68383.html> ; ISO/SAE 21434:2021 — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
15. IEEE SA — IEEE 802.1ASdm-2024, Amendment 3: Hot Standby and Clock Drift Error Reduction (consolidated into IEEE 802.1AS-2025) — <https://ieeexplore.ieee.org/document/10707145> ; <https://1.ieee802.org/tsn/802-1asdm> — accessed 2026-12-26.
16. AUTOSAR CP R24-11 — Specification of IEEE1722 Transport Protocol Module (`IEEE1722Tp`, CDD-only ACF limitation, no RTE) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf> — accessed 2026-12-26.
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
