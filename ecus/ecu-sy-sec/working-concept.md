# ECU-SY-SEC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-sec.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-sec.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-SY-SEC` is the canonical **Security / TARA and Intrusion Detection ECU**, realised as a virtualised security-operations function on `HPC-CENTRAL` rather than a separate physical box. It fuses three sensor classes — Ethernet switch mirror taps and port counters, firewall rule-match and reject events, and SecOC/MACsec verification and freshness counters — into an anomaly score, enforces deny-by-default packet policy and rate limiting, and emits timestamped security events to `ECU-SY-SOC` for certificate-pinned mTLS upload to the CSMS/SIEM. It is the in-vehicle realisation of UN R155 [2025/5] paragraph 7.3.7(a)-(c) (detect and prevent attacks, support continual monitoring, provide forensic data) and of the defence-in-depth concept in ISO/SAE 21434:2021 Clause 4.

**Central design invariant (freedom from interference):** `ECU-SY-SEC` has **no actuator output and no write access to safety-plane state**. Its strongest countermeasure is a *request* to `ECU-SY-SAFE` or to the zone gateway for a diagnostic lock, token-bucket drop or VLAN quarantine; the independent safety island retains authority over the safe-state inhibit. Conversely, tampering with IDS rules, HSM key handles or event storage must never degrade safety-plane heartbeat jitter. This implements `REQ-SY-SAFE-004`, `SEC-NET-106` and ISO 26262-9 Clause 7 dependent failure analysis.

### 1.1 Placement Gates G1-G5

| Gate | Baseline meaning | `ECU-SY-SEC` relation | Allowed interaction |
|---|---|---|---|
| `G1` | Safety-critical edge / island | **Not hosted here**; `ECU-SY-SAFE` and `ECU-SY-EDR` reside on `SAFETY-ISLAND` | Request-only quarantine / lock channel; read-only heartbeat status |
| `G2` | Zone-local edge | **Not hosted here**; ZCU and switch provide mirror taps and local firewall rule instances | Ingest tap counters and reject events; push activated rule IDs |
| `G3` | Central HPC | **Primary host** of `ECU-SY-SEC` (`HPC-CENTRAL`) | IDS correlation, policy orchestration, rule manifest verification |
| `G4` | Shared trust / safety link | **Paired gate** with `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-DCM` | HSM-backed SecOC/MACsec key handles, monotonic counters, UDS authentication proof |
| `G5` | External / cloud interface | **Indirect only** through `ECU-SY-SOC` | Forward timestamped security events; never accept untrusted direct backend commands |

```mermaid
flowchart LR
  subgraph G2["G2 zone local edge"]
    SW["Switch mirror and port counters"]
    ZCU["ZCU SecOC and firewall sensors"]
  end
  subgraph G3["G3 central HPC primary host"]
    IDS["SWC-SEC-IDS anomaly scoring"]
    FW["SWC-SEC-FW policy enforcement"]
    LOG["SWC-SEC-LOG incident reporting"]
  end
  subgraph G4["G4 shared trust and safety link"]
    HSM["ECU-SY-HSM key handles"]
    PKI["ECU-SY-PKI identity and rotation"]
    DCM["ECU-SY-DCM UDS and 0x29"]
  end
  subgraph G1["G1 independent safety island"]
    SAFE["ECU-SY-SAFE supervisor"]
    EDR["ECU-SY-EDR write once recorder"]
  end
  subgraph G5["G5 external and cloud boundary"]
    SOC["ECU-SY-SOC SIEM client"]
    CSMS["CSMS and SIEM backend"]
  end
  SW --> IDS
  ZCU --> IDS
  IDS --> FW
  IDS --> LOG
  FW --> LOG
  HSM --> FW
  PKI --> FW
  DCM --> FW
  LOG --> SOC
  SOC --> CSMS
  IDS -. "quarantine request only" .-> SAFE
  LOG -. "forensic latch request only" .-> EDR
  SAFE --> EDR
```

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Value | Basis / trace |
|---|---|---|
| Host | `HPC-CENTRAL` | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), line for `ECU-SY-SEC` |
| SoC class | `S32G3 + HSM` *(illustrative selection from catalogue)* | Catalogue SoC class; automotive gateway SoC class with integrated hardware security module |
| Stack | AUTOSAR AP `FC Firewall` and `IdsM`, AUTOSAR CP SecOC BSW on gateway partitions, `IEEE 802.1AE` MACsec, switch mirror, SOME/IP, DoIP/UDS via `ECU-SY-DCM`, mTLS via `ECU-SY-SOC` | [Firewall RS](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_Firewall.pdf), [SecOC SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26; `REQ-SY-IF-001`..`004` |
| Active power | 3.5-7.0 W *(illustrative)* | Allocation budget pending HPC partition power measurement |
| Sleep / quiescent current | <= 0.3 W equivalent *(illustrative)*; supply domain retained while motion or HV is possible *(assumption)* | `REQ-SY-ENV-002` analogue for G3 security partition |
| Ambient / junction | -40 to +85 C ambient and <= 105 C junction *(illustrative)* | ISO 16750 / LV 124 qualification class *(assumption)* |
| CPU / memory | <= 12 percent of one A-core equivalent; 24 MiB RAM and 8 MiB NVM event ring *(illustrative)* | Ruleset table and store-and-forward queue sizing pending TARA |
| Packet budget | Line-rate 1 Gbps Ethernet mirroring with bounded copy *(assumption)*; no added jitter on safety heartbeats | `REQ-SY-PERF-004`, `ATP-SY-009` |
| Safety / security classification | SEC primary; ASIL-B(D) decomposition context for FFI only *(assumption pending HARA)* | `REQ-SY-SAFE-004`, ISO 26262-9 Table 1 |

### 1.3 Variant Applicability

| Variant | `ECU-SY-SEC` deployment | IDS ruleset | MACsec / SecOC scope | Trace |
|---|---|---|---|---|
| `VAR-CEV-001` | Included on `HPC-CENTRAL` | Reduced ruleset *(assumption)* | Backbone MACsec plus critical CAN FD SecOC *(assumption)* | D8 Section 8 ledger |
| `VAR-PSUV-001` | Included, full instance | Full IDS/SIEM correlation | Full MACsec on backbone, SecOC on safety-relevant PDUs *(assumption)* | `REQ-SY-CFG-001`, `ATP-SY-012` |
| `VAR-CVAN-001` | Included, fleet-logging profile | Fleet anomaly ruleset with remote rule manifest updates *(assumption)* | Backbone MACsec and diagnostic SecOC *(assumption)* | `REQ-SY-SEC-004`, `REQ-SY-CFG-004` |

---
