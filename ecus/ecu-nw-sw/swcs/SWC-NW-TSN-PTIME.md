# SWC-NW-TSN-PTIME

**Parent ECU:** `ECU-NW-SW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-sw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-sw.md).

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
