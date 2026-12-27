# ECU-NW-SW Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-sw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-sw.md).

## 2. Use Cases and Mandatory Requirement Catalogue

### 2.1 Use cases (`UC-SW-*`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-SW-001` | Authenticated boot and schedule activation | `ECU-NW-SW`, `ECU-NW-TSYNC`, `HPC-CENTRAL` | Wake and rails stable | Verify signed traffic matrix, GCL, Qci and FRER CRC → PHC sync to gPTP → load schedules → enable ports | CRC-protected flow active on both planes | `UC-NW-001`, `REQ-NW-CFG-002` |
| `UC-SW-002` | Time-aware class-A forwarding | `ZCU-*`, `SWC-NW-TSN-FWD`, `HPC-ADAS` | Periodic class-A window | gPTP-aligned GCL opens gate → Qbu preempts express frame if needed → class-A frame forwarded with bounded delay | Latency inside measured burst budget | `UC-NW-004`, `REQ-NW-PERF-002` |
| `UC-SW-003` | Ingress stream policing and fault containment | Misbehaving talker, `SWC-NW-TSN-PSFP` | Oversized/burst stream | Qci stream gate + token bucket → drop or gate-close offending stream → SEv/Dem report | Class-A window preserved | `REQ-NW-FR-003`, `REQ-NW-SEC-001` |
| `UC-SW-004` | FRER replication over rings A/B and elimination | `SWC-NW-TSN-PSFP`, talker/listener | Duplicate stream or plane A link loss | Sequence-number replication R-TAG → disjoint plane forwarding → first valid replica delivered, duplicate eliminated | Bounded latency on single-plane loss | `UC-NW-004`, `NET-TOPO-012` |
| `UC-SW-005` | Dual-domain gPTP transit and skew rejection | `ECU-NW-TSYNC`, `HPC-ADAS`, `SWC-NW-TSN-PTIME` | Primary/secondary domain active or GM loss | Transmit both domains with residence correction → indicate phase/frequency discontinuity → listener skew check → select valid domain | Fusion receives valid time or rejects frames | `UC-NW-005`, `REQ-NW-PERF-001` |
| `UC-SW-006` | Schedule fault fallback and degraded plane operation | `SWC-NW-TSN-CFG`, `ECU-SY-SAFE` | GCL CRC mismatch, plane loss or sync timeout | Inhibit invalid schedule → load last-known-good → switch critical streams to plane B → publish degraded flags | No unbounded class-D starvation of safety path | `REQ-NW-SF-004`, `REQ-NW-FR-003` |

### 2.2 Mandatory requirement types (30 rows)

All eight mandatory types from [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. Every unsourced numeric value is marked *(illustrative)* or *(assumption)*.

#### 2.2.1 Functional requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-SW-FR-001` | `ECU-NW-SW` shall perform time-aware forwarding using 802.1Qbv gate control lists aligned to the `ECU-NW-TSYNC` gPTP timebase and expose class A–D traffic separation per IEEE 802.1DG-2025. | Automotive TSN profile bounded-latency baseline | ASIL-B *(illustrative)* / P1 | `REQ-NW-FR-003`, `REQ-NW-PERF-002`, IEEE 802.1DG-2025 | `ITP-SW-001` GCL timing trace |
| `REQ-SW-FR-002` | The switch shall apply IEEE 802.1Qci per-stream filtering and policing (stream gate, token bucket, gate-close on violation) on configured ingress ports. | Misbehaving-talker containment | ASIL-B *(illustrative)* / P1 | `REQ-NW-FR-003`, `REQ-NW-SEC-001` | `ITP-SW-001` oversized-stream injection |
| `REQ-SW-FR-003` | The switch shall replicate configured critical streams over disjoint rings A and B with IEEE 802.1CB R-TAG sequence numbers and eliminate duplicates at the listener or transparent proxy switch. | Fail-operational transport | ASIL-B *(illustrative)* / P1 | `REQ-NW-FR-003`, `NET-TOPO-012`, `UC-NW-004` | `STP-SW-002` plane-cut HIL |
| `REQ-SW-FR-004` | The switch shall transit IEEE 802.1AS-2025 `Sync`, `Follow_Up`, `Announce` and pDelay messages with residence-time correction for primary and, on ADS variants, secondary gPTP domains, and propagate phase/frequency discontinuity indications. | Dual-domain hot-standby timebase integrity | ASIL-D timebase transit *(assumption)* / P1 | `REQ-NW-PERF-001`, `REQ-NW-IF-004`, IEEE 802.1AS-2025 | `STP-SW-002` dual-domain offset test |

#### 2.2.2 Performance and timing requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-SW-PERF-001` | gPTP transit shall support sub-microsecond class accuracy over <= 7 hops *(illustrative target; IEEE 802.1AS and 802.1ASdm-2024 drift TLV)* with dual-domain skew threshold *(illustrative: 500 ns)* and measured recovery time on target silicon. | Sensor fusion timestamp coherence; field reports show 180 ms recovery vs 50 ms assumed budget | ASIL-D *(assumption)* / P1 | `REQ-NW-PERF-001`, [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.3, §2.5 | `STP-SW-002` offset and recovery bench |
| `REQ-SW-PERF-002` | Class-A scheduled streams shall meet bounded latency <= 10 ms *(illustrative)* and backbone steady-state utilisation <= 50 % of 1 Gbit/s *(illustrative)* with GCL cycle <= 1 ms *(assumption)* derived from measured burst profiles, not synthetic traffic models. | Production field lesson on GCL synthesis | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-PERF-002`, `REQ-NW-CFG-002` | `STP-SW-001` timestamped HIL |
| `REQ-SW-PERF-003` | 802.1Qbu / 802.3br express-frame preemption shall bound interruptible-frame blocking to <= 123 us *(illustrative; IEEE 802.3br minimum fragment size 124 B at 1 Gbit/s)* where preemption is enabled. | Reduce class-A access delay | ASIL-B *(illustrative)* / P2 | IEEE 802.3br, IEEE 802.1Qbu | `STP-SW-001` preemption capture |
| `REQ-SW-PERF-004` | FRER failover on plane A link loss shall complete within <= 10 ms *(illustrative)* with no duplicate-delivered control frame and elimination gap reported via `Dem`. | Bounded plane-loss degradation | ASIL-B *(illustrative)* / P1 | `REQ-NW-FR-003` | `STP-SW-002` link-cut HIL |

#### 2.2.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-SW-SF-001` | No single `ECU-NW-SW` plane fault shall remove braking, steering, airbag, HV contactor or propulsion-inhibition paths; those loops remain on G1/G4 local islands. | Transport-only authority | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-001`, `SF-SDV-001` | FMEA/FTA + `ATP-SW-003` |
| `REQ-SW-SF-002` | On GCL/Qci/FRER table CRC mismatch or schedule-clock fault, the affected plane shall inhibit invalid schedules, load last-known-good, and publish a validity flag; invalid schedules shall never be applied. | Fail-silent on corrupted transport configuration | ASIL-D *(illustrative)* / P1 | `REQ-NW-CFG-002`, `REQ-NW-SF-004` | `UTP-SW-001` CRC fault injection |
| `REQ-SW-SF-003` | Quality-of-service class separation and resource budgets shall prevent QM burst or IDS mirror traffic from starving class-A windows; switch configuration state shall be dual-inverted with independent CRC. | Freedom from interference | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-SF-004`, `HWE-SDV-003` | `UTP-SW-003` starvation stress |

#### 2.2.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-SW-SEC-001` | Qci stream filters shall enforce signed source-port/VLAN/SMAC/DMAC and per-stream committed burst limits; unlisted talkers shall be gated closed and reported as SEv to `ECU-NW-FW` IdsM. | Ingress attack containment; IEEE 802.1Qci security use | SEC / P1 | `REQ-NW-SEC-001`, `REQ-NW-SEC-004` | `ITP-SW-002` rogue-talker test |
| `REQ-SW-SEC-002` | Switch management and schedule-update interfaces shall be authenticated via `0x29` Authentication (with `0x27` only for legacy workshop compatibility), and MACsec-protected management VLANs shall be used where configured. | Prevent schedule tampering | SEC / P1 | `REQ-NW-SEC-002`, `REQ-NW-SEC-003` | `STP-SW-003` auth bypass test |
| `REQ-SW-SEC-003` | IDS mirror output shall be receive-only from the data path and shall not influence forwarding admission; mirror-buffer overflow shall never delay class-A frames. | Preserve FFI and availability | SEC / P2 | `REQ-NW-SEC-004` | `STP-SW-001` mirror stress |

#### 2.2.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-SW-DIAG-001` | `ECU-NW-SW` shall report only its own Dem DFCs — `SW_GCL_CRC`, `SW_QCI_STREAM_VIOLATION`, `SW_FRER_ELIM_GAP`, `SW_PLANE_LINK_LOSS`, `SW_PHC_SYNC_LOST`, `SW_DUAL_DOMAIN_SKEW`, `SW_LKG_SCHEDULE_ACTIVE` — readable via `0x19` through `ECU-NW-DIAG`/`ECU-NW-CGW`. | Proxy paths never fabricate target DTCs | ASIL-B *(illustrative)* / P1 | `REQ-NW-DIAG-003`, `SF-SDV-003` | `STP-SW-003` DFC sweep |
| `REQ-SW-DIAG-002` | The switch shall support `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` and DID/RID readouts for active GCL version, per-port PHC offset, FRER sequence gap counters and Qci drop counters *(numbers at variant freeze)*. | Field diagnosability of TSN schedules | ASIL-B *(illustrative)* / P2 | `REQ-NW-DIAG-002` | `STP-SW-003` UDS sweep |
| `REQ-SW-DIAG-003` | During OTA schedule updates, the switch shall stage inactive GCL/Qci/FRER tables, verify CRC and signature, and activate atomically at a GCL epoch boundary with rollback on mismatch within <= 5 s *(illustrative)*. | UN R156 safe update | ASIL-B *(illustrative)* / P1 | `REQ-NW-CFG-002`, `NFR-SDV-004` | OTA abort/rollback test |
| `REQ-SW-DIAG-004` | Switch diagnostics shall not fabricate receiving-node network-loss DTCs such as `U0140-87` *(illustrative OEM mapping)*; those are logged only by the affected receiving ECU. | Correct fault attribution | ASIL-B *(illustrative)* / P2 | `REQ-NW-DIAG-003` | `STP-SW-003` branch disconnect test |

#### 2.2.6 Configuration and variant requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-SW-CFG-001` | `ECU-NW-SW` shall select one signed schedule/stream-matrix variant for `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` at boot from the active A/B slot with last-known-good fallback. | Variant portability | ASIL-B *(illustrative)* / P1 | `REQ-NW-CFG-001`, `DOM-SDV-003` | `ATP-SW-001` variant matrix |
| `REQ-SW-CFG-002` | 802.1Qbv GCL, 802.1Qci filter and 802.1CB FRER stream-ID tables shall be generated from measured traffic bursts per IEEE 802.1DG-2025; CRC-protected with signed update and last-known-good retention. | Production field lesson: synthetic traffic models cause backbone failure | ASIL-B *(illustrative)* / P1 | `REQ-NW-CFG-002`, [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.3 | `UTP-SW-001` invalid schedule test |
| `REQ-SW-CFG-003` | Feature activation (Qbv/Qbu/Qci/CB, dual-domain gPTP transit, 10GBASE-T1 ports) shall be variant-gated and silicon-conformance checked; premium/ADS-only features shall not be assumed as volume defaults. | 10GBASE-T1 maturity and TSN conformance-test bottleneck | QM / P2 | [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §6 G1, G2 | Build-matrix conformance audit |

#### 2.2.7 Interface requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-SW-IF-001` | Switch ports shall support 100BASE-T1 (802.3bw) and 1000BASE-T1 (802.3bp) with optional 2.5/5/10GBASE-T1 (802.3ch) uplinks, VLAN tagging per IEEE 802.1Q-2022 and PCP traffic classes A–D. | Physical and tagging interoperability | QM / ASIL-B *(illustrative)* / P1 | `REQ-NW-IF-001`, `REQ-NW-ENV-001` | `STP-SW-001` PHY/VLAN conformance |
| `REQ-SW-IF-002` | gPTP transit shall preserve IEEE 802.1AS-2025 message formats, pDelay request/response and `Drift_Tracking` TLV *(802.1ASdm-2024 / AS-2025 optional)* across both configured domains. | Dual-domain interworking | ASIL-D *(assumption)* / P1 | `REQ-NW-IF-004`, IEEE 802.1AS-2025 | `STP-SW-002` TLV capture |
| `REQ-SW-IF-003` | FRER shall expose stream identification (VLAN + MAC + EtherType / stream-ID), sequence-number reproduction and R-TAG handling with transparent-proxy capability where end stations lack FRER. | IEEE 802.1CB / 802.1CBdb interoperability | ASIL-B *(illustrative)* / P1 | IEEE 802.1CB-2017 | `ITP-SW-002` FRER conformance |
| `REQ-SW-IF-004` | Switch control plane shall consume `StbM` sync status and publish `planeHealth`, `syncStatus` and Qci violation events to `ECU-NW-CGW`, `ECU-NW-FW` and `HPC-ADAS`. | Cross-node degradation handling | ASIL-B *(illustrative)* / P1 | `REQ-NW-IF-004`, `UC-NW-007` | `ITP-SW-002` flag injection |

#### 2.2.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-SW-ENV-001` | Switch planes shall meet UN R10 EMC, ISO 16750 electrical/environmental loads and LV 124 qualification *(variant-specific test plan pending)*; redundant supplies shall be independently protected. | Regulatory and availability baseline | ASIL-D *(supporting, illustrative)* / P1 | `REQ-NW-ENV-003`, `REQ-NW-ENV-004` | `STP-SW-003` EMC/LV 124 |
| `REQ-SW-ENV-002` | Junction temperature shall stay <= 125 °C at ambient up to 105 °C under full port load *(illustrative envelope; silicon class limit sourced)*; thermal derate shall shed class-D before class-A. | Protect deterministic path | ASIL-B *(illustrative)* / P1 | `REQ-NW-ENV-001`, `REQ-NW-ENV-004` | `STP-SW-003` thermal chamber |
| `REQ-SW-ENV-003` | TC10 sleep shall be supported on 100/1000BASE-T1 PHYs with <= 30 mA whole-vehicle parked target *(illustrative)*; cold-crank from 6 V *(illustrative)* shall not corrupt GCL/Qci/FRER tables. | Quiescent and transient robustness | QM / P2 | `REQ-NW-ENV-002`, `REQ-NW-ENV-004` | `STP-SW-003` power cycling |

### 2.3 Hardware block architecture (HWE)

```mermaid
flowchart LR
  subgraph PORTS["Redundant T1 PHY ports"]
    P1["Plane A 100 1000BASE-T1 PHY group"]
    P2["Plane B 100 1000BASE-T1 PHY group"]
    P3["Optional 2.5G 5G 10GBASE-T1 uplinks"]
    MIR["IDS mirror output"]
  end
  subgraph SOC["Dual TSN switch silicon SJA1110 class"]
    CORE["Non-blocking switch core and TCAM"]
    TAS["802.1Qbv TAS and Qbu preemption engine"]
    PSFP["802.1Qci PSFP and 802.1CB FRER engine"]
    PHC["Dual-domain PHC and gPTP transit"]
    CTRL["Safety control MCU CRC table validator"]
  end
  subgraph EXT["External planes"]
    GM["ECU-NW-TSYNC primary GM"]
    GM2["HPC secondary gPTP domain"]
    SAFE["ECU-SY-SAFE independent safety gate"]
  end
  P1 --> CORE
  P2 --> CORE
  P3 --> CORE
  CORE --> TAS
  CORE --> PSFP
  TAS --> CORE
  PSFP --> CORE
  PHC --> TAS
  PHC --> PSFP
  GM --> PHC
  GM2 --> PHC
  CTRL --> TAS
  CTRL --> PSFP
  CTRL --> PHC
  CORE --> MIR
  CTRL -->|"Plane health and sync validity"| SAFE
```

Traces `HWE-NW-001`, `REQ-SW-SF-002`, `REQ-SW-ENV-002`.

---
