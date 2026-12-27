# ECU-IF-DISP ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-disp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-disp.md).

# ECU-IF-DISP — Display & Graphics Compositor vECU Deep V-Model Dossier

**Status:** Active derivation (2026-12-26)  
**Branch:** `research/complete-ecu-vcycle-and-architecture`  
**Canonical ID:** `ECU-IF-DISP` — Display / Graphics Compositor vECU — [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`DERIVED`, `HPC-COCKPIT`, `GPU partition / hypervisor`, `Wayland/QNX, SOME/IP`, `ASIL-B`, `HPC`)  
**Level coverage:** `DOM`, `SYS.1`, `HAZ`, `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3`, `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`  
**Baseline:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [D5 domain specification](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [G1-G5 gate definitions](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)  
**Toolchain contract (plain-code references; local-only paths deliberately not linked):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.  
**Input provenance:** `DERIVED` (canonical catalogue) + D5 `USER-31..39` context + web-verified primary standards `accessed 2026-12-26` (see `## References`).

---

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

## 2. Use-case catalogue (`UC-DISP-*`)

| Use case ID | Actor / trigger | Primary canonical ID | Supporting IDs | Observable outcome | Trace to requirements |
|---|---|---|---|---|---|
| `UC-DISP-001` | KL30 cold start and direct-panel self-test | `ECU-IF-DISP` | `ECU-IF-CDC`, `ECU-SY-DEM` | Safety island self-test precedes QM surface composition; cluster boots within budget | `FR-DISP-001`, `PERF-DISP-001` |
| `UC-DISP-002` | ADAS take-over request or MRM state | `ECU-IF-DISP` | `HPC-ADAS`, `ECU-IF-CDC`, `ECU-IF-IC`, `ECU-IF-MFM` | `ar_overlay` / `tell-tale_req` promoted to top `surface_prio`, media suppressed, ISO 15008 / 15005 presentation | `FR-DISP-002`, `SAF-DISP-001`, `IF-DISP-001` |
| `UC-DISP-003` | Compositor hang, frozen frame or GMSL2 link cut | `ECU-IF-DISP` | `ECU-SY-DEM`, `ECU-IF-AUD` | `SWC-IF-DISP-LIVE` triggers direct fail-safe panel pattern and acoustic warning within FTTI | `FR-DISP-003`, `SAF-DISP-002`, `PERF-DISP-002` |
| `UC-DISP-004` | Sunlit / night legibility and glance verification | `ECU-IF-DISP` | `ECU-IF-IC`, `ECU-IF-HUD` | Tell-tale contrast, character size and luminance meet ISO 15008, priority meets ISO 15005 | `FR-DISP-004`, `ENV-DISP-003` |
| `UC-DISP-005` | Authenticated OTA of compositor or safety-island firmware | `ECU-IF-DISP` | `ECU-SY-UCM`, `ECU-SY-OTA` | Signed A/B staging only in `PARK`, RXSWIN per approval, rollback on failed measured boot | `SEC-DISP-003`, `DIAG-DISP-003` |
| `UC-DISP-006` | Workshop DFC readout or display self-test over OBD/DoIP | `ECU-IF-DISP` | `ECU-NW-DIAG`, `ECU-SY-DEM` | `0x29` Authentication, `0x31` direct-panel self-test, `0x19` snapshot and RXSWIN DID read | `DIAG-DISP-001`, `DIAG-DISP-003` |

---

## 3. Mandatory requirement catalogue (all 8 types, 30 rows)

All engineering numbers not quoted from a cited primary standard are marked *(illustrative)* or *(assumption)*. Reference tags `[R1]`–`[R10]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

### 3.1 Functional requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `FR-DISP-001` | On KL30 wake, the safety island shall complete direct-panel self-test before `SWC-IF-DISP-COMP` composites QM surfaces | `UC-DISP-001`; D5 §5.9 | STP boot-order trace and self-test fault injection | `ECU-IF-DISP` |
| `FR-DISP-002` | On E2E-valid `ar_overlay`, `mrm_state` or `tell-tale_req`, `SWC-IF-DISP-PRIO` shall promote the safety surface above all QM surfaces within the presentation deadline | `UC-DISP-002`; [R2] | STP priority contention matrix | `ECU-IF-DISP`, `ECU-IF-IC` |
| `FR-DISP-003` | On compositor hang, frozen frame or GMSL2 link break, the safety island shall drive a direct fail-safe panel pattern and request an acoustic warning | `UC-DISP-003`; D5 `SAF-IF-003` | STP compositor-hang and link-cut injection | `ECU-IF-DISP`, `ECU-IF-AUD` |
| `FR-DISP-004` | Safety tell-tales and AR cues shall be presented with ISO 15008 legible character size, contrast and luminance, and ISO 15005 dialogue priority [R1][R2] | `UC-DISP-004`; [R1][R2] | STP sunlight/night optical bench and priority audit | `ECU-IF-DISP`, `ECU-IF-IC`, `ECU-IF-HUD` |

### 3.2 Performance / timing requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `PERF-DISP-001` | Cluster safety surface shall be visible within 2 s *(illustrative)* from KL30 stable power; glass-to-command touch response < 50 ms *(illustrative)* under concurrent media/navigation load | D5 `PERF-IF-005`; *(illustrative)* | STP load-swept boot and touch-to-photon measurement | `ECU-IF-DISP` |
| `PERF-DISP-002` | Frame-liveness detection and direct fail-safe panel assertion shall complete within 200 ms *(illustrative)* of compositor stall or link cut *(assumption FTTI pending OEM HARA)* | D5 `SAF-IF-003`; *(illustrative / assumption)* | STP stall-injection timing bench | `ECU-IF-DISP`, `ECU-IF-AUD` |
| `PERF-DISP-003` | Safety surface promotion after valid `ar_overlay` shall complete within 100 ms *(illustrative)* | *(illustrative)* | STP AR cue latency measurement | `ECU-IF-DISP`, `ECU-IF-HUD` |

### 3.3 Safety requirements (ISO 26262 / SOTIF)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SAF-DISP-001` | Safety Goal `SG-D5-HMI-001` *(illustrative ASIL-B)*: loss of QM compositor shall not remove regulatory tell-tales or warning cues; direct safety-island path remains available | `HAZ-DISP-001`; [R4] ISO 26262-6:2018; D5 `SAF-IF-003` | STP QM guest hang + GPU reset with tell-tale verification | `ECU-IF-DISP`, `ECU-IF-IC`, `ECU-IF-HUD` |
| `SAF-DISP-002` | `surface_prio`, `frame_live`, `gmsl2_link_state`, `tell-tale_req` and `ar_overlay` shall carry CRC, rolling counter and deadline supervision; invalid frames shall trigger direct fail-safe pattern *(assumption)* | D5 `IF-IF-003`; *(illustrative)* | STP E2E corruption and counter-freeze injection | `ECU-IF-DISP` |
| `SAF-DISP-003` | Freedom from interference shall be demonstrated between QM cockpit guests and the ASIL-B *(illustrative)* composition guard / safety island via IOMPU, CPU/GPU budgets and TSN queue allocation | [R4] ISO 26262-6:2018; [R5] ISO 26262-9:2018 | STP saturation + DFA evidence review | `ECU-IF-DISP`, `HPC-COCKPIT` |
| `SAF-DISP-004` | ISO 21448:2022 SOTIF: unintended surface occlusion or misleading frozen AR cue shall be mitigated by liveness checks and safe-pattern fallback *(assumption)* | [R9] ISO 21448:2022 | STP occlusion / stale-AR scenario matrix | `ECU-IF-DISP`, `ECU-IF-HUD` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SEC-DISP-001` | QM guests shall submit surfaces only through the compositor priority gate and Automotive API Gateway authorisation; no guest may write directly to safety-island frame buffers | UN R155 [R10]; [R6] | STP unauthorised buffer write and surface spoof | `ECU-IF-DISP`, `ECU-SY-SEC` |
| `SEC-DISP-002` | Diagnostic writes and direct-panel self-test routines shall require `0x29` Authentication (distinct from legacy `0x27` SecurityAccess), with gPTP-stamped security events on bypass attempts | [R8] ISO 14229-1:2026; [R10] | ITP unauthenticated `0x2E` / `0x31` rejection | `ECU-IF-DISP`, `ECU-SY-SOC` |
| `SEC-DISP-003` | Compositor and safety-island software shall be UCM-authenticated A/B with rollback and per-approval RXSWIN readable via OBD UDS DID per UN R156 01-series `7.1.1.3`, `7.1.4`, `7.2.1.2` and Annex 1 | [R6][R8][R10] | STP interrupted update + OBD RXSWIN read | `ECU-IF-DISP`, `ECU-SY-OTA` |

### 3.5 Diagnostics requirements (UDS / DoIP / SOVD / DTC)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `DIAG-DISP-001` | The unit shall expose UDS ISO 14229-1:2026 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85` over DoIP / OBD plus SOVD on the AP service tier | [R6][R8]; D5 `DIAG-IF-001` | ITP service matrix | `ECU-IF-DISP`, `ECU-NW-DIAG` |
| `DIAG-DISP-002` | DTC memory shall store occurrence/ageing counters and gPTP-stamped snapshots of `frame_live`, `gmsl2_link_state`, `surface_prio` and `gpu_temp` *(illustrative snapshot set)* | D5 `DIAG-IF-003`; *(illustrative)* | STP DFC injection and freeze-frame readback | `ECU-IF-DISP`, `ECU-SY-DEM` |
| `DIAG-DISP-003` | Representative DTCs shall include `B1291`, `B1342`, `U0100`, `U2101` *(illustrative OEM assignments)*; DID `F190` VIN, `F195` software version and per-approval RXSWIN DID shall be readable via OBD / DoIP | D5 `DIAG-IF-003`; UN R156 01 series [R10] | STP DTC / RXSWIN DID readout | `ECU-IF-DISP`, `ECU-SY-DEM` |
| `DIAG-DISP-004` | Routine Control `0x31` (direct-panel fallback self-test, GMSL2 loopback) shall abort when a safety surface is active; `0x85` shall never mask ASIL-B or regulatory tell-tale DFCs | [R4][R8] + *(assumption)* | ITP routine-abort and masking test | `ECU-IF-DISP` |

### 3.6 Configuration / variant requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `VAR-DISP-001` | Variant coding shall select display topology (panel resolution, GMSL2 lane map, backlight curves, ISO 15008 daylight/night luminance profiles) per variant | [R1]; D5 `VAR-IF-001`-`003` | ATP variant optical and link-map audit | `ECU-IF-DISP` |
| `VAR-DISP-002` | Surface priority table and theme coding shall be written only under authenticated `0x2E` into dual-bank storage and bound to the per-approval RXSWIN register | [R8][R10] | STP unauthorised coding-write rejection | `ECU-IF-DISP`, `ECU-SY-OTA` |

### 3.7 Interface requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `IF-DISP-001` | Compositor-to-safety-island arbitration shall expose `surface_prio`, `frame_live` and `gmsl2_link_state` with an explicit direct-panel fallback channel bypassing QM guests | D5 `IF-IF-003`; *(illustrative)* | ITP fallback-channel isolation test | `ECU-IF-DISP`, `ECU-IF-IC` |
| `IF-DISP-002` | SOME/IP + SOME/IP-SD over `ara::com` shall carry `tell-tale_req`, `ar_overlay`, `mrm_state` and `hmi_theme` with E2E CRC/counter/deadline across the unidirectional `ECU-IF-CDC` bridge | D5 §5.10; [R6] | ITP E2E golden vectors and bridge test | `ECU-IF-DISP`, `ECU-IF-CDC` |
| `IF-DISP-003` | Panel transport shall use GMSL2 serial links with link-status and error-counter reporting to `SWC-IF-DISP-LIVE`; camera-monitor mirror replacement, if enabled, shall satisfy ISO 16505 | D5 §5.10; [R3] | STP link-cut and ISO 16505 applicability check | `ECU-IF-DISP`, `ECU-IF-IC` |
| `IF-DISP-004` | `ecall_fault_lamp` from `ECU-IF-ECL` shall be treated as a top-priority regulatory surface with ISO 15008 legibility | [R1][R2] | STP fault-lamp presentation test | `ECU-IF-DISP`, `ECU-IF-ECL` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `ENV-DISP-001` | `HPC-COCKPIT` display electronics shall meet UN R10 EMC and ISO 16750 / LV 124 load-dump and transient immunity | D5 `ENV-IF-001`; [R10] | STP EMC chamber and load-dump bench | `ECU-IF-DISP` |
| `ENV-DISP-002` | GPU junction limit 105 degC *(illustrative)* and backlight derate above 85 degC *(illustrative)* shall not suppress safety tell-tales or the direct fail-safe pattern | *(illustrative)* | STP thermal chamber with active tell-tale | `ECU-IF-DISP` |
| `ENV-DISP-003` | ISO 15008 luminance, contrast and glare requirements shall be verified under sunlight and night conditions; NHTSA visual-manual glance guidance informs interaction timing *(assumption)* | [R1][R7] | STP optical bench and glance audit | `ECU-IF-DISP` |
| `ENV-DISP-004` | During low-voltage crank dips, cluster safety surfaces and direct fallback shall be retained while QM rear-seat and ambient display features are shed first | D5 `SAF-IF-005`; *(assumption order)* | STP crank-dip and shed-order bench | `ECU-IF-DISP`, `ECU-EN-PWR` |

---

## 4. V-Model chain and paired ATP / STP / ITP / UTP

### 4.1 Derivation chain (`DOM` -> `SWE.4`) with hazard level

| Level | Level-chain ID | Work product / design statement | Trace to canonical IDs | Verification gate | Paired test artifact |
|---|---|---|---|---|---|
| `DOM` | `CH-DISP-IF-001` | Domain intent: ISO 15008 legible, ISO 15005 prioritised presentation with direct safety-island fail-safe path independent of QM guests | `ECU-IF-DISP`, `ECU-IF-IC`, `ECU-IF-HUD` | `**Status**: Approved` DOM review | `ATP-DISP-001` |
| `SYS.1` | `SYS1-DISP-001` | Safety Goal `SG-D5-HMI-001` *(illustrative ASIL-B)*, tell-tale availability and no-black-screen obligation [R1][R2][R4] | `ECU-IF-DISP`, `ECU-IF-CDC`, `ECU-IF-IC` | `**Status**: Approved` SYS.1 review + HARA | `ATP-DISP-002` |
| `HAZ` | `HAZ-DISP-001` | Hazard: frozen frame, black screen or occluded warning cue delaying driver reaction; *(illustrative ASIL-B, FTTI 200 ms assumption)*; SOTIF stale-AR analysis [R9] | `ECU-IF-DISP` | `**Status**: Approved` HARA / SOTIF review | `ATP-DISP-002`, `STP-DISP-002` |
| `SYS.2` | `SYS2-DISP-001` | TSR/FTTI allocation, `G3 + G4` split, direct-panel fallback channel, E2E surface inputs, GPU/IOMPU budgets | `ECU-IF-DISP`, `ECU-IF-CDC`, `ECU-SY-SEC` | `**Status**: Approved` SYS.2 review + TARA | `STP-DISP-001` |
| `HWE` | `HWE-DISP-001` | Cockpit SoC GPU partition, hypervisor/IOMPU, independent safety island, GMSL2 links, backlight and panel power branches | `ECU-IF-DISP` | `**Status**: Approved` HWE review | `STP-DISP-002` |
| `SWE.1` | `SWE1-DISP-001` | SSR: `surface_prio` arbitration, `frame_live` / `gmsl2_link_state` supervision, ISO 15008 / 15005 presentation constraints, UDS authorisation | `ECU-IF-DISP`, `ECU-SY-DEM` | `**Status**: Approved` SWE.1 review | `STP-DISP-003` |
| `SWE.2` | `SWE2-DISP-001` | Three SWC partitions (`SWC-IF-DISP-COMP`, `SWC-IF-DISP-LIVE`, `SWC-IF-DISP-PRIO`), `ara::com` surface ports, safety-island shared-memory contract | `ECU-IF-DISP` (SWCs in §5) | `**Status**: Approved` SWE.2 review | `ITP-DISP-001` |
| `SWE.3` | `SWE3-DISP-001` | Module design: priority arbiter state machine, frame-liveness monitor with CRC/counter/deadline, direct-panel fallback trigger, UDS gate | `ECU-IF-DISP` | `**Status**: Approved` SWE.3 review | `UTP-DISP-001` |
| `SWE.4` | `SWE4-DISP-001` | Code-level constructs: static surface table, single-return bounded liveness check, no dynamic allocation, MISRA C:2025 / CERT C | `ECU-IF-DISP` | `**Status**: Approved` SWE.4 review + static analysis | `UTP-DISP-002` |

**`Implements` directives:** `SWE1-DISP-001` **Implements** `SYS2-DISP-001`, `SAF-DISP-001`..`004`, `FR-DISP-001`..`004`; `SWE2-DISP-001` **Implements** `SWE1-DISP-001`; `SWE3-DISP-001` **Implements** `SWE2-DISP-001` and `HAZ-DISP-001`; `SWE4-DISP-001` **Implements** `SWE3-DISP-001`. `**Status**: Approved` on every level gate above.

### 4.2 Paired ATP / STP / ITP / UTP specification

| Artifact ID | Paired development level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-DISP-001` | `DOM` | Validate ISO 15008 / ISO 15005 presentation charter and variant display topology against `UC-DISP-001`-`006` | CEV/PSUV/CVAN surface maps; legibility criteria [R1][R2] | `**Status**: Approved` |
| `ATP-DISP-002` | `SYS.1` / `HAZ` | Validate `SG-D5-HMI-001`, black-screen/frozen-frame hazard and SOTIF stale-AR coverage [R4][R9] | Hazard matrix; glance and occlusion review | `**Status**: Approved` |
| `STP-DISP-001` | `SYS.2` | Validate `G3 + G4` split, FFI budgets, direct-panel channel and shed order | QM saturation + tell-tale check; crank dip; bridge latency | `**Status**: Approved` |
| `STP-DISP-002` | `HWE` | Validate GPU/IOMPU isolation, safety-island clock/power independence and GMSL2 link fault response | GPU reset; link cut; thermal chamber; EMC [R10] | `**Status**: Approved` |
| `STP-DISP-003` | `SWE.1` | Validate SSR: priority arbitration, liveness thresholds, ISO 15008 luminance profile, UCM rollback | E2E corruption; sunlight/night optical bench; interrupted A/B update | `**Status**: Approved` |
| `ITP-DISP-001` | `SWE.2` | Validate SWC integration over `ara::com`, unidirectional bridge, safety-island fallback and DoIP/SOVD | SOME/IP-SD rogue offer; priority contention; `0x29` gate | `**Status**: Approved` |
| `UTP-DISP-001` | `SWE.3` | Validate priority arbiter, liveness monitor, fallback trigger and UDS session gate | Counter wrap; deadline expiry; `0x85` masking | `**Status**: Approved` |
| `UTP-DISP-002` | `SWE.4` | Validate defensive C liveness function, static bounds and return codes | Bit-flip, null pointer, short frame; MISRA/CERT clean report | `**Status**: Approved` |

### 4.3 Traceability discipline and domain-SWC reconciliation

Spec Kit supplies `spec.md`, `plan.md` and `tasks.md` scaffolding; `spec-kit-v-model` v0.7.2 supplies the `REQ` -> `ATP` -> `SYS` -> `STP` -> `HAZ` -> `ARCH` -> `ITP` -> `MOD` -> `UTP` chain with bidirectional traceability and `**Status**: Approved` gates. Local-only toolchain directories are referenced as plain code only. D5 domain §6 names three SWCs for `ECU-IF-DISP`; this dossier preserves those exact IDs:

| D5 SWC | Dossier responsibility | Refinement |
|---|---|---|
| `SWC-IF-DISP-COMP` | GPU partition surface composition and ISO 15008 / 15005 presentation | Owns render budgets and QM guest isolation |
| `SWC-IF-DISP-LIVE` | Frame liveness, E2E checks, GMSL2 link supervision and direct fallback trigger | Owns `frame_live`, `gmsl2_link_state` and acoustic warning request |
| `SWC-IF-DISP-PRIO` | `surface_prio` arbitration and safe-state demotion | Owns safety-over-QM promotion and frozen-frame suppression |

### 4.4 Overall ECU operational state machine (Diagram 2 — `stateDiagram-v2`)

Traces `SYS2-DISP-001`, `SWE1-DISP-001` and `FR-DISP-001`..`004`.

```mermaid
stateDiagram-v2
  state "Island_SelfTest" as P0
  state "Composite_Active" as P1
  state "Safety_Promoted" as P2
  state "Direct_FailSafe" as P3
  state "Link_Degraded" as P4
  state "OTA_Staging" as P5
  state "Diagnostic_Session" as P6
  [*] --> P0: "KL30 stable"
  P0 --> P1: "Direct panel self-test OK"
  P0 --> P3: "Self-test failed"
  P1 --> P2: "Valid ar_overlay or tell-tale_req"
  P2 --> P1: "Warning cleared and frames fresh"
  P1 --> P4: "GMSL2 error or frame stall"
  P2 --> P4: "GMSL2 error or frame stall"
  P4 --> P3: "Liveness deadline expired"
  P4 --> P1: "Link and frames recovered"
  P3 --> P1: "Recovery verified by island"
  P1 --> P5: "Signed package in PARK"
  P5 --> P1: "Validation or rollback OK"
  P5 --> P3: "Rollback to safe fallback"
  P1 --> P6: "UDS session with 0x29"
  P6 --> P1: "Session closed"
  P6 --> P3: "Self-test fault latched"
```

---

## 5. Per-SWC design

### 5.1 `SWC-IF-DISP-COMP` — Surface Compositor & Legibility Guard

**Responsibility:** Composite safety and QM surfaces on the budgeted GPU partition, enforce ISO 15008 legibility parameters and ISO 15005 priority, and isolate QM guest buffers via IOMPU. AUTOSAR **Adaptive (AP)** ASIL-B *(illustrative)* composition guard on `HPC-COCKPIT`. Traces `FR-DISP-001`, `FR-DISP-004`, `SEC-DISP-001`, `ENV-DISP-003`.

#### 5.1.1 Block architecture (Diagram 3 — `flowchart`)

```mermaid
flowchart TD
  PRIO["surface_prio from SWC-IF-DISP-PRIO"] --> LAY["Layer and overlay allocator"]
  QM["ECU-IF-ICU and ECU-IF-NAV guest buffers"] --> IOMPU["IOMPU and buffer access gate"]
  IOMPU --> LAY
  STYLE["ISO 15008 font contrast luminance profile"] --> REND["GPU render and hardware compositor"]
  LAY --> REND
  REND --> GMSL["GMSL2 TX and panels"]
  LIVE["frame_live from SWC-IF-DISP-LIVE"] --> REND
  REND -- "Render timeout or stall" --> FS["Fail-safe: request direct panel pattern"]
  FS --> ISL["Safety island direct path"]
```

#### 5.1.2 Decision flowchart — composition admission and fail-safe branch (Diagram 4 — `flowchart`)

Traces `SEC-DISP-001`, `FR-DISP-004`, `IF-DISP-001`.

```mermaid
flowchart TD
  START["Surface submission"] --> AUTH["Guest buffer authorised by IOMPU"]
  AUTH -- "No" --> FS["Fail-safe: discard surface and emit IdsM event"]
  AUTH -- "Yes" --> PRIO["surface_prio evaluated"]
  PRIO -- "QM below safety" --> DEFER["Defer QM layer during safety window"]
  PRIO -- "Safety surface" --> LEG["ISO 15008 contrast luminance size profile"]
  LEG -- "Out of profile" --> CLAMP["Fail-safe: apply safe profile or reject layer"]
  LEG -- "Within profile" --> REND["Render within GPU budget"]
  REND --> LIVE["frame_live confirmed"]
  LIVE -- "No" --> DIRECT["Fail-safe: safety island direct panel"]
  LIVE -- "Yes" --> OUT["Present on GMSL2"]
  FS --> END["End"]
  DEFER --> OUT
  CLAMP --> OUT
  DIRECT --> END
  OUT --> END
```

#### 5.1.3 Interaction sequence — safety promotion and QM suppression (Diagram 5 — `sequenceDiagram`)

Traces `UC-DISP-002`, `IF-DISP-001`, `IF-DISP-002`.

```mermaid
sequenceDiagram
  participant ADAS as "HPC-ADAS"
  participant CDC as "ECU-IF-CDC"
  participant PRIO as "SWC-IF-DISP-PRIO"
  participant COMP as "SWC-IF-DISP-COMP"
  participant LIVE as "SWC-IF-DISP-LIVE"
  participant PAN as "Panels via GMSL2"
  ADAS->>CDC: "ar_overlay and mrm_state with E2E"
  CDC->>PRIO: "Forward through unidirectional bridge"
  PRIO->>COMP: "Promote safety surface_prio and defer QM"
  COMP->>COMP: "Apply ISO 15008 profile and composite"
  COMP->>PAN: "Present safety surface"
  LIVE->>PAN: "Monitor frame_live and GMSL2 link state"
  Note over COMP,PAN: "On stall the safety island bypasses the compositor"
```

#### 5.1.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-DISP-COMP`, ASIL-B *(illustrative)* composition guard, `HPC-COCKPIT` GPU partition | D5 §6 + *(assumption)* |
| Inputs | `surface_prio`, E2E `tell-tale_req` / `ar_overlay` / `mrm_state`, `hmi_theme`, QM guest buffers, ISO 15008 luminance profile | [R1][R2][R6] |
| Outputs | Composited frame stream, `frame_live` heartbeat, Dem events, IdsM bypass events | D5 §6 signal set |
| Scheduling | 60 fps *(illustrative)* composition budget, 16.7 ms frame slot *(illustrative)*; touch-to-photon < 50 ms *(illustrative)* | *(illustrative)* |
| Calibration | ISO 15008 daylight/night luminance profiles, font/contrast table [R1], GPU/WCET budget, IOMPU region map | [R1] + *(illustrative)* |
| Failure modes / DTC | Panel / link fault `B1291` *(illustrative)*; render stall or internal fault `B1342` *(illustrative)*; lost `veh_speed` / `tell-tale_req` `U0100` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x19` / `0x22` `surface_prio` / `frame_live` DID; `0x2E` priority-table write requires `0x29` Authentication | [R8] |

### 5.2 `SWC-IF-DISP-LIVE` — Frame Liveness & Direct Fail-Safe Supervisor

**Responsibility:** Verify E2E freshness of composited frames and GMSL2 link health; on timeout drive the safety-island direct fail-safe panel pattern and request an acoustic warning. AUTOSAR **Classic-like safety-island (CP)** ASIL-B *(illustrative)* on `HPC-COCKPIT`. Traces `FR-DISP-003`, `SAF-DISP-001`..`003`, `PERF-DISP-002`, `IF-DISP-001`.

#### 5.2.1 Block architecture (Diagram 6 — `flowchart`)

```mermaid
flowchart TD
  FR["Compositor frame done interrupt"] --> E2E["CRC and rolling counter check"]
  CLK["Independent island timer"] --> DEAD["Deadline monitor"]
  E2E --> LIVE["frame_live evaluator"]
  DEAD --> LIVE
  GMSL["GMSL2 link status and error counters"] --> LIVE
  LIVE --> SAFE["Direct fail-safe pattern generator"]
  SAFE --> PAN["Panel direct path"]
  SAFE --> AUD["Acoustic warning request to ECU-IF-AUD"]
  LIVE --> DEM["Dem DFC and gPTP snapshot"]
```

#### 5.2.2 Decision flowchart — liveness check and fail-safe branch (Diagram 7 — `flowchart`)

Traces `SAF-DISP-002`, `PERF-DISP-002`; the code-level realisation is given in §5.2.5.

```mermaid
flowchart TD
  START["Frame liveness sample"] --> NULL["Status available"]
  NULL -- "No" --> FS["Fail-safe: assert direct pattern and acoustic warning"]
  NULL -- "Yes" --> AGE["age_ms within deadline"]
  AGE -- "No" --> FS
  AGE -- "Yes" --> CTR["Rolling counter matches expected"]
  CTR -- "No" --> FS
  CTR -- "Yes" --> CRC["E2E CRC valid and link healthy"]
  CRC -- "No" --> FS
  CRC -- "Yes" --> LIVE_OK["frame_live = true and clear fallback"]
  FS --> DFC["Latch DFC B1291 or B1342"]
  LIVE_OK --> END["End"]
  DFC --> END
```

#### 5.2.3 Interaction sequence — compositor hang to direct panel (Diagram 8 — `sequenceDiagram`)

Traces `UC-DISP-003`, `SAF-DISP-001`, `DIAG-DISP-002`.

```mermaid
sequenceDiagram
  participant COMP as "SWC-IF-DISP-COMP"
  participant LIVE as "SWC-IF-DISP-LIVE"
  participant ISL as "Safety island"
  participant PAN as "Panels"
  participant AUD as "ECU-IF-AUD"
  participant DEM as "ECU-SY-DEM"
  COMP-->>LIVE: "Frame done with CRC and rolling counter"
  Note over COMP,LIVE: "Compositor stalls and frames stop"
  LIVE->>LIVE: "Deadline expires within FTTI"
  LIVE->>ISL: "Assert direct-panel fallback request"
  ISL->>PAN: "Drive direct fail-safe tell-tale pattern"
  ISL->>AUD: "Request acoustic warning"
  LIVE->>DEM: "Latch DFC with gPTP snapshot of frame_live"
```

#### 5.2.4 State machine — liveness supervisor states (Diagram 9 — `stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Monitor_Active" as L0
  state "Frame_Stall_Pending" as L1
  state "Direct_FailSafe_On" as L2
  state "Recovery_Check" as L3
  [*] --> L0: "Island self-test OK"
  L0 --> L1: "Deadline or CRC failure"
  L0 --> L2: "GMSL2 link cut"
  L1 --> L2: "FTTI expired"
  L1 --> L0: "Valid frame recovered before FTTI"
  L2 --> L3: "Compositor and link healthy"
  L3 --> L0: "Recovery verified over 10 frames"
  L3 --> L2: "Relapse"
```

#### 5.2.5 SWE.4 code-level design (MISRA C:2025 / CERT C oriented, *illustrative CRC*)

`SWE4-DISP-001` **Implements** `SWE3-DISP-001`; `**Status**: Approved` static-analysis gate.

```c
#include <stdint.h>
#include <stdbool.h>

#define DISP_LIVE_DEADLINE_MS 100u
#define DISP_COUNTER_MASK     0x0Fu

typedef struct {
    uint32_t frame_id;
    uint8_t  rolling_counter;
    uint8_t  crc8;
    uint16_t age_ms;
} DispFrameStatus;

/* Single-return, bounded, no dynamic allocation; CRC polynomial is illustrative. */
bool DispLive_IsFrameValid(const DispFrameStatus *status, uint8_t expected_counter)
{
    bool valid = false;
    uint8_t calc_crc;

    if (status != NULL) {
        calc_crc = (uint8_t)((status->frame_id ^ expected_counter) & 0xFFu);
        if ((status->age_ms <= DISP_LIVE_DEADLINE_MS) &&
            ((status->rolling_counter & DISP_COUNTER_MASK) ==
             (expected_counter & DISP_COUNTER_MASK)) &&
            (status->crc8 == calc_crc)) {
            valid = true;
        }
    }
    return valid;
}
```

#### 5.2.6 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | Safety-island CP-like loop, ASIL-B *(illustrative)*, independent clock/power from GPU partition | D5 §6 + *(assumption)* |
| Inputs | Compositor frame-done interrupt, E2E CRC/counter, independent island timer, `gmsl2_link_state` | D5 `IF-IF-003` |
| Outputs | `frame_live`, direct-panel pattern command, acoustic-warning request, DFC + gPTP snapshot | D5 §6 signal set |
| Scheduling | 10 ms island supervision loop *(illustrative)*; 200 ms *(illustrative)* FTTI pending OEM HARA | *(illustrative / assumption)* |
| Calibration | Deadline 100 ms *(illustrative)*, CRC-8 polynomial *(illustrative)*, recovery confirmation 10 frames *(illustrative)* | *(illustrative)* |
| Failure modes / DTC | Direct-panel fault `B1291` *(illustrative)*; island internal fault `B1342` *(illustrative)*; lost compositor heartbeat `U0100` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x19` DFC with `frame_live` snapshot; `0x31` direct-panel self-test requires `0x29` and aborts during active safety surface | [R8] + *(assumption)* |

### 5.3 `SWC-IF-DISP-PRIO` — Surface Priority Arbiter

**Responsibility:** Evaluate `surface_prio` across ADAS take-over cues, regulatory tell-tales, eCall fault lamp and QM media/navigation, suppress stale E2E frames, and command demotion of QM layers. AUTOSAR **Adaptive (AP)** ASIL-B *(illustrative)* on `HPC-COCKPIT`. Traces `FR-DISP-002`, `SAF-DISP-002`, `IF-DISP-004`, `SEC-DISP-001`.

#### 5.3.1 Block architecture (Diagram 10 — `flowchart`)

```mermaid
flowchart TD
  TEL["ECU-IF-IC tell-tale_req"] --> E2E["E2E CRC counter deadline gate"]
  AR["HPC-ADAS ar_overlay and mrm_state"] --> E2E
  ECL["ECU-IF-ECL ecall_fault_lamp"] --> E2E
  QM["ECU-IF-ICU and ECU-IF-RSE media"] --> TBL["Static priority table"]
  E2E --> TBL
  TBL --> ARB["Priority arbiter and pre-emption"]
  ARB --> COMP["surface_prio to SWC-IF-DISP-COMP"]
  ARB --> MFM["duck_req to ECU-IF-MFM"]
  E2E -- "Invalid frame" --> SUP["Fail-safe: suppress stale surface and request fallback"]
  SUP --> COMP
```

#### 5.3.2 Decision flowchart — priority arbitration and fail-safe branch (Diagram 11 — `flowchart`)

Traces `FR-DISP-002`, `IF-DISP-004`, `SAF-DISP-002`.

```mermaid
flowchart TD
  START["Surface priority request"] --> E2E["CRC counter deadline valid"]
  E2E -- "No" --> FS["Fail-safe: suppress stale surface and assert safe pattern"]
  E2E -- "Yes" --> REG["Regulatory or ADAS safety surface"]
  REG -- "Yes" --> TOP["Promote to top layer and duck media"]
  REG -- "No" --> AUTH["QM guest policy authorised"]
  AUTH -- "No" --> DENY["Fail-safe: discard QM surface and log event"]
  AUTH -- "Yes" --> LOWER["Compose below active safety layers"]
  TOP --> END["End"]
  LOWER --> END
  FS --> END
  DENY --> END
```

#### 5.3.3 Interaction sequence — eCall fault lamp pre-emption (Diagram 12 — `sequenceDiagram`)

Traces `UC-DISP-003`, `IF-DISP-004`, `FR-DISP-002`.

```mermaid
sequenceDiagram
  participant ECL as "ECU-IF-ECL"
  participant PRIO as "SWC-IF-DISP-PRIO"
  participant MFM as "ECU-IF-MFM"
  participant COMP as "SWC-IF-DISP-COMP"
  participant DEM as "ECU-SY-DEM"
  ECL->>PRIO: "ecall_fault_lamp with E2E"
  PRIO->>PRIO: "Verify CRC counter deadline"
  PRIO->>MFM: "Request media suppression for warning"
  PRIO->>COMP: "Promote eCall fault lamp to top priority"
  COMP-->>PRIO: "Presentation acknowledged"
  PRIO->>DEM: "Record priority arbitration trace"
```

#### 5.3.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-DISP-PRIO`, ASIL-B *(illustrative)*, `HPC-COCKPIT` | D5 §6 + *(assumption)* |
| Inputs | E2E `tell-tale_req`, `ar_overlay`, `mrm_state`, `ecall_fault_lamp`, `hmi_theme`, QM media surface list | D5 §5.10 + [R1][R2] |
| Outputs | `surface_prio`, `duck_req` to `ECU-IF-MFM`, Dem events | D5 §6 signal set |
| Scheduling | 10 ms arbitration task *(illustrative)*; event-triggered safety pre-emption | *(illustrative)* |
| Calibration | Static priority order: eCall/regulatory > ADAS MRM > cluster > nav > QM media > rear-seat *(assumption)* | [R2] + *(assumption)* |
| Failure modes / DTC | Stale priority frame `U0100` *(illustrative)*; arbitration fault `B1342` *(illustrative)*; panel path fault `B1291` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` `surface_prio` DID; `0x2E` priority-table write requires `0x29` Authentication (`0x27` distinct legacy service [R8]) | [R8] + *(assumption)* |

### 5.4 Shared diagnostic and DTC/UDS matrix

| Service / DTC | Pairing SWC | Gate / interlock | Source / marker |
|---|---|---|---|
| `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`, `0x86` | `SWC-IF-DISP-LIVE` (server) with `COMP` / `PRIO` providers | `0x29` before `0x2E` / `0x31` / `0x14`; `0x31` aborts while safety surface active; `0x85` never masks ASIL-B DFCs | [R6][R8] |
| `B1291` Display panel, backlight, GMSL2 or direct fail-safe path fault | `LIVE` / `COMP` | Visual/acoustic fail-safe assertion | *(illustrative OEM assignment)* |
| `B1342` ECU internal / compositor or island fault | All three SWCs | Dem immediate latch and safe state | *(illustrative OEM assignment)* |
| `U0100` Lost communication with `ECU-IF-CDC` / `ECU-CH-ESC` | `PRIO` / `LIVE` | E2E deadline timeout; hold last valid tell-tale or safe pattern | *(illustrative OEM assignment)* |
| `U2101` Software / variant display-map incompatible | `COMP` | Coding mismatch or RXSWIN register divergence | *(illustrative OEM assignment)* |
| `U3000` Control module internal / guest surface policy violation | `COMP` / `PRIO` | Security-event log to `ECU-SY-SOC` | *(illustrative OEM assignment)* |

**ISO 15118 / RXSWIN OBD note:** [ISO 15118-20:2022 + Amd 1:2026](https://www.iso.org/standard/77845.html) governs EV charging communication and does **not** apply to display composition; RXSWIN is a separate UN R156 01-series obligation exposed via UDS `0x22` DID on the OBD/DoIP interface [R10].

---

## 6. Open calibration ledger

1. OEM HARA/TARA sign-off on ASIL-B composition guard versus safety-island allocation, measured FTTI and frame-liveness deadline *(illustrative today)* [R4][R9].
2. Hypervisor partition budget (CPU, GPU, RAM, IOMPU, TSN queues) and dependent-failure analysis per ISO 26262 Part 6 Annex D/E and Part 9 Clause 7 [R4][R5].
3. ISO 15008 legibility and luminance verification under sunlight/night plus ISO 15005 dialogue-priority compliance and ISO 16505 camera-monitor applicability if mirror replacement is enabled [R1][R2][R3].
4. Measured boot time, glass-to-command latency and compositor frame-liveness budget under worst-case GPU/CPU contention.
5. GMSL2 lane topology, link-cut fault isolation and direct fail-safe panel pattern definition across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`.
6. NHTSA visual-manual glance acceptance criteria mapped to surface transition timing *(assumption)* [R7].
7. Diagnostic DID/RID numeric allocation, DTC OEM encoding and per-approval RXSWIN register / OBD DID read path [R8][R10].
8. Shed order and cranking dip thresholds with `ECU-EN-PWR` retaining cluster safety surfaces and direct fallback last.

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| ISO 15008:2017 and ISO 15005:2017 supply in-vehicle visual legibility (character size, contrast, luminance) and dialogue-management priority acceptance criteria; ISO 16505:2019 + Amd 1:2021 applies to camera-monitor systems | [R1][R2][R3] (accessed 2026-12-26) | Standards define acceptance methods rather than a fixed numerical frame-liveness deadline or ASIL; 100 ms / 200 ms budgets are *(illustrative / assumption)* |
| Type-1 hypervisor consolidation of QM IVI with an ASIL-B cluster/HUD safety partition and safety-island fallback reflects production practice | [R4][R5] (accessed 2026-12-26) | Exact partition layout, ASIL allocation and FFI evidence remain *(illustrative)* pending OEM HARA and silicon-specific qualification |
| GMSL2 serial links carry panel video with link-status/error reporting suitable for liveness supervision | [GMSL2 channel specification](https://www.analog.com/media/en/technical-documentation/user-guides/gmsl2-channel-specification-user-guide.pdf) (accessed 2026-12-26) | Exact lane count, cable length and direct-panel fallback electrical topology are OEM-specific |
| ISO 14229-1:2026 Edition 4 retains `0x29` Authentication alongside `0x27` SecurityAccess; UN R156 01 series (in force 2026-06-04) requires dedicated per-approval RXSWIN readable at least via OBD | [R8][R10] (accessed 2026-12-26) | DID/RID numbers and DTC codes are *(illustrative OEM assignments)* |
| ISO 21448:2022 SOTIF and NHTSA visual-manual distraction guidance inform stale-AR and glance acceptance | [R7][R9] (accessed 2026-12-26) | Neither fixes a compositor FTTI; glance thresholds require OEM HMI validation |
| `G3 + G4` placement and three-SWC refinement match the canonical catalogue and D5 domain derivation | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D5 domain](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | Power, thermal, latency and QM/FFI budgets are *(illustrative / assumption)* pending OEM measurement |

---

## References

1. `[R1]` ISO, [ISO 15008:2017 — Road vehicles, ergonomic aspects of transport information and control systems, specifications and test procedures for in-vehicle visual presentation](https://www.iso.org/standard/62784.html?browse=tc) — accessed 2026-12-26.
2. `[R2]` ISO, [ISO 15005:2017 — Dialogue management principles and compliance procedures](https://www.iso.org/standard/69238.html?browse=tc) — accessed 2026-12-26.
3. `[R3]` ISO, [ISO 16505:2019 — Camera-monitor systems](https://www.iso.org/standard/72000.html), [ISO 16505:2019/Amd 1:2021](https://www.iso.org/standard/79475.html) — accessed 2026-12-26.
4. `[R4]` ISO, [ISO 26262-6:2018 — Software level (product development at the software level)](https://www.iso.org/standard/68388.html) — accessed 2026-12-26.
5. `[R5]` ISO, [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1, Clause 7)](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. `[R6]` AUTOSAR, [AP R24-11 Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), [Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [Automotive API Gateway](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf) — accessed 2026-12-26.
7. `[R7]` NHTSA, [Visual-Manual Driver Distraction Guidelines for In-Vehicle Electronic Devices](https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices) — accessed 2026-12-26.
8. `[R8]` ISO, [ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (Edition 4)](https://www.iso.org/standard/87962.html) — accessed 2026-12-26.
9. `[R9]` ISO, [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/77490.html), [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and [Amd 1:2026](https://www.iso.org/standard/87920.html) (charging scope note only) — accessed 2026-12-26.
10. `[R10]` UNECE, [UN Regulation No. 156 01 series — WP.29-2025-142 (RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1 OBD readability)](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [UN Regulation No. 155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) — accessed 2026-12-26.

