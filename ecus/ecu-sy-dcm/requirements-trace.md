# ECU-SY-DCM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dcm.md).

## 3. Mandatory Requirement Catalogue (8 Types, 27 Rows)

All numeric thresholds, timers, capacities and budgets are *(illustrative)* or *(assumption)* unless directly attributable to a cited standard in `## References`. DTC labels are symbolic placeholders pending OEM diagnostics authority allocation.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-FUN-001` | `ECU-SY-DCM` shall dispatch ISO 14229-1:2026 UDS services over DoIP, UDSonCAN and UDSonLIN with session handling, NRC generation and positive/negative response semantics. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-DIAG-001` | ASIL-B / SEC · P1 | `ATP-DCM-001`, `ITP-DCM-002` | `UC-DCM-001` |
| `REQ-DCM-FUN-002` | `SWC-DCM-SVC` shall expose `0x19` DTC/freeze-frame and `0x22` DID readout from `ECU-SY-DEM`, including the RXSWIN DID required by UN R156 01-series `7.2.1.2`, without asserting any actuator output. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-004` | ASIL-B · P1 | `ATP-SY-007`, `ITP-DCM-004` | `UC-DCM-002`, `UC-DCM-005` |
| `REQ-DCM-FUN-003` | `SWC-DCM-SESSION` shall manage `0x10` default/extended/programming sessions, `0x3E` TesterPresent, `0x11` ECUReset, `0x28` CommunicationControl and `0x85` ControlDTCSetting with guaranteed restoration on commit, timeout or rollback. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-003` | ASIL-B · P1 | `ATP-SY-005`, `ITP-DCM-003` | `UC-DCM-004` |
| `REQ-DCM-FUN-004` | `SWC-DCM-AUTH` shall support `0x29` Authentication (APCE/ACR with optional DHE session key for `0x84`) and hardened `0x27` SecurityAccess fallback through HSM-backed handles. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-001` | SEC · P1 | `ATP-SY-008`, `ITP-DCM-003` | `UC-DCM-003`, `UC-DCM-006` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-PERF-001` | `ECU-SY-DCM` shall enforce UDS `P2server_max` <= 50 ms, `P2*server_max` <= 5000 ms after NRC `0x78`, and `S3Server` 5000 ms *(standard defaults; verify against licensed ISO 14229-2)* across DoIP and UDSonCAN routes. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-PERF-003` | ASIL-B · P1 | `ATP-SY-007`, DoIP/UDS conformance tester | `UC-DCM-001` |
| `REQ-DCM-PERF-002` | Under a routing-activation or UDS flood *(illustrative: 5000 frames/s burst)*, `SWC-DCM-ROUTER` shall apply token-bucket rate limiting within *(illustrative: 20 ms)* while preserving P2/P2* for allowlisted legitimate testers. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-PERF-004` | SEC · P1 | `ATP-DCM-002`, traffic generator | `UC-DCM-001` |
| `REQ-DCM-PERF-003` | `0x29` APCE challenge-response and HSM key derivation shall complete within UDS response budgets *(illustrative: <= 50 ms typical, NRC `0x78` extension permitted)* without blocking safety heartbeat supervision. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-PERF-003` | SEC · P2 | `ITP-DCM-003`, UDS tester | `UC-DCM-003` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-SAFE-001` | Freedom from interference: UDS parsing, authentication faults and programming session entry shall never assert an actuator output, write safety-plane state or starve `ECU-SY-SAFE` heartbeat supervision. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-DCM-002`, `ITP-DCM-006` | `UC-DCM-003`, `UC-DCM-004` |
| `REQ-DCM-SAFE-002` | `0x2F` InputOutputControl and `0x31` RoutineControl shall be request-only: execution is gated by an independent safety/application SWC checking standstill, voltage and inhibit state; on gate loss the default safe output is retained. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `ATP-SY-008`, `ITP-DCM-005` | `UC-DCM-003` |
| `REQ-DCM-SAFE-003` | Dependent failure analysis shall cover shared power, clock, Ethernet/CAN fabric and diagnostic session state between `ECU-SY-DCM` and `ECU-SY-SAFE`, with ASIL-B(D) decomposition prerequisites and hardware metric retention recorded *(illustrative pending OEM HARA)*. | `HAZ` / `ECU-SY-DCM` · `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-DCM-002`, DFA review | `UC-DCM-004` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-SEC-001` | Privileged services (`0x10 0x02`, `0x2E`, `0x2F`, `0x31`, `0x34`) shall require `0x29` Authentication preferred over `0x27`; legacy `0x27` shall use TRNG-seeded HMAC-SHA256 with device-bound key in HSM and attempt/delay counters. | `SYS.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-001` | SEC · P1 | `ATP-SY-008`, negative UDS suite | `UC-DCM-003` |
| `REQ-DCM-SEC-002` | DoIP routing activation shall enforce logical-address allowlist and, where TLS is enabled *(assumption: ISO 13400-2:2025 optional TLS on TCP 3496 explicitly activated)*, certificate validation plus `0xE0` secured routing activation with Further action `0x10`; base DoIP is not authentication. | `SYS.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-002` | SEC · P1 | `ATP-DCM-002`, DoIP fuzzer | `UC-DCM-001` |
| `REQ-DCM-SEC-003` | Remote diagnostic over cellular/Wi-Fi shall mandate bidirectional `0x29` APCE with DHE session-key derivation and `0x84` SecuredDataTransmission for post-authentication frames, with certificate revocation checked via `ECU-SY-PKI`. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-SEC-003` | SEC · P1 | `ATP-DCM-003`, mTLS emulator | `UC-DCM-006` |
| `REQ-DCM-SEC-004` | Diagnostic attempts, session escalations and negative responses shall be reported as security events to `ECU-SY-SEC`/`ECU-SY-SOC` to cover UN R155 Annex 5 threats 18.3 (OBD dongle) and 20.5 (diagnostic data changes). | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-SEC-004` | SEC · P1 | `ITP-DCM-006`, SIEM emulator | `UC-DCM-003` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-DIAG-001` | `ECU-SY-DCM` shall generate NRC `0x22` conditionsNotCorrect, `0x31` requestOutOfRange, `0x33` securityAccessDenied, `0x34` authenticationRequired, `0x35`..`0x37` key/auth attempt and delay errors, and `0x78` responsePending within P2/P2* budgets. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-001` | ASIL-B / SEC · P1 | `ATP-SY-008`, negative UDS suite | `UC-DCM-002`, `UC-DCM-003` |
| `REQ-DCM-DIAG-002` | DTC readout shall support `0x19` subfunctions `0x01`, `0x02`, `0x04`, `0x06`, `0x0A` with status mask, snapshot and extended data records sourced from `ECU-SY-DEM`, and `0x14` ClearDiagnosticInformation only in authenticated diagnostic session. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-004` | ASIL-B · P1 | `ATP-SY-007`, Dem integration bench | `UC-DCM-002` |
| `REQ-DCM-DIAG-003` | Programming session `0x10 0x02` shall apply `0x85 02` DTC suspension and `0x28` CommunicationControl on affected ECUs, restore `0x85 01` / `0x28 01` on commit or rollback, and preserve safety-relevant fault reporting. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-003` | ASIL-B · P1 | `ATP-SY-005`, UDS tester | `UC-DCM-004` |
| `REQ-DCM-DIAG-004` | RXSWIN DID readout shall expose the dedicated RXSWIN for every UN Regulation X type approval as required by UN R156 01 series `7.2.1.2` via OBD/DoIP, with manipulation protection status from `ECU-SY-PKI`. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-CFG-002` | SEC · P1 | `ATP-DCM-004`, DoIP tester | `UC-DCM-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-CFG-001` | DCM service table, DID/RID map, session timeout parameters and authentication profile shall be selected per `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` and bound to VIN/type-approval identity. | `DOM` / `ECU-SY-DCM` · `REQ-SY-CFG-001` | ASIL-B / SEC · P1 | `ATP-SY-012`, variant matrix | `UC-DCM-001`..`006` |
| `REQ-DCM-CFG-002` | Numeric DTC/DID/RID allocation, freeze-frame content and secured-session readout policy shall be calibrated by the OEM diagnostics authority; symbolic identifiers in this dossier are placeholders *(assumption)*. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-CFG-004` | ASIL-B · P2 | Calibration review | `UC-DCM-002` |
| `REQ-DCM-CFG-003` | Configuration records shall be CRC-protected with last-known-good fallback on corruption; a variant mismatch shall block programming-session entry and report a symbolic DCM configuration DFC. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-CFG-002` | ASIL-B / SEC · P1 | `ITP-SY-006`, NVM corruption test | `UC-DCM-004` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-IF-001` | Diagnostic transport shall support DoIP ISO 13400-2 over Ethernet, UDSonCAN ISO 14229-3 / UDSonLIN ISO 14229-7 via ZCU gateway and ISO-TP segmentation with defined byte order, DID/RID mapping and P2/P2* timeouts per target. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-IF-003` | ASIL-B · P1 | `ITP-SY-005`, gateway bench | `UC-DCM-001` |
| `REQ-DCM-IF-002` | `SWC-DCM-AUTH` shall call `ECU-SY-HSM` handle API for `0x29`/`0x27` proof and session-key derivation without exporting private keys, and `ECU-SY-PKI` for tester certificate revocation status. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-IF-004` | SEC · P1 | `ITP-SY-003`, `ITP-DCM-003` | `UC-DCM-003`, `UC-DCM-006` |
| `REQ-DCM-IF-003` | `SWC-DCM-SVC` shall read DTC/freeze-frame records from `ECU-SY-DEM` over an internal authenticated interface and expose safety-gate requests to `ECU-SY-SAFE` as request-only ports. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-IF-001` | ASIL-B(D) · P1 | `ITP-DCM-004`, `ITP-DCM-005` | `UC-DCM-002`, `UC-DCM-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-ENV-001` | DCM hosting hardware shall meet UN R10 EMC and ISO 16750 / LV 124 transient and temperature requirements without resetting `ECU-SY-SAFE` or `ECU-SY-EDR`. | `HWE` / `ECU-SY-DCM` · `REQ-SY-ENV-001` | ASIL-B(D) · P1 | `ITP-DCM-001`, EMC bench | `UC-DCM-004` |
| `REQ-DCM-ENV-002` | Active and sleep power shall remain within *(illustrative: 0.4-1.2 W active, <= 0.05 W sleep equivalent)*; thermal throttling shall not bypass authentication or session gates. | `HWE` / `ECU-SY-DCM` · `REQ-SY-ENV-003` | SEC · P2 | Thermal bench | `UC-DCM-003` |
| `REQ-DCM-ENV-003` | Session state, variant coding and diagnostic configuration shall survive power-loss during write through CRC-checked atomic updates; on reset the default session with no authentication privilege is mandatory. | `HWE` / `ECU-SY-DCM` · `REQ-SY-ENV-004` | ASIL-B / SEC · P1 | `ITP-SY-006`, power-cut rig | `UC-DCM-004` |

---
