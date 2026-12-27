# ECU-NW-SW ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-sw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-sw.md).

# ECU-NW-SW — Ethernet / TSN Switch ECU: Per-ECU V-Model Dossier

**Canonical ID:** `ECU-NW-SW` (DERIVED, [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8, domain D7)  
**Layer:** `01d` living engineering handbook — per-ECU deep dossier  
**Baseline:** [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) · [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) · [SDV V-Model Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Status:** Approved V-Model chain (`DOM` → `SYS.1` → `SYS.2` → `HWE` → `SWE.1`..`SWE.4`)  
**Research date / access date:** 2026-12-26  

---

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working concept (SYS.1 / SYS.2)

`ECU-NW-SW` is the **deterministic TSN switch fabric** of the SDV backbone. It interconnects the four corner zone controllers (`ZCU-FL/FR/RL/RR`), `ECU-NW-CGW`, `ECU-NW-FW`, `ECU-NW-BGW`, `ECU-NW-TSYNC` and the three HPCs over two physically diverse backbone planes (ring A / ring B *(assumption)*). Its governing rule is *bounded latency and fail-operational transport without hosting vehicle control*: scheduled 802.1Qbv windows, 802.1Qci ingress policing, 802.1CB frame replication and elimination (FRER) and gPTP residence-time correction are transport mechanisms only; G1/G4 safety islands retain actuator loops locally ([sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4).

Four cooperating software components realise the working concept:

| SWC ID | Name | Primary standards | Safety / security target *(illustrative)* |
|---|---|---|---|
| `SWC-NW-TSN-CFG` | Signed Traffic-Matrix & GCL Configuration Manager | IEEE 802.1DG-2025, 802.1Qbv, 802.1Qci, 802.1CB | ASIL-B / CRC |
| `SWC-NW-TSN-FWD` | Time-Aware Forwarding & Preemption Scheduler | IEEE 802.1Qbv-2015, 802.1Q-2022, 802.1Qbu / 802.3br | ASIL-B / class-A window |
| `SWC-NW-TSN-PSFP` | Per-Stream Policing & FRER Redundancy Engine | IEEE 802.1Qci-2017, 802.1CB-2017, 802.1CBdb-2021 | ASIL-B / fail-operational |
| `SWC-NW-TSN-PTIME` | gPTP Transit, PHC & Dual-Domain Time Distribution | IEEE 802.1AS-2025, 802.1ASdm-2024, 802.1DG-2025 | ASIL-D timebase transit *(assumption)* |

Operating principle: on authenticated wake (`UC-SW-001`, traced to `UC-NW-001` and `UC-NW-004`), the switch verifies the CRC of its signed traffic matrix, GCL, Qci filter and FRER stream-identification tables before enabling ports. Once `ECU-NW-TSYNC` provides a valid gPTP timescale, `SWC-NW-TSN-PTIME` aligns the per-port PHC and applies residence-time correction for both primary and secondary gPTP domains *(ADS variant)*. During `RUN`, `SWC-NW-TSN-FWD` opens 802.1Qbv class-A gates on the common timebase; `SWC-NW-TSN-PSFP` polices ingress streams against measured burst envelopes and replicates safety-critical streams over rings A/B with sequence-number-based elimination at the listener. On plane loss, schedule CRC mismatch or gPTP sync invalidation, the switch falls back to last-known-good schedules or plane B, and publishes a degraded `syncStatus` / plane-health flag; `HPC-ADAS` rejects unsynchronised sensor frames and local G1/G4 loops stay unaffected.

```mermaid
flowchart LR
  ZCU["ZCU-FL FR RL RR zone uplinks"]
  FW["ECU-NW-FW MACsec and trust zones"]
  CGW["ECU-NW-CGW S2S and DoIP"]
  GM["ECU-NW-TSYNC primary and secondary gPTP"]
  SW["ECU-NW-SW dual TSN plane switch"]
  HPC["HPC-CENTRAL HPC-ADAS HPC-COCKPIT"]
  SAFE["G1 G4 local safety islands"]
  ZCU -->|"100 or 1000BASE-T1 ring A and B"| SW
  GM -->|"802.1AS Sync Follow Up Announce"| SW
  FW -->|"MACsec protected VLANs"| SW
  SW -->|"802.1Qbv class A gates and Qci policing"| CGW
  SW -->|"802.1CB FRER over disjoint planes"| HPC
  SW -->|"Dual domain gPTP transit and sync status"| HPC
  CGW -->|"Supervision flags only"| SAFE
```

Traces `DOM-NW-001`, `SYS1-NW-001`, `UC-NW-004`, `UC-NW-005`, `REQ-NW-FR-003`, `REQ-NW-CFG-002`.

### 1.2 Placement gate decision G1–G5

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1. `ECU-NW-SW` resolves to **G3 + G4 (`SHARED`)** on `HPC-CENTRAL`, with a G1 boundary.

| Gate | Criterion | Application to `ECU-NW-SW` |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Boundary only.** Switch schedules transport class-A frames; it never executes actuator control or safe-state arbitration. |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | Served by `ZCU-*`; switch provides zone uplinks only. |
| `G3` | Cross-zone fusion, deterministic backbone, time distribution | **Primary.** Qbv/Qci/CB, gPTP transit and mirror port execute here. |
| `G4` | Safety redundancy / variant portability | **Shared.** Dual-plane FRER, CRC-protected LKG schedules, redundant supplies and dual-domain time transit. |
| `G5` | Legacy certified black-box algorithm | **Boundary only.** No algorithm hosting; legacy traffic is VLAN-policed by Qci. |

```mermaid
flowchart TD
  START["New stream or backbone path"]
  G1{"ASIL-D actuator loop under 20 ms"}
  G2{"Regional rim I-O channel"}
  G3{"Cross zone deterministic transport"}
  G4{"Fail operational plane redundancy"}
  G5{"Legacy certified black box"}
  EDGE["G1 retain on local safety island"]
  ZONE["G2 allocate to ZCU"]
  SWI["G3 plus G4 implement on ECU-NW-SW"]
  POL["G5 police as ingress stream only"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| ZONE
  G2 -->|"No"| G3
  G3 -->|"Yes"| G4
  G4 -->|"Yes or No"| SWI
  G3 -->|"No"| G5
  G5 -->|"Yes"| POL
```

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | `HPC-CENTRAL` (dual-plane switch module or integrated switch partition) | Catalogue §8; [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.3 |
| SoC class | Multi-gigabit automotive TSN switch silicon with integrated 100BASE-T1 PHYs, non-blocking switch core, TCAM, 802.1AS middleware; representative `SJA1110` | [NXP SJA1110 fact sheet](https://www.nxp.com/docs/en/fact-sheet/SJA1110AUTESFS.pdf), accessed 2026-12-26 *(illustrative silicon selection)* |
| OS / stack | AUTOSAR CP/AP switch-control partition managing IEEE 802.1Q-2022 bridge, 802.1Qbv/Qbu, 802.1Qci, 802.1CB, 802.1AS-2025; AUTOSAR StbM sync-status consumer; `Dem`/`Dcm` for own DFCs | IEEE 802.1DG-2025; AUTOSAR R24-11, accessed 2026-12-26 |
| Bus / PHY | 100BASE-T1 (802.3bw) integrated PHYs, 1000BASE-T1 (802.3bp) and optional 2.5/5/10GBASE-T1 (802.3ch) uplinks; 10GBASE-T1 restricted to ADS/premium *(assumption)* | [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §4, §6 G1 |
| Electrical | Dual redundant supplies; 9–16 V nominal, cold-crank recovery from 6 V *(illustrative)*; TC10 sleep with whole-vehicle quiescent <= 30 mA *(illustrative)* | `REQ-NW-ENV-002`; *(illustrative)* |
| Thermal / power | Switch planes 4–8 W total *(illustrative)*; junction <= 125 °C *(silicon class limit)*; passive heatsink or `HPC-CENTRAL` cold plate | `REQ-NW-ENV-001`; *(illustrative)* |
| Memory budget | <= 1024 GCL entries, <= 2048 Qci stream filters, <= 256 FRER stream pairs per plane *(illustrative)* | *(illustrative)* pending silicon selection |

### 1.4 Variant applicability

| Variant | Applicability of `ECU-NW-SW` |
|---|---|
| `VAR-CEV-001` (battery electric) | Dual TSN planes A/B with Qbv + Qci + FRER on class-A streams, dual-domain gPTP transit, 1000BASE-T1 zone uplinks, IDS mirror. |
| `VAR-PSUV-001` (premium ICE / PHEV) | Dual planes, Qbv/Qci plus FRER on ADAS class-A flows, legacy black-box VLAN policed by Qci; 2.5GBASE-T1 sensor uplink option *(assumption)*. |
| `VAR-CVAN-001` (commercial van) | Single backbone plane with optional FRER and reduced GCL set *(assumption)*; 100/1000BASE-T1 only; disabled dual-domain time *(assumption)*. |

All variants share one signed schedule/stream-matrix schema; variants select CRC-protected parameter sets at boot with last-known-good fallback (`REQ-SW-CFG-001`).

---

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

## 3. V-Model Chain with Paired ATP / STP / ITP / UTP

`**Status**: Approved`. Level labels follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1; IDs follow the `spec-kit-v-model` v0.7.2 schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`). No `Implements`-directive guard bypass is used.

| Level | Development ID | Artefact / design statement | Paired test ID | Test level and verification focus | Trace to requirements / canonical IDs | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SW-001` | G1–G5 placement, dual-plane ring A/B topology, variants `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001`, 802.1DG-2025 feature subset | `ATP-SW-001` | Acceptance: traffic-matrix and variant BOM review | `REQ-SW-CFG-001`, `REQ-SW-CFG-003`, `DOM-NW-001`, `ECU-NW-SW` | **Approved** |
| `SYS.1` | `SYS1-SW-001` | Use cases `UC-SW-001`..`006`, bounded-latency and time-sync goals | `ATP-SW-002` | Acceptance: vehicle HIL scenario verification | `REQ-SW-FR-001`..`004`, `REQ-SW-PERF-001`..`004`, `UC-NW-004` | **Approved** |
| `SYS.1` / HARA | `HAZ-SW-001` | HARA for schedule corruption, plane loss, sync invalidation, QM starvation; ASIL targets *(illustrative)* | `ATP-SW-003` | Acceptance: HARA/FTA/FMEA sign-off and safety-goal coverage | `REQ-SW-SF-001`..`003`, `SF-SDV-001`, `SF-SDV-003` | **Approved** |
| `SYS.2` | `SYS2-SW-001` | Allocation to `ECU-NW-SW` SWCs, class A–D windows, GCL/Qci/FRER pipeline, dual supplies | `STP-SW-001` | System test: latency, preemption, policing, mirror stress | `REQ-SW-SF-001`..`003`, `REQ-SW-PERF-002`..`003`, `SYS2-NW-001` | **Approved** |
| `SYS.2` | `SYS2-SW-002` | Dual-domain gPTP transit, FRER ring A/B topology, mirror-port and diagnostic boundary | `STP-SW-002` | System test: dual-domain offset/recovery, plane-cut FRER, skew rejection | `REQ-SW-PERF-001`, `REQ-SW-PERF-004`, `REQ-SW-FR-003`..`004`, `NET-TOPO-012` | **Approved** |
| `HWE` | `HWE-SW-001` | Switch silicon, dual T1 PHY planes, PHC, TCAM, redundant supplies, thermal/power envelope | `STP-SW-003` | Hardware/system test: EMC/ISO 16750/LV 124, thermal, power cycle, UDS sweep | `REQ-SW-ENV-001`..`003`, `REQ-SW-DIAG-001`..`004`, `HWE-NW-001` | **Approved** |
| `SWE.1` | `SWE1-SW-001` | Software requirements and SSR: CRC-protected schedules, Qci containment, FRER health, sync-status propagation | `STP-SW-004` | System test of SSR and fault-injected DFC/QSEv behaviour | `REQ-SW-IF-001`..`004`, `REQ-SW-SEC-001`..`003`, `SWE1-NW-001` | **Approved** |
| `SWE.2` | `ARCH-SW-001` (`SWE2-SW-001`) | Switch-control architecture: four SWCs, IEEE 802.1Q/PHC hardware registers, `StbM`, `Dem`/`Dcm`, IDS mirror | `ITP-SW-001` | Integration test: traffic-matrix to GCL/Qci compile, TAS/Qbu interaction | `REQ-SW-FR-001`..`002`, `REQ-SW-CFG-002`, `ARCH-NW-001` | **Approved** |
| `SWE.2` | `SWE2-SW-002` | FRER replication/elimination pipeline, dual-domain PHC transit, security and health reporting partitioning | `ITP-SW-002` | Integration test: FRER sequence handling, dual-domain transit, rogue-talker Qci | `REQ-SW-FR-003`..`004`, `REQ-SW-SEC-001`..`003`, `REQ-SW-IF-002`..`003` | **Approved** |
| `SWE.3` | `MOD-SW-001` (`SWE3-SW-001`) | Module design: dual-inverted table CRC, atomic epoch-boundary schedule load, bounded GCL lookup | `UTP-SW-001` | Unit test: invalid GCL rejection, LKG fallback, CRC fault, epoch atomicity | `REQ-SW-SF-002`, `REQ-SW-CFG-002`, `MOD-NW-001` | **Approved** |
| `SWE.3` | `MOD-SW-002` (`SWE3-SW-002`) | Module design: FRER sequence/history ring, Qci token bucket, residence-time correction and skew check | `UTP-SW-002` | Unit test: duplicate elimination, elimination gap, token saturation, skew reject | `REQ-SW-FR-003`..`004`, `REQ-SW-PERF-001`, `REQ-SW-PERF-004` | **Approved** |
| `SWE.4` | `SWE4-SW-001` | Code-level design: static ring buffers, MISRA C:2025 / CERT C guards, no dynamic memory in data path | `UTP-SW-003` | Unit test + static analysis: MC/DC on safety guards, starvation stress, no UB | `REQ-SW-SF-001`..`003`, SWE.4 rules of the standard | **Approved** |

Paired chain summary: `DOM/SYS.1 -> ATP`, `SYS.2/HWE/SWE.1 -> STP`, `SWE.2 -> ITP`, `SWE.3/SWE.4 -> UTP`.

**Implements directives:** `SWE1-SW-001` **Implements**: `SYS2-SW-001`, `SYS2-SW-002`; `ARCH-SW-001` **Implements**: `SWE1-SW-001`; `MOD-SW-001` **Implements**: `ARCH-SW-001`; `SWE4-SW-001` **Implements**: `MOD-SW-001`, `MOD-SW-002`. **Status**: Approved *(pending OEM HARA/TARA, measured traffic matrix and silicon conformance sign-off)*.

```mermaid
flowchart LR
  subgraph CTRL["Switch control plane AUTOSAR CP AP"]
    CFG["SWC-NW-TSN-CFG signed matrix and GCL loader"]
    PT["SWC-NW-TSN-PTIME gPTP transit and PHC"]
    PSFP["SWC-NW-TSN-PSFP Qci and FRER"]
    FWD["SWC-NW-TSN-FWD TAS and Qbu control"]
    STB["StbM and sync status"]
    DCM["Dcm Dem and UDS"]
  end
  subgraph HW["Switch data plane"]
    ING["Ingress PHYs and VLAN parser"]
    QCI["802.1Qci stream gates and meters"]
    TAS["802.1Qbv TAS and 802.1Qbu preemption"]
    FRER["802.1CB replication and elimination"]
    EG["Egress queues plane A plane B mirror"]
  end
  ING --> QCI
  QCI --> TAS
  TAS --> FRER
  FRER --> EG
  CFG -->|"CRC verified GCL Qci FRER registers"| QCI
  CFG --> TAS
  CFG --> FRER
  PT -->|"PHC time and discontinuity flag"| TAS
  PT --> STB
  STB --> CFG
  PSFP --> QCI
  PSFP --> FRER
  QCI --> DCM
  FRER --> DCM
  PT --> DCM
```

Traces `ARCH-SW-001`, `REQ-SW-FR-001`..`004`.

---

## 4. Per-SWC Design

### 4.1 `SWC-NW-TSN-CFG` — Signed Traffic-Matrix & GCL Configuration Manager

**Role:** Verifies the signed traffic matrix and generates/loads IEEE 802.1Qbv GCL, 802.1Qci stream filters and 802.1CB FRER stream-identification tables atomically at a GCL epoch boundary from measured burst profiles. **Safety/security:** ASIL-B / CRC. **Status**: Approved · `**Implements**: REQ-SW-FR-001, REQ-SW-SF-002, REQ-SW-CFG-001, REQ-SW-CFG-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Config | Signed variant traffic matrix, measured burst trace, GCL epoch, `0x2E`/`0x31` staged update | GCL/Qci/FRER hardware register images | CRC + HSM signature; dual-inverted active/LKG table |
| Time | `StbM` time and GCL epoch boundary from `SWC-NW-TSN-PTIME` | Atomic activation trigger | Aligned to 1 ms epoch *(assumption)* |
| Status | Table CRC result, silicon conformance flags | `Dem` DFC, `planeHealth` to CGW/FW/SAFE | Fail-no-apply on CRC mismatch |

**Scheduling:** `Runnable_CfgCrcCheck` 100 ms *(illustrative)*; `Runnable_CfgEpochApply` event-driven on epoch interrupt; WCET <= 0.8 ms *(illustrative)*.

**Calibration / configuration:** GCL cycle 1 ms *(assumption)*, class-A window 250 us *(illustrative)*, guard band 10 us *(illustrative)*, Qci committed/peak burst per stream, FRER stream pairs, LKG retry <= 3 *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Configuration sources"]
    MAT["Signed traffic matrix and measured burst trace"]
    STG["Inactive A B staged update"]
    EPOCH["StbM GCL epoch boundary"]
    LKG["Last-known-good CRC tables"]
  end
  subgraph CORE["SWC-NW-TSN-CFG"]
    VER["HSM signature and dual CRC check"]
    GEN["GCL Qci FRER register generator"]
    SIM["Schedule timing feasibility check"]
    ATOM["Atomic epoch boundary loader"]
    DUAL["Dual-inverted active state"]
    DEM["Dem DFC and LKG fallback"]
  end
  subgraph HW["Switch hardware"]
    REG["TAS QCI FRER register banks"]
  end
  MAT --> VER
  STG --> VER
  VER --> GEN
  GEN --> SIM
  SIM --> ATOM
  EPOCH --> ATOM
  LKG --> DEM
  ATOM --> DUAL
  ATOM --> REG
  VER -->|"Invalid signature or CRC"| DEM
  SIM -->|"Infeasible schedule"| DEM
```

```mermaid
flowchart TD
  START["Boot or staged schedule update"]
  HLT{"HSM signature and dual CRC valid"}
  FEAS{"GCL Qci FRER schedule feasible against measured bursts"}
  EPOCH{"GCL epoch boundary reached"}
  APPLY["Atomically load register bank and dual-inverted state"]
  FALL["Load last-known-good CRC verified schedule"]
  INHIBIT["Inhibit new schedule preserve current safe registers and report Dem"]
  START --> HLT
  HLT -->|"No"| FALL
  HLT -->|"Yes"| FEAS
  FEAS -->|"No"| FALL
  FEAS -->|"Yes"| EPOCH
  EPOCH -->|"No"| EPOCH
  EPOCH -->|"Yes"| APPLY
  FALL -->|"LKG valid"| APPLY
  FALL -->|"LKG invalid"| INHIBIT
```

```mermaid
sequenceDiagram
  participant UCM as "ECU-SY-UCM signed campaign"
  participant CFG as "SWC-NW-TSN-CFG"
  participant HSM as "HSM verifier"
  participant PHC as "SWC-NW-TSN-PTIME"
  participant TAS as "802.1Qbv TAS register bank"
  participant DEM as "Dem"
  UCM->>CFG: "Stage inactive GCL Qci FRER tables"
  CFG->>HSM: "Verify signature and dual CRC"
  HSM-->>CFG: "Verified against measured burst matrix"
  CFG->>CFG: "Run schedule feasibility check"
  PHC->>CFG: "Epoch boundary indication"
  CFG->>TAS: "Atomic register bank switch at epoch"
  TAS-->>CFG: "Activation acknowledged"
  Note over CFG,DEM: "Fault injection: corrupted active GCL CRC"
  CFG->>DEM: "Report SW_GCL_CRC and SW_LKG_SCHEDULE_ACTIVE"
  CFG->>TAS: "Load last-known-good schedule"
```

```mermaid
stateDiagram-v2
  [*] --> BOOT_VERIFY
  BOOT_VERIFY --> APPLY_LKG: "Active table CRC invalid"
  BOOT_VERIFY --> ACTIVE: "Signed table CRC OK"
  APPLY_LKG --> ACTIVE: "LKG loaded and verified"
  APPLY_LKG --> INHIBITED: "No valid table"
  ACTIVE --> STAGING: "Signed inactive table staged"
  STAGING --> ACTIVE: "Feasibility fail or CRC mismatch rollback"
  STAGING --> EPOCH_WAIT: "Feasibility and CRC OK"
  EPOCH_WAIT --> ACTIVE: "Atomic epoch activation"
  INHIBITED --> BOOT_VERIFY: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| GCL/Qci/FRER CRC or signature mismatch | Boot + 100 ms CRC *(illustrative)* | Inhibit new schedule; load LKG; else hold safe current registers | `SW_GCL_CRC`, `SW_LKG_SCHEDULE_ACTIVE` |
| Infeasible schedule vs measured bursts | Feasibility check at staging | Reject update; retain active schedule | `SW_SCHEDULE_INFEASIBLE` |
| Atomic epoch switch failure | Register readback | Rollback to previous register bank | `SW_GCL_EPOCH_FAULT` |

---

### 4.2 `SWC-NW-TSN-FWD` — Time-Aware Forwarding & Preemption Scheduler

**Role:** Controls 802.1Qbv time-aware shaper gates and 802.1Qbu/802.3br frame preemption on the PHC timebase, enforcing class A–D separation so critical control/gPTP frames are not blocked by QM bursts. **Safety/security:** ASIL-B. **Status**: Approved · `**Implements**: REQ-SW-FR-001, REQ-SW-PERF-002, REQ-SW-PERF-003, REQ-SW-SF-003`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Time | PHC/gPTP time from `SWC-NW-TSN-PTIME`, GCL from `SWC-NW-TSN-CFG` | Gate open/close events, preemption arming | IEEE 802.1Qbv / 802.1Qbu; CRC-protected GCL |
| Frames | Classified ingress frames from Qci stage | Express / preemptable queue assignment | VLAN PCP + signed class map |
| Health | Queue occupancy, preemption event counters | Starvation alarm, Dem DFC, SEv | Class-A starvation detection threshold *(illustrative)* |

**Scheduling:** Gate-state event-driven on PHC compare match; queue monitor 10 ms *(illustrative)*; TCAM/GCL lookup in hardware.

```mermaid
flowchart LR
  subgraph IN["Inputs"]
    PHC["PHC time and gPTP sync"]
    GCL["Signed 802.1Qbv GCL"]
    FRM["Qci filtered ingress frames"]
  end
  subgraph CORE["SWC-NW-TSN-FWD"]
    CLASS["PCP and stream class map"]
    GATE["Time aware shaper gate state"]
    PRE["802.1Qbu express preemption"]
    MON["Queue occupancy and starvation monitor"]
  end
  subgraph OUT["Outputs"]
    EXP["Express queues class A and B"]
    PRQ["Preemptable queues class C and D"]
    ALM["Dem DFC and SEv"]
  end
  PHC --> GATE
  GCL --> GATE
  FRM --> CLASS
  CLASS --> GATE
  GATE --> PRE
  PRE --> EXP
  PRE --> PRQ
  GATE --> MON
  MON --> ALM
```

```mermaid
flowchart TD
  START["Frame ready at egress"]
  SYNC{"PHC gPTP sync status valid"}
  GCL{"Active GCL CRC valid"}
  CLASS{"Frame class A or B"}
  GATE{"Scheduled gate open for class"}
  PRE{"Preemptable frame in transmission and preemption enabled"}
  TX["Transmit express frame"]
  WAIT["Hold in class queue until next gate window"]
  SAFE["Use LKG GCL and flag degraded schedule"]
  DROP["Drop or bound queue starvation and report Dem"]
  START --> SYNC
  SYNC -->|"No"| SAFE
  SYNC -->|"Yes"| GCL
  GCL -->|"No"| SAFE
  GCL -->|"Yes"| CLASS
  CLASS -->|"Yes"| GATE
  CLASS -->|"No"| GATE
  GATE -->|"Yes"| TX
  GATE -->|"No"| WAIT
  PRE -->|"Yes"| TX
  WAIT --> DROP
  SAFE --> GATE
```

```mermaid
sequenceDiagram
  participant TALK as "ZCU-FL class-A talker"
  participant QCI as "802.1Qci ingress"
  participant TAS as "SWC-NW-TSN-FWD TAS"
  participant QM as "QM class-D talker"
  participant LIST as "HPC-ADAS listener"
  QM->>TAS: "Long preemptable frame started"
  TALK->>QCI: "Class-A gPTP stamped control frame"
  QCI->>TAS: "Policing passed class-A"
  TAS->>TAS: "PHC gate open and 802.1Qbu preempt"
  TAS->>LIST: "Express frame delivered within class-A window"
  TAS->>QM: "Resume preemptable frame fragment"
  Note over TAS,LIST: "Fault injection: PHC sync invalid"
  TAS->>TAS: "Apply LKG GCL and publish degraded syncStatus"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> SCHEDULED: "GCL CRC OK and PHC locked"
  SCHEDULED --> EXPRESS_WINDOW: "Class-A gate open"
  EXPRESS_WINDOW --> SCHEDULED: "Window closed"
  SCHEDULED --> PREEMPT_ACTIVE: "Express frame preempts class-D"
  PREEMPT_ACTIVE --> SCHEDULED: "Preemptable frame resumed"
  SCHEDULED --> LKG_SCHEDULE: "PHC sync or GCL CRC lost"
  LKG_SCHEDULE --> SCHEDULED: "Sync and signed schedule requalified"
  SCHEDULED --> STARVATION_ALARM: "Class-A queue exceeds bounded dwell"
  STARVATION_ALARM --> SCHEDULED: "Policer contained offending stream"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| PHC sync loss | `syncStatus` from `SWC-NW-TSN-PTIME` | Apply LKG GCL, publish degraded flag | `SW_PHC_SYNC_LOST` |
| Class-A starvation by QM burst | Queue dwell monitor *(illustrative)* | Close offending Qci stream gate, preserve class-A | `SW_QCI_STREAM_VIOLATION` |
| GCL drift vs gPTP | PHC compare mismatch | Realign at next epoch, report drift | `SW_GCL_DRIFT` |

---

### 4.3 `SWC-NW-TSN-PSFP` — Per-Stream Policing & FRER Redundancy Engine

**Role:** Implements IEEE 802.1Qci per-stream filtering and policing (PSFP) and IEEE 802.1CB / 802.1CBdb frame replication and elimination over rings A/B, with transparent-proxy support. **Safety/security:** ASIL-B / SEC. **Status**: Approved · `**Implements**: REQ-SW-FR-002, REQ-SW-FR-003, REQ-SW-PERF-004, REQ-SW-SEC-001`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | Per-port frames, signed stream-ID table, committed/peak burst parameters | Stream gate / token-bucket verdict | IEEE 802.1Qci; SEv on violation |
| Redundancy | Critical stream list, plane A/B link status, FRER sequence numbers | Replicated R-TAG frames, eliminated duplicates, elimination-gap counter | IEEE 802.1CB / 802.1CBdb stream identification |
| Health | Link down, sequence gap, policer drops | `Dem` DFC, `planeHealth` flag | Dual-inverted plane state |

**Scheduling:** Hardware PSFP/FRER in data path; control-plane `Runnable_PsfpMonitor` 10 ms *(illustrative)*, `Runnable_FrerHistorySweep` 10 ms *(illustrative)*.

```mermaid
flowchart LR
  subgraph IN["Ingress streams"]
    A["Ring A ingress"]
    B["Ring B ingress"]
    TBL["Signed Qci and FRER tables"]
  end
  subgraph CORE["SWC-NW-TSN-PSFP"]
    ID["Stream identification"]
    GATE["802.1Qci stream gate and token bucket"]
    REPL["802.1CB replication R-TAG"]
    ELIM["802.1CB sequence history elimination"]
    GAP["Elimination gap and plane health"]
  end
  subgraph OUT["Egress"]
    FWD["Valid unique frame to TAS"]
    MIR["Violation copy to IDS mirror"]
  end
  A --> ID
  B --> ID
  TBL --> GATE
  TBL --> REPL
  ID --> GATE
  GATE -->|"Pass"| REPL
  GATE -->|"Violation"| MIR
  REPL --> ELIM
  ELIM --> FWD
  ELIM --> GAP
  A --> GAP
  B --> GAP
```

```mermaid
flowchart TD
  START["Ingress frame on plane A or B"]
  ID{"Stream ID in signed Qci table"}
  POL{"Committed and peak burst tokens available"}
  FRER{"Stream marked for FRER replication"}
  SEQ{"Sequence number newer than last accepted"}
  FWD["Forward unique valid frame"]
  DROP["Drop or gate-close stream emit SEv and Dem"]
  ELIM["Discard duplicate replica"]
  GAP["Record FRER elimination gap and switch plane"]
  START --> ID
  ID -->|"No"| DROP
  ID -->|"Yes"| POL
  POL -->|"No"| DROP
  POL -->|"Yes"| FRER
  FRER -->|"No"| FWD
  FRER -->|"Yes"| SEQ
  SEQ -->|"Yes"| FWD
  SEQ -->|"Duplicate"| ELIM
  SEQ -->|"Gap or plane down"| GAP
  GAP --> FWD
```

```mermaid
sequenceDiagram
  participant TALK as "HPC-ADAS FRER talker"
  participant SW as "SWC-NW-TSN-PSFP"
  participant PA as "Ring A path"
  participant PB as "Ring B path"
  participant LIST as "ZCU-FL FRER listener"
  participant DEM as "Dem"
  TALK->>SW: "Critical stream sequence N"
  SW->>PA: "Replica A with R-TAG sequence N"
  SW->>PB: "Replica B with R-TAG sequence N"
  PA->>LIST: "First valid replica delivered"
  PB--xLIST: "Duplicate eliminated by sequence history"
  Note over PA,PB: "Fault injection: plane A link cut"
  SW->>DEM: "Report SW_PLANE_LINK_LOSS and SW_FRER_ELIM_GAP"
  PB->>LIST: "Plane B replica delivered inside failover budget"
```

```mermaid
stateDiagram-v2
  [*] --> DUAL_PLANE
  DUAL_PLANE --> REPLICATING: "FRER stream admitted"
  REPLICATING --> DUAL_PLANE: "Duplicate eliminated"
  DUAL_PLANE --> PLANE_B_ONLY: "Plane A link down"
  PLANE_B_ONLY --> DUAL_PLANE: "Plane A restored and requalified"
  DUAL_PLANE --> STREAM_GATED: "Qci peak burst violation"
  STREAM_GATED --> DUAL_PLANE: "Stream gate reopened after containment"
  PLANE_B_ONLY --> ELIM_GAP_ALARM: "Sequence gap exceeds history window"
  ELIM_GAP_ALARM --> PLANE_B_ONLY: "Replication resynchronised"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Ring A or B link loss | PHY link status + FRER sequence gap | Switch critical streams to surviving plane | `SW_PLANE_LINK_LOSS`, `SW_FRER_ELIM_GAP` |
| Misbehaving talker / burst violation | Qci token bucket and stream gate | Close offending stream gate; emit SEv/QSEv | `SW_QCI_STREAM_VIOLATION` |
| FRER history ring overflow | Sequence-history watermark | Age out oldest entries, report gap once | `SW_FRER_HISTORY_OVF` |

---

### 4.4 `SWC-NW-TSN-PTIME` — gPTP Transit, PHC & Dual-Domain Time Distribution

**Role:** Transits IEEE 802.1AS-2025 gPTP messages with residence-time correction across primary and (ADS variant) secondary gPTP domains, aligns switch PHCs, tracks `Drift_Tracking` TLV / phase-frequency discontinuities, and publishes `syncStatus` to `StbM` and `SWC-NW-TSN-FWD`. **Safety/security:** ASIL-D timebase transit *(assumption)*. **Status**: Approved · `**Implements**: REQ-SW-FR-004, REQ-SW-PERF-001, REQ-SW-IF-002, REQ-SW-SF-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Time | `Sync`, `Follow_Up`, `Announce`, pDelay from `ECU-NW-TSYNC` and HPC secondary GM | Corrected gPTP transit, PHC discipline, `syncStatus` | IEEE 802.1AS-2025 / 802.1ASdm-2024; two domains |
| Integrity | Drift-tracking TLV, quality/skew metrics, holdover timer | Time-integrity skew reject, discontinuity indication | Static external port configuration on ADS domains *(assumption)* |
| Status | PHC offset, recovery time, Announce timeout | `Dem` DFC, sync-status flag to CGW/SAFE/HPC-ADAS | Dual-inverted sync-validity state |

**Scheduling:** `Runnable_GPtpRx` event-driven on PHC timestamp interrupt; `Runnable_SkewQuality` 10 ms *(illustrative)*.

**Calibration / configuration:** per-domain PCP mapping, pDelay asymmetry compensation *(illustrative)*, dual-domain skew rejection threshold *(illustrative: 500 ns)*, holdover and recovery measurement on target silicon *(field report: 180 ms recovery vs 50 ms budget assumption)*.

```mermaid
flowchart TD
  subgraph SOURCES["Time authorities"]
    GM1["ECU-NW-TSYNC primary domain"]
    GM2["HPC secondary gPTP domain"]
    ASYM["Cable and PHY asymmetry calibration"]
  end
  subgraph CORE["SWC-NW-TSN-PTIME"]
    RX["802.1AS Sync Follow Up Announce pDelay"]
    RES["Residence time correction and PHC"]
    DTLV["Drift tracking TLV and discontinuity flag"]
    SKEW["Dual domain skew and quality check"]
    FLAG["Dual-inverted syncStatus"]
  end
  subgraph OUT["Consumers"]
    TAS["SWC-NW-TSN-FWD GCL epoch"]
    STB["StbM and HPC-ADAS fusion"]
  end
  GM1 --> RX
  GM2 --> RX
  ASYM --> RES
  RX --> RES
  RES --> DTLV
  DTLV --> SKEW
  SKEW --> FLAG
  FLAG --> TAS
  FLAG --> STB
```

```mermaid
flowchart TD
  START["gPTP event or PHC interrupt"]
  SYNC{"Sync quality and Drift Tracking TLV valid"}
  SKEW{"Dual domain skew within threshold"}
  DISC{"Phase or frequency discontinuity indicated"}
  TRANSIT["Apply residence correction and forward domain"]
  REJECT["Reject high skew update keep current domain"]
  INVALID["Publish syncStatus invalid and holdover"]
  RESTORE["Requalify primary or secondary domain"]
  START --> SYNC
  SYNC -->|"No"| INVALID
  SYNC -->|"Yes"| SKEW
  SKEW -->|"No"| REJECT
  SKEW -->|"Yes"| DISC
  DISC -->|"Yes"| INVALID
  DISC -->|"No"| TRANSIT
  REJECT --> INVALID
  INVALID --> RESTORE
  RESTORE --> TRANSIT
```

```mermaid
sequenceDiagram
  participant GM1 as "ECU-NW-TSYNC primary GM"
  participant GM2 as "HPC secondary GM domain"
  participant PT as "SWC-NW-TSN-PTIME"
  participant ES as "HPC-ADAS end station"
  participant SAFE as "Safety supervisor"
  GM1->>PT: "Primary domain Sync Follow Up pDelay"
  GM2->>PT: "Secondary domain Sync Follow Up"
  PT->>ES: "Forward both domains with residence correction"
  ES->>ES: "Select primary and validate skew"
  GM1--xPT: "Primary GM 1PPS lost"
  PT->>ES: "Indicate timing impairment and quality"
  ES->>GM2: "Select secondary domain via interworking function"
  ES->>SAFE: "Report sync source and jitter status"
  Note over PT,ES: "Fault injection: high-skew primary update"
  GM1->>PT: "Sync with discontinuity and skew over threshold"
  PT--xES: "Reject high-skew update and mark syncStatus degraded"
  SAFE->>SAFE: "Reject unsynchronised sensor frames"
```

```mermaid
stateDiagram-v2
  [*] --> FREE_RUN
  FREE_RUN --> PRIMARY_LOCK: "Primary gPTP domain quality accepted"
  PRIMARY_LOCK --> DUAL_DOMAIN: "Secondary domain active and skew verified"
  DUAL_DOMAIN --> HOT_STANDBY: "Primary GM lost"
  HOT_STANDBY --> DUAL_DOMAIN: "Primary GM requalified"
  HOT_STANDBY --> HOLDOVER: "Secondary domain invalid"
  HOLDOVER --> DUAL_DOMAIN: "Oscillator holdover inside measured budget"
  HOLDOVER --> TIME_INVALID: "Holdover expired or discontinuity"
  PRIMARY_LOCK --> TIME_INVALID: "Skew violation"
  TIME_INVALID --> FREE_RUN: "Recovery and reinit"
  TIME_INVALID --> [*]
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Announce / Sync timeout | gPTP interval timer | Publish `syncStatus` invalid, holdover, GCL LKG | `SW_PHC_SYNC_LOST` |
| Dual-domain skew / discontinuity | 802.1AS-2025 quality check + Drift_Tracking TLV | Reject high-skew update; fusion rejects stamped frames | `SW_DUAL_DOMAIN_SKEW` |
| pDelay asymmetry error | Calibration drift / measured offset | Re-calibrate at maintenance; mark offset uncertainty | `SW_PDELAY_ASYM_FAULT` |

---

## 5. Cross-Cutting Failure, DTC and Timing Summary

| Fault class | Detection mechanism | Safe state | DTC / UDS handling |
|---|---|---|---|
| GCL/Qci/FRER table CRC failure | Boot + 100 ms dual-inverted CRC | Load LKG; inhibit invalid schedule | `SW_GCL_CRC`, `SW_LKG_SCHEDULE_ACTIVE` |
| Plane A or B link loss | PHY link + FRER elimination gap | Switch critical streams to surviving plane | `SW_PLANE_LINK_LOSS`, `SW_FRER_ELIM_GAP` |
| gPTP sync loss or skew violation | 802.1AS-2025 quality / Drift_Tracking TLV | `syncStatus false`; fusion rejects frames; LKG GCL | `SW_PHC_SYNC_LOST`, `SW_DUAL_DOMAIN_SKEW` |
| Misbehaving talker | 802.1Qci stream gate + token bucket | Gate-close offending stream; class-A preserved | `SW_QCI_STREAM_VIOLATION` + SEv/QSEv |
| QM starvation / mirror overflow | Queue dwell and mirror watermark | Shed class-D and mirror copies, never class-A | `SW_QOS_STARVATION` |
| Unauthenticated schedule update | Dcm `0x29` gate | Reject NRC `0x34` *(illustrative)*; retain active table | `SW_AUTH_DENIED` SEv |

Engineering path budget *(illustrative)*: ingress Qci <= 5 us + TAS gate wait <= 1 ms + Qbu preemption <= 123 us + FRER replication <= 10 us = **<= 1.14 ms** inside the <= 10 ms class-A latency target and <= 20 ms supervision FTTI. On-target gPTP recovery must be measured: secondary evidence reports **180 ms against a 50 ms assumed budget**, so the recovery value is a calibration gate, not an assumed compliance claim.

---

## Reality Cross-Check

1. **IEEE 802.1DG-2025 is the normative automotive TSN profile, with selective feature activation.** Published 2025-06-06 with proposed amendment `P802.1DGei` on automotive time synchronisation, it selects bounded-latency TSN tools (scheduled traffic, preemption, PSFP, FRER, MACsec, stream identification) rather than mandating all features on all ports. `REQ-SW-CFG-003` therefore gates features per variant and silicon.
2. **Production deployment is selective, not universal dual-plane full TSN.** NXP SJA1110 provides a documented non-blocking multi-gigabit TSN switch core with integrated 100BASE-T1 PHYs, TCAM, OPEN TC10 wake and production-grade 802.1AS middleware, but secondary field reports describe production zonal backbones failing when Qbv GCLs were built from synthetic traffic models and gPTP recovery measured at 180 ms vs a 50 ms assumption, while conformance-test capacity is a release bottleneck. `REQ-SW-CFG-002` mandates measured burst profiles and LKG fallback; `REQ-SW-PERF-001` mandates measured recovery on target silicon.
3. **10GBASE-T1 maturity is not volume-proven.** IEEE 802.3ch-2020 defines 2.5/5/10GBASE-T1 over shielded balanced pair with >= 15 m reach and up to 4 inline connectors; 2026 production AV presentations cite 2.5/5/10G+ sensor aggregation and Infineon Q3244 offers an automotive 10GBASE-T1 PHY, yet no volume passenger-car BOM publishes 10GBASE-T1 on all zone uplinks. `REQ-SW-CFG-003` marks multi-gig/10G ports as ADS-premium *(assumption)*, defaulting volume variants to 100/1000BASE-T1.
4. **Dual-domain gPTP transit supersedes BMCA-only redundancy.** IEEE 802.1ASdm-2024 (hot standby without BMCA, interworking function, domain quality checks, Drift_Tracking TLV) is consolidated into IEEE 802.1AS-2025 (Clause 18 hot standby, BTCA disabled for hot-standby domains, statically configured synchronization tree, time integrity and fault-tolerant timing). `SWC-NW-TSN-PTIME` therefore supports two domains and skew rejection on ADS variants while retaining BMCA/holdover transit for volume variants.
5. **CAN XL is not a switch-fabric concern on volume rim buses.** ISO 11898-1:2024 specifies CAN XL up to 2048 byte and AUTOSAR R24-11 carries `CanXlProps`, but evaluation/FPGA-stage tooling means rim transport remains CAN FD + SecOC *(assumption)*; no CAN XL framing is assumed in the volume TSN schedule.
6. **Open calibration gaps.** The 4–8 W power envelope, <= 1024 GCL / <= 2048 Qci entries, 1 ms GCL cycle, 250 us class-A window, 500 ns skew threshold, <= 10 ms FRER failover, <= 123 us preemption blocking and 1.14 ms path budget are *(illustrative)* or *(assumption)* and require measured traffic-matrix, silicon conformance and HIL evidence for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`.

---

- **Vehicle-level failure-point handoff (`VLP-010`, `VLP-011` (P0-2 / P2-1)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), 802.1Qbv/Qci schedule-policing budgets and FRER elimination history must be proven under worst-case cockpit/OTA bursts and asymmetric switch reset without starving safety heartbeats *(residual vehicle-level proof item)*.
## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, not linked.

1. IEEE SA — IEEE Std 802.1DG-2025, TSN Profile for Automotive In-Vehicle Ethernet Communications (approved 2025-05-28, published 2025-06-06; `P802.1DGei` proposed) — <https://standards.ieee.org/ieee/802.1DG/7480> ; <https://1.ieee802.org/tsn/802-1DG> — accessed 2026-12-26.
2. IEEE SA — IEEE Std 802.1Q-2022, Bridges and Bridged Networks; IEEE Std 802.1Qbv-2015 (Time-Aware Shaper); IEEE Std 802.1Qci-2017 (Per-Stream Filtering and Policing) — <https://1.ieee802.org/tsn/> — accessed 2026-12-26.
3. IEEE SA — IEEE Std 802.1CB-2017 (FRER) and 802.1CBdb-2021 (extended stream identification); IEEE Std 802.1Qbu / IEEE Std 802.3br (frame preemption) — <https://1.ieee802.org/tsn/> — accessed 2026-12-26.
4. IEEE SA — IEEE Std 802.1AS-2025, Timing and Synchronization for Time-Sensitive Applications (published 2025-12-17; hot standby, multiple gPTP domains, time integrity, Drift_Tracking TLV) — <https://ieeexplore.ieee.org/document/11302966> — accessed 2026-12-26.
5. IEEE SA — IEEE Std 802.1ASdm-2024, Amendment 3: Hot Standby and Clock Drift Error Reduction (superseded by 802.1AS-2025) — <https://standards.ieee.org/ieee/802.1ASdm/11254> ; <https://1.ieee802.org/tsn/802-1asdm> — accessed 2026-12-26.
6. IEEE SA — IEEE Std 802.3bw-2015 (100BASE-T1), 802.3bp-2016 (1000BASE-T1), 802.3ch-2020 (2.5/5/10GBASE-T1), 802.3cg-2019 (10BASE-T1S/T1L), 802.3cy-2023 (25GBASE-T1) — <https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications> — accessed 2026-12-26.
7. NXP — SJA1110 Safe and Secure Multi-Gigabit TSN Ethernet Switch fact sheet (integrated 100BASE-T1 PHYs, non-blocking switch core, TCAM, OPEN TC10, 802.1AS middleware) — <https://www.nxp.com/docs/en/fact-sheet/SJA1110AUTESFS.pdf> — accessed 2026-12-26.
8. Infineon — BRIGHTLANE Q3244 automotive 802.3ch compliant 2.5G/5G/10GBASE-T1 PHY with integrated MACsec — <https://www.infineon.com/assets/row/public/documents/10/45/brightlane-q3244-automotive-pb.pdf> — accessed 2026-12-26.
9. IEEE SA — Deploying gPTP in Production Autonomous Vehicles (2026 presentation; 2.5/5/10G+ sensor aggregation, two gPTP domains, time-integrity skew rejection) — <https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf> — accessed 2026-12-26.
10. TU/e — Automotive gPTP measurement on NXP switch hardware (±500 ns target, < ±100 ns at 3 hops) — <https://pure.tue.nl/ws/files/88856819/MSc_Thesis_Pablo_Martin_Guijo_public.pdf> — accessed 2026-12-26.
11. Promwad (secondary engineering report) — Automotive Ethernet backbones: synthetic GCL models and 180 ms gPTP recovery against 50 ms assumed budget — <https://promwad.com/news/automotive-ethernet-backbones-what-changes-when-zonal-architectures-move-from-concept-to-production> — accessed 2026-12-26.
12. AUTOSAR R24-11 — AP Release Overview (Deterministic Communication with TSN, DDS protocols) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf> — accessed 2026-12-26.
13. ISO — ISO 11898-1:2024, CAN XL up to 2048 byte data field — <https://www.iso.org/standard/86384.html> — accessed 2026-12-26; CiA — CAN XL — <https://www.can-cia.org/can-knowledge/can-xl> — accessed 2026-12-26.
14. ISO — ISO 26262:2018 (Parts 2–9) — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26; ISO — ISO/SAE 21434:2021 — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.

---

*End of ECU-NW-SW dossier. Governing local references (plain code, not linked): `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/validate-mermaid.mjs`, `scripts/check_repo.mjs`.*

