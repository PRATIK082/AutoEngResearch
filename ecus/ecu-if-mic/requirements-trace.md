# ECU-IF-MIC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-mic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-mic.md).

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
