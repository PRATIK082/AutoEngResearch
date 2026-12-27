# SWC-NW-GPTP-HSBY

**Parent ECU:** `ECU-NW-TSYNC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-tsync.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-tsync.md).

### 4.2 `SWC-NW-GPTP-HSBY` — Dual-Domain Hot Standby, IWF & Skew Rejection

**Role:** Implements IEEE 802.1ASdm-2024 / IEEE 802.1AS-2025 Clause 18 hot standby **without BMCA**, two gPTP domains with primary GM and HPC-created secondary domain, interworking function (IWF), domain-quality determination, `Drift_Tracking` TLV handling and time-integrity skew rejection. **Safety/security:** ASIL-D *(ADS variant, assumption)*. **Status**: Approved · `**Implements**: REQ-TSYNC-FR-002, REQ-TSYNC-FR-004, REQ-TSYNC-PERF-002, REQ-TSYNC-SF-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Domains | Primary domain time, secondary domain time from `HPC-ADAS`, `Drift_Tracking` TLV, discontinuity flags | Single application time via IWF, selected domain indicator | IEEE 802.1AS-2025 Clause 18; no BMCA on hot-standby domains |
| Quality | Domain quality metrics, skew threshold *(illustrative: 500 ns)*, measured recovery budget | Skew reject / domain switch / `TIME_INVALID` | Dual-inverted quality bitmap |
| Reporting | Failover count, skew violations, phase/frequency discontinuities | StbM-timestamped SEv/QSEv, Dem DFC | IDS protocol + `0x19` |

**Scheduling:** `Runnable_HsbyQuality` 10 ms *(illustrative)*; `Runnable_IwfSelect` event-driven on domain-quality change; recovery measured on target hardware (secondary field report 180 ms vs 50 ms assumption).

```mermaid
flowchart LR
  subgraph DOM["Two gPTP domains"]
    D0["Primary domain ECU-NW-TSYNC GM"]
    D1["Secondary domain HPC-ADAS GM"]
    TLV["Drift Tracking TLV and discontinuity flags"]
  end
  subgraph CORE["SWC-NW-GPTP-HSBY"]
    Q0["Primary domain quality and drift"]
    Q1["Secondary domain quality and drift"]
    SKEW["Skew and time integrity comparator"]
    IWF["Interworking function time transform"]
    SEL["Domain selection without BMCA"]
    FLAG["Dual-inverted syncStatus"]
  end
  subgraph OUT["Outputs"]
    STB["SWC-NW-TSYNC-STBM application time"]
    SAFE["HPC-ADAS fusion validity and MRM"]
    IDS["IdsM QSEv and Dem"]
  end
  D0 --> Q0
  D1 --> Q1
  TLV --> Q0
  TLV --> Q1
  Q0 --> SKEW
  Q1 --> SKEW
  SKEW --> IWF
  IWF --> SEL
  SEL --> FLAG
  FLAG --> STB
  FLAG --> SAFE
  SKEW --> IDS
```

```mermaid
flowchart TD
  START["Domain quality or IWF event"]
  Q0{"Primary domain quality sufficient"}
  Q1{"Secondary domain quality sufficient"}
  SKEW{"Inter-domain skew within calibrated threshold"}
  DISC{"Phase or frequency discontinuity indicated"}
  USE0["Select primary domain via IWF"]
  USE1["Hot standby select secondary domain via IWF"]
  INVALID["Publish TIME_INVALID and reject unsynchronised fusion"]
  START --> Q0
  Q0 -->|"Yes"| SKEW
  Q0 -->|"No"| Q1
  Q1 -->|"No"| INVALID
  Q1 -->|"Yes"| SKEW
  SKEW -->|"No"| INVALID
  SKEW -->|"Yes"| DISC
  DISC -->|"Yes"| INVALID
  DISC -->|"No"| USE0
  USE0 -->|"Primary GM lost"| USE1
  USE1 -->|"Primary requalified"| USE0
```

```mermaid
sequenceDiagram
  participant GM1 as "Primary GM ECU-NW-TSYNC"
  participant GM2 as "Secondary GM domain at HPC-ADAS"
  participant HSBY as "SWC-NW-GPTP-HSBY IWF"
  participant FUS as "HPC-ADAS fusion and safety island"
  participant IDSM as "ECU-NW-FW IdsM"
  GM1->>HSBY: "Primary domain Sync Follow Up Drift Tracking TLV"
  GM2->>HSBY: "Secondary domain Sync Follow Up"
  HSBY->>HSBY: "Evaluate domain quality and inter-domain skew"
  HSBY->>FUS: "IWF transformed time and primary selection"
  GM1--xHSBY: "Primary GM 1PPS lost"
  HSBY->>HSBY: "Hot standby selection without BMCA"
  HSBY->>FUS: "Secondary domain time via IWF and quality indication"
  Note over HSBY,IDSM: "Fault injection: high skew primary update"
  GM1->>HSBY: "Primary Sync with phase discontinuity"
  HSBY--xFUS: "Reject high skew update publish TIME_INVALID"
  HSBY->>IDSM: "SEv TSYNC_DUAL_DOMAIN_SKEW"
  FUS->>FUS: "Reject sensor frames and request MRM"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> DUAL_DOMAIN: "Both domain qualities accepted and skew within bound"
  INIT --> TIME_INVALID: "Both domains invalid"
  DUAL_DOMAIN --> HOT_STANDBY: "Primary domain lost"
  HOT_STANDBY --> DUAL_DOMAIN: "Primary domain requalified"
  HOT_STANDBY --> TIME_INVALID: "Secondary domain also invalid"
  DUAL_DOMAIN --> SKEW_REJECT: "Inter-domain skew or discontinuity violation"
  SKEW_REJECT --> DUAL_DOMAIN: "Valid domain restored and skew within bound"
  SKEW_REJECT --> TIME_INVALID: "No valid domain"
  TIME_INVALID --> INIT: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Primary GM loss | Domain quality / Announce timeout | IWF hot-standby selection of secondary domain without BMCA | `TSYNC_PRIMARY_DOMAIN_LOST` |
| Dual-domain skew or discontinuity | Skew comparator + `Drift_Tracking` TLV | Reject update, `TIME_INVALID`, ADS fusion rejects frames | `TSYNC_DUAL_DOMAIN_SKEW`, `TSYNC_DISCONTINUITY` |
| IWF transform overflow / invalid quality | Bounded arithmetic + quality bitmap | Invalidate application time, no silent fallback | `TSYNC_IWF_FAULT` |

---
