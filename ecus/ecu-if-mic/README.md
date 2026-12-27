# ECU-IF-MIC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-mic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-mic.md).

# ECU-IF-MIC — Cabin Microphone Array Front-End Deep V-Model Dossier

**Status:** Active derivation (2026-12-26)  
**Branch:** `research/complete-ecu-vcycle-and-architecture`  
**Canonical ID:** `ECU-IF-MIC` — Cabin Mic Array / Voice Front-End ECU — [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`DERIVED`, `ZCU-FL`, `Audio MCU`, `A2B / LIN`, `QM`, `ZCU`)  
**Level coverage:** `DOM`, `SYS.1`, `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3`, `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`  
**Baseline:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [D5 domain specification](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [G1-G5 gate definitions](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)  
**Toolchain contract (plain-code references; local-only paths deliberately not linked):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.  
**Input provenance:** `DERIVED` (canonical catalogue) + D5 `USER-31..39` context + web-verified primary standards `accessed 2026-12-26` (see `## References`).

---

## 1. ECU working concept, placement gates, host and envelope

### 1.1 Working concept

`ECU-IF-MIC` is the cabin microphone array and voice front-end on `ZCU-FL`, feeding beamformed PCM over an A2B single-main daisy-chain to `ECU-IF-AUD`, `ECU-IF-VR` and `ECU-IF-ANC`:

1. `SWC-IF-MIC-BEAM` acquires synchronised microphone channels from the A2B daisy-chain (48 kHz main sync, < 50 µs deterministic transport, 16-bit control CRC) and performs beamforming and acoustic echo-reference alignment for driver/occupant zone selection [R1].
2. `SWC-IF-MIC-VAD` computes voice activity detection (`vad_flag`), wake-word pre-gate and signal-quality metrics; it publishes `mic_pcm` only to authorised consumers and suppresses transmission when the hardware mute is asserted [R2][R6].
3. `SWC-IF-MIC-MUTE` enforces a **hardware mute interlock** independent of software, drives a user-visible recording indication through `ECU-IF-IC` / `ECU-IF-DISP`, authenticates mute-state diagnostic writes with UDS `0x29` (distinct from `0x27`), and reports gPTP-stamped privacy/security events [R3][R4][R5].

Three invariants govern all design decisions:

- **Hardware mute dominance:** a physical mute interlock or detected mic fault disables PCM output regardless of software state; no cloud ASR or safety-critical function may depend on the cabin array [R6].
- **Privacy by design:** recording indication is visible whenever the microphone is live, and voice frames are never broadcast to arbitrary QM guests or external back-ends without Automotive API Gateway authorisation [R4][R8].
- **A2B topology honesty:** the transport is a **single-main multi-subordinate daisy-chain**, not a ring; a broken segment is bypassed or isolated by rerouting the chime/ANC path rather than assuming ring closure [R1].

### 1.2 Placement gate evaluation (G1-G5)

| Gate | Question | Decision for `ECU-IF-MIC` | Rationale |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms / fail-safe actuator loop? | **Not triggered** *(assumption)* | QM audio front-end with no actuator path; mute interlock is a safety/privacy mechanism, not a vehicle control loop |
| `G2` | Regional I/O, local bus, high channel count, local power switching? | **Active — primary** | Multi-channel microphone pods, A2B main/subordinate daisy-chain, LIN local diagnostics and `ZCU-FL` power switching |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign, central orchestration? | **Not active** *(assumption)* | ASR intent dispatch and VSS/VISS authorisation live on `HPC-COCKPIT` / `HPC-CENTRAL` |
| `G4` | Safety redundancy or variant portability with independent power/clock? | **Not triggered** *(assumption)* | No independent safety redundancy; `ECU-IF-ECL` retains its own crash-survivable eCall microphone |
| `G5` | Certified legacy black-box algorithm retained? | **Not triggered** *(assumption)* | No certified legacy beamforming black box is carried over |

**Active gate set:** `G2` — consistent with D5 domain §6 (18/18 D5 IDs) and the canonical catalogue entry.

### 1.3 Host, SoC class, stack and power/thermal envelope

| Attribute | Allocation | Source / marker |
|---|---|---|
| Physical host | `ZCU-FL` audio front-end / main A2B node | Catalogue + D5 §6 (2026-12-26) |
| SoC class *(illustrative selection)* | Audio MCU with A2B main transceiver, PDM/I2S microphone pod inputs, hardware mute switch and LIN transceiver | D5 §6 `Audio MCU`; part selection *(assumption)* |
| Software stack | AUTOSAR Classic for deterministic A2B TDMA, beamforming and hardware mute interlock; LIN diagnostics and UDS over DoIP gateway *(assumption)* | [R1][R2][R5] + *(assumption)* |
| External protocols | A2B single-main daisy-chain (48 kHz main sync, < 50 µs transport, 16-bit control CRC), LIN, SOME/IP via `ECU-IF-AUD`, UDS ISO 14229-1:2026 | [R1][R2][R5] + D5 §5.10 |
| Nominal supply / power | 12 V nominal LV bus *(illustrative)*; A2B phantom-powered microphone pods *(illustrative)*; front-end 1.5 W typical *(illustrative)* | *(illustrative)* |
| Quiescent / sleep | Stay-alive < 0.02 W *(assumption)*; mute interlock remains active in all power modes | *(assumption)* |
| Thermal / EMC | MCU junction limit 105 degC *(illustrative)*; UN R10 EMC and ISO 16750 / LV 124 transients | *(illustrative)* + D5 `ENV-IF-001` |

### 1.4 Variant applicability

| Variant | Mic pod count | Beamforming zones | Notes |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | 2-4 pods *(assumption)* | Driver + front passenger *(assumption)* | A2B span <= 15 m per segment [R1] |
| `VAR-PSUV-001` (premium SUV) | 6-8 pods *(assumption)* | Driver + all rows + ANC reference [R1] | Full voice and ANC reference content |
| `VAR-CVAN-001` (commercial van) | 4 pods *(assumption)* | Driver + cabin zone *(assumption)* | Privacy recording indication mandatory [R8] |

### 1.5 Overall ECU block architecture (Diagram 1 — `flowchart`)

Traces `SYS2-MIC-001`, `HWE-MIC-001`, `SEC-MIC-001`..`003`.

```mermaid
flowchart LR
  subgraph ZCU["ZCU-FL audio front-end"]
    POD["Cabin mic pods PDM or I2S"]
    A2B["A2B main node 48 kHz sync"]
    BEAM["SWC-IF-MIC-BEAM"]
    VAD["SWC-IF-MIC-VAD"]
    MUTE["SWC-IF-MIC-MUTE hardware interlock"]
    MCU["Audio MCU and LIN transceiver"]
  end
  subgraph OUT["Consumers and indication"]
    AUD["ECU-IF-AUD A2B main audio"]
    VR["ECU-IF-VR and ECU-IF-GEST"]
    ANC["ECU-IF-ANC reference"]
    ECL["ECU-IF-ECL separate eCall mic"]
    IC["ECU-IF-IC and ECU-IF-DISP recording indication"]
    SEC["ECU-SY-SEC and ECU-SY-SOC"]
    DIAG["ECU-NW-DIAG OBD and DoIP"]
  end
  POD --> A2B
  A2B --> BEAM
  BEAM --> VAD
  VAD -- "mic_pcm and vad_flag" --> AUD
  AUD --> VR
  AUD --> ANC
  MUTE -- "Hardware PCM gate" --> A2B
  MUTE --> IC
  MUTE --> SEC
  MCU --> MUTE
  DIAG -- "UDS 0x29 and 0x22" --> MUTE
  ECL -. "Independent crash-survivable path" .-> AUD
```

---

## 2. Use-case catalogue (`UC-MIC-*`)

| Use case ID | Actor / trigger | Primary canonical ID | Supporting IDs | Observable outcome | Trace to requirements |
|---|---|---|---|---|---|
| `UC-MIC-001` | KL30 wake and A2B daisy-chain node enumeration | `ECU-IF-MIC` | `ECU-IF-AUD`, `ECU-SY-DEM` | Main sync locked at 48 kHz, 16-bit control CRC verified, pod open/short detected | `FR-MIC-001`, `PERF-MIC-001` |
| `UC-MIC-002` | Wake-word or gesture intent with driver-zone beam | `ECU-IF-MIC` | `ECU-IF-VR`, `ECU-IF-GEST`, `ECU-IF-MFM` | `mic_pcm` and `vad_flag` published to `ECU-IF-AUD`, recording indication visible | `FR-MIC-002`, `SEC-MIC-002`, `IF-MIC-001` |
| `UC-MIC-003` | Occupant presses physical mute switch | `ECU-IF-MIC` | `ECU-IF-IC`, `ECU-SY-SOC` | Hardware mute interlock disables PCM independent of software, `mic_mute_state = MUTED` published | `FR-MIC-003`, `SAF-MIC-001`, `SEC-MIC-003` |
| `UC-MIC-004` | Microphone pod open/short or A2B segment break | `ECU-IF-MIC` | `ECU-IF-AUD`, `ECU-IF-ANC` | Fault isolated by segment, ANC muted on mic fault, chime rerouted around break, DFC latched | `FR-MIC-004`, `SAF-MIC-002`, `DIAG-MIC-002` |
| `UC-MIC-005` | Unauthorised diagnostic attempt to disable hardware mute | `ECU-IF-MIC` | `ECU-NW-DIAG`, `ECU-SY-SEC` | `0x29` Authentication required, `0x27` distinct legacy path, gPTP-stamped security event on failure | `SEC-MIC-001`, `DIAG-MIC-003` |
| `UC-MIC-006` | OTA of mic front-end firmware and RXSWIN readout | `ECU-IF-MIC` | `ECU-SY-UCM`, `ECU-NW-DIAG` | Signed A/B staging in `PARK`, rollback on failed measured boot, RXSWIN via OBD DID | `SEC-MIC-004`, `DIAG-MIC-003` |

---

## 3. Mandatory requirement catalogue (all 8 types, 29 rows)

All engineering numbers not quoted from a cited primary standard are marked *(illustrative)* or *(assumption)*. Reference tags `[R1]`–`[R9]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

### 3.1 Functional requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `FR-MIC-001` | On KL30 wake, the unit shall lock A2B main sync at 48 kHz, verify 16-bit control CRC and enumerate subordinate microphone pods, reporting open/short faults | `UC-MIC-001`; [R1] | STP A2B enumeration and CRC fault bench | `ECU-IF-MIC`, `ECU-IF-AUD` |
| `FR-MIC-002` | The unit shall beamform active zones, compute `vad_flag` and publish `mic_pcm` only to authorised audio/voice consumers with a visible recording indication | `UC-MIC-002`; [R4][R8] | ITP consumer allowlist and indication check | `ECU-IF-MIC`, `ECU-IF-VR` |
| `FR-MIC-003` | Physical mute switch shall assert the hardware mute interlock and publish `mic_mute_state = MUTED` independent of software state | `UC-MIC-003`; D5 `SEC-IF-005` *(assumption)* | STP hardware mute dominance and PCM-off test | `ECU-IF-MIC`, `ECU-IF-IC` |
| `FR-MIC-004` | On pod open/short or A2B daisy-chain segment break, the unit shall isolate the faulty segment, request ANC mute and chime reroute, and latch a DFC | `UC-MIC-004`; D5 §5.10; [R1] | STP segment-cut and ANC-mute bench | `ECU-IF-MIC`, `ECU-IF-AUD`, `ECU-IF-ANC` |

### 3.2 Performance / timing requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `PERF-MIC-001` | A2B main sync and pod enumeration shall complete within 500 ms *(illustrative)* from KL30 stable; transport latency < 50 µs per A2B frame [R1] | [R1]; *(illustrative boot budget)* | STP boot-sync and TDMA latency measurement | `ECU-IF-MIC` |
| `PERF-MIC-002` | Hardware mute shall gate PCM output within 1 ms *(illustrative)* of switch assertion and recording indication within 500 ms *(illustrative)* | *(illustrative)* | STP mute-to-PCM and lamp-latency bench | `ECU-IF-MIC`, `ECU-IF-IC` |
| `PERF-MIC-003` | Security-event write to `ECU-SY-SOC` shall complete within 500 ms *(illustrative)* with gPTP timestamp | UN R155 continual monitoring [R4] | STP tamper-to-SOC latency test | `ECU-IF-MIC`, `ECU-SY-SOC` |

### 3.3 Safety requirements (ISO 26262 / freedom from interference)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SAF-MIC-001` | Hardware mute interlock shall be single-point dominant over software and A2B control writes; a stuck software process shall never re-enable PCM while muted *(assumption)* | D5 `SEC-IF-005`; *(assumption)* | STP software fault injection with hardware mute asserted | `ECU-IF-MIC` |
| `SAF-MIC-002` | `mic_mute_state`, `vad_flag` and pod fault flags shall carry CRC, rolling counter and deadline supervision; invalid frames shall fail safe to muted *(assumption)* | D5 `IF-IF-006`; *(illustrative)* | STP E2E corruption injection | `ECU-IF-MIC`, `ECU-IF-AUD` |
| `SAF-MIC-003` | QM microphone processing shall not interfere with ASIL-B tell-tales, eCall audio or cluster warning chimes; FFI shall be shown via CPU/bus budgets | [R7] ISO 26262-9:2018; [R2] | STP saturation with active eCall and chime | `ECU-IF-MIC`, `ECU-IF-ECL`, `ECU-IF-AUD` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / privacy)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SEC-MIC-001` | Mute-state diagnostic writes and PCM-route reconfiguration shall require `0x29` Authentication (distinct from legacy `0x27` SecurityAccess), with gPTP-stamped security events on bypass attempts | [R5] ISO 14229-1:2026; [R4] | ITP unauthenticated `0x2E` rejection | `ECU-IF-MIC`, `ECU-SY-SOC` |
| `SEC-MIC-002` | Voice frames shall be restricted to allowlisted local consumers; cloud ASR export shall require explicit authorisation through the Automotive API Gateway and visible recording indication | UN R155 [R4]; EU 2016/679 [R8]; [R2] | STP unauthorised consumer and cloud-export test | `ECU-IF-MIC`, `ECU-IF-VR` |
| `SEC-MIC-003` | Hardware mute bypass, firmware downgrade and A2B control-CRC tampering shall generate gPTP-stamped IdsM events forwarded to `ECU-SY-SOC` | [R3][R4] | STP tamper injection + SOC correlation | `ECU-IF-MIC`, `ECU-SY-SOC` |
| `SEC-MIC-004` | Mic front-end firmware shall be UCM-authenticated A/B with rollback and per-approval RXSWIN readable via OBD UDS DID per UN R156 01-series `7.1.1.3`, `7.1.4`, `7.2.1.2` and Annex 1 | [R6][R5]; [R2] | STP interrupted update + OBD RXSWIN read | `ECU-IF-MIC`, `ECU-SY-OTA` |

### 3.5 Diagnostics requirements (UDS / DoIP / SOVD / DTC)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `DIAG-MIC-001` | The unit shall expose UDS ISO 14229-1:2026 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85` via DoIP / OBD gateway, plus SOVD on the AP service tier | [R5][R2]; D5 `DIAG-IF-001` | ITP service matrix | `ECU-IF-MIC`, `ECU-NW-DIAG` |
| `DIAG-MIC-002` | DTC memory shall store occurrence/ageing counters and gPTP-stamped snapshots of `mic_mute_state`, `vad_flag`, `a2b_link_state` and `pod_fault_mask` *(illustrative snapshot set)* | D5 `DIAG-IF-003`; *(illustrative)* | STP DFC injection and snapshot readback | `ECU-IF-MIC`, `ECU-SY-DEM` |
| `DIAG-MIC-003` | Representative DTCs shall include `B22A1`, `U0100`, `B1342`, `U3000` *(illustrative OEM assignments)*; DID `F190` VIN, `F195` software version and per-approval RXSWIN DID shall be readable via OBD / DoIP | D5 `DIAG-IF-003`; UN R156 01 series [R6] | STP DTC / RXSWIN DID readout | `ECU-IF-MIC`, `ECU-SY-DEM` |
| `DIAG-MIC-004` | Routine Control `0x31` (A2B loopback, pod self-test) shall require `0x29` Authentication and never force mute OFF; `0x85` shall never mask mute-bypass security events | [R5][R4] + *(assumption)* | ITP routine-abort and masking test | `ECU-IF-MIC` |

### 3.6 Configuration / variant requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `VAR-MIC-001` | Variant coding shall select pod count, beamforming zone geometry, A2B subordinate addresses and ANC reference routing per D5 variant | [R1]; D5 `VAR-IF-001`-`003` | ATP variant pod-map and span audit | `ECU-IF-MIC` |
| `VAR-MIC-002` | Mute-polarity and recording-indication policy shall be written only under authenticated `0x2E` into dual-bank storage and bound to the per-approval RXSWIN register | [R5][R6] | STP unauthorised policy-write rejection | `ECU-IF-MIC`, `ECU-SY-OTA` |

### 3.7 Interface requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `IF-MIC-001` | A2B shall operate as a single-main multi-subordinate daisy-chain with 48 kHz main sync, < 50 µs deterministic transport and 16-bit control CRC, and expose `a2b_link_state` | [R1]; D5 §5.10 | STP A2B transport and CRC conformance | `ECU-IF-MIC`, `ECU-IF-AUD` |
| `IF-MIC-002` | SOME/IP over `ara::com` or A2B transport shall carry `mic_pcm`, `vad_flag`, `mic_mute_state` with E2E CRC/counter/deadline to `ECU-IF-AUD`, `ECU-IF-VR` and `ECU-IF-ANC` | D5 §6 signal set; [R2] | ITP E2E golden vectors | `ECU-IF-MIC` |
| `IF-MIC-003` | LIN shall carry local pod fault and mute-switch diagnostics; recording indication shall be published to `ECU-IF-IC` / `ECU-IF-DISP` with ISO 15005 priority | [R2][R9] | ITP LIN fault and indication test | `ECU-IF-MIC`, `ECU-IF-IC` |
| `IF-MIC-004` | Physical units shall be 48 kHz / 16-bit or 24-bit PCM *(assumption)*, `mic_mute_state` enumerated `LIVE / MUTED / FAULT`, and `pod_fault_mask` bitmask-defined | *(assumption)* | ITP decode golden vectors | `ECU-IF-MIC` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `ENV-MIC-001` | Audio front-end and A2B daisy-chain shall meet UN R10 EMC and ISO 16750 / LV 124 load-dump and transient immunity | D5 `ENV-IF-001`; [R2] | STP EMC chamber and transient bench | `ECU-IF-MIC` |
| `ENV-MIC-002` | A2B cable spans shall stay within daisy-chain limits (<= 15 m per span for AD242x-class, <= 16 nodes for AD2437-class) [R1] | [R1] | ATP harness length and node-count audit | `ECU-IF-MIC` |
| `ENV-MIC-003` | MCU junction limit 105 degC *(illustrative)*; mute interlock remains active across thermal derate and cranking dips | *(illustrative)* + *(assumption)* | STP thermal and crank-dip mute verification | `ECU-IF-MIC`, `ECU-EN-PWR` |
| `ENV-MIC-004` | Stay-alive quiescent below 0.02 W *(assumption)*; microphone pods powered down when muted and no active call | *(assumption)* | STP quiescent-current measurement | `ECU-IF-MIC` |

---

## 4. V-Model chain and paired ATP / STP / ITP / UTP

### 4.1 Derivation chain (`DOM` -> `SWE.4`)

| Level | Level-chain ID | Work product / design statement | Trace to canonical IDs | Verification gate | Paired test artifact |
|---|---|---|---|---|---|
| `DOM` | `CH-MIC-IF-001` | Domain intent: deterministic A2B cabin audio capture with hardware mute dominance, recording indication and QM isolation from safety buses | `ECU-IF-MIC`, `ECU-IF-AUD`, `ECU-IF-VR` | `**Status**: Approved` DOM review | `ATP-MIC-001` |
| `SYS.1` | `SYS1-MIC-001` | Vehicle-level privacy/security goal `SG-D5-MIC-001` *(illustrative SEC-P1)* and FFI requirement on ASIL-B chimes [R4][R7][R8] | `ECU-IF-MIC`, `ECU-SY-SEC`, `ECU-IF-AUD` | `**Status**: Approved` SYS.1 review + TARA | `ATP-MIC-002` |
| `SYS.2` | `SYS2-MIC-001` | TSR allocation, `G2` placement on `ZCU-FL`, A2B daisy-chain boundary, hardware mute dominance, shed order and event path | `ECU-IF-MIC`, `ECU-IF-AUD`, `ECU-SY-SEC` | `**Status**: Approved` SYS.2 review + TARA | `STP-MIC-001` |
| `HWE` | `HWE-MIC-001` | Audio MCU, A2B main transceiver, PDM/I2S pods, hardware mute switch, LIN transceiver and 48 kHz sync source [R1] | `ECU-IF-MIC` | `**Status**: Approved` HWE review | `STP-MIC-002` |
| `SWE.1` | `SWE1-MIC-001` | SSR: A2B CRC/counter/deadline, hardware mute interlock supervision, consumer allowlist, recording indication, UCM/RXSWIN verification | `ECU-IF-MIC`, `ECU-SY-DEM` | `**Status**: Approved` SWE.1 review | `STP-MIC-003` |
| `SWE.2` | `SWE2-MIC-001` | Three SWC partitions (`SWC-IF-MIC-BEAM`, `SWC-IF-MIC-VAD`, `SWC-IF-MIC-MUTE`), A2B/LIN/SOME/IP ports, CP runnable scheduling | `ECU-IF-MIC` (SWCs in §5) | `**Status**: Approved` SWE.2 review | `ITP-MIC-001` |
| `SWE.3` | `SWE3-MIC-001` | Module design: beamforming zone selector, VAD threshold state machine, hardware mute dominance state machine, UDS gate | `ECU-IF-MIC` | `**Status**: Approved` SWE.3 review | `UTP-MIC-001` |
| `SWE.4` | `SWE4-MIC-001` | Code-level constructs: static pod tables, bounded PCM buffer indices, single-return mute-arbiter check, MISRA C:2025 / CERT C | `ECU-IF-MIC` | `**Status**: Approved` SWE.4 review + static analysis | `UTP-MIC-002` |

**`Implements` directives:** `SWE1-MIC-001` **Implements** `SYS2-MIC-001`, `SAF-MIC-001`..`003`, `SEC-MIC-001`..`004`; `SWE2-MIC-001` **Implements** `SWE1-MIC-001`; `SWE3-MIC-001` **Implements** `SWE2-MIC-001`; `SWE4-MIC-001` **Implements** `SWE3-MIC-001`. `**Status**: Approved` on every level gate above.

### 4.2 Paired ATP / STP / ITP / UTP specification

| Artifact ID | Paired development level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-MIC-001` | `DOM` | Validate A2B topology, variant pod maps and privacy charter against `UC-MIC-001`-`006` | CEV/PSUV/CVAN pod map and span audit | `**Status**: Approved` |
| `ATP-MIC-002` | `SYS.1` | Validate `SG-D5-MIC-001`, TARA privacy threats and FFI constraint [R3][R4][R8] | Mute bypass, unauthorised recording, chime interference | `**Status**: Approved` |
| `STP-MIC-001` | `SYS.2` | Validate `G2` split, hardware mute dominance, A2B isolation and shed order | Control-CRC fault; software hang with mute asserted; crank dip | `**Status**: Approved` |
| `STP-MIC-002` | `HWE` | Validate A2B 48 kHz sync, < 50 µs transport, pod open/short and EMC [R1] | Segment cut; cable-length sweep; EMC chamber | `**Status**: Approved` |
| `STP-MIC-003` | `SWE.1` | Validate SSR: E2E checks, allowlist, recording indication, `0x29` gate and UCM rollback | Rogue consumer; unauthenticated `0x2E`; interrupted A/B update | `**Status**: Approved` |
| `ITP-MIC-001` | `SWE.2` | Validate SWC integration over A2B, LIN, SOME/IP and UDS gateway | A2B control-CRC golden vectors; E2E; `0x31` self-test | `**Status**: Approved` |
| `UTP-MIC-001` | `SWE.3` | Validate beamformer zone selection, VAD hysteresis and mute dominance state machine | Counter wrap; stuck-at-mute; `0x85` masking | `**Status**: Approved` |
| `UTP-MIC-002` | `SWE.4` | Validate defensive C PCM indexing and mute arbiter return codes | Null pointer; out-of-range pod index; MISRA/CERT clean report | `**Status**: Approved` |

### 4.3 Traceability discipline and domain-SWC reconciliation

Spec Kit supplies `spec.md`, `plan.md` and `tasks.md` scaffolding; `spec-kit-v-model` v0.7.2 supplies the `REQ` -> `ATP` -> `SYS` -> `STP` -> `HAZ` -> `ARCH` -> `ITP` -> `MOD` -> `UTP` chain with bidirectional traceability and `**Status**: Approved` gates. Local-only toolchain directories are referenced as plain code only. D5 domain §6 names three SWCs for `ECU-IF-MIC`; this dossier preserves those exact IDs:

| D5 SWC | Dossier responsibility | Refinement |
|---|---|---|
| `SWC-IF-MIC-BEAM` | A2B acquisition, synchronised pod channels and zone beamforming | Owns 48 kHz sync and pod fault mask |
| `SWC-IF-MIC-VAD` | Voice activity detection, wake-word pre-gate and PCM publication | Owns `vad_flag` and consumer allowlist |
| `SWC-IF-MIC-MUTE` | Hardware mute interlock, recording indication, UDS/IdsM reporting | Owns `mic_mute_state` and privacy events |

### 4.4 Overall ECU operational state machine (Diagram 2 — `stateDiagram-v2`)

Traces `SYS2-MIC-001`, `SWE1-MIC-001` and `FR-MIC-001`..`004`.

```mermaid
stateDiagram-v2
  state "Boot_Sync" as M0
  state "Live_Beamforming" as M1
  state "Voice_Active" as M2
  state "Hardware_Muted" as M3
  state "Fault_Isolated" as M4
  state "OTA_Staging" as M5
  state "Diagnostic_Session" as M6
  [*] --> M0: "KL30 stable"
  M0 --> M1: "48 kHz sync and CRC OK"
  M0 --> M4: "Pod or link fault"
  M1 --> M2: "vad_flag = true"
  M2 --> M1: "Voice ended"
  M1 --> M3: "Hardware mute asserted"
  M2 --> M3: "Hardware mute asserted"
  M4 --> M3: "Fail-safe mute on segment break"
  M3 --> M1: "Mute released and self-test OK"
  M1 --> M4: "Pod open or short detected"
  M1 --> M5: "Signed package in PARK"
  M5 --> M1: "Validation or rollback OK"
  M5 --> M4: "Rollback failed"
  M1 --> M6: "UDS session with 0x29"
  M6 --> M1: "Session closed"
  M6 --> M3: "Mute test latched"
```

---

## 5. Per-SWC design

### 5.1 `SWC-IF-MIC-BEAM` — A2B Acquisition & Zone Beamforming

**Responsibility:** Lock A2B 48 kHz main sync, verify 16-bit control CRC, enumerate subordinate pods, detect open/short faults and beamform zone-selective PCM. AUTOSAR **Classic (CP)** QM on `ZCU-FL`. Traces `FR-MIC-001`, `FR-MIC-004`, `PERF-MIC-001`, `IF-MIC-001`.

#### 5.1.1 Block architecture (Diagram 3 — `flowchart`)

```mermaid
flowchart TD
  POD["Cabin mic pods PDM or I2S"] --> A2B["A2B main transceiver and 48 kHz sync"]
  A2B --> CRC["Control CRC and link status check"]
  CRC --> PODMAP["Pod enumeration and fault mask"]
  PODMAP --> BEAM["Zone beamforming and delay alignment"]
  REF["A2B sync and audio focus zone"] --> BEAM
  BEAM --> OUT["Zone PCM and pod_fault_mask"]
  CRC -- "CRC or segment break" --> FS["Fail-safe: mute affected segment and report DFC"]
  FS --> DEM["Dem event reporter"]
  PODMAP --> LIN["LIN pod fault diagnostics"]
```

#### 5.1.2 Decision flowchart — A2B health and fail-safe branch (Diagram 4 — `flowchart`)

Traces `FR-MIC-001`, `FR-MIC-004`, `IF-MIC-001`; reflects single-main daisy-chain rather than ring topology [R1].

```mermaid
flowchart TD
  START["A2B frame received"] --> SYNC["48 kHz main sync locked"]
  SYNC -- "No" --> FS["Fail-safe: gate PCM and report B22A1"]
  SYNC -- "Yes" --> CRC["16-bit control CRC valid"]
  CRC -- "No" --> FS
  CRC -- "Yes" --> POD["All configured pods responding"]
  POD -- "No" --> ISO["Isolate faulty daisy-chain segment and set pod_fault_mask"]
  POD -- "Yes" --> BEAM["Beamform active zone"]
  ISO --> ANC["Request ANC mute and chime reroute via ECU-IF-AUD"]
  ISO --> DEM["Latch DFC"]
  BEAM --> MUTECHK["Hardware mute open"]
  MUTECHK -- "No" --> GATE["Fail-safe: discard PCM"]
  MUTECHK -- "Yes" --> PUB["Publish zone PCM"]
  FS --> END["End"]
  ANC --> END
  DEM --> END
  GATE --> END
  PUB --> END
```

#### 5.1.3 Interaction sequence — boot sync and segment break (Diagram 5 — `sequenceDiagram`)

Traces `UC-MIC-001`, `UC-MIC-004`, `IF-MIC-001`.

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant BEAM as "SWC-IF-MIC-BEAM"
  participant PODS as "A2B subordinate mic pods"
  participant AUD as "ECU-IF-AUD"
  participant ANC as "ECU-IF-ANC"
  participant DEM as "ECU-SY-DEM"
  PWR->>BEAM: "power_mode = RUN"
  BEAM->>PODS: "A2B 48 kHz main sync and control CRC"
  PODS-->>BEAM: "Pod enumeration and PCM TDMA slots"
  BEAM-->>AUD: "Zone PCM with pod_fault_mask"
  Note over BEAM,PODS: "Daisy-chain segment break downstream"
  PODS-->>BEAM: "Control CRC loss and pod timeout"
  BEAM->>BEAM: "Isolate faulty segment and set fail-safe mute"
  BEAM->>AUD: "Request chime reroute around break"
  BEAM->>ANC: "Request ANC mute on mic fault"
  BEAM->>DEM: "Latch DFC with pod_fault_mask snapshot"
```

#### 5.1.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR CP `SWC-IF-MIC-BEAM`, QM, `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | A2B subordinate PCM/TDMA slots, 48 kHz main sync, 16-bit control CRC, pod fault flags, active audio zone | [R1] |
| Outputs | Beamformed `mic_pcm`, `pod_fault_mask`, `a2b_link_state`, Dem events | D5 §6 signal set |
| Scheduling | 48 kHz A2B TDMA frame *(< 50 µs transport [R1])*; 10 ms fault supervision task *(illustrative)* | [R1] + *(illustrative)* |
| Calibration | Pod count and geometry, A2B span <= 15 m per segment [R1], beamformer coefficients *(assumption)* | [R1] + *(assumption)* |
| Failure modes / DTC | Pod open/short or A2B link break `B22A1` *(illustrative)*; lost `power_mode` `U0100` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x19` DFC + `pod_fault_mask` snapshot; `0x31` A2B loopback requires `0x29` Authentication | [R5] + *(assumption)* |

### 5.2 `SWC-IF-MIC-VAD` — Voice Activity & Consumer Gating

**Responsibility:** Compute `vad_flag`, wake-word pre-gate and signal quality, and publish `mic_pcm` only to allowlisted consumers with a live recording indication. AUTOSAR **Classic (CP)** QM on `ZCU-FL`. Traces `FR-MIC-002`, `SEC-MIC-002`, `IF-MIC-002`, `PERF-MIC-003`.

#### 5.2.1 Block architecture (Diagram 6 — `flowchart`)

```mermaid
flowchart TD
  PCM["Beamformed zone PCM"] --> VAD["VAD and SNR estimator"]
  GATE["Wake-word pre-gate"] --> VAD
  ALLOW["Consumer allowlist from ECU-SY-SEC"] --> PUB["Authorised PCM publisher"]
  REC["Recording indication state"] --> PUB
  VAD --> PUB
  PUB --> AUD["ECU-IF-AUD"]
  AUD --> VR["ECU-IF-VR and cloud ASR gate"]
  PUB --> ANC["ECU-IF-ANC reference"]
  PUB -- "Unauthorised consumer" --> FS["Fail-safe: drop stream and emit IdsM event"]
  FS --> SOC["ECU-SY-SOC"]
```

#### 5.2.2 Decision flowchart — VAD publication and fail-safe branch (Diagram 7 — `flowchart`)

Traces `SEC-MIC-002`, `FR-MIC-002`, `SAF-MIC-002`.

```mermaid
flowchart TD
  START["PCM frame ready"] --> MUTE["Hardware mute open and E2E valid"]
  MUTE -- "No" --> FS["Fail-safe: suppress PCM and log mute state"]
  MUTE -- "Yes" --> CONS["Consumer in allowlist"]
  CONS -- "No" --> DENY["Fail-safe: drop frame and emit IdsM event"]
  CONS -- "Yes" --> REC["Recording indication asserted"]
  REC -- "No" --> SUP["Fail-safe: hold PCM until indication confirmed"]
  REC -- "Yes" --> VAD["Compute vad_flag and publish"]
  VAD --> CLOUD{"Cloud ASR export requested"}
  CLOUD -- "Yes and authorised" --> OK["Forward via Automotive API Gateway"]
  CLOUD -- "Yes and unauthorised" --> DENY
  CLOUD -- "No" --> LOCAL["Local consumers only"]
  FS --> END["End"]
  DENY --> END
  SUP --> END
  OK --> END
  LOCAL --> END
```

#### 5.2.3 Interaction sequence — wake-word intent and privacy gate (Diagram 8 — `sequenceDiagram`)

Traces `UC-MIC-002`, `SEC-MIC-002`, `IF-MIC-003`.

```mermaid
sequenceDiagram
  participant BEAM as "SWC-IF-MIC-BEAM"
  participant VAD as "SWC-IF-MIC-VAD"
  participant SEC as "ECU-SY-SEC and Automotive API Gateway"
  participant IC as "ECU-IF-IC recording indication"
  participant AUD as "ECU-IF-AUD"
  participant VR as "ECU-IF-VR"
  BEAM->>VAD: "Beamformed driver-zone PCM"
  VAD->>IC: "Assert user-visible recording indication"
  IC-->>VAD: "Indication active"
  VAD->>SEC: "Check consumer allowlist and cloud-export policy"
  SEC-->>VAD: "Local voice consumer authorised"
  VAD->>AUD: "Publish mic_pcm and vad_flag"
  AUD->>VR: "Forward to local ASR wake-word gate"
  VAD->>SEC: "gPTP-stamped privacy state event"
```

#### 5.2.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR CP `SWC-IF-MIC-VAD`, QM, `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | Beamformed `mic_pcm`, wake-word pre-gate, consumer allowlist, recording-indication status | [R4][R8] |
| Outputs | `vad_flag`, gated `mic_pcm`, IdsM privacy/security events | D5 §6 signal set |
| Scheduling | 10 ms VAD frame *(illustrative)*; event-triggered mute/allowlist update | *(illustrative)* |
| Calibration | VAD SNR threshold *(assumption)*, wake-word pre-gate window *(illustrative)*, cloud-export consent policy | *(illustrative / assumption)* |
| Failure modes / DTC | Unauthorised consumer `U3000` *(illustrative)*; lost `mic_mute_state` `U0100` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` `vad_flag` / `mic_mute_state` DID; `0x29` required for allowlist or cloud-export policy writes | [R5] |

### 5.3 `SWC-IF-MIC-MUTE` — Hardware Mute Interlock & Diagnostics

**Responsibility:** Supervise the physical mute switch and hardware interlock, assert mute dominance on faults, drive `mic_mute_state` and recording indication, and host the UDS `0x29` / `0x27` and RXSWIN diagnostic gate. AUTOSAR **Classic (CP)** QM with safety/privacy interlock *(assumption)* on `ZCU-FL`. Traces `FR-MIC-003`, `SAF-MIC-001`, `SEC-MIC-001`..`004`, `DIAG-MIC-001`..`004`.

#### 5.3.1 Block architecture (Diagram 9 — `flowchart`)

```mermaid
flowchart TD
  SW["Physical mute switch"] --> HW["Hardware mute interlock"]
  MUTECMD["Authenticated mute state command"] --> GATE["0x29 and 0x27 diagnostic gate"]
  GATE --> HW
  HW --> PCM["A2B hardware PCM gate"]
  HW --> STATE["mic_mute_state publisher"]
  STATE --> IC["ECU-IF-IC and ECU-IF-DISP indication"]
  STATE --> SEC["ECU-SY-SOC IdsM events"]
  DIAG["OBD or DoIP tester"] --> GATE
  UCM["ECU-SY-OTA and RXSWIN register"] <--> GATE
  HW --> DEM["Dem DFC and gPTP snapshot"]
```

#### 5.3.2 Decision flowchart — mute dominance and fail-safe branch (Diagram 10 — `flowchart`)

Traces `SAF-MIC-001`, `SEC-MIC-001`, `DIAG-MIC-004`.

```mermaid
flowchart TD
  START["Mute command or switch event"] --> PHYS["Physical switch or fault asserts mute"]
  PHYS -- "Yes" --> MUTE["Fail-safe: hardware interlock ON regardless of software"]
  PHYS -- "No" --> AUTH["0x29 Authentication passed"]
  AUTH -- "No" --> DENY["Fail-safe: hold mute and emit security event"]
  AUTH -- "Yes" --> TEST["0x31 self-test or 0x2E policy write"]
  TEST -- "Forces mute OFF" --> REJ["Fail-safe: reject and report U3000"]
  TEST -- "Valid" --> REL["Release hardware mute"]
  MUTE --> IND["Assert mic_mute_state = MUTED and clear recording indication"]
  REL --> IND2["Assert mic_mute_state = LIVE and recording indication"]
  DENY --> END["End"]
  REJ --> END
  IND --> END
  IND2 --> END
```

#### 5.3.3 Interaction sequence — authenticated diagnostic and mute bypass attempt (Diagram 11 — `sequenceDiagram`)

Traces `UC-MIC-005`, `SEC-MIC-001`, `DIAG-MIC-003`.

```mermaid
sequenceDiagram
  participant TST as "OBD or DoIP tester"
  participant MUTE as "SWC-IF-MIC-MUTE"
  participant SEC as "ECU-SY-SEC and ECU-SY-SOC"
  participant UCM as "ECU-SY-OTA and UCM"
  participant IC as "ECU-IF-IC and ECU-IF-DISP"
  TST->>MUTE: "0x2E attempt to disable hardware mute"
  MUTE->>SEC: "Check 0x29 Authentication state"
  SEC-->>MUTE: "Not authenticated"
  MUTE-->>TST: "Negative response 0x33"
  MUTE->>SEC: "gPTP-stamped mute-bypass security event"
  TST->>MUTE: "0x29 Authentication APCE"
  SEC-->>MUTE: "Authenticated"
  TST->>MUTE: "0x22 RXSWIN DID and 0x19 DFC"
  MUTE->>UCM: "Read per-approval RXSWIN register"
  UCM-->>MUTE: "Signed RXSWIN mapping"
  MUTE-->>TST: "RXSWIN and DFC snapshot"
  MUTE->>IC: "Recording indication state"
```

#### 5.3.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR CP `SWC-IF-MIC-MUTE`, QM with hardware interlock *(assumption)*, `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | Physical mute switch, A2B fault mask, UDS requests, RXSWIN register, `0x29` / `0x27` auth state | [R5][R6] |
| Outputs | Hardware PCM gate, `mic_mute_state`, recording indication, IdsM events, DFC snapshots | D5 §6 signal set |
| Scheduling | Hardware interlock continuous *(combinational / ISR)*; 100 ms state publication *(illustrative)* | *(assumption)* |
| Calibration | Mute-to-PCM gate 1 ms *(illustrative)*, indication latency 500 ms *(illustrative)*, `0x27` HMAC-SHA256 fallback *(assumption)* | *(illustrative)* + [R5] |
| Failure modes / DTC | Pod / mic fault `B22A1` *(illustrative)*; mute bypass attempt `U3000` *(illustrative)*; internal fault `B1342` *(illustrative)*; lost `power_mode` `U0100` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`; `0x27` SecurityAccess and `0x29` Authentication are distinct services in [R5]; `0x31` never forces mute OFF; `0x85` never masks security events | [R5][R4] |

### 5.4 Shared diagnostic and DTC/UDS matrix

| Service / DTC | Pairing SWC | Gate / interlock | Source / marker |
|---|---|---|---|
| `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`, `0x86` | `SWC-IF-MIC-MUTE` (server) with `BEAM` / `VAD` providers | `0x29` before `0x2E` / `0x31` / `0x14`; `0x27` fallback *(assumption)*; `0x31` never forces mute OFF; `0x85` never masks mute-bypass events | [R5][R2] |
| `B22A1` Mic pod open/short or A2B link fault | `BEAM` / `MUTE` | Segment isolation and ANC mute request | *(illustrative OEM assignment)* |
| `U0100` Lost communication with `ECU-EN-PWR` / `ECU-IF-AUD` | `BEAM` / `VAD` | E2E deadline timeout; PCM gated to safe state | *(illustrative OEM assignment)* |
| `B1342` ECU internal fault | All three SWCs | Dem immediate latch and mute dominance | *(illustrative OEM assignment)* |
| `U3000` Policy violation / unauthorised consumer | `VAD` / `MUTE` | Security-event log to `ECU-SY-SOC` | *(illustrative OEM assignment)* |

**ISO 15118 / RXSWIN OBD note:** [ISO 15118-20:2022 + Amd 1:2026](https://www.iso.org/standard/77845.html) governs EV charging communication and does **not** apply to cabin microphone diagnosis; RXSWIN is a separate UN R156 01-series obligation exposed via UDS `0x22` DID on the OBD/DoIP interface [R6].

---

## 6. Open calibration ledger

1. OEM TARA and privacy assessment (EU 2016/679) sign-off on recording indication, cloud ASR consent and hardware mute dominance [R3][R4][R8].
2. A2B daisy-chain node count (<= 16 for AD2437-class / <= 15 m per span for AD242x-class), 48 kHz main sync, < 50 µs transport, 16-bit control CRC, cable length and segment-break fault-isolation strategy across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` [R1].
3. VAD SNR threshold, wake-word pre-gate and beamforming geometry per variant *(assumption today)*.
4. FFI evidence for QM microphone processing against ASIL-B warning chimes and `ECU-IF-ECL` eCall audio [R7].
5. Mute-switch polarity, latch architecture and diagnostic DID/RID numeric allocation with `ECU-SY-DEM` [R5].
6. Per-approval RXSWIN register, OBD DID read path, manipulation protection and UCM A/B rollback proof [R6].
7. Quiescent-current allocation for `ZCU-FL` stay-alive and pod power-down policy.
8. LIN local pod fault and mute-switch diagnostic matrix with `ECU-IF-AUD` [R2].

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| A2B is a single-main multi-subordinate daisy-chain with 48 kHz main sync, < 50 µs deterministic transport and 16-bit control CRC; AD242x spans are <= 15 m and AD2437 supports <= 16 nodes | [R1] (accessed 2026-12-26) | The 01c "ring" topology and "< 10 ms audio buffer" conflated topology with buffering; corrected in D5 GAP-D5-05 / GAP-D5-06; exact node count and cable plan remain OEM calibration |
| ISO/SAE 21434:2021 and UN R155 [2025/5] require TARA, CSMS and continual monitoring with forensic data for privacy and tamper threats | [R3][R4] (accessed 2026-12-26) | Hardware mute interlock and recording indication are architectural privacy selections *(assumption)*; neither standard prescribes a specific switch circuit |
| ISO 14229-1:2026 Edition 4 retains `0x29` Authentication alongside `0x27` SecurityAccess; UN R156 01 series (in force 2026-06-04) requires dedicated per-approval RXSWIN readable at least via OBD | [R5][R6] (accessed 2026-12-26) | DID/RID numbers, DTC codes and `0x27` seed/key algorithm are *(illustrative OEM assignments)* |
| EU 2016/679 (GDPR) governs personal voice-data processing and supports privacy-by-design recording indication and explicit cloud-export authorisation | [R8] (accessed 2026-12-26) | Legal compliance depends on OEM consent UX and back-end retention policy outside this dossier |
| `G2` placement and three-SWC refinement match the canonical catalogue and D5 domain derivation | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D5 domain](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | All latency, power and QM/FFI budgets are *(illustrative / assumption)* pending OEM measurement |

---

## References

1. `[R1]` [A2B AD2426/27/28 datasheet](https://www.analog.com/media/en/technical-documentation/data-sheets/ad2426-ad2427-ad2428.pdf), [A2B 1.0 solutions](https://analog.com/en/solutions/a2b-audio-bus/a2b-audio-bus-solutions.html), [A2B applications](https://www.analog.com/en/resources/analog-dialogue/articles/the-a-to-z-of-a2b-applications.html), [A2B generations](https://audioxpress.com/article/a2b-automotive-audio-bus-ten-years-and-three-generations) — accessed 2026-12-26.
2. `[R2]` AUTOSAR, [CP R24-11 SWS Communication](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_COM.pdf), [AP R24-11 Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AP R24-11 Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf) — accessed 2026-12-26.
3. `[R3]` ISO, [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.
4. `[R4]` European Union, [UN Regulation No. 155 [2025/5] — CSMS](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) — accessed 2026-12-26.
5. `[R5]` ISO, [ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (Edition 4)](https://www.iso.org/standard/87962.html) — accessed 2026-12-26.
6. `[R6]` UNECE, [UN Regulation No. 156 01 series — WP.29-2025-142 (RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1 OBD readability)](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) — accessed 2026-12-26.
7. `[R7]` ISO, [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 7 dependent failures)](https://www.iso.org/standard/68391.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) — accessed 2026-12-26.
8. `[R8]` European Union, [Regulation (EU) 2016/679 (GDPR)](https://eur-lex.europa.eu/eli/reg/2016/679/oj), [ISO 15005:2017](https://www.iso.org/standard/69238.html?browse=tc) — accessed 2026-12-26.
9. `[R9]` ISO, [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and [Amd 1:2026](https://www.iso.org/standard/87920.html) (charging scope note only), [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.

