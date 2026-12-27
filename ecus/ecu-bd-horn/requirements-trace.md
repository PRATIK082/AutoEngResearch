# ECU-BD-HORN Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-horn.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-horn.md).

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical existing ID. `REQ-HRN-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `SCN-BODY-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-FN-001` | SYS.1 | On a hardwired horn switch or E2E-valid `HornCmd`, the horn function shall energise the UN R28 type-approved dual-tone audible warning device within 50 ms *(illustrative)* and sustain output for the entire request without dependence on `HPC-CENTRAL`. | Mandatory audible warning availability and acoustic type approval. | ASIL-B *(illustrative)* | `REQ-BD-FN-004`, `REQ-BD-SF-002`, `UC-BD-10` [Ref 1] | Bench acoustic/latency test and HIL Ethernet severance | `UC-HRN-01` |
| `REQ-HRN-FN-002` | SWE.1 | When armed, the horn function shall emit the theft-alarm audible warning for 25–30 s per UN R116, stop immediately on a valid unset, and keep indicator/interior-lamp alarm aspects active if the horn circuit is shorted [Ref 4]. | Legal alarm timing and single-circuit short tolerance. | QM / P1 | `REQ-BODY-DOOR-042`, `REQ-BODY-ACC-007`, `REQ-BD-FN-004` | HIL alarm trigger matrix and output short injection | `UC-HRN-02` |
| `REQ-HRN-FN-003` | SYS.1 | Answer-back chirp and vehicle-finder shall occur only on confirmed lock/unlock and be suppressed on ajar/rejected lock; pedestrian alert requests shall be speed-gated under the applicable UN R138 / FMVSS 141 regime and shall never suppress the mandatory horn. | Prevent false feedback and preserve acoustic warning priority. | QM / P1 | `REQ-BODY-DOOR-043`, `REQ-BD-SE-004` [Ref 6, Ref 7] | HIL priority matrix and vehicle sound-level check | `UC-HRN-03`, `UC-HRN-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-PT-001` | SYS.2 | Horn activation from hardwired switch or E2E-valid CAN FD receipt shall complete within 50 ms *(illustrative)*; relay weld detection shall complete within 100 ms after command OFF *(illustrative)*; theft-alarm audible duration shall stay inside 25–30 s [Ref 4]. | Bound reaction time and satisfy UN R116 timing. | ASIL-B *(illustrative)* | `REQ-BD-PT-001`, `REQ-BD-SF-002` | HIL timing measurement and bench current trace | `UC-HRN-01`, `UC-HRN-02` |
| `REQ-HRN-PT-002` | SWE.2 | `SWC-BD-HORN-DRIVE` shall run in a 5 ms cyclic task, `SWC-BD-ALERT-ARB` in a 5 ms task and `SWC-BD-HORN-DIAG` in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; local switch path has a hardware interrupt path independent of the cyclic schedule *(assumption)*. | Deterministic isolation of mandatory horn from comfort tasks. | ASIL-B *(illustrative)* | `REQ-BD-PT-003`, `REQ-BD-SF-003` | Target WCET measurement and schedule-table audit | `UC-HRN-01`, `UC-HRN-03` |
| `REQ-HRN-PT-003` | NFR | Horn-function-attributable parked current shall meet LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable supply [Ref 18]; per-ZCU allocation < 5 mA *(assumption)* requires OEM exemption reconciliation. | Prevent battery discharge during parking. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 bench measurement over 12 h | `UC-HRN-02` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-SF-001` | SYS.1 | Safety Goal: preserve mandatory audible warning and non-disabled alarm aspects under single-point faults in the horn aggregate; ASIL determined by vehicle HARA, catalogue allocation ASIL-B *(illustrative)*. | ISO 26262 concept-phase goal for warning-availability hazard [Ref 8, Ref 9]. | ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001` | HARA/FTA/FMEA sign-off and vehicle warning test | `UC-HRN-01`, `UC-HRN-02` |
| `REQ-HRN-SF-002` | SYS.2 | TSR: horn enable shall use dual-inverted storage, E2E CRC + counter + Data-ID verification before actuation, and an SBC independent watchdog/hardware cut-off path; safe state = de-energised horn output with remaining alarm aspects active and Dem report. | Detect systematic/random faults and enforce FFI against QM chirp runnables per ISO 26262-9 [Ref 9]. | ASIL-B *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-004`, `REQ-BODY-ACC-007` | Fault injection on CRC, counter, dual-word, relay weld and watchdog | `UC-HRN-01`, `UC-HRN-05` |
| `REQ-HRN-SF-003` | SWE.1 | SSR: an absent heartbeat shall **not** assert horn output; pedestrian-alert or chirp requests shall never preempt a mandatory horn or armed alarm; E2E/SecOC rejection shall hold outputs de-energised and report `Dem` immediately, while the hardwired horn switch remains available. | Fail-silent on communication loss, fail-operational for the mandatory switch path. | ASIL-B *(illustrative)* | `REQ-BD-IF-004`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-HRN-01`, `UC-HRN-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-SE-001` | SYS.2 | CAN FD `HornCmd`, `ChirpReq`, `AlarmAudibleReq` and `PedestrianAlertReq` I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 11]. | Prevent nuisance horn spam and spoofed alarm/unset commands. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-HRN-02`, `UC-HRN-03` |
| `REQ-HRN-SE-002` | SWE.1 | Protected diagnostic writes to horn duty limits, acoustic calibration and alarm timing shall require `0x27` SecurityAccess or `0x29` Authentication first; HSM-backed key storage with anti-rollback counter — `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 12, Ref 13]. | Block unauthorised acoustic calibration and alarm disablement. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication-bypass and signed-rollback test | `UC-HRN-06` |
| `REQ-HRN-SE-003` | SWE.2 | Pedestrian-alert waveform updates and SOME/IP service offers shall be authenticated and role-bound; rate limiting and denial-of-service supervision shall bound acoustic nuisance while preserving the hardwired mandatory horn; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound external attack surface without blocking the safety path. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Penetration test on diagnostic and service ports | `UC-HRN-04`, `UC-HRN-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-DI-001` | SYS.2 | The horn function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 12, Ref 14]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-003` | UDS conformance suite and timing measurement | `UC-HRN-06` |
| `REQ-HRN-DI-002` | SWE.2 | LIN alert responders, where fitted, shall be reachable via UDSonLIN segmented transport on `0x3C`/`0x3D` with classic checksum, per-node NAD and functional NAD `0x7E` single-frame only; the commander shall detect schedule starvation [Ref 15, Ref 16]. | Reach siren/alert LIN nodes and support EOL checks. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | Gateway segmentation and starvation fault test | `UC-HRN-06` |
| `REQ-HRN-DI-003` | SWE.3 | DTCs shall store a snapshot of battery voltage, ambient/junction temperature, horn coil current, relay contact state, alarm state and SecOC/E2E failure counters; `0x31` RoutineControl shall cover horn self-test and acoustic check with checksummed NVM result *(DTC hex codes illustrative)* [Ref 12]. | Traceable diagnosis and EOL validation. | QM / P2 | `REQ-BD-DI-003`, `B1A50-13` [Ref 20] | Fault injection plus `0x19` snapshot readback | `UC-HRN-05`, `UC-HRN-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent outputs at a configuration gate rather than unconditional branching; invalid CRC defaults to mandatory-horn-only safe coding. | One binary across variants with deterministic fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-HRN-01`, `UC-HRN-04` |
| `REQ-HRN-CF-002` | SWE.2 | LDF, NAD tables, horn duty limits, alarm timing and siren/horn circuit mapping shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 4, Ref 15]. | Avoid frame collision and regulatory timing drift. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and bus schedule timing trace | `UC-HRN-02`, `UC-HRN-06` |
| `REQ-HRN-CF-003` | SWE.3 | Market coding shall select UN R28 / UN R116 or FMVSS 141 pedestrian-alert policy by data without forking safety mechanism source code; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 1, Ref 4, Ref 7, Ref 17]. | Regulatory compliance by configuration. | QM / ASIL-B horn *(illustrative)* | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-HRN-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, RTE-invoked `E2EXf` [Ref 10] and SecOC MAC + freshness value on horn, chirp and alarm commands [Ref 11]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-HRN-01`, `UC-HRN-02` |
| `REQ-HRN-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders and classic checksum for `0x3C`/`0x3D`; safety-relevant alert frames add a payload counter *(illustrative)* [Ref 15, Ref 16]. | Detect corrupted or stale alert data. | ASIL-B *(illustrative)* | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-HRN-02` |
| `REQ-HRN-IF-003` | SWE.1 | `HornCmd`, `AlarmAudibleReq` and `PedestrianAlertReq` over SOME/IP + SD / CAN FD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; timeout *(illustrative 300 ms; SD TTL 3 s assumption)* shall de-energise network-commanded outputs while retaining the hardwired horn switch. | Preserve fail-silent network state and local safety path. | ASIL-B *(illustrative)* | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and E2E status check | `UC-HRN-01`, `UC-HRN-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture; 24 V variant uses code E 10–32 V [Ref 17]. | Electrical stress survival without spurious or missing horn output. | ASIL-B *(illustrative)* | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-HRN-01` |
| `REQ-HRN-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 18]; EMC shall be qualified separately under **UN R10 07 series** (30 V/m 20–2000 MHz >90%, 10 V/m 2000–6000 MHz >90% for ALSE/vehicle methods) and CISPR 25 because ISO 16750-2 excludes EMC [Ref 7, Ref 19, Ref 17]. | RF immunity must not create spurious horn actuation or acoustic drop-out. | QM / P1 | `REQ-BD-EN-002`, `REQ-BD-EN-005` | LV 124 and UN R10 EMC test reports | `UC-HRN-01`, `UC-HRN-04` |
| `REQ-HRN-EN-003` | HWE | Horn relay/high-side drivers shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 18], detect coil open/short and relay weld, and thermally derate chirp duty before thermal shutdown *(thresholds illustrative)*. | Prevent relay weld, coil burnout and nuisance chirping. | ASIL-B *(illustrative)* | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber load test and current/contact-trip measurement | `UC-HRN-05` |

---
