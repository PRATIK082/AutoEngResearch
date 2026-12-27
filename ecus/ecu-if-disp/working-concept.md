# ECU-IF-DISP Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-disp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-disp.md).

## 1. ECU working concept, placement gates, host and envelope

### 1.1 Working concept

`ECU-IF-DISP` is the GPU-composited display surface manager on `HPC-COCKPIT`, with an independent safety-island direct-panel fallback that bypasses QM guests:

1. `SWC-IF-DISP-COMP` composes safety and QM surfaces (cluster tell-tales, AR cues, navigation, media) with a Wayland-style compositor *(assumption)* on a budgeted GPU partition, enforcing ISO 15008 legibility and ISO 15005 dialogue priority [R1][R2].
2. `SWC-IF-DISP-LIVE` supervises frame liveness, E2E surface freshness, GMSL2 link state and black-screen detection; on timeout it requests the safety island to drive a direct fail-safe panel pattern and an acoustic warning through `ECU-IF-AUD` [R4][R5].
3. `SWC-IF-DISP-PRIO` arbitrates `surface_prio` between `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-CDC` and QM IVI, ensuring an ADAS take-over cue or regulatory tell-tale pre-empts media and rear-seat content [R2][R6].

Three invariants govern all design decisions:

- **QM guests never own the safety plane:** cockpit QM guests may submit surfaces only behind the compositor priority gate; the direct-panel fallback path is owned by the safety island and bypasses the GPU compositor entirely [R4].
- **Legibility is verifiable:** text size, contrast, luminance and glare behaviour of safety-relevant tell-tales follow ISO 15008:2017, with dialogue priority per ISO 15005:2017 and NHTSA visual-manual glance guidance *(assumption applied to HMI acceptance)* [R1][R2][R7].
- **No frozen safety information:** stale `tell-tale_req` / `ar_overlay` frames with failed CRC, counter or deadline are suppressed and replaced by a defined safe pattern rather than held indefinitely *(assumption)* [R4].

### 1.2 Placement gate evaluation (G1-G5)

| Gate | Question | Decision for `ECU-IF-DISP` | Rationale |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms / fail-safe actuator loop? | **Not triggered** *(assumption)* | ASIL-B *(illustrative)* composition guard with safety-island fallback; no direct actuator loop |
| `G2` | Regional I/O, local bus, high channel count, local power switching? | **Not active** *(assumption)* | Display panels connect through `HPC-COCKPIT` GMSL2 / eDP links, not `ZCU-FL`/`RR` regional I/O |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign, central orchestration? | **Active — primary** | Multi-domain surface fusion, OTA/UCM software management and `ara::com` service orchestration [R4][R6] |
| `G4` | Safety redundancy or variant portability with independent power/clock? | **Active — primary** | Independent safety island, direct-panel fallback channel and GMSL2 link supervision provide fail-safe presentation [R4] |
| `G5` | Certified legacy black-box algorithm retained? | **Not triggered** *(assumption)* | No certified legacy black-box graphics algorithm is carried over |

**Active gate set:** `G3 + G4` — consistent with D5 domain §6 (18/18 D5 IDs) and the canonical catalogue entry.

### 1.3 Host, SoC class, stack and power/thermal envelope

| Attribute | Allocation | Source / marker |
|---|---|---|
| Physical host | `HPC-COCKPIT` GPU partition + safety island + direct-panel fallback path | Catalogue + D5 §6 (2026-12-26) |
| SoC class *(illustrative selection)* | Cockpit SoC with GPU partition, hardware compositor/overlay planes, hypervisor with IOMPU, independent ASIL-B safety island, GMSL2 serializer/deserializer | D5 §6 `GPU partition / hypervisor`; part selection *(assumption)* |
| Software stack | AUTOSAR Adaptive `ara::com` / `ara::diag` on service tier; Wayland-style compositor *(assumption)* in isolated GPU partition; CP-like safety-island loop for frame liveness *(assumption)* | [R4][R6] + *(assumption)* |
| External protocols | SOME/IP + SOME/IP-SD, GMSL2 display links, CAN FD E2E tell-tale bridge, UDS ISO 14229-1:2026 over DoIP / OBD, SOVD | D5 `IF-IF-003`; [R6][R8] |
| Nominal supply / power | 12 V nominal LV bus *(illustrative)*; GPU + panel backlight 25 W typical / 45 W peak *(illustrative)* | *(illustrative)* |
| Boot / frame budget | Cluster safety surface ready within 2 s *(illustrative)* from KL30; glass-to-command touch response < 50 ms *(illustrative)* under concurrent media/navigation load | D5 `PERF-IF-005` + *(illustrative)* |
| Thermal / EMC | GPU junction limit 105 degC *(illustrative)*; backlight derate above 85 degC *(illustrative)*; UN R10 EMC and ISO 16750 / LV 124 transients | *(illustrative)* + D5 `ENV-IF-001` |

### 1.4 Variant applicability

| Variant | Display topology | Safety fallback | Notes |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | Single centre display + compact cluster surface *(assumption)* | Direct tell-tale pattern on cluster island | ISO 15008 sunlit contrast verification [R1] |
| `VAR-PSUV-001` (premium SUV) | Centre + cluster + HUD + optional passenger display *(assumption)* | Direct panel + acoustic warning [R2] | Rear-seat surfaces strictly lowest priority |
| `VAR-CVAN-001` (commercial van) | Centre + simplified cluster *(assumption)* | Direct tell-tale pattern [R1][R2] | Fleet HMI coding under authenticated `0x2E` |

### 1.5 Overall ECU block architecture (Diagram 1 — `flowchart`)

Traces `SYS2-DISP-001`, `HWE-DISP-001`, `SAF-DISP-001`..`003`.

```mermaid
flowchart LR
  subgraph HPC["HPC-COCKPIT"]
    COMP["SWC-IF-DISP-COMP"]
    LIVE["SWC-IF-DISP-LIVE"]
    PRIO["SWC-IF-DISP-PRIO"]
    ISL["Independent safety island and direct panel"]
    GPU["GPU partition and overlay planes"]
    HL["Hardware compositor and GMSL2 TX"]
  end
  subgraph SRC["Surface producers"]
    CDC["ECU-IF-CDC vehicle state proxy"]
    IC["ECU-IF-IC tell-tales"]
    HUD["ECU-IF-HUD AR overlay"]
    ADAS["HPC-ADAS mrm_state"]
    QM["ECU-IF-ICU and ECU-IF-NAV QM surfaces"]
  end
  subgraph OUT["Presentation and support"]
    PAN["Centre and cluster panels"]
    ECL["ECU-IF-ECL fault lamp"]
    AUD["ECU-IF-AUD acoustic warning"]
    DEM["ECU-SY-DEM and ECU-SY-OTA"]
  end
  CDC --> PRIO
  IC --> PRIO
  HUD --> PRIO
  ADAS --> PRIO
  QM --> PRIO
  PRIO --> COMP
  COMP --> GPU
  GPU --> HL
  HL -- "GMSL2" --> PAN
  LIVE --> ISL
  ISL -- "Direct fail-safe panel path" --> PAN
  LIVE --> AUD
  LIVE --> DEM
  ECL --> PRIO
  DEM <--> COMP
```

---
