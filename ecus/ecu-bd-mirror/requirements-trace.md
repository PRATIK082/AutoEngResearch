# ECU-BD-MIRROR Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-mirror.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-mirror.md).

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical existing ID. `REQ-MIR-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-MIR-*`, `REQ-BD-*` and `SCN-BODY-MIR-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-FN-001` | SYS.1 | On valid fold request and confirmed stationary/P/lock conditions, the mirror function shall fold or unfold both exterior mirrors together, complete travel within 10 s *(illustrative)*, detect jam/stall within 500 ms *(illustrative)*, stop the affected motor, bound retries to two and enforce cooldown. | Prevent entrapment, motor burnout and unintended fold while driving. | QM / ASIL-B fold pinch *(illustrative)* | `REQ-BODY-MIR-002`, `REQ-BODY-MIR-003`, `REQ-BD-FN-001` | HIL fold jam injection and vehicle travel-time test | `UC-MIR-01`, `UC-MIR-06` |
| `REQ-MIR-FN-002` | SWE.1 | Auto-dimming shall derive reflectance from ambient and glare inputs and shall force high-reflectance clear state within 1 s *(illustrative)* whenever reverse gear is active or glare/LIN inputs are invalid; memory recall shall be inhibited while moving or while manual adjust is active. | Preserve rear visibility during reverse and avoid runaway motor motion. | QM / ASIL-B visibility *(illustrative)* | `REQ-BODY-MIR-005`, `REQ-BODY-MIR-006`, `REQ-BODY-MIR-007` | HIL reverse-override and memory-recall interlock matrix | `UC-MIR-02`, `UC-MIR-03` |
| `REQ-MIR-FN-003` | SYS.1 | Heated glass shall be energised only while rear-window defogger is active and for at most 15 min *(illustrative)*; side repeaters shall flash in phase with same-side indicators at 90 ± 30/min; where CMS is fitted the required UN R46 field of view and readiness state shall be reported to the display domain. | Regulatory repeater timing, heater protection and indirect-vision availability. | QM / ASIL-B CMS *(illustrative)* | `REQ-BODY-MIR-004`, `REQ-BODY-MIR-008`, `REQ-BODY-MIR-010` [Ref 1, Ref 7] | Bench heater duty test, bus flash-timing trace, CMS handshake HIL | `UC-MIR-04`, `UC-MIR-05` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-PT-001` | SYS.2 | Fold motor current overshoot shall trigger an independent hardware cut-off within 2 ms *(illustrative)* and software stall detection within 500 ms *(illustrative)*; electrochromic clear-on-reverse shall complete within 1 s *(illustrative)*. | Bound entrapment energy and guarantee reverse visibility. | ASIL-B *(illustrative)* | `REQ-BODY-MIR-003`, `REQ-BODY-MIR-005`, `REQ-BD-PT-001` | Hardware current-step bench test and HIL timing measurement | `UC-MIR-01`, `UC-MIR-03` |
| `REQ-MIR-PT-002` | SWE.2 | `SWC-BD-MIR-FOLD` shall run in a 5 ms cyclic task, `SWC-BD-MIR-DIM` in a 20 ms task, `SWC-BD-MIR-HEAT` in a 20 ms task and `SWC-BD-MIR-DIAG` in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; LIN commander schedule runs at 19.2 kbit/s typical within 1–20 kbit/s [Ref 14]. | Deterministic isolation of pinch supervision from comfort tasks. | ASIL-B *(illustrative)* | `REQ-BD-PT-003`, `REQ-BD-SF-003` | Target WCET measurement and schedule-table audit | `UC-MIR-01`, `UC-MIR-04` |
| `REQ-MIR-PT-003` | NFR | Mirror-function-attributable parked current shall meet LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable supply [Ref 20]; per-ZCU allocation < 5 mA *(assumption)* requires OEM exemption reconciliation. | Prevent battery discharge during parking. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 bench measurement over 12 h | `UC-MIR-05` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-SF-001` | SYS.1 | Safety Goal: prevent mirror-fold entrapment injury and preserve legal indirect vision under single-point faults in the mirror aggregate; ASIL determined by vehicle HARA, catalogue allocation ASIL-B *(illustrative)*; conservative fold force target ≤ 100 N in the 4–200 mm zone by analogy to UN R21 / FMVSS 118 *(assumption pending OEM HARA)*. | ISO 26262 concept-phase goal for pinch and visibility hazards [Ref 5, Ref 6, Ref 10]. | ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001`, `REQ-BODY-MIR-003` | HARA/FTA/FMEA sign-off and test-rod force trace | `UC-MIR-01`, `UC-MIR-05` |
| `REQ-MIR-SF-002` | SYS.2 | TSR: fold-motor enables shall use dual-inverted storage, E2E CRC + counter + Data-ID verification before actuation, and an SBC independent watchdog/hardware cut-off path; safe state = motor off at current position, electrochromic clear, heater off and driver warning for CMS loss. | Detect systematic/random faults and enforce FFI against QM comfort runnables per ISO 26262-9 [Ref 11]. | ASIL-B *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-003`, `REQ-BD-SF-004` | Fault injection on CRC, counter, dual-word, H-bridge and watchdog | `UC-MIR-01`, `UC-MIR-03` |
| `REQ-MIR-SF-003` | SWE.1 | SSR: an absent CMS heartbeat or LIN glare timeout shall **not** command mirror fold or dark dimming; reverse-gear E2E-valid signal shall always dominate dimming; any E2E/SecOC rejection shall hold last safe mirror position and report `Dem` immediately. | Fail-safe rather than fail-dangerous on communication loss. | ASIL-B *(illustrative)* | `REQ-BD-IF-004`, `REQ-BD-SF-003`, `REQ-BODY-MIR-010` [Ref 1, Ref 21] | Unit fault injection plus HIL CMS/glare loss | `UC-MIR-03`, `UC-MIR-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-SE-001` | SYS.2 | CAN FD fold, adjust and CMS health I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 13]. | Prevent unauthorised fold or spoofed CMS readiness. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-MIR-01`, `UC-MIR-05` |
| `REQ-MIR-SE-002` | SWE.1 | Protected diagnostic writes to fold trip curves, memory profiles and CMS configuration shall require `0x27` SecurityAccess or `0x29` Authentication first; HSM-backed key storage with anti-rollback counter — `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 16]. | Block unauthorised calibration and downgrade. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication-bypass and signed-rollback test | `UC-MIR-06` |
| `REQ-MIR-SE-003` | SWE.2 | CMS video and overlay commands shall not be accepted from `ECU-BD-MIRROR` without link integrity and role binding; only approved safety-related overlays within the UN R46 2.5% per-overlay cap are permitted [Ref 1, Ref 3]; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound CMS attack surface and prevent overlay misuse. | Security P2 *(assumption)* | `REQ-BD-SE-004`, `REQ-BODY-MIR-010` | Penetration test on service and diagnostic ports | `UC-MIR-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-DI-001` | SYS.2 | The mirror function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 16, Ref 18]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-003` | UDS conformance suite and timing measurement | `UC-MIR-06` |
| `REQ-MIR-DI-002` | SWE.2 | LIN mirror responders shall be reachable via UDSonLIN segmented transport on `0x3C`/`0x3D` with classic checksum, per-node NAD and functional NAD `0x7E` single-frame only; the commander shall detect schedule starvation [Ref 14, Ref 15, Ref 17]. | Reach fold, dim and heater responder nodes. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | Gateway segmentation and starvation fault test | `UC-MIR-06` |
| `REQ-MIR-DI-003` | SWE.3 | DTCs shall store a snapshot of battery voltage, junction temperature, fold-motor current, Hall travel counter, glare lux and SecOC/E2E failure counters; `0x31` RoutineControl shall cover fold learn, heater self-test and electrochromic ramp calibration with checksummed NVM result *(DTC hex codes illustrative)* [Ref 16]. | Traceable diagnosis and EOL validation. | QM / P2 | `REQ-BD-DI-003`, `REQ-BODY-MIR-009` | Fault injection plus `0x19` snapshot readback | `UC-MIR-01`, `UC-MIR-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent outputs at a configuration gate rather than unconditional branching; invalid CRC defaults to manual-fold safe coding. | One binary across variants with deterministic fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-MIR-01`, `UC-MIR-04` |
| `REQ-MIR-CF-002` | SWE.2 | LDF, NAD tables, fold trip curves and UN R46 mirror-class field-of-view datasets shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 1, Ref 14]. | Avoid frame collision and type-approval drift. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and bus schedule trace | `UC-MIR-05`, `UC-MIR-06` |
| `REQ-MIR-CF-003` | SWE.3 | Market coding shall select UN R46 / UN R48 mirror/CMS/repeater policy or FMVSS 111 / FMVSS 108 policy by data without forking safety mechanism source code; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 2, Ref 4, Ref 7, Ref 19]. | Regulatory compliance by configuration. | QM / ASIL-B CMS *(illustrative)* | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-MIR-04`, `UC-MIR-05` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, RTE-invoked `E2EXf` [Ref 12] and SecOC MAC + freshness value on fold, adjust and CMS health commands [Ref 13]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-MIR-01`, `UC-MIR-05` |
| `REQ-MIR-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders and classic checksum for `0x3C`/`0x3D`; safety-relevant fold frames add a payload counter *(illustrative)* [Ref 14, Ref 15]. | Detect corrupted or stale fold and glare data. | ASIL-B *(illustrative)* | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-MIR-01`, `UC-MIR-03` |
| `REQ-MIR-IF-003` | SWE.1 | `CmsHealthState`, `MirrorFoldCmd` and `DefoggerReq` over SOME/IP + SD / CAN FD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; timeout *(illustrative 300 ms; SD TTL 3 s assumption)* shall hold last safe mirror position and clear dimming. | Preserve safe state on service loss. | ASIL-B *(illustrative)* | `REQ-BD-IF-002`, `REQ-BD-IF-004`, `REQ-BODY-MIR-010` | Network fault injection and E2E status check | `UC-MIR-03`, `UC-MIR-05` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture; 24 V variant uses code E 10–32 V [Ref 19]. | Electrical stress survival without unsafe fold or heater state. | ASIL-B *(illustrative)* | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-MIR-01`, `UC-MIR-04` |
| `REQ-MIR-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 20]; EMC shall be qualified separately under **UN R10 07 series** (30 V/m 20–2000 MHz >90%, 10 V/m 2000–6000 MHz >90% for ALSE/vehicle methods) and CISPR 25 because ISO 16750-2 excludes EMC [Ref 8, Ref 9, Ref 19]. | Correct split of electrical and EMC scopes with 6 GHz immunity coverage. | QM / P1 | `REQ-BD-EN-002`, `REQ-BD-EN-005` | LV 124 and UN R10 EMC test reports | `UC-MIR-03`, `UC-MIR-05` |
| `REQ-MIR-EN-003` | HWE | Fold H-bridge and heater drivers shall derate on junction-temperature rise and cut back before thermal shutdown *(derate 110 °C / cut-off 125 °C illustrative)*; outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 20]. | Prevent thermal damage and uncontrolled motor release. | ASIL-B *(illustrative)* | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber load test and current trip measurement | `UC-MIR-01`, `UC-MIR-04` |

---
