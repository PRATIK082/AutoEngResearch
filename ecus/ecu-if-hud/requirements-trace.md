# ECU-IF-HUD Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-hud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-hud.md).

## 3. Mandatory Requirement Catalogue (All 8 Types)

All numeric thresholds, ASIL allocations, FTTI values, memory/CPU budgets, calibration tolerances and DTC numbers not directly quoted from a cited standard are marked *(illustrative)* or *(assumption)*. `[R1]`-`[R11]` resolve in `## References` with `accessed 2026-12-26`.

### 3.1 Functional requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `FR-HUD-001` | The ECU shall render E2E-valid safety warnings and AR take-over cues with deterministic priority arbitration across safety, guidance and comfort overlays | `FR-IF-001`; ISO 15005:2017 dialogue management principles [R1] | ATP HIL warning matrix; priority inversion injection; driver-visible capture | `ECU-IF-HUD`; `FR-IF-001` |
| `FR-HUD-002` | The ECU shall register world-referenced AR objects to the exterior view using ego pose, lane geometry and driver eye position, and shall suppress registration when plausibility fails | `UC-IF-HUD-003`; ISO/TS 21957:2023 HUD image geometry [R4]; SAE J1757-2 distortion/ghosting methods [R3] | ATP optical bench and static/dynamic field assessment; SOTIF low-confidence injection | `ECU-IF-HUD`; `FR-IF-001` |
| `FR-HUD-003` | The ECU shall control projection luminance as a function of ambient illumination and vehicle power mode, and shall preserve mandatory warning legibility during derate | ISO 15008:2017 legibility context [R2] *(design guidance only; HUD excluded from its scope)*; SAE J1757-2 luminance/contrast methods [R3] | STP sunlight-to-tunnel ramp test; luminance and contrast measurement per SAE J1757-2 | `ECU-IF-HUD`; `FR-IF-001`, `ENV-IF-003` |

### 3.2 Performance / timing requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `PERF-HUD-001` | Safety warning onset from E2E-valid producer packet to projected photon shall be below 20 ms *(illustrative)* and within the OEM FTTI *(illustrative 200 ms; assumption)* | `PERF-IF-001`, `SAF-IF-001` | STP worst-case CPU/GPU-load HIL photometric onset measurement | `ECU-IF-HUD`; `PERF-IF-001` |
| `PERF-HUD-002` | AR registration warp update shall run at 60 Hz *(illustrative)* with end-to-end pose-to-photon latency below 50 ms *(illustrative)* | Baseline AR-HUD envelope *(illustrative)* | STP pose-stimulation latency sweep; frame-drop counter audit | `ECU-IF-HUD`; `IF-IF-002` |
| `PERF-HUD-003` | Luminance closed-loop settle time after a step ambient change shall be below 300 ms *(illustrative)*; thermal derate shall act before hard optical shutoff *(assumption)* | Baseline dimming envelope *(illustrative)* | STP ambient step and thermal-chamber derate ramp | `ECU-IF-HUD`; `PERF-IF-003`, `ENV-IF-003` |

### 3.3 Safety requirements (ISO 26262 / SOTIF)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `SAF-HUD-001` | Safety Goal `SG-D5-001` allocation: the HUD shall present mandatory warnings and AR take-over cues within the allocated FTTI *(illustrative ASIL-B, 200 ms FTTI)* without misleading registration | ISO 26262-3:2018 HARA and Safety Goal [R5]; `SAF-IF-001` | ATP + FTA/HIL fault-injection campaign including misregistration and missing cue | `ECU-IF-HUD`; `SAF-IF-001` |
| `SAF-HUD-002` | Every `ar_overlay`, `tell-tale_req`, `mrm_state` and `ego_pose` packet shall carry E2E CRC, rolling counter and deadline supervision *(illustrative CRC-8 / 4-bit counter)*; invalid frames shall hold the last valid safety cue or enter a defined fail-safe default and report a Dem event | ISO 26262-9:2018 ASIL-oriented analyses [R6]; AUTOSAR AP E2E protocol layer [R8]; `SAF-IF-002` | STP CRC/counter/deadline injection on SOME/IP and CAN FD gateway | `ECU-IF-HUD`; `SAF-IF-002` |
| `SAF-HUD-003` | On frame-liveness timeout, black screen or GMSL2 link loss, the safety island shall bypass the QM compositor, drive a direct fail-safe pattern or blank the projection, and request an acoustic warning; FFI shall be demonstrated by MMU/IOMPU and budgeted GPU/CPU isolation | `SAF-IF-003`, `SAF-IF-004`, `IF-IF-003`; ISO 26262-9:2018 coexistence criteria [R6] | STP compositor hang, link-cut, resource-starvation and IOMPU violation tests | `ECU-IF-HUD`; `SAF-IF-003`, `SAF-IF-004` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `SEC-HUD-001` | Optical calibration LUT, distortion table and variant coding shall be integrity-protected and written only under authenticated `0x2E`/`0x31` with `0x29` SecureAccess; any authentication failure shall lock calibration updates and log a gPTP-stamped security event | `SEC-IF-005`, `VAR-IF-004`; ISO/SAE 21434:2021 TARA [R10]; UN R155 [R11] | STP unauthorized calibration write, LUT tamper and audit-log integrity test | `ECU-IF-HUD`; `SEC-IF-005`, `VAR-IF-004` |
| `SEC-HUD-002` | SOME/IP service offers for HUD overlay and calibration shall be restricted to a firewall allowlist with MACsec on the backbone; no QM guest shall gain a direct route to the safety-island fail-safe channel | `SEC-IF-002`; AUTOSAR AP R24-11 `ara::com` [R7] | STP rogue SOME/IP-SD injection and MACsec key-rollover test | `ECU-IF-HUD`; `SEC-IF-002` |
| `SEC-HUD-003` | A/B HUD software and calibration packages shall be authenticated by UCM, version-reported with RXSWIN, validated on boot and rolled back to a known functional state on measured-boot failure | `SEC-IF-004`; AUTOSAR AP UCM [R9]; UN R156 [R12] | STP signed/unsigned package, interrupted flash and rollback test | `ECU-IF-HUD`; `SEC-IF-004` |

### 3.5 Diagnostics requirements (UDS / DoIP / SOVD)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `DIAG-HUD-001` | The HUD SoftwareCluster shall expose UDS ISO 14229-1 services over DoIP ISO 13400-2 and SOVD over HTTPS/TLS where AP is present, with per-cluster diagnostic addressing | AUTOSAR AP R24-11 SWS Diagnostics [R8]; `DIAG-IF-001` | ITP+STP UDS/SOVD conformance and multi-cluster addressing test | `ECU-IF-HUD`; `DIAG-IF-001` |
| `DIAG-HUD-002` | DTC memory shall store occurrence/ageing counters and gPTP-stamped snapshots of `power_mode`, `veh_speed`, `ambient_lux`, `led_temp` and `gmsl2_link_state` *(illustrative snapshot set)* | `DIAG-IF-002`; AUTOSAR AP DM [R8] | ITP fault-latch, snapshot and ageing test | `ECU-IF-HUD`; `DIAG-IF-002` |
| `DIAG-HUD-003` | Routine Control `0x31` (distortion self-test, registration calibration, luminance sweep, thermal derate verification) shall abort when safety-relevant drive state is active *(assumption)*; `0x85` shall never suppress ASIL-B warning events | `DIAG-IF-004`; AUTOSAR AP DM session/security gating [R8] | STP routine-abort interlock and `0x85` safety-event retention test | `ECU-IF-HUD`; `DIAG-IF-004` |

### 3.6 Configuration / variant requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `VAR-HUD-001` | `VAR-CEV-001` shall omit the HUD optical front-end and suppress all HUD service offers; `VAR-CVAN-001` shall likewise disable HUD | `VAR-IF-001`, `VAR-IF-003` | ATP variant-matrix BOM and service-offer audit | `ECU-IF-HUD`; `VAR-IF-001`, `VAR-IF-003` |
| `VAR-HUD-002` | `VAR-PSUV-001` shall enable full AR-HUD content with wide-FOV optical LUT, eye-tracking registration and thermal derate ladder *(assumption)* | `VAR-IF-002` | ATP full-feature functional coverage run | `ECU-IF-HUD`; `VAR-IF-002` |
| `VAR-HUD-003` | Variant coding and optical LUT selection shall be stored in dual-bank memory with authenticated `0x2E` writes and bound to the vehicle RXSWIN record | `VAR-IF-004`; UN R156 [R12] | STP unauthorized-write rejection and power-cut-during-write test | `ECU-IF-HUD`; `VAR-IF-004` |

### 3.7 Interface requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `IF-HUD-001` | Service-oriented HUD communication shall use SOME/IP + SOME/IP-SD over `ara::com` events/fields with network byte order and an independent E2E protocol layer; S2S translation shall be used where signal bridging is configured | AUTOSAR AP R24-11 SW Architecture [R7]; Communication Management E2E [R8]; `IF-IF-001` | ITP SOME/IP-SD, wire byte-order and transport-fault test | `ECU-IF-HUD`; `IF-IF-001` |
| `IF-HUD-002` | Safety HMI signals (`ar_overlay`, `tell-tale_req`, `mrm_state`, `ego_pose`, `eye_position`) shall carry CRC, rolling counter and deadline supervision; GMSL2 inner link shall expose `gmsl2_link_state` and frame-liveness | `IF-IF-002`, `SAF-IF-002` | ITP bus-level E2E golden vectors and GMSL2 link-cut test | `ECU-IF-HUD`; `IF-IF-002` |
| `IF-HUD-003` | Physical units shall be `km/h` for `veh_speed`, `deg` for `yaw_rate`, `lux` for `ambient_lux`, `degC` for `led_temp` and `m` for `virtual_image_distance`, with explicit big-endian multi-byte encoding *(assumption)* | `IF-IF-005` *(assumption)*; ISO/TS 21957:2023 HUD geometry vocabulary [R4] | ITP signal-unit conformance and byte-order golden-vector test | `ECU-IF-HUD`; `IF-IF-005` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `ENV-HUD-001` | HUD electronic and optical assemblies shall meet vehicle EMC type approval and electrical-disturbance immunity (UN R10; ISO 16750 / LV 124 load-dump and transients) | `ENV-IF-001`; UN R10 and ISO 16750 / LV 124 baseline | STP EMC chamber and load-dump bench test | `ECU-IF-HUD`; `ENV-IF-001` |
| `ENV-HUD-002` | Light-engine junction temperature limit 105 degC *(illustrative)* shall be enforced by on-die sensors, derate at 85 degC *(illustrative)* and eFuse coordination; optical luminance and chromaticity sweep shall be verified under simulated high ambient illumination | `ENV-IF-003`; SAE J1757-2 optical-metrology methods [R3] | STP thermal-chamber derate/shutdown and optical ambient-sweep test | `ECU-IF-HUD`; `ENV-IF-003` |
| `ENV-HUD-003` | Cranking below 12 V *(illustrative)* shall shed HUD brightness before cluster tell-tales and eCall, while sleep power stays below 0.5 W for the shared `HPC-COCKPIT` domain *(assumption)* | `ENV-IF-004` *(illustrative / assumption)* | STP crank-dip load-shed and quiescent-current test | `ECU-IF-HUD`; `ENV-IF-004` |

---
