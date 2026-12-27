# ECU-IF-MFM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-mfm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-mfm.md).

# ECU-IF-MFM — Media & Audio-Focus Flow Manager Deep V-Model Dossier

**Status:** Active derivation (2026-12-26)  
**Branch:** `research/complete-ecu-vcycle-and-architecture`  
**Canonical ID:** `ECU-IF-MFM` — Media & Flow Manager vECU — [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`DERIVED`, `HPC-COCKPIT`, `Cockpit SoC partition`, `SOME/IP, DDS`, `QM`, `HPC`)  
**Level coverage:** `DOM`, `SYS.1`, `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3`, `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`  
**Baseline:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [D5 domain specification](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [G1-G5 gate definitions](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)  
**Toolchain contract (plain-code references; local-only paths deliberately not linked):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.  
**Input provenance:** `DERIVED` (canonical catalogue) + D5 `USER-31..39` context + web-verified primary standards `accessed 2026-12-26` (see `## References`).

---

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

## 2. Use-case catalogue (`UC-MFM-*`)

| Use case ID | Actor / trigger | Primary canonical ID | Supporting IDs | Observable outcome | Trace to requirements |
|---|---|---|---|---|---|
| `UC-MFM-001` | KL30 wake and media-source registration | `ECU-IF-MFM` | `ECU-IF-CDC`, `ECU-SY-DEM` | Media-session table initialised, `audio_focus_token` assigned to no QM source until policy loaded | `FR-MFM-001`, `PERF-MFM-001` |
| `UC-MFM-002` | ADAS take-over or cluster warning chime during streaming | `ECU-IF-MFM` | `HPC-ADAS`, `ECU-IF-AUD`, `ECU-IF-DISP` | `duck_req` issued within budget, media ducked/suppressed, ISO 15005 priority respected | `FR-MFM-002`, `SAF-MFM-001`, `IF-MFM-001` |
| `UC-MFM-003` | Rear-seat or Wi-Fi projection client requests audio focus | `ECU-IF-MFM` | `ECU-IF-RSE`, `ECU-IF-WIFI`, `ECU-NW-CGW` | Request brokered through VSS/VISS allowlist; guest cannot steal driver safety focus | `FR-MFM-003`, `SEC-MFM-002`, `IF-MFM-002` |
| `UC-MFM-004` | A2B daisy-chain segment break during chime playback | `ECU-IF-MFM` | `ECU-IF-AUD`, `ECU-IF-AMP` | `SWC-IF-MFM-ROUTE` requests chime reroute around break and ANC mute on mic fault | `FR-MFM-004`, `SAF-MFM-002`, `DIAG-MFM-002` |
| `UC-MFM-005` | Two QM apps contend for the same focus token | `ECU-IF-MFM` | `ECU-IF-ICU`, `ECU-SY-DEM` | Deterministic tie-break by static priority, losing request denied with DFC trace *(assumption)* | `FR-MFM-003`, `SEC-MFM-003`, `PERF-MFM-002` |
| `UC-MFM-006` | Authenticated OTA of MFM partition and RXSWIN readout | `ECU-IF-MFM` | `ECU-SY-UCM`, `ECU-NW-DIAG` | Signed A/B staging in `PARK`, rollback on failed measured boot, RXSWIN via OBD DID | `SEC-MFM-004`, `DIAG-MFM-003` |

---

## 3. Mandatory requirement catalogue (all 8 types, 29 rows)

All engineering numbers not quoted from a cited primary standard are marked *(illustrative)* or *(assumption)*. Reference tags `[R1]`–`[R10]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

### 3.1 Functional requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `FR-MFM-001` | On KL30 wake, the unit shall initialise the media-session table and load the focus-policy table before accepting any QM media source | `UC-MFM-001`; [R1] | STP boot-order and policy-load fault test | `ECU-IF-MFM` |
| `FR-MFM-002` | On E2E-valid `tell-tale_req`, `ar_overlay`, `mrm_state` or eCall warning, the unit shall issue `duck_req` and suppress QM media with ISO 15005 priority | `UC-MFM-002`; [R1][R5] | STP focus-contention and ducking matrix | `ECU-IF-MFM`, `ECU-IF-AUD` |
| `FR-MFM-003` | The unit shall arbitrate concurrent QM focus requests deterministically and broker guest requests only through the Automotive API Gateway VSS/VISS allowlist | `UC-MFM-003`, `UC-MFM-005`; [R2] | ITP contention and guest allowlist test | `ECU-IF-MFM`, `ECU-NW-CGW` |
| `FR-MFM-004` | On A2B daisy-chain segment break or microphone fault reported by `ECU-IF-AUD`, the unit shall request chime reroute and ANC mute and latch a DFC | `UC-MFM-004`; D5 §5.10; [R3] | STP segment-cut and reroute bench | `ECU-IF-MFM`, `ECU-IF-AUD`, `ECU-IF-ANC` |

### 3.2 Performance / timing requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `PERF-MFM-001` | Focus policy load and media-session readiness shall complete within 1 s *(illustrative)* from KL30 stable power | `UC-MFM-001`; *(illustrative)* | STP boot timing trace | `ECU-IF-MFM` |
| `PERF-MFM-002` | `duck_req` issuance after a valid safety announcement shall complete within 50 ms *(illustrative)*; deterministic focus tie-break within 20 ms *(illustrative)* | D5 `PERF-IF-005` context; *(illustrative)* | STP load-swept ducking and contention bench | `ECU-IF-MFM`, `ECU-IF-AUD` |
| `PERF-MFM-003` | Security-event write to `ECU-SY-SOC` shall complete within 500 ms *(illustrative)* with gPTP timestamp | UN R155 continual monitoring [R6] | STP guest focus-theft event test | `ECU-IF-MFM`, `ECU-SY-SOC` |

### 3.3 Safety requirements (ISO 26262 / freedom from interference)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SAF-MFM-001` | QM media focus arbitration shall never delay or suppress ASIL-B tell-tale chimes or `ECU-IF-ECL` emergency audio; safety announcement path is independent of QM session ownership | D5 `SAF-IF-003`; [R9] ISO 26262-9:2018 FFI | STP QM saturation + active safety chime test | `ECU-IF-MFM`, `ECU-IF-AUD`, `ECU-IF-ECL` |
| `SAF-MFM-002` | `audio_focus_token`, `duck_req`, `media_session` and `a2b_link_state` shall carry CRC, counter and deadline supervision; invalid frames shall fail safe to media muted *(assumption)* | D5 `IF-IF-006`; *(illustrative)* | STP E2E corruption injection | `ECU-IF-MFM`, `ECU-IF-AUD` |
| `SAF-MFM-003` | ISO 21448:2022 SOTIF: focus-token starvation or stale token replay shall be mitigated by bounded session leases and atomic token transfer *(assumption)* | [R10] ISO 21448:2022 | UTP token replay and lease-expiry tests | `ECU-IF-MFM` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SEC-MFM-001` | Guest projection and rear-seat clients shall not receive a direct `audio_focus_token`; all guest requests pass VSS/VISS authorisation with token scoping | UN R155 [R6]; [R2] | STP guest token spoof and denial | `ECU-IF-MFM`, `ECU-NW-CGW` |
| `SEC-MFM-002` | Focus-policy writes and session-control diagnostics shall require `0x29` Authentication (distinct from legacy `0x27` SecurityAccess), with gPTP-stamped security events on unauthorised attempts | [R8] ISO 14229-1:2026; [R6] | ITP unauthenticated `0x2E` rejection | `ECU-IF-MFM`, `ECU-SY-SOC` |
| `SEC-MFM-003` | Focus starvation or conflicting-token injection shall generate IdsM events forwarded to `ECU-SY-SOC` | [R6][R7] | STP token-conflict injection + SOC correlation | `ECU-IF-MFM`, `ECU-SY-SOC` |
| `SEC-MFM-004` | MFM partition software shall be UCM-authenticated A/B with rollback and per-approval RXSWIN readable via OBD UDS DID per UN R156 01-series `7.1.1.3`, `7.1.4`, `7.2.1.2` and Annex 1 | [R2][R8][R6] | STP interrupted update + OBD RXSWIN read | `ECU-IF-MFM`, `ECU-SY-OTA` |

### 3.5 Diagnostics requirements (UDS / DoIP / SOVD / DTC)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `DIAG-MFM-001` | The unit shall expose UDS ISO 14229-1:2026 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85` over DoIP / OBD plus SOVD on the AP service tier | [R7][R8]; D5 `DIAG-IF-001` | ITP service matrix | `ECU-IF-MFM`, `ECU-NW-DIAG` |
| `DIAG-MFM-002` | DTC memory shall store occurrence/ageing counters and gPTP-stamped snapshots of `audio_focus_token`, `media_session`, `duck_req` and `a2b_link_state` *(illustrative snapshot set)* | D5 `DIAG-IF-003`; *(illustrative)* | STP DFC injection and snapshot readback | `ECU-IF-MFM`, `ECU-SY-DEM` |
| `DIAG-MFM-003` | Representative DTCs shall include `U0100`, `U2101`, `B1342`, `B2573` *(illustrative OEM assignments)*; DID `F190` VIN, `F195` software version and per-approval RXSWIN DID shall be readable via OBD / DoIP | D5 `DIAG-IF-003`; UN R156 01 series [R6] | STP DTC / RXSWIN DID readout | `ECU-IF-MFM`, `ECU-SY-DEM` |
| `DIAG-MFM-004` | Routine Control `0x31` (focus-matrix self-test, ducking loopback) shall require `0x29` Authentication and abort while a safety announcement is active; `0x85` shall never mask safety-audio DFCs | [R8][R1] + *(assumption)* | ITP routine-abort and masking test | `ECU-IF-MFM` |

### 3.6 Configuration / variant requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `VAR-MFM-001` | Variant coding shall select media-source set, zone routing map and static focus-priority table per D5 variant | [R1]; D5 `VAR-IF-001`-`003` | ATP variant focus-matrix audit | `ECU-IF-MFM` |
| `VAR-MFM-002` | Focus-policy coding shall be written only under authenticated `0x2E` into dual-bank storage and bound to the per-approval RXSWIN register | [R6][R8] | STP unauthorised coding-write rejection | `ECU-IF-MFM`, `ECU-SY-OTA` |

### 3.7 Interface requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `IF-MFM-001` | SOME/IP + SOME/IP-SD over `ara::com` shall carry `audio_focus_token`, `media_session` and `duck_req` with E2E CRC/counter/deadline to `ECU-IF-AUD`, `ECU-IF-ICU` and `ECU-IF-RSE` | D5 §6 signal set; [R7] | ITP E2E golden vectors | `ECU-IF-MFM`, `ECU-IF-AUD` |
| `IF-MFM-002` | Guest queries and focus requests shall use Automotive API Gateway VSS/VISS authorisation with scoped tokens; DDS intra-partition transport carries high-rate session state *(assumption)* | [R2][R7] | ITP VSS allowlist and DDS QoS check | `ECU-IF-MFM`, `ECU-NW-CGW` |
| `IF-MFM-003` | Audio transport to `ECU-IF-AUD` shall follow A2B single-main daisy-chain TDMA, 48 kHz main sync, < 50 µs transport and 16-bit control CRC, with chime reroute around a broken segment | [R3]; D5 §5.10 | STP A2B segment-break reroute test | `ECU-IF-MFM`, `ECU-IF-AUD` |
| `IF-MFM-004` | ISO 15005 dialogue priority shall govern focus order: emergency/eCall > ADAS MRM > cluster tell-tale > navigation prompt > driver media > rear/guest media *(assumption allocation)* | [R1] | STP dialogue-priority audit | `ECU-IF-MFM`, `ECU-IF-DISP` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `ENV-MFM-001` | `HPC-COCKPIT` partition hardware shall meet UN R10 EMC and ISO 16750 / LV 124 load-dump and transient immunity | D5 `ENV-IF-001`; [R4] | STP EMC chamber and transient bench | `ECU-IF-MFM` |
| `ENV-MFM-002` | UN R10 07-series para 3.1.8 RF statement and 20 MHz-6000 MHz immunity apply to the cockpit assembly's wireless interfaces; MFM software adds no RF transmitter | [R4] | STP EMC and RF statement audit | `ECU-IF-MFM`, `ECU-IF-WIFI` |
| `ENV-MFM-003` | SoC junction limit 105 degC *(illustrative)*; thermal derate shall not suppress safety chime ducking | *(illustrative)* | STP thermal chamber with active ducking | `ECU-IF-MFM` |
| `ENV-MFM-004` | During low-voltage crank dips, rear entertainment and streaming shall be shed before cluster safety surfaces, eCall and warning audio | D5 `SAF-IF-005`; *(assumption order)* | STP crank-dip and shed-order bench | `ECU-IF-MFM`, `ECU-EN-PWR` |

---

## 4. V-Model chain and paired ATP / STP / ITP / UTP

### 4.1 Derivation chain (`DOM` -> `SWE.4`)

| Level | Level-chain ID | Work product / design statement | Trace to canonical IDs | Verification gate | Paired test artifact |
|---|---|---|---|---|---|
| `DOM` | `CH-MFM-IF-001` | Domain intent: ISO 15005 audio-focus dominance, guest isolation from driver warning audio and deterministic media-session arbitration | `ECU-IF-MFM`, `ECU-IF-AUD`, `ECU-IF-ICU` | `**Status**: Approved` DOM review | `ATP-MFM-001` |
| `SYS.1` | `SYS1-MFM-001` | Vehicle-level security goal `SG-D5-AUD-001` *(illustrative SEC-P1)*, warning-audio availability and FFI constraint on ASIL-B chimes [R6][R9] | `ECU-IF-MFM`, `ECU-SY-SEC`, `ECU-IF-AUD` | `**Status**: Approved` SYS.1 review + TARA | `ATP-MFM-002` |
| `SYS.2` | `SYS2-MFM-001` | TSR allocation, `G3` `HPC-COCKPIT` partition, VSS/VISS guest boundary, A2B handoff and shed order | `ECU-IF-MFM`, `ECU-NW-CGW`, `ECU-IF-AUD` | `**Status**: Approved` SYS.2 review + TARA | `STP-MFM-001` |
| `HWE` | `HWE-MFM-001` | Cockpit SoC CPU partition, hypervisor isolation from safety partition, A2B main-node interface via `ECU-IF-AUD` | `ECU-IF-MFM` | `**Status**: Approved` HWE review | `STP-MFM-002` |
| `SWE.1` | `SWE1-MFM-001` | SSR: `audio_focus_token` arbitration, `duck_req` E2E, bounded session leases, VSS/VISS authorisation, UDS gate and Dem reporting | `ECU-IF-MFM`, `ECU-SY-DEM` | `**Status**: Approved` SWE.1 review | `STP-MFM-003` |
| `SWE.2` | `SWE2-MFM-001` | Three SWC partitions (`SWC-IF-MFM-FOCUS`, `SWC-IF-MFM-SESSION`, `SWC-IF-MFM-ROUTE`), `ara::com` / DDS ports, scheduling | `ECU-IF-MFM` (SWCs in §5) | `**Status**: Approved` SWE.2 review | `ITP-MFM-001` |
| `SWE.3` | `SWE3-MFM-001` | Module design: focus-priority state machine, session-lease lifecycle, A2B chime-reroute decision, UDS authentication gate | `ECU-IF-MFM` | `**Status**: Approved` SWE.3 review | `UTP-MFM-001` |
| `SWE.4` | `SWE4-MFM-001` | Code-level constructs: static priority table, atomic token transfer, bounded loops, single-return checks, MISRA C:2025 / CERT C | `ECU-IF-MFM` | `**Status**: Approved` SWE.4 review + static analysis | `UTP-MFM-002` |

**`Implements` directives:** `SWE1-MFM-001` **Implements** `SYS2-MFM-001`, `SAF-MFM-001`..`003`, `SEC-MFM-001`..`004`; `SWE2-MFM-001` **Implements** `SWE1-MFM-001`; `SWE3-MFM-001` **Implements** `SWE2-MFM-001`; `SWE4-MFM-001` **Implements** `SWE3-MFM-001`. `**Status**: Approved` on every level gate above.

### 4.2 Paired ATP / STP / ITP / UTP specification

| Artifact ID | Paired development level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-MFM-001` | `DOM` | Validate ISO 15005 focus charter and variant media/source maps against `UC-MFM-001`-`006` | CEV/PSUV/CVAN focus matrix; guest boundary check | `**Status**: Approved` |
| `ATP-MFM-002` | `SYS.1` | Validate `SG-D5-AUD-001`, TARA focus-theft threats and FFI constraint [R6][R9] | Focus starvation, guest token spoof, chime blocking | `**Status**: Approved` |
| `STP-MFM-001` | `SYS.2` | Validate `G3` split, VSS/VISS boundary, A2B handoff and shed order | E2E shed injection; guest bypass; saturation with active chime | `**Status**: Approved` |
| `STP-MFM-002` | `HWE` | Validate hypervisor isolation, cockpit EMC and partition resource budgets [R4][R9] | CPU/RAM saturation; EMC chamber; thermal chamber | `**Status**: Approved` |
| `STP-MFM-003` | `SWE.1` | Validate SSR: priority arbitration, bounded leases, `0x29` gate, UCM rollback | Priority inversion; stale token replay; interrupted A/B update | `**Status**: Approved` |
| `ITP-MFM-001` | `SWE.2` | Validate SWC integration over SOME/IP, DDS, VSS/VISS, A2B control and DoIP/SOVD | SOME/IP-SD rogue offer; VSS write denial; `0x29` gate | `**Status**: Approved` |
| `UTP-MFM-001` | `SWE.3` | Validate focus state machine, session lease expiry, chime-reroute decision and UDS gate | Counter wrap; lease timeout; `0x85` masking | `**Status**: Approved` |
| `UTP-MFM-002` | `SWE.4` | Validate defensive C token transfer and static bounds | Null pointer; out-of-range zone; MISRA/CERT clean report | `**Status**: Approved` |

### 4.3 Traceability discipline and domain-SWC reconciliation

Spec Kit supplies `spec.md`, `plan.md` and `tasks.md` scaffolding; `spec-kit-v-model` v0.7.2 supplies the `REQ` -> `ATP` -> `SYS` -> `STP` -> `HAZ` -> `ARCH` -> `ITP` -> `MOD` -> `UTP` chain with bidirectional traceability and `**Status**: Approved` gates. Local-only toolchain directories are referenced as plain code only. D5 domain §6 names three SWCs for `ECU-IF-MFM`; this dossier preserves those exact IDs:

| D5 SWC | Dossier responsibility | Refinement |
|---|---|---|
| `SWC-IF-MFM-FOCUS` | `audio_focus_token` and `duck_req` arbitration with ISO 15005 priority | Owns safety-over-QM dominance and IdsM events |
| `SWC-IF-MFM-SESSION` | Media-source session lifecycle, bounded leases and guest VSS/VISS broker | Owns `media_session` and token ownership |
| `SWC-IF-MFM-ROUTE` | Zone routing onto A2B, chime reroute on segment break and ANC ducking | Owns `a2b_link_state` handoff with `ECU-IF-AUD` |

### 4.4 Overall ECU operational state machine (Diagram 2 — `stateDiagram-v2`)

Traces `SYS2-MFM-001`, `SWE1-MFM-001` and `FR-MFM-001`..`004`.

```mermaid
stateDiagram-v2
  state "Policy_Loading" as F0
  state "Idle_No_Focus" as F1
  state "QM_Media_Active" as F2
  state "Safety_Duck_Active" as F3
  state "Route_Degraded" as F4
  state "OTA_Staging" as F5
  state "Diagnostic_Session" as F6
  [*] --> F0: "KL30 stable"
  F0 --> F1: "Policy loaded"
  F0 --> F4: "Policy load failed"
  F1 --> F2: "Authorised QM media session"
  F2 --> F1: "Session ended"
  F2 --> F3: "Safety announcement or duck_req"
  F1 --> F3: "Safety announcement"
  F3 --> F2: "Warning cleared and media resumed"
  F3 --> F1: "Warning cleared and no media"
  F2 --> F4: "A2B segment break"
  F3 --> F4: "A2B segment break"
  F4 --> F3: "Chime rerouted with safety active"
  F4 --> F1: "Link restored and media muted"
  F1 --> F5: "Signed package in PARK"
  F5 --> F1: "Validation or rollback OK"
  F5 --> F4: "Rollback to safe mute state"
  F1 --> F6: "UDS session with 0x29"
  F6 --> F1: "Session closed"
```

---

## 5. Per-SWC design

### 5.1 `SWC-IF-MFM-FOCUS` — Audio Focus & Ducking Arbiter

**Responsibility:** Evaluate safety and QM focus requests against the static ISO 15005 priority table, issue `audio_focus_token` and `duck_req` atomically, and report focus theft or starvation as IdsM events. AUTOSAR **Adaptive (AP)** QM on `HPC-COCKPIT`. Traces `FR-MFM-002`, `SAF-MFM-001`, `PERF-MFM-002`, `SEC-MFM-001`.

#### 5.1.1 Block architecture (Diagram 3 — `flowchart`)

```mermaid
flowchart TD
  SAF["E2E tell-tale_req ar_overlay mrm_state and eCall audio"] --> E2E["CRC counter deadline gate"]
  QM["ECU-IF-ICU RSE VR and NAV requests"] --> TBL["Static ISO 15005 priority table"]
  E2E --> TBL
  POL["Focus policy from ECU-SY-SEC"] --> TBL
  TBL --> ARB["Atomic focus token arbiter"]
  ARB --> TOKEN["audio_focus_token"]
  ARB --> DUCK["duck_req to ECU-IF-AUD"]
  ARB --> AUDIT["Focus trace and IdsM reporter"]
  AUDIT --> SEC["ECU-SY-SOC and ECU-SY-DEM"]
  E2E -- "Invalid safety frame" --> FS["Fail-safe: mute QM media and keep safety chime path"]
  FS --> DUCK
```

#### 5.1.2 Decision flowchart — focus arbitration and fail-safe branch (Diagram 4 — `flowchart`)

Traces `SAF-MFM-001`, `SEC-MFM-001`, `IF-MFM-004`.

```mermaid
flowchart TD
  START["Focus request received"] --> SAF["Safety or eCall announcement"]
  SAF -- "Yes" --> E2E["Safety request E2E valid"]
  E2E -- "No" --> FSMUTE["Fail-safe: mute QM media and hold last valid chime"]
  E2E -- "Yes" --> DUCK["Issue duck_req and revoke QM token"]
  SAF -- "No" --> AUTH["Request authorised via VSS VISS"]
  AUTH -- "No" --> DENY["Fail-safe: deny and emit IdsM event"]
  AUTH -- "Yes" --> PRIO["Higher priority than current holder"]
  PRIO -- "No" --> HOLD["Hold current focus"]
  PRIO -- "Yes" --> GRANT["Atomic token transfer with bounded lease"]
  DUCK --> END["End"]
  FSMUTE --> END
  DENY --> END
  HOLD --> END
  GRANT --> END
```

#### 5.1.3 Interaction sequence — ADAS take-over ducking (Diagram 5 — `sequenceDiagram`)

Traces `UC-MFM-002`, `IF-MFM-001`, `IF-MFM-004`.

```mermaid
sequenceDiagram
  participant ADAS as "HPC-ADAS"
  participant CDC as "ECU-IF-CDC"
  participant FOCUS as "SWC-IF-MFM-FOCUS"
  participant SESS as "SWC-IF-MFM-SESSION"
  participant AUD as "ECU-IF-AUD"
  participant DISP as "ECU-IF-DISP"
  ADAS->>CDC: "take_over_req with E2E"
  CDC->>FOCUS: "Safety announcement request"
  FOCUS->>FOCUS: "Verify E2E and ISO 15005 priority"
  FOCUS->>SESS: "Revoke QM audio_focus_token"
  SESS-->>FOCUS: "Token revoked"
  FOCUS->>AUD: "Issue duck_req and chime request"
  FOCUS->>DISP: "Confirm visual warning coordination"
  AUD-->>FOCUS: "Safety chime active over A2B"
```

#### 5.1.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-MFM-FOCUS`, QM, `HPC-COCKPIT` | D5 §6 + *(assumption)* |
| Inputs | E2E `tell-tale_req` / `ar_overlay` / `mrm_state` / eCall audio flag, QM focus requests, `audio_focus_token` state, VSS/VISS auth result | [R1][R2] |
| Outputs | `audio_focus_token`, `duck_req`, Dem/IdsM events | D5 §6 signal set |
| Scheduling | Event-driven arbitration with 50 ms *(illustrative)* ducking budget; 10 ms E2E supervision *(illustrative)* | *(illustrative)* |
| Calibration | Static ISO 15005 priority table [R1], token lease timeout *(illustrative 30 s)*, IdsM starvation threshold | [R1] + *(illustrative)* |
| Failure modes / DTC | Lost `tell-tale_req` / `power_mode` `U0100` *(illustrative)*; focus starvation or token conflict `U3000` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` `audio_focus_token` / `duck_req` DID; `0x2E` priority-table write requires `0x29` Authentication; `0x85` never masks safety-audio DFCs | [R8] |

### 5.2 `SWC-IF-MFM-SESSION` — Media Session & Guest Broker

**Responsibility:** Register and lease media sessions, enforce single-owner token semantics with bounded leases, and broker guest projection / rear-seat requests through Automotive API Gateway VSS/VISS. AUTOSAR **Adaptive (AP)** QM on `HPC-COCKPIT`. Traces `FR-MFM-001`, `FR-MFM-003`, `SEC-MFM-001`..`004`.

#### 5.2.1 Block architecture (Diagram 6 — `flowchart`)

```mermaid
flowchart TD
  ICU["ECU-IF-ICU apps"] --> REG["Session registration and lease table"]
  RSE["ECU-IF-RSE rear media"] --> REG
  VR["ECU-IF-VR and ECU-IF-WIFI projection"] --> GW["Automotive API Gateway VSS VISS"]
  GW --> AUTH["Scoped guest authorisation"]
  AUTH --> REG
  NAV["ECU-IF-NAV turn prompt"] --> REG
  FOCUS["audio_focus_token from SWC-IF-MFM-FOCUS"] --> ATOM["Atomic owner transfer"]
  REG --> ATOM
  ATOM --> PUB["media_session publisher"]
  ATOM -- "Lease expired or conflict" --> FS["Fail-safe: revoke token and mute QM stream"]
  FS --> DEM["Dem and IdsM reporter"]
```

#### 5.2.2 Decision flowchart — session admission and fail-safe branch (Diagram 7 — `flowchart`)

Traces `SEC-MFM-001`, `SAF-MFM-003`, `FR-MFM-003`.

```mermaid
flowchart TD
  START["Media session request"] --> GUEST["Guest or projection client"]
  GUEST -- "Yes" --> VSS["VSS VISS authorised with scoped token"]
  VSS -- "No" --> FS["Fail-safe: reject request and emit IdsM event"]
  GUEST -- "No" --> LEASE["Within bounded session lease"]
  VSS -- "Yes" --> LEASE
  LEASE -- "No" --> EXPIRE["Fail-safe: expire lease and revoke token"]
  LEASE -- "Yes" --> OWNER["Atomic token transfer from FOCUS"]
  OWNER --> CONFLICT["Conflicting owner detected"]
  CONFLICT -- "Yes" --> EXPIRE
  CONFLICT -- "No" --> ACTIVE["media_session active"]
  FS --> END["End"]
  EXPIRE --> END
  ACTIVE --> END
```

#### 5.2.3 Interaction sequence — guest focus request and denial (Diagram 8 — `sequenceDiagram`)

Traces `UC-MFM-003`, `UC-MFM-005`, `SEC-MFM-001`.

```mermaid
sequenceDiagram
  participant CLT as "Projection or rear-seat client"
  participant GW as "Automotive API Gateway"
  participant SESS as "SWC-IF-MFM-SESSION"
  participant FOCUS as "SWC-IF-MFM-FOCUS"
  participant SOC as "ECU-SY-SOC"
  CLT->>GW: "VSS VISS audio focus request"
  GW->>SESS: "Scoped authorisation context"
  SESS->>FOCUS: "Request token for QM zone"
  FOCUS-->>SESS: "Denied while driver warning active"
  SESS-->>GW: "Focus deferred"
  CLT->>SESS: "Direct spoofed token write"
  SESS-->>CLT: "Rejected with denial"
  SESS->>SOC: "gPTP-stamped focus-theft IdsM event"
```

#### 5.2.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-MFM-SESSION`, QM, `HPC-COCKPIT` | D5 §6 + *(assumption)* |
| Inputs | Media-source registration, VSS/VISS scoped auth, `audio_focus_token`, `power_mode` / `shed_level` | [R2][R7] |
| Outputs | `media_session`, lease/expiry events, IdsM events | D5 §6 signal set |
| Scheduling | Event-driven session transitions; 100 ms lease check *(illustrative)* | *(illustrative)* |
| Calibration | Session lease 30 s *(illustrative)*, max concurrent QM sessions *(illustrative 3)*, VSS permission map | *(illustrative)* + [R2] |
| Failure modes / DTC | Lease expiry or token conflict `U3000` *(illustrative)*; guest policy violation `U3000` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` `media_session` DID; `0x29` before `0x2E` session-policy writes (`0x27` distinct legacy service [R8]) | [R8] + *(assumption)* |

### 5.3 `SWC-IF-MFM-ROUTE` — Zone Routing & A2B Chime Reroute

**Responsibility:** Map audio zones onto the A2B single-main daisy-chain through `ECU-IF-AUD`, request chime reroute on segment break and ANC mute on microphone fault, and report `a2b_link_state`. AUTOSAR **Adaptive (AP)** QM on `HPC-COCKPIT`. Traces `FR-MFM-004`, `SAF-MFM-002`, `IF-MFM-003`, `DIAG-MFM-002`.

#### 5.3.1 Block architecture (Diagram 9 — `flowchart`)

```mermaid
flowchart TD
  FOCUS["audio_focus_token and duck_req"] --> ZONE["Zone and stream router"]
  SESS["media_session and zone list"] --> ZONE
  A2B["ECU-IF-AUD a2b_link_state and pod_fault_mask"] --> HEALTH["Segment health evaluator"]
  HEALTH --> ZONE
  ZONE --> AUD["ECU-IF-AUD A2B main daisy-chain"]
  AUD --> AMP["ECU-IF-AMP and ECU-IF-ANC"]
  HEALTH -- "Segment break" --> RER["Fail-safe: chime reroute and ANC mute request"]
  RER --> AUD
  RER --> DEM["Dem DFC B2573 and gPTP snapshot"]
```

#### 5.3.2 Decision flowchart — A2B routing and fail-safe branch (Diagram 10 — `flowchart`)

Traces `FR-MFM-004`, `IF-MFM-003`, `SAF-MFM-002`; reflects single-main daisy-chain topology [R3].

```mermaid
flowchart TD
  START["Zone audio route request"] --> E2E["audio_focus_token E2E valid"]
  E2E -- "No" --> FS["Fail-safe: mute QM stream and hold safety chime route"]
  E2E -- "Yes" --> LINK["a2b_link_state healthy"]
  LINK -- "No" --> RER["Fail-safe: request chime reroute and ANC mute"]
  LINK -- "Yes" --> ZONE["Map stream to A2B TDMA zone"]
  ZONE --> SAF["Safety chime present"]
  SAF -- "Yes" --> PRIO["Force chime to top A2B slot"]
  SAF -- "No" --> NORM["Route QM media within zone budget"]
  RER --> DEM["Latch DFC B2573"]
  FS --> END["End"]
  PRIO --> END
  NORM --> END
  DEM --> END
```

#### 5.3.3 Interaction sequence — segment-break chime reroute (Diagram 11 — `sequenceDiagram`)

Traces `UC-MFM-004`, `IF-MFM-003`, `DIAG-MFM-002`.

```mermaid
sequenceDiagram
  participant ROUTE as "SWC-IF-MFM-ROUTE"
  participant AUD as "ECU-IF-AUD"
  participant AMP as "ECU-IF-AMP"
  participant ANC as "ECU-IF-ANC"
  participant DEM as "ECU-SY-DEM"
  AUD->>ROUTE: "a2b_link_state = SEGMENT_BREAK with pod_fault_mask"
  ROUTE->>ROUTE: "Evaluate safety chime zone"
  ROUTE->>AUD: "Request chime reroute around broken segment"
  ROUTE->>ANC: "Request ANC mute on mic fault"
  AUD->>AMP: "Route chime to surviving daisy-chain branch"
  ROUTE->>DEM: "Latch DFC B2573 with gPTP snapshot"
  Note over ROUTE,AMP: "A2B is a single-main daisy-chain and not a ring"
```

#### 5.3.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-MFM-ROUTE`, QM, `HPC-COCKPIT` | D5 §6 + *(assumption)* |
| Inputs | `audio_focus_token`, `duck_req`, `media_session`, `a2b_link_state`, `pod_fault_mask` | [R3] + D5 §5.10 |
| Outputs | Zone route commands to `ECU-IF-AUD`, chime-reroute and ANC-mute requests, Dem events | D5 §6 signal set |
| Scheduling | 10 ms zone-route supervision *(illustrative)*; event-driven reroute on segment break | *(illustrative)* |
| Calibration | A2B TDMA slot map, 48 kHz main sync, < 50 µs transport, 16-bit control CRC [R3], zone priority weights | [R3] + *(assumption)* |
| Failure modes / DTC | A2B link or speaker path fault `B2573` *(illustrative)*; lost `audio_focus_token` `U0100` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x19` DFC + `a2b_link_state` snapshot; `0x31` ducking loopback requires `0x29` and aborts during safety announcement | [R8] + *(assumption)* |

### 5.4 Shared diagnostic and DTC/UDS matrix

| Service / DTC | Pairing SWC | Gate / interlock | Source / marker |
|---|---|---|---|
| `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`, `0x86` | `SWC-IF-MFM-ROUTE` (server) with `FOCUS` / `SESSION` providers | `0x29` before `0x2E` / `0x31` / `0x14`; `0x27` fallback *(assumption)*; `0x31` aborts during safety announcement; `0x85` never masks safety-audio DFCs | [R7][R8] |
| `U0100` Lost communication with `ECU-IF-AUD` / `ECU-IF-CDC` | `FOCUS` / `ROUTE` | E2E deadline timeout; QM media muted and safety chime retained | *(illustrative OEM assignment)* |
| `U2101` Software / variant focus-map incompatible | `SESSION` / `ROUTE` | Coding mismatch or RXSWIN register divergence | *(illustrative OEM assignment)* |
| `B1342` ECU internal fault | All three SWCs | Dem immediate latch and safe mute state | *(illustrative OEM assignment)* |
| `B2573` Speaker / A2B route fault | `ROUTE` | Chime reroute around broken segment | *(illustrative OEM assignment)* |
| `U3000` Focus starvation or token policy violation | `FOCUS` / `SESSION` | Security-event log to `ECU-SY-SOC` | *(illustrative OEM assignment)* |

**ISO 15118 / RXSWIN OBD note:** [ISO 15118-20:2022 + Amd 1:2026](https://www.iso.org/standard/77845.html) governs EV charging EVCC<->SECC communication and does **not** apply to cabin audio focus; RXSWIN is a separate UN R156 01-series obligation exposed via UDS `0x22` DID on the OBD/DoIP interface [R6].

---

## 6. Open calibration ledger

1. OEM TARA sign-off on guest VSS/VISS focus authorisation, `0x29` / `0x27` coexistence and token-lease parameters [R2][R6][R8].
2. ISO 15005 dialogue-priority table and NHTSA visual-manual glance acceptance alignment *(assumption today)* [R1][R5].
3. A2B single-main daisy-chain node count, 48 kHz main sync, < 50 µs transport, 16-bit control CRC, cable length and segment-break chime-reroute strategy across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` [R3].
4. FFI evidence for QM focus/media saturation against ASIL-B tell-tale chimes and `ECU-IF-ECL` emergency audio [R9].
5. Measured `duck_req` latency and focus-contention tie-break timing under worst-case cockpit CPU load.
6. UN R10 07-series para 3.1.8 RF statement and 20 MHz-6000 MHz immunity for the cockpit assembly [R4].
7. Diagnostic DID/RID numeric allocation, DTC OEM encoding and per-approval RXSWIN register / OBD DID read path [R6][R8].
8. Shed order and cranking dip thresholds with `ECU-EN-PWR` retaining warning audio and cluster surfaces last.

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| ISO 15005:2017 supplies dialogue-management priority principles for safety announcement pre-emption; NHTSA visual-manual guidelines inform glance timing | [R1][R5] (accessed 2026-12-26) | Neither fixes a 50 ms ducking budget or numeric priority order; all timing and tie-break rules are *(illustrative / assumption)* |
| A2B is a single-main multi-subordinate daisy-chain with 48 kHz main sync, < 50 µs deterministic transport and 16-bit control CRC; segment-break reroute replaces 01c's ring assumption | [R3] (accessed 2026-12-26) | Node count, cable spans and reroute branch availability remain OEM harness calibration (D5 CAL-D5-04) |
| AUTOSAR AP R24-11 Communication Management, Automotive API Gateway VSS/VISS, Firewall and IdsM provide the authorisation and event-reporting mechanisms for QM cockpit guests | [R2][R7] (accessed 2026-12-26) | Concrete VSS signal list and permission matrix require OEM/TARA calibration |
| UN R10 07 series (in force 2025-06-12) sets para 3.1.8 RF statement requirements and 20 MHz-6000 MHz radiated immunity for vehicle installations | [R4] (accessed 2026-12-26) | MFM adds no RF transmitter; exact cockpit RF coexistence is delegated to `ECU-IF-WIFI` / `ECU-IF-TEL` |
| ISO 14229-1:2026 Edition 4 retains `0x29` Authentication alongside `0x27` SecurityAccess; UN R156 01 series (in force 2026-06-04) requires dedicated per-approval RXSWIN readable at least via OBD | [R6][R8] (accessed 2026-12-26) | DID/RID numbers, DTC codes and `0x27` seed/key algorithm are *(illustrative OEM assignments)* |
| `G3` placement and three-SWC refinement match the canonical catalogue and D5 domain derivation | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D5 domain](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | CPU/RAM budgets, ASIL/FFI split and all latency figures are *(illustrative / assumption)* pending OEM HARA and measurement |

---

## References

1. `[R1]` ISO, [ISO 15005:2017 — Road vehicles, dialogue management principles and compliance procedures](https://www.iso.org/standard/69238.html?browse=tc), [ISO 15008:2017 — In-vehicle visual presentation](https://www.iso.org/standard/62784.html?browse=tc) — accessed 2026-12-26.
2. `[R2]` AUTOSAR, [AP R24-11 Automotive API Gateway](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf), [Specification of Firewall](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf), [Specification of Update and Configuration Management](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) — accessed 2026-12-26.
3. `[R3]` [A2B AD2426/27/28 datasheet](https://www.analog.com/media/en/technical-documentation/data-sheets/ad2426-ad2427-ad2428.pdf), [A2B 1.0 solutions](https://analog.com/en/solutions/a2b-audio-bus/a2b-audio-bus-solutions.html), [A2B applications](https://www.analog.com/en/resources/analog-dialogue/articles/the-a-to-z-of-a2b-applications.html), [A2B generations](https://audioxpress.com/article/a2b-automotive-audio-bus-ten-years-and-three-generations) — accessed 2026-12-26.
4. `[R4]` UNECE, [UN Regulation No. 10, 07 series of amendments (in force 2025-06-12)](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), [WP.29/2024/90 authentic amendment text](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf), [R10 para 3.1.8 RF statement](https://unece.org/sites/default/files/2021-05/R010r6am1e.pdf) — accessed 2026-12-26.
5. `[R5]` NHTSA, [Visual-Manual Driver Distraction Guidelines for In-Vehicle Electronic Devices](https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices) — accessed 2026-12-26.
6. `[R6]` UNECE, [UN Regulation No. 156 01 series — WP.29-2025-142 (RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1 OBD readability)](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [UN Regulation No. 155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) — accessed 2026-12-26.
7. `[R7]` AUTOSAR, [AP R24-11 Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), [Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) — accessed 2026-12-26.
8. `[R8]` ISO, [ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (Edition 4)](https://www.iso.org/standard/87962.html) — accessed 2026-12-26.
9. `[R9]` ISO, [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 7 dependent failures)](https://www.iso.org/standard/68391.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) — accessed 2026-12-26.
10. `[R10]` ISO, [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/77490.html), [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and [Amd 1:2026](https://www.iso.org/standard/87920.html) (charging scope note only) — accessed 2026-12-26.

