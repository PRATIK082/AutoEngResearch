# Level Chain - Access and Security (Body Domain / BCM)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, TARA and project-specific architecture)
**Owner:** Body domain / BCM access and security owner
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4
**Canonical anchors:** `REQ-BODY-DOOR-011..045`, `REQ-BODY-ACC-001..010`, `SCN-BODY-DOOR-021..040`, `SCN-BODY-ACC-001..005`, `StR-BODY-ACCESS-001..005`, `REQ-DDM-LOCK-001..018`, `REQ-001..015` (spec 001-walk-away-locking)
**Chain record:** `CH-BODY-ACC-001` (this document); sub-records `CH-BODY-ACC-002..009` index the four chains and seven views below
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1, ISO 26262:2018, ISO/SAE 21434, MISRA C:2025, UNECE R116, UN R155)

## 1. Feature scope and assumptions

This level chain expresses the unbroken vehicle-to-code decomposition of body access and security: passive entry and passive start (PEPS), remote keyless entry (RKE), immobilizer, theft alarm and intrusion sensing, walk-away locking, child lock-out, crash unlock, and phone-as-a-key (CCC Digital Key Release 3.0 with BLE, UWB and NFC). The central vehicle-level example is `REQ-BODY-DOOR-014` (walk-away locking: the BCM shall lock all doors within 2 seconds after all key fobs leave the interior detection zone and all doors are closed; ASIL QM; source `StR-BODY-ACCESS-003`; scenarios `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022`), where the 2 s target is the project target from Task.md and is (illustrative), not a regulatory limit.

**Chain index (`CH-BODY-ACC-001..009`):**

| Chain record | Scope | Primary level |
|---|---|---|
| `CH-BODY-ACC-001` | Domain and stakeholder intent, regulatory scope | DOM / SYS.1 |
| `CH-BODY-ACC-002` | Functional and algorithmic chain (zone detection, authentication, anti-lock-in) | SYS.1 -> SWE.4 |
| `CH-BODY-ACC-003` | ISO 26262 safety chain (immobilizer SET and crash unlock) | SYS.1 -> SWE.4 |
| `CH-BODY-ACC-004` | Non-functional and interface chain (2 s budget, CAN FD / LIN / UDS) | SYS.1 -> SWE.4 |
| `CH-BODY-ACC-005` | Hardware and domain chain (antennas, PEPS, BCM, door modules, HSM) | DOM -> HWE.3 |
| `CH-BODY-ACC-006` | Vehicle-to-stack and system architecture views | DOM / SYS.2 |
| `CH-BODY-ACC-007` | Functional flow and interaction sequence views, fault injection | FR / ALG / SYS.2 |
| `CH-BODY-ACC-008` | AUTOSAR SWC architecture and access/alarm state machine | SWE.2 / SWE.3 |
| `CH-BODY-ACC-009` | SWE.3 module contract and SWE.4 MISRA C:2025 code pattern | SWE.3 / SWE.4 |

**Assumptions and boundaries:** ASIL QM is the baseline allocation for walk-away locking (`REQ-BODY-DOOR-014`); candidate ASIL A for `REQ-BODY-DOOR-013` (immobilizer auto-SET while running) and `REQ-BODY-DOOR-028` (crash unlock) is (assumption) pending the project HARA tracked by `REQ-BODY-SYS-024`. Every timing budget, counter threshold, DTC identifier, antenna count and memory budget is (illustrative)/(assumption) unless cited from a standard or public source in `docs/reality-check/SOURCES.md`. Non-goals: this document is not an ISO 26262 safety case, not a UN R116 / UN R155 type-approval package, and does not define an OEM-specific cryptographic cipher; LF 125 kHz immobilizer and RKE air interfaces are typical vendor practice rather than ISO/IEC 14443. Canonical blocks `REQ-BODY-DOOR-029..030` and `SCN-BODY-DOOR-027..030` are unallocated in the handbook and are deliberately not invented here.

## 2. Requirement groups

> Table columns for every group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`

## Domain Requirements (DOM)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-ACC-001 | DOM | The body domain shall provide walk-away locking so that the BCM locks all doors within 2 s (illustrative project target) after all key fobs leave the interior detection zone and all doors are closed, and shall inhibit locking while a credential is inside the cabin or a closure is ajar. | Prevent accidental lock-in and theft; canonical OEM feature intent. | QM / High | `StR-BODY-ACCESS-003`; `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-015` | HIL test; vehicle test; key-fob range test | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-DOOR-035`, `SCN-BODY-DOOR-036` |
| DOM-ACC-002 | DOM | The domain shall provide anti-theft immobilizer and theft-alarm behaviour meeting UN R116 Rev.1: immobilizer SET without supplementary action on ignition off plus door activation or within 60 s of key removal, never SET while the powertrain is running, audible alarm 25 s to 30 s and optical alarm 25 s to 5 min. | Homologation and theft-deterrent obligation. | QM + candidate ASIL A (assumption) / High | `StR-BODY-ACCESS-002`; `REQ-BODY-DOOR-013`; `REQ-BODY-ACC-006`; `REQ-BODY-ACC-007` | Vehicle homologation test; HIL state test | `SCN-BODY-DOOR-023`, `SCN-BODY-DOOR-024`, `SCN-BODY-ACC-003`, `SCN-BODY-DOOR-040` |
| DOM-ACC-003 | DOM | The domain shall support authorised digital-key provisioning, sharing, suspension and permanent revocation, expose the number of authorised registered digital keys to the primary user, and prevent immobilizer unset when the authorised device is at 2,000 mm or more outside the vehicle perimeter. | Regulatory digital-key boundary and lifecycle control. | QM / High | `StR-BODY-ACCESS-001`; `StR-BODY-ACCESS-005`; `REQ-BODY-ACC-004`; `REQ-BODY-ACC-005` | Vehicle perimeter test at four points; backend and HIL lifecycle test | `SCN-BODY-ACC-001`, `SCN-BODY-ACC-004` |
| DOM-ACC-004 | DOM | The domain shall manage access and security as an externally reachable attack surface under a CSMS and ISO/SAE 21434 TARA, with detection, rate limiting, forensic event logging and consensus-standard cryptography. | UN R155 and ISO/SAE 21434 governance and incident response. | QM / High | `StR-BODY-ACCESS-005`; `REQ-BODY-DOOR-021`; `REQ-BODY-ACC-010`; `REQ-BODY-SYS-016`; `REQ-BODY-SYS-018` | TARA review; penetration test; log read-out | `SCN-BODY-DOOR-023`, `SCN-BODY-ACC-002`, `SCN-BODY-ACC-004` |
| DOM-ACC-005 | DOM | The domain shall coordinate cross-domain interfaces with the powertrain (start permissive and immobilizer inhibit), restraint controller (crash unlock), exterior lighting (confirmation and optical alarm) and platform OTA/security-update function (ISO 24089 interface). | Access decisions affect propulsion, egress and signalling beyond the body ECU. | QM + candidate ASIL A (assumption) / High | `REQ-BODY-DOOR-017`; `REQ-BODY-DOOR-028`; `REQ-BODY-DOOR-043`; `REQ-BODY-ACC-001`; `REQ-BODY-SYS-019` | System integration test; HIL fault injection | `SCN-BODY-DOOR-023`, `SCN-BODY-DOOR-026`, `SCN-BODY-ACC-001` |
| DOM-ACC-006 | DOM | For US markets the theft-protection and rear-door child-lock behaviour shall satisfy FMVSS No. 114 S5.1.1 and FMVSS No. 206 S4.3.1, with UN R11 6.3.2 as the UN counterpart. | Regional type-approval parity with UN R116. | QM / High | `REQ-BODY-DOOR-017`; `REQ-BODY-DOOR-023`; `StR-BODY-ACCESS-002`; `StR-BODY-DOOR-001` | Regulatory test plan; vehicle inspection | `SCN-BODY-DOOR-023`, `SCN-BODY-DOOR-026` |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-ACC-001 | SWE.1 / SWE.3 | On power mode OFF and all closures closed with at least one authenticated credential inside, the BCM shall arm walk-away monitoring within 200 ms (illustrative), classify credential exit only after an exit debounce of 500 ms (illustrative) and a hysteresis of 100 mm (illustrative), and track every learned fob and phone key simultaneously. | Filters boundary chatter and ensures the last credential has truly left before locking. | QM / High | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-035`; `REQ-001`; `REQ-004`; `REQ-005` | SIL unit test; HIL range test | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-035`, `SCN-BODY-DOOR-036` |
| ALG-ACC-002 | SWE.1 / SWE.3 | The BCM shall cancel any pending walk-away lock timer and inhibit locking while any authenticated fob or phone key is inside the cabin, any door, hood or luggage compartment is not fully latched, an exterior unlock request occurs, or the driver issues a manual command; locking shall complete within 2 s (illustrative) after the last obstruction clears. | Anti-lock-in and partial-lock prevention; driver intent has priority. | QM / High | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-015`; `REQ-003`; `REQ-007`; `REQ-008` | HIL fob-in-cabin and door-ajar fault injection; vehicle test | `SCN-BODY-DOOR-022`, `SCN-BODY-DOOR-036` |
| ALG-ACC-003 | SWE.3 | For RKE the receiver shall accept lock, unlock or panic only after authenticating the paired fob and checking a rolling counter inside a forward window (illustrative: 100 codes), resynchronise only after two consecutive valid presses (illustrative), and lock out authentication for a calibrated period after ten invalid frames (illustrative). | Bounds replay and brute-force windows while tolerating missed presses. | QM / High | `REQ-BODY-DOOR-011`; `REQ-BODY-DOOR-012`; `REQ-BODY-DOOR-032`; `REQ-BODY-DOOR-022` | Bench capture-replay and forged-frame test; HIL counter sweep | `SCN-BODY-DOOR-023`, `SCN-BODY-DOOR-032`, `SCN-BODY-ACC-004` |
| ALG-ACC-004 | SWE.1 / SWE.3 | The immobilizer state algorithm shall enter SET on ignition off plus door activation or no later than 60 s after key removal, shall never enter SET while the powertrain is running, shall unset only after cryptographic challenge-response, and shall re-set within 5 min after a remote unset if no starter actuation occurs. | Prevents drive-away theft while never immobilising a moving vehicle. | Candidate ASIL A (assumption) / High | `REQ-BODY-DOOR-013`; `REQ-BODY-DOOR-016`; `REQ-BODY-DOOR-017` | HIL state-transition and fault-injection test; vehicle start test | `SCN-BODY-DOOR-023`, `SCN-BODY-DOOR-024` |
| ALG-ACC-005 | SWE.3 | On a door-handle request the PEPS function shall issue a fresh LF challenge, authenticate the UHF response, and unlock only when an authenticated credential is localised in the exterior zone of that door and not in the cabin, repeating challenge-response for every request. | Prevents interior-fob unlock, wrong-door unlock and stale authorisation reuse. | QM / High | `REQ-BODY-DOOR-018`; `REQ-BODY-DOOR-033`; `REQ-BODY-ACC-002` | HIL zone-localisation matrix; vehicle boundary sweep | `SCN-BODY-DOOR-024`, `SCN-BODY-DOOR-033`, `SCN-BODY-ACC-001` |
| ALG-ACC-006 | SWE.3 | When a phone supports UWB, the access function shall verify BLE-discovered session distance by UWB time-of-flight secure ranging, check ranging integrity and timing consistency, apply credential motion or context plausibility, and reject requests on distance-decreasing or relay suspicion while logging a relay-suspicion event and rate-limiting retries. | Cryptography alone does not prove physical proximity; layered checks mitigate relay and distance-decreasing attacks. | QM / High | `REQ-BODY-ACC-002`; `REQ-BODY-ACC-003`; `REQ-BODY-DOOR-034`; `REQ-BODY-DOOR-021` | Relay simulator bench test; UWB distance sweep; TARA review | `SCN-BODY-ACC-001`, `SCN-BODY-ACC-002`, `SCN-BODY-DOOR-034` |
| ALG-ACC-007 | SWE.3 | The alarm algorithm shall set only at standstill with powertrain off and all monitored closures closed and locked, detect door, hood, luggage and enabled interior-motion, inclination or glass-break triggers after 100 ms switch debounce (illustrative), signal audible 25 s to 30 s and optical 25 s to 5 min with at most ten supplementary-sensor activations per period, and stop immediately on valid unset. | Meets UN R116 alarm timing and false-alarm immunity. | QM / High | `REQ-BODY-ACC-006`; `REQ-BODY-ACC-007`; `REQ-BODY-ACC-008`; `REQ-BODY-ACC-009`; `REQ-BODY-DOOR-042` | HIL trigger matrix and timing measurement; glitch and EMC injection | `SCN-BODY-ACC-003`, `SCN-BODY-DOOR-040` |
| ALG-ACC-008 | SWE.1 / SWE.3 | Central locking shall arbitrate interior-switch, key-cylinder, RKE, passive and remote requests by priority, suppress auto-lock while crash is active, and issue audible or visual lock confirmation only after every door reports fully latched and locked. | Prevents conflicting commands and misleading lock confirmation. | QM / Medium | `REQ-BODY-DOOR-019`; `REQ-BODY-DOOR-031`; `REQ-BODY-DOOR-043`; `REQ-006` | HIL arbitration test; vehicle feedback matrix | `SCN-BODY-DOOR-024`, `SCN-BODY-DOOR-031`, `SCN-BODY-ACC-003` |
| ALG-ACC-009 | SWE.3 | On a valid E2E-protected crash signal the BCM shall request unlock of every non-child-locked door within 500 ms (illustrative), hold the request until each door confirms unlock or a timeout of 5 s (illustrative), and suppress all lock and child-lock commands while crash is active. | Post-collision egress and rescue priority over alarm and immobilizer state. | Candidate ASIL A (assumption) / High | `REQ-BODY-DOOR-028`; `REQ-BODY-DOOR-023`; `REQ-BODY-DOOR-036` | HIL crash-signal injection; vehicle egress test | `SCN-BODY-DOOR-026` |
| ALG-ACC-010 | SWE.3 | When a fob or phone battery is depleted or RF detection fails, the access function shall still permit unlock and start authorisation through passive LF transponder, NFC tap or mechanical key, and shall raise a low-fob-battery warning. | Degradation without stranding the user. | QM / High | `REQ-BODY-DOOR-024`; `REQ-BODY-DOOR-044`; `REQ-BODY-ACC-001`; `REQ-BODY-ACC-002` | Vehicle dead-fob test; bench NFC tap test | `SCN-BODY-DOOR-022`, `SCN-BODY-DOOR-025`, `SCN-BODY-ACC-005`, `SCN-BODY-ACC-001` |
| ALG-ACC-011 | SWE.3 | The door module shall classify debounced latch switches into AJAR, PRIMARY_LATCHED or FULLY_LATCHED, report an implausible combination as door ajar with a latch fault, and inhibit walk-away lock locally on VETO_AJAR or VETO_HANDLE regardless of the BCM command; soft-close and power-sliding-door motions shall be arbitrated with the same closure state. | Local latch truth is the last line of defence against locking a partially closed door. | QM + candidate ASIL A (assumption) / High | `REQ-BODY-DOOR-037`; `REQ-BODY-DOOR-038`; `REQ-BODY-DOOR-039`; `REQ-BODY-DOOR-040`; `REQ-BODY-DOOR-041`; `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-002`; `REQ-DDM-LOCK-012` | Unit test with bounce traces; HIL harness fault injection | `SCN-BODY-DOOR-037`, `SCN-BODY-DOOR-038`, `SCN-BODY-DOOR-039`, `SCN-DDM-LOCK-001`, `SCN-DDM-LOCK-008` |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-ACC-001 | SYS.2 / SWE.3 | End-to-end walk-away lock latency from last credential exit event to all doors reporting LOCKED shall be <= 2 s at the 100th percentile, with an allocated budget of <= 500 ms for localisation, debounce and decision and <= 1.5 s for LIN command, actuation and feedback (all illustrative). | Makes the `REQ-BODY-DOOR-014` 2 s target verifiable and allocatable. | QM / High | `REQ-BODY-DOOR-014`; `REQ-DDM-LOCK-011`; `REQ-NF-001` | HIL timing measurement; vehicle test at temperature and voltage extremes | `SCN-BODY-DOOR-021`, `SCN-DDM-LOCK-006` |
| NFR-ACC-002 | SYS.2 / SWE.3 | The BCM shall wake and process a valid RKE, LF, handle or alarm input within 100 ms (illustrative) and meet the parked quiescent-current allocation of <= 100 uA at 12 V and 23 degC per `REQ-BODY-SYS-005` (illustrative), with no unplanned wake from fob polling or switch bounce. | First-touch responsiveness without 12 V battery drain. | QM / High | `REQ-BODY-DOOR-026`; `REQ-BODY-DOOR-044`; `REQ-BODY-SYS-005`; `REQ-NF-003` | HIL sleep/wake test; 72 h quiescent-current measurement | `SCN-BODY-ACC-005`, `SCN-BODY-DOOR-033` |
| NFR-ACC-003 | SWE.3 | Walk-away and access runnables shall execute on a 20 ms cyclic task with WCET <= 5 ms per cycle (illustrative), <= 16 KiB RAM and <= 64 KiB ROM (illustrative), and no dynamic memory allocation after initialisation. | Deterministic scheduling for a body ECU with mixed QM and ASIL allocation. | QM / High | `REQ-NF-005`; `REQ-BODY-DOOR-014`; `REQ-DDM-LOCK-003` | WCET analysis; stack and ROM measurement; static analysis | `SCN-BODY-DOOR-021` |
| NFR-ACC-004 | SYS.2 | Access and alarm ECUs shall operate over 9 V to 15 V, withstand 18 V for 1 h and 24 V for 1 min, and operate from -40 degC to +85 degC in passenger or luggage compartments and -40 degC to +125 degC in the engine compartment. | Environmental and supply robustness from UN R116 6.4.1.1 and 6.4.1.4 plus ISO 16750 assumption. | QM / High | `REQ-BODY-DOOR-027`; `REQ-BODY-ACC-008`; `REQ-NF-002` | Climatic chamber; voltage sweep and overvoltage test; EMC test | `SCN-BODY-ACC-005` |
| NFR-ACC-005 | SYS.2 / SWE.3 | Switch events shall debounce for 100 ms (illustrative), circuit faults confirm after three consecutive failed cycles (illustrative), authentication failure count three attempts within 60 s (illustrative), and DTCs heal after 40 fault-free warm-up cycles (illustrative). | Prevents nuisance DTCs and false alarms while providing serviceability. | QM / Medium | `REQ-BODY-DOOR-025`; `REQ-BODY-ACC-008` | HIL debounce and heal test; diagnostics test | `SCN-BODY-DOOR-025`, `SCN-BODY-DOOR-037`, `SCN-BODY-DOOR-039` |
| NFR-ACC-006 | SYS.2 / SWE.3 | On detection of a keyless antenna fault or key-zone, LIN or CAN timeout (illustrative: 300 ms key-zone, 200 ms door status), the function shall inhibit passive entry and walk-away locking, hold the last confirmed lock state, keep authenticated RKE, LF transponder, NFC and mechanical fallback available, and set a DTC. | Safe degradation when detection or communication is invalid. | QM / High | `REQ-BODY-DOOR-020`; `REQ-BODY-DOOR-024`; `REQ-BODY-DOOR-044`; `REQ-DDM-LOCK-014` | HIL network-loss and antenna open/short injection | `SCN-BODY-DOOR-025`, `SCN-BODY-ACC-005`, `SCN-DDM-LOCK-009`, `SCN-DDM-LOCK-010` |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-ACC-001 | SYS.2 / SWE.2 | `P-KeyZone` shall carry credential ID, interior or exterior zone, authentication result and range on CAN FD at 100 ms (illustrative) with 300 ms receive timeout (illustrative) and AUTOSAR E2E Profile 1 alive counter and CRC (`IF-BCM-DOOR-004`). | BCM lock decisions require fresh, uncorrupted zone and authentication data. | QM / High | `REQ-BODY-DOOR-020`; `REQ-BODY-DOOR-035`; `REQ-BODY-SYS-021`; `REQ-IF-002`; `IF-BCM-DOOR-004` | CAN FD E2E fault injection; HIL timeout test | `SCN-BODY-DOOR-025`, `SCN-BODY-ACC-005` |
| IF-ACC-002 | SYS.2 / SWE.2 | `P-DoorStatus` shall publish debounced ajar, primary latch, full latch, lock, deadlock and child-lock state every 20 ms to 50 ms (illustrative) and on change with E2E protection; missing frame for 200 ms (illustrative) shall be reported as UNKNOWN (`IF-BCM-DOOR-002`). | BCM needs a trustworthy view of every latch before commanding or confirming a lock. | QM + candidate ASIL A (assumption) / High | `REQ-DDM-LOCK-002`; `REQ-DDM-LOCK-003`; `REQ-BODY-DOOR-037`; `IF-BCM-DOOR-002` | Unit test; HIL E2E injection | `SCN-BODY-DOOR-037`, `SCN-DDM-LOCK-001`, `SCN-DDM-LOCK-009` |
| IF-ACC-003 | SYS.2 / SWE.2 | `P-LockCmd` and `WalkAwayLockReq` shall be E2E-protected with a request counter; the door module shall reject repeated, stale or CRC-invalid frames, accept no new drive after 100 ms without a valid command (illustrative), and publish `LockResult` in at least two consecutive status frames (`IF-BCM-DOOR-001`). | Corrupted or replayed command frames must not change lock state. | QM / High | `REQ-DDM-LOCK-004`; `REQ-DDM-LOCK-011`; `REQ-DDM-LOCK-013`; `REQ-DDM-LOCK-014`; `REQ-IF-001`; `IF-BCM-DOOR-001` | HIL E2E and counter injection; integration test | `SCN-BODY-DOOR-021`, `SCN-DDM-LOCK-009`, `SCN-DDM-LOCK-006` |
| IF-ACC-004 | SYS.2 | Wireless interfaces shall use LF inductive wake and transponder at 125 kHz typical (vendor practice), UHF RKE at 315, 433, 868 or 915 MHz (vendor examples), BLE at 2.4 GHz for discovery, UWB per IEEE 802.15.4 CCC and FiRa profiles for secure ranging, and NFC at 13.56 MHz per ISO/IEC 14443 Type A/B. | Aligns physical-layer assumptions with PEPS practice and CCC Digital Key Release 3.0. | QM / High | `REQ-BODY-ACC-001`; `REQ-BODY-ACC-002`; `REQ-BODY-DOOR-024`; `REQ-BODY-DOOR-033` | RF bench conformance; vehicle range and perimeter test | `SCN-BODY-ACC-001`, `SCN-BODY-ACC-002`, `SCN-BODY-DOOR-033` |
| IF-ACC-005 | SYS.2 / SWE.2 | `P-PermissiveAuth` from BCM to VCU or engine ECU shall be CAN FD E2E protected with a validity timer of 10 s (illustrative) and default to not permitted; immobilizer challenge-response and start enable shall be separate from alarm signalling (`IF-BCM-DOOR-006`). | Start authorization must fail secure on loss of authentication or communication. | Candidate ASIL A (assumption) / High | `REQ-BODY-DOOR-017`; `REQ-BODY-DOOR-013`; `REQ-BODY-ACC-005`; `REQ-BODY-SYS-021`; `IF-BCM-DOOR-006` | HIL start-inhibit fault injection; vehicle unauthorised-start test | `SCN-BODY-DOOR-023`, `SCN-BODY-DOOR-024` |
| IF-ACC-006 | SYS.2 / SWE.2 | Alarm siren or horn relay and indicator outputs shall be independently driven with open-load, short and over-current diagnostics; intrusion sensor inputs over LIN or private wire shall be configurable only before arming and shall expose configuration and state to the driver. | Shorting one warning circuit must not disable the other alarm circuits (UN R116 6.2.8). | QM / High | `REQ-BODY-ACC-007`; `REQ-BODY-ACC-008`; `REQ-BODY-ACC-009`; `REQ-BODY-DOOR-042` | HIL output fault injection; alarm trigger matrix | `SCN-BODY-ACC-003`, `SCN-BODY-DOOR-040` |
| IF-ACC-007 | SYS.2 / SWE.2 | A crash signal from the restraint controller shall be E2E protected on CAN FD and take priority over the normal access state machine; `P-AccessStatus` shall publish ajar, lock, alarm and child-lock state at 100 ms plus event (illustrative) to cockpit DC, cluster and gateway (`IF-BCM-DOOR-005`). | Restraint egress signal must not be blocked by access or alarm software. | Candidate ASIL A (assumption) / High | `REQ-BODY-DOOR-028`; `REQ-BODY-DOOR-019`; `IF-BCM-DOOR-005` | HIL crash-signal injection; cluster status test | `SCN-BODY-DOOR-026` |
| IF-ACC-008 | SYS.2 / SWE.2 | Diagnostics shall expose UDS services 0x19, 0x22, 0x2E, 0x2F, 0x31, 0x14, 0x3E and 0x10/0x11 per ISO 14229-1, with 0x27 SecurityAccess or 0x29 Authentication required before key learning, coding, actuator tests and security-log readout, and standstill plus valid supply preconditions. | Prevents diagnostic abuse of immobilizer learning and actuator controls. | QM / High | `REQ-BODY-DOOR-025`; `REQ-BODY-DOOR-021`; `REQ-BODY-SYS-019`; `REQ-013` | UDS test suite; authenticated and unauthenticated negative-response test | `SCN-BODY-DOOR-025`, `SCN-BODY-ACC-004`, `SCN-BODY-DOOR-039` |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-ACC-001 | SYS.1 | Safety Goal: the vehicle shall not enter immobilizer SET while the powertrain is running, and an immobilizer fault shall never stop a running engine or prevent brake release. | Loss of motive power or unsafe deceleration from an unintended immobilizer SET; HARA candidate pending confirmation. | Candidate ASIL A (assumption), FTTI <= 500 ms (assumption) | `REQ-BODY-DOOR-013`; `REQ-BODY-SYS-024`; `StR-BODY-ACCESS-002` | HARA/FTA analysis; HIL fault injection | `SCN-BODY-DOOR-023`, `SCN-BODY-DOOR-024` |
| SF-ACC-002 | SYS.2 | TSR: the access function shall issue a start permissive only when the immobilizer is UNSET and authentication is valid, shall inhibit at least one powertrain control unit or the starter path while SET, and shall prevent SET whenever powertrain running is asserted. | Implements the Safety Goal across BCM, immobilizer and powertrain ECUs. | Candidate ASIL A (assumption), FTTI <= 500 ms (assumption) | `REQ-BODY-DOOR-017`; `REQ-BODY-DOOR-013`; `REQ-BODY-SYS-027` | HIL start-inhibit test; fault injection | `SCN-BODY-DOOR-023`, `SCN-BODY-DOOR-024` |
| SF-ACC-003 | SWE.1 | SSR: software shall verify E2E CRC and alive counter on powertrain-running status and start-permissive signals, detect implausible simultaneous RUNNING and SET states within 100 ms (illustrative), and default the start permissive to NOT PERMITTED on any invalid signal. | Protects the safety decision against communication corruption and stale data. | Candidate ASIL A (assumption) | `REQ-BODY-DOOR-017`; `REQ-BODY-SYS-021`; `REQ-BODY-SYS-026` | SIL fault injection; E2E test | `SCN-BODY-DOOR-023` |
| SF-ACC-004 | SYS.2 | TSR: on a valid crash signal the body domain shall request unlock of every non-child-locked door within 500 ms (illustrative) and suppress automatic lock commands while crash is active. | Post-crash egress and rescue; no lock command after a collision. | Candidate ASIL A (assumption), FTTI <= 500 ms (illustrative) | `REQ-BODY-DOOR-028`; `REQ-BODY-SYS-027` | HIL crash injection; vehicle egress test | `SCN-BODY-DOOR-026` |
| SF-ACC-005 | SWE.3 | Module safety mechanism: dual-inverted storage of start-permissive and immobilizer SET flags with consistency check, independent powertrain-running gate, local door-module VETO_AJAR and VETO_HANDLE interlocks, and latch plausibility classification. | Detects single-cell corruption and provides a local mechanical-state veto against unintended lock or immobilizer state. | QM + candidate ASIL A (assumption) | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-015`; `REQ-BODY-DOOR-028`; `REQ-DDM-LOCK-012`; `REQ-DDM-LOCK-018` | Unit test with bit-flip injection; HIL veto test | `SCN-BODY-DOOR-022`, `SCN-BODY-DOOR-026`, `SCN-DDM-LOCK-008` |
| SF-ACC-006 | SWE.4 | Code-level safety guard: static const transition table, bounded loops, explicit initialisation, dual-inverted comparison before any start-permissive or lock actuation, E2E check before actuator drive, Dem_SetEventStatus on failure, and FFI from QM access tasks. | Defensive implementation pattern per ISO 26262 Part 6 Annex D/E and MISRA C:2025. | QM + candidate ASIL A (assumption) | `REQ-BODY-SYS-026`; `REQ-BODY-SYS-027`; `REQ-DDM-LOCK-004`; `REQ-BODY-DOOR-014` | Static analysis; unit test; fault injection | `SCN-BODY-DOOR-022`, `SCN-DDM-LOCK-009` |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-ACC-001 | HWE.1 | The BCM shall provide LF antenna drivers for door handles, cabin and bumper antennas (illustrative: up to seven to nine antennas), an LF wake-up/transponder front end, and a UHF RKE receiver, with open-load and short-circuit monitoring per antenna. | Multi-antenna localisation and low-battery LF back-up require monitored analog front ends. | QM / High | `REQ-BODY-DOOR-020`; `REQ-BODY-DOOR-024`; `REQ-BODY-DOOR-033` | Bench antenna impedance test; HIL open/short injection | `SCN-BODY-DOOR-025`, `SCN-BODY-DOOR-033` |
| HWE-ACC-002 | HWE.1 | The access hardware shall include UWB anchors and BLE transceiver for secure ranging, a 13.56 MHz NFC reader for tap fallback, and a hardware-backed secure element or HSM holding immobilizer secrets, pairing data and digital-key credentials with no software read access to secret material. | Physical proximity evidence and non-extractable key storage are the hardware root of trust. | QM / High | `REQ-BODY-ACC-001`; `REQ-BODY-ACC-002`; `REQ-BODY-ACC-010`; `REQ-BODY-DOOR-045` | Hardware design inspection; key-extraction penetration attempt | `SCN-BODY-ACC-001`, `SCN-BODY-ACC-002`, `SCN-BODY-ACC-004` |
| HWE-ACC-003 | HWE.2 | Each door module shall drive its lock actuator through an H-bridge or relay with current sense, switching off outputs within 20 ms (illustrative) when measured current exceeds the stall threshold for more than 5 ms (illustrative), and allowing at most one retry for walk-away lock. | Prevents actuator overheating and battery drain while supporting the 2 s lock budget. | QM / High | `REQ-DDM-LOCK-005`; `REQ-DDM-LOCK-007`; `REQ-DDM-LOCK-015`; `REQ-BODY-DOOR-014` | HIL current injection; thermal bench test | `SCN-DDM-LOCK-007`, `SCN-BODY-DOOR-021` |
| HWE-ACC-004 | HWE.2 | The system basis chip shall provide wake-capable RKE, LF, handle and alarm inputs, KL30 supply sensing at 10 ms (illustrative), a watchdog, and a quiescent-current path compatible with `REQ-BODY-SYS-005` (illustrative: <= 100 uA at 12 V and 23 degC for BCM). | Wake capability and low parked drain must coexist. | QM / High | `REQ-BODY-DOOR-026`; `REQ-BODY-DOOR-027`; `REQ-DDM-LOCK-016`; `REQ-BODY-SYS-005` | HIL brown-out and sleep/wake test; current measurement | `SCN-BODY-ACC-005`, `SCN-DDM-LOCK-010` |
| HWE-ACC-005 | HWE.2 | Alarm output drivers shall include independent siren or horn and indicator paths with open-load, short-to-ground, short-to-battery and over-current detection, and intrusion sensor inputs shall be protected and diagnosable. | Shorting one warning circuit must not disable the remaining alarm circuits. | QM / High | `REQ-BODY-ACC-007`; `REQ-BODY-ACC-008`; `REQ-BODY-DOOR-042` | HIL output short/open injection; alarm self-test | `SCN-BODY-ACC-003`, `SCN-BODY-DOOR-040` |
| HWE-ACC-006 | HWE.3 | Access and alarm electronic hardware shall survive 9 V to 15 V operation, 18 V for 1 h and 24 V for 1 min, -40 degC to +85 degC cabin or -40 degC to +125 degC engine compartment, and the applicable UN R116 6.4 and OEM EMC tests without false alarm or unsafe state. | Regulatory environmental qualification and immunity to conducted or radiated disturbance. | QM / High | `REQ-BODY-DOOR-027`; `REQ-BODY-ACC-008`; `REQ-NF-002` | Climatic chamber; overvoltage; EMC test | `SCN-BODY-ACC-005`, `SCN-BODY-DOOR-040` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-ACC-001 | SYS.1 | The BCM shall lock all doors within 2 seconds after all key fobs leave the interior detection zone and all doors are closed. | Exact canonical walk-away locking requirement; prevent accidental lock-in and theft; 2 s is the illustrative project target. | QM / High | `REQ-BODY-DOOR-014`; `StR-BODY-ACCESS-003`; `REQ-002` | HIL test; vehicle test; key-fob range test | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| SYS1-ACC-002 | SYS.1 | The vehicle shall authorise entry, start and drive-away only through authenticated passive, remote or digital-key credentials, shall immobilize and alarm as fitted, and shall enforce the digital-key 2,000 mm perimeter boundary. | Vehicle-level anti-theft and regulatory scope. | QM + candidate ASIL A (assumption) / High | `REQ-BODY-DOOR-013`; `REQ-BODY-DOOR-017`; `REQ-BODY-ACC-005`; `REQ-BODY-ACC-006`; `StR-BODY-ACCESS-002` | Vehicle start and perimeter test; homologation test | `SCN-BODY-DOOR-023`, `SCN-BODY-DOOR-024`, `SCN-BODY-ACC-001` |
| SYS2-ACC-001 | SYS.2 | The access function shall be allocated to the BCM (`SWC-BCM-DOOR`, keyless and alarm SWCs), each door module (`SWC-DDM-LOCK`), the PEPS/keyless front end, immobilizer function, VCU or engine ECU, TCU for digital key, and the restraint controller for crash unlock, with the <= 2 s walk-away budget split into <= 500 ms detection/decision and <= 1.5 s command/actuation/feedback (illustrative). | Concrete ECU and timing allocation preserving `REQ-BODY-DOOR-014`. | QM / High | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-035`; `REQ-BODY-DOOR-037`; `REQ-DDM-LOCK-011`; `REQ-NF-001` | HIL integration test; budget analysis | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-035`, `SCN-DDM-LOCK-006` |
| SYS2-ACC-002 | SYS.2 | CAN FD and LIN signals (`P-KeyZone`, `P-DoorStatus`, `P-LockCmd`, `P-PermissiveAuth`, `P-AccessStatus`) shall use E2E protection, alive counters and receive timeouts; on communication loss the BCM and door modules shall hold the last confirmed lock state, inhibit automatic lock and passive unlock, and set a DTC. | Bounded degradation under bus faults; no false lock confirmation. | QM + candidate ASIL A (assumption) / High | `REQ-BODY-DOOR-020`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021`; `REQ-DDM-LOCK-014` | HIL bus-loss and E2E fault injection | `SCN-BODY-DOOR-025`, `SCN-DDM-LOCK-009` |
| SYS2-ACC-003 | SYS.2 | Key storage and cryptographic operations shall be allocated to the HSM or secure element, with digital-key provisioning and revocation routed through an authenticated TCU and gateway; security events shall be stored in a non-volatile tamper-evident counter log readable only after 0x27 or 0x29 authentication. | Enforces the hardware root of trust and forensic capability. | QM / High | `REQ-BODY-ACC-004`; `REQ-BODY-ACC-010`; `REQ-BODY-DOOR-021`; `REQ-BODY-SYS-018` | Penetration test; security architecture review; log read-out | `SCN-BODY-ACC-004`, `SCN-BODY-DOOR-023` |
| SYS2-ACC-004 | SYS.2 | Power-mode allocation shall keep the BCM wake-capable on authenticated RKE, LF wake, door-handle and alarm inputs, keep the BCM awake during an armed alarm or pending walk-away lock cycle, and log wake reasons. | Prevents missed first-touch requests and unexpected quiescent drain. | QM / Medium | `REQ-BODY-DOOR-026`; `REQ-BODY-SYS-005`; `REQ-BODY-SYS-003` | HIL sleep/wake test; wake-reason counter inspection | `SCN-BODY-ACC-005`, `SCN-BODY-DOOR-033` |
| SYS2-ACC-005 | SYS.2 | Where QM access software shares an ECU with ASIL-classified immobilizer or crash-unlock functions, freedom from interference shall be ensured by task partitioning, memory protection and E2E monitoring; the safe state is no start permissive without authentication, no immobilizer SET while running, and effective mechanical interior and exterior releases. | Mixed-criticality integration on the BCM. | Candidate ASIL A (assumption) / High | `REQ-BODY-SYS-026`; `REQ-BODY-SYS-027`; `REQ-BODY-SYS-028`; `REQ-BODY-DOOR-013`; `REQ-BODY-DOOR-028` | FFI analysis; fault injection; HIL safe-state test | `SCN-BODY-DOOR-023`, `SCN-BODY-DOOR-026` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-ACC-001 | SWE.1 | The BCM software shall track all learned credentials, qualify interior-zone exit with debounce and hysteresis, cancel pending lock on veto, command lock within the 2 s budget, and confirm only after all doors report fully latched and locked. | Software-level form of the walk-away locking chain. | QM / High | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-015`; `REQ-BODY-DOOR-019`; `REQ-004`; `REQ-006` | SIL unit test; HIL integration test | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| SWE1-ACC-002 | SWE.1 | Access software shall verify authentication freshness, reject replayed or relay-suspicious frames, validate E2E before any actuation, degrade on key-zone timeout, and report Dem events with freeze-frame data while never logging secret key material. | Software safety, security and diagnosability requirements. | QM / High | `REQ-BODY-DOOR-011`; `REQ-BODY-DOOR-020`; `REQ-BODY-DOOR-021`; `REQ-BODY-DOOR-025`; `REQ-BODY-ACC-003`; `REQ-014` | SIL fault injection; diagnostics test | `SCN-BODY-DOOR-025`, `SCN-BODY-ACC-002`, `SCN-BODY-ACC-004` |
| SWE2-ACC-001 | SWE.2 | On AUTOSAR Classic the BCM shall partition `SWC-BCM-DOOR`, keyless/access, alarm and diagnostic SWCs over the RTE/VFB on a 20 ms cyclic task (illustrative), with Com, E2E, Dem, Dcm, Csm/CryIf, EcuM and WdgIf in the BSW layer; a TCU Adaptive or gateway service path may carry digital-key provisioning over SOME/IP (illustrative). | Clear architecture boundaries, RTE ports and standard BSW services. | QM / High | `REQ-BODY-DOOR-014`; `REQ-BODY-ACC-010`; `REQ-NF-005`; `SWC-BCM-DOOR` | Architecture inspection; integration test | `SCN-BODY-DOOR-021`, `SCN-BODY-ACC-001` |
| SWE2-ACC-002 | SWE.2 | The door module shall implement `SWC-DDM-LOCK` with required ports for `DDM_LockCmd`, `DDM_DoorStatus`, latch switches and actuator H-bridge control, E2E validation on every command, and local veto before drive. | Door-level SWC contract aligned with the canonical ECU SWC specification. | QM + candidate ASIL A (assumption) / High | `REQ-DDM-LOCK-003`; `REQ-DDM-LOCK-004`; `REQ-DDM-LOCK-011`; `REQ-DDM-LOCK-012`; `REQ-DDM-LOCK-013`; `IF-ACC-003` | Integration test; E2E fault injection | `SCN-DDM-LOCK-006`, `SCN-DDM-LOCK-008`, `SCN-DDM-LOCK-009` |
| SWE3-ACC-001 | SWE.3 | The walk-away module shall expose a runnable with explicit states, debounce counters, dual-inverted authorisation storage, bounded retry count, defined return codes (`ACC_OK`, `ACC_VETO`, `ACC_E2E_FAIL`, `ACC_TIMEOUT`, `ACC_FAULT`), and Dem reporting on rejection. | Deterministic detailed design and testable error handling. | QM / High | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-015`; `REQ-DDM-LOCK-011`; `REQ-DDM-LOCK-012` | Unit test; state-coverage test | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| SWE3-ACC-002 | SWE.3 | The crypto and diagnostic module shall wrap HSM challenge-response calls, hold a bounded static ring buffer of tamper-evident security events, and gate key learning, coding, actuator tests and log readout on an authenticated 0x27 SecurityAccess or 0x29 Authentication session. | Separates secret handling from application logic and enforces service authorization. | QM / High | `REQ-BODY-ACC-001`; `REQ-BODY-ACC-010`; `REQ-BODY-DOOR-021`; `REQ-BODY-DOOR-025`; `REQ-014` | SIL test; penetration test | `SCN-BODY-ACC-004`, `SCN-BODY-DOOR-023` |
| SWE4-ACC-001 | SWE.4 | Safety-related C units shall use static allocation only, bounded loops, explicit initialisation, E2E CRC and counter verification before actuation, dual-inverted safety storage, and Dem status reporting; MISRA C:2025 and CERT C compliance shall be demonstrated by static analysis. | Code-level defensiveness and deterministic resource use. | QM + candidate ASIL A (assumption) / High | `REQ-BODY-DOOR-014`; `REQ-BODY-SYS-026`; `REQ-NF-005` | Static analysis; unit test; fault injection | `SCN-BODY-DOOR-022`, `SCN-DDM-LOCK-009` |
| SWE4-ACC-002 | SWE.4 | Code shall keep secret key material out of source, RAM dumps and diagnostic logs, use constant-time comparison for authenticators and challenge responses, zeroise temporary buffers after use, and enter the fail-secure state on any authentication or session-check failure. | Prevents key leakage and timing or diagnostic side channels. | QM / High | `REQ-BODY-ACC-010`; `REQ-BODY-DOOR-021`; `REQ-BODY-DOOR-025` | Code review; static analysis; penetration test | `SCN-BODY-ACC-004`, `SCN-BODY-DOOR-023` |
| SWE4-ACC-003 | SWE.4 | Code-level interface guards shall check signal freshness and E2E status before reading zone or latch inputs, bound the 2 s walk-away timer with a static constant, and return NOT_PERMITTED when diagnostic or cryptographic context is unavailable. | Guarantees timing and interface contracts at implementation level. | QM / High | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-020`; `IF-ACC-001`; `IF-ACC-003` | Unit test; static analysis | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-025` |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-ACC-001 | SYS.2 / SWE.1 | Every RKE, passive-entry and digital-key command shall be authenticated and fresh by rolling counter or challenge-response inside a bounded window; replayed, forged or out-of-window frames shall be rejected without changing lock state and shall be rate-limited. | RKE is the most exposed external access path; replay and RollJam are demonstrated attacks. | QM / High | `REQ-BODY-DOOR-011`; `REQ-BODY-DOOR-012`; `REQ-BODY-ACC-001`; `REQ-BODY-SYS-016` | Bench capture-replay and forged-frame test; penetration test | `SCN-BODY-DOOR-023`, `SCN-BODY-DOOR-032`, `SCN-BODY-ACC-004` |
| SEC-ACC-002 | SYS.2 / SWE.1 | The access function shall verify UWB secure-ranging integrity, timing and distance consistency, apply credential motion or context plausibility, and reject relay or distance-decreasing attempts without granting unlock or start while logging relay suspicion. | Relay attacks defeat cryptography alone; layered proximity checks are required. | QM / High | `REQ-BODY-ACC-002`; `REQ-BODY-ACC-003`; `REQ-BODY-DOOR-034`; `REQ-BODY-SYS-016` | Relay simulator test; distance-decreasing attack bench test; TARA review | `SCN-BODY-ACC-002`, `SCN-BODY-DOOR-034` |
| SEC-ACC-003 | SYS.2 / SWE.1 | Immobilizer secrets, pairing data and digital-key credentials shall reside only in a hardware-backed secure element or HSM with consensus-standard cryptography (illustrative: AES-128 or stronger and SHA-256); provisioning, suspension and revocation shall deny revoked credentials at the next authenticated session and satisfy the 2,000 mm perimeter test. | Prevents key extraction and credential misuse under UN R155 7.3.8 and UN R116 Annex 11. | QM / High | `REQ-BODY-ACC-004`; `REQ-BODY-ACC-005`; `REQ-BODY-ACC-010`; `REQ-BODY-DOOR-045` | Key-extraction attempt; lifecycle test; vehicle perimeter test | `SCN-BODY-ACC-001`, `SCN-BODY-ACC-004` |
| SEC-ACC-004 | SYS.2 / SWE.1 | Diagnostic routines that change keys, variant coding or actuator state, and any readout of security-event logs, shall require 0x27 SecurityAccess or 0x29 Authentication, standstill, valid supply voltage, session timeout and attempt rate limiting. | Blocks diagnostic abuse as an attack path into immobilizer and lock actuation. | QM / High | `REQ-BODY-DOOR-021`; `REQ-BODY-DOOR-025`; `REQ-BODY-SYS-019`; `REQ-014` | UDS negative-response test; penetration test | `SCN-BODY-ACC-004`, `SCN-BODY-DOOR-025` |
| SEC-ACC-005 | SYS.2 / SWE.1 | Authentication failures, relay suspicion, alarm triggers, tamper events and rejected diagnostic attempts shall be recorded in a non-volatile, monotonic, tamper-evident counter log with timestamp and readable only through authenticated UDS, while 0x14 ClearDiagnosticInformation shall never clear the monotonic counters. | Forensic evidence for UN R155 paragraph 7.3.7 detection, monitoring and incident response. | QM / High | `REQ-BODY-DOOR-021`; `REQ-NF-006`; `REQ-BODY-SYS-016` | Fault injection; log integrity and readout test | `SCN-BODY-DOOR-023`, `SCN-BODY-ACC-002`, `SCN-BODY-ACC-004` |
| SEC-ACC-006 | SYS.2 | Digital-key and access software updates shall be authenticated, integrity-checked and delivered through the platform update process aligned with ISO 24089 and UN R156, with rollback protection and TARA-driven residual-risk acceptance for LF-only fobs and UWB physical-layer limits. | Maintains cybersecurity posture over the vehicle lifecycle and records residual risk. | QM / Medium | `REQ-BODY-ACC-004`; `REQ-BODY-ACC-010`; `REQ-BODY-SYS-016`; `REQ-BODY-SYS-018` | Update integrity test; TARA sign-off review | `SCN-BODY-ACC-004`, `SCN-BODY-ACC-002` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-ACC-002 | Functional and algorithmic chain record for access and security, DOM -> SWE.4 | `REQ-BODY-DOOR-011..045`; `REQ-BODY-ACC-001..010`; `REQ-001..015` | Chain trace review |
| SYS.1 | SYS1-ACC-001 | BCM locks all doors within 2 s (illustrative) after all key fobs leave interior detection zone and all doors are closed; inhibit on in-cabin credential or ajar closure. | `REQ-BODY-DOOR-014`; `StR-BODY-ACCESS-003`; `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | HIL test; vehicle test; key-fob range test |
| SYS.2 | SYS2-ACC-001 | Allocate detection to PEPS/keyless front end, decision to BCM `SWC-BCM-DOOR`, actuation to door modules `SWC-DDM-LOCK`; split <= 2 s budget into <= 500 ms decision and <= 1.5 s actuation/feedback (illustrative). | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-035`; `REQ-DDM-LOCK-011`; `REQ-NF-001` | Timing budget analysis; HIL integration test |
| SWE.1 | SWE1-ACC-001 | Track all learned credentials, qualify exit with 500 ms debounce and 100 mm hysteresis (illustrative), cancel pending lock on any veto, and confirm only after every door reports FULLY_LATCHED and LOCKED. | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-015`; `REQ-BODY-DOOR-019`; `REQ-004`, `REQ-006` | SIL unit test; HIL fault injection |
| SWE.3 | SWE3-ACC-001 | Implement walk-away runnable with ARMED_MONITORING, PENDING_LOCK and LOCKING states, bounded retry, local VETO_AJAR/VETO_HANDLE interlock, dual-inverted authorisation storage and return codes `ACC_OK`, `ACC_VETO`, `ACC_E2E_FAIL`, `ACC_TIMEOUT`, `ACC_FAULT`. | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-015`; `REQ-DDM-LOCK-011`; `REQ-DDM-LOCK-012` | Unit test; state-coverage test |
| SWE.4 | SWE4-ACC-001 | Static-allocated C guard: check E2E CRC and counter, verify dual-inverted authorisation and anti-lock-in veto, use bounded loop over four door slots, drive lock only on full qualification, report Dem on failure. | `REQ-BODY-DOOR-014`; `REQ-BODY-SYS-026`; `REQ-NF-005` | Static analysis (MISRA C:2025); unit test; fault injection |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-BODY-ACC-003 | ISO 26262 safety chain record covering immobilizer SET, start inhibit and crash unlock | `REQ-BODY-DOOR-013`; `REQ-BODY-DOOR-017`; `REQ-BODY-DOOR-028`; `REQ-BODY-SYS-024` | HARA and safety-chain review |
| SYS.1 | SF-ACC-001 | Safety Goal: no immobilizer SET while powertrain is running; immobilizer fault never stops a running engine or prevents brake release. | Candidate ASIL A (assumption) / FTTI <= 500 ms (assumption) | `REQ-BODY-DOOR-013`; `REQ-BODY-SYS-024`; `StR-BODY-ACCESS-002` | HARA/FTA; HIL fault injection |
| SYS.2 | SF-ACC-002 | TSR: start permissive only when immobilizer UNSET and authentication valid; inhibit powertrain or starter path while SET; block SET on powertrain-running assertion; post-crash unlock of non-child-locked doors. | Candidate ASIL A (assumption) / FTTI <= 500 ms (assumption) | `REQ-BODY-DOOR-017`; `REQ-BODY-DOOR-028`; `REQ-BODY-SYS-027` | HIL start-inhibit and crash-unlock test |
| SWE.1 | SF-ACC-003 | SSR: E2E CRC and alive counter on powertrain-running and start-permissive signals, plausibility of simultaneous RUNNING and SET within 100 ms (illustrative), default NOT_PERMITTED on invalid input. | Candidate ASIL A (assumption) / reaction <= 100 ms (illustrative) | `REQ-BODY-DOOR-017`; `REQ-BODY-SYS-021`; `REQ-BODY-SYS-026` | SIL fault injection; E2E test |
| SWE.3 | SF-ACC-005 | Dual-inverted start-permissive and immobilizer SET storage with consistency check, independent running gate, door-module VETO_AJAR and VETO_HANDLE local veto, latch plausibility. | QM + candidate ASIL A (assumption) | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-015`; `REQ-DDM-LOCK-012`; `REQ-DDM-LOCK-018` | Bit-flip unit test; HIL veto test |
| SWE.4 | SF-ACC-006 | Static const state transition table, bounded loops, explicit init, dual-inverted comparison before actuation, Dem_SetEventStatus on failure, FFI partitioning from QM access tasks. | QM + candidate ASIL A (assumption) | `REQ-BODY-SYS-026`; `REQ-BODY-SYS-027`; `REQ-DDM-LOCK-004` | Static analysis; fault injection |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-ACC-004 | Non-functional and interface chain record for 2 s timing, CAN FD, LIN and UDS | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-025`; `IF-BCM-DOOR-001..007` | Timing budget and interface review |
| SYS.1 | NFR-ACC-001 | End-to-end walk-away lock latency <= 2 s at P100 across operating temperature and voltage range (2 s illustrative project target). | `REQ-BODY-DOOR-014`; `REQ-NF-001` | HIL timing measurement; vehicle test |
| SYS.2 | NFR-ACC-002 | Wake and process valid access input within 100 ms (illustrative); parked quiescent current <= 100 uA at 12 V and 23 degC (illustrative per `REQ-BODY-SYS-005`). | `REQ-BODY-DOOR-026`; `REQ-BODY-SYS-005`; `REQ-NF-003` | HIL sleep/wake test; 72 h current measurement |
| SWE.1 | IF-ACC-001 | `P-KeyZone` CAN FD 100 ms cycle, 300 ms timeout, E2E Profile 1 counter and CRC (`IF-BCM-DOOR-004`). | `REQ-BODY-DOOR-020`; `REQ-BODY-SYS-021`; `REQ-IF-002`; `IF-BCM-DOOR-004` | CAN FD E2E fault injection |
| SWE.3 | NFR-ACC-003 | 20 ms cyclic task, WCET <= 5 ms, <= 16 KiB RAM and <= 64 KiB ROM, no dynamic allocation after init (all illustrative). | `REQ-NF-005`; `REQ-BODY-DOOR-014` | WCET analysis; memory measurement; static analysis |
| SWE.4 | SWE4-ACC-003 | Interface guards reject stale or E2E-invalid `P-KeyZone` and `DDM_LockCmd`, bound the 2 s timer by a static constant, and return NOT_PERMITTED when crypto or diagnostic context is unavailable. | `REQ-BODY-DOOR-020`; `IF-ACC-001`; `IF-ACC-003` | Unit test; static analysis |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-ACC-005 | Hardware and domain chain record: antennas, PEPS, BCM, door modules and HSM | `StR-BODY-ACCESS-003`; `REQ-BODY-DOOR-014`; `REQ-BODY-ACC-010` | Hardware and domain review |
| DOM | DOM-ACC-001 | Vehicle intent: lock all doors within 2 s (illustrative) after all fobs leave the interior zone and all doors are closed; prevent lock-in and theft. | `StR-BODY-ACCESS-003`; `REQ-BODY-DOOR-014` | Vehicle test; customer requirement review |
| SYS.1 | SYS1-ACC-001 | BCM walk-away locking requirement and anti-lock-in inhibit; ASIL QM. | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-015` | HIL test; key-fob range test |
| SYS.2 | SYS2-ACC-001 | Allocation to PEPS/keyless front end, BCM, door modules, immobilizer, VCU and restraint controller with 2 s end-to-end budget. | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-035`; `REQ-DDM-LOCK-011` | Budget analysis; HIL integration test |
| HWE.1 | HWE-ACC-001 | Monitored multi-antenna LF drivers, LF transponder front end, UHF receiver, UWB anchors, BLE, NFC reader and secure element/HSM. | `REQ-BODY-DOOR-020`; `REQ-BODY-DOOR-033`; `REQ-BODY-ACC-001`; `REQ-BODY-ACC-002`; `REQ-BODY-ACC-010` | Bench antenna and RF test; hardware inspection |
| HWE.2 | HWE-ACC-003 | Door-module H-bridge or relay lock driver with current sense and stall cut-off <= 20 ms (illustrative); SBC wake inputs and supply monitor. | `REQ-DDM-LOCK-005`; `REQ-DDM-LOCK-007`; `REQ-BODY-DOOR-026`; `REQ-BODY-DOOR-014` | HIL current injection; sleep/wake and brown-out test |
| HWE.3 | HWE-ACC-006 | UN R116 6.4 environmental, voltage and EMC qualification with independent siren, horn and indicator alarm output paths. | `REQ-BODY-DOOR-027`; `REQ-BODY-ACC-007`; `REQ-BODY-ACC-008` | Climatic chamber; overvoltage; EMC test |

## Vehicle-to-Stack Context Diagram

`CH-BODY-ACC-006` context: vehicle intent (`StR-BODY-ACCESS-003`, `REQ-BODY-DOOR-014`, `REQ-BODY-ACC-001`) flows down through the body domain, ECUs and hardware to AUTOSAR SWCs, module runnables and SWE.4 guards.

```mermaid
flowchart TD
    V["Vehicle and Driver: exit, handle touch, start request, alarm"] --> D["Body Domain: access and security policy; StR-BODY-ACCESS-001..005"]
    D --> SYS1["SYS.1: lock within 2 s; immobilizer and alarm; REQ-BODY-DOOR-014"]
    SYS1 --> ECU["SYS.2: BCM, door modules, PEPS, immobilizer, VCU, TCU"]
    ECU --> HW["HWE: LF UHF UWB BLE NFC antennas; H-bridge; siren; HSM"]
    HW --> BSW["BSW: Com, E2E, Dem, Dcm, Csm, EcuM, MCAL"]
    BSW --> RTE["AUTOSAR RTE and VFB"]
    RTE --> SWC["SWCs: SWC-BCM-DOOR, access, alarm, diag, SWC-DDM-LOCK"]
    SWC --> MOD["SWE.3: walk-away runnable, zone filter, auth wrapper, state machine"]
    MOD --> CODE["SWE.4: static C guards, dual-inverted flags, E2E check, Dem report"]
```

## System Architecture Diagram

`CH-BODY-ACC-006` architecture: LF/RF antennas and PEPS feed the BCM; the BCM commands door modules over LIN/CAN FD, gates start via immobilizer and VCU, and holds the safe-state path through independent mechanical releases. Trace to `REQ-BODY-DOOR-013`, `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-017`, `REQ-BODY-DOOR-020`, `REQ-BODY-ACC-001`, `REQ-BODY-ACC-002`, `REQ-BODY-ACC-010`.

```mermaid
flowchart LR
    subgraph RF["Wireless Front End"]
        LF["LF Antennas: handles, cabin, bumper; 125 kHz typical"]
        UHF["UHF RKE Receiver: 315 433 868 915 MHz"]
        UWB["UWB Anchors and BLE: secure ranging"]
        NFC["NFC Reader: 13.56 MHz fallback"]
    end
    subgraph ECUS["ECUs and Networks"]
        PEPS["PEPS / Keyless Function"]
        HSM["HSM / Secure Element"]
        BCM["BCM: access, alarm, walk-away; SWC-BCM-DOOR"]
        CANFD["CAN FD Backbone: ISO 11898"]
        LIN["LIN Bus: ISO 17987"]
        DDM["Door Modules: SWC-DDM-LOCK, H-bridge"]
        IMMO["Immobilizer Function"]
        VCU["VCU / Engine ECU: start inhibit"]
        TCU["TCU and Gateway: digital key and UDS"]
        RES["Restraint Controller: crash signal"]
    end
    subgraph OUT["Actuators and Safe State"]
        SIREN["Siren, Horn, Indicators"]
        INTR["Intrusion Sensors: motion, inclination, glass"]
        MECH["Safe State: mechanical interior and exterior release"]
    end
    LF --> PEPS
    UHF --> PEPS
    UWB --> PEPS
    NFC --> BCM
    PEPS <--> HSM
    PEPS -->|"P-KeyZone, E2E"| CANFD
    CANFD --> BCM
    TCU <--> CANFD
    RES -->|"Crash, E2E"| CANFD
    BCM -->|"P-PermissiveAuth"| IMMO
    IMMO -->|"Start enable"| VCU
    BCM -->|"P-LockCmd, E2E"| LIN
    LIN --> DDM
    DDM -->|"P-DoorStatus, E2E"| LIN
    BCM --> SIREN
    INTR --> BCM
    DDM --> MECH
```

## Functional and Algorithmic Flow Diagram

`CH-BODY-ACC-007` flow: interior-zone detection, exit debounce, anti-lock-in veto and anti-theft authorization gates precede the 2 s walk-away lock command; faults branch to the safe state and DTC. Trace to `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-015`, `REQ-BODY-DOOR-018`, `REQ-BODY-DOOR-019`, `REQ-BODY-ACC-002`, `REQ-BODY-ACC-003`.

```mermaid
flowchart TD
    START["Wake or 20 ms cycle"] --> AUTH["Anti-theft authorization: challenge-response, rolling counter, UWB ranging"]
    AUTH -->|"auth invalid or relay suspicion"| REJECT["Reject, rate-limit, log security event, Dem"]
    AUTH -->|"auth valid"| ZONE["Interior-zone detection over all learned credentials"]
    ZONE --> EXIT{"All credentials outside with 500 ms debounce and 100 mm hysteresis?"}
    EXIT -->|"no"| VETO["Inhibit lock and cancel pending timer"]
    EXIT -->|"yes"| CLOS{"All doors, hood and luggage fully latched?"}
    CLOS -->|"no"| VETO
    CLOS -->|"yes"| BUS{"P-KeyZone and P-DoorStatus E2E valid and fresh?"}
    BUS -->|"no"| DEGRADE["Degraded safe state: inhibit auto-lock, hold last state, DTC"]
    BUS -->|"yes"| TIMER["Start 2 s walk-away timer, send WalkAwayLockReq"]
    TIMER --> LOCAL{"Door module local veto VETO_AJAR or VETO_HANDLE?"}
    LOCAL -->|"yes"| VETO
    LOCAL -->|"no"| DRIVE["Drive lock actuator, bounded retry once"]
    DRIVE --> CONF{"All doors report FULLY_LATCHED and LOCKED?"}
    CONF -->|"yes"| OK["Lock confirmed, audible and visual feedback, alarm set"]
    CONF -->|"no"| DEGRADE
    VETO --> WARN["Driver warning, no lock confirmation, keep unlocked"]
```

## Interaction Sequence Diagram

`CH-BODY-ACC-007` interaction: normal walk-away lock, relay-attack/fob-absent fault injection and recovery. Trace to `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-DOOR-025`, `SCN-BODY-ACC-002`, `SCN-BODY-ACC-005`.

```mermaid
sequenceDiagram
    participant DRV as Driver
    participant FOB as Fob or Phone
    participant PEPS as PEPS and UWB
    participant BCM as BCM SWC-BCM-DOOR
    participant DDM as Door Module SWC-DDM-LOCK
    participant DEM as Dem and Dcm
    participant TST as Tester
    DRV->>FOB: Exit vehicle with credential
    FOB->>PEPS: LF challenge response and UWB ranging
    PEPS->>BCM: P-KeyZone outside zone, E2E valid
    BCM->>BCM: Check all credentials outside and all closures latched
    BCM->>DDM: WalkAwayLockReq, E2E counter
    DDM->>DDM: Local latch check and actuator drive
    DDM->>BCM: P-DoorStatus LOCKED, E2E valid
    BCM->>DRV: Lock confirmation within 2 s
    Note over FOB,DEM: Fault injection 1: relay attack with inconsistent UWB range
    FOB->>PEPS: Relayed frame with distance inconsistency
    PEPS->>BCM: Relay suspicion and auth rejected
    BCM->>DEM: Report relay suspicion counter and event
    BCM-->>DRV: Reject unlock or start, keep locked and armed
    Note over FOB,DEM: Fault injection 2: fob absent and key-zone timeout
    PEPS--xBCM: No valid P-KeyZone for 300 ms
    BCM->>DEM: Report B1B10 fob not found, illustrative
    BCM->>DDM: Inhibit automatic lock and passive unlock
    DRV->>BCM: NFC tap or mechanical key fallback
    BCM->>DDM: Authenticated unlock command
    DDM-->>BCM: P-DoorStatus UNLOCKED
    TST->>BCM: UDS 0x22 read event after 0x27 or 0x29 auth
    BCM-->>TST: Event counters and freeze-frame, no secret keys
```

## SWC and Software Architecture Diagram

`CH-BODY-ACC-008` software architecture: AUTOSAR Classic BCM layer with RTE/VFB ports, BSW security and diagnostic services, plus door-module `SWC-DDM-LOCK` and a TCU Adaptive SOME/IP path for digital-key lifecycle. Trace to `REQ-BODY-DOOR-025`, `REQ-BODY-DOOR-014`, `REQ-BODY-ACC-010`, `REQ-NF-005`, `REQ-DDM-LOCK-003`, `REQ-DDM-LOCK-004`.

```mermaid
flowchart TD
    subgraph APP["AUTOSAR Classic Application Layer - BCM"]
        ACC["SWC-BCM-ACCESS: zone filter, exit debounce, walk-away state machine"]
        DOOR["SWC-BCM-DOOR: lock arbitration, confirmation, crash unlock"]
        ALARM["SWC-BCM-ALARM: arm, intrusion, siren and optical timing"]
        DIAG["SWC-BCM-DIAG: Dem events, UDS 0x27 and 0x29 gate"]
        CRYPTO["SWC-BCM-CRYPTO: HSM challenge-response and event log"]
    end
    RTE["AUTOSAR RTE and VFB: 20 ms cyclic task, E2E protected ports"]
    subgraph BSW["Basic Software"]
        COM["Com, CanIf, LinIf, E2E Profile 1"]
        DEM["Dem and Dcm: 0x19 0x22 0x2E 0x2F 0x31 0x14"]
        CS["Csm, CryIf, SecOC, KeyM"]
        ECUM["EcuM, WdgIf, Fls, NvM"]
    end
    MCAL["MCAL: CAN FD, LIN, ADC, DIO, PWM"]
    subgraph DDM_SW["Door Module"]
        DDM["SWC-DDM-LOCK: E2E command check, latch debounce, local veto"]
    end
    subgraph ADAPT["TCU Adaptive Path"]
        DKEY["Digital Key Application: ARA UCM and SOME/IP"]
    end
    ACC --> RTE
    DOOR --> RTE
    ALARM --> RTE
    DIAG --> RTE
    CRYPTO --> RTE
    RTE --> COM
    RTE --> DEM
    RTE --> CS
    RTE --> ECUM
    COM --> MCAL
    DEM --> MCAL
    MCAL --> DDM
    CS --> HSM["HSM / Secure Element"]
    DKEY -->|"Authenticated backend provisioning and revocation"| COM
```

## State Flow and State Machine

`CH-BODY-ACC-008` access and alarm state machine covering operational, degraded and safe states. Trace to `REQ-BODY-DOOR-013`, `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-015`, `REQ-BODY-DOOR-028`, `REQ-BODY-ACC-006`, `REQ-BODY-ACC-007`.

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> ARMED_MONITORING: power OFF and closures closed and credential inside
    INIT --> DEGRADED_FAULT: E2E or supply invalid at start
    ARMED_MONITORING --> PENDING_LOCK: all credentials outside and exit debounce elapsed
    ARMED_MONITORING --> INHIBITED: credential inside or closure ajar
    INHIBITED --> ARMED_MONITORING: obstruction clears and credential inside
    INHIBITED --> PENDING_LOCK: obstruction clears and all credentials outside
    PENDING_LOCK --> ARMED_MONITORING: credential re-entry or driver override
    PENDING_LOCK --> LOCKING: 2 s timer active and auth valid
    PENDING_LOCK --> DEGRADED_FAULT: key zone or bus timeout
    LOCKING --> LOCKED_AND_ARMED: all doors confirmed locked and alarm set
    LOCKING --> DEGRADED_FAULT: actuator failure or local veto
    LOCKED_AND_ARMED --> ALARM_ACTIVE: valid intrusion trigger while armed
    ALARM_ACTIVE --> LOCKED_AND_ARMED: valid unset or alarm duration elapsed
    LOCKED_AND_ARMED --> IMMO_UNSET_RUNNING: authenticated start and immobilizer unset
    IMMO_UNSET_RUNNING --> LOCKED_AND_ARMED: ignition off and 5 min remote unset expired
    IMMO_UNSET_RUNNING --> DEGRADED_FAULT: no start permissive on auth failure
    LOCKED_AND_ARMED --> CRASH_UNLOCK: valid crash signal
    ALARM_ACTIVE --> CRASH_UNLOCK: valid crash signal
    CRASH_UNLOCK --> LOCKED_AND_ARMED: crash cleared and manual re-arm
    DEGRADED_FAULT --> ARMED_MONITORING: three consecutive valid cycles and voltage ok
    DEGRADED_FAULT --> CRASH_UNLOCK: valid crash signal overrides fault
```

## Module Design and Code-Level Design

**SWE.3 module contract (`CH-BODY-ACC-009`, trace `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-015`, `REQ-DDM-LOCK-011`, `REQ-DDM-LOCK-012`, `IF-ACC-001`, `IF-ACC-003`):**

| Field | Contract |
|---|---|
| Runnable | `Acc_WalkAwayMainFunction` on 20 ms cyclic task (illustrative); `Acc_AuthSessionMainFunction` event-driven on RKE, LF, UWB or UDS |
| Required ports | `Rte_Read_P_KeyZone_ZoneData` (E2E Profile 1), `Rte_Read_P_DoorStatus_Array` (E2E), `Rte_Read_P_PowerMode`, `Rte_Read_CrashSignal`, `Rte_Read_Dcm_SecLevel`, `Rte_Call_Csm_VerifySignature`, `Rte_Call_Csm_ChallengeResponse` |
| Provided ports | `Rte_Write_P_LockCmd_WalkAwayLockReq` (E2E counter), `Rte_Write_P_AccessStatus`, `Rte_Write_P_PermissiveAuth`, `Rte_Call_Dem_SetEventStatus` |
| Internal data | Static `Acc_StateType e_State`; `uint8 u8_ExitDebounceCnt`; `uint8 u8_BusValidCnt`; `uint8 u8_RetryCnt`; `uint8 u8_SecuritySession`; `uint16 u16_LockTimerMs`; `boolean b_StartPerm` and `boolean b_StartPermInv` dual-inverted; `Acc_SecEventBufferType` static ring buffer of 32 events (illustrative) |
| Error handling and return codes | `ACC_OK`, `ACC_VETO_IN_CABIN`, `ACC_VETO_AJAR`, `ACC_VETO_HANDLE`, `ACC_E2E_FAIL`, `ACC_AUTH_FAIL`, `ACC_TIMEOUT`, `ACC_FAULT`; any non-OK result holds the last confirmed lock state, suppresses confirmation and reports a Dem event |
| Security gate | Key learning, variant coding, actuator tests and security-event readout require an authenticated `0x27` SecurityAccess level or an authenticated `0x29` Authentication session; diagnostic session level is re-checked on every call, with attempt rate limiting and monotonic counter logging |
| Budget (illustrative) | WCET <= 5 ms per cycle; <= 16 KiB RAM; <= 64 KiB ROM; static allocation only |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative; trace `SWE4-ACC-001`, `SWE4-ACC-002`, `SWE4-ACC-003`, `SF-ACC-005`, `SF-ACC-006`, `SEC-ACC-004`):** static allocation, bounded loop, E2E and authentication checks before actuation, dual-inverted safety storage, Dem reporting, and 0x27/0x29 authentication considerations for diagnostic and key-management operations.

```c
#include "Acc_Types.h"
#include "Rte_Acc.h"
#include "Dem.h"
#include "Dcm.h"

#define ACC_TASK_PERIOD_MS      20U
#define ACC_WALKAWAY_LIMIT_MS   2000U
#define ACC_EXIT_DEBOUNCE_TICKS 25U
#define ACC_DOOR_COUNT          4U
#define ACC_E2E_OK             0U
#define ACC_AUTH_OK            1U
#define ACC_SESSION_0X27_LEVEL  3U
#define ACC_SESSION_0X29_AUTH   1U

typedef enum
{
    ACC_STATE_ARMED = 0,
    ACC_STATE_PENDING_LOCK,
    ACC_STATE_LOCKING,
    ACC_STATE_INHIBITED,
    ACC_STATE_DEGRADED
} Acc_StateType;

typedef struct
{
    boolean b_InCabin;
    boolean b_AllClosedLatched;
    boolean b_E2EValid;
    boolean b_AuthValid;
    boolean b_NoRelaySuspicion;
} Acc_LockQualType;

static Acc_StateType s_eState = ACC_STATE_DEGRADED;
static uint16 s_u16LockElapsedMs = 0U;
static uint8 s_u8ExitDebounce = 0U;
static boolean s_bStartPerm = false;
static boolean s_bStartPermInv = true; /* dual-inverted storage */
static boolean s_aDoorLatch[ACC_DOOR_COUNT];
static boolean s_aDoorVeto[ACC_DOOR_COUNT];
static uint8 s_u8LastZoneCounter = 0U;

static boolean Acc_IsStartPermConsistent(void)
{
    return ((s_bStartPerm == true) && (s_bStartPermInv == false)) ||
           ((s_bStartPerm == false) && (s_bStartPermInv == true));
}

static boolean Acc_IsServiceAuthorized(void)
{
    uint8 u8SecLevel = 0U;
    boolean bAuth029 = false;
    (void)Dcm_GetSecurityLevel(&u8SecLevel);
    (void)Dcm_GetAuthenticationState(&bAuth029);
    return ((u8SecLevel >= ACC_SESSION_0X27_LEVEL) || (bAuth029 == true));
}

static Acc_ReturnType Acc_EvaluateWalkAway(const Acc_LockQualType * const p_kQual)
{
    Acc_ReturnType eRet = ACC_VETO_IN_CABIN;
    uint8 u8Idx = 0U;
    boolean bDoorVeto = false;

    if ((p_kQual == NULL_PTR) || (p_kQual->b_E2EValid == false))
    {
        eRet = ACC_E2E_FAIL;
    }
    else if ((p_kQual->b_AuthValid == false) || (p_kQual->b_NoRelaySuspicion == false))
    {
        eRet = ACC_AUTH_FAIL;
    }
    else if (p_kQual->b_InCabin == true)
    {
        eRet = ACC_VETO_IN_CABIN;
    }
    else if (p_kQual->b_AllClosedLatched == false)
    {
        eRet = ACC_VETO_AJAR;
    }
    else
    {
        /* Bounded loop over statically allocated door feedback array */
        for (u8Idx = 0U; u8Idx < ACC_DOOR_COUNT; ++u8Idx)
        {
            if (s_aDoorVeto[u8Idx] == true)
            {
                bDoorVeto = true;
            }
        }
        if (bDoorVeto == true)
        {
            eRet = ACC_VETO_HANDLE;
        }
        else
        {
            eRet = ACC_OK;
        }
    }
    return eRet;
}

void Acc_WalkAwayMainFunction(void)
{
    Acc_LockQualType kQual;
    Acc_ReturnType eRet;
    uint8 u8Counter = 0U;

    kQual.b_InCabin = false;
    kQual.b_AllClosedLatched = false;
    kQual.b_E2EValid = false;
    kQual.b_AuthValid = false;
    kQual.b_NoRelaySuspicion = false;

    (void)Rte_Read_P_KeyZone_ZoneData(&kQual.b_InCabin,
                                      &kQual.b_AuthValid,
                                      &kQual.b_NoRelaySuspicion,
                                      &u8Counter);
    (void)Rte_Read_P_DoorStatus_Array(&s_aDoorLatch[0], &s_aDoorVeto[0]);

    /* E2E validation is mandatory before any actuation or timer start */
    if ((u8Counter != s_u8LastZoneCounter) && (kQual.b_AuthValid == true))
    {
        kQual.b_E2EValid = true;
        s_u8LastZoneCounter = u8Counter;
    }
    kQual.b_AllClosedLatched = Acc_AreAllDoorsLatched(&s_aDoorLatch[0]);

    eRet = Acc_EvaluateWalkAway(&kQual);
    if (eRet == ACC_OK)
    {
        if (s_u8ExitDebounce < ACC_EXIT_DEBOUNCE_TICKS)
        {
            s_u8ExitDebounce++;
            s_eState = ACC_STATE_PENDING_LOCK;
        }
        else
        {
            s_eState = ACC_STATE_LOCKING;
            s_u16LockElapsedMs += ACC_TASK_PERIOD_MS;
            if (s_u16LockElapsedMs <= ACC_WALKAWAY_LIMIT_MS)
            {
                (void)Rte_Write_P_LockCmd_WalkAwayLockReq(true);
            }
            else
            {
                s_eState = ACC_STATE_DEGRADED;
                (void)Dem_SetEventStatus(DEM_EV_WALKAWAY_TIMEOUT,
                                         DEM_EVENT_STATUS_FAILED);
            }
        }
    }
    else
    {
        s_u8ExitDebounce = 0U;
        s_u16LockElapsedMs = 0U;
        (void)Rte_Write_P_LockCmd_WalkAwayLockReq(false);
        s_eState = ACC_STATE_INHIBITED;
        if ((eRet == ACC_E2E_FAIL) || (eRet == ACC_AUTH_FAIL))
        {
            (void)Dem_SetEventStatus(DEM_EV_ACCESS_E2E_OR_AUTH,
                                     DEM_EVENT_STATUS_FAILED);
        }
    }

    /* Start permissive never asserted unless immobilizer UNSET and dual-inverted flags agree */
    if (Acc_IsStartPermConsistent() == false)
    {
        s_bStartPerm = false;
        s_bStartPermInv = true;
        (void)Dem_SetEventStatus(DEM_EV_IMMO_FLAG_MISMATCH,
                                 DEM_EVENT_STATUS_FAILED);
    }
}

void Acc_ServiceKeyLearning(uint8 u8RequestedLevel)
{
    /* UDS 0x27 SecurityAccess or 0x29 Authentication is required for key learning */
    if ((Acc_IsServiceAuthorized() == true) && (u8RequestedLevel == ACC_SESSION_0X27_LEVEL))
    {
        (void)Rte_Call_Csm_ChallengeResponse();
        Acc_LogSecurityEvent(ACC_EVENT_KEY_LEARN, ACC_LOG_AUTHENTICATED);
    }
    else
    {
        Acc_LogSecurityEvent(ACC_EVENT_UNAUTH_DENIED, ACC_LOG_MONOTONIC_ONLY);
        (void)Dem_SetEventStatus(DEM_EV_SEC_ACCESS_DENIED,
                                 DEM_EVENT_STATUS_FAILED);
    }
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ISO/SAE 21434:2021 supplies cybersecurity risk management across concept, development, production, operation, maintenance and decommissioning, including TARA, cybersecurity goals and incident response; complements ISO 26262. | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25; `docs/reality-check/SOURCES.md` SRC-021 | Standard / Verified |
| UN R155 requires a CSMS certificate, exhaustive risk assessment considering Annex 5 Part A, relevant Part B and C mitigations, testing, monitoring, forensic evidence and consensus-standard cryptographic modules; Annex 5 covers remote key, immobilizer and short-range wireless interference (16.1, 16.3) and key extraction (19.3, M11), with M20 for remote-access systems. | [UN R155 PDF](https://unece.org/sites/default/files/2021-03/R155e.pdf), accessed 2026-12-25; [VCA guidance](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-some-updating/), accessed 2026-12-25 | Standard / Verified |
| UN R116 Rev.1 sets immobilizer auto-SET within 60 s of key removal and never while running (8.2.3, 8.3.4.1), remote unset re-SET within 5 min (8.3.5.1.3), alarm audible 25 s to 30 s and optical 25 s to 5 min (6.3.2.2, 6.3.3.2), and 9 V to 15 V / 18 V 1 h / 24 V 1 min environmental ranges (6.4.1.1, 6.4.1.4); Annex 11 requires digital-key revocation and a 2,000 mm perimeter test and links digital-key safety to R155. | [UN R116 Rev.1 PDF](https://unece.org/sites/default/files/2023-09/R116r1e.pdf), accessed 2026-12-25; `docs/reality-check/REALITY_CHECK_REPORT.md` | Standard / Verified |
| Walk-away locking is a production OEM feature with explicit enable conditions (vehicle off, doors closed, no passive key or authorised phone inside, all credentials outside passive-entry zone); no lock delay is published, so the 2 s target remains the Task.md illustrative project target. | [Ford support article, archived 2026-06-16](https://web.archive.org/web/20260616124649/https://www.ford.com/support/how-tos/ford-app/phone-as-a-key/how-do-i-use-phone-as-a-key-with-walk-away-locking/), accessed 2026-12-25 | Vendor claim |
| CCC Digital Key Release 3.0 uses UWB time-of-flight secure ranging with BLE discovery and retains NFC for low-battery fallback, with keys in the device secure element; independent research shows relay attacks defeat cryptography alone and UWB or carrier-phase ranging still has physical-layer weaknesses requiring layered checks. | [CCC Digital Key whitepaper](https://carconnectivity.org/wp-content/uploads/2022/11/CCC_Digital_Key_Whitepaper_Approved.pdf), accessed 2026-12-25; [Francillon et al., NDSS 2011](https://www.ndss-symposium.org/ndss2011/relay-attacks-on-passive-keyless-entry-and-start-systems-in-modern-cars/), accessed 2026-12-25; [Olafsdottir et al., arXiv:1610.06077](https://arxiv.org/abs/1610.06077), accessed 2026-12-25; [Anliker et al., USENIX Security 2023](https://www.usenix.org/conference/usenixsecurity23/presentation/anliker), accessed 2026-12-25 | Vendor / consortium claim plus peer-reviewed research |
| AUTOSAR Classic layers, RTE/VFB, E2E and DCM/DEM services are normative for BCM SWC architecture; UDS is ISO 14229-1 and CAN FD / LIN are ISO 11898 / ISO 17987; software update engineering is ISO 24089. | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [DCM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [ISO 14229-1](https://www.iso.org/standard/72439.html), [ISO 24089](https://www.iso.org/standard/77796.html), accessed 2026-12-25 | Standard / Verified |
| MISRA C:2025 and CERT C static allocation, bounded loops, explicit initialisation and E2E-before-actuation pattern; 0x27 SecurityAccess and 0x29 Authentication gate key learning, coding and log readout. | [MISRA C:2025](https://www.misra.org.uk/), accessed 2026-12-26; [CERT C](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard), accessed 2026-12-26; `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` | Standard / Verified |
| 2 s walk-away lock target, 500 ms decision and 1.5 s actuation split, 100 ms wake, <= 100 uA quiescent current, 20 ms task, WCET <= 5 ms, DTC codes B1A00, B1B10, B1B20 and U1A00, and candidate ASIL A for `REQ-BODY-DOOR-013` and `REQ-BODY-DOOR-028` are engineering allocations pending HARA, timing measurement and OEM diagnostic specification. | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-024`, `REQ-NF-001`, `REQ-NF-005`, `docs/reality-check/REALITY_CHECK_REPORT.md` section 6 | (illustrative) / (assumption) |

## References

1. [Requirement Decomposition Standard](https://www.automotivespice.com/) - ASPICE 4.1 process context (SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4), accessed 2026-12-25; repository baseline `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`.
2. [ISO 26262:2018](https://www.iso.org/standard/68383.html) - functional safety, Parts 3/4/5/6/8, accessed 2026-12-25.
3. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - road vehicle cybersecurity engineering, accessed 2026-12-25.
4. [UNECE R155](https://unece.org/sites/default/files/2021-03/R155e.pdf) - cybersecurity and CSMS regulation, accessed 2026-12-25.
5. [UNECE R116 Rev.1](https://unece.org/sites/default/files/2023-09/R116r1e.pdf) - devices against unauthorised use, immobilizer, alarm systems and digital key Annex 11, accessed 2026-12-25.
6. [49 CFR 571.114](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.114) and [49 CFR 571.206](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.206) - US theft protection and child lock, accessed 2026-12-25.
7. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) and [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform/), accessed 2026-12-25.
8. [ISO 14229-1:2020](https://www.iso.org/standard/72439.html) - Unified Diagnostic Services, accessed 2026-12-25; [ISO 24089:2023](https://www.iso.org/standard/77796.html) - software update engineering, accessed 2026-12-25.
9. [CCC Digital Key Whitepaper](https://carconnectivity.org/wp-content/uploads/2022/11/CCC_Digital_Key_Whitepaper_Approved.pdf), accessed 2026-12-25.
10. [Francillon, Danev and Capkun, NDSS 2011](https://www.ndss-symposium.org/ndss2011/relay-attacks-on-passive-keyless-entry-and-start-systems-in-modern-cars/), accessed 2026-12-25; [Olafsdottir et al., arXiv:1610.06077](https://arxiv.org/abs/1610.06077), accessed 2026-12-25; [Anliker et al., USENIX Security 2023](https://www.usenix.org/conference/usenixsecurity23/presentation/anliker), accessed 2026-12-25.
11. [MISRA C:2025](https://www.misra.org.uk/), accessed 2026-12-26; [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard), accessed 2026-12-26.
12. [Ford Walk Away Locking support article, archived](https://web.archive.org/web/20260616124649/https://www.ford.com/support/how-tos/ford-app/phone-as-a-key/how-do-i-use-phone-as-a-key-with-walk-away-locking/), accessed 2026-12-25; [Microchip PEPS LF driver article](https://ww1.microchip.com/downloads/aemDocuments/documents/OTH/ProductDocuments/SupportingCollateral/article_ac9_how-to-define-the-lf-drivers-key.pdf), accessed 2026-12-25.

---
*See also: [Decomposition standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | [Level-chain template](../../../../templates/level-chain-template.md) | [Reality-check report](../../../../docs/reality-check/REALITY_CHECK_REPORT.md)*
