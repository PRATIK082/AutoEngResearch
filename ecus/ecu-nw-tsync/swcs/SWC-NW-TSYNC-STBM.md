# SWC-NW-TSYNC-STBM

**Parent ECU:** `ECU-NW-TSYNC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-tsync.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-tsync.md).

### 4.4 `SWC-NW-TSYNC-STBM` — StbM Time Base, CAN Reference & Sync Status

**Role:** Exports the qualified timebase via AUTOSAR `StbM` (`TimeBaseIndication`, `syncStatus`) to AP `ara::com`/DDS consumers and CP COM consumers, emits a CAN time-sync reference, and reports own Dem DFCs and StbM-timestamped QSEv. **Safety/security:** ASIL-D *(assumption)*. **Status**: Approved · `**Implements**: REQ-TSYNC-FR-003, REQ-TSYNC-IF-002, REQ-TSYNC-IF-003, REQ-TSYNC-DIAG-001`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Time | IWF application time, `syncStatus`, discontinuity indicator | `StbM` time base, `syncStatus` flags | Dual-inverted status CRC; E2E on safety status |
| CAN | Qualified time from `StbM` | CAN time-sync reference frame at calibrated period *(illustrative: 100 ms)* | Explicit unsynchronised flag when invalid |
| Diagnostics | Own DFCs and SEv | `0x19`/`0x22` DID readout, QSEv to IdsM | No fabricated target-ECU DTCs |

**Scheduling:** `Runnable_StbMPublish` aligned to AP/CP timebase period; `Runnable_CanTimeTx` 100 ms *(illustrative)*; `Runnable_StatusGuard` 10 ms *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Qualified time inputs"]
    IWF["IWF application time"]
    HOLD["Holdover and GNSS quality"]
    SKEW["Dual-domain skew and discontinuity"]
  end
  subgraph CORE["SWC-NW-TSYNC-STBM"]
    VAL["Dual-inverted syncStatus guard"]
    STB["AUTOSAR StbM time base"]
    CAN["CAN time-sync reference generator"]
    DID["DID RID and Dem reporter"]
    SEV["StbM stamped QSEv"]
  end
  subgraph OUT["Outputs"]
    AP["HPC-CENTRAL HPC-ADAS HPC-COCKPIT"]
    CP["ZCU and rim CAN consumers"]
    DIAG["Diagnostic gateway and IdsM"]
  end
  IWF --> VAL
  HOLD --> VAL
  SKEW --> VAL
  VAL --> STB
  VAL --> CAN
  VAL --> DID
  VAL --> SEV
  STB --> AP
  CAN --> CP
  DID --> DIAG
  SEV --> DIAG
```

```mermaid
flowchart TD
  START["Time quality change or periodic publish"]
  Q{"Qualified time available"}
  S{"syncStatus dual CRC valid"}
  PUB["Publish StbM time and CAN reference with status"]
  UNSYNC["Publish TIME_INVALID and unsynchronised CAN flag"]
  REJECT["Inhibit time publish and report Dem TSYNC_PHC_FAULT"]
  START --> S
  S -->|"No"| REJECT
  S -->|"Yes"| Q
  Q -->|"Yes"| PUB
  Q -->|"No"| UNSYNC
```

```mermaid
sequenceDiagram
  participant HSBY as "SWC-NW-GPTP-HSBY"
  participant STB as "SWC-NW-TSYNC-STBM"
  participant FUS as "HPC-ADAS DDS and fusion"
  participant ZCU as "ZCU-FL CAN time consumer"
  participant DIAG as "ECU-NW-DIAG and IdsM"
  HSBY->>STB: "Application time and syncStatus SYNCED"
  STB->>FUS: "StbM TimeBaseIndication and syncStatus"
  STB->>ZCU: "CAN time-sync reference frame"
  Note over HSBY,ZCU: "Fault injection: dual-domain skew violation"
  HSBY->>STB: "TIME_INVALID and discontinuity"
  STB->>FUS: "syncStatus TIME_INVALID fusion rejects frames"
  STB->>ZCU: "CAN reference with unsynchronised flag"
  STB->>DIAG: "Dem TSYNC_DUAL_DOMAIN_SKEW and QSEv"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> SYNCED: "Qualified time and valid status CRC"
  INIT --> STATUS_FAULT: "Dual status CRC mismatch"
  SYNCED --> HOLDOVER: "Holdover quality reported"
  SYNCED --> TIME_INVALID: "Skew or discontinuity"
  HOLDOVER --> SYNCED: "1PPS requalified"
  HOLDOVER --> TIME_INVALID: "Holdover expired"
  TIME_INVALID --> SYNCED: "Qualified time restored"
  STATUS_FAULT --> INIT: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| `syncStatus` dual CRC mismatch | 10 ms status guard | Inhibit time publish; report fault | `TSYNC_PHC_FAULT` |
| CAN time reference missing/flagged invalid | CAN Tx supervision | Consumer marks CAN time reference unsynchronised | `TSYNC_CAN_REF_INVALID` QSEv |
| Time invalid propagated to fusion | `TIME_INVALID` indicator | `HPC-ADAS` rejects time-stamped frames, requests MRM | `TSYNC_TIME_INVALID` |

---

## 5. Cross-Cutting Failure, DTC and Timing Summary

| Fault class | Detection mechanism | Safe state | DTC / UDS handling |
|---|---|---|---|
| GNSS spoof / 1PPS jump | Jump-rate and plausibility check | Freeze steering, OCXO/TCXO holdover, QSEv | `TSYNC_GNSS_PLAUSIBILITY` |
| Holdover expiry / oscillator drift | Holdover timer + drift model | `TIME_INVALID`; ADS fusion rejects frames and requests MRM | `TSYNC_HOLDOVER_EXPIRED`, `TSYNC_TIME_INVALID` |
| Primary GM loss | Domain quality / Announce timeout | IWF hot-standby selection of secondary domain without BMCA | `TSYNC_PRIMARY_DOMAIN_LOST` |
| Dual-domain skew / discontinuity | Skew comparator + `Drift_Tracking` TLV | Reject high-skew update, `TIME_INVALID` | `TSYNC_DUAL_DOMAIN_SKEW`, `TSYNC_DISCONTINUITY` |
| Rogue timeTransmitter | Static external port config + time-integrity check | Reject Announce, SEv/QSEv | `TSYNC_ROGUE_GM` |
| `StbM` status CRC fault | Dual-inverted status guard | Inhibit time publication | `TSYNC_PHC_FAULT` |

Engineering budget *(illustrative)*: GNSS qualification <= 1 ms + bounded PHC steering <= 1 ms + IWF/skew evaluation <= 2 ms + `StbM`/CAN status propagation <= 1 ms = **<= 5 ms**, inside the <= 20 ms supervision FTTI. Steady-state gPTP accuracy target <= 1 us over <= 7 hops and +/- 500 ns automotive fusion budget are *(assumption)*; **end-station recovery must be measured on target silicon** because a secondary field report recorded 180 ms against a 50 ms assumed budget.

---

## Reality Cross-Check

1. **Dual-domain hot standby is now a published primary standard, not a research concept.** IEEE 802.1ASdm-2024 ("Hot Standby and Clock Drift Error Reduction", published 2024-10-04) specifies hot standby **without BMCA**, a function transforming the synchronized times of two gPTP domains into one application time (IWF), a function directing one domain's time into another, and mechanisms determining whether a domain has sufficient quality for hot standby; it is superseded/consolidated into **IEEE 802.1AS-2025** (published 2025-12-17), which specifies Clause 18 hot standby, multiple gPTP domains, time integrity/fault-tolerant timing, BTCA and `Drift_Tracking` TLV. With hot standby enabled, BTCA is disabled for the hot-standby domains and the synchronization tree is statically configured by network management. Therefore `ECU-NW-TSYNC` replaces the 01c single-GM + BMCA-only failover model with dual-domain hot standby on ADS variants.
2. **Production automated-driving deployments already use two gPTP domains.** The 2026 IEEE Ethernet & IP Automotive Technology Day presentation describes two interfaces carrying two gPTP domains (primary GM clockwise, secondary domain created by the HPC counter-clockwise), bridges forwarding both domains to all devices, end-station selection between equally valid time sources, and time-integrity checks rejecting high-skew updates. TU/e measurements on NXP switch hardware reported offsets < +/- 100 ns in a 3-hop network against a +/- 500 ns automotive gPTP requirement; IEEE 802.1ASdm drift TLV cites 1 us over 100 hops.
3. **Recovery and holdover budgets are calibration gates, not proven compliance.** A secondary field engineering report measured gPTP recovery at **180 ms against a 50 ms assumed budget**, and `P802.1DGei` (automotive time-synchronisation amendment to 802.1DG-2025) remains in progress. `REQ-TSYNC-CFG-003` therefore requires measured end-station recovery and oscillator holdover on target silicon before series sign-off; the 30 s holdover and <= 20 ms status-propagation values are *(illustrative / assumption)*.
4. **Automotive TSN profile constrains feature selection.** IEEE 802.1DG-2025 (published 2025-06-06) defines bounded-latency profiles for in-vehicle bridged Ethernet; AUTOSAR R24-11 provides deterministic TSN and StbM support. Static external port configuration without BMCA is favored for ADS dual-domain hot standby, while volume variants may retain BTCA/BMCA fallback *(assumption)*.
5. **10GBASE-T1 and CAN XL caveats.** Multi-gig 802.3ch PHYs are available (including MACsec-integrated devices), but 10GBASE-T1 is ADS-premium *(assumption)* rather than a volume time-distribution requirement; CAN XL (ISO 11898-1:2024, 2048 byte) remains evaluation-stage, so the CAN time-sync reference targets CAN FD rim buses *(assumption)*.
6. **Open calibration gaps.** The 2–5 W power envelope, <= 1 us/<= 7 hops accuracy, +/- 500 ns fusion budget, 500 ns skew threshold, 30 s holdover, 100 ms CAN reference period, 1 ms/125 ms gPTP intervals, 5 ms path budget and GNSS spoof-plausibility thresholds are *(illustrative)* or *(assumption)* and require OEM HARA/TARA, measured hardware recovery, per-hop asymmetry calibration and vehicle HIL verification for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`.

---

- **Vehicle-level failure-point handoff (`VLP-009` (P0-2)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), dual-domain gPTP hot standby, GNSS 1PPS spoof rejection and holdover expiry must be proven not to violate fusion or safety FTTI on the volume variant as well as ADS-grade variants *(residual vehicle-level proof item)*.
## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, not linked.

1. IEEE SA — IEEE Std 802.1AS-2025, Timing and Synchronization for Time-Sensitive Applications (published 2025-12-17; hot standby Clause 18, multiple gPTP domains, time integrity, BTCA, Drift_Tracking TLV) — <https://ieeexplore.ieee.org/document/11302966> ; <https://standards.ieee.org/ieee/802.1AS/11968> — accessed 2026-12-26.
2. IEEE SA — IEEE Std 802.1ASdm-2024, Amendment 3: Hot Standby and Clock Drift Error Reduction (published 2024-10-04, superseded by 802.1AS-2025; IWF, domain quality, no BMCA, 1 us over 100 hops) — <https://standards.ieee.org/ieee/802.1ASdm/11254> ; <https://1.ieee802.org/tsn/802-1asdm> — accessed 2026-12-26.
3. IEEE 802.1 AS Task Group — Compatibility for Ethernet between versions of IEEE 802.1AS (AS-2025 / ASdm-2024 interoperability, external port configuration, Drift_Tracking TLV) — <https://www.ieee802.org/1/files/public/docs2026/as-ostertag-interopannex-0926-v00.pdf> — accessed 2026-12-26.
4. IEEE SA — IEEE Std 802.1DG-2025, TSN Profile for Automotive In-Vehicle Ethernet Communications (published 2025-06-06; `P802.1DGei` proposed) — <https://standards.ieee.org/ieee/802.1DG/7480> — accessed 2026-12-26.
5. IEEE SA — Deploying gPTP in Production Autonomous Vehicles (2026 presentation; two gPTP domains, primary and HPC secondary time sources, skew rejection) — <https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf> — accessed 2026-12-26.
6. TU/e — Automotive gPTP measurement on NXP switch hardware (< +/- 100 ns at 3 hops vs +/- 500 ns target) — <https://pure.tue.nl/ws/files/88856819/MSc_Thesis_Pablo_Martin_Guijo_public.pdf> — accessed 2026-12-26.
7. Promwad (secondary engineering report) — gPTP recovery measured at 180 ms against 50 ms assumed budget — <https://promwad.com/news/automotive-ethernet-backbones-what-changes-when-zonal-architectures-move-from-concept-to-production> — accessed 2026-12-26.
8. AUTOSAR R24-11 — AP Release Overview (Deterministic Communication with TSN) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf> — accessed 2026-12-26.
9. IEEE 802.1 TSN Task Group — base standards 802.1AS-2025, 802.1DG-2025, 802.1Qbv-2015, 802.1Qci-2017, 802.1CB-2017 — <https://1.ieee802.org/tsn> — accessed 2026-12-26.
10. IEEE SA — IEEE Std 802.3ch-2020 (2.5/5/10GBASE-T1) — <https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications> — accessed 2026-12-26; ISO — ISO 11898-1:2024 (CAN XL) — <https://www.iso.org/standard/86384.html> — accessed 2026-12-26.
11. ISO — ISO 26262:2018 (Parts 2–9) — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26; ISO — ISO/SAE 21434:2021 — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
12. ISO — ISO 14229-1:2026 (`0x27` SecurityAccess distinct from `0x29` Authentication) — <https://www.iso.org/standard/87227.html> — accessed 2026-12-26; UNECE — UN Regulation No. 155 — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.

---

*End of ECU-NW-TSYNC dossier. Governing local references (plain code, not linked): `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/validate-mermaid.mjs`, `scripts/check_repo.mjs`.*
