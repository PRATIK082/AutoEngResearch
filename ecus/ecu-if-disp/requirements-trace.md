# ECU-IF-DISP Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-disp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-disp.md).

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
