# ECU-SY-SOC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-soc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-soc.md).

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working Concept

`ECU-SY-SOC` is the **vehicle-to-SIEM interface and AUTOSAR `IdsR` reporter** that aggregates qualified security events (`QSEv`) from the distributed on-board IDS chain (security sensors → `IdsM` SEv-to-QSEv filter chains → `Sem`/`Dem` → `IdsR`), applies privacy/consent redaction and time-sync validation, stores events locally in a bounded authenticated queue when the backend link is unavailable, and uploads timestamped evidence over certificate-pinned TLS 1.3 mTLS to the OEM Security Operations Centre. It also exposes read-only incident-export status to authorised diagnostic testers and publishes link/certificate health to `ECU-SY-DEM` and `ECU-SY-VHM`.

Normative and production baseline (retrieved 2026-12-26): AUTOSAR on-board IDS is a **distributed chain**, not a single central IDS box; raw Security Events (`SEv`) are qualified through configurable filter chains into Qualified Security Events (`QSEv`) with optional timestamp, context data and authenticator, forwarded to `Sem`, `Dem` or `IdsR` for SOC/SIEM upload, with an 8-byte IDS Event Frame and a recommended `16 kByte` maximum per individual QSEv (<https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf>, <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_IntrusionDetectionSystemManager.pdf>, <https://www.autosar.org/fileadmin/standards/R23-11/FO/AUTOSAR_FO_PRS_IntrusionDetectionSystem.pdf>). Security-event catalogue IDs include `SEV_SECOC_MAC_VERIFICATION_FAILED` (ID 44), `SEV_SECOC_FRESHNESS_NOT_OK` (ID 45, replay indicator when freshness retrieval fails) and `SEV_TLS_CONNECTION_CLOSED` (ID 92) (<https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_SecurityEventsSpecification.pdf>). SecOC verifies authenticity and freshness of PDU-based in-vehicle communication using an authenticator (MAC) and optional freshness value that is always included in the MAC computation (<https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf>, <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf>).

Regulatory duties: UN R155 [2025/5] (in force 2025-01-10) requires continual post-production monitoring respecting privacy and consent (`7.2.2.4`), detection/response to threats and vulnerabilities (`7.2.2.2`, `7.2.2.3`) and forensic-analysis support; Annex 5 threat 21.1 targets unauthorised deletion/manipulation of system event logs (<https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng>). ISO/SAE 21434:2021 Clause 13 covers incident response and Clause 15 TARA (<https://www.iso.org/standard/70918.html>). ITU-T X.1375 (in-vehicle IDS guidelines), X.1378 (08/2026 IDS evaluation methodology) and X.1381 (Ethernet in-vehicle network security) provide neutral normative context (<https://www.itu.int/epublications/en/publication/itu-t-x-1375-2020-10-guidelines-for-an-intrusion-detection-system-for-in-vehicle-networks/en>, <https://www.itu.int/epublications/en/publication/itu-t-x-1378-2026-08-evaluation-methodology-for-in-vehicle-intrusion-detection-systems>, <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items>).

**Design invariant (freedom from interference, ISO 26262-9 Clause 7):** `ECU-SY-SOC` has **no direct actuator output path**, no OTA activation authority and no write access to `ECU-SY-SAFE` or `ECU-SY-EDR` locked evidence. A backend link loss, certificate expiry or queue overflow shall never trigger a vehicle safety action nor inhibit a safe stop; degradation is reported as diagnostics and health status only.

### 1.2 Placement Gate Walkthrough G1-G5

| Gate | Decision question | Verdict for `ECU-SY-SOC` | Rationale and gate consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, or fail-safe actuator loop? | **No** | SEC-only event reporting; no safety loop or actuator path |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching? | **Not primary** | Receives pre-qualified QSEv over SOME/IP/CAN FD from `ZCU-*` sensors via `ECU-NW-CGW`; no regional I/O |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign? | **Yes — primary** | Cross-zone QSEv correlation, certificate-pinned SIEM upload and incident evidence export belong on `HPC-CENTRAL` |
| `G4` | Safety redundancy or OEM variant portability required? | **Secondary (FFI only)** | Must not affect `ECU-SY-SAFE` heartbeat or `ECU-SY-EDR` locked store; DFA over shared HPC supply, clock and NVM |
| `G5` | Legacy certified supplier black box retained? | **No** | Derived from AUTOSAR IdsR/Sem and mTLS upload functions |

**Committed gate path:** `G3`, with `G4` FFI obligation discharged by isolation from the safety island.

### 1.3 Host, SoC Class, Stack and Envelope

| Attribute | Derivation |
|---|---|
| Canonical ID / input | `ECU-SY-SOC`, `DERIVED` ([master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)) |
| Host | `HPC-CENTRAL`, virtualised HPC partition with HSM-backed TLS identity; paired with `ECU-SY-SEC` (IdsM/correlator) and `ECU-SY-PKI` (certificate lifecycle) |
| SoC class | HPC partition plus HSM *(illustrative selection: dual high-performance HPC SoC + safety MCU + gateway MCU from catalogue)* |
| OS / middleware | AUTOSAR AP POSIX OS, `ara::com` (SOME/IP + SOME/IP-SD), `IdsR` reporting, StbM/gPTP timebase, Dem/DCM bridge, OpenSSL-equivalent HSM-backed TLS 1.3 |
| Ingress | QSEv from `ECU-SY-SEC`/IdsM over SOME/IP with E2E CRC/counter/DataID, SecOC freshness SEV 44/45, firewall reject SEVs, `ECU-SY-VHM` security summaries, gPTP sync status |
| Egress | Certificate-pinned TLS 1.3 mTLS to OEM SIEM; DoIP ISO 13400-2:2025 (UDP discovery 13400, TCP 13400 unsecured, TLS 3496 optional) routed through `ECU-SY-DCM` for authorised read-only incident export |
| Diagnostics | UDS ISO 14229-1:2026 `0x10`, `0x22` (read-only upload queue/status DID), `0x19` DTC, `0x29` Authentication (APCE/ACR) preferred with `0x27` SecurityAccess fallback; `0x2E`/`0x2F` denied with NRC `0x33`/`0x34` |
| Safety / security | SEC, ISO/SAE 21434:2021, UN R155 [2025/5] `7.2.2.4` and Annex 5 threats 21.1/18.3; release gating by `ECU-SY-BOOT` measured boot |
| Timing / storage | QSEv maximum *(sourced recommendation: 16 kByte per QSEv)*, IDS Event Frame `8 bytes`; queue retention *(illustrative: >= 7 days offline store-and-forward, bounded 16 MByte partition)*; QSEv ingestion-to-enqueue *(illustrative: <= 100 ms p99)*; upload retry backoff *(illustrative: 5 s to 300 s)* |
| Power / environmental | Base HPC partition share *(illustrative: 2-4 W of the 25-45 W `HPC-CENTRAL` envelope, peak 65 W)*; UN R10 EMC, ISO 16750 / LV 124; ambient *(illustrative: -20 to +65 degC)*; sleep contribution *(assumption: < 1.0 W for HPC host)* |

### 1.4 Variant Applicability

| Variant | `ECU-SY-SOC` scope | Upload / retention policy | Trace |
|---|---|---|---|
| `VAR-CEV-001` | Included, full QSEv aggregation and SIEM upload | Certificate-pinned mTLS, bounded store-and-forward *(illustrative queue sizing)* | D8 Section 8; UN R155 `7.2.2.4` |
| `VAR-PSUV-001` | Included, full IDS/SIEM plus predictive-security health summary | Full QSEv set with extended context data *(assumption)* | D8 Section 8 |
| `VAR-CVAN-001` | Fleet security logging *(assumption: reduced IDS ruleset and upload cadence)* | Same mTLS and tamper-evident queue semantics; reduced QSEv volume | D8 Section 8; UN R155 market applicability |

### 1.5 Plane Separation and Working Context

```mermaid
flowchart LR
  SEC["ECU-SY-SEC IdsM and firewall sensors"] --> QSEV["SWC-SOC-QSEV IdsR qualification and deduplication"]
  SECOC["SecOC SEV 44 and 45 freshness alerts"] --> QSEV
  VHM["ECU-SY-VHM security summary"] --> QSEV
  STB["StbM and gPTP timebase"] --> QSEV
  QSEV --> PRIV["SWC-SOC-PRIV consent and privacy redaction"]
  PRIV --> QUEUE["Authenticated bounded store-and-forward queue"]
  PKI["ECU-SY-PKI certificate and revocation status"] --> UPL["SWC-SOC-UPLINK mTLS uploader"]
  QUEUE --> UPL
  UPL --> SIEM["OEM SOC and SIEM over TLS 1.3 mTLS"]
  UPL --> HLTH["SWC-SOC-HEALTH link and certificate health"]
  HLTH --> DEM["ECU-SY-DEM DTC and health status"]
  HLTH --> VHM2["ECU-SY-VHM degradation index"]
  DCM["ECU-SY-DCM read-only diagnostic export"] --> PRIV
  SAFE["ECU-SY-SAFE safety supervisor"] --> ACT["Actuator safe state"]
  UPL -. "FFI barrier ISO 26262-9 Clause 7 no actuator or OTA path" .-> SAFE
```

Diagram 1 traces `REQ-SOC-SAFE-001`, `REQ-SOC-SEC-001` and the D8 plane-separation invariant.

---
