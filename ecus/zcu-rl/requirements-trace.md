# ZCU-RL Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [zcu-rl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-rl.md).

## 3. Mandatory Requirement Catalogue (8 Types, 32 Rows)

Every row traces to canonical IDs and to D7 baseline requirement IDs; unsourced numbers carry *(illustrative)* or *(assumption)*. `**Status**: Approved` marks the target gate for each requirement family.

### 3.1 Functional (`FR`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-FR-001` | `ZRL` shall aggregate rear-left CAN FD/LIN rim signals, RL door/seat, fuel supply module, RL wheel speed, rear-left lighting and rear camera rim and expose zone state as SOME/IP events via the Translation SWC; invalid PDUs shall be replaced by configured safe defaults and never forwarded. | HIL corrupt-PDU injection; verify safe-default substitution and Dem event. | ASIL-D / P1 | `ZRL`, `ECU-BD-DCM-RL`, `ECU-BD-SCM-R`, `ECU-PT-FUEL`, `ECU-AD-CAM-R`; `REQ-NW-FR-001` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1; [ISO 17987 / LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZRL-FR-002` | `ZRL` shall act as LIN master for its configured LIN 2.2A / ISO 17987 clusters (RL door `ECU-BD-DCM-RL`, rear seat `ECU-BD-SCM-R`, rear-left lighting and fuel pump `ECU-PT-FUEL`) using schedule tables, wake-up and Go-to-Sleep, with <= 16 nodes per cluster per LIN 2.2A. | LinSM schedule trace, bus-load and sleep conformance test. | ASIL-B(D) / P1 | `ZRL`, `ECU-BD-DCM-RL`, `ECU-BD-SCM-R`, `ECU-PT-FUEL` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1; [ISO 17987 / LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZRL-FR-003` | `SWC-ZRL-EPB-GW` shall authenticate and E2E-protect EPB gateway commands targeting `ECU-CH-EPB` on its hardware-isolated ASIL-D partition of `ZCU-RL` (`G2+G4`), supervise ESC/EPB heartbeat and RL/RR wheel-speed plausibility, and never execute clamp force or release authority itself. | Corrupt EPB gateway PDU and ESC heartbeat fault injection; verify `ECU-CH-EPB` holds clamp or safe release per ESC command. | ASIL-D / P1 | `ZRL`, `ECU-CH-EPB`, `ECU-CH-ESC`, `ECU-CH-ASUS`, `ECU-AD-CAM-R`; `REQ-NW-ENV-002`; `REQ-NW-ENV-002` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1; [ISO 17987 / LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZRL-FR-004` | `ZRL` shall perform CRC-protected static route-table forwarding, FRER duplicate elimination and safe CP-to-AP signal/service translation with `safeTranslation` enabled for safety-relevant events across planes A/B. | Route-table CRC corruption and A/B frame replication test. | ASIL-D / P1 | `ZRL`, `ECU-NW-CGW`; `REQ-NW-FR-002` | [AUTOSAR R24-11 System Template](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf) — accessed 2026-12-26 |

### 3.2 Performance and timing (`PERF`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-PERF-001` | `ZRL` shall operate as a dual-domain gPTP client on primary GM (`ECU-NW-TSYNC` on `HPC-CENTRAL`) and secondary domain, with interworking-function quality check, drift-tracking TLV, time-integrity skew rejection and sub-microsecond class accuracy *(illustrative target)* per IEEE 802.1ASdm-2024 / 802.1AS-2025. | BMCA/hot-standby failover, skew injection and offset trace on both domains. | ASIL-D (fusion timebase) / P1 | `ZRL`, `ECU-NW-TSYNC`; `REQ-NW-PERF-001` | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145), [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html), [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |
| `REQ-ZRL-PERF-002` | Critical control and gPTP frames shall be forwarded inside 802.1Qbv protected windows; RL CAN FD body bus <= 45 percent at 2 Mbit/s data phase and 1000BASE-T1 backbone <= 50 percent *(illustrative)*. | Worst-case traffic-matrix load and latency capture on HIL. | ASIL-B(D) / P1 | `ZRL`, `ECU-NW-SW`; `REQ-NW-PERF-002` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/), [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html) — accessed 2026-12-26; [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZRL-PERF-003` | `ZoneHeartbeat` shall be emitted at 20 ms period with 3 consecutive missed frames / 60 ms debounce before zone degradation; wake propagation to `HPC-CENTRAL` <= 250 ms *(illustrative)*. | Timestamped heartbeat-loss and wake-latency bench test. | ASIL-D / P1 | `ZRL`, `HPC-CENTRAL`; `REQ-NW-PERF-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZRL-PERF-004` | Emergency rail shutdown and safe-default substitution shall complete within FTTI <= 20 ms *(illustrative)*; diagnostic routing overhead <= 10 ms per direction *(illustrative)*. | Fault-injection timing measurement on HIL and DoIP-to-UDSonCAN round-trip test. | ASIL-D / P1 | `ZRL`, `ECU-NW-DIAG`; `REQ-NW-PERF-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |

### 3.3 Safety (ISO 26262)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-SF-001` | Loss of `ZCU-RL` shall not remove braking, EPB clamp hold, steering, airbag, HV contactor or propulsion inhibition paths; `ECU-CH-EPB` holds its mechanical clamp via its local ASIL-D path, and steering torque remains on `ECU-CH-EPS` on `SAFETY-ISLAND`. | FMEA/FTA plus HIL power-cut of `ZRL`; verify local paths intact. | ASIL-D / P1 | `ZRL`, `ECU-CH-EPB` on `ZCU-RL` ASIL-D partition, `ECU-CH-BBW`, `ECU-CH-EPS` on `SAFETY-ISLAND`, `ECU-SY-SAFE`; `REQ-NW-SF-001` | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |
| `REQ-ZRL-SF-002` | `ZRL` safety island shall implement lockstep / program-flow monitoring and dual-inverted safety-state detection within FTTI <= 20 ms *(illustrative)* and drive the zone to its defined safe state on detection. | Fault injection on lockstep core, clock and inverted storage. | ASIL-D / P1 | `ZRL`; `REQ-NW-SF-002` | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |
| `REQ-ZRL-SF-003` | An E2E or SecOC check failure on RL wheel-speed, EPB gateway status, rear camera rim and suspension commands shall be detected before actuation or fusion forwarding; substitution by configured safe default shall be reported to Dem. | E2E CRC/counter/DataID and SecOC MAC fault injection. | ASIL-D / P1 | `ZRL`, `HPC-ADAS`; `REQ-NW-IF-001` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) — accessed 2026-12-26 |
| `REQ-ZRL-SF-004` | Freedom from interference shall be preserved between QM legacy/body SWCs and ASIL-D rim/gateway functions by partition separation, TSN class-A windows and firewall rules that forbid direct QM actuator assertion. | FFI audit and resource-starvation stress test. | ASIL-B(D) / P1 | `ZRL`; `REQ-NW-SF-004` | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018 Clause 5](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |

### 3.4 Security (ISO/SAE 21434, UN R155/R156)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-SEC-001` | `ZRL` shall verify HSM-backed secure boot and signed A/B images before executing any zone SWC; a failed signature shall block activation and retain last-known-good slot. | Tamper image flash; verify boot rejection and rollback. | ASIL-B / SEC / P1 | `ZRL`, `ECU-SY-HSM`; `SEC-SDV-002` | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) — accessed 2026-12-26 |
| `REQ-ZRL-SEC-002` | Safety-relevant CAN FD PDUs and SOME/IP events shall use SecOC MAC and freshness counter; S2S translation shall re-secure the transport chain when payload layout changes (`secureTranslation` true). | MAC corruption and replay injection on both bus domains. | ASIL-B(D) / SEC / P1 | `ZRL`, `ECU-NW-CGW`; `REQ-NW-FR-002` | [AUTOSAR R24-11 SecOC](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZRL-SEC-003` | Diagnostic write, actuator and flash services on `ZRL` shall be gated by `0x29` Authentication (preferred over `0x27` SecurityAccess per ISO 14229-1:2026), standstill < 5 km/h *(illustrative)* and voltage checks; unauthenticated requests return NRC `0x34`. | Negative UDS test of `0x2E`/`0x2F`/`0x31`/`0x34`. | ASIL-B / SEC / P1 | `ZRL`, `ECU-NW-DIAG`; `REQ-NW-SEC-003` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-ZRL-SEC-004` | `ZRL` shall enforce deny-by-default route and service-ID allowlists and emit StbM-timestamped security events to the IDS mirror on unauthorised LIN/CAN/Ethernet frames. | Inject unlisted SOME/IP service ID and spoofed PDU; verify drop and event log. | SEC / P2 | `ZRL`, `ECU-NW-FW`; `REQ-NW-SEC-004` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |

### 3.5 Diagnostics (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-DIAG-001` | `ZRL` shall support UDS ISO 14229-1 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x34`-`0x37`, `0x3E`, `0x85` over UDSonCAN and routed DoIP/UDSonIP via `ECU-NW-DIAG`; `0x27` and `0x29` are distinct services and shall not be conflated. | UDS service matrix test with functional and physical addressing. | ASIL-B / P1 | `ZRL`, `ECU-NW-DIAG`; `REQ-NW-DIAG-002` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-ZRL-DIAG-002` | `ZRL` shall own its own Dem events (route CRC, E2E/SecOC, eFuse trip, EPB gateway timeout, suspension comms, heartbeat loss, dual-domain sync status, LIN bus-off) and shall not generate target-ECU DTCs on proxy paths. | Disconnect RL CAN FD branch; verify receiver-side DTC only plus local Dem events. | ASIL-B / P2 | `ZRL`; `REQ-NW-DIAG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.5 |
| `REQ-ZRL-DIAG-003` | During OTA programming, `ZRL` shall honour `0x10 0x02`, `0x28` CommunicationControl and `0x85 02` DTC suspension and restore `0x85 01`/`0x28 01` on session end or timeout per UN R156 01 series RXSWIN governance. | Forced-abort campaign test; verify communication and DTC restore. | ASIL-B / P1 | `ZRL`, `HPC-CENTRAL`; `REQ-NW-DIAG-004` | [UNECE UN R156 01 series](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) — accessed 2026-12-26 |
| `REQ-ZRL-DIAG-004` | DIDs and Routines shall expose eFuse channel state, EPB gateway health, suspension damping and ride-height status, and eFuse channel state, TSN dual-domain sync status and variant manifest for workshop diagnostics, with DFC snapshot capture on safety-island trip. | DID read and RID routine execution test; snapshot freeze-frame check. | ASIL-B / P2 | `ZRL`; `IF-NET-005` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.6 Configuration and variant (`CFG`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-CFG-001` | LIN schedule tables, eFuse channel map, Qbv gate schedule, Qci filters and FRER stream IDs shall be generated from the signed traffic matrix for `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` without changing canonical IDs. | VariantManifest review and build-matrix diff. | QM / P2 | `ZRL`; `REQ-NW-CFG-001` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/), [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.6 — accessed 2026-12-26 |
| `REQ-ZRL-CFG-002` | `ZRL` shall load a CRC-protected static route table with signed update and last-known-good fallback; CRC mismatch shall inhibit forwarding. | Corrupt route table on bench; verify fail-no-forward and Dem event. | ASIL-D / P1 | `ZRL`; `REQ-NW-CFG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.6 |
| `REQ-ZRL-CFG-003` | Legacy/body software composition on `ZRL` shall be configurable per variant while inheriting the `ZRL` partition boundary and degraded-zone safe state. | Build-matrix check and FFI audit. | ASIL-B(D) / P2 | `ZRL`; `REQ-NW-CFG-001` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 |
| `REQ-ZRL-CFG-004` | Diagnostic logical-address map, security-level assignment and DoIP/TLS policy (optional TLS port 3496 per ISO 13400-2:2025) shall be configurable per OEM CSMS/TARA policy *(assumption pending sign-off)*. | CSMS configuration audit and UDS negative-response matrix. | SEC / P2 | `ZRL`, `ECU-NW-DIAG`; `REQ-NW-CFG-004` | [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.7 Interface (`IF`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-IF-001` | `VehicleSpeed` (20 ms period, 100 ms timeout *(illustrative)*), `DoorLockCommand`, `EpbGatewayCommand`, `ZoneHeartbeat`, `SuspensionStatus` and `eFuseStatus` shall carry AUTOSAR E2E CRC, alive counter and DataID; CAN FD payload up to 64 bytes per ISO 11898-1; LIN at 1-20 kbit/s per ISO 17987. | E2E profile conformance and bus-load measurement. | ASIL-B(D) / P1 | `ZRL`, `HPC-CENTRAL`; `REQ-NW-IF-001` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [SOME/IP](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZRL-IF-002` | SOME/IP and SOME/IP-SD services shall use big-endian wire serialisation with OfferService/SubscribeEvent and eventgroups; CP-to-AP translation shall use the Translation SWC above the RTE. | SOME/IP header and S2S conformance capture. | ASIL-B / P1 | `ZRL`, `ECU-NW-CGW`; `REQ-NW-IF-002` | [AUTOSAR FO SOME/IP-SD](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZRL-IF-003` | `ZRL` shall consume `StbM` time from dual-domain 802.1AS Sync/Follow_Up/Announce and IWF quality indications and expose synchronised timestamps with a trusted/untrusted sync-status flag to rim diagnostics and security events. | BMCA/hot-standby convergence, skew rejection and timestamp offset test. | ASIL-D / P1 | `ZRL`, `ECU-NW-TSYNC`; `REQ-NW-IF-004` | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145) — accessed 2026-12-26 |
| `REQ-ZRL-IF-004` | EPB gateway commands shall use AUTOSAR E2E CRC/counter/DataID plus SecOC MAC with freshness on the `PWR-ZCU-RL / ZONE-RL-LOAD` channel to `ECU-CH-EPB`; EPB clamp hold or safe release is executed locally by `ECU-CH-EPB` per ESC command with paired-zone state mirror, never by `ZCU-RL` rim logic. | Replay and corruption injection on EPB gateway PDU; verify `ECU-CH-EPB` holds clamp and rejects replay. | ASIL-D / P1 | `ZRL`, `ECU-CH-EPB`, `ECU-CH-ESC`, `ECU-CH-ASUS` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [AUTOSAR FO SecOC](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) — accessed 2026-12-26 |

### 3.8 Environmental, EMC, thermal and power (`ENV`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-ENV-001` | `ZRL` power envelope shall be 6-10 W nominal / 16 W peak during eFuse inrush *(illustrative; matches D7 `REQ-NW-ENV-001`)*; supply interface shall withstand 12 V system electrical loads incl. load dump and discontinuities per ISO 16750-2:2023. | Bench power measurement and electrical-load qualification. | QM / P2 | `ZRL`; `REQ-NW-ENV-001` | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R10 (2026/2583)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583) — accessed 2026-12-26 |
| `REQ-ZRL-ENV-002` | `ZRL` parked quiescent contribution shall be < 0.3 W / <= 5 mA *(illustrative)* via TC10 sleep, CAN FD partial networking and LIN sleep; whole-vehicle target <= 30 mA *(illustrative)*. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `ZRL`; `REQ-NW-ENV-002` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8 |
| `REQ-ZRL-ENV-003` | `ZRL` hardware shall meet UN R10 EMC and ISO 16750 / LV 124 component requirements *(variant-specific test plan pending)*; safety-island supply and consumer eFuse rails shall be physically separated. | EMC chamber, thermal cycling, supply transient and load-dump tests. | ASIL-D (supporting) / P2 | `ZRL`; `REQ-NW-ENV-003` | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R10 (2026/2583)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583) — accessed 2026-12-26 |
| `REQ-ZRL-ENV-004` | Above calibrated board temperature *(illustrative)*, non-safety comfort and rear comfort loads shall be derated or shed before any degradation of the safety island or TSN class-A forwarding; throttle thresholds are variant calibration *(assumption)*. | Thermal soak with stress workload; verify safety island and class-A windows remain active. | ASIL-B(D) / P2 | `ZRL`; `REQ-NW-ENV-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8 |

---
