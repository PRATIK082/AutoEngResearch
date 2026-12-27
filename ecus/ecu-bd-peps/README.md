# ECU-BD-PEPS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-peps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-peps.md).

# ECU-BD-PEPS — Passive Entry / Passive Start & UWB Digital Key (Deep Per-ECU Dossier)

**Canonical ID:** `ECU-BD-PEPS` (Smart Key & Immobilizer / PEPS; `USER-23`)  
**Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `DOM` / `SYS.1` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Parent:** [book/01d-domain-ecu-vmodel/README.md](../README.md)  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md)

**Conformance note.** This dossier derives one canonical ECU function into three concrete AUTOSAR Classic software components (SWCs), a complete eight-type requirement set, and a bidirectional V-Model chain with paired `ATP` / `STP` / `ITP` / `UTP` artifacts. It uses the `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP` scheme of the locally installed `spec-kit-v-model` v0.7.2 extension (plain-code reference only; local-only tooling is never linked). All numeric values not taken from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-PEPS` is the local authority for passive access and immobiliser start authorisation on `ZCU-FL`. It is not a standalone metal box: per the canonical catalogue row, it is a `ZCU`-hosted function on `S32K3 + UWB/BLE` with `LIN, CAN FD, SecOC` and `ASIL-B` *(catalogue; ASIL pending OEM HARA confirmation)*. Its control loop proceeds through six phases:

1. **Sleep and wake qualification.** The ZCU stays in low-power sleep with LF wake antennas, BLE advertiser and UWB anchor front-ends duty-cycled *(assumption)*. A handle capacitive touch, LF wake response, BLE connection request or KL15 wake edge qualifies a wake; spurious RF energy and stuck handle inputs are debounced before any actuator path is armed *(illustrative: 20 ms debounce)*.
2. **Coarse localisation.** LF low-frequency field strength at multiple antennas (typically 6–8 antenna channels *(assumption)*) and BLE RSSI classify the key as outside / approach / interior zone. LF-only RSSI is treated as a hint, never as an authorisation proof.
3. **Fine ranging.** IEEE 802.15.4z HRP UWB double-sided two-way ranging (DS-TWR) with a Scrambled Timestamp Sequence (STS) derived from a shared secret by an AES-128 deterministic random bit generator measures distance to each exterior and interior anchor *[Ref 5, Ref 6]*. BPRF mode uses a nominal 64 MHz pulse repetition frequency; HPRF mode uses 124.8 MHz or 249.6 MHz mean PRF *[Ref 5]*. SS-TWR may be used only for non-security coarse timing; DS-TWR is required for distance bounding *(assumption)*.
4. **Authentication and relay-attack defence.** Cryptographic challenge-response over UWB/BLE/LF and a distance-bound gate (key within close proximity, i.e. less than 6 m per UN R116 para. 8.1.13 *[Ref 3]*) reject relay amplification, replay and signal amplification. Rolling-code and credential counters are monotonically persisted in HSM-backed NVM with anti-rollback; authentication failures emit security events to `ECU-SY-SEC` and never expose key material.
5. **Access actuation.** On a valid approach or lock decision, a SecOC-protected CAN FD command is sent to the zone gateway (`ZCU-FL`) and door modules `ECU-BD-DCM-FL/FR/RL/RR`, with LIN sub-bus distribution where applicable. Walk-away locking additionally requires all latches fully latched and no handle veto, preserving `REQ-BODY-DOOR-014` and `UC-BD-01` of the D4 domain.
6. **Immobiliser / passive start.** Push-button start is authorised only after fresh in-cabin localisation, key authentication and rolling-code verification. The immobiliser unsets by code interference with the start/engine control path rather than by a permanent override: UN R116 para. 8.3.1.1 permits interference by code of at least one control unit required for vehicle operation *[Ref 3]*, and para. 8.2.4 forbids a permanent override *[Ref 3]*. If no starter circuit action follows an unset event, the immobiliser returns to set within 5 minutes *[Ref 3, Ref 4]*. It never prevents brake release and never applies the brakes *[Ref 3]*.

### 1.2 Placement gate decision (G1–G5)

| Gate | Canonical rule | Decision for `ECU-BD-PEPS` | Rationale |
|---|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop | **Conditional local safety island inside `ZCU-FL`** *(assumption)* | Catalogued ASIL-B does not force a dedicated metal ECU, but start-authorisation and immobiliser-set fail-safe must remain local to `ZCU-FL` with an independent hardware start-enable gate, never dependent on `HPC-CENTRAL` or Ethernet availability *(assumption)*. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement** | LF wake drivers, UWB anchors, BLE radio, handle capacitive inputs, LIN/CAN FD transceivers and local power supervision are physically terminated at `ZCU-FL` (catalogue). |
| **G3** | Sensor fusion, optimisation, graphics, cloud/OTA orchestration | **Policy consumer, not owner** | `HPC-CENTRAL` owns digital-key provisioning policy, backend pairing, OTA campaign orchestration and security-event correlation; PEPS enforces authorisation locally so loss of central compute cannot unlock or start the vehicle *(assumption)*. |
| **G4** | Redundancy, portability, failover across hardware | **Peer-mirrored authorisation ledger** *(assumption)* | Minimum anti-rollback counter and immobiliser state are mirrored to `ZCU-FR` / `ECU-EN-PWR` over a SecOC-protected link so a `ZCU-FL` reset does not roll back a revoked key or lose start state. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only** | A legacy certified immobiliser binary may be retained unchanged during transition if its interface is wrapped behind the PEPS SecOC gateway; no new functionality is allocated to G5. |

### 1.3 Host, SoC class, stack and resource envelope

| Attribute | Specification | Basis |
|---|---|---|
| Host / placement | `ZCU-FL`, logical ECU partition (G2 primary) | Canonical catalogue |
| SoC class | `S32K3` + UWB/BLE radio front-end; UWB MAC/PHY typically a separate SPI/QSPI-attached transceiver *(assumption)* | Canonical catalogue; hardware assumption |
| Software stack | AUTOSAR Classic Platform (R24-11 / R23-11 baseline): Application SWCs, RTE/VFB, `Com`, `PduR`, `CanIf`, `LinIf`, `E2EXf`, `SecOC`, `CSM`, `CryIf`, `Crypto` (HSM), `Dcm`, `Dem`, `NvM`, `WdgIf`/SBC watchdog; SOME/IP client to `HPC-CENTRAL` for key policy and DoIP diagnostics *(illustrative)* | Protocol baseline; AUTOSAR SecOC *[Ref 7, Ref 8]* |
| Buses | CAN FD (ISO 11898-1/-2) zone access with SecOC MAC and E2E; LIN 2.2A / ISO 17987 for handle/antenna slave modules; 1000BASE-T1 to central compute *(illustrative)* | Canonical catalogue; D4 domain |
| Supply / electrical stress | 12 V system; ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / 60 s jump start, -14 V / 60 s reverse polarity; LV 124 E-01..E-23 electrical qualification; UN R10 EMC | Inherited D4 domain envelope; ISO 16750-2 / LV 124 / UN R10 baseline *(assumption pending bench plan)* |
| Power envelope | PEPS partition quiescent target < 3 mA at 12 V *(illustrative)* within ZCU-FL < 5 mA *(illustrative)*; active ranging peak 45 mA and 12 mA mean over a 2 s approach window *(illustrative)* | Marked illustrative |
| Thermal envelope | Ambient -40 to 85 C *(assumption)*; UWB/BLE front-end derate above 105 C junction and shutdown at 125 C junction *(illustrative)*; RF duty cycle bounded by applicable short-range device regulations *[Ref 4]* | Marked assumption / illustrative |
| Memory / CPU | Static RAM 64 KB, ROM/Flash 256 KB, peak CPU load 35 % of a 10 ms task budget *(illustrative)*; no dynamic allocation | Marked illustrative |

### 1.4 Variant applicability

| Variant code | PEPS configuration delta *(assumption)* | Configuration anchor |
|---|---|---|
| `VAR-CEV-001` | Compact electric vehicle: 2 exterior + 1 interior UWB anchor, 4 LF antenna channels, passive start enabled, no kick tailgate or rear proximity handles | `REQ-PEPS-CF-001` |
| `VAR-PSUV-001` | Premium SUV: 4 exterior + 2 interior UWB anchors, 8 LF antennas, tailgate kick and walk-away mirror fold, multi-device digital-key sharing with role-based revocation | `REQ-PEPS-CF-001`, `REQ-PEPS-CF-003` |
| `VAR-CVAN-001` | Commercial van: 24 V electrical option, 2 exterior + 1 interior anchor, reinforced handle debounce, passive start disabled on cargo-only derivatives, mechanical key fallback mandatory | `REQ-PEPS-CF-002` |

Variant coding is read from authenticated NVM with CRC and defaults to the least-featured safe configuration on invalid data; absent antennas are disabled at the configuration gate rather than by unconnected wiring *(assumption)*.

---

## 2. Use-Case Catalogue (`UC-PEPS-*`)

All ASIL labels, budgets and debounce/counter thresholds are *(illustrative)* unless tied to a cited primary source.

| Use case ID | Name | Trigger and preconditions | Lead SWCs / canonical IDs | Safety / Security *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-PEPS-01` | Passive approach unlock | Authenticated key physically approaches within close proximity (< 6 m *[Ref 3]*); handles intact; SecOC freshness valid | `SWC-PEPS-RANGING`, `SWC-PEPS-AUTH`; `ECU-BD-PEPS`, `ECU-BD-DCM-FL` | QM comfort / security-critical P0 | Unlock command issued within 1.5 s *(illustrative)* of valid handle touch; mirror unfold and welcome lighting via `ECU-BD-IL` | `REQ-BODY-DOOR-014`, `UC-BD-01` |
| `UC-PEPS-02` | Walk-away locking with ajar veto | All keys localised outside interior zone; all latches fully latched; no handle pull | `SWC-PEPS-RANGING`, `SWC-PEPS-IMMO`; `ECU-BD-PEPS`, `ECU-BD-BCM` | QM policy / ASIL A local veto *(illustrative)* | Lock within 2 s *(illustrative)*; `VETO_AJAR` or `VETO_HANDLE` suppresses lock and reports status | `REQ-BODY-DOOR-014`, `REQ-BD-FN-001`, `UC-BD-01` |
| `UC-PEPS-03` | Passive start and immobiliser unset | KL15 button press; key in cabin zone; fresh authentication; gear/brake state valid | `SWC-PEPS-AUTH`, `SWC-PEPS-IMMO`; `ECU-BD-PEPS`, `ECU-EN-PWR` | ASIL-B *(catalogue)* / security-critical P0 | Start-enable granted by code interference to powertrain control; immobiliser set again within 5 min if no starter action *[Ref 3, Ref 4]* | `ECU-BD-PEPS`, `REQ-BODY-SYS-028` |
| `UC-PEPS-04` | Relay-attack and replay defence | UWB STS correlation, DS-TWR consistency and rolling-code counter evaluated on every access or start attempt | `SWC-PEPS-RANGING`, `SWC-PEPS-AUTH` | Security-critical P0 | Distance-bound violation, STS mismatch or counter rollback denies unlock/start, stores security event and informs driver | `REQ-BD-SE-001`, `REQ-BODY-SYS-028` |
| `UC-PEPS-05` | Low-battery key, NFC and mechanical fallback | Key battery low or UWB/BLE radio fault; backup credential or mechanical blade presented | `SWC-PEPS-AUTH`, `SWC-PEPS-IMMO` | ASIL-B availability *(illustrative)* / security-critical P0 | Emergency start via LF/NFC backup transponder or mechanical blade; immobiliser unset only after equivalent authentication, never by override | `REQ-PEPS-FN-004`, UN R116 8.2.4 / 8.3.5 *[Ref 3]* |
| `UC-PEPS-06` | Digital-key provisioning, sharing and revocation | Primary user authorises a digital key via `HPC-CENTRAL` policy; signed credential and monotonic counter written to HSM NVM | `SWC-PEPS-AUTH`, `SWC-PEPS-IMMO` | Security-critical P0 | New key usable only after signed provisioning; revoked key rejected immediately; rollback attempt triggers security event and peer-mirror comparison | `REQ-PEPS-SE-003`, UN R116 8.1.11 / 8.1.12 / 8.2.11 *[Ref 3]* |
| `UC-PEPS-07` | Diagnostics, antenna trim calibration and signed update | Authorised tester via DoIP/UDS; `0x27` SecurityAccess or `0x29` Authentication before writes | All three SWCs; `ECU-BD-PEPS` | QM / security-critical P1 | `0x22` DID read, `0x2E` gated write, `0x31` antenna/RSSI calibration routine, `0x19`/`0x14` DTC, signed A/B image rollback preserving NVM key counters | `REQ-BD-DI-003`, `REQ-BD-SE-003`, `UC-BD-12` |

---

## 3. Mandatory Requirement Types (8 Tables, 32 Rows)

Every row follows the eight-column contract of the Requirement Decomposition Standard and cites a canonical existing ID. Values not from a primary source are marked *(illustrative)* or *(assumption)*.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PEPS-FN-001` | SYS.1 | The ECU shall localise each authenticated key into outside, approach or interior zone using coarse LF/BLE energy and UWB DS-TWR range to each configured anchor before issuing any passive access command. | Prevent single-sensor misclassification and enforce close-proximity bound | QM / security-critical P0 | `ECU-BD-PEPS`, `REQ-BD-FN-001`, UN R116 8.1.13 *[Ref 3]* | HIL anchor-matrix localisation + range sweep | `UC-PEPS-01`, `UC-PEPS-02` |
| `REQ-PEPS-FN-002` | SYS.2 | On valid approach and handle input the ECU shall emit a SecOC-protected unlock command to `ZCU-FL` and `ECU-BD-DCM-FL/FR/RL/RR`, and on walk-away shall emit lock only when all latches report full latch and no handle veto is active. | Meet walk-away locking policy without lock-on-ajar | QM policy / ASIL A veto *(illustrative)* / P1 | `REQ-BODY-DOOR-014`, `REQ-BD-FN-001`, `UC-BD-01` | HIL walk-away with latch bounce injection | `UC-PEPS-01`, `UC-PEPS-02` |
| `REQ-PEPS-FN-003` | SWE.1 | Passive start shall be authorised only when an authenticated key is in the interior zone, the challenge-response and rolling-code checks pass, and brake/gear/start-button plausibility is confirmed; the immobiliser shall unset by code interference and re-set within 5 min if no starter circuit action occurs. | Normative immobiliser unset/set and disablement behaviour | ASIL-B *(catalogue)* / P0 | `ECU-BD-PEPS`, UN R116 8.3.1.1 / 8.3.5.1.3 *[Ref 3]*, UN R97 32.5.1.3 *[Ref 4]* | Start-authorisation HIL + 5 min timer bench | `UC-PEPS-03` |
| `REQ-PEPS-FN-004` | SWE.1 | On UWB/BLE radio fault or low key battery the ECU shall permit an equivalent authenticated LF/NFC backup path and mechanical key fallback, while forbidding any permanent immobiliser override and forbidding brake application or brake-release prevention. | Preserve access and regulatory fail-safe behaviour | ASIL-B *(illustrative)* / P0 | `REQ-PEPS-FN-001`, UN R116 8.2.4 / 8.2.9 / 8.2.10 *[Ref 3]* | Backup-path HIL + brake-interlock bench | `UC-PEPS-05` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PEPS-PT-001` | SYS.2 | Wake-to-UWB-first-poll latency shall be at most 100 ms *(illustrative)*, a DS-TWR cycle with STS shall complete within 30 ms *(illustrative)*, and approach unlock decision shall complete within 1.5 s *(illustrative)* of valid handle touch. | Bounded customer-perceived response and deterministic ranging slot use | QM / P1 | `ECU-BD-PEPS`, `REQ-BD-PT-001` *(domain timing policy)* | Timestamped bus trace + RF chamber | `UC-PEPS-01` |
| `REQ-PEPS-PT-002` | SWE.2 | Ranging, authentication and immobiliser runnables shall be scheduled on a 10 ms cyclic task with WCET at most 3 ms per cycle *(illustrative)*; CAN FD access/start commands shall be cyclohexic at 20 ms with a 100 ms *(illustrative)* timeout before denial. | Freedom from interference and fresh command delivery | ASIL-B *(illustrative)* / P0 | `REQ-BD-PT-002`, AUTOSAR CP *[Ref 7]* | WCET measurement + counter-skip injection | `UC-PEPS-03` |
| `REQ-PEPS-PT-003` | SWE.1 | LF wake pulses and BLE advertiser intervals shall be duty-cycled to meet the parked-current target < 3 mA *(illustrative)* while wake latency remains within `REQ-PEPS-PT-001`; UWB STS correlation shall be checked on every HRP-ERDEV frame used for authorisation. | Parked-current policy plus cryptographic ranging integrity | QM / security-critical P1 | `REQ-BODY-SYS-029`, `REQ-BD-PT-004`, IEEE 802.15.4z *[Ref 5]* | Quiescent bench + STS fault injection | `UC-PEPS-01`, `UC-PEPS-04` |
| `REQ-PEPS-PT-004` | SWE.3 | Immobiliser start-authorisation reaction to a denied credential shall be at most 100 ms *(illustrative)* and strictly local to `ZCU-FL`; no Ethernet or `HPC-CENTRAL` round trip shall be in the denial path. | Bounded fail-safe independent of central compute | ASIL-B *(illustrative)* / P0 | `ECU-BD-PEPS`, ISO 26262-4 *(protocol baseline)* | Fault injection with backbone disconnected | `UC-PEPS-03`, `UC-PEPS-04` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PEPS-SF-001` | SYS.1 | Safety Goal: the immobiliser shall not unset unintentionally and shall not inhibit emergency brake release or apply brakes under single-point faults in `ECU-BD-PEPS`; passive unlock shall not occur from an unauthenticated or out-of-range source. | HARA-derived item safety and anti-theft integrity goals | ASIL-B *(catalogue; pending HARA)* / P0 | `ECU-BD-PEPS`, `REQ-BD-SF-001`, ISO 26262-3 *(protocol baseline)*, UN R116 8.2.5 / 8.2.9 / 8.2.10 *[Ref 3]* | HARA, FTA, FMEDA | `UC-PEPS-02`, `UC-PEPS-03` |
| `REQ-PEPS-SF-002` | SYS.2 | TSR: start-enable shall require dual-inverted authorisation words, independent freshness verification (SecOC MAC plus rolling-code counter) and interior-zone confirmation; safe state = immobiliser set, start-enable off, access commands suppressed. | Independent detection of single-channel stuck-at and spoofing faults | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, AUTOSAR SecOC *[Ref 7]* | Fault injection on range, MAC and enable word | `UC-PEPS-03`, `UC-PEPS-04` |
| `REQ-PEPS-SF-003` | SWE.1 | SSR: ASIL-B immobiliser runnables shall be partitioned from QM comfort runnables with freedom from interference, use E2E CRC/counter/Data-ID and SecOC freshness checks before actuation, and report Dem events on any mismatch. | ISO 26262 Part 6 Annex D/E style independence and FFI | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-003`, ISO 26262-6 *(protocol baseline)* | Unit fault injection + timing partition test | `UC-PEPS-03`, `UC-PEPS-07` |
| `REQ-PEPS-SF-004` | HWE | Hardware safety mechanism: independent SBC watchdog, supply undervoltage/overvoltage supervision and a hardware start-enable gate driven by a dual-inverted output pair shall force immobiliser-set on MCU fault without software intervention. | Cover latent software faults and stuck-high start enables | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-004`, `REQ-BODY-SYS-029` | Bench watchdog kick-out and supply dip test | `UC-PEPS-03`, `UC-PEPS-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PEPS-SE-001` | SYS.2 | UWB ranging shall enforce a distance-bound gate using STS-protected DS-TWR and require close proximity (< 6 m *[Ref 3]*); relay amplification, STS mismatch, ranging inconsistency or rolling-code replay shall deny unlock/start and log a security event while retaining mechanical key fallback. | Defeat relay, replay and distance-fraud attacks on passive entry | Security-critical P0 | `REQ-BD-SE-001`, `REQ-BODY-SYS-028`, UN R116 8.1.13 *[Ref 3]*, IEEE 802.15.4z *[Ref 5]* | UWB relay bench + replay injection | `UC-PEPS-04` |
| `REQ-PEPS-SE-002` | SWE.2 | CAN FD access and start-authorisation I-PDUs shall be SecOC-protected with DataToAuthenticator = Data Identifier \| secured Authentic I-PDU \| Complete Freshness Value and SecuredPDU = Authentic I-PDU \| truncated Freshness Value \| truncated Authenticator, generated by an HSM-backed CSM primitive. | Authenticity, integrity and replay protection on in-vehicle commands | Security-critical P0 | `REQ-BD-SE-002`, AUTOSAR SecOC *[Ref 7, Ref 8]* | SecOC MAC/freshness corruption HIL | `UC-PEPS-01`, `UC-PEPS-03` |
| `REQ-PEPS-SE-003` | SWE.1 | Digital-key credentials, STS keys and rolling-code counters shall reside in HSM-protected NVM with anti-rollback monotonic counters mirrored to a peer ZCU; credential provisioning, sharing and revocation shall require signed messages from the authorised policy owner; ISO/SAE 21434 TARA and cybersecurity requirements shall cover concept, development and operations. | Protect key lifecycle and meet UN R156 anti-rollback expectations | Security-critical P0 | `REQ-BODY-SYS-028`, `REQ-BD-SE-003`, ISO/SAE 21434 *[Ref 1, Ref 2]* | TARA audit + rollback and revocation test | `UC-PEPS-06` |
| `REQ-PEPS-SE-004` | SWE.2 | Diagnostic writes to antenna trims, proximity thresholds and key tables shall require `0x27` SecurityAccess or `0x29` Authentication first *[Ref 9]*; unauthenticated DoIP routing activation, SOME/IP service offers and LIN NAD spoofing shall be rejected; security events shall be forwarded to `ECU-SY-SEC` without exposing key material. | Bound diagnostic and service attack surface | Security-critical P1 | `REQ-BD-SE-004`, ISO 14229-1 *[Ref 9, Ref 10]* | Negative-response test + protocol fuzzing | `UC-PEPS-07` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PEPS-DI-001` | SYS.2 | The PEPS partition shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14`, `0x11` over DoIP with P2Server 50 ms, P2* 5000 ms and S3Server 5000 ms *(assumption: OEM diagnostic timing profile)*. | Common EOL and service diagnostic baseline | QM / P1 | `REQ-BD-DI-001`, ISO 14229-1 *[Ref 9, Ref 10]* | UDS conformance suite | `UC-PEPS-07` |
| `REQ-PEPS-DI-002` | SWE.1 | Gated services `0x27` SecurityAccess and `0x29` Authentication shall precede `0x2E` writes to proximity thresholds, antenna trims and key-slot tables; `0x31` RoutineControl shall cover LF antenna trim learning, UWB anchor distance-offset learning and rolling-code resynchronisation. | Traceable, protected calibration and key-service routines | Security-critical P1 | `REQ-BD-DI-004`, `REQ-BD-SE-003`, ISO 14229-1 *[Ref 9]* | Tester negative-response + routine HIL | `UC-PEPS-07` |
| `REQ-PEPS-DI-003` | SWE.1 | DTCs shall store a snapshot of battery voltage, ambient temperature, per-anchor UWB range, STS correlation margin, LF RSSI and SecOC freshness status for antenna open/short, ranging timeout, relay suspicion, counter rollback and lost communication `U0140` *(illustrative)*. | Field root-cause analysis for intermittents and fraud attempts | QM / P2 | `REQ-BD-DI-003`, `REQ-BODY-SYS-021` | Fault injection + DTC snapshot check | `UC-PEPS-04`, `UC-PEPS-07` |
| `REQ-PEPS-DI-004` | SWE.3 | Signed A/B image update and rollback shall preserve HSM-backed key counters and immobiliser state across reset; a rollback to an older anti-rollback epoch shall be refused and reported as a security event. | Align with UN R156 SUMS and key continuity | Security-critical P1 | `REQ-BD-SE-003`, `REQ-BODY-SYS-028` | Authenticated OTA + downgrade test | `UC-PEPS-06`, `UC-PEPS-07` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PEPS-CF-001` | SYS.1 | Variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* from authenticated NVM and disable absent UWB anchors, LF antennas, kick sensor and tailgate proximity functions at the configuration gate. | Single binary family across variants | QM / P1 | `REQ-BD-CF-001`, `REQ-BODY-SYS-028` | Variant matrix HIL | `UC-PEPS-01`, `UC-PEPS-07` |
| `REQ-PEPS-CF-002` | SWE.2 | LDF, NAD tables, UWB anchor ID map and CAN FD SecOC Data-ID list shall be variant-generated from the canonical topology; `VAR-CVAN-001` shall select the 24 V supply-class protection profile *(assumption)*. | Avoid frame collision, mis-addressing and wrong electrical profile | QM / P1 | `REQ-BD-CF-002`, LIN 2.2A *(domain baseline)* | Static config check + bus trace | `UC-PEPS-07` |
| `REQ-PEPS-CF-003` | SWE.2 | Market coding shall select UN R116/R97 or equivalent regional immobiliser and radio policy by data, including close-proximity threshold and emergency-start rules, without forking safety mechanism source code. | Regulatory compliance by data, not forks | ASIL-B *(illustrative)* / P1 | `REQ-BD-CF-003`, UN R116 / UN R97 *[Ref 3, Ref 4]* | Market-variant regulatory bench | `UC-PEPS-03`, `UC-PEPS-06` |
| `REQ-PEPS-CF-004` | SWE.3 | Wake duty cycle, proximity hysteresis and 5 min auto-set timer *(normative ceiling from UN R116 8.3.5.1.3 [Ref 3])* shall be calibrated data with CRC; invalid NVM shall default to conservative wake duty, minimum features and immobiliser-set. | Deterministic behaviour under corrupt calibration | ASIL-B *(illustrative)* / P0 | `REQ-BD-CF-004`, UN R116 8.3.5.1.3 *[Ref 3]* | NVM CRC corruption test | `UC-PEPS-03`, `UC-PEPS-05` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PEPS-IF-001` | SYS.2 | CAN FD zone access shall use ISO 11898-1/-2 with AUTOSAR Com/PduR/CanIf, little-endian byte order unless a service contract states otherwise, E2E Profile 1 or 2 and SecOC MAC on access/start I-PDUs *(illustrative)*. | Interoperable protected zone command transport | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-001`, `REQ-BODY-SYS-021`, AUTOSAR SecOC *[Ref 7]* | Bus trace + E2E/SecOC injection | `UC-PEPS-01`, `UC-PEPS-03` |
| `REQ-PEPS-IF-002` | SYS.2 | Key-policy and provisioning messages to `HPC-CENTRAL` shall use authenticated SOME/IP over 1000BASE-T1 with MACsec *(illustrative)*; service timeout shall hold last locally verified authorisation state and never default to unlock. | SOA orchestration without security downgrade | Security-critical P1 | `REQ-BD-IF-002` | SiL service-loss test | `UC-PEPS-06` |
| `REQ-PEPS-IF-003` | SWE.2 | UWB ranging frames shall follow IEEE 802.15.4z HRP-ERDEV BPRF/HPRF with STS packet configurations 0, 1 or 3 *[Ref 5]*; LF/BLE wake frames shall carry a frame counter and CRC in addition to PHY checksum *(illustrative)*. | Stale and corrupted measurement rejection | Security-critical P0 | `REQ-PEPS-SE-001`, IEEE 802.15.4z *[Ref 5]* | RF protocol conformance + replay bench | `UC-PEPS-01`, `UC-PEPS-04` |
| `REQ-PEPS-IF-004` | SWE.1 | Handle, LF antenna and UWB anchor responder signals over LIN/CAN FD shall publish range in centimetres and RSSI in dBm with explicit invalid/stale flags, timeout 150 ms *(illustrative)* and SecOC/E2E status exported to `Dem`. | Deterministic, typed, diagnosable sensor interface | QM / security-critical P1 | `REQ-BD-IF-003`, `REQ-BD-IF-004` | Signal boundary + timeout injection | `UC-PEPS-02`, `UC-PEPS-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PEPS-EN-001` | HWE | PEPS hardware inside `ZCU-FL` shall survive ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity and load dump per applicable test class. | 12 V vehicle electrical stress survival | QM / ASIL-B availability P0 | `REQ-BD-EN-001`, `REQ-BODY-SYS-029` | ISO 16750-2 bench suite | `UC-PEPS-03`, `UC-PEPS-05` |
| `REQ-PEPS-EN-002` | HWE | Electrical and environmental qualification shall follow OEM derivation of LV 124 Part I E-01..E-23 (including E-19 quiescent current) and Part II climatic/mechanical tests; EMC emission and immunity shall be verified under CISPR 25 / ISO 11452 and UN R10, and radio transmission frequency/power under applicable short-range device rules *[Ref 4]*. | Separate electrical, EMC and RF regulatory baselines | QM / P1 | `REQ-BD-EN-002`, UN R116 31.2 *[Ref 4]* | LV 124 + EMC chamber + RF type test | `UC-PEPS-01` |
| `REQ-PEPS-EN-003` | HWE | UWB/BLE front-end and LF antenna drivers shall derate TX duty cycle or output current on junction-temperature rise above 105 C and cut back before 125 C shutdown *(illustrative)* without changing the immobiliser-set state. | Prevent RF front-end damage and preserve immobiliser safety state | ASIL-B *(illustrative)* / P1 | `REQ-BD-EN-003`, `REQ-PEPS-SF-001` | Thermal chamber + derate curve | `UC-PEPS-03`, `UC-PEPS-04` |
| `REQ-PEPS-EN-004` | SYS.2 | During cold-crank dip the PEPS partition shall retain immobiliser-set state, key counter continuity and emergency LF/NFC start wake, shedding welcome lighting, BLE advertising and non-essential UWB anchors first *(assumption)*; state resync shall complete before re-enabling passive unlock. | Preserve access and anti-theft state while protecting start capability | ASIL-B *(illustrative)* / P0 | `REQ-BD-EN-004`, `REQ-BODY-SYS-029` | Crank-profile HIL + low-voltage recovery | `UC-PEPS-03`, `UC-PEPS-05` |

---

## 4. V-Model Chain and Paired Verification Artifacts

### 4.1 Level chain `DOM` -> `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-PEPS-001` | Domain intent: passive access, legal immobiliser behaviour, close-proximity digital keys, relay defence, key lifecycle and parked-current policy | `ATP-PEPS-001` (Acceptance Test Plan) | Vehicle-level acceptance: approach/lock/start UX, UN R116 / UN R97 immobiliser witness, anti-relay bench | `REQ-PEPS-FN-001`..`004`, `UC-PEPS-01`..`07` | **Approved** |
| `SYS.1` | `SYS1-PEPS-001` | Vehicle functional and safety goals: ASIL-B immobiliser integrity, < 6 m close proximity *[Ref 3]*, 2 s walk-away *(illustrative)*, no unintended unlock or brake interference | `ATP-PEPS-002` (Vehicle Acceptance) | HARA validation, type-approval track witness, relay/replay vehicle test | `REQ-PEPS-SF-001`, `REQ-PEPS-FN-002`, `REQ-PEPS-SE-001` | **Approved** |
| `SYS.2` | `SYS2-PEPS-001` | Allocation to `ZCU-FL`, UWB/LF/BLE antenna topology, CAN FD + LIN + SecOC, G2 primary with G1 local safety island and G4 peer counter mirror, TSRs and FTTI | `STP-PEPS-001` (System Test Plan) | HIL network/RF fault injection, timing budget, crank dip, ZCU failover | `REQ-PEPS-PT-001`, `REQ-PEPS-SF-002`, `REQ-PEPS-SE-002` | **Approved** |
| `HWE` | `HWE-PEPS-001` | UWB/BLE RF front-end, LF antenna drivers, handle interface, SBC watchdog, dual-inverted start-enable gate, HSM, ISO 16750-2 / LV 124 protection | `STP-PEPS-002` (Hardware Integration Test) | Bench electrical stress, antenna open/short, thermal derate, EMC pre-scan | `REQ-PEPS-SF-004`, `REQ-PEPS-EN-001`..`003` | **Approved** |
| `SWE.1` | `SWE1-PEPS-001` | Software safety and security requirements: distance bound, STS/rolling-code checks, SecOC freshness, dual-inverted enables, Dem events, FFI, UDS access gates | `ITP-PEPS-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, STS fault, diagnostic and safety-mechanism verification | `REQ-PEPS-SF-003`, `REQ-PEPS-SE-003`, `REQ-PEPS-DI-002` | **Approved** |
| `SWE.2` | `SWE2-PEPS-001` | AUTOSAR CP SWC partitioning (`SWC-PEPS-RANGING`, `SWC-PEPS-AUTH`, `SWC-PEPS-IMMO`), RTE/VFB ports, runnable scheduling, BSW Com/PduR/SecOC/CSM/Dcm/Dem/NvM mapping | `ITP-PEPS-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-PEPS-PT-002`, `REQ-PEPS-IF-001`, `REQ-PEPS-SE-002` | **Approved** |
| `SWE.3` | `SWE3-PEPS-001` | Module/detailed design: DS-TWR estimator, STS correlation gate, zone hysteresis, relay-detection state machine, immobiliser set/unset FSM, bounded UDS routines | `UTP-PEPS-001` (Unit Test Plan) | Unit boundary, fault injection, state/mc-dc coverage, WCET measurement | `REQ-PEPS-FN-003`, `REQ-PEPS-CF-004`, `REQ-PEPS-DI-004` | **Approved** |
| `SWE.4` | `SWE4-PEPS-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, mirrored inverted authorisation word, explicit init, CRC-checked NVM reconstruction | `UTP-PEPS-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, compiler/optimisation check | `REQ-PEPS-SF-003`, `REQ-PEPS-SE-004` | **Approved** |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-PEPS-001`..`032` | Requirement set (Section 3, 8 types) | Drives `ATP-PEPS-001`/`002`, `HAZ-PEPS-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-PEPS-001`, `STP-PEPS-001`/`002` | System architectural design + system test specification | Realises `SYS.1` / `SYS.2` / `HWE` | `STP` system + hardware integration | **Status**: Approved |
| `HAZ-PEPS-001` | HARA / FTA / FMEA for unintended unlock, unintended start, key rollback, denial of emergency access | Feeds `SYS1-PEPS-001` Safety Goal and `SYS2-PEPS-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-PEPS-001`, `ITP-PEPS-001`/`002` | Software architectural design + integration test spec | Implements `SWE.1` / `SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-PEPS-001`, `UTP-PEPS-001`/`002` | Module design + unit test spec | Implements `SWE.3` / `SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-PEPS-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-PEPS-F01` | Passive unlock/start only for authenticated key within close proximity; walk-away lock vetoed by ajar or handle | `REQ-PEPS-FN-001`, `REQ-BODY-DOOR-014` | `ATP-PEPS-002` vehicle test |
| `SYS.2` | `SYS2-PEPS-F01` | Allocate localisation to `SWC-PEPS-RANGING`, distance-bound and credential checks to `SWC-PEPS-AUTH`, start/immobiliser and diagnostics to `SWC-PEPS-IMMO`, transport to SecOC CAN FD + LIN | `REQ-PEPS-IF-001`, `REQ-PEPS-SE-002` | `STP-PEPS-001` HIL |
| `SWE.1` | `SWE1-PEPS-F01` | Require STS-valid DS-TWR range, rolling-code monotonicity, E2E/SecOC freshness and latch/handle veto clearance before emitting access or start command | `REQ-PEPS-FN-002`, `REQ-PEPS-FN-003` | `ITP-PEPS-001` SiL |
| `SWE.3` | `SWE3-PEPS-F01` | Zone classifier with hysteresis, DS-TWR outlier median filter, relay consistency check, immobiliser 5 min auto-set FSM | `REQ-PEPS-PT-001`, `REQ-BD-SE-001` | `UTP-PEPS-001` unit |
| `SWE.4` | `SWE4-PEPS-F01` | Static const zone tables, bounded anchor loop, explicit enum init, CRC-checked NVM counter reconstruction, safe-off default | `REQ-PEPS-CF-004`, `REQ-PEPS-SF-003` | `UTP-PEPS-002` static + unit |

### 4.4 Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-PEPS-S01` | Safety Goal: no unintentional immobiliser unset, no unintended passive unlock, no brake interference | ASIL-B *(catalogue)* / reaction at most 100 ms *(illustrative)* | `REQ-PEPS-SF-001`, `ECU-BD-PEPS` | `ATP-PEPS-002`, `HAZ-PEPS-001` |
| `SYS.2` | `SYS2-PEPS-S01` | TSR: dual-inverted start-enable word, independent SecOC freshness and rolling-code check, interior-zone confirmation; safe state = immobiliser set | ASIL-B *(illustrative)* | `REQ-PEPS-SF-002` | `STP-PEPS-001` fault injection |
| `SWE.1` | `SWE1-PEPS-S01` | SSR: E2E CRC/counter/Data-ID and SecOC freshness gate, FFI between ASIL-B and QM runnables, Dem on mismatch | ASIL-B *(illustrative)* | `REQ-PEPS-SF-003` | `ITP-PEPS-001` |
| `SWE.3` | `SWE3-PEPS-S01` | Module safety mechanism: mirrored inverted authorisation latch with independent watchdog-triggered set path | ASIL-B *(illustrative)* / at most 100 ms *(illustrative)* | `REQ-PEPS-PT-004` | `UTP-PEPS-001` |
| `SWE.4` | `SWE4-PEPS-S01` | Code-level safety guard: inverted dual-word storage, range-checked UWB timestamp scaling, bounded retry counter, safe-off default | ASIL-B *(illustrative)* | `REQ-PEPS-SF-003`, `REQ-PEPS-SF-004` | `UTP-PEPS-002` MC/DC + static analysis |

### 4.5 Non-Functional / Interface Chain

| Level | ID | Timing / interface / resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-PEPS-N01` | Parked current < 3 mA *(illustrative)*; retained immobiliser-set and emergency wake during crank dip | `REQ-PEPS-PT-003`, `REQ-PEPS-EN-004` | `ATP-PEPS-001` |
| `SYS.2` | `SYS2-PEPS-N01` | CAN FD 20 ms cyclohexic *(illustrative)*, SecOC MAC on access/start I-PDUs, LIN 19.2 kbit/s typical *(domain baseline)*, UWB BPRF/HPRF STS *[Ref 5]* | `REQ-PEPS-PT-002`, `REQ-PEPS-IF-001`, `REQ-PEPS-IF-003` | `STP-PEPS-001` bus + RF trace |
| `SWE.1` | `SWE1-PEPS-N01` | Signal timeout 150 ms *(illustrative)*, command timeout 100 ms *(illustrative)*, SecOC freshness window, DTC snapshot | `REQ-PEPS-DI-003`, `REQ-PEPS-IF-004` | `ITP-PEPS-001` |
| `SWE.3` | `SWE3-PEPS-N01` | Runnable WCET at most 3 ms per 10 ms task *(illustrative)*, static RAM 64 KB / ROM 256 KB *(illustrative)*, no dynamic allocation | `REQ-PEPS-PT-002` | `UTP-PEPS-001` WCET |
| `SWE.4` | `SWE4-PEPS-N01` | Explicit little-endian byte-order conversion and bit-field packing in Com/SecOC glue; bounded ring buffers | `REQ-PEPS-IF-001`, `REQ-PEPS-SE-002` | `UTP-PEPS-002` static + unit |

### 4.6 Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| `DOM` | `DOM-PEPS-H01` | Regulatory scope UN R116 / UN R97 immobiliser and digital-key provisions, UN R155/R156, UN R10, ISO 16750-2, LV 124 | `REQ-PEPS-EN-001`, `REQ-PEPS-FN-003` | `ATP-PEPS-001` |
| `SYS.1` | `SYS1-PEPS-H01` | Regional UWB/LF/BLE sensing and local start-authorisation gate allocated to `ZCU-FL` | `REQ-PEPS-FN-001`, `REQ-PEPS-SF-001` | `ATP-PEPS-002` |
| `SYS.2` | `SYS2-PEPS-H01` | G2 primary ZCU placement, G1 conditional local safety island, G4 peer counter mirror | `REQ-PEPS-SF-002`, `REQ-PEPS-SE-003` | `STP-PEPS-001` |
| `HWE.1` | `HWE1-PEPS-H01` | UWB HRP-ERDEV transceiver, BLE radio, LF antenna drivers, capacitive handle input, NFC backup reader *(assumption)* | `REQ-PEPS-IF-003`, `REQ-PEPS-FN-004` | `STP-PEPS-002` |
| `HWE.2` | `HWE2-PEPS-H01` | `S32K3`-class MCU with HSM, SBC watchdog, dual-inverted start-enable gate, CAN FD/LIN transceivers, 1000BASE-T1 PHY *(illustrative)* | `REQ-PEPS-EN-002`, `REQ-PEPS-SF-004` | `STP-PEPS-002` |
| `HWE.3` | `HWE3-PEPS-H01` | Independent hardware start-enable cut-off, supply supervision, antenna open/short protection, ISO 16750-2 / LV 124 protection | `REQ-PEPS-SF-004`, `REQ-PEPS-EN-001` | Bench fault insertion |

### 4.7 Paired test coverage matrix

| Test artifact | Level | Fault / scenario stimulus | Pass criterion |
|---|---|---|---|
| `ATP-PEPS-001` / `002` | `DOM` / `SYS.1` | Approach, walk-away, passive start, relay amplification, revoked key, 5 min auto-set | Vehicle outcomes conform to UN R116 / UN R97 and OEM acceptance budgets *[Ref 3, Ref 4]* |
| `STP-PEPS-001` | `SYS.2` | Anchor loss, CAN FD SecOC MAC corruption, `HPC-CENTRAL` loss, crank dip, peer ZCU reset | Immobiliser stays set on denial; no unlock from stale or unauthenticated frames |
| `STP-PEPS-002` | `HWE` | ISO 16750-2 dips, antenna short/open, thermal soak, watchdog kick-out | Dual-inverted hardware gate forces start-enable off without MCU intervention |
| `ITP-PEPS-001` / `002` | `SWE.1` / `SWE.2` | E2E counter skip, freshness window violation, STS mismatch, UDS gated-write bypass | RTE/SWC/BSW reject command and report Dem event; FFI timing maintained |
| `UTP-PEPS-001` / `002` | `SWE.3` / `SWE.4` | Out-of-range timestamps, counter wrap, NVM CRC corruption, MC/DC and static analysis | Bounded loops, no dynamic allocation, safe-off default, coverage targets met |

---

## 5. Global Architecture and Working Concept Diagrams

### 5.1 ECU context and hardware/software block architecture (SYS.2 / HWE / SWE.2)

Diagram 1 realises `SYS2-PEPS-001`, `HWE-PEPS-001` and `REQ-PEPS-IF-001`..`004`: vehicle policy above, zonal RF/antenna front-end below, and the three application SWCs on AUTOSAR CP with a direct hardware start-enable safe path.

```mermaid
flowchart TD
  subgraph POLICY["G3 policy and orchestration"]
    HPC["HPC-CENTRAL key policy provisioning OTA"]
    SEC["ECU-SY-SEC security event collector"]
  end
  subgraph ZONE["G2 ZCU-FL host S32K3 plus UWB BLE"]
    subgraph APP["AUTOSAR CP application SWCs"]
      RNG["SWC-PEPS-RANGING LF UWB localisation"]
      AUTH["SWC-PEPS-AUTH crypto relay defence"]
      IMMO["SWC-PEPS-IMMO immobiliser start UDS"]
    end
    RTE["RTE and VFB ports runnables E2EXf"]
    BSW["Com PduR CanIf LinIf SecOC CSM Crypto Dcm Dem NvM WdgIf"]
    HSM["HSM key store monotonic counters"]
    SAFE["Dual-inverted hardware start-enable gate and SBC watchdog"]
  end
  subgraph RF["Antennas and front-ends"]
    UWB["UWB HRP-ERDEV anchors exterior and interior"]
    BLE["BLE wake and digital key radio"]
    LF["LF wake antenna drivers and handle capacitive input"]
    NFC["NFC backup and mechanical key path"]
  end
  subgraph BUS["Zone networks and actors"]
    CAN["CAN FD zone access SecOC MAC"]
    LIN["LIN 2.2A handle and antenna responders"]
    DCM["ECU-BD-DCM-FL FR RL RR door locks"]
    PWR["ECU-EN-PWR and powertrain start interface"]
    GW["1000BASE-T1 to HPC-CENTRAL"]
  end
  HPC --> GW
  GW --> RTE
  RTE --> SEC
  UWB --> RNG
  BLE --> RNG
  LF --> RNG
  NFC --> AUTH
  RNG --> AUTH
  AUTH --> IMMO
  IMMO --> RTE
  RTE --> BSW
  BSW --> HSM
  IMMO --> SAFE
  SAFE --> PWR
  BSW --> CAN
  BSW --> LIN
  CAN --> DCM
  LIN --> DCM
  CAN --> GW
```

### 5.2 End-to-end access and start decision flow (FR / ALG / SEC)

Diagram 2 realises `REQ-PEPS-FN-001`..`004`, `REQ-PEPS-SE-001` and `REQ-PEPS-SF-002`, showing decision gates, safe-state branch and sleep return. Diagram timing values are *(illustrative)* except the 5 min auto-set ceiling sourced to UN R116 *[Ref 3]*.

```mermaid
flowchart TD
  WAKE["Wake from LF BLE handle or KL15"] --> D1{"Wake debounce and supply valid"}
  D1 -->|"No"| SLEEP["Return to low-power sleep"]
  D1 -->|"Yes"| RANGE["UWB DS-TWR with STS and LF coarse scan"]
  RANGE --> D2{"STS valid and range within close proximity"}
  D2 -->|"No"| DENY["Deny access and record security event"]
  D2 -->|"Yes"| D3{"Rolling code monotonic and credential valid"}
  D3 -->|"No"| DENY
  D3 -->|"Yes"| D4{"Passive start request or access request"}
  D4 -->|"Start"| D5{"Interior zone brake gear and SecOC fresh"}
  D5 -->|"No"| SAFE["Immobiliser set and start-enable off"]
  D5 -->|"Yes"| GRANT["Dual-inverted start-enable and code interference unset"]
  D4 -->|"Access"| D6{"Latch ajar or handle veto or walk-away"}
  D6 -->|"Veto"| VETO["Suppress lock or unlock and report status"]
  D6 -->|"Approach"| UNLOCK["SecOC unlock command to door modules"]
  D6 -->|"Walk-away"| LOCK["SecOC lock command after all latches full latch"]
  DENY --> D7{"Backup LF NFC or mechanical path valid"}
  D7 -->|"Yes"| GRANT
  D7 -->|"No"| SAFE
  GRANT --> AUTO["5 min auto-set timer when no starter action"]
  UNLOCK --> DIAG["Publish status and Dem snapshot"]
  LOCK --> DIAG
  VETO --> DIAG
  SAFE --> DIAG
  AUTO --> DIAG
  DIAG --> SLEEP
```

---

## 6. Per-SWC Design

### 6.1 `SWC-PEPS-RANGING` — LF/UWB Ranging & Key Localisation

**Responsibility.** Acquire LF RSSI, BLE RSSI, handle capacitive state and IEEE 802.15.4z HRP-ERDEV UWB DS-TWR ranges with STS, filter outliers and classify each key into `OUTSIDE`, `APPROACH` or `INTERIOR` zones with hysteresis *[Ref 5, Ref 6]*. Owns antenna health supervision and range plausibility; never decides authorisation alone.

#### 6.1.1 Block architecture (SWE.2)

Diagram 3 traces `SWE2-PEPS-001`, `REQ-PEPS-IF-003` and `REQ-PEPS-PT-001`.

```mermaid
flowchart LR
  subgraph IN["Sensor ports via RTE"]
    UWBIN["UWB timestamp and STS correlation port"]
    LFIN["LF RSSI and handle capacitance port"]
    BLEIN["BLE RSSI and link quality port"]
    CFG["Variant anchor map and trim DID port"]
  end
  subgraph MOD["SWC-PEPS-RANGING internal modules"]
    PRE["Timestamp scaling range validity and CRC check"]
    DS["DS-TWR estimator per anchor"]
    MED["Median filter and LOS NLOS plausibility"]
    ZONE["Zone classifier with hysteresis timer"]
    ANT["Antenna open short and timeout monitor"]
  end
  subgraph OUT["Published ports"]
    RANGEOUT["Per-key per-anchor range cm and quality"]
    ZONEOUT["Zone enum confidence and freshness"]
    DIAGOUT["Dem antenna and ranging events"]
  end
  UWBIN --> PRE
  LFIN --> PRE
  BLEIN --> PRE
  CFG --> ZONE
  PRE --> DS
  DS --> MED
  MED --> ZONE
  PRE --> ANT
  ANT --> DIAGOUT
  ZONE --> ZONEOUT
  MED --> RANGEOUT
```

#### 6.1.2 Decision flowchart (SWE.1 / SWE.3)

Diagram 4 realises `REQ-PEPS-FN-001`, `REQ-PEPS-IF-004` and `REQ-PEPS-SE-001`; the 30 ms median window and 50 ms zone debounce are *(illustrative)*.

```mermaid
flowchart TD
  START["Receive frame batch from configured anchors"] --> C1{"Frame CRC counter and STS correlation pass"}
  C1 -->|"No"| REJECT["Discard frame and increment anomaly counter"]
  C1 -->|"Yes"| C2{"DS-TWR timestamps within physical window"}
  C2 -->|"No"| REJECT
  C2 -->|"Yes"| CALC["Compute range cm and apply antenna trim offset"]
  CALC --> C3{"Range consistent with LF coarse zone"}
  C3 -->|"No"| FLAG["Mark NLOS or relay suspect and suppress zone update"]
  C3 -->|"Yes"| FILT["Three-sample median filter 30 ms window"]
  FILT --> C4{"Zone boundary exceeded for debounce 50 ms"}
  C4 -->|"No"| HOLD["Hold previous zone"]
  C4 -->|"Yes"| UPDATE["Update OUTSIDE APPROACH or INTERIOR zone"]
  REJECT --> C5{"Anomaly count exceeds calibrated limit"}
  FLAG --> C5
  C5 -->|"Yes"| DTC["Report Dem ranging anomaly and invalidate zone"]
  C5 -->|"No"| HOLD
  UPDATE --> PUB["Publish range zone freshness and quality"]
  HOLD --> PUB
```

#### 6.1.3 Interaction sequence (SYS.2 / SWE.2)

Diagram 5 realises `REQ-PEPS-PT-001`, `REQ-PEPS-SE-001` and `UC-PEPS-01`.

```mermaid
sequenceDiagram
  participant KEY as Smart key or digital key device
  participant ANC as UWB anchor front-end
  participant RNG as SWC-PEPS-RANGING
  participant AUTH as SWC-PEPS-AUTH
  participant DEM as Dem and NvM
  KEY->>ANC: LF wake and UWB poll request with STS index
  ANC->>RNG: Poll response and four-way DS-TWR timestamps
  RNG->>RNG: Verify CRC counter STS correlation and physical window
  alt Frame invalid or STS mismatch
    RNG->>DEM: Report UWB anomaly DTC with anchor ID and RSSI
    RNG->>AUTH: Publish range invalid flag and deny localisation
  else Frames valid
    RNG->>RNG: Median filter and multi-anchor zone classification
    RNG->>AUTH: Publish range cm zone enum confidence and freshness
    AUTH->>RNG: Acknowledge distance-bound gate result
  end
```

#### 6.1.4 State machine (SWE.3)

Diagram 6 covers normal, degraded and safe states of `SWC-PEPS-RANGING` (`REQ-PEPS-PT-003`, `REQ-PEPS-DI-003`).

```mermaid
stateDiagram-v2
  [*] --> SLEEP
  SLEEP --> WAKE_POLL: LF BLE or handle wake
  WAKE_POLL --> RANGING_ACTIVE: Anchor frames valid
  WAKE_POLL --> ANCHOR_FAULT: Anchor timeout or open short
  RANGING_ACTIVE --> ZONE_CONFIRMED: Hysteresis elapsed
  ZONE_CONFIRMED --> RANGING_ACTIVE: New poll cycle
  RANGING_ACTIVE --> RELAY_SUSPECT: STS mismatch or inconsistent range
  RELAY_SUSPECT --> RANGING_ACTIVE: Consistent frames recovered and counter cleared
  ANCHOR_FAULT --> DEGRADED_LF: Configured anchor count below quorum
  DEGRADED_LF --> RANGING_ACTIVE: Anchor health restored
  DEGRADED_LF --> SAFE_INVALID: LF coarse check fails
  RELAY_SUSPECT --> SAFE_INVALID: Anomaly threshold exceeded
  SAFE_INVALID --> SLEEP: Wake inactivity timer elapsed
  ZONE_CONFIRMED --> SLEEP: Wake inactivity timer elapsed
```

#### 6.1.5 Inputs, outputs, scheduling and calibration

| Direction | Port / signal | Type and unit | Timing / protection |
|---|---|---|---|
| Input | `UwbTimestamps[]`, `StsCorr[]` | 4 x uint64 counter ticks, uint8 quality per anchor | 10 ms cyclic; CRC + frame counter *[Ref 5]* |
| Input | `LfRssi[]`, `HandleCap`, `BleRssi` | int8 dBm, uint16 raw ADC, int8 dBm | 20 ms LIN/CAN FD cycle; timeout 150 ms *(illustrative)* |
| Input | `AnchorMap`, `TrimOffset[]` | variant-generated DID, int16 cm | Authenticated NVM with CRC |
| Output | `RangeCm[]`, `ZoneEnum`, `RangeQuality` | uint16 cm, enum, uint8 | 10 ms to `SWC-PEPS-AUTH`; E2E Profile 2 *(illustrative)* |
| Output | `RangingEvent` | Dem event ID + snapshot | On anomaly, rate-limited *(illustrative)* |

**Scheduling.** 10 ms cyclic runnable `Rng_MainFunction` with WCET at most 2 ms *(illustrative)*; triggered `Rng_WakeHandler` on LF/BLE edge with latency at most 100 ms *(illustrative)*. LF antenna scan is round-robin over enabled channels so total wake duty meets the quiescent target (`REQ-PEPS-PT-003`).

**Calibration (DID / `0x31` routine).** Per-anchor range offset in cm *(illustrative: -15..+15 cm)*, LF wake threshold in dBm *(illustrative)*, zone hysteresis in cm and 50 ms *(illustrative)*, median window 3 samples *(illustrative)*, NLOS consistency margin in cm *(illustrative)*. All parameters stored with CRC and authenticated `0x2E` write gate.

#### 6.1.6 Failure modes and DTC / UDS

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS service |
|---|---|---|---|---|
| UWB anchor open / short circuit | LF driver current sense and antenna health monitor | Disable affected anchor; require remaining anchor quorum | `B1A01` Antenna circuit open/short | `0x19`, `0x22` DID snapshot |
| UWB ranging timeout / no STS | Frame counter gap + STS correlation below threshold | Invalidate zone; deny access/start | `B1A02` UWB ranging timeout | `0x19`, `0x14` |
| Relay suspect / NLOS inconsistency | DS-TWR range vs LF coarse zone contradiction | Suppress zone update and raise security event | `B1A03` Ranging plausibility anomaly | `0x19`, `0x2A` if supported *(assumption)* |
| Stale LF/BLE responder signal | LIN/CAN FD timeout 150 ms *(illustrative)* | Hold last valid with freshness invalid flag; deny start | `U0140` Lost communication *(illustrative)* | `0x19`, `0x85` |

---

### 6.2 `SWC-PEPS-AUTH` — Authentication & Relay-Attack Defence

**Responsibility.** Verify credential authenticity, freshness and monotonic counters; enforce the distance-bound gate using `SWC-PEPS-RANGING` outputs; manage STS keys and rolling-code anti-rollback in HSM-backed NVM; deny relay, replay and distance-fraud attempts and publish an authorisation token to `SWC-PEPS-IMMO` *[Ref 1, Ref 3, Ref 5, Ref 7]*.

#### 6.2.1 Block architecture (SWE.2)

Diagram 7 traces `SWE2-PEPS-001`, `REQ-PEPS-SE-001`..`004` and `REQ-PEPS-SE-002`.

```mermaid
flowchart LR
  subgraph IN["Ports from RANGING and BSW"]
    ZONE["Zone range confidence and freshness"]
    CHAL["Encrypted challenge and rolling code"]
    PROV["Signed key provisioning from HPC-CENTRAL"]
    FVM["SecOC freshness value from FVM"]
  end
  subgraph MOD["SWC-PEPS-AUTH internal modules"]
    CTX["Credential table and key slot manager"]
    CRYPTO["CSM MAC verify and STS key derivation"]
    MONO["Monotonic counter and anti-rollback check"]
    DB["Distance-bound and consistency gate"]
    POL["Relay policy and security event encoder"]
  end
  subgraph OUT["Outputs"]
    TOKEN["Signed internal auth token and key role"]
    DENY["Denial reason and security event to ECU-SY-SEC"]
    NVM["HSM NVM counter commit"]
  end
  ZONE --> DB
  CHAL --> CRYPTO
  PROV --> CTX
  FVM --> MONO
  CTX --> CRYPTO
  CRYPTO --> MONO
  MONO --> DB
  DB --> POL
  POL --> TOKEN
  POL --> DENY
  MONO --> NVM
```

#### 6.2.2 Decision flowchart (SWE.1 / SWE.3)

Diagram 8 realises `REQ-PEPS-SE-001`, `REQ-PEPS-SE-003` and UN R116 close-proximity and rolling-code provisions *[Ref 3]*.

```mermaid
flowchart TD
  REQ["Access or start authorisation request"] --> K1{"Credential known and not revoked"}
  K1 -->|"No"| FAIL["Deny and emit security event"]
  K1 -->|"Yes"| K2{"CSM MAC challenge response valid"}
  K2 -->|"No"| FAIL
  K2 -->|"Yes"| K3{"Rolling code above stored counter"}
  K3 -->|"No"| ROLL["Rollback suspected: deny lock counter and alert"]
  K3 -->|"Yes"| K4{"STS valid and DS-TWR range within close proximity"}
  K4 -->|"No"| RELAY["Relay or distance fraud suspected: deny and alert"]
  K4 -->|"Yes"| K5{"Multi-anchor and LF zone consistency pass"}
  K5 -->|"No"| RELAY
  K5 -->|"Yes"| K6{"Peer mirror anti-rollback epoch matches"}
  K6 -->|"No"| ROLL
  K6 -->|"Yes"| COMMIT["Commit monotonic counter in HSM NVM"]
  COMMIT --> TOKEN["Issue fresh internal auth token to IMMO"]
  ROLL --> FAIL
  RELAY --> FAIL
```

#### 6.2.3 Interaction sequence: relay-attack rejection (SYS.2 / SWE.2)

Diagram 9 realises `REQ-PEPS-SE-001`, `REQ-PEPS-SE-002`, `REQ-PEPS-SE-004` and `UC-PEPS-04`.

```mermaid
sequenceDiagram
  participant ATK as Relay proxy or legitimate key
  participant RNG as SWC-PEPS-RANGING
  participant AUTH as SWC-PEPS-AUTH
  participant HSM as HSM and NvM
  participant IMMO as SWC-PEPS-IMMO
  participant SEC as ECU-SY-SEC
  ATK->>RNG: Captured UWB and LF frames relayed
  RNG->>AUTH: Range cm exceeds close proximity and STS correlation low
  AUTH->>HSM: Read stored counter and key slot state
  HSM-->>AUTH: Key valid counter and epoch
  AUTH->>AUTH: Evaluate distance-bound gate and rolling code
  alt Relay or replay detected
    AUTH->>IMMO: AuthDenied with reason RELAY_SUSPECT
    AUTH->>SEC: Security event with timestamp and no key material
    IMMO->>IMMO: Keep immobiliser set and suppress access
  else Legitimate close-proximity key
    AUTH->>HSM: Commit incremented monotonic counter
    AUTH->>IMMO: AuthGranted token key role and freshness
  end
```

#### 6.2.4 State machine (SWE.3)

Diagram 10 shows credential lifecycle and relay-lockout states (`REQ-PEPS-SE-003`, `REQ-PEPS-SE-004`).

```mermaid
stateDiagram-v2
  [*] --> LOCKED_KEYS
  LOCKED_KEYS --> PROVISIONING: Signed primary user provisioning
  PROVISIONING --> ACTIVE: HSM key slot committed and peer mirrored
  ACTIVE --> CHALLENGE: Access or start request
  CHALLENGE --> ACTIVE: Valid MAC counter and distance bound
  CHALLENGE --> RELAY_LOCKOUT: Distance bound or STS failure
  CHALLENGE --> ROLLBACK_LOCKOUT: Counter rollback or epoch mismatch
  RELAY_LOCKOUT --> ACTIVE: Cooldown elapsed and clean frames received
  ROLLBACK_LOCKOUT --> LOCKED_KEYS: Incident logged and peer sync required
  ACTIVE --> REVOKED: Signed revocation from policy owner
  REVOKED --> LOCKED_KEYS: Key slot erased and counter retained
```

#### 6.2.5 Inputs, outputs, scheduling and calibration

| Direction | Port / signal | Type and unit | Timing / protection |
|---|---|---|---|
| Input | `ZoneEnum`, `RangeCm[]`, `RangeQuality` | enum, uint16 cm, uint8 | 10 ms; E2E Profile 2 *(illustrative)* |
| Input | `ChallengeResp`, `RollingCode`, `KeySlotId` | byte array, uint32 counter, uint8 | Event-driven; CSM AES/CMAC *(assumption)* |
| Input | `ProvisioningMsg` | signed blob + epoch | Authenticated SOME/IP over MACsec *(illustrative)* |
| Output | `AuthToken`, `KeyRole`, `DenyReason` | struct with MAC + counter, enum, enum | 10 ms to `SWC-PEPS-IMMO` |
| Output | `SecurityEvent` | event ID, timestamp, reason | To `ECU-SY-SEC`; no key material |

**Scheduling.** 10 ms cyclic `Auth_MainFunction` with WCET at most 2 ms *(illustrative)*, plus asynchronous CSM job callbacks with a bounded 20 ms *(illustrative)* completion deadline; HSM NVM commit is double-buffered to avoid tearing during crank dip.

**Calibration.** Close-proximity threshold (< 6 m normative *[Ref 3]*; calibrated operating point 4.5 m *(illustrative)*), interior-zone threshold 1.5 m *(illustrative)*, maximum STS mismatch retries 3 *(illustrative)*, relay lockout cooldown 30 s *(illustrative)*, accepted rolling-code look-ahead window 8 *(illustrative)*, auto-set timer 5 min *(normative maximum [Ref 3, Ref 4])*. All thresholds are authenticated DID data with CRC.

#### 6.2.6 Failure modes and DTC / UDS

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS service |
|---|---|---|---|---|
| Relay amplification / distance fraud | Range exceeds proximity while LF claims close | Deny and security-event log | `B1A10` Relay attack suspected | `0x19`, `0x22` event DID |
| Rolling-code replay or rollback | Counter not greater than stored HSM value | Deny; retain counter; alert peer ZCU | `B1A11` Key counter rollback | `0x19`, `0x29` Authentication |
| Invalid STS / failed MAC | STS correlation or CSM verify failure | Deny after bounded retries | `B1A12` Credential authentication failure | `0x19`, `0x27` / `0x29` |
| Revoked or unsigned digital key | Key slot state `REVOKED` or signature invalid | Deny; erase slot; report incident | `B1A13` Unauthorised key present | `0x19`, `0x2E` gated write |

---

### 6.3 `SWC-PEPS-IMMO` — Immobiliser / Start Authorisation & Diagnostics

**Responsibility.** Convert a valid `AuthToken` into a bounded, dual-inverted start-authorisation output and SecOC-protected CAN FD command; enforce the UN R116 immobiliser set/unset and 5 min auto-set rules *[Ref 3, Ref 4]*; own the UDS/Dcm/Dem/NvM interface, `0x31` calibration routines, crank load-shed interaction and signed A/B rollback state preservation.

#### 6.3.1 Block architecture (SWE.2)

Diagram 11 traces `SWE2-PEPS-001`, `REQ-PEPS-FN-003`, `REQ-PEPS-DI-001`..`004` and `REQ-PEPS-SF-004`.

```mermaid
flowchart LR
  subgraph IN["Inputs and gated tester path"]
    TOKEN["AuthToken and key role"]
    VEH["Brake gear start button and latch veto"]
    UDS["Dcm UDS requests over DoIP"]
    PWR["Low-voltage and shed status"]
  end
  subgraph MOD["SWC-PEPS-IMMO internal modules"]
    FSM["Immobiliser set unset FSM and 5 min timer"]
    VOTE["Dual-inverted enable word and plausibility"]
    TX["SecOC start and access command encoder"]
    DIAG["DID RID DTC snapshot and routine handler"]
    NVM["CRC NVM save and anti-rollback epoch keeper"]
  end
  subgraph OUT["Outputs"]
    HWEN["Dual-inverted hardware start-enable gate"]
    CANOUT["SecOC CAN FD access start commands"]
    DEMOUT["Dem DTC and security events"]
  end
  TOKEN --> FSM
  VEH --> FSM
  FSM --> VOTE
  PWR --> VOTE
  VOTE --> HWEN
  FSM --> TX
  TX --> CANOUT
  UDS --> DIAG
  DIAG --> NVM
  DIAG --> DEMOUT
  FSM --> DEMOUT
  NVM --> FSM
```

#### 6.3.2 Decision flowchart (SWE.1 / SWE.3)

Diagram 12 realises `REQ-PEPS-FN-003`, `REQ-PEPS-SF-002` and UN R116 8.2.4 / 8.3.5.1.3 *[Ref 3]*.

```mermaid
flowchart TD
  EV["Start request or auth token received"] --> A1{"AuthToken fresh MAC and key role valid"}
  A1 -->|"No"| SET["Immobiliser set start-enable off"]
  A1 -->|"Yes"| A2{"Interior zone and brake gear plausibility"}
  A2 -->|"No"| SET
  A2 -->|"Yes"| A3{"SecOC freshness and E2E valid on vehicle state"}
  A3 -->|"No"| SET
  A3 -->|"Yes"| UNSET["Unset by code interference and arm dual-inverted enable"]
  UNSET --> A4{"Starter circuit action within 5 min"}
  A4 -->|"No"| SET
  A4 -->|"Yes"| A5{"Dual-inverted words agree and watchdog healthy"}
  A5 -->|"No"| SET
  A5 -->|"Yes"| START["Assert start-authorisation command and start auto-set timer"]
  SET --> DTC["Report Dem event if unexpected denial"]
  START --> DTC
```

#### 6.3.3 Interaction sequence: start authorisation and gated diagnostics (SYS.2 / SWE.2)

Diagram 13 realises `REQ-PEPS-FN-003`, `REQ-PEPS-DI-002`, `REQ-PEPS-DI-004` and `REQ-PEPS-SE-004`.

```mermaid
sequenceDiagram
  participant DRV as Driver and start button
  participant AUTH as SWC-PEPS-AUTH
  participant IMMO as SWC-PEPS-IMMO
  participant BSW as SecOC Com Dcm Dem NvM
  participant HW as Dual-inverted start-enable gate
  participant TEST as Authorised diagnostic tester
  DRV->>IMMO: Start button press and brake pedal state
  IMMO->>AUTH: Request interior authorisation token
  AUTH-->>IMMO: AuthGranted token with counter and freshness
  alt Token valid and vehicle plausibility pass
    IMMO->>BSW: SecOC UnsetRequest with freshness value and MAC
    BSW->>HW: Dual-inverted enable word asserted
    IMMO->>IMMO: Start 5 min auto-set timer
  else Token denied or watchdog fault
    IMMO->>HW: Mirrored safe-off word asserted
    IMMO->>BSW: Dem immobiliser denial event with snapshot
  end
  TEST->>BSW: UDS 0x27 SecurityAccess or 0x29 Authentication
  BSW-->>TEST: Seed and authentication challenge
  TEST->>BSW: Gated 0x2E write or 0x31 antenna calibration routine
  BSW->>IMMO: Authorised routine dispatch with CRC check
  IMMO->>BSW: Routine result and NVM commit with anti-rollback epoch
```

#### 6.3.4 State machine (SWE.3)

Diagram 14 covers normal, degraded, safe and diagnostic states (`REQ-PEPS-SF-001`, `REQ-PEPS-EN-004`).

```mermaid
stateDiagram-v2
  [*] --> IMMO_SET
  IMMO_SET --> AUTH_PENDING: Start button or passive wake
  AUTH_PENDING --> IMMO_SET: Auth denied or timeout
  AUTH_PENDING --> IMMO_UNSET: Auth granted and plausibility pass
  IMMO_UNSET --> IMMO_SET: 5 min elapsed without starter action
  IMMO_UNSET --> CRANK_SHED: Low-voltage crank dip
  CRANK_SHED --> IMMO_SET: Supply collapse or watchdog reset
  CRANK_SHED --> IMMO_UNSET: Rail recovered and state resynced
  IMMO_UNSET --> DIAG_SESSION: Authorised UDS extended session
  DIAG_SESSION --> IMMO_SET: Gated calibration failed or rollback refused
  DIAG_SESSION --> IMMO_UNSET: Routine pass and NVM CRC verified
  IMMO_SET --> SAFE_OFF: Dual-word mismatch or SBC watchdog trip
  IMMO_UNSET --> SAFE_OFF: Dual-word mismatch or SBC watchdog trip
  SAFE_OFF --> IMMO_SET: Fault cleared by authorised service reset
```

#### 6.3.5 Inputs, outputs, scheduling and calibration

| Direction | Port / signal | Type and unit | Timing / protection |
|---|---|---|---|
| Input | `AuthToken`, `DenyReason` | protected struct, enum | 10 ms; E2E CRC/counter/Data-ID |
| Input | `BrakeSwitch`, `GearState`, `StartButton`, `LatchVeto[]` | bool / enum | CAN FD 20 ms cyclohexic *(illustrative)*; E2E + SecOC |
| Input | `UdsRequest`, `SupplyState` | Dcm PDU, enum | Event-driven; `0x27` / `0x29` gate |
| Output | `StartEnable_A`, `StartEnable_B` | dual-inverted bool pair | Dedicated hardware pins; checked by SBC |
| Output | `SecOC_AccessCmd`, `SecOC_StartCmd` | secured I-PDU | 20 ms cycle; SecOC MAC + freshness *[Ref 7]* |
| Output | `DtcSnapshot`, `NvmEpoch` | Dem snapshot, uint32 monotonic | On event / authenticated commit |

**Scheduling.** 10 ms cyclic `Immo_MainFunction` with WCET at most 2 ms *(illustrative)*; 1 ms hardware dual-word supervision tick in the safe island *(illustrative)*; `Dcm` scheduled via BSW with P2Server 50 ms *(assumption)*.

**Calibration / routines (`0x31`).** `RID-PEPS-01` LF antenna trim learning, `RID-PEPS-02` UWB anchor distance-offset learning, `RID-PEPS-03` rolling-code resynchronisation with primary-user proof, `RID-PEPS-04` hardware start-enable dual-word self-test. DID examples: `F190` PEPS variant and anchor map, `F191` close-proximity threshold, `F192` anti-rollback epoch *(all DID numbers illustrative)*.

#### 6.3.6 Failure modes and DTC / UDS

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS service |
|---|---|---|---|---|
| Dual-inverted enable word mismatch | Independent SBC/hardware comparator | Force start-enable off; immobiliser set | `B1A20` Start-enable plausibility fault | `0x19`, `0x31` self-test |
| Immobiliser fails to re-set after 5 min | Cyclic timer supervision and peer mirror | Hardware gate forces set on next 1 ms tick | `B1A21` Immobiliser auto-set failure | `0x19`, `0x14` |
| SecOC / E2E command loss on CAN FD | Freshness window and counter skip | Drop command; hold immobiliser set | `B1A22` SecOC authentication failure | `0x19`, `0x22` freshness DID |
| NVM CRC corruption or rollback epoch downgrade | CRC + anti-rollback epoch vs peer ZCU | Default to immobiliser-set and least-featured variant | `B1A23` Key NVM integrity fault | `0x19`, `0x29`, `0x2E` gated recovery |
| Crank dip / supply collapse | Supply supervision and SBC reset reason | Shed non-essential RF; preserve counter and set state | `B1A24` Low-voltage PEPS reset | `0x19`, `0x14` |

---

## 7. Cross-SWC Interface Contract Summary

| Producer -> Consumer | Signal / service | Update rate | Protection | Failure reaction |
|---|---|---|---|---|
| `SWC-PEPS-RANGING` -> `SWC-PEPS-AUTH` | `RangeCm[]`, `ZoneEnum`, `RangeQuality` | 10 ms *(illustrative)* | E2E Profile 2 + freshness | Invalidate zone; deny authorisation |
| `SWC-PEPS-AUTH` -> `SWC-PEPS-IMMO` | `AuthToken`, `KeyRole`, `DenyReason` | Event / 10 ms | Internal MAC + monotonic counter | Immobiliser set |
| `SWC-PEPS-IMMO` -> `ZCU-FL` gateway / `ECU-BD-DCM-*` | `AccessCmd`, `StartCmd` | 20 ms *(illustrative)* | SecOC MAC + truncated freshness *[Ref 7]* | Drop I-PDU; safe-off |
| All SWCs -> `Dcm` / `Dem` / `ECU-SY-SEC` | DIDs, DTC snapshots, security events | Event | `0x27` / `0x29` gate; no key material | Log only; no actuation |

---

## Reality Cross-Check

**Web-verified anchors (accessed 2026-12-26).** Six primary standards/regulatory landmarks were checked directly:

1. **ISO/SAE 21434:2021** is published (Edition 1, 2021-08) and technology-agnostic; its lifecycle clauses cover concept TARA, product development and operations, with Edition 2 already an approved work item under development *[Ref 1, Ref 2]*. The dossier therefore states process goals (TARA, security-event logging, anti-rollback) rather than prescribing a single crypto primitive as mandated by the standard.
2. **UN R116** (as amended) defines "close proximity" as less than 6 m (para. 8.1.13), requires digital keys to comply with Annex 11 (para. 8.2.11), requires at least 50,000 electronic-code variants with rolling codes and a minimum 10-day scan time (para. 8.3.5.1.2), requires unset-to-set return within 5 minutes with no starter action (para. 8.3.5.1.3), forbids permanent override (para. 8.2.4) and forbids the immobiliser from applying or preventing release of brakes (paras. 8.2.9–8.2.10) *[Ref 3]*. **UN R97 Part III** carries equivalent immobiliser definitions and variant/scan-time rules, and R116 Parts III/IV approvals are deemed compliant with R97 Parts II/III *[Ref 4]*. The dossier's 5 min timer, < 6 m close-proximity gate and rolling-code monotonicity are anchored to these texts; all other timings and thresholds remain *(illustrative)*.
3. **IEEE 802.15.4z-2020** specifies HRP-ERDEV with BPRF (nominal 64 MHz PRF), HPRF (124.8 MHz or 249.6 MHz mean PRF), an AES-128 DRBG-generated Scrambled Timestamp Sequence (STS), STS packet configurations 0/1/3 mandatory, and SS-TWR/DS-TWR ranging without clock synchronisation *[Ref 5, Ref 6]*. The IEEE SA catalogue now marks 802.15.4z-2020 as a **Superseded Standard** *[Ref 5]*; production UWB digital-key stacks must confirm the current consolidated IEEE 802.15.4 base plus active amendment status and regional radio approvals before freezing the PHY/MAC conformance plan. This is an explicit **standard-version gap** relative to the repository's 2021-era UWB references.
4. **AUTOSAR CP SecOC** (checked in R25-11 and R24-11) defines `DataToAuthenticator = Data Identifier | secured Authentic I-PDU | Complete Freshness Value`, the `SecuredPDU` assembly with truncated Freshness Value and Authenticator, and Freshness Value Manager counter/timestamp construction plus `SecOC_GetRxFreshness` *[Ref 7, Ref 8]*. The repository protocol baseline names R24-11 / R23-11; the live standard has advanced to R25-11 (and R26-11 material is published), so a **release-drift gap** is recorded for the BSW configuration baseline. The dossier uses the version-independent SecOC construction, which is consistent across checked releases.
5. **ISO 14229-1** has moved to Edition 4 (ISO 14229-1:2026, published 2026-06), which withdraws Edition 3 (2020) and its 2022 amendment *[Ref 9, Ref 10]*. Domain documents in this repository still cite the 2020 edition; the UDS service IDs used here (`0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E`, `0x85`) are carried forward, but the diagnostic conformance plan must be re-baselined to ISO 14229-1:2026 and checked for edition-specific `0x29` authentication details.

**Contradictions and calibration ledger.**

| Item | Catalogue / domain baseline | Web-verified reality | Resolution / open gap |
|---|---|---|---|
| Antenna topology | `S32K3 + UWB/BLE`, `LIN, CAN FD, SecOC` | No anchor count specified in standards; 2–6 anchors are an implementation choice | Anchor counts, LF channels and ranges are *(assumption)*; freeze with OEM packaging study |
| ASIL classification | `ASIL-B` in master catalogue | UN R116/R97 are type-approval regulations, not ASIL assignments; ISO 26262 HARA is OEM-specific | Treat ASIL-B as *(catalogue; pending HARA)*; complete `HAZ-PEPS-001` before safety sign-off |
| Immobiliser disablement | Catalogue mentions Smart Key & Immobilizer | UN R116 para. 8.3.1.1 allows code interference of at least one control unit, or two separate circuits for aftermarket/diesel *[Ref 3]* | Production EV/PHEV architecture uses code interference to powertrain start path; verify circuit-level coverage at vehicle homologation |
| Digital-key relay defence | D4 `REQ-BD-SE-001` requires distance-bound check | IEEE 802.15.4z STS + DS-TWR are the standardised anti-distance-fraud building blocks *[Ref 5]*; robustness under multi-user interference is documented as a trade-off | Calibrate STS length, anchor scheduling and retry policy in RF chamber; no claimed numerical accuracy without measurement |
| Standard editions | Protocol cites AUTOSAR R24-11/R23-11 and ISO 14229-1:2020 | AUTOSAR R25-11 SecOC and ISO 14229-1:2026 are current *[Ref 7, Ref 9]* | Version-drift items logged; no functional requirement invalidated |
| Parked current / WCET / power | D4 sets ZCU-FL < 5 mA *(illustrative)* | No public normative value for the PEPS partition | < 3 mA, 3 ms WCET, 45 mA peak remain *(illustrative)*; pending LV 124 E-19 bench and target measurement |

---

## References

- **[Ref 1]** ISO/SAE 21434:2021, *Road vehicles — Cybersecurity engineering*, ISO/TC 22/SC 32, published 2021-08: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- **[Ref 2]** ISO/SAE AWI 21434 (Edition 2, under development), lifecycle and revision status: https://www.iso.org/standard/95437.html (accessed 2026-12-26)
- **[Ref 3]** UNECE, *UN Regulation No. 116 — Uniform provisions concerning the protection of motor vehicles against unauthorized use*, Revision 1 consolidated text and Amendment 10 (digital-key / close-proximity / immobiliser provisions, paras. 8.1.11–8.1.13, 8.2.4, 8.2.9–8.2.11, 8.3.1.1, 8.3.4–8.3.6): https://unece.org/sites/default/files/2023-09/R116r1e.pdf and https://unece.org/sites/default/files/2023-02/R116am10e.pdf (accessed 2026-12-26)
- **[Ref 4]** EUR-Lex, *UN Regulation No. 97 — Vehicle alarm systems and immobilisers (Part III)*, OJ L 122, 8.5.2012, paras. 31.x / 32.x and equivalence to R116: https://eur-lex.europa.eu/eli/reg/2012/97/oj/eng (accessed 2026-12-26)
- **[Ref 5]** IEEE SA, *IEEE 802.15.4z-2020 — Amendment 1: Enhanced Ultra Wideband (UWB) Physical Layers and Associated Ranging Techniques* (superseded status noted): https://standards.ieee.org/ieee/802.15.4z/10230/ (accessed 2026-12-26)
- **[Ref 6]** IEEE 802.15 Working Group, *IEEE 802.15.4z Enhanced Impulse Radio Task Group scope* (LRP/HRP PHY enhancements, ranging information elements, range up to 100 m): https://www.ieee802.org/15/pub/TG4z.html (accessed 2026-12-26)
- **[Ref 7]** AUTOSAR, *Specification of Secure Onboard Communication (AUTOSAR_CP_SWS_SecureOnboardCommunication), R25-11*, Document ID 654 (DataToAuthenticator, SecuredPDU, Freshness Manager, SecOC_GetRxFreshness): https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
- **[Ref 8]** AUTOSAR, *Specification of Secure Onboard Communication (AUTOSAR_CP_SWS_SecureOnboardCommunication), R24-11* (protocol baseline cited by this repository): https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
- **[Ref 9]** ISO 14229-1:2026, *Road vehicles — Unified diagnostic services (UDS) — Part 1: Application layer*, Edition 4, published 2026-06: https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- **[Ref 10]** ISO 14229-1:2020, Edition 3 (withdrawn 2026-06, replaced by Edition 4): https://www.iso.org/standard/72439.html (accessed 2026-12-26)
- **Repository baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (accessed 2026-12-26)

