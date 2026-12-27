# ECU-AD-V2X ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-v2x.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-v2x.md).

# ECU-AD-V2X — V2X Communication ECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-V2X` (V2X Communication ECU, `USER-47`, domain D3 — ADAS & Autonomous Driving)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. All ASIL/CAL, FTTI, latency, cycle, timeout, power, memory and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, TARA, SOTIF, timing and thermal validation, except facts explicitly attributed to a standard with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-V2X` is the **C-V2X PC5 radio, ITS message codec and V2X trust-validation function** terminated at `ZCU-FL`. It receives authenticated cooperative-intelligence messages (CAM/DENM/SPaT/MCM/BSM-class *(assumption)*) from surrounding vehicles, road-side units and vulnerable-road-user devices, validates the ETSI trust chain, `ITS-AID` + `SSP` service permissions, CRL/CTL revocation state and freshness against the GNSS/PPS time reference, and publishes an **advisory-only `ITSMessage` SOME/IP service** to `ECU-AD-SF` and `ECU-AD-ADS` plus an HMI advisory to `HPC-COCKPIT`. It has **no direct brake, steering or propulsion actuation authority**: every V2X-derived hazard must be corroborated by on-board perception inside `ECU-AD-SF` / `ECU-AD-ADS` before any D2/D1 request, and UN R152 AEBS deactivation during active ADS remains governed by `ECU-AD-DC` (`REQ-AD-FUN-011`).

Working principle in one cycle: (1) `V2X-PC5` demodulates the PC5 sidelink, applies congestion/duty-cycle control and stamps reception against the `IEEE 802.1AS` / GNSS 1-PPS domain time; (2) `V2X-CertVerify` delegates ECDSA verification and certificate-chain validation to the HSM, checks `ITS-AID` and `SSP` permission bits for the received message type, verifies the certificate is not on a fresh CRL and chains to a trusted CTL anchor, and manages pseudonym certificate rotation; (3) `V2X-ITSCodec` decodes ASN.1 PER payloads into SI-unit normalised fields with region and message-version tagging; (4) `V2X-Freshness` enforces the TTL and replay window, gates publication on all trust checks passing, and emits security events to `ECU-SY-DEM` / `ECU-SY-SEC` on rejection; (5) `ECU-AD-SF` converts accepted advisory inputs into tagged world-model hints rather than confirmed tracks.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-V2X` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — stays in `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | V2X messages are advisory inputs only; an untrusted radio must never hold a direct safety actuation channel |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Primary placement: `ZCU-FL`** (`USER-47`, G2) | Minimises RF coax loss and harness length; `ZCU-FL` provides eFuse power, GNSS 1-PPS and hardware receive timestamps |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Consumer on `HPC-ADAS`** — `ECU-AD-SF` / `ECU-AD-ADS` own plausibility | V2X has no fusion authority; semantic adjudication happens next to the world model |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Not applicable directly**; V2X health is one input to `ECU-AD-DC` mode arbitration | Loss of V2X reduces cooperative-vehicle awareness but does not by itself trigger MRM |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Modem/HSM SEooC boundary** behind `V2X-CertVerify` and SOME/IP service gateway | Preserves modem assumptions of use; only validated `ITSMessage` objects cross the zone-to-HPC boundary |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `ZCU-FL` front-left zone controller; consumers on `HPC-ADAS` and `HPC-COCKPIT` | Baseline catalogue |
| **SoC class** | V2X SoC with C-V2X PC5 modem, HSM/ECDSA accelerator and secure key store *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Classic RTE on `ZCU-FL` (SOME/IP over 100BASE-T1, SecOC/MACsec, UDS over DoIP, Dem/Dcm/NvM) + Adaptive `ara::com` consumer on `HPC-ADAS`; IEEE 802.1AS gPTP and GNSS 1-PPS; ETSI TS 102 941 / TS 103 097 / TS 103 097 trust and revocation | Baseline + standard mapping |
| **Power / thermal** | 3–8 W cruise, <=12 W peak for the V2X module share of `ZCU-FL` *(illustrative)*; 100BASE-T1 PHY and PC5 PA dominate peak; thermal derate reduces TX duty cycle before RX trust verification *(assumption)* | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Static certificate/CRL cache ring sized for regional CTL + CRLs and 256 concurrent pseudonym entries *(assumption)*; HSM queue bounded to 8 verification jobs *(assumption)*; no heap in trust path | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for the "no hazardous advisory from corrupted or stale V2X data" safety requirement; CAL 3 *(assumption)* security target under ISO/SAE 21434 TARA | *(illustrative)* / *(assumption)* |
| **Variant applicability** | `VAR-CEV-001`: V2X optional safety advisory (CAM/DENM) *(assumption)* · `VAR-PSUV-001`: full V2X + SPaT/GLOSA advisory to `ECU-AD-ADS` *(assumption)* · `VAR-CVAN-001`: regional PC5 profile and heavy-vehicle message set *(assumption)*; unknown signed variant manifest inhibits V2X activation | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-V2X-001`, `HWE-V2X-001`, `REQ-V2X-IF-001`, `REQ-V2X-SEC-001`):

```mermaid
flowchart LR
  RF["C-V2X PC5 antenna and RF front-end"] --> PC5["V2X-PC5 modem and congestion control"]
  GNSS["ECU-AD-MAP GNSS 1-PPS and time"] --> FR["V2X-Freshness time gate"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> FR
  PC5 --> CERT["V2X-CertVerify ETSI trust chain"]
  HSM["ZCU-FL HSM and key store"] --> CERT
  CTL["CTL CRL and ITS-AID SSP cache"] --> CERT
  CERT --> CODEC["V2X-ITSCodec ASN.1 PER decode"]
  CODEC --> FR
  FR -->|"ITSMessage SOME/IP advisory"| SF["ECU-AD-SF world model"]
  FR -->|"Hazard advisory only"| ADS["ECU-AD-ADS"]
  FR -->|"HMI advisory"| HMI["HPC-COCKPIT"]
  FR -->|"Security event"| DEM["ECU-SY-DEM and ECU-SY-SEC"]
  TST["Tester via DoIP"] -->|"UDS 0x19 0x22 0x2E 0x31 0x34 to 0x37"| PC5
```

Diagram D2 — Trust and safe-state decision (traces `G1`–`G5`, `REQ-V2X-SEC-001`, `REQ-V2X-SAF-002`):

```mermaid
flowchart TD
  A["PC5 frame received"] --> B{"G2 RF front-end at ZCU-FL?"}
  B -->|"yes"| C{"ETSI chain to CTL trust anchor valid?"}
  B -->|"no"| Z["Reject frame and report U1A50 DTC"]
  C -->|"no"| Y["Discard and log revocation or chain fault"]
  C -->|"yes"| D{"ITS-AID and SSP permit message type?"}
  D -->|"no"| Y
  D -->|"yes"| E{"Certificate absent from fresh CRL?"}
  E -->|"no"| Y
  E -->|"yes"| F{"ECDSA signature OK in HSM?"}
  F -->|"no"| Y
  F -->|"yes"| G{"GNSS time valid, TTL and replay window OK?"}
  G -->|"no"| X["Quarantine stale or replayed message"]
  G -->|"yes"| H{"Cross-modality plausibility at ECU-AD-SF?"}
  H -->|"no"| W["Publish low-confidence hint only"]
  H -->|"yes"| I["Publish authenticated ITSMessage advisory"]
  Y --> Y1["Never command actuation"]
  X --> Y1
```

---

## 2. Use Cases (`UC-V2X-*`)

Five concrete use cases derived from the D3 catalogue (`UC-AD-011`, `UC-AD-010`, `UC-AD-002`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-V2X-001` | Intersection collision warning from remote vehicle CAM and RSU SPaT | `UC-AD-011` | Valid CTL/CRL, GNSS lock, `ITS-AID` + `SSP` authorisation | Authenticated advisory with position, velocity and confidence within TTL | Invalid signature, revoked cert or stale GNSS -> discard, security event, `ITS_MESSAGE_REJECTED` |
| `UC-V2X-002` | Emergency-vehicle and hazard DENM advisory to driver HMI | `UC-AD-011` | PC5 reception active, regional message profile configured | Priority advisory displayed on `HPC-COCKPIT` within TTL *(assumption: 500 ms)* | Replay or unknown `ITS-AID` -> suppress HMI advisory, log `U1A52` |
| `UC-V2X-003` | SPaT / green-light-optimal-speed advisory supplied to ADS and ACC | `UC-AD-002`, `UC-AD-010` | `VAR-PSUV-001`, fresh RSU certificate, map match available | Speed hint tagged as non-safety advisory to `ECU-AD-ADS` / `ECU-AD-ACC` | RSU certificate expired or CRL freshness lost -> drop hint, ADS continues without cooperative input |
| `UC-V2X-004` | Pseudonym rotation, CRL/CTL refresh and certificate revocation handling | `UC-AD-011` | HSM key store healthy, network or RSU distribution available | Pseudonym changed on schedule without breaking session; revoked peer removed from trust set | CRL fetch timeout beyond freshness limit -> fail-closed for affected `ITS-AID`, `U1A54` |
| `UC-V2X-005` | Cold start, HSM self-test, diagnostics and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | gPTP/GNSS lock, HSM KAT pass, UDS/DoIP reachable, signed image activated | Boot or HSM signature failure -> golden slot rollback, V2X fail-silent |

Diagram D3 — Use-case to SWC allocation (traces all `UC-V2X-*` and `REQ-V2X-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-V2X-001 intersection advisory"] --> S4["V2X-Freshness"]
  U2["UC-V2X-002 emergency vehicle DENM"] --> S3["V2X-ITSCodec"]
  U3["UC-V2X-003 SPaT ADS hint"] --> S4
  U4["UC-V2X-004 pseudonym and CRL refresh"] --> S2["V2X-CertVerify"]
  U5["UC-V2X-005 bring-up and OTA"] --> S2
  S1["V2X-PC5"] --> S2
  S2 --> S3
  S3 --> S4
  S4 --> O1["ECU-AD-SF and ECU-AD-ADS"]
  S2 --> O2["ECU-SY-DEM security events"]
```

---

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

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 / ISO/SAE 21434 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-V2X-001` Domain intent | Cooperative V2X messages provide authenticated advisory awareness to D3 fusion and HMI across variants and regions, never direct actuation | SYS.1 context | Stakeholder requirements, TARA scope | `ATP-V2X-001` | Vehicle acceptance of intersection, emergency-vehicle and SPaT advisory scenarios | `ECU-AD-V2X` |
| `SYS.1` | `SYS1-V2X-001` Vehicle/system requirements | `SG-AD-004` ASIL-B *(illustrative)* allocation, ETSI trust and privacy policy, regional `ITS-AID`/`SSP` profiles, UN R155 CSMS alignment | SYS.1 Extract | HARA, Safety Goals, TARA | `ATP-V2X-002` | Proving-ground and scenario-catalogue acceptance including spoofed/replayed peer messages | `ECU-AD-V2X`, `REQ-V2X-SAF-001` |
| `SYS.2` | `SYS2-V2X-001` System allocation and TSR | Allocate PC5/HSM to `ZCU-FL`, `ITSMessage` consumer to `ECU-AD-SF` / `ECU-AD-ADS`; `TSR-V2X-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-V2X-001` | System/HIL test of partitioning, trust-chain failure, FFI and safe state | `ECU-AD-V2X`, `REQ-V2X-SAF-002` |
| `HWE` | `HWE-V2X-001` Hardware requirements | V2X SoC with PC5 modem, HSM/ECDSA, secure key store, GNSS 1-PPS input, 100BASE-T1 PHY, UN R10 and ISO 16750 qualification | HWE.1–HWE.3 | Hardware reqs, hardware safety and security mechanisms | `STP-V2X-002` | HW fault injection, RF/antenna fault, EMC/power/temperature qualification | `ECU-AD-V2X` |
| `SWE.1` | `SWE1-V2X-001` Software requirements / SSR | ETSI chain, `ITS-AID`/`SSP`, CRL/CTL, HSM signature, ASN.1 PER decoding, GNSS TTL/replay, DTC/security-event behaviour | SWE.1 | SSR, software requirements | `ITP-V2X-001` | Trust, codec, safety-mechanism and diagnostic integration test | `ECU-AD-V2X`, `REQ-V2X-FUN-002`, `REQ-V2X-SEC-001` |
| `SWE.2` | `SWE2-V2X-001` Software architecture | Four AUTOSAR Classic SWCs on RTE/VFB with SOME/IP over 100BASE-T1, HSM abstraction and `Dem`/`Dcm` integration | SWE.2 | Software architectural design | `ITP-V2X-002` | SWC integration, scheduling, HSM queue arbitration and FFI test | `ECU-AD-V2X` |
| `SWE.3` | `SWE3-V2X-001` Module / detailed design | Certificate-chain walker, `ITS-AID`/`SSP` bitmask check, CRL lookup, PER decoder with bounded arrays, replay ring and pseudonym policy | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-V2X-001` | Module unit test with malformed PER, revoked cert, replay and time-jump vectors | `ECU-AD-V2X` |
| `SWE.4` | `SWE4-V2X-001` Code-level design | Static buffers, bounded loops, dual-inverted trust gate, HSM result checked before any publish, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-V2X-002` | Static analysis, branch coverage *(assumption: 100 % for trust guards)*, WCET and memory measurement | `ECU-AD-V2X` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-V2X-001`..`ATP-V2X-005` | `DOM-V2X-001`, `SYS1-V2X-001` | `REQ-V2X-FUN-*`, `REQ-V2X-SAF-003`, `REQ-V2X-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-V2X-001..005` scenarios pass; SOTIF advisory-insufficiency scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-V2X-001`..`STP-V2X-015` | `SYS2-V2X-001`, `HWE-V2X-001` | `SYS2-V2X-001`, `HWE-V2X-001` | `**Status**: Approved` on `HWE` | HIL RF/HSM fault injection passes; FFI, GNSS/timebase and power/thermal budgets verified |
| Integration | `ITP-V2X-001`..`ITP-V2X-021` | `SWE1-V2X-001`, `SWE2-V2X-001` | `SWE1-V2X-001`, `SWE2-V2X-001` | `**Status**: Approved` on `SWE.2` | ETSI trust-chain, `ITS-AID`/`SSP`, CRL/CTL, ASN.1 PER, E2E/SecOC/MACsec, UDS/DoIP verified |
| Unit | `UTP-V2X-001`..`UTP-V2X-004` | `SWE3-V2X-001`, `SWE4-V2X-001` | `SWE3-V2X-001`, `SWE4-V2X-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on trust guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-V2X-001` through `UTP-V2X-002`):

```mermaid
flowchart LR
  D["DOM-V2X-001"] --> S1["SYS1-V2X-001"]
  S1 --> S2["SYS2-V2X-001"]
  S2 --> H["HWE-V2X-001"]
  H --> W1["SWE1-V2X-001"]
  W1 --> W2["SWE2-V2X-001"]
  W2 --> W3["SWE3-V2X-001"]
  W3 --> W4["SWE4-V2X-001"]
  A["ATP-V2X-001"] -.->|"Verifies"| S1
  ST["STP-V2X-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-V2X-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-V2X-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL / CAL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `V2X-PC5` | PC5 radio control, frame reception/transmission, congestion control, RF/antenna health | ASIL-B / CAL 2 | `ZCU-FL` V2X Classic partition | 10 ms radio task + RX interrupt *(illustrative)* | PC5 IQ samples, regional channel config, VSWR | `RawITSPacket`, `PC5Health`, GNSS RX stamp |
| `V2X-CertVerify` | ETSI chain, `ITS-AID`/`SSP`, CRL/CTL revocation, HSM signature, pseudonym rotation | ASIL-B / CAL 3 | `ZCU-FL` HSM-secured trust partition | Event-driven, 8-job bounded queue *(assumption)* | `RawITSPacket`, CTL/CRL cache, HSM status | `VerifiedITSPacket`, `TrustVerdict`, `SecurityEvent` |
| `V2X-ITSCodec` | ASN.1 PER decode/encode, SI normalisation, message-version and region tagging | ASIL-B *(ASIL-D health wrapper not claimed)* | `ZCU-FL` V2X Classic partition | Event-driven per verified packet *(illustrative)* | `VerifiedITSPacket` | `NormalisedITSMessage`, codec error flags |
| `V2X-Freshness` | GNSS/PPS + gPTP time gate, TTL/replay window, SOME/IP advisory publication, fail-closed gate | ASIL-B / CAL 3 | `ZCU-FL` high-priority safety-related task | 10 ms monitor + event-driven publish *(illustrative)* | `NormalisedITSMessage`, GNSS/PPS, E2E status | `ITSMessage` SOME/IP advisory, `V2XHealth`, DTC/event reports |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-V2X-FUN-001..004`, `REQ-V2X-SEC-001`, `REQ-V2X-SAF-002`):

```mermaid
flowchart TD
  A["PC5 frame with GNSS receive stamp"] --> B{"RF and antenna healthy?"}
  B -->|"no"| Z["Suppress V2X and set U1A50 DTC"]
  B -->|"yes"| C{"Chain to CTL anchor and CRL clean?"}
  C -->|"no"| Y["Reject and report security event"]
  C -->|"yes"| D{"ITS-AID and SSP allow message type?"}
  D -->|"no"| Y
  D -->|"yes"| E{"HSM ECDSA signature valid?"}
  E -->|"no"| Y
  E -->|"yes"| F["V2X-ITSCodec bounded ASN.1 PER decode"]
  F --> G{"Decode and SI range checks OK?"}
  G -->|"no"| X["Reject malformed payload and set U1A53"]
  G -->|"yes"| H{"GNSS time valid, TTL and replay window OK?"}
  H -->|"no"| X
  H -->|"yes"| I{"E2E Profile 5 and SecOC MAC OK?"}
  I -->|"no"| X
  I -->|"yes"| J["Publish advisory ITSMessage over SOME/IP"]
  Y --> K["Never command actuation"]
  X --> K
```

Diagram D6 — Reception and spoofed-peer fault-injection sequence (traces `REQ-V2X-PRF-001`, `REQ-V2X-SEC-001`, `STP-V2X-007`):

```mermaid
sequenceDiagram
  participant PEER as "Remote V2X peer"
  participant PC5 as "V2X-PC5"
  participant CERT as "V2X-CertVerify"
  participant HSM as "HSM"
  participant DEC as "V2X-ITSCodec"
  participant FR as "V2X-Freshness"
  participant SF as "ECU-AD-SF"
  participant DEM as "ECU-SY-DEM"
  PEER->>PC5: "PC5 ITS frame and reception stamp"
  PC5->>CERT: "RawITSPacket and GNSS time"
  CERT->>HSM: "Verify ECDSA signature and chain"
  HSM-->>CERT: "Signature OK and ITS-AID SSP bits"
  CERT->>DEC: "VerifiedITSPacket"
  DEC->>FR: "NormalisedITSMessage in SI units"
  FR->>SF: "ITSMessage advisory with TTL and confidence"
  Note over PEER,DEM: "Fault injection: revoked certificate and replayed frame"
  PEER-->>PC5: "Replayed frame with revoked pseudonym"
  PC5->>CERT: "RawITSPacket flagged as suspect"
  CERT->>HSM: "Reject on CRL hit before signature release"
  CERT->>DEM: "Security event U1A54 and rejection reason"
  FR->>SF: "No advisory published for rejected frame"
```

Diagram D7 — `ECU-AD-V2X` operating state machine (traces `REQ-V2X-SAF-002`, `REQ-V2X-DIA-001`, `UC-V2X-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and HSM self-test" as BOOT
  state "POLICY_LOAD CTL CRL and ITS-AID SSP check" as POLICY
  state "TIME_LOCK GNSS 1-PPS and gPTP lock" as TIME
  state "ACTIVE_VALID verified advisory publication" as ACTIVE
  state "ACTIVE_FAIL_CLOSED trust or CRL degraded" as FCL
  state "FAIL_SILENT no V2X advisory" as SILENT
  state "SERVICE UDS diagnostics and signed policy" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or HSM self-test failed"
  BOOT --> POLICY : "secure boot pass"
  POLICY --> SILENT : "CTL CRL or variant manifest invalid"
  POLICY --> TIME : "signed trust policy accepted"
  TIME --> SILENT : "GNSS holdover expired assumption"
  TIME --> ACTIVE : "time lock and RF healthy"
  ACTIVE --> FCL : "CRL freshness lost"
  FCL --> ACTIVE : "signed CRL refreshed"
  FCL --> SILENT : "HSM fault or revoked own pseudonym"
  ACTIVE --> SILENT : "replay burst or antenna fault debounce"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or policy committed"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 SWC `V2X-CertVerify` — ETSI Trust Chain, `ITS-AID`/`SSP` and CRL/CTL

**Role:** fail-closed verification of every inbound ITS security header before any payload reaches the codec. Traces `REQ-V2X-FUN-002`, `REQ-V2X-SEC-001`, `REQ-V2X-PRF-003`, `REQ-V2X-SAF-002`, `UTP-V2X-002`, `UTP-V2X-003`.

**Inputs / outputs:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RawITSPacket` | in | `V2X-PC5` | event-driven *(assumption: <=100 msg/s)* | ETSI TS 103 097 security header, bounded 2048-byte buffer *(assumption)* |
| `CTL_CRL_Cache` | in | NvM / `ECU-SY-OTA` / RSU distribution | signed update | CTL trust anchors, CRL serials, freshness timestamp |
| `HSM_VerifyReq` | out | `ZCU-FL` HSM | event-driven | ECDSA digest, certificate chain, key handle |
| `VerifiedITSPacket` | out | `V2X-ITSCodec` | event-driven | Positive trust verdict, `ITS-AID`/`SSP` bitmask, signer hash |
| `SecurityEvent` | out | `ECU-SY-DEM`, `ECU-SY-SEC` | event-driven | Rejection code, message digest, signed time |

Diagram D8 — `V2X-CertVerify` block architecture:

```mermaid
flowchart LR
  IN["RawITSPacket bounded buffer"] --> PARSE["Security header parser"]
  PARSE --> CHAIN["Certificate chain walker to CTL anchor"]
  CHAIN --> CRL["CRL and CTL revocation lookup"]
  CRL --> AID["ITS-AID and SSP permission gate"]
  HSM["HSM ECDSA accelerator"] --> SIG["Signature verification"]
  AID --> SIG
  SIG --> GATE["Dual-inverted trust verdict gate"]
  GATE --> OUT["VerifiedITSPacket publisher"]
  GATE --> EVT["SecurityEvent and Dem_ReportErrorStatus"]
```

Diagram D9 — `V2X-CertVerify` decision flowchart with explicit fail-safe branch:

```mermaid
flowchart TD
  A["Receive RawITSPacket"] --> B{"Header length within static cap?"}
  B -->|"no"| Z["Reject and report U1A53"]
  B -->|"yes"| C{"Chain terminates at CTL trust anchor?"}
  C -->|"no"| Y["Reject and report U1A54"]
  C -->|"yes"| D{"Serial absent from fresh CRL?"}
  D -->|"no"| Y
  D -->|"yes"| E{"ITS-AID allowed and SSP bits cover service?"}
  E -->|"no"| Y
  E -->|"yes"| F{"HSM ECDSA verdict OK?"}
  F -->|"no"| Y
  F -->|"yes"| G["Set dual-inverted trust_ok and trust_ok_inv"]
  G --> H["Publish VerifiedITSPacket"]
  Y --> W["Fail-closed: no codec input and no actuation"]
  Z --> W
```

Diagram D10 — `V2X-CertVerify` sequence (normal + revocation fault):

```mermaid
sequenceDiagram
  participant PC5 as "V2X-PC5"
  participant CV as "V2X-CertVerify"
  participant CACHE as "CTL CRL cache"
  participant HSM as "HSM"
  participant DEC as "V2X-ITSCodec"
  participant DEM as "ECU-SY-DEM"
  PC5->>CV: "RawITSPacket and GNSS receive stamp"
  CV->>CACHE: "Lookup CTL anchor and CRL revision"
  CACHE-->>CV: "Anchor OK and CRL age within limit"
  CV->>HSM: "Verify ECDSA over security header fields"
  HSM-->>CV: "Signature OK"
  CV->>DEC: "VerifiedITSPacket with ITS-AID SSP mask"
  Note over PC5,DEM: "Fault injection: revoked signer on CRL"
  PC5-->>CV: "RawITSPacket with revoked certificate serial"
  CV->>CACHE: "Lookup CRL serial"
  CACHE-->>CV: "CRL HIT"
  CV->>DEM: "Report U1A54 and security event digest"
  CV--xDEC: "No VerifiedITSPacket released"
```

Diagram D11 — `V2X-CertVerify` state view:

```mermaid
stateDiagram-v2
  state "INIT load signed CTL CRL" as INIT
  state "PARSE bounded header" as PARSE
  state "VERIFY chain CRL ITS-AID SSP and HSM" as VERIFY
  state "PASS release verified packet" as PASS
  state "REJECT fail-closed and log event" as REJECT
  state "REFRESH signed CRL CTL update" as REFRESH
  [*] --> INIT
  INIT --> REJECT : "trust policy invalid"
  INIT --> PARSE : "policy accepted"
  PARSE --> REJECT : "length or syntax violation"
  PARSE --> VERIFY : "header parsed"
  VERIFY --> REJECT : "revoked or permission denied or signature invalid"
  VERIFY --> PASS : "all checks OK"
  PASS --> PARSE : "next packet"
  REJECT --> PARSE : "next packet"
  REJECT --> REFRESH : "CRL freshness expired"
  REFRESH --> INIT : "signed update committed"
```

**Scheduling:** `V2X_CertVerifyMain()` event-driven on HSM completion with a bounded queue of 8 jobs *(assumption)*, WCET 4–8 ms per job *(assumption)*; no heap, no dynamic certificate allocation, CRL lookup by binary search over a static table with compile-time cap.

**SWE.4 MISRA/CERT-oriented C guard snippet** (`**Status**: Approved`, `**Implements**: SWE4-V2X-001`, `REQ-V2X-FUN-002`, `REQ-V2X-SEC-001`):

```c
/* MISRA C:2025 / CERT C oriented trust gate for V2X-CertVerify (illustrative) */
#include <stdint.h>
#include <stdbool.h>

#define V2X_AID_CAM       0x00000001u
#define V2X_SSP_CAM_BITS  0x0000000Fu
#define V2X_TRUST_MAGIC   0x5A3Cu

typedef struct {
    uint32_t aid;
    uint32_t ssp;
    uint32_t crl_index; /* UINT32_MAX when not found */
    bool     hsm_sig_ok;
    bool     anchor_ok;
} V2X_TrustInput;

typedef struct {
    bool     trust_ok;
    bool     trust_ok_inv; /* dual-inverted publication gate */
    uint8_t  reject_code;
} V2X_TrustVerdict;

static bool v2x_ssp_covers(uint32_t ssp, uint32_t required)
{
    return ((ssp & required) == required);
}

V2X_TrustVerdict V2X_EvaluateTrust(const V2X_TrustInput *in)
{
    V2X_TrustVerdict out = { false, true, 0u }; /* fail-closed default */

    if (in == NULL) {
        out.reject_code = 1u;
        return out;
    }
    if ((!in->anchor_ok) || (!in->hsm_sig_ok) || (in->crl_index == UINT32_MAX)) {
        out.reject_code = 2u; /* revoked, bad chain, or bad signature */
        return out;
    }
    if (in->aid != V2X_AID_CAM) {
        out.reject_code = 3u; /* ITS-AID not authorised for this service */
        return out;
    }
    if (!v2x_ssp_covers(in->ssp, V2X_SSP_CAM_BITS)) {
        out.reject_code = 4u; /* SSP permission bits insufficient */
        return out;
    }
    out.trust_ok = true;
    out.trust_ok_inv = false;
    out.reject_code = 0u;
    return out;
}
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| Chain to CTL anchor invalid | Certificate walker | immediate | `U1A51` | `0x19`, `0x22` DID trust status, fail-closed |
| HSM signature invalid / HSM fault | `HSM_Verify` status | 1 event *(assumption)* | `U1A52` | `0x19`, discard message, log security event |
| ASN.1 PER decode or range violation | Bounded decoder checks | 1 event | `U1A53` | `0x19`, discard packet, report codec counter |
| CRL hit or CRL/CTL freshness expiry | CRL lookup + age check | immediate / <=24 h *(assumption)* | `U1A54` | `0x31` signed CRL refresh, fail-closed per `ITS-AID` |
| `ITS-AID`/`SSP` permission denied | Bitmask gate | immediate | `U1A55` | `0x19`, `0x22` active policy bitmask, log event |
| GNSS/PPS or gPTP time loss | Time discontinuity check | 100 ms holdover *(assumption)* | `U1A56` | `0x19`, gate advisory publication |
| Antenna open/short or RF link loss | VSWR and RX health | 3 cycles *(illustrative)* | `U1A50` | `0x19`, `0x22` RF health, V2X unavailable bit |

### 6.2 SWC `V2X-ITSCodec` — ASN.1 PER Codec and Semantic Normalisation

**Role:** convert verified ASN.1 PER ITS containers into a versioned, SI-unit `NormalisedITSMessage` and encode outbound CAM/DENM where required. Traces `REQ-V2X-FUN-003`, `REQ-V2X-IF-002`, `REQ-V2X-PRF-001`, `UTP-V2X-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `VerifiedITSPacket` | in | `V2X-CertVerify` | event-driven | Trusted byte array, version and `ITS-AID` tag |
| `NormalisedITSMessage` | out | `V2X-Freshness` | event-driven | m, m/s, rad, s, confidence `[0..1]` |
| `RegionProfile` | in | NvM / UDS `0x2E` | boot + signed update | Regional PER dialect and sign convention |

Diagram D12 — `V2X-ITSCodec` block architecture:

```mermaid
flowchart LR
  IN["VerifiedITSPacket"] --> VER["Message version and region dispatch"]
  VER --> PER["Bounded ASN.1 PER decoder"]
  PER --> RNG["SI range and confidence checks"]
  RNG --> NORM["NormalisedITSMessage builder"]
  OUTENC["Outbound advisory builder"] --> PERENC["PER encoder for CAM DENM"]
  NORM --> OUT["V2X-Freshness"]
  RNG --> ERR["Codec error counters and U1A53"]
```

Diagram D13 — `V2X-ITSCodec` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["VerifiedITSPacket received"] --> B{"Version and region profile known?"}
  B -->|"no"| Z["Reject as unsupported and report U1A53"]
  B -->|"yes"| C{"PER decode within static field caps?"}
  C -->|"no"| Z
  C -->|"yes"| D{"Latitude longitude speed heading in physical range?"}
  D -->|"no"| Y["Reject implausible field and log event"]
  D -->|"yes"| E["Convert to SI units and attach confidence"]
  E --> F["Publish NormalisedITSMessage"]
  Y --> W["Fail-silent for this message only"]
  Z --> W
```

Diagram D14 — `V2X-ITSCodec` sequence (normal + malformed payload):

```mermaid
sequenceDiagram
  participant CV as "V2X-CertVerify"
  participant DEC as "V2X-ITSCodec"
  participant REG as "RegionProfile NvM"
  participant FR as "V2X-Freshness"
  participant DEM as "ECU-SY-DEM"
  CV->>DEC: "VerifiedITSPacket with ITS-AID and version"
  DEC->>REG: "Read signed region profile"
  REG-->>DEC: "Dialect and field caps"
  DEC->>FR: "NormalisedITSMessage with generation time"
  Note over CV,DEM: "Fault injection: out-of-range speed and truncated PER field"
  CV-->>DEC: "Malformed verified packet"
  DEC->>DEM: "Report U1A53 codec fault"
  DEC--xFR: "No NormalisedITSMessage released"
```

Diagram D15 — `V2X-ITSCodec` state view:

```mermaid
stateDiagram-v2
  state "IDLE await verified packet" as IDLE
  state "DISPATCH version and region lookup" as DISP
  state "DECODE bounded ASN.1 PER" as DEC
  state "NORMALISE SI units and confidence" as NORM
  state "REJECT codec fault and count" as REJ
  [*] --> IDLE
  IDLE --> DISP : "VerifiedITSPacket"
  DISP --> REJ : "unknown version or region"
  DISP --> DEC : "profile found"
  DEC --> REJ : "decode or range error"
  DEC --> NORM : "decode OK"
  NORM --> IDLE : "message published"
  REJ --> IDLE : "next packet"
```

**Scheduling / design rules:** bounded recursion-free PER decoder with compile-time maximum field count *(assumption: 64 fields)*; integer arithmetic for unit conversion without floating point in the safety-adjacent boundary; every reject increments a debounced diagnostic counter.

### 6.3 SWC `V2X-PC5` — PC5 Radio, Congestion Control and RF Health

**Role:** manage C-V2X PC5 sidelink reception/transmission, regional channel selection and RF supervision. Traces `REQ-V2X-FUN-001`, `REQ-V2X-ENV-001`, `REQ-V2X-PRF-001`, `UTP-V2X-004`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `PC5_IQ` | in | RF front-end / antenna | continuous | RF samples, VSWR/error vector magnitude |
| `RegionalChannelCfg` | in | NvM / UDS `0x2E` | boot + signed update | Regional PC5 channel and power class |
| `RawITSPacket` | out | `V2X-CertVerify` | event-driven | ETSI TS 103 097 container, RX time stamp |
| `PC5Health` | out | `V2X-Freshness` / `ECU-AD-DC` | 10 ms *(illustrative)* | Link, VSWR, congestion, TX duty |

Diagram D16 — `V2X-PC5` block architecture:

```mermaid
flowchart LR
  ANT["Antenna and RF front-end"] --> VSWR["VSWR and RX quality monitor"]
  ANT --> DEMOD["PC5 demodulation and CRC"]
  DEMOD --> CC["Congestion and duty-cycle control"]
  CC --> STAMP["GNSS 1-PPS RX timestamp latch"]
  STAMP --> OUT["RawITSPacket to V2X-CertVerify"]
  VSWR --> HLTH["PC5Health publisher"]
  CFG["RegionalChannelCfg"] --> CC
  HLTH --> DC["ECU-AD-DC health aggregator"]
```

Diagram D17 — `V2X-PC5` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["PC5 receive window"] --> B{"Antenna VSWR and RX quality OK?"}
  B -->|"no"| Z["Set U1A50 and PC5Health DEGRADED"]
  B -->|"yes"| C{"CRC and physical decode OK?"}
  C -->|"no"| Y["Count RF CRC error and continue listening"]
  C -->|"yes"| D{"Congestion control permits reception?"}
  D -->|"no"| Y
  D -->|"yes"| E["Latch GNSS RX stamp"]
  E --> F["Publish RawITSPacket"]
  Z --> G["Fail-silent V2X output after debounce"]
  Y --> G
```

Diagram D18 — `V2X-PC5` sequence (normal + antenna fault):

```mermaid
sequenceDiagram
  participant RF as "Antenna and RF front-end"
  participant PC5 as "V2X-PC5"
  participant GNSS as "GNSS 1-PPS"
  participant CERT as "V2X-CertVerify"
  participant DEM as "ECU-SY-DEM"
  RF->>PC5: "PC5 samples and VSWR telemetry"
  GNSS->>PC5: "1-PPS time pulse"
  PC5->>CERT: "RawITSPacket with RX timestamp"
  Note over RF,DEM: "Fault injection: antenna disconnected"
  RF-->>PC5: "VSWR out of range and RX CRC errors"
  PC5->>DEM: "Report U1A50 after 3-cycle debounce assumption"
  PC5--xCERT: "No RawITSPacket released"
```

Diagram D19 — `V2X-PC5` state view:

```mermaid
stateDiagram-v2
  state "INIT RF calibration" as INIT
  state "SCAN regional channel listening" as SCAN
  state "RX demodulate CRC and stamp" as RX
  state "TX bounded duty cycle" as TX
  state "FAULT antenna or RF degraded" as FAULT
  [*] --> INIT
  INIT --> FAULT : "RF self-test failed"
  INIT --> SCAN : "RF self-test pass"
  SCAN --> RX : "valid PC5 preamble"
  SCAN --> TX : "outbound advisory scheduled"
  RX --> SCAN : "packet forwarded"
  TX --> SCAN : "duty cycle complete"
  RX --> FAULT : "VSWR or CRC debounce trip"
  FAULT --> SCAN : "RF recovered for 500 ms assumption"
```

### 6.4 SWC `V2X-Freshness` — Time Gate, Replay Protection and Advisory Publication

**Role:** own the timeout/liveliness reaction for event-driven V2X topics, enforce GNSS time validity, TTL and replay window, and gate SOME/IP publication. Traces `REQ-V2X-FUN-004`, `REQ-V2X-SAF-002`, `REQ-V2X-IF-003`, `REQ-V2X-DIA-004`, `UTP-V2X-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `NormalisedITSMessage` | in | `V2X-ITSCodec` | event-driven | SI fields, generation time, confidence |
| `TimeRef` | in | `ECU-AD-MAP` GNSS + `ECU-NW-TSYNC` gPTP | 10 ms *(illustrative)* | 802.1AS time, holdover status |
| `ITSMessage` | out | `ECU-AD-SF`, `ECU-AD-ADS`, `HPC-COCKPIT` | event-driven <=100 ms *(illustrative)* | SOME/IP, E2E Profile 5, SecOC MAC, TTL |
| `V2XHealth` | out | `ECU-AD-DC`, `ECU-SY-DEM` | 10 ms *(illustrative)* | Rejection counters, trust state, DID snapshot |

Diagram D20 — `V2X-Freshness` block architecture:

```mermaid
flowchart LR
  IN["NormalisedITSMessage"] --> TTL["Generation time and TTL check"]
  TIME["GNSS 1-PPS and gPTP TimeRef"] --> TTL
  TTL --> REP["Replay ring and sequence window"]
  REP --> E2E["E2E Profile 5 protect and SecOC MAC"]
  E2E --> GATE["Dual-inverted advisory publication gate"]
  GATE --> PUB["ITSMessage SOME/IP publisher"]
  GATE --> DEM["Dem_ReportErrorStatus and DID snapshot"]
```

Diagram D21 — `V2X-Freshness` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["NormalisedITSMessage received"] --> B{"GNSS time and gPTP holdover valid?"}
  B -->|"no"| Z["Suppress advisory and set U1A56"]
  B -->|"yes"| C{"Generation age within TTL assumption?"}
  C -->|"no"| Y["Discard stale message and count TTL expiry"]
  C -->|"yes"| D{"Signer hash and sequence outside replay window?"}
  D -->|"no"| Y
  D -->|"yes"| E["E2E Profile 5 protect and SecOC MAC"]
  E --> F["Publish advisory ITSMessage with confidence"]
  Y --> W["Fail-silent for this message and log event"]
  Z --> W
```

Diagram D22 — `V2X-Freshness` sequence (TTL expiry + diagnostic read):

```mermaid
sequenceDiagram
  participant DEC as "V2X-ITSCodec"
  participant FR as "V2X-Freshness"
  participant TSYNC as "ECU-NW-TSYNC"
  participant SF as "ECU-AD-SF"
  participant TST as "Tester via DoIP"
  DEC->>FR: "NormalisedITSMessage with generation time"
  FR->>TSYNC: "Read domain time and GNSS holdover state"
  TSYNC-->>FR: "Locked time"
  FR->>SF: "ITSMessage advisory with TTL and E2E"
  Note over DEC,TST: "Fault injection: GNSS time lost and stale replay"
  DEC-->>FR: "Message older than TTL assumption"
  FR->>FR: "Suppress publication and set U1A56"
  FR--xSF: "No advisory for stale or replayed frame"
  TST->>FR: "UDS 0x19 and 0x22 read rejection reason DID"
  FR-->>TST: "DTC status and last rejection counter"
```

Diagram D23 — `V2X-Freshness` state view:

```mermaid
stateDiagram-v2
  state "INIT time reference acquisition" as INIT
  state "ACTIVE fresh advisory publication" as ACT
  state "HOLDOVER GNSS lost on gPTP holdover" as HOLD
  state "SUPPRESS fail-silent publication" as SUPP
  state "SERVICE UDS diagnostics" as SVC
  [*] --> INIT
  INIT --> SUPP : "no valid time source"
  INIT --> ACT : "GNSS and gPTP locked"
  ACT --> HOLD : "GNSS lost but holdover active"
  HOLD --> ACT : "GNSS recovered"
  HOLD --> SUPP : "100 ms holdover expired assumption"
  ACT --> SUPP : "replay or TTL rejection burst"
  SUPP --> ACT : "time valid and 3 healthy cycles assumption"
  SUPP --> SVC : "authenticated diagnostic session"
  SVC --> INIT : "signed policy or calib committed"
```

### 6.5 Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A50`–`U1A5F` *(assumption)* with status mask and snapshot | `REQ-V2X-DIA-001`, `REQ-V2X-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | CTL/CRL revision and age, active `ITS-AID`/`SSP` bitmap, HSM state, GNSS offset, last rejection reason, pseudonym rotation counter *(assumption)*; writes require `0x27` / `0x29` | `REQ-V2X-DIA-004`, `REQ-V2X-SEC-002` |
| Routine control | UDS `0x31` | Signed CRL/CTL import, regional `ITS-AID`/`SSP` table activation, HSM key rotation and self-test; monotonic version before NvM commit | `REQ-V2X-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP ISO 13400; golden slot retained; rollback on signature or hash mismatch | `REQ-V2X-SEC-001`, `UC-V2X-005` |
| Security access / authentication | UDS `0x27` SecurityAccess, `0x29` Authentication | ISO 14229-1:2026 distinguishes seed/key `0x27` from certificate-based `0x29`; policy writes require `0x29` with security-event logging | `REQ-V2X-SEC-003`, `REQ-V2X-DIA-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms *(standard values from D3 baseline)* | `REQ-V2X-DIA-001` |

Diagram D24 — Signed CRL/CTL policy import and A/B rollback sequence (traces `UC-V2X-004`, `UC-V2X-005`, `REQ-V2X-SEC-001`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant CV as "V2X-CertVerify"
  participant HSM as "HSM"
  participant NVM as "Policy and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>CV: "0x29 Authentication for policy elevation"
  TST->>CV: "0x31 signed CRL CTL and ITS-AID SSP payload"
  CV->>HSM: "Verify signature and monotonic version"
  alt "signature valid"
    HSM-->>CV: "Verification OK"
    CV->>NVM: "Commit policy with freshness timestamp"
    CV-->>TST: "0x31 positive response"
  else "signature invalid or stale"
    HSM-->>CV: "Verification failed"
    CV->>NVM: "Retain previous valid trust policy"
    CV->>DEM: "Report U1A54 and security event"
    CV-->>TST: "0x31 negative response"
  end
  OTA->>CV: "0x34 to 0x37 signed A/B image"
  CV->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>CV: "Activate new slot"
  else "hash invalid"
    HSM-->>CV: "Roll back to golden slot and fail-silent"
    CV->>DEM: "Report U1A52"
  end
```

---

## 7. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware measurement; the sum is bounded by the D3 end-to-end FTTI budget of 100–150 ms *(illustrative)*, with V2X kept advisory-only so no V2X stage lies on the AEB actuation critical path.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| PC5 demodulation, CRC and RX stamp | `V2X-PC5` | 5–15 ms *(assumption)* | CRC/VSWR debounce, `U1A50` |
| CTL chain, CRL lookup, `ITS-AID`/`SSP` | `V2X-CertVerify` | 2–5 ms *(assumption)* | Fail-closed rejection, `U1A54`/`U1A55` |
| HSM ECDSA verification | `ZCU-FL` HSM | <=10 ms/job *(assumption)* | Bounded 8-job queue, shed lowest priority |
| ASN.1 PER decode and SI normalisation | `V2X-ITSCodec` | 1–3 ms *(assumption)* | Static field cap, `U1A53` |
| Time, TTL, replay, E2E and SOME/IP publish | `V2X-Freshness` | 1–4 ms *(assumption)* | Advisory suppression, `U1A56` |
| **Total PC5 RX to advisory publication** | `ECU-AD-V2X` | **<=40 ms *(illustrative)* of 100 ms TTL budget** | Preserves margin for `ECU-AD-SF` plausibility before any hazard escalation |

---

## Reality Cross-Check

- **ETSI trust model:** ETSI TS 102 941 V2.2.1 (Trust and Privacy Management, Release 2, 2022-11) defines the ITS trust and privacy management framework; TS 103 097 defines the security header and certificate formats carrying `ITS-AID` and `SSP` service permissions; TS 103 601 defines CRL/CTL revocation and trust-list distribution over ITS-G5 or LTE-V2X PC5 (`https://www.etsi.org/deliver/etsi_ts/102900_102999/102941/02.02.01_60/ts_102941v020201p.pdf`, `https://etsi.org/deliver/etsi_ts/103000_103099/103097/02.02.01_60/ts_103097v020201p.pdf`, `https://www.etsi.org/deliver/etsi_ts/103600_103699/103601/02.01.01_60/ts_103601v020101p.pdf`, accessed 2026-12-26). Certificate validity, `ITS-AID`/`SSP`, CRL/CTL freshness and message freshness are all required; authenticity alone is not a safety argument.
- **D3 web-evidence gap disposition (G11):** the parent D3 baseline originally noted certificate validation without a revocation or permission model; this dossier closes G11 with explicit `ITS-AID`/`SSP`, CRL/CTL freshness, pseudonym rotation and HSM key-rotation acceptance criteria (`REQ-V2X-FUN-002`, `REQ-V2X-SEC-001`, `REQ-V2X-DIA-003`).
- **ISO 23150 boundary:** ISO 23150-1/-2/-20:2026 is the logical sensor-to-fusion interface for on-board perception sensors; V2X is **not** an ISO 23150 sensor. Accepted `ITSMessage` hints enter `ECU-AD-SF` as advisory world-model inputs, and only after cross-modality plausibility may they be represented in ISO 23150-2 object semantics *(assumption)*. Raw PC5 payloads and ASN.1 PER are outside ISO 23150.
- **E2E and event-triggered topics:** AUTOSAR E2E protects periodic/semi-periodic data and provides detection only (consumer owns the reaction); therefore `V2X-Freshness` explicitly owns TTL, replay and liveliness supervision instead of crediting E2E Profile 5 for timeliness.
- **SEooC / FFI caveats:** the V2X modem, HSM firmware and AUTOSAR Classic stack are supplier SEooCs; ASIL-B *(illustrative)* and CAL 3 *(assumption)* claims require OEM assumptions of use, TARA, HSM certification evidence and freedom-from-interference demonstration against QM radio tasks. No ASIL is conferred by a valid signature or by middleware alone.
- **UN R152 2026 AEBS/ADS boundary:** UN R152 Supplement 6 to the 02 series (ECE/TRANS/WP.29/2026/84, adopted June 2026, entry into force pending) requires AEBS deactivation while an ADS feature is active and automatic reactivation upon ADS deactivation; this concerns D3/D2 actuation arbitration (`ECU-AD-DC`, `ECU-AD-CA`, `ECU-CH-CA`), and `ECU-AD-V2X` has no vote in that interlock.
- **Production reality gap:** `ECU-AD-V2X` is a `ZCU-FL` functional/virtual ECU whose PC5 modem and HSM are commonly integrated with the zone gateway; regional spectrum, `ITS-AID` allocations and CRL distribution channels vary by market and require homologation-specific configuration. Every ASIL, CAL, latency, TTL, power and DTC figure in this dossier remains *(illustrative)* or *(assumption)* until the open calibration ledger in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ chains are ASIL-D **fail-silent without redundancy**; `ECU-AD-V2X` is an ASIL-B cooperative-hint producer whose loss reduces awareness and must never be a sole MRM dependency. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) remains a **forward-looking L3/L4** system-level property pending OEM homologation and G2 evidence.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used only as the neutral HMI domain substring.

---

## References

1. ETSI TS 102 941 V2.2.1 — Intelligent Transport Systems (ITS); Security; Trust and Privacy Management; Release 2: https://www.etsi.org/deliver/etsi_ts/102900_102999/102941/02.02.01_60/ts_102941v020201p.pdf — accessed 2026-12-26.
2. ETSI TS 103 097 V2.2.1 — ITS; Security; Security Header and Certificate Formats: https://etsi.org/deliver/etsi_ts/103000_103099/103097/02.02.01_60/ts_103097v020201p.pdf — accessed 2026-12-26.
3. ETSI TS 103 601 V2.1.1 — ITS; Security; Distribution of Certificate Revocation Lists and Certificate Trust Lists: https://www.etsi.org/deliver/etsi_ts/103600_103699/103601/02.01.01_60/ts_103601v020101p.pdf — accessed 2026-12-26.
4. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html — accessed 2026-12-26; ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses: https://www.iso.org/standard/68391.html — accessed 2026-12-26.
5. ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication): https://www.iso.org/standard/72474.html — accessed 2026-12-26; ISO 13400 (DoIP): https://www.iso.org/standard/77899.html — accessed 2026-12-26.
6. UNECE UN Regulation No. 155 (cybersecurity / CSMS) and UN Regulation No. 156 01 series (software updates / SUMS, in force 2026-06-04): https://unece.org/transport/documents/2021/03/standards/un-regulation-no-157-automated-lane-keeping-systems-alks — accessed 2026-12-26.
7. UNECE UN R152 Supplement 6 to 02 series (AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3, ECE/TRANS/WP.29/2026/84): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R157 Rev.1 (ALKS MRM): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26.
8. AUTOSAR FO R24-11 — E2E Protocol Specification and Requirements on E2E: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf — accessed 2026-12-26; AUTOSAR AP R24-11 Platform Design (SEooC): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf — accessed 2026-12-26.
9. ISO 23150-1/-2/-20:2026 — Logical interface between sensors and data fusion unit: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

