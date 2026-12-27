# ECU-IF-MFM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-mfm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-mfm.md).

## 1. ECU working concept, placement gates, host and envelope

### 1.1 Working concept

`ECU-IF-MFM` is the QM media-session and audio-focus arbiter on `HPC-COCKPIT`, ensuring that safety announcements and regulatory chimes always pre-empt cabin entertainment:

1. `SWC-IF-MFM-FOCUS` owns the `audio_focus_token` and `duck_req` arbitration across `ECU-IF-AUD`, `ECU-IF-ICU`, `ECU-IF-RSE`, `ECU-IF-VR`, `ECU-IF-WIFI` projection and `ECU-IF-CDC` warning requests, following ISO 15005 dialogue priority [R1].
2. `SWC-IF-MFM-SESSION` tracks active media sources (radio, streaming, navigation prompts, rear entertainment, phone projection), grants or revokes session ownership atomically and refuses focus starvation or stale-token replay *(assumption)* [R2].
3. `SWC-IF-MFM-ROUTE` maps zone-routed audio streams onto the A2B single-main daisy-chain via `ECU-IF-AUD`, reroutes chimes around a broken daisy-chain segment, and enforces that rear-seat or guest content can never pre-empt driver warning audio [R3][R4].

Three invariants govern all design decisions:

- **Safety announcement dominance:** `tell-tale_req`, ADAS take-over, eCall and emergency vehicle warnings preempt all QM media with ducking, never the reverse [R1][R5].
- **No guest authority:** projection clients and rear-seat guests request focus only through the Automotive API Gateway VSS/VISS allowlist; no guest holds a direct `audio_focus_token` grant [R2][R6].
- **A2B topology honesty:** audio distribution is a single-main multi-subordinate daisy-chain with deterministic TDMA, not a ring; segment-break recovery is explicitly defined with `ECU-IF-AUD` [R3].

### 1.2 Placement gate evaluation (G1-G5)

| Gate | Question | Decision for `ECU-IF-MFM` | Rationale |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms / fail-safe actuator loop? | **Not triggered** *(assumption)* | QM focus/media arbitration; ASIL-B warning audio is owned by `ECU-IF-AUD` / safety island |
| `G2` | Regional I/O, local bus, high channel count, local power switching? | **Not active** *(assumption)* | A2B main node is `ECU-IF-AUD`; `ECU-IF-MFM` is a cockpit partition |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign, central orchestration? | **Active — primary** | Multi-source focus fusion, VSS/VISS authorisation, OTA/UCM orchestration [R2][R6] |
| `G4` | Safety redundancy or variant portability with independent power/clock? | **Not triggered** *(assumption)* | No independent safety redundancy; fail-safe chime reroute is delegated to `ECU-IF-AUD` |
| `G5` | Certified legacy black-box algorithm retained? | **Not triggered** *(assumption)* | No certified legacy media-focus black box is carried over |

**Active gate set:** `G3` — consistent with D5 domain §6 (18/18 D5 IDs) and the canonical catalogue entry.

### 1.3 Host, SoC class, stack and power/thermal envelope

| Attribute | Allocation | Source / marker |
|---|---|---|
| Physical host | `HPC-COCKPIT` cockpit SoC QM audio/media partition | Catalogue + D5 §6 (2026-12-26) |
| SoC class *(illustrative selection)* | Cockpit SoC CPU partition with audio DSP interface, hypervisor-isolated from ASIL-B cluster/HUD safety partition | D5 §6 `Cockpit SoC partition`; part selection *(assumption)* |
| Software stack | AUTOSAR Adaptive `ara::com` (SOME/IP + SOME/IP-SD) and DDS intra-partition transport, Automotive API Gateway VSS/VISS client, `ara::diag` *(assumption)* | [R2][R7] + *(assumption)* |
| External protocols | SOME/IP + SOME/IP-SD, DDS, A2B control via `ECU-IF-AUD`, UDS ISO 14229-1:2026 over DoIP / OBD, SOVD | D5 §5.10; [R3][R7][R8] |
| Nominal supply / power | 12 V nominal LV bus *(illustrative)*; QM partition 4 W typical / 8 W peak *(illustrative)* | *(illustrative)* |
| Focus response budget | `duck_req` issuance within 50 ms *(illustrative)* of safety announcement request | D5 `PERF-IF-005` context + *(illustrative)* |
| Thermal / EMC | SoC junction limit 105 degC *(illustrative)*; UN R10 EMC and ISO 16750 / LV 124 transients | *(illustrative)* + D5 `ENV-IF-001` |

### 1.4 Variant applicability

| Variant | Media sources | Zone routing | Notes |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | Radio + single streaming + nav prompt *(assumption)* | Driver + front passenger *(assumption)* | Reduced A2B node count [R3] |
| `VAR-PSUV-001` (premium SUV) | Multi-stream + rear entertainment + projection *(assumption)* | 3-zone + ANC ducking interface | Full focus matrix with guest VSS/VISS allowlist |
| `VAR-CVAN-001` (commercial van) | Fleet audio + nav + SOS chime *(assumption)* | Driver + cabin *(assumption)* | Rear entertainment inhibited for fleet policy |

### 1.5 Overall ECU block architecture (Diagram 1 — `flowchart`)

Traces `SYS2-MFM-001`, `HWE-MFM-001`, `SEC-MFM-001`..`003`.

```mermaid
flowchart LR
  subgraph COCKPIT["HPC-COCKPIT QM partition"]
    FOCUS["SWC-IF-MFM-FOCUS"]
    SESS["SWC-IF-MFM-SESSION"]
    ROUTE["SWC-IF-MFM-ROUTE"]
  end
  subgraph SRC["Focus requesters"]
    CDC["ECU-IF-CDC warning request"]
    ADAS["HPC-ADAS take-over and mrm_state"]
    ECL["ECU-IF-ECL emergency audio"]
    ICU["ECU-IF-ICU IVI apps"]
    RSE["ECU-IF-RSE rear media"]
    VR["ECU-IF-VR and ECU-IF-WIFI projection"]
    NAV["ECU-IF-NAV turn prompt"]
  end
  subgraph OUT["Audio transport and policy"]
    AUD["ECU-IF-AUD A2B main and chime reroute"]
    AMP["ECU-IF-AMP and ECU-IF-ANC"]
    GW["Automotive API Gateway VSS VISS"]
    SEC["ECU-SY-SEC and ECU-SY-SOC"]
    DEM["ECU-SY-DEM and ECU-SY-OTA"]
  end
  CDC --> FOCUS
  ADAS --> FOCUS
  ECL --> FOCUS
  ICU --> SESS
  RSE --> SESS
  VR --> SESS
  NAV --> SESS
  SESS --> FOCUS
  FOCUS --> ROUTE
  ROUTE --> AUD
  AUD --> AMP
  GW <--> SESS
  FOCUS --> SEC
  FOCUS --> DEM
  DEM <--> SESS
```

---
