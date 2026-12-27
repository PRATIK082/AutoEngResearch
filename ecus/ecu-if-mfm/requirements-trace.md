# ECU-IF-MFM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-mfm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-mfm.md).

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
