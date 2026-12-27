# ECU-AD-V2X Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-v2x.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-v2x.md).

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-V2X-<TYPE>-NNN` and trace back to canonical `ECU-AD-V2X` and the D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-V2X-FUN-001` | `ECU-AD-V2X` shall receive and transmit C-V2X PC5 ITS messages, applying regional radio channel and congestion-control parameters, and provide RF/link health to `ECU-AD-DC`. | ASIL-B *(illustrative)* / P1 | `UTP-V2X-001`, `ITP-V2X-003` | `ECU-AD-V2X`, `REQ-AD-FUN-011`; `UC-V2X-001`, `UC-V2X-002` |
| `REQ-V2X-FUN-002` | `ECU-AD-V2X` shall validate the ETSI TS 102 941 / TS 103 097 certificate chain to a CTL trust anchor, check `ITS-AID` and `SSP` permissions for the message service, verify CRL/CTL revocation state and verify the signature in the HSM before releasing any payload. | CAL 3 *(assumption)* / P1 | `UTP-V2X-002`, `ITP-V2X-004` | `ECU-AD-V2X`, `REQ-AD-SEC-005`; `UC-V2X-001`, `UC-V2X-004` |
| `REQ-V2X-FUN-003` | `ECU-AD-V2X` shall decode ASN.1 PER ITS containers into normalised SI-unit fields (position, velocity, heading, confidence, service identifier and generation time) and publish them as an `ITSMessage` advisory service over SOME/IP. | ASIL-B *(illustrative)* / P1 | `ITP-V2X-005` | `ECU-AD-V2X`, `REQ-AD-IF-006`; `UC-V2X-001`, `UC-V2X-003` |
| `REQ-V2X-FUN-004` | `ECU-AD-V2X` shall enforce message TTL and replay window against GNSS/PPS-derived time, rotate pseudonym certificates on policy schedule, and report rejected messages as structured security events. | ASIL-B / CAL 3 *(illustrative)* / P1 | `ITP-V2X-006` | `ECU-AD-V2X`, `REQ-AD-SEC-005`; `UC-V2X-004` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-V2X-PRF-001` | Reception-to-advisory latency shall be <=100 ms *(illustrative)* for PC5 decode, HSM verification and SOME/IP publication; an expiration beyond the 500 ms message TTL *(assumption)* shall invalidate the advisory. | ASIL-B *(illustrative)* / P1 | `STP-V2X-003` (HIL RF + HSM timing trace) | `ECU-AD-V2X`, `REQ-AD-PRF-002`; `UC-V2X-001` |
| `REQ-V2X-PRF-002` | GNSS 1-PPS and `IEEE 802.1AS` gPTP alignment shall keep the V2X timestamp error within 1 ms *(assumption)*; loss of GNSS time beyond a 100 ms holdover *(assumption)* shall gate advisory publication. | ASIL-B *(illustrative)* / P1 | `STP-V2X-004` | `ECU-AD-V2X`, `REQ-AD-PRF-003`; `UC-V2X-001`, `UC-V2X-003` |
| `REQ-V2X-PRF-003` | HSM signature verification shall complete within 10 ms per message *(assumption)* with a bounded queue of 8 jobs *(assumption)*; queue overflow shall shed lowest-priority messages first while never bypassing verification. | CAL 3 *(assumption)* / P1 | `ITP-V2X-007` (load stress) | `ECU-AD-V2X`, `REQ-AD-PRF-007`; `UC-V2X-002` |
| `REQ-V2X-PRF-004` | CRL/CTL freshness shall be checked against a configured validity interval assumed <=24 h *(assumption)*; on freshness expiry the affected `ITS-AID` services shall fail closed until a signed CRL/CTL update is verified. | CAL 3 *(assumption)* / P1 | `STP-V2X-005`, `ITP-V2X-008` | `ECU-AD-V2X`; `UC-V2X-004` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-V2X-SAF-001` | `ECU-AD-V2X` implements the allocation of Safety Goal `SG-AD-004` (no hazardous motion request caused by untrusted or stale external-cooperation data): ASIL-B *(illustrative)* requirement allocated to a non-actuating advisory producer; final vehicle safety is enforced by `ECU-AD-SF` plausibility and the `SAFETY-ISLAND` supervisor. | ASIL-B *(illustrative)* / P1 | `ATP-V2X-001`, `STP-V2X-006` | `ECU-AD-V2X`, `REQ-AD-SAF-003`; `UC-V2X-001` |
| `REQ-V2X-SAF-002` | Technical Safety Requirement `TSR-V2X-001`: detection of signature failure, revoked certificate, `ITS-AID`/`SSP` mismatch, replay, GNSS jump, TTL expiry or decoder range violation shall within the FTTI budget of 100–150 ms *(illustrative)* drive the safe state (`ITS_MESSAGE_REJECTED`, advisory suppression, DTC and security event) with no actuation path. | ASIL-B *(illustrative)* / P1 | `STP-V2X-007`, `ITP-V2X-009` (fault injection) | `ECU-AD-V2X`, `REQ-AD-SAF-005`; `UC-V2X-001`, `UC-V2X-002` |
| `REQ-V2X-SAF-003` | SOTIF measures per ISO 21448:2022 shall address cooperative-message insufficiency (position spoofing by a valid but misbehaving peer, GPS-denied remote devices, RSU map mismatch) by treating V2X as advisory only and requiring cross-modality plausibility in `ECU-AD-SF` before hazard escalation. | ASIL-B *(illustrative)* / P1 | `ATP-V2X-002` (scenario catalogue) | `ECU-AD-V2X`, `REQ-AD-SAF-006`; `UC-V2X-001`, `UC-V2X-003` |
| `REQ-V2X-SAF-004` | Freedom from interference shall be demonstrated between the V2X trust partition and QM modem/radio tasks via time-space partitioning, memory protection and HSM access control; loss of V2X shall never degrade `ECU-AD-CA` / `ECU-AD-CTRL` safety channels. | ASIL-B *(illustrative)* / P1 | `STP-V2X-008`, `ITP-V2X-010` | `ECU-AD-V2X`; `UC-V2X-005` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-V2X-SEC-001` | Every inbound/outbound ITS message shall be bound to an ECDSA signature, certificate chain to a configured CTL trust anchor, `ITS-AID` + `SSP` service permission check and CRL/CTL revocation check per ETSI TS 102 941 / TS 103 097 / TS 103 601 *(standard)*; a failed check is fail-closed. | CAL 3 *(assumption)* / P1 | `UTP-V2X-002`, `ITP-V2X-011` | `ECU-AD-V2X`, `REQ-AD-SEC-005`; `UC-V2X-001`, `UC-V2X-004` |
| `REQ-V2X-SEC-002` | HSM-protected pseudonym keys shall rotate on a signed policy schedule with no reuse across linkage windows *(assumption)*; private keys shall never leave the HSM, and debug access shall be disabled in production. | CAL 3 *(assumption)* / P1 | `ITP-V2X-012`, `STP-V2X-009` | `ECU-AD-V2X`, `REQ-AD-SEC-003`; `UC-V2X-004` |
| `REQ-V2X-SEC-003` | All rejected messages, revocation hits, HSM fault events and diagnostic elevation attempts shall be logged as ISO/SAE 21434 security events to `ECU-SY-DEM` / `ECU-SY-SEC` with signed timestamp, supporting UN R155 incident response and CSMS evidence. | CAL 2 *(assumption)* / P2 | `ITP-V2X-013` | `ECU-AD-V2X`, `REQ-AD-SEC-004`; `UC-V2X-004`, `UC-V2X-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229-1:2026 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-V2X-DIA-001` | `ECU-AD-V2X` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1:2026 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard timing values from D3 baseline)*. | QM–ASIL-B / P1 | `ITP-V2X-014` | `ECU-AD-V2X`, `REQ-AD-DIA-001`; `UC-V2X-005` |
| `REQ-V2X-DIA-002` | PC5 link loss, HSM fault, invalid signature, expired CRL/CTL, `ITS-AID`/`SSP` denial, GNSS time loss and pseudonym-store corruption shall set source-specific DTCs in the `U1A50`–`U1A5F` range *(assumption)* and set the `V2X_UNAVAILABLE` bit in the `ECU-AD-DC` health DID. | ASIL-B / CAL 3 *(illustrative)* / P1 | `STP-V2X-010`, `ITP-V2X-015` | `ECU-AD-V2X`, `REQ-AD-DIA-002`; `UC-V2X-001`, `UC-V2X-004` |
| `REQ-V2X-DIA-003` | CRL/CTL import, regional `ITS-AID`/`SSP` policy tables and pseudonym policy parameters shall be written only via authenticated `0x31` routines with signed payload, monotonic revision and checksum before NvM commit; failed commit retains the previous valid set. | CAL 3 *(assumption)* / P1 | `ITP-V2X-016` | `ECU-AD-V2X`, `REQ-AD-DIA-003`, `REQ-V2X-SEC-001`; `UC-V2X-004` |
| `REQ-V2X-DIA-004` | `ECU-AD-V2X` shall expose DID values for CTL/CRL revision and age, active `ITS-AID`/`SSP` bitmask, HSM status, last rejection reason, GNSS/PPS offset and last 8 security-event digests *(assumption)* for `ECU-SY-DEM` and `ECU-SY-EDR`. | QM–ASIL-B / P2 | `STP-V2X-011` | `ECU-AD-V2X`, `REQ-AD-DIA-004`; `UC-V2X-005` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-V2X-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate regional PC5 CAM/DENM reception with advisory HMI only; SPaT/GLOSA to ADS is not required. | QM / P1 | `ATP-V2X-003` | `ECU-AD-V2X`, `REQ-AD-CFG-001`; `UC-V2X-001`, `UC-V2X-002` |
| `REQ-V2X-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable the full CAM/DENM/SPaT/MCM policy set, `ITS-AID`/`SSP` allow-list and advisory feed to `ECU-AD-ADS` / `ECU-AD-ACC` *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-V2X-004` | `ECU-AD-V2X`, `REQ-AD-CFG-002`; `UC-V2X-003` |
| `REQ-V2X-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select the heavy-vehicle PC5 profile and regional CRL/CTL distribution source *(assumption)*; an unknown or tampered signed variant manifest shall inhibit V2X activation and report `U1A5E`. | ASIL-B *(illustrative)* / P1 | `ATP-V2X-005`, `ITP-V2X-017` | `ECU-AD-V2X`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-V2X-005` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-V2X-IF-001` | PC5 air interface shall carry ETSI TS 103 097 security headers and ASN.1 PER payloads; the zone-to-HPC boundary shall expose an `ITSMessage` SOME/IP service over 100BASE-T1 with versioned schema and a fixed capability vector *(standard mapping + assumption)*. | ASIL-B *(illustrative)* / P1 | `ITP-V2X-018` (schema conformance) | `ECU-AD-V2X`, `REQ-AD-IF-006`; `UC-V2X-001` |
| `REQ-V2X-IF-002` | `ITSMessage` fields shall use SI units (m, m/s, rad, s), network byte order in SOME/IP payloads and an explicit generation-time reference to GNSS/GPTP time; consumers shall never use arrival time as generation time *(assumption aligned with ADI timestamp principle)*. | ASIL-B *(illustrative)* / P1 | `ITP-V2X-019` | `ECU-AD-V2X`, `REQ-AD-IF-002`; `UC-V2X-003` |
| `REQ-V2X-IF-003` | The 100BASE-T1 `ITSMessage` stream shall use AUTOSAR E2E Profile 5 (8-bit counter, 16-bit CRC polynomial 0x1021, system-unique 16-bit Data ID) plus SecOC MAC where supported; because event-triggered SOME/IP topics are not covered for timeliness by E2E alone, `V2X-Freshness` shall own the explicit TTL/replay timeout reaction *(standard: AUTOSAR FO E2E)*. | ASIL-B / CAL 3 *(illustrative)* / P1 | `ITP-V2X-020` (E2E fault injection) | `ECU-AD-V2X`, `REQ-AD-IF-003`, `REQ-AD-IF-006`; `UC-V2X-001` |
| `REQ-V2X-IF-004` | GNSS 1-PPS shall feed `ECU-AD-MAP` and `ECU-NW-TSYNC`, with `IEEE 802.1AS` gPTP distributing the domain clock; MACsec shall protect the backbone segment and 802.1Qbv shall schedule safety ADAS traffic ahead of V2X advisory bursts. | ASIL-B *(illustrative)* / P1 | `STP-V2X-012`, `ITP-V2X-021` | `ECU-AD-V2X`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-V2X-001` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-V2X-ENV-001` | V2X RF module, roof/front antenna and `ZCU-FL` housing shall meet UN R10 electromagnetic compatibility and ISO 16750 temperature, humidity, vibration and chemical loading; antenna-open/short shall be detectable by `V2X-PC5` VSWR/health supervision. | QM–ASIL-B / P1 | `STP-V2X-013` (EMC and environmental qualification) | `ECU-AD-V2X`, `REQ-AD-ENV-001`; `UC-V2X-005` |
| `REQ-V2X-ENV-002` | During crank dip or eFuse load-shed, PC5 transmit duty cycle shall be reduced first while RX trust verification, HSM state retention and SOME/IP diagnostic reachability shall remain supplied with hold-up storage *(assumption: 10 s safety-island supply)*. | ASIL-B *(illustrative)* / P1 | `STP-V2X-014` (crank-dip test) | `ECU-AD-V2X`, `REQ-AD-ENV-002`; `UC-V2X-005` |
| `REQ-V2X-ENV-003` | Thermal derate shall shed non-safety TX bursts before reducing RX verification or CRL/CTL refresh; HSM temperature outside the qualified range shall fail-closed V2X trust and set `U1A52`. | ASIL-B *(illustrative)* / P1 | `STP-V2X-015` (thermal chamber) | `ECU-AD-V2X`, `REQ-AD-ENV-003`; `UC-V2X-004` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---
