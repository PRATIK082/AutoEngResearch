# D4 — Body, Comfort & Lighting: Spec Kit + V-Model Domain Specification

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Domain:** D4 — Body, Comfort & Lighting (`ECU-BD-*`, 29 canonical IDs)  
**Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Parent:** [book/01d-domain-ecu-vmodel/README.md](../README.md)  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 architecture derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [requirements catalogue](../../02-domains/body/04-requirements/requirements-catalogue.md) · [walk-away locking v-model](../../../specs/001-walk-away-locking/v-model/requirements.md)

**Scope and conformance intent.** This page derives the full unbroken V-Model chain for all 29 canonical D4 IDs from vehicle intent through ASN.1-free module and code-level constructs, using Spec Kit feature/test scaffolding plus the `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` artifact scheme. Prior canonical repository anchors are cited in every requirement row (`REQ-BODY-DOOR-014`, `REQ-BODY-WIN-001`..`010`, `REQ-BODY-EXT-011`, `REQ-BODY-SEAT-001`, `REQ-BODY-WIP-004`, `REQ-BODY-SYS-*`, `PP-BODY-001`, `PP-BODY-003`). Every unsourced numeric value is explicitly marked *(illustrative)* or *(assumption)*; normative regulatory and standard values are tagged with a reference number from `## References`.

---

## 1. Architecture thesis, placement gates and variant policy

D4 is a distributed, high-channel-count I/O domain: switches, latches, motors, LED matrices, heaters, wipers and optical/rain sensors. Under the zonal architecture the 29 canonical IDs are **logical ECU functions and software partitions allocated to four zonal controllers** (`ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`), not 29 separate metal enclosures. CAN FD provides zone access, LIN 2.2A / ISO 17987 provides deterministic sub-bus scheduling *[Ref 2, Ref 3]*, and 1000BASE-T1 + SOME/IP links the zones to `HPC-CENTRAL`, `HPC-ADAS` and `HPC-HMI` (the cockpit HMI host in the 01c baseline).

| Gate | Decision rule *(canonical baseline)* | D4 interpretation |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop | Conditional edge-node retention for local anti-pinch reversal and wiper stall cut-off when OEM HARA yields FTTI < 20 ms *(assumption)*; still physically hosted in the ZCU I/O island |
| **G2** | Regional I/O, power distribution, local actuation | Primary placement for all 29 D4 IDs: LIN master channels, high-side/eFuse outputs, H-bridges, local current and Hall acquisition |
| **G3** | Sensor fusion, optimisation, graphics, cloud/OTA orchestration | Vehicle policy on `HPC-CENTRAL` (access authority, welcome choreography, OTA campaign), ADB object fusion on `HPC-ADAS`, climate HMI on `HPC-HMI`; D4 clients consume the results |
| **G4** | Redundancy, portability, failover across hardware | Shared or peer-mirrored SWCs for `ECU-BD-DOOR`, `ECU-BD-BCM`, `ECU-BD-LCM`, `ECU-BD-SEAT`, crash-unlock path and adjacent-ZCU load takeover |
| **G5** | Certified supplier black box, legacy validated binary | Not used for D4 functional partitioning; legacy body binaries remain an explicit migration exception if certified unchanged |

**Variant codes (configuration requirement anchor).**

| Variant code | Meaning *(assumption)* | D4 configuration deltas |
|---|---|---|
| `VAR-CEV-001` | Compact electric vehicle | 2 front doors only; manual tailgate; reduced ambient channels; no rear climate zone; single-zone HVAC *(assumption)* |
| `VAR-PSUV-001` | Premium SUV | 4 powered doors with one-touch + anti-pinch, memory/massage front seats, panoramic roof + sunshade, kick tailgate, matrix ADB, multi-zone climate, fragrance/ioniser *(assumption)* |
| `VAR-CVAN-001` | Commercial van | 24 V electrical architecture option, reinforced wiper/horn duty, cargo-area interior lighting, simplified comfort and no sunroof *(assumption)* |

---

## 2. Use-Case Catalogue (UC-BD-*)

All ASIL labels, budgets, debounce values and currents in this catalogue are *(illustrative)* pending OEM HARA, thermal and parked-current validation, except explicitly tagged normative limits.

| Use case ID | Name | Trigger and preconditions | Lead canonical IDs | Safety / ASIL *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-BD-01` | Walk-away locking with ajar veto | All fobs outside interior zone, all latches closed, SecOC freshness valid | `ECU-BD-PEPS`, `ECU-BD-BCM`, `ECU-BD-DCM-FL/FR/RL/RR`, `ECU-BD-MIRROR`, `ECU-BD-HORN` | QM policy, ASIL A local veto; immobiliser type approval UN R162 / R116 Part IV (radio frequencies excluded by R116 para 1.9) | All doors locked within 2 s *(illustrative)*; mirror fold + chirp; `VETO_AJAR` suppresses lock if any latch not fully latched | `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| `UC-BD-02` | One-touch window close with anti-pinch reversal | Driver or passenger switch pull, KL15 RUN | `ECU-BD-DCM-FL/FR/RL/RR`, `ECU-BD-DOOR` | ASIL B *(illustrative)* until OEM HARA confirms ASIL A; UN R21 para 5.8.3 / GB 11552 / FMVSS 118 S5 | Stop and reverse before squeezing force exceeds 100 N in 4–200 mm zone *[Ref 9, Ref 10, Ref 11]*; reopen >=50 mm (UN R21/GB 11552) or >=125 mm / 200 mm rod clearance (FMVSS 118); child-lock inhibit on rear | `REQ-BODY-WIN-001`..`010`, `REQ-BODY-DOOR-001`..`010` |
| `UC-BD-03` | Adaptive driving beam with glaring-vehicle shading | `HPC-ADAS` object feed, ADB enabled, lamps healthy, ambient <7,000 lx | `ECU-BD-HLD-L/R`, `ECU-BD-LCM`, `ECU-BD-RLS` | ASIL B *(illustrative)* lighting availability; UN R48 / UN R149 / FMVSS 108, SAE J3069 <=2.5 s adaptation | E2E-protected bean shading at 20 ms cycle *(illustrative, control plane)* with regulatory adaptation <=2.5 s (~1.1 s NHTSA typical); on timeout, >7,000 lx ambient or driver fault fall back to compliant low beam | `REQ-BODY-EXT-011`, UN R48 *[Ref 1, Ref 2]* |
| `UC-BD-04` | Automatic wipers and automatic headlamps | `ECU-BD-RLS` rain/lux classification, auto mode selected | `ECU-BD-RLS`, `ECU-BD-WIPER`, `ECU-BD-LCM` | ASIL B (visibility) | Speed-mapped wipe with park position and winter park; lamp ON below lux threshold *(illustrative)*; stall cut-off on blocked wiper | `REQ-BODY-WIP-004`, `REQ-BODY-EXT-011` |
| `UC-BD-05` | Multi-zone climate and air-quality management | Cabin setpoint request from `HPC-HMI`, blower available | `ECU-BD-HVAC`, `ECU-BD-CLIM-Z`, `ECU-BD-AQ` | ASIL B (defrost), QM (air quality) | Blend-door and blower control, defrost request priority, PM/VOC dosing bounded by fragrance safety interlock | `REQ-BODY-HVAC-*`, `REQ-BODY-SYS-013` |
| `UC-BD-06` | Seat memory, massage, heating and easy-entry | Key-linked profile or seat switch, occupancy confirmed | `ECU-BD-SCM-D/P`, `ECU-BD-SCM-R`, `ECU-BD-SEAT`, `ECU-BD-COL` | ASIL B (motion supervision), QM (comfort) | Bounded seat travel, memory recall abort on obstruction, eFuse thermal foldback on heaters | `REQ-BODY-SEAT-001`, `REQ-BODY-SYS-023` |
| `UC-BD-07` | Power sunroof, sunshade and smart glass tint | Roof switch or comfort command, pinch strip healthy | `ECU-BD-SRF`, `ECU-BD-SUNSH`, `ECU-BD-SG` | ASIL B (sunroof anti-pinch), QM (shade/tint) | Stop and reverse on pinch threshold; tint ramp rate bounded; one-touch disabled when pinch sensor faulty | UN R21 para. 5.8 *[Ref 10]* |
| `UC-BD-08` | Power tailgate with kick gesture and height memory | Authenticated fob present, capacitive kick classified | `ECU-BD-KICK`, `ECU-BD-PTG`, `ECU-BD-PEPS` | ASIL B *(illustrative)*; QC/T 1210-2024 para 4.2.4 <=50 N strip / <=150 N bottom zone; FMVSS 118 excluded for liftgates by NHTSA interpretation | Authorised open/close, Hall height memory, obstruction pause or reversal of 50–100 mm *(illustrative)* then stop with DTC | `REQ-BODY-SYS-027` |
| `UC-BD-09` | Welcome and farewell lighting choreography | PEPS authenticated approach or lock/farewell event | `ECU-BD-IL`, `ECU-BD-AMB`, `ECU-BD-LCM`, `ECU-BD-SG` | QM | Constant-current LED ramp with parked-current cap; abort on low-voltage shed command | `REQ-BODY-EXT-011`, `REQ-BODY-SYS-029` |
| `UC-BD-10` | Crash unlock and emergency lighting | Crash signal from `ECU-CH-SRS` over CAN FD | `ECU-BD-BCM`, `ECU-BD-DCM-*`, `ECU-BD-IL`, `ECU-BD-LCM`, `ECU-BD-HORN` | ASIL B (escape path) | Bypass comfort authentication, unlock all latches, switch interior and hazard lamps ON, inhibit pinch-hazard close motors | `REQ-BODY-DOOR-010`, `REQ-BODY-SYS-020` |
| `UC-BD-11` | Cold-crank load shedding and low-voltage recovery | `ECU-EN-EFUSE` / `ECU-EN-PWR` shed order, ISO 16750-2 supply dip *[Ref 7]* | `ECU-BD-BCM`, `ECU-BD-PEPS`, `ECU-BD-LCM`, `ECU-BD-HVAC`, `ECU-BD-SCM-D/P/R` | QM / ASIL B *(illustrative)* lighting availability | Shed seats, blower, ambient and sunroof first; retain PEPS wake, lock state and exterior lighting; resync state after rail recovery; return to <100 µA per 12 V ECU parked sleep *(sourced target)* | `REQ-BODY-SYS-029`, ISO 16750-2 *[Ref 7]* |
| `UC-BD-12` | Diagnostics, calibration and signed A/B rollback | Authorised tester via DoIP or UDSonLIN `0x3C`/`0x3D` *[Ref 12]* | All 29 D4 IDs via four `ZCU-*` | QM / security-critical | `0x22` read, `0x27` SecurityAccess + `0x29` Authentication gate for `0x2E` writes, `0x31` calibration routines, `0x19`/`0x14` DTC, signed rollback keeps NVM lock state | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-028` |

---

## 3. Mandatory Requirement Types (8 structured tables, 35 rows)

Every row uses the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical existing ID. Values not sourced by a reference are *(illustrative)* or *(assumption)*.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BD-FN-001` | SYS.1 | The D4 domain shall execute walk-away locking only after all key fobs are localised outside the interior zone and all four latch switches report fully latched, issuing an ajar or handle veto locally. | Prevent lock-in and lock-on-ajar while meeting the 2 s *(illustrative)* vehicle budget. | QM policy / ASIL A veto *(illustrative)* / P1 | `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | HIL walk-away with latch bounce | `UC-BD-01` |
| `REQ-BD-FN-002` | SYS.1 | Power windows, sunroof and tailgate shall stop and reverse on obstacle detection before squeezing force exceeds 100 N *[Ref 10, Ref 11]* and reopen to a compliant position. | Normative pinch protection for auto-reversing systems. | ASIL B *(illustrative)* / P0 | `REQ-BODY-WIN-001`..`010`, `REQ-BODY-SYS-027`, UN R21 5.8 *[Ref 10]*, FMVSS 118 S5 *[Ref 11]* | Test-rod force bench + HIL | `UC-BD-02`, `UC-BD-08` |
| `REQ-BD-FN-003` | SYS.2 | On E2E-valid ADB shading request the left and right headlamp ECUs shall apply symmetric bean masks; on command loss, open load or driver over-temperature they shall fall back to compliant low beam. | Maintain legal road illumination and avoid asymmetric glare. | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, UN R48 *[Ref 1, Ref 2]* | Optics bench + bus fault injection | `UC-BD-03` |
| `REQ-BD-FN-004` | SWE.1 | On a validated SRS crash signal the body aggregate shall bypass comfort authentication, unlock all latches, enable interior/hazard lamps and inhibit closing motion on all pinch-hazard motors. | Preserve post-crash escape and visibility. | ASIL B *(illustrative)* / P0 | `REQ-BODY-DOOR-010`, `REQ-BODY-SYS-020` | Crash-signal HIL + vehicle test | `UC-BD-10` |
| `REQ-BD-FN-005` | SYS.1 | `ECU-BD-LCM` and `ECU-BD-HLD-L/R` shall meet UN R48 lighting timings: direction indicators 90 ± 30 flashes/min, light emission <=1 s and first extinction <=1.5 s after control operation, simultaneous stop-lamp activation, and emergency stop signal 4.0 ± 1.0 Hz in phase only above 50 km/h *[Ref 1]*. | Close normative gaps G-05 in the D4 web-evidence ledger. | QM / ASIL B *(illustrative)* / P0 | `REQ-BODY-EXT-011`, UN R48 6.5.9 / 6.7.7.1 / 6.23.7 *[Ref 1]* | Lighting timing bench + vehicle test | `UC-BD-03`, `UC-BD-09`, `UC-BD-10` |
| `REQ-BD-FN-006` | SYS.2 | `ECU-BD-HLD-L/R` shall switch ADB OFF above 7,000 lx ambient (UN R48 Rev.13 6.22.9.3.1.3; consolidated 09 series / 2026/2595 6.22.9.4.1.3 and 6.1.9.3.5), enforce a headlamp-cleaning interlock when dipped-beam objective luminous flux exceeds 2,000 lm per lamp (UN R45), and adapt to sudden glare within <=2.5 s (SAE J3069; ~1.1 s NHTSA measured typical); ADB E2E cycle/timeout remains the separate 20 ms / 100 ms control-plane budget *(illustrative)* *[Ref 1, Ref 2, Ref 15]*. | Separate regulatory adaptation time from bus control cycle (G-05). | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, UN R48 6.2.9.2 / 6.22.9.3.1.3 *[Ref 1, Ref 2]* | Optics bench + ADB glare test | `UC-BD-03`, `UC-BD-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BD-PT-001` | SYS.2 | Local anti-pinch detection-and-reaction interval (FHTI) shall be <= 200 ms *(illustrative)* and entirely within the ZCU/DCM I/O island, never depending on `HPC-CENTRAL` or Ethernet availability. | Keep pinch reaction local and bounded within FTTI. | ASIL B *(illustrative)* / P0 | `REQ-BODY-WIN-001`, `REQ-BODY-SYS-027`, ISO 26262-4 *[Ref 5]* | FHTI measurement on HIL | `UC-BD-02`, `UC-BD-07` |
| `REQ-BD-PT-002` | SYS.2 | ADB shading commands shall be cyclohexic at 20 ms *(illustrative)* with a 100 ms *(illustrative)* timeout before low-beam fallback; E2E Profile 2 counter and CRC shall be checked on every cycle. | Deterministic, fresh shading request. | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, AUTOSAR E2E *[Ref 6]* | Bus trace + counter-skip injection | `UC-BD-03` |
| `REQ-BD-PT-003` | SWE.2 | LIN 2.2A sub-buses shall run at 19.2 kbit/s typical within the normative 1–20 kbit/s range, 8-byte frames, single commander and up to 15 responders *[Ref 2, Ref 3]*; switch debounce shall be 20 ms *(illustrative)* and frame timeout 150 ms *(illustrative)*. | Deterministic low-cost sensor/actuator scheduling. | QM to ASIL B *(illustrative)* / P2 | `REQ-BODY-SYS-003`, `REQ-BODY-SYS-021`, ISO 17987 *[Ref 3]* | LIN schedule-timing measurement | `UC-BD-01`, `UC-BD-06` |
| `REQ-BD-PT-004` | NFR | Always-on 12 V D4 ECUs and ZCU sleep blocks shall target <100 µA per ECU at 12 V (and <500 µA at 24 V) *(sourced OEM target)*, with ZCU/edge allocation and periodic UWB ranging duty cycle set by OEM budget *(assumption)*; supersedes the earlier 25 mA illustrative aggregate. | Close parked-current gap G-01 in the D4 web-evidence ledger. | QM / P2 | `REQ-BODY-SYS-029`, LV 124 E-19 *[Ref 8]*, D4 web-evidence G-01 | LV 124 E-19 after 2 h soak | `UC-BD-11` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BD-SF-001` | SYS.1 | Safety Goal: the vehicle shall prevent body-motion pinch/trap injury and preserve legally required exterior lighting and emergency unlock under single-point faults in D4. | HARA-derived item-level safety goals. | ASIL B *(illustrative)* / P0 | `REQ-BODY-WIN-001`, `REQ-BODY-EXT-011`, ISO 26262-3 *[Ref 4]* | HARA, FTA, FMEDA | `UC-BD-02`, `UC-BD-03`, `UC-BD-10` |
| `REQ-BD-SF-002` | SYS.2 | TSR: dual-channel plausibility of motor current and Hall/pinch-strip feedback shall trigger immediate H-bridge cut-off and reversal within FHTI <= 200 ms *(illustrative)*; safe state = motor off / low beam / unlock permitted. | Independent hardware/software detection path prevents single-sensor stuck-at hazard. | ASIL B *(illustrative)* / P0 | `REQ-BODY-WIN-001`..`010`, `REQ-BODY-SYS-027`, ISO 26262-4 *[Ref 5]* | Fault injection on current sense and Hall | `UC-BD-02`, `UC-BD-08` |
| `REQ-BD-SF-003` | SWE.1 | SSR: safety-relevant enables shall use dual-inverted storage, E2E CRC/counter/Data-ID checks before actuation, and Dem reporting on any mismatch; freedom from interference shall isolate ASIL B runnables from QM comfort runnables. | ISO 26262 Part 6 Annex D/E style independence and FFI. | ASIL B *(illustrative)* / P0 | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, ISO 26262-9 *[Ref 5]* | Unit fault-injection + timing partition test | `UC-BD-02`, `UC-BD-12` |
| `REQ-BD-SF-004` | HWE | Hardware safety mechanism: eFuse overcurrent comparator, independent watchdog in the SBC, and hardware cut-off path for window/roof/tailgate H-bridges shall act without MCU software intervention when current exceeds the calibrated trip threshold *(illustrative)*. | Cover latent software faults and motor stall fire risk. | ASIL B *(illustrative)* / P0 | `REQ-BODY-SYS-023`, `REQ-BODY-SYS-027` | Bench short-circuit and stall test | `UC-BD-02`, `UC-BD-11` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BD-SE-001` | SYS.2 | PEPS UWB ranging shall enforce a distance-bound check against relay amplification and HRP UWB distance-reduction (ghost-peak) attacks via STS/CIR integrity and CIR plausibility; rolling-code replay, ranging inconsistency or LF antenna anomaly shall deny unlock/start and log a security event while retaining mechanical key fallback. Immobiliser type approval follows UN R162 / UN R116 Part IV; UN R116 para 1.9 excludes radio transmission frequencies, so UWB security is an ISO/SAE 21434 TARA workstream rather than a radio type-approval item. | Defeat relay and replay attacks on passive entry (G-06). | Security-critical / P0 | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-028`, D4 web-evidence G-06 | UWB relay and ghost-peak bench + replay injection | `UC-BD-01`, `UC-BD-12` |
| `REQ-BD-SE-002` | SYS.2 | CAN FD lock and ADB command I-PDUs shall be protected by AUTOSAR SecOC freshness counter and MAC via PduR/CSM; MACsec shall protect the 1000BASE-T1 backbone and SOME/IP comfort services. | Authenticity and freshness of actor commands. | Security-critical / P0 | `REQ-BODY-SYS-021`, AUTOSAR SecOC *[Ref 6]* | SecOC MAC corruption HIL | `UC-BD-01`, `UC-BD-03` |
| `REQ-BD-SE-003` | SWE.1 | Protected diagnostic writes to pinch thresholds, ADB calibration and PEPS antenna trims shall require `0x27` SecurityAccess or `0x29` Authentication first *[Ref 12]*; HSM-backed key storage and anti-rollback counter shall gate signed A/B ZCU images. | Align with ISO 14229-1:2020+ and UN R156 SUMS. | Security-critical / P1 | `REQ-BODY-SYS-028`, ISO 14229-1 *[Ref 12]* | Tester negative-response test + rollback test | `UC-BD-12` |
| `REQ-BD-SE-004` | SWE.2 | D4 SWCs shall not accept unauthenticated DoIP routing activation, UDSonLIN NAD spoofing or SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exposing key material. | Bound the diagnostic and service attack surface. | Security-critical / P1 | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-028` | Fuzz test on DoIP, SOME/IP-SD, LIN NAD | `UC-BD-12` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BD-DI-001` | SYS.2 | Each ZCU-hosted D4 function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP *[Ref 12]* with P2Server 50 ms, P2* 5000 ms and S3Server 5000 ms *(standard)*. | Common service and EOL diagnostic baseline. | QM / P1 | `REQ-BODY-SYS-021`, ISO 14229-1 *[Ref 12]* | UDS conformance suite | `UC-BD-12` |
| `REQ-BD-DI-002` | SYS.2 | LIN responders shall support UDSonLIN segmented transport via SID `0x3C`/`0x3D` and per-node NAD *[Ref 12]*; where a door DCU is itself LIN commander to smart window or rear nodes, the ZCU shall route DoIP/UDS to the DCU as diagnostic gateway and the DCU shall route to its leaf NADs, with schedule starvation detection at each commander. | Reach door, sensor and lighting slaves behind hierarchical LIN gateways (G-10). | QM / P1 | `REQ-BODY-SYS-021`, ISO 14229-7 *[Ref 12]* | UDSonLIN multi-frame ZCU-to-DCU-to-leaf gateway test | `UC-BD-12` |
| `REQ-BD-DI-003` | SWE.1 | D4 ECUs shall store DTCs with snapshot of battery voltage, ambient temperature, motor current and LIN node state for stall, open/short load, pinch reversal count, UWB/SecOC anomaly and lost communication `U0140` *(illustrative)*. | Field root-cause analysis for intermittents. | QM / P2 | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-028` | Fault injection + DTC snapshot check | `UC-BD-02`, `UC-BD-12` |
| `REQ-BD-DI-004` | SWE.3 | Calibration routines under `0x31` RoutineControl shall cover window anti-pinch learning, sunroof/tailgate pinch calibration, headlamp leveling and eFuse self-test, storing pass/fail and checksum in NVM *[Ref 12]*. | Traceable end-of-line and service calibration. | ASIL B *(illustrative)* / P1 | `REQ-BODY-WIN-001`, `REQ-BODY-SYS-027`, ISO 14229-1 *[Ref 12]* | EOL routine HIL test | `UC-BD-02`, `UC-BD-12` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BD-CF-001` | SYS.1 | Variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* from authenticated NVM and disable absent actuators (rear doors, sunroof, fragrance, rear climate) at configuration gate rather than by unconnected wiring. | Single binary family across variants. | QM / P1 | `REQ-BODY-SYS-013`, `REQ-BODY-SYS-028` | Variant matrix HIL | `UC-BD-05`, `UC-BD-12` |
| `REQ-BD-CF-002` | SWE.2 | LIN Description Files (LDF), NAD tables and schedule tables shall be variant-generated from the canonical D4 topology with unique NAD per responder and deterministic slot ordering *[Ref 2, Ref 3]*. | Avoid frame collision and diagnostic mis-addressing. | QM / P1 | `REQ-BODY-SYS-021`, LIN 2.2A *[Ref 2]* | LDF static check + bus trace | `UC-BD-01`, `UC-BD-12` |
| `REQ-BD-CF-003` | SWE.2 | Market coding shall select UN R21/R48 or FMVSS No. 118/101 reversal and telltale policy *[Ref 1, Ref 10, Ref 11]* without modifying safety mechanism source code. | Regulatory compliance by data, not forks. | ASIL B *(illustrative)* / P1 | `REQ-BODY-WIN-001`, `REQ-BODY-EXT-011` | Market-variant regulatory bench | `UC-BD-02`, `UC-BD-03` |
| `REQ-BD-CF-004` | SWE.3 | Crank load-shed order and eFuse trip curves shall be configuration data with CRC and default-to-safe fallback on invalid NVM; comfort loads shed before exterior lighting, PEPS wake and emergency unlock *(assumption)*. | Deterministic behaviour under corrupt calibration. | QM / ASIL B *(illustrative)* / P1 | `REQ-BODY-SYS-029`, LV 124 E-22 *[Ref 8]* | NVM CRC corruption test | `UC-BD-11` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BD-IF-001` | SYS.2 | CAN FD zone access shall use ISO 11898-1/-2 frames with AUTOSAR Com/PduR/CanIf, little-endian byte order unless service contract states otherwise, E2E Profile 1 or 2 and SecOC MAC on lock/lighting commands *(illustrative)*. | Interoperable, protected zone command transport. | ASIL B *(illustrative)* / P1 | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, AUTOSAR Com *[Ref 6]* | Bus trace + E2E/SecOC injection | `UC-BD-01`, `UC-BD-03` |
| `REQ-BD-IF-002` | SYS.2 | Zone-to-HPC comfort, power-mode and climate requests shall use SOME/IP + SOME/IP-SD over 1000BASE-T1 with MACsec *(illustrative)*; SOME/IP-SD TTL 3 s *(assumption)* and timeout shall hold last safe local state. | Service-oriented orchestration without actuator runaway. | QM / P1 | `REQ-BODY-SYS-013`, AUTOSAR CP *[Ref 6]* | SiL service-loss test | `UC-BD-05`, `UC-BD-09` |
| `REQ-BD-IF-003` | SWE.2 | Zone LIN frames shall be 1–8 data bytes with protected identifier and classic/enhanced checksum *[Ref 2, Ref 3]*; a payload frame counter shall supplement the LIN checksum for safety-relevant motion frames *(illustrative)*. | Detect stale and corrupted LIN responder data. | ASIL B *(illustrative)* / P1 | `REQ-BODY-SYS-021`, `REQ-BODY-WIN-001`, LIN 2.2A *[Ref 2]* | Checksum + counter fault injection | `UC-BD-02`, `UC-BD-06` |
| `REQ-BD-IF-004` | SWE.1 | Crash-unlock signal from `ECU-CH-SRS` shall be mapped with higher priority than comfort authentication and shall use independent E2E monitoring; absence of heartbeat shall not assert crash unlock. | Safety command must dominate yet reject spurious assertion. | ASIL B *(illustrative)* / P0 | `REQ-BODY-DOOR-010`, `REQ-BODY-SYS-020` | Priority arbitration and stuck-high test | `UC-BD-10` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BD-EN-001` | HWE | ZCU-hosted D4 electronics shall withstand ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / 60 s jump start, -14 V / 60 s reverse polarity and load dump per applicable test class *[Ref 7]*. | 12 V vehicle electrical stress survival. | QM / ASIL B availability / P0 | `REQ-BODY-SYS-029`, ISO 16750-2 *[Ref 7]* | ISO 16750-2 bench suite | `UC-BD-11` |
| `REQ-BD-EN-002` | HWE | Electrical and environmental qualification shall follow the applicable OEM derivation of LV 124 Part I E-01..E-23 (including E-17 short circuit, E-19 quiescent current, E-22 overcurrent) and Part II climatic/mechanical tests; EMC emission and immunity shall be verified separately under CISPR 25 / ISO 11452 and UN R10 *[Ref 8]*. | LV 124 is an electrical/environmental template, not an EMC standard. | QM / P1 | `REQ-BODY-SYS-029`, LV 124 *[Ref 8]* | LV 124 + EMC chamber | `UC-BD-11` |
| `REQ-BD-EN-003` | HWE | Matrix headlamp driver and seat-heater outputs shall derate current on junction-temperature rise and cut back to compliant low beam or heater duty limit before thermal shutdown *(threshold illustrative)*. | Prevent LED/seat thermal damage and legal lighting loss. | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, `REQ-BODY-SEAT-001` | Thermal chamber + derate curve | `UC-BD-03`, `UC-BD-06` |
| `REQ-BD-EN-004` | SYS.2 | During cold-crank dip the ZCU shall retain PEPS wake, confirmed lock state, compliant exterior lighting and emergency unlock, shedding seats, blower, ambient and sunroof loads first *(assumption)*; state resync shall complete before re-enabling motors. | Preserve safety and access while protecting battery start capability. | ASIL B *(illustrative)* / P0 | `REQ-BODY-SYS-029`, ISO 16750-2 *[Ref 7]* | Crank-profile HIL + low-voltage recovery | `UC-BD-11` |
| `REQ-BD-EN-005` | SYS.2 | ZCU failover shall distinguish **logic failover** (policy and low-current lamp/comfort state mirrored on a peer ZCU) from **I/O failover** (motor, heater and pinch-loop power stages cannot be host-swapped at runtime without duplicated high-side drivers), and shall prove the retained crash-unlock and compliant low-beam paths under ZCU reset or Ethernet loss. | Close failover reality gap G-11. | ASIL B *(illustrative)* / P0 | `REQ-BODY-SYS-020`, D4 web-evidence G-11 | Peer-ZCU reset HIL + safe-state proof | `UC-BD-10`, `UC-BD-11` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM -> SWE.4 with paired ATP / STP / ITP / UTP

Every gate requires `**Status**: Approved` before its paired test plan verifies the artefact; every `**Implements**:` directive names at least one development ID from the immediately preceding level (`DOM` → `SYS.1` → `HAZ` → `SYS.2` → `HWE` → `SWE.1` → `SWE.2` → `SWE.3` → `SWE.4`).

| Level | Development artifact / ID | `**Implements**:` directive (preceding level) | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-BD-001` | `**Implements**:` `DOM-BD-001` (root vehicle intent) | D4 domain intent: pinch/trap prevention, legal lighting and signalling, access security, comfort and parked-current policy across all 29 canonical IDs | `ATP-BD-001` (Acceptance Test Plan) | Vehicle-level regulatory and customer acceptance: UN R21, UN R48, FMVSS 118, walk-away, crash unlock | `REQ-BD-FN-001`, `REQ-BD-SF-001`, `UC-BD-01`..`12` | `**Status**: Approved` |
| `SYS.1` | `SYS1-BD-001` | `**Implements**:` `DOM-BD-001` | Vehicle-level functional and safety goals: anti-pinch <= 100 N *[Ref 9, Ref 10, Ref 11]*, UN R48 lighting timings, ADB fallback, crash unlock, 2 s walk-away *(illustrative)* | `ATP-BD-002` (Vehicle Acceptance) | HARA validation, vehicle test-track and regulatory witness | `REQ-BODY-DOOR-014`, `REQ-BODY-WIN-001`, `REQ-BODY-EXT-011`, `REQ-BD-FN-005` | `**Status**: Approved` |
| `HAZ` | `HAZ-BD-001` | `**Implements**:` `SYS1-BD-001` | HARA / FTA / FMEA for pinch, lighting availability, unlock, stall and UWB relay; provisional ASIL A/B pending OEM HARA | `ATP-BD-002`, `STP-BD-001` | ISO 26262 hazard review, FMEDA and TARA linkage | `REQ-BD-SF-001`, `REQ-BD-SE-001`, `UC-BD-02`, `UC-BD-10` | `**Status**: Approved` |
| `SYS.2` | `SYS2-BD-001` | `**Implements**:` `HAZ-BD-001`, `SYS1-BD-001` | Allocation to `ZCU-FL/FR/RL/RR`, CAN FD / LIN / 1000BASE-T1, TSRs, FTTI <= 200 ms *(illustrative)*, E2E and SecOC, G1–G4 gates, logic vs I/O failover | `STP-BD-001` (System Test Plan) | HIL network fault injection, FHTI timing, zone failover, low-voltage profile | `REQ-BD-PT-001`, `REQ-BD-SF-002`, `REQ-BD-SE-002`, `REQ-BD-EN-005` | `**Status**: Approved` |
| `HWE` | `HWE-BD-001` | `**Implements**:` `SYS2-BD-001` | H-bridges, eFuse groups, current/Hall/pinch-strip conditioning, LED matrix driver, UWB/BLE front-end, SBC watchdog, ISO 16750-2 / LV 124 design limits | `STP-BD-002` (Hardware Integration Test) | Bench electrical stress, short circuit, thermal derate, EMC pre-scan | `REQ-BD-SF-004`, `REQ-BD-EN-001`..`003` | `**Status**: Approved` |
| `SWE.1` | `SWE1-BD-001` | `**Implements**:` `SYS2-BD-001`, `HWE-BD-001` | Software safety requirements: dual-inverted enables, E2E CRC/counter/Data-ID, plausibility, Dem events, FFI, UDS `0x27`/`0x29` behaviour | `ITP-BD-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, diagnostic and safety mechanism verification | `REQ-BD-SF-003`, `REQ-BD-DI-003`, `REQ-BD-IF-004` | `**Status**: Approved` |
| `SWE.2` | `SWE2-BD-001` | `**Implements**:` `SWE1-BD-001` | AUTOSAR CP SWC partitioning, RTE/VFB ports, runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM mapping | `ITP-BD-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-BD-PT-003`, `REQ-BD-SE-004`, `REQ-BD-IF-001`..`003` | `**Status**: Approved` |
| `SWE.3` | `SWE3-BD-001` | `**Implements**:` `SWE2-BD-001` | Module/detailed design: runnable state machines, debounce filters, pinch estimator, bounded motor drive, error return codes | `UTP-BD-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET measurement | `REQ-BD-DI-004`, `REQ-BD-CF-004`, `UC-BD-02` | `**Status**: Approved` |
| `SWE.4` | `SWE4-BD-001` | `**Implements**:` `SWE3-BD-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init | `UTP-BD-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, compiler/optimisation check | `REQ-BD-SF-003`, `REQ-BD-SE-003` | `**Status**: Approved` |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-BD-001`..`035` | Requirement set (Section 3, 8 groups) | `**Implements**:` `DOM-BD-001`, `SYS1-BD-001`; drives `ATP-BD-001`/`002`, `HAZ-BD-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-BD-001`, `STP-BD-001`/`002` | System architectural design + system test specification | `**Implements**:` `HAZ-BD-001`, `SYS1-BD-001`; realises `SYS.2`/`HWE` | `STP` system + hardware integration | **Status**: Approved |
| `HAZ-BD-001` | HARA / FTA / FMEA for pinch, lighting, unlock, stall | `**Implements**:` `SYS1-BD-001`; feeds `SYS2-BD-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-BD-001`, `ITP-BD-001`/`002` | Software architectural design + integration test spec | `**Implements**:` `SYS2-BD-001`, `HWE-BD-001`, `SWE1-BD-001`; realises `SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-BD-001`, `UTP-BD-001`/`002` | Module design + unit test spec | `**Implements**:` `SWE2-BD-001`, `SWE3-BD-001`; realises `SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-BD-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-BD-F01` | Walk-away lock within 2 s *(illustrative)* after fobs outside and all doors closed; ajar veto suppresses locking | `REQ-BODY-DOOR-014`, `REQ-BD-FN-001` | `ATP-BD-002` vehicle test |
| `SYS.2` | `SYS2-BD-F01` | Allocate fob localisation to `ECU-BD-PEPS` + `HPC-CENTRAL`, latch qualification and veto to `ECU-BD-DCM-*`, command transport to SecOC-protected CAN FD + LIN | `REQ-BODY-SYS-021`, `REQ-BD-IF-001` | `STP-BD-001` HIL |
| `SWE.1` | `SWE1-BD-F01` | Require `LatchState == FULL_LATCH` and `HandleRelease == false` plus E2E/SecOC freshness before drive; two consecutive `LockResult OK` frames | `REQ-LWD-LATCH-004`, `REQ-LWD-LATCH-005` | `ITP-BD-001` SiL |
| `SWE.3` | `SWE3-BD-F01` | Latch qualification state machine with 20 ms *(illustrative)* debounce, dual-channel contradiction timer and veto return code | `REQ-LWD-LATCH-002`, `REQ-LWD-LATCH-003` | `UTP-BD-001` unit |
| `SWE.4` | `SWE4-BD-F01` | Static const state table, bounded loops, explicit enum init, CRC-checked NVM lock-state reconstruction | `REQ-LWD-LATCH-015`, `REQ-BD-SF-003` | `UTP-BD-002` static + unit |

### 4.4 Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-BD-S01` | Safety Goal: prevent body-motion pinch/trap injury and preserve legal lighting and emergency unlock | ASIL B *(illustrative)* / FTTI <= 200 ms *(illustrative)* | `REQ-BODY-WIN-001`, `REQ-BD-SF-001` | `ATP-BD-002`, `HAZ-BD-001` |
| `SYS.2` | `SYS2-BD-S01` | TSR: dual-channel current + Hall/pinch-strip plausibility, local H-bridge reversal, low-beam fallback, crash-unlock dominance | ASIL B *(illustrative)* / FHTI <= 200 ms *(illustrative)* | `REQ-BODY-SYS-027`, `REQ-BD-SF-002` | `STP-BD-001` fault injection |
| `SWE.1` | `SWE1-BD-S01` | SSR: E2E CRC/counter/Data-ID gate, dual-inverted enable word, FFI between ASIL B and QM runnables, Dem on mismatch | ASIL B *(illustrative)* | `REQ-BODY-SYS-020`, `REQ-BD-SF-003` | `ITP-BD-001` |
| `SWE.3` | `SWE3-BD-S01` | Module safety mechanism: pinch estimator with independent current comparator and reversal state machine | ASIL B *(illustrative)* / reaction <= 200 ms *(illustrative)* | `REQ-BODY-WIN-001`..`010` | `UTP-BD-001` |
| `SWE.4` | `SWE4-BD-S01` | Code-level safety guard: mirrored inverted enable bits, range-checked ADC scaling, bounded drive timer, safe-off default | ASIL B *(illustrative)* | `REQ-BD-SF-003`, `REQ-BD-SF-004` | `UTP-BD-002` MC/DC + static analysis |

### 4.5 Non-Functional / Interface Chain

| Level | ID | Timing / interface / resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-BD-N01` | Aggregate D4 quiescent current < 25 mA at 12 V *(illustrative)*; retained functions during crank dip | `REQ-BODY-SYS-029`, `REQ-BD-PT-004` | `ATP-BD-001` |
| `SYS.2` | `SYS2-BD-N01` | CAN FD 20–100 ms cycles, LIN 19.2 kbit/s typical *[Ref 2]*, SOME/IP-SD TTL 3 s *(assumption)*, E2E Profile 1/2 | `REQ-BD-PT-002`, `REQ-BD-PT-003`, `REQ-BD-IF-001` | `STP-BD-001` bus trace |
| `SWE.1` | `SWE1-BD-N01` | Signal timeout 300 ms *(illustrative)*, LIN frame timeout 150 ms *(illustrative)*, SecOC freshness window, Dem DTC snapshot | `REQ-BD-DI-003`, `REQ-BD-IF-003` | `ITP-BD-001` |
| `SWE.3` | `SWE3-BD-N01` | Runnable WCET budget <= 5 ms per 10 ms task *(illustrative)*, static RAM/ROM bounds, no dynamic allocation | `REQ-BD-PT-001` | `UTP-BD-001` WCET |
| `SWE.4` | `SWE4-BD-N01` | Explicit byte-order conversion and bit-field packing in Com/E2EXf glue; bounded ring buffers | `REQ-BD-IF-001`, `REQ-BD-IF-003` | `UTP-BD-002` static + unit |

### 4.6 Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| `DOM` | `DOM-BD-H01` | Regulatory scope UN R21, UN R48, FMVSS 118, UN R10, UN R155/R156 and OEM parked-current policy | `REQ-BD-EN-001`, `REQ-BD-FN-002` | `ATP-BD-001` |
| `SYS.1` | `SYS1-BD-H01` | Regional I/O and load termination allocated to four `ZCU-*` with local pinch FTTI | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-027` | `ATP-BD-002` |
| `SYS.2` | `SYS2-BD-H01` | G2 primary ZCU placement; G1 conditional edge island; G4 peer failover for crash unlock and lighting | `REQ-BD-SF-002`, `REQ-BD-SF-004` | `STP-BD-001` |
| `HWE.1` | `HWE1-BD-H01` | Sensor/actuator selection: Hall, current shunt, pinch strip, capacitive electrodes, optical rain/lux, LED matrix driver | `REQ-BD-EN-003`, `REQ-BD-SF-002` | `STP-BD-002` |
| `HWE.2` | `HWE2-BD-H01` | Hardware architecture: S32K3-class MCU *(illustrative, catalogue)*, SBC watchdog, eFuse array, LIN/CAN FD transceivers, 1000BASE-T1 PHY | `REQ-BD-EN-002`, `REQ-BD-SF-004` | `STP-BD-002` |
| `HWE.3` | `HWE3-BD-H01` | Hardware safety mechanisms: independent current comparator, hardware H-bridge disable, ISO 16750-2 / LV 124 protection | `REQ-BD-SF-004`, `REQ-BD-EN-001` | Bench fault insertion |

---

## 5. Function and Module Design + Working Concept

### 5.1 Block architecture (DOM / SYS.2 / HWE)

Diagram 1 traces `SYS1-BD-H01`, `SYS2-BD-001` and `HWE-BD-001`: vehicle orchestration, four zones, LIN sub-buses and local loads, including the direct hardware safe-state path.

```mermaid
flowchart TD
  subgraph ORCH["Vehicle orchestration layer G3"]
    HPC1["HPC-CENTRAL power mode access policy OTA"]
    HPC2["HPC-HMI HMI climate comfort"]
    HPC3["HPC-ADAS ADB shading request"]
    SRS["ECU-CH-SRS crash signal"]
  end
  subgraph NET["Backbone and zone access"]
    GW["1000BASE-T1 TSN and CAN FD gateway"]
    PWR["ECU-EN-EFUSE and ECU-EN-PWR load groups"]
  end
  subgraph ZONES["Four zonal controllers G2 primary"]
    ZFL["ZCU-FL front-left D4 functions"]
    ZFR["ZCU-FR front-right D4 functions"]
    ZRL["ZCU-RL rear-left D4 functions"]
    ZRR["ZCU-RR rear-right D4 functions"]
  end
  subgraph LOCAL["Zone LIN 2.2A sub-buses and local loads"]
    LIN1["LIN commander channels and UDSonLIN"]
    MOT["Window roof shade tailgate motors with Hall pinch"]
    LMP["LED matrix interior and ambient drivers"]
    SW["Switches latches mirrors seats HVAC blower"]
    SEN["RLS kick UWB BLE and air quality sensors"]
    SAFE["Hardware safe-state cut-off and eFuse trip"]
  end
  HPC1 --> GW
  HPC2 --> GW
  HPC3 --> GW
  SRS --> GW
  GW --> ZFL
  GW --> ZFR
  GW --> ZRL
  GW --> ZRR
  PWR --> ZFL
  PWR --> ZFR
  PWR --> ZRL
  PWR --> ZRR
  ZFL --> LIN1
  ZFR --> LIN1
  ZRL --> LIN1
  ZRR --> LIN1
  LIN1 --> MOT
  LIN1 --> LMP
  LIN1 --> SW
  LIN1 --> SEN
  ZFL --> SAFE
  ZRR --> SAFE
  SAFE --> MOT
```

### 5.2 Functional decision flow: authority, anti-pinch and safe fallbacks

Diagram 2 realises `REQ-BD-FN-001`, `REQ-BD-FN-002`, `REQ-BD-FN-003`, `REQ-BD-SF-002` and `REQ-BD-SF-004` in the SWE.1/SWE.3 algorithm chain.

```mermaid
flowchart TD
  REQ["Command from HMI PEPS sensor or ADB feed"] --> AUTH{"SecOC E2E and power-mode valid"}
  AUTH -->|"Invalid"| DENY["Ignore command and log security event"]
  AUTH -->|"Valid"| CRASH{"Crash or emergency signal"}
  CRASH -->|"Active"| EMERG["Unlock doors lamps on inhibit close motors"]
  CRASH -->|"Clear"| PINCH{"Pinch current Hall strip or stall threshold"}
  PINCH -->|"Detected"| REV["Cut H-bridge and reverse within FHTI"]
  REV --> DTC["Report Dem DTC and snapshot"]
  PINCH -->|"Clear"| VETO{"Ajar handle or child-lock veto"}
  VETO -->|"Veto"| SUPP["Suppress lock or close and report status"]
  VETO -->|"Clear"| DRV["Bounded actuator drive with end-of-travel cut-off"]
  DRV --> FB["Current Hall and switch feedback"]
  FB --> LAMP{"Lamp open short or thermal overrun"}
  LAMP -->|"Fault"| LOW["Fall back to compliant low beam"]
  LAMP -->|"Clear"| CONF["Confirm state over E2E and publish"]
  DTC --> SLEEPCHK{"Inactivity and sleep delay elapsed"}
  LOW --> SLEEPCHK
  CONF --> SLEEPCHK
  EMERG --> SLEEPCHK
  SUPP --> SLEEPCHK
  SLEEPCHK -->|"Yes"| SLEEP["Zone sleep with wake qualification"]
  SLEEPCHK -->|"No"| REQ
```

### 5.3 Interaction sequence: walk-away locking with ajar veto

Diagram 3 realises `REQ-BD-FN-001`, `REQ-BD-IF-001`, `REQ-BD-SE-002` and canonical `REQ-BODY-DOOR-014` (`SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`).

```mermaid
sequenceDiagram
  participant PEPS as "ECU-BD-PEPS and HPC-CENTRAL"
  participant ZCU as "ZCU-FL policy gateway"
  participant DCM as "ECU-BD-DCM-FL responder"
  participant LATCH as "Latch and lock actuator"
  participant MIR as "ECU-BD-MIRROR"
  participant DIAG as "Dem and HMI telltale"
  PEPS->>PEPS: "Confirm fobs outside UWB zone doors closed SecOC fresh"
  PEPS->>ZCU: "WalkAwayLockReq with counter and MAC"
  ZCU->>ZCU: "Verify E2E CRC counter Data-ID and SecOC MAC"
  ZCU->>DCM: "DDM_LockCmd frame with CRC and payload counter"
  DCM->>LATCH: "Sample primary secondary ajar and handle debounce 20 ms"
  alt Latch ajar or handle pulled
    DCM->>ZCU: "DDM_DoorStatus LockResult VETO_AJAR"
    ZCU->>DIAG: "Suppress walk-away confirm and report ajar status"
  else All latches fully latched
    DCM->>LATCH: "Bounded lock drive 350 ms with current cut-off"
    LATCH-->>DCM: "End-of-travel signature and locked latch state"
    DCM->>ZCU: "DDM_DoorStatus LOCKED with LockResult OK"
    ZCU->>PEPS: "Confirm lock within 2 s budget"
    DCM->>MIR: "Publish LockState LOCKED on local LIN"
    MIR->>MIR: "Auto-fold mirrors and dim glass"
    ZCU->>DIAG: "Log confirmation and chirp request to ECU-BD-HORN"
  end
```

### 5.4 Operational state machine (SWE.3)

Diagram 4 realises Section 5 operating modes and `REQ-BD-EN-004`, covering normal, degraded and safe states.

```mermaid
stateDiagram-v2
  [*] --> SLEEP
  SLEEP --> WAKE_AUTH : "PEPS or local switch wake pulse"
  SLEEP --> ACC_STANDBY : "Ignition wake"
  WAKE_AUTH --> RUN_ACTIVE : "Power mode RUN and access granted"
  WAKE_AUTH --> SLEEP : "Auth fail and wake timer expired"
  RUN_ACTIVE --> DOOR_MOVING : "E2E valid lock or motion command"
  DOOR_MOVING --> RUN_ACTIVE : "End-of-travel confirmed"
  DOOR_MOVING --> PINCH_or_TRAP : "Current Hall or pinch strip threshold"
  PINCH_or_TRAP --> RUN_ACTIVE : "Reversal complete and DTC stored"
  RUN_ACTIVE --> LIGHTING_RAMP : "Welcome farewell or ADB command"
  LIGHTING_RAMP --> RUN_ACTIVE : "Ramp complete or low-beam fallback"
  RUN_ACTIVE --> DEGRADED_ZONE : "LIN timeout eFuse trip or ZCU heartbeat loss"
  DEGRADED_ZONE --> RUN_ACTIVE : "Node recovery and state resync"
  RUN_ACTIVE --> SHED_LOW_VOLT : "Crank or low-voltage shed order"
  SHED_LOW_VOLT --> RUN_ACTIVE : "Rail recovered and state resynced"
  RUN_ACTIVE --> EMERGENCY : "Crash or HV isolation event"
  EMERGENCY --> RUN_ACTIVE : "Hazard cleared and diagnostic reset"
  RUN_ACTIVE --> SLEEP : "IG_OFF and inactivity sleep delay elapsed"
```

### 5.5 AUTOSAR Classic software architecture and SWC partition (SWE.2)

Diagram 5 realises `SWE2-BD-001`, `REQ-BD-IF-001`, `REQ-BD-SE-002` and `REQ-BD-SE-004` on the [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform) three-layer model (application, RTE, BSW) *[Ref 6]*.

```mermaid
flowchart LR
  subgraph APP["Application layer D4 SWCs"]
    SWC1["SWC-BD-PWRMODE and SWC-BD-CENTLOCK"]
    SWC2["SWC-BD-DCM-LATCH and SWC-BD-DCM-WIN"]
    SWC3["SWC-BD-ADB-BEAN and SWC-BD-LAMP-DIAG"]
    SWC4["SWC-BD-PINCH and SWC-BD-DIAG"]
  end
  subgraph RTE["RTE and VFB"]
    RTE1["RTE ports runnables and E2EXf invocation"]
  end
  subgraph BSW["Basic software"]
    COM["Com PduR CanIf LinIf SOME/IP"]
    SEC["SecOC CSM MACsec"]
    DIAG["Dcm Dem DoIP NvM"]
    IO["Dio Pwm Adc Gpt WdgIf"]
    MCAL["MCAL and complex drivers"]
  end
  subgraph HW["ZCU hardware"]
    PIN["High-side eFuse H-bridge LIN PHY"]
  end
  SWC1 --> RTE1
  SWC2 --> RTE1
  SWC3 --> RTE1
  SWC4 --> RTE1
  RTE1 --> COM
  RTE1 --> DIAG
  COM --> SEC
  SEC --> COM
  COM --> IO
  DIAG --> IO
  IO --> MCAL
  MCAL --> PIN
  PIN --> SWC4
```

**Logical module inventory (SWE.3 contracts).** All modules are statically allocated and mapped to scheduled runnables; safety runnables are partitioned from QM runnables for freedom from interference.

| Module / SWC family | Ports (RTE / VFB) | Runnable and scheduling | Internal data structures | Error handling and return codes |
|---|---|---|---|---|
| `SWC-BD-PWRMODE` / `SWC-BD-CENTLOCK` | `PowerModeReq`, `WalkAwayLockReq`, `LockResult`, `CrashUnlock` | 10 ms cyclic + event *(illustrative)* | Dual-inverted `LockAuthWord`, `PowerModeState` enum | `E2E_ERR`, `SEC_ERR`, `VETO_AJAR`, `DEGRADED` -> hold last safe lock state |
| `SWC-BD-DCM-LATCH` / `SWC-BD-DCM-WIN` | `LatchRaw[4]`, `MotorCurrent`, `HallPos`, `WinCmd`, `DoorStatus` | 10 ms cyclic, 5 ms safety task *(illustrative)* | Debounce counters, `PinchEstimator`, reversal timer, end-of-travel current signature | `PINCH_DET`, `STALL`, `OHMIC_FAULT` -> cut H-bridge, reverse, Dem event |
| `SWC-BD-ADB-BEAN` / `SWC-BD-LAMP-DIAG` | `AdbShadingMask`, `LampFaultBitmap`, `LowBeamFallback` | 20 ms cyclic *(illustrative)* | 8-bit/16-bit bean mask, thermal derate table, open-load bitmap | `E2E_ERR`, `TIMEOUT`, `THERMAL_DERATE`, `OPEN_LOAD` -> compliant low beam |
| `SWC-BD-PINCH` (roof, shade, tailgate) | `PinchStrip`, `MotorCurrent`, `DriveCmd`, `ReversalCmd` | 5 ms safety task *(illustrative)* | Filtered current sliding window, Hall no-progress counter | `PINCH_DET`, `SENSOR_FAULT` -> inhibit one-touch, manual sustained close only |
| `SWC-BD-DIAG` / `SWC-BD-SEC-IF` | UDS `0x22`/`0x2E`/`0x31`/`0x19` DID/RID ports, `SecEvent` | Event + 100 ms cyclic *(illustrative)* | DTC snapshot ring buffer, calibration CRC, security event counter | `NRC_CONDITIONS_NOT_CORRECT`, `NRC_SECURITY_ACCESS_DENIED`, `NVM_CRC_ERR` |

### 5.6 Code-level design guard (SWE.4, MISRA C:2025 / CERT C)

The following illustrative C pattern realises `SWE4-BD-S01` and `SWE4-BD-F01`: static storage, dual-inverted safety enable, bounded loop, E2E/Dem guard and safe-off default. No dynamic allocation and no unbounded recursion.

```c
/* SWE4-BD-S01: illustrative safety enable and pinch gate, MISRA C:2025 style */
#include <stdint.h>

#define BD_ENABLE_OK       UINT16_C(0xA55Cu)
#define BD_ENABLE_INVERSE  UINT16_C(0x5AA3u)
#define BD_CURRENT_MAX_MILLIAMP 30000u /* (illustrative) calibrated per mechanism */

typedef struct {
    uint16_t enable;
    uint16_t enable_inv;
    uint32_t e2e_counter;
    uint8_t  pinch_events;
} BdSafetyCtx;

static BdSafetyCtx bd_safety; /* static allocation, explicit zero-init */

static uint8_t Bd_EnableValid(const BdSafetyCtx *ctx)
{
    return ((ctx->enable == BD_ENABLE_OK) &&
            (ctx->enable_inv == BD_ENABLE_INVERSE)) ? 1u : 0u;
}

void Bd_PinchGate(uint32_t current_ma, uint32_t e2e_counter, uint8_t e2e_crc_ok)
{
    uint8_t i;

    if ((e2e_crc_ok == 0u) || (e2e_counter <= bd_safety.e2e_counter)) {
        bd_safety.enable = UINT16_C(0x0000u); /* safe-off on stale or corrupt command */
        bd_safety.enable_inv = UINT16_C(0x0000u);
        Dem_ReportErrorStatus(BD_DTC_E2E, DEM_EVENT_STATUS_FAILED); /* (illustrative) */
        return;
    }
    bd_safety.e2e_counter = e2e_counter;

    /* Bounded sampling and redundant plausibility window */
    for (i = 0u; i < 3u; ++i) {
        if (current_ma > BD_CURRENT_MAX_MILLIAMP) {
            bd_safety.enable = UINT16_C(0x0000u);
            bd_safety.enable_inv = UINT16_C(0x0000u);
            if (bd_safety.pinch_events < UINT8_MAX) {
                bd_safety.pinch_events++;
            }
            Dem_ReportErrorStatus(BD_DTC_PINCH, DEM_EVENT_STATUS_FAILED); /* (illustrative) */
            Bd_HBridgeReverse(); /* local safe reaction within FHTI */
            return;
        }
    }

    if (Bd_EnableValid(&bd_safety) == 0u) {
        Bd_HBridgeDisable();
        return;
    }
    Bd_HBridgeDriveBounded();
}
```

### 5.7 Failure-injection, diagnostics and OTA rollback sequence

Diagram 6 realises `REQ-BD-DI-002`, `REQ-BD-DI-003`, `REQ-BD-SE-003` and `REQ-BD-EN-004` across UDSonLIN, DoIP and signed update flow.

```mermaid
sequenceDiagram
  participant TST as "Authorised tester"
  participant DCM as "ECU-SY-DCM and ZCU gateway"
  participant SWC as "ECU-BD-DCM-FL SWCs"
  participant LIN as "LIN responder NAD"
  participant OTA as "ECU-SY-OTA and HSM"
  TST->>DCM: "DoIP routing activation and UDS 0x10 extended"
  TST->>DCM: "UDS 0x27 SecurityAccess or 0x29 Authentication"
  DCM-->>TST: "Seed or authentication challenge"
  TST->>DCM: "Key or certificate proof"
  DCM->>OTA: "Verify signature and anti-rollback counter"
  alt Authentication granted
    TST->>SWC: "UDS 0x22 read pinch calibration DID"
    SWC-->>TST: "DID value and CRC"
    TST->>SWC: "UDS 0x31 start anti-pinch learning routine"
    SWC->>LIN: "UDSonLIN 0x3C segmented request via NAD"
    LIN-->>SWC: "Current signature and reversal result"
    SWC-->>TST: "Routine result pass and NVM checksum"
  else Authentication denied
    DCM-->>TST: "Negative response security access denied"
    DCM->>DCM: "Log security event and block 0x2E writes"
  end
  OTA->>SWC: "Signed A/B slot install with rollback on power loss"
  SWC->>SWC: "Preserve CRC-checked NVM lock state and fail-safe outputs"
```

### 5.8 Working concept

1. **Power-up and state reconstruction.** `ZCU-*` boots signed firmware through HSM-verified A/B slot selection (`REQ-BD-SE-003`). D4 SWCs reconstruct last confirmed lock, mirror and light states from CRC-checked double-buffered NVM, defaulting to `AJAR_UNKNOWN` and safe-off on invalid data.
2. **Wake and mode arbitration.** PEPS LF/UWB, kick sensor, local switch matrix or CAN FD partial-networking wake qualifies in hardware before waking the zone; `HPC-CENTRAL` supplies power mode over SOME/IP with MACsec, while the ZCU holds last safe local state on timeout (`REQ-BD-IF-002`).
3. **Authority and command validation.** Every comfort, access and ADB command passes E2E CRC/counter/Data-ID and SecOC freshness/MAC checks at PduR/SecOC before RTE delivery (`REQ-BD-IF-001`, `REQ-BD-SE-002`). Crash-unlock from `ECU-CH-SRS` is independently E2E-monitored and takes priority over comfort authentication (`REQ-BD-IF-004`).
4. **Local safety loop.** Window, sunroof, sunshade and tailgate motion executes in the 5 ms safety task inside the ZCU/DCM I/O island. Motor current, Hall travel and pinch strip are plausibility-checked; a threshold breach cuts the H-bridge and reverses within FHTI <= 200 ms *(illustrative)*, independent of Ethernet or HPC (`REQ-BD-PT-001`, `REQ-BD-SF-002`, `REQ-BD-SF-004`).
5. **Actuator confirmation and diagnostics.** End-of-travel current signature, latch contacts and LED open/short bitmaps confirm the commanded state over two consecutive frames; failures raise Dem events with battery-voltage, temperature and current snapshot, mapped to UDS `0x19` (`REQ-BD-DI-003`).
6. **Lighting compliance.** `ECU-BD-HLD-L/R` receive ADB bean masks from `HPC-ADAS` via `ZCU-FL/FR`; symmetric arbitration, thermal derate, ADB OFF above 7,000 lx, >2,000 lm washer interlock, <=2.5 s SAE J3069 adaptation and 100 ms *(illustrative)* E2E timeout fallback guarantee a compliant low beam under UN R48 / UN R149 *[Ref 1, Ref 2]* (`REQ-BD-FN-003`, `REQ-BD-FN-005`, `REQ-BD-FN-006`). Direction indicators, stop lamps and ESS follow the UN R48 timing envelope *[Ref 1]*.
7. **Energy, sleep and failover.** Under crank dips or thermal stress, `ECU-EN-PWR`/`ECU-EN-EFUSE` shed seats, blower, ambient and sunroof first while retaining PEPS wake, lock state, exterior lighting and emergency unlock; parked sleep targets <100 µA per 12 V ECU *(sourced target)*. On ZCU heartbeat loss the peer ZCU enters `DEGRADED_ZONE` and takes over **logic failover** and low-current loads only; motor, heater and pinch-loop power stages are not host-swapped at runtime without duplicated drivers (`REQ-BD-EN-004`, `REQ-BD-EN-005`, G-01/G-11).
8. **Service and update lifecycle.** Authorised testers reach ZCU-hosted functions via DoIP and LIN responders via UDSonLIN `0x3C`/`0x3D`, routed through the ZCU ↔ door DCU ↔ leaf NAD diagnostic hierarchy where a DCU is LIN commander (G-10); `0x27`/`0x29` gates `0x2E` calibration writes and signed A/B rollback preserves lock state and fail-safe outputs (`REQ-BD-DI-001`..`004`, `REQ-BD-SE-003`).

### 5.9 Cross-domain signal and service contract

All cycles, timeouts, thresholds and byte orders below are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer -> consumer | Transport and protection | Cycle / timeout *(illustrative)* | Safe default |
|---|---|---|---|---|
| `PowerModeState`, `WelcomeEvent` | `HPC-CENTRAL` -> `ZCU-*` | SOME/IP + SD over 1000BASE-T1, MACsec + sequence counter | Event + 100 ms / 3 s SD TTL *(assumption)* | Hold last safe local state |
| `ClimateSetpoint`, `AmbientTheme` | `HPC-HMI` -> `ZCU-FL/RL` | SOME/IP + SD, sequence counter | 100 ms / 300 ms | Hold last comfort setting |
| `AdbShadingMask` | `HPC-ADAS` -> `ZCU-FL/FR` -> `ECU-BD-HLD-L/R` | CAN FD E2E Profile 2 + SecOC MAC, LIN bean commands | 20 ms control plane / 100 ms timeout; <=2.5 s SAE J3069 adaptation; ADB OFF >7,000 lx *[Ref 1, Ref 2]* | Compliant low beam |
| `CrashUnlockReq` | `ECU-CH-SRS` -> `ZCU-*` | CAN FD, independent E2E monitor, top priority | Event / 100 ms heartbeat | No spurious unlock on heartbeat loss |
| `WalkAwayLockReq`, `LockResult` | `ECU-BD-PEPS` -> `ZCU-FL` -> `ECU-BD-DCM-*` | CAN FD E2E Profile 1 + SecOC, LIN `DDM_LockCmd`/`DDM_DoorStatus` with payload counter | Event / 300 ms | `VETO_AJAR`, hold last confirmed lock state |
| `DoorAjar`, `LatchState`, `ChildLock` | `ECU-BD-DCM-*` -> `ECU-BD-BCM`, `HPC-CENTRAL` | LIN enhanced checksum + payload counter; CAN FD E2E | 20–100 ms / 150 ms LIN | Report `AJAR_UNKNOWN` as ajar |
| `RainIntensity`, `AmbientLux` | `ECU-BD-RLS` -> `ECU-BD-WIPER`, `ECU-BD-LCM` | LIN 2.2A scheduled frame + checksum *[Ref 2, Ref 3]* | 50 ms / 150 ms | Auto mode off, manual switch retained |
| `ShedCommand`, `EFuseTrip` | `ECU-EN-PWR` / `ECU-EN-EFUSE` -> `ZCU-*` | CAN FD E2E + hardware eFuse group | Event / 100 ms | Shed comfort first, keep safety loads |
| `UDS` `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` -> `ZCU-*` -> door DCU -> LIN NADs | DoIP + UDS `0x27`/`0x29` *[Ref 12]*, UDSonLIN `0x3C`/`0x3D` | P2 50 ms, P2* 5000 ms, S3 5000 ms *(standard)* | Deny writes, preserve local anti-pinch |
| `SignedImage`, `RollbackStatus` | `ECU-SY-OTA` / `ECU-SY-UCM` -> `ZCU-*` | HSM signature + anti-rollback counter | Campaign event | Golden slot boot, comfort safe-off |

---

## 6. Per-Canonical-ID Derivation (all 29 `ECU-BD-*` IDs)

Catalogue alignment: [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5 and [D4 derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) section 2. **All ASIL classes, gates, DTC hex codes, NAD allocations and signal names in this table are *(illustrative)* or *(assumption)* pending OEM HARA, TARA, network design and diagnostic specification**; `S32K3` is the catalogue SoC class *(illustrative)*. Every row maps to `G2` primary ZCU placement; `+G1` denotes a conditional local safety island if FTTI < 20 ms *(assumption)* and `+G4` denotes shared/peer-mirrored logic across ZCUs.

| ID | Role | Host | SoC class | Stack | SWCs | Safety *(illustrative)* | Gate | Signals / services | Failure modes / DTC *(illustrative)* |
|---|---|---|---|---|---|---|---|---|---|
| `ECU-BD-BCM` | Body control aggregate: power-mode distribution, central lock policy, alarm supervision | `ZCU-FL` / `ZCU-RL` | S32K3 | CAN FD, LIN, AUTOSAR CP | `SWC-BD-PWRMODE`, `SWC-BD-CENTLOCK`, `SWC-BD-ALARM`, `SWC-BD-DIAG` | ASIL-B | G2 + G4 | `PowerModeState`, `WalkAwayLockReq`, `CrashUnlockReq`, UDS `0x22`/`0x2E` | E2E/SecOC reject, relay latch, lost power mode; `U0140`, `B2215` |
| `ECU-BD-HVAC` | Blower, blend doors, recirculation, defrost request | `ZCU-FL` | S32K3 | LIN, CAN FD | `SWC-BD-BLOWER`, `SWC-BD-BLEND`, `SWC-BD-DEFROST`, `SWC-BD-DIAG` | ASIL-B (defrost) | G2 | `BlowerCmd`, `BlendPos`, `DefrostReq`, SOME/IP climate | Blower stall, stepper open load, overcurrent; `B2216` |
| `ECU-BD-PEPS` | Passive entry/start, UWB/BLE localisation, immobiliser (UN R162 / R116 Part IV; radio excluded by R116 para 1.9) | `ZCU-FL` | S32K3 + UWB/BLE | LIN, CAN FD, SecOC | `SWC-BD-UWB-RANGING`, `SWC-BD-KEYAUTH`, `SWC-BD-IMMO`, `SWC-BD-WAKE` | ASIL-B *(illustrative)* | G2 + G4 | `WalkAwayLockReq`, `KeyAuthStatus`, `WakeSource`, `0x27`/`0x29` auth | UWB range anomaly, ghost-peak distance reduction, replay, LF antenna fault; `B2213` |
| `ECU-BD-SEAT` | Seat aggregate: occupancy, position, heating/ventilation routing | `ZCU-FL/FR/RL/RR` | S32K3 | LIN, CAN FD | `SWC-BD-SEAT-ROUTE`, `SWC-BD-OCCUP`, `SWC-BD-HEATER`, `SWC-BD-DIAG` | ASIL-B | G2 + G4 | `OccupancyState`, `SeatHeatCmd`, `ShedCommand` | Heater short, occupancy plausibility, eFuse trip; `B2217` |
| `ECU-BD-SRF` | Sunroof tilt/slide, obstacle detection, anti-pinch reversal | `ZCU-FL` | S32K3 | LIN, CAN FD, anti-pinch | `SWC-BD-SRF-DRIVE`, `SWC-BD-SRF-PINCH`, `SWC-BD-SRF-POS`, `SWC-BD-DIAG` | ASIL-B | G2 + G1 | `RoofCmd`, `HallPos`, `PinchStrip`, `0x31` pinch learn | Pinch strip fault, reversal timeout, motor stall; `B2211` |
| `ECU-BD-PTG` | Power tailgate motor, latch, height memory, anti-pinch (QC/T 1210-2024 <=50 N strip / <=150 N bottom; FMVSS 118 excluded) | `ZCU-RR` | S32K3 | LIN, CAN FD, anti-pinch | `SWC-BD-PTG-DRIVE`, `SWC-BD-PTG-PINCH`, `SWC-BD-PTG-HEIGHT`, `SWC-BD-DIAG` | ASIL-B *(illustrative)* | G2 + G1 | `TailgateCmd`, `HeightMem`, `PinchStrip`, `KickAuth` | Stall, Hall no-progress, reversal failure; `B2211` |
| `ECU-BD-SG` | Electrochromic mirror and privacy glass tint ramp | `ZCU-FL` | S32K3 | LIN | `SWC-BD-TINT-RAMP`, `SWC-BD-AMBIENT-IN`, `SWC-BD-DIAG` | QM | G2 | `TintLevel`, `AmbientLux`, UDSonLIN `0x3C`/`0x3D` | HV tint driver fault, ramp stall; `B2218` |
| `ECU-BD-IL` | Dome, reading, footwell, courtesy and welcome fade | `ZCU-FL/RL` | S32K3 | LIN, CAN FD | `SWC-BD-IL-DIM`, `SWC-BD-IL-WELCOME`, `SWC-BD-IL-DIAG` | QM | G2 | `InteriorLampCmd`, `WelcomeEvent`, `ShedCommand` | LED open/short, overcurrent, dim ramp fault; `B2219` |
| `ECU-BD-DOOR` | Door control aggregate: lock/window/mirror/ajar policy | `ZCU-FL/FR/RL/RR` | S32K3 | LIN, CAN FD | `SWC-BD-DOOR-POLICY`, `SWC-BD-AJAR-VETO`, `SWC-BD-CHILDLOCK`, `SWC-BD-DIAG` | ASIL-B | G2 + G4 | `DDM_LockCmd`, `DDM_DoorStatus`, `ChildLockState` | Ajar veto contradiction, LIN timeout; `U0140`, `B2210` |
| `ECU-BD-WIPER` | Wiper speed mapping, park position, rain auto, wash, winter park | `ZCU-FL` | S32K3 | LIN, CAN FD | `SWC-BD-WIPER-SPEED`, `SWC-BD-WIPER-PARK`, `SWC-BD-WIPER-STALL`, `SWC-BD-DIAG` | ASIL-B | G2 + G1 | `WiperCmd`, `RainIntensity`, `ParkSwitch` | Motor stall, park switch stuck, washer pump fault; `B2214` |
| `ECU-BD-LCM` | Exterior lighting aggregate: lamps, turn/hazard, ADB routing and UN R48 timing monitor | `ZCU-FL` / `ZCU-RR` | S32K3 | LIN, CAN FD | `SWC-BD-LAMP-CTRL`, `SWC-BD-LAMP-DIAG`, `SWC-BD-TURN-HAZ`, `SWC-BD-ADB-ROUTE` | ASIL-B *(illustrative)* | G2 + G4 | `AdbShadingMask`, `LampFaultBitmap`, `HazardCmd`, UDS `0x19`; 90 ± 30/min indicator, <=1 s ON / <=1.5 s extinction, ESS 4 ± 1 Hz >50 km/h *[Ref 1]* | Lamp open/short, E2E timeout, thermal derate, timing violation; `B2212` |
| `ECU-BD-DCM-FL` | Door Control Module front-left: latch, lock, window anti-pinch, mirror, switches | `ZCU-FL` | S32K3 | LIN, CAN FD, UDSonLIN | `SWC-BD-DCM-LATCH`, `SWC-BD-DCM-WIN`, `SWC-BD-DCM-MIR`, `SWC-BD-DCM-DIAG` | ASIL-B | G2 + G1 | `DDM_LockCmd`, `DDM_DoorStatus`, `WinCmd`, `HallPos` | Window stall/pinch reversal count, ajar veto, NAD timeout; `B2210`, `U0140` |
| `ECU-BD-DCM-FR` | Door Control Module front-right: latch, lock, window anti-pinch, mirror | `ZCU-FR` | S32K3 | LIN, CAN FD, UDSonLIN | `SWC-BD-DCM-LATCH`, `SWC-BD-DCM-WIN`, `SWC-BD-DCM-MIR`, `SWC-BD-DCM-DIAG` | ASIL-B | G2 + G1 | `DDM_LockCmd`, `DDM_DoorStatus`, `WinCmd`, `HallPos` | Window stall/pinch reversal count, latch contradiction; `B2210`, `U0140` |
| `ECU-BD-DCM-RL` | Door Control Module rear-left: latch, lock, window anti-pinch, child lock | `ZCU-RL` | S32K3 | LIN, CAN FD, UDSonLIN | `SWC-BD-DCM-LATCH`, `SWC-BD-DCM-WIN`, `SWC-BD-CHILDLOCK`, `SWC-BD-DCM-DIAG` | ASIL-B | G2 + G1 | `DDM_LockCmd`, `ChildLockState`, `WinCmd`, `HallPos` | Pinch reversal, child-lock switch fault, LIN timeout; `B2210`, `U0140` |
| `ECU-BD-DCM-RR` | Door Control Module rear-right: latch, lock, window anti-pinch, child lock | `ZCU-RR` | S32K3 | LIN, CAN FD, UDSonLIN | `SWC-BD-DCM-LATCH`, `SWC-BD-DCM-WIN`, `SWC-BD-CHILDLOCK`, `SWC-BD-DCM-DIAG` | ASIL-B | G2 + G1 | `DDM_LockCmd`, `ChildLockState`, `WinCmd`, `HallPos` | Pinch reversal, eFuse trip, LIN node timeout; `B2210`, `U0140` |
| `ECU-BD-SCM-D` | Seat Control Module driver: memory, massage, lumbar, heated/ventilated, mirror link | `ZCU-FL` | S32K3 | LIN, CAN FD | `SWC-BD-SEAT-MEM`, `SWC-BD-SEAT-POS`, `SWC-BD-SEAT-MASSAGE`, `SWC-BD-DIAG` | ASIL-B | G2 + G1 | `SeatPosCmd`, `MemoryProfile`, `SeatHeatCmd` | Motor obstruction, memory sensor fault, heater overcurrent; `B2217` |
| `ECU-BD-SCM-P` | Seat Control Module passenger: memory, massage, heating, occupancy interface | `ZCU-FR` | S32K3 | LIN, CAN FD | `SWC-BD-SEAT-POS`, `SWC-BD-SEAT-HEAT`, `SWC-BD-OCCUP`, `SWC-BD-DIAG` | ASIL-B | G2 + G1 | `SeatPosCmd`, `OccupancyState`, `SeatHeatCmd` | Obstruction, occupancy contradiction, heater short; `B2217` |
| `ECU-BD-SCM-R` | Seat Control Module rear: heating, recline/fold, rear occupancy | `ZCU-RL` / `ZCU-RR` | S32K3 | LIN, CAN FD | `SWC-BD-SEAT-FOLD`, `SWC-BD-SEAT-HEAT`, `SWC-BD-OCCUP`, `SWC-BD-DIAG` | ASIL-B | G2 + G1 | `SeatFoldCmd`, `OccupancyState`, `ShedCommand` | Fold latch fault, heater overcurrent, LIN timeout; `B2217`, `U0140` |
| `ECU-BD-AMB` | Ambient lighting controller: RGB strips, theming, drive-mode sync | `ZCU-FL` | S32K3 | LIN | `SWC-BD-RGB-MIX`, `SWC-BD-THEME-SYNC`, `SWC-BD-DIAG` | QM | G2 | `RgbTheme`, `AmbientLampCmd`, UDSonLIN `0x3C`/`0x3D` | LED channel open/short, colour-mix fault, thermal limit; `B2219` |
| `ECU-BD-HLD-L` | Adaptive Matrix Headlight ECU left: ADB bean, DRL, turn, levelling | `ZCU-FL` | S32K3 + LED matrix driver | CAN FD, LIN | `SWC-BD-ADB-BEAN`, `SWC-BD-DRL-TURN`, `SWC-BD-LEVELING`, `SWC-BD-THERM-DERATE` | ASIL-B | G2 + G4 | `AdbShadingMask`, `LevelingCmd`, `LampFaultBitmap` | Matrix segment open/short, thermal overrun, ADB E2E timeout; `B2212` |
| `ECU-BD-HLD-R` | Adaptive Matrix Headlight ECU right: ADB bean, DRL, turn, levelling | `ZCU-FR` | S32K3 + LED matrix driver | CAN FD, LIN | `SWC-BD-ADB-BEAN`, `SWC-BD-DRL-TURN`, `SWC-BD-LEVELING`, `SWC-BD-THERM-DERATE` | ASIL-B | G2 + G4 | `AdbShadingMask`, `LevelingCmd`, `LampFaultBitmap` | Matrix segment open/short, asymmetric shading, thermal derate; `B2212` |
| `ECU-BD-CLIM-Z` | Multi-zone climate control: driver/passenger/rear setpoints and air distribution | `ZCU-FL` | S32K3 | LIN, CAN FD, SOME/IP | `SWC-BD-ZONE-SETPOINT`, `SWC-BD-AIR-DIST`, `SWC-BD-REAR-BRIDGE`, `SWC-BD-DIAG` | ASIL-B (defrost) | G2 + G3 client | `ClimateSetpoint`, `AirDistCmd`, `DefrostReq` | Blend-door stall, rear-zone LIN timeout, sensor plausibility; `B2216`, `U0140` |
| `ECU-BD-RLS` | Rain/light sensor: optical rain intensity, ambient lux, auto-wiper/auto-lamp | `ZCU-FL` | S32K3 | LIN, UDSonLIN | `SWC-BD-RAIN-CLASS`, `SWC-BD-LUX-CLASS`, `SWC-BD-LIN-IF`, `SWC-BD-DIAG` | ASIL-B *(illustrative; G-07: QM/ASIL-A sensor with safety decision in ZCU wiper/lighting path pending OEM HARA)* | G2 | `RainIntensity`, `AmbientLux`, LIN checksum + counter, 7,000 lx ADB cut-off input | Optical fouling, LIN timeout, implausible lux; `B2214`, `U0140` |
| `ECU-BD-MIRROR` | Mirror fold, dimming, heating and camera-mirror control | `ZCU-FL` / `ZCU-FR` | S32K3 | LIN, CAN FD | `SWC-BD-MIR-FOLD`, `SWC-BD-MIR-DIM`, `SWC-BD-MIR-HEAT`, `SWC-BD-DIAG` | QM / ASIL-B (fold pinch) | G2 + G1 | `MirrorFoldCmd`, `LockState`, `MirrorHeatCmd` | Fold obstruction, electrochromic fault, heater short; `B2220` |
| `ECU-BD-HORN` | Dual-tone horn and acoustic alert actuator | `ZCU-FL` | S32K3 | LIN, PWM | `SWC-BD-HORN-DRIVE`, `SWC-BD-ALERT-ARB`, `SWC-BD-DIAG` | ASIL-B | G2 | `HornCmd`, `ChirpReq`, `PedestrianAlertReq` | Relay weld, coil open/short, overcurrent; `B2221` |
| `ECU-BD-AQ` | Cabin PM/VOC sensing, fragrance dosing, ioniser | `ZCU-FL` | S32K3 | LIN, SOME/IP | `SWC-BD-PM-VOC`, `SWC-BD-FRAGRANCE`, `SWC-BD-IONISER`, `SWC-BD-DIAG` | QM | G2 + G3 client | `AirQualityIndex`, `FragranceCmd`, `IoniserState` | Sensor fault, dosing pump stall, ioniser HV leak; `B2222` |
| `ECU-BD-COL` | Steering column and wheel controls: stalks, paddle/switch matrix, column adjust | `ZCU-FL` | S32K3 | LIN, CAN FD | `SWC-BD-STALK-MUX`, `SWC-BD-COL-ADJ`, `SWC-BD-DRV-OVERRIDE`, `SWC-BD-DIAG` | ASIL-B | G2 + G1 | `StalkEvent`, `ColumnAdjCmd`, `DriverOverride` | Switch matrix short, column adjust obstruction, override lost; `B2223` |
| `ECU-BD-KICK` | Capacitive kick gesture detection and authentication gate | `ZCU-RR` | S32K3 | LIN, UDSonLIN | `SWC-BD-KICK-DSP`, `SWC-BD-KICK-AUTH-GATE`, `SWC-BD-WAKE`, `SWC-BD-DIAG` | QM | G2 | `KickGesture`, `WakeSource`, `KickAuth` | False-positive gesture, electrode fault, wake-source storm; `B2224` |
| `ECU-BD-SUNSH` | Power sunshade motor, pinch reversal, roof tint coordination | `ZCU-FL` | S32K3 | LIN, UDSonLIN | `SWC-BD-SUNSH-DRIVE`, `SWC-BD-SUNSH-PINCH`, `SWC-BD-DIAG` | QM (ASIL-B if trap hazard) | G2 + G1 | `SunshadeCmd`, `HallPos`, `PinchCurrent`, `TintLevel` | Motor stall, current pinch fault, Hall no-progress; `B2211` |

---

## Reality Cross-Check

- **29 canonical IDs are logical functions, not 29 metal boxes.** The catalogue superset (`USER-21..30`, `WEB-A17`, `WEB-B`, derived body extras) resolves to four zonal controllers plus LIN responders; `ECU-BD-DOOR` is an aggregate for `ECU-BD-DCM-FL/FR/RL/RR`. A given variant implements a subset (`VAR-CEV-001` excludes rear doors and sunroof). This aligns with the repository's `ecus/door-module/`, `ecus/seat-module/`, `ecus/bcm/` and `ecus/latch-window-driver/` evidence and `REQ-BODY-DOOR-014` (ASIL QM at vehicle policy level, 2 s budget, with an illustrative ASIL A local latch veto).
- **UDS service-number correction versus the 01c baseline.** The 01c D4 page labels `0x29` as SecurityAccess. Authoritative ISO 14229-1:2020+ defines `0x27` as SecurityAccess (seed/key) and `0x29` as Authentication (certificate/PKI based) *[Ref 12]*; this specification uses that corrected mapping and recommends updating the 01c text in a separate audit pass (out of scope for this file).
- **LIN terminology.** LIN 2.2A (2010) uses master/slave and specifies 1–20 kbit/s, up to 8-byte frames, single master with up to 15 slaves, 40 m bus length, LDF and diagnostic transport *[Ref 2]*. ISO 17987 Parts 1–4, 6, 7 were revised in 2025 and adopt commander/responder terminology with auto-addressing *[Ref 3]*. Both are cited; the D4 architecture uses commander/responder in prose while retaining `0x20`/`0x21` and `0x3C`/`0x3D` illustrative frames for continuity with the existing door-module package.
- **Normative versus illustrative numbers.** The 100 N pinch reversal threshold in the 4–200 mm opening zone and >=50 mm (UN R21 / GB 11552) or >=125 mm / 200 mm rod clearance (FMVSS No. 118 S5) reopening options are normative *[Ref 9, Ref 10, Ref 11, Ref 13]*; QC/T 1210-2024 adds tailgate <=50 N strip / <=150 N bottom limits and explicitly excludes liftgates from FMVSS 118 per NHTSA interpretation *[Ref 14, Ref 16]*. UN R48 consolidated 09 series (Supplement 3, entry into force 2 October 2026) fixes indicator 90 ± 30/min, <=1 s ON / <=1.5 s extinction, simultaneous stop lamps, ESS 4.0 ± 1.0 Hz >50 km/h, ADB OFF >7,000 lx and >2,000 lm washer interlock (UN R45), with SAE J3069 <=2.5 s ADB adaptation (~1.1 s NHTSA typical) *[Ref 1, Ref 2, Ref 15]*. ISO 16750-2:2023 supply code A 6–16 V, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity and load-dump classes are standard test conditions *[Ref 7]*. All ASIL assignments, FTTI/FHTI, 20 ms ADB control cycle, 2 s walk-away budget, debounce, NADs, DTC hex codes and currents remain *(illustrative)* / *(assumption)* pending OEM HARA, TARA, thermal and electrical validation; parked-current targets are sourced µA-class goals, not homologation limits *[Ref 17]*.
- **AUTOSAR release pinning.** AUTOSAR CP R24-11 / R25-11 citations here are release-pinned evidence for the specified BSW/E2E/SecOC features; R26-11 (2026-12-01) is the current release per the [protocol audit](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md).
- **LV 124 is not an EMC standard.** LV 124 Part I covers 12 V electrical tests (E-01..E-23 including E-19 quiescent current and E-22 overcurrent) and Part II covers mechanical/climatic/chemical/life tests; emissions and immunity must be qualified separately under CISPR 25, ISO 11452 and UN R10 *[Ref 8]*.
- **Web-evidence gap disposition (G-01..G-11):** see [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md). G-01 replaces mA-class parked-current targets with µA-class per-ECU targets (`REQ-BD-PT-004`); G-02 keeps the 29 IDs as logical functions allocated to ZCU partitions or persistent smart edge nodes; G-03 records that a published HARA yields ASIL A for unintended window closing, so blanket ASIL-B is provisional; G-04/G-05 add tailgate QC/T 1210-2024 limits and UN R48 / SAE J3069 lighting timings (`REQ-BD-FN-005`/`006`); G-06 splits UN R162/R116 immobiliser approval from UWB distance-bounding TARA; G-07 marks `ECU-BD-RLS` ASIL-B provisional with safety decision in the wiper/lighting path; G-08/G-09 split HVAC logic from blower/flap power electronics and bind eFuse channels to wire/I2t curves; G-10 adds the ZCU ↔ DCU ↔ leaf NAD diagnostic gateway; G-11 distinguishes logic from I/O failover (`REQ-BD-EN-005`).
- **Open calibration ledger.** OEM HARA to confirm ASIL A vs B for anti-pinch, ADB and horn; test-rod pinch calibration against UN R21, GB 11552, FMVSS 118 and QC/T 1210-2024; per-ECU µA parked-current allocation, UWB ranging duty cycle and sleep delay measured with LV 124 E-19 after 2 h soak; LIN schedules, NAD assignments and hierarchical UDSonLIN timing; eFuse trip curves and motor-start stagger; UWB/BLE zone geometry, STS/CIR integrity, rolling-code lifecycle and SecOC key provisioning; production DIDs/RIDs/DTC numbers; market-specific UN R48 / FMVSS 101 telltale priority.

---
`REQ-BD-FN-001`, `REQ-BD-SF-001`, `REQ-BD-CF-001` and the `PP-BODY-001`/`PP-BODY-003` patterns trace to `G5-005`, `G5-006`, `G5-007`, `G5-008`, `G2-003`, `G2-026`, `G2-039`, `W2-024` and `W2-027` on BCM load control, access-versus-safety timing, personalization variants, digital-key ranging, partial networking and NVM persistence.

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595) (accessed 2026-12-26).
2. UNECE. [UN Regulation No. 48, Revision 13](https://unece.org/sites/default/files/2024-12/R048r13e.pdf) and [Addendum 47 — R48 Rev.14/Amend.4 (AFS/ADB control signals, Driver Assistance Projection failure deactivation)](https://unece.org/sites/default/files/2024-09/R048r14am4e.pdf) (accessed 2026-12-26).
3. LIN-CiA. [LIN standards and specifications](https://lin-cia.org/standards) (LIN 2.2A PDF and ISO 17987 series); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
4. ISO. [ISO 26262 road vehicles — functional safety publication series](https://www.iso.org/publication/PUB200262.html) (accessed 2026-12-26).
5. ISO. [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) and [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html?browse=ics) (accessed 2026-12-26).
6. AUTOSAR. [Classic Platform overview](https://www.autosar.org/standards/classic-platform), [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [AUTOSAR_CP_TR_Methodology R24-11 (E2E Transformer)](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
7. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
8. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t — Part I: Electrical requirements and tests, 2013 public copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [testxchange LV 124 laboratory overview (E-01..E-23)](https://www.testxchange.com/magazine/lab-tests-lv-124) (accessed 2026-12-26).
9. EUR-Lex. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements (100 N, 200 mm rod, 50 mm reopen)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) (accessed 2026-12-26).
10. UNECE. [Addendum 20 — UN Regulation No. 21, interior fittings](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) (accessed 2026-12-26).
11. eCFR. [49 CFR 571.118 — FMVSS No. 118, power-operated window, partition and roof panel systems, S5 automatic reversal (100 N, 125 mm)](https://www.ecfr.gov/current/title-49/section-571.118) (accessed 2026-12-26).
12. ISO. [ISO 14229-1:2026 — UDS application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
13. GB 11552-2009, interior fittings and electric window/roof anti-pinch — https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf (accessed 2026-12-26).
14. QC/T 1210-2024, anti-pinch system for automobile (paras 4.1–4.2) — https://www.chinesestandard.net/PDF.aspx/QCT1210-2024 (accessed 2026-12-26).
15. SAE J3069 adaptive driving beam (<=2.5 s reaction time) and Federal Register 2022-02451 FMVSS 108 ADB final rule — https://www.sae.org/standards/j3069_201606-adaptive-driving-beam · https://www.federalregister.gov/documents/2022/02/22/2022-02451/federal-motor-vehicle-safety-standards-lamps-reflective-devices-and-associated-equipment-adaptive (accessed 2026-12-26).
16. NHTSA interpretation on power liftgates and FMVSS No. 118, and UN R116 Rev.1 / UN R162 immobiliser scope — https://www.nhtsa.gov/interpretations/powerliftgate · https://unece.org/sites/default/files/2023-09/R116r1e.pdf (accessed 2026-12-26).
17. TI low quiescent-current automotive design note SSZT115 (<100 µA per 12 V ECU target) — https://www.ti.com/lit/ta/sszt115/sszt115.pdf (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 architecture derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [walk-away locking v-model requirements](../../../specs/001-walk-away-locking/v-model/requirements.md).
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
