# ECU-NW-DIAG Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-diag.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-diag.md).

## 2. Use Cases and Mandatory Requirement Catalogue

### 2.1 Use cases (`UC-DIAG-*`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-DIAG-001` | OBD DoIP discovery and routing activation | Workshop tester, `SWC-DIAG-DOIP-GW` | Physical OBD plug-in and activation line | IP assignment → vehicle announcement → UDP 13400 discovery → TCP 13400 / TLS 3496 *(assumption)* → `0x0005` with `0x00`/`0x01`/`0xE0` → response `0x10` or negative code | Activated socket with configured tester SA; inactivity timers armed | `UC-NW-010`, `REQ-NW-DIAG-001` |
| `UC-DIAG-002` | Authenticated UDS read and write proxy | Tester, `SWC-DIAG-AUTH-GATE`, target ECU | `0x22` or `0x2E` request | Payload type `0x8001` → `0x29` role check → logical-address allowlist → ISO-TP segmentation → target response `0x8002` | Read value or written DID; no target DTC fabricated by proxy | `REQ-NW-SEC-003`, `REQ-NW-DIAG-002` |
| `UC-DIAG-003` | Secure flash and OTA communication restore | Tester, `ECU-SY-UCM`, `SWC-DIAG-UDS-ROUTER` | Signed campaign + `0x10 0x02` | `0x29` Authentication → `0x28`, `0x85 02` → `0x34`/`0x36`/`0x37` → CRC/signature check → forced `0x85 01`/`0x28 01` | Active A/B slot or last-known-good; communication restored | `UC-NW-011`, `REQ-NW-DIAG-004` |
| `UC-DIAG-004` | SOVD HTTP/REST diagnostic access | Backend or proximity client, `SWC-DIAG-SOVD-ADAPTER` | OAuth token and HTTP/REST request to `/components` or `/faults` | TLS termination → token validation → component resource resolution → mapping to UDS or native SOVD operation → JSON response | Self-describing diagnostic result with own `Dem` evidence | ISO 17978-1:2026, ISO 17978-3:2026 |
| `UC-DIAG-005` | Activation flood and misactivation defence | `SWC-DIAG-DOIP-GW`, `ECU-NW-FW`, `ECU-SY-SEC` | Repeated `0x0005` or unknown SA | Token bucket *(illustrative: 5 attempts per 10 s)* → negative `0x00`/`0x06`/`0x07` → socket close → timestamped IDS event | Availability preserved; safety allowlist unaffected | `UC-NW-008`, `REQ-NW-SEC-004` |
| `UC-DIAG-006` | Route-table CRC failure and read-only fallback | `SWC-DIAG-UDS-ROUTER`, `ECU-SY-SAFE` | NVM CRC mismatch or target bus-off | Fail-no-forward for write services → load last-known-good map → `Dem` DFC → restrict workshop to read-only | No invalid UDS frame forwarded; local safety path intact | `REQ-NW-CFG-004`, `REQ-NW-DIAG-003` |

### 2.2 Mandatory requirement types (32 rows)

All eight mandatory types from [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. **Status**: Approved for the requirement baseline; pending OEM HARA/TARA and CSMS sign-off on all illustrative values.

#### 2.2.1 Functional requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-FR-001` | `ECU-NW-DIAG` shall implement all ISO 13400-2:2025 mandatory DoIP gateway functions: IP assignment, vehicle announcement/discovery, basic status, connection establishment/maintenance, data routing and error handling. | DoIP conformance suite: discovery, `0x0005` activation, alive check `0x0007`/`0x0008`, `0x8001`..`0x8003`, negative header ACK. | ASIL-B / P1 | `REQ-NW-DIAG-001`; `ECU-NW-DIAG` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-DIAG-FR-002` | The node shall map DoIP/UDSonIP requests into UDSonCAN (ISO 15765-2) and UDSonLIN by CRC-protected logical-address table and wrap target responses and NRCs back into `0x8002`/`0x8003`. | Service matrix test across CAN FD and LIN targets with functional and physical addressing. | ASIL-B / P1 | `REQ-NW-DIAG-002`; `ECU-NW-CGW`, `ECU-ZC-REF` | ISO 14229-1:2026 [URL](https://www.iso.org/standard/87962.html); ISO 15765-2 — accessed 2026-12-26 |
| `REQ-DIAG-FR-003` | The SOVD edge adapter shall expose self-describing HTTP/REST resources for `HPC-CENTRAL` diagnostic data and translate legacy ECU operations via a Classic Diagnostic Adapter while preserving UDS authorisation roles. | SOVD client test of `/components`, `/faults` and `/operations` plus UDS CDA mapping. | QM / SEC / P2 | `UC-DIAG-004`; `HPC-CENTRAL` | ISO 17978-3:2026 [URL](https://www.iso.org/standard/86587.html); AUTOSAR AP R25-11 SOVD explanation [URL](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) — accessed 2026-12-26 |
| `REQ-DIAG-FR-004` | During OTA campaigns the router shall forward `0x10 0x02`, `0x28`, `0x85 02` and guarantee `0x85 01`/`0x28 01` restoration on normal end, abort or timeout. | Campaign test with forced abort and power cycle; verify bus communication restored. | ASIL-B / P1 | `REQ-NW-DIAG-004`; `ECU-SY-UCM` | UN R156 01 series (in force 2026-06-04); [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.5 |

#### 2.2.2 Performance and timing requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-PERF-001` | DoIP routing shall add <= 10 ms overhead per direction while preserving ISO 14229-2 P2/P2* session timing *(illustrative)*. | Timestamped DoIP-to-UDSonCAN round-trip measurement at worst-case bus load. | ASIL-B / P2 | `REQ-NW-PERF-004` | ISO 13400-2:2025; ISO 14229-2 — accessed 2026-12-26 |
| `REQ-DIAG-PERF-002` | Connection maintenance shall enforce the 2 s initial inactivity timer and 300 s general inactivity timer and release an unresponsive socket after alive check `0x0007`/`0x0008` *(standard-defined timers; verify OEM profile)*. | Inactivity and alive-check timer bench with socket table inspection. | QM / P2 | `REQ-NW-DIAG-001` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-DIAG-PERF-003` | `Runnable_Dcm_Main` period <= 10 ms and worst-case diagnostic packet WCET <= 1.0 ms *(illustrative)* shall hold under concurrent SOVD and DoIP load. | Worst-case execution trace on HIL under 100 percent diagnostic stress. | ASIL-B / P2 | `UC-DIAG-002`, `UC-DIAG-004` | Engineering budget *(illustrative)* |
| `REQ-DIAG-PERF-004` | SOVD HTTP/REST request-to-UDS dispatch latency <= 250 ms *(illustrative)* excluding target-ECU processing time. | SOVD client timing trace on Vehicle HIL. | QM / P3 | `UC-DIAG-004` | Engineering budget *(illustrative)* |

#### 2.2.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-SF-001` | Diagnostic write/actuator services shall be inhibited while `VehicleSpeed >= 5 km/h` *(illustrative)* or when `ECU-SY-SAFE` asserts a safety-critical state; safety actuation loops remain on G1/G4 islands. | HIL speed injection and `0x2F`/`0x31` denial; verify local brake/steer path intact. | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-SF-001`; `ECU-SY-SAFE` | ISO 26262:2018 [URL](https://www.iso.org/standard/68383.html) — accessed 2026-12-26 |
| `REQ-DIAG-SF-002` | DoIP activation with activation type `0x08` vehicle-critical-state semantics shall be denied with response `0x08` during non-interruptible software update or MRM *(standard-defined response; OEM policy for state binding)*. | Fault injection during simulated OTA/MRM; confirm `0x08` and no target disturbance. | ASIL-B / P1 | `REQ-DIAG-FR-004` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-DIAG-SF-003` | Proxy fault, route-CRC failure or diagnostic misuse shall never assert an actuator output or suppress safety DTC reporting; FFI with ASIL control shall be preserved by partition and allowlist separation. | FFI audit, resource-starvation stress andDem retention check under `0x85 02`. | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-SF-004`; `HAZ-DIAG-001` | ISO 26262-9:2018 Clause 5.4.9/Table 1 — accessed 2026-12-26 |
| `REQ-DIAG-SF-004` | Where automated-driving supervision interacts with diagnostic sessions, `ECU-NW-DIAG` shall not remove SOTIF-relevant fallback monitoring; ISO 21448:2022 arguments remain on the ADS safety case. | SOTIF review and HIL diagnostic-during-ADS test. | ASIL-B(D) *(assumption)* / P2 | `ISO 21448:2022`; `HPC-ADAS` | ISO 21448:2022 [URL](https://www.iso.org/standard/69801.html) — accessed 2026-12-26 |

#### 2.2.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-SEC-001` | Write, actuator, routine and flash UDS services shall require `0x29` Authentication (APCE or ACR) as preferred gate; `0x27` SecurityAccess is permitted only for legacy targets with documented CSMS risk acceptance and attempt counters (NRC `0x36`/`0x37`). | Unauthenticated `0x2E`/`0x2F`/`0x31`/`0x34` return NRC `0x33`/`0x34` *(illustrative)*; `0x27` attempt counter verified on legacy path. | ASIL-B / SEC / P1 | `REQ-NW-SEC-003` | ISO 14229-1:2026 [URL](https://www.iso.org/standard/87962.html); AUTOSAR CP R24-11 Dcm [URL](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) — accessed 2026-12-26 |
| `REQ-DIAG-SEC-002` | DoIP TLS on TCP 3496 is an **optional** ISO 13400-2:2025 feature; when enabled by OEM CSMS/TARA policy, authenticated write/flash sessions shall require the secured socket and respond with routing activation negative code `0x07` on an unsecured socket. | TLS 1.2/1.3 handshake and `0x07` enforcement test; unsecured read-only path verified. | SEC / P1 | `REQ-NW-CFG-004`; `UC-DIAG-001` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html); ACM formal analysis [URL](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184) — accessed 2026-12-26 |
| `REQ-DIAG-SEC-003` | Routing activation shall be bound to the physical OBD activation line, configured `DoIPTesterSA` allowlist, selected activation type incl. `0xE0` central security, and logical-address allowlist; unknown source addresses and wrong-socket activations return `0x00`/`0x02`/`0x06` and close the socket. | Negative DoIP conformance fuzz across all activation types. | SEC / P1 | `REQ-NW-SEC-001` | AUTOSAR CP R24-11 SWS DiagnosticOverIP [URL](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) — accessed 2026-12-26 |
| `REQ-DIAG-SEC-004` | Activation storms, malformed `0x8001` payloads and SOVD token abuse shall be rate-limited *(illustrative: 5 activations per 10 s, 2 concurrent sockets)* and mirrored with StbM timestamps to `ECU-SY-SEC`; fail-closed with safety allowlist preserved. | Flood generator + IDS mirror verification. | SEC / P1 | `REQ-NW-SEC-004`; `ECU-SY-SEC` | UN R155 [2025/5]; [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.4 |
| `REQ-DIAG-SEC-005` | SOVD OAuth 2.0 tokens shall be validated against the OEM PKI/role policy and mapped to `0x29` Authentication roles; no SOVD endpoint may bypass UDS security gating. | Negative token test and role-escalation test on `/operations`. | SEC / P1 | `UC-DIAG-004` | ASAM SOVD [URL](https://www.asam.net/standards/detail/sovd); ISO 17978-3:2026 — accessed 2026-12-26 |

#### 2.2.5 Diagnostics requirements (UDS / DoIP / DTC / DID / RID)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-DIA-001` | The gateway shall support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x34`–`0x37`, `0x3E`, `0x84`, `0x85` with distinct `0x29` Authentication and `0x27` SecurityAccess handling, and map SOVD `/faults` reads to `0x19`. | UDS SID conformance matrix + SOVD `/faults` equivalence test. | ASIL-B / P1 | `REQ-NW-DIAG-002`; `ECU-NW-CGW` | ISO 14229-1:2026 [URL](https://www.iso.org/standard/87962.html) — accessed 2026-12-26 |
| `REQ-DIAG-DIA-002` | DoIP header version `0x04` *(ISO 13400-2:2025 Edition 3)*, inverse version `0xFB`, payload types `0x0001`–`0x0008`, `0x8001`–`0x8003` and negative ACK `0x09` target busy shall be handled; unsupported payload types return negative ACK. | Packets from all three files generated by protocol fuzzer. | QM / P1 | `REQ-NW-DIAG-001` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-DIAG-DIA-003` | Proxy paths shall not fabricate target-ECU DTCs; receiving nodes log their own network-loss DTC such as `U0140-87` (FTB `0x87`) *(illustrative OEM mapping)* while `ECU-NW-DIAG` reports its own `Dem` DFCs for activation flood, route CRC, P2 timeout and auth denial. | Disconnect CAN FD branch; verify receiver-side DTC only plus own `Dem` event. | ASIL-B / P2 | `REQ-NW-DIAG-003` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.5 |
| `REQ-DIAG-DIA-004` | Security events shall carry StbM-synchronised timestamps, tester SA, activation type and DID/SID context without embedding secrets or private keys. | Log capture inspection and key-leak scan. | SEC / P2 | `REQ-DIAG-SEC-004` | ISO/SAE 21434:2021 [URL](https://www.iso.org/standard/70918.html) — accessed 2026-12-26 |

#### 2.2.6 Configuration and variant requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-CFG-001` | `ECU-NW-DIAG` is a vECU partition on `HPC-CENTRAL` for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`; no separate physical diagnostic ECU is created *(assumption)*. | Variant BOM and partition manifest review. | QM / P2 | `REQ-NW-CFG-001` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.6 |
| `REQ-DIAG-CFG-002` | DoIP TLS 3496 enablement, activation-type policy incl. `0xE0`, `DoIPTesterSA` allowlist, logical-address map and `0x27`/`0x29` security level assignment shall be CRC-protected and configurable per OEM CSMS/TARA. | Signed configuration diff and NVM CRC corruption test with last-known-good fallback. | SEC / P1 | `REQ-NW-CFG-004` | ISO 13400-2:2025 optional TLS/firewall [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-DIAG-CFG-003` | Gateway DID coding and SOVD resource catalogue shall be bound to the signed variant manifest; mismatched VIN or variant hash shall inhibit privileged diagnostics. | Variant-swap bench test. | ASIL-B / P2 | `REQ-DIAG-SF-001` | UN R156 01 series — accessed 2026-12-26 |

#### 2.2.7 Interface requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-IF-001` | External OBD interface shall use UDP 13400 discovery, TCP 13400 unsecured data and TCP 3496 TLS-secured data *(IANA registered / standard profile)*, with DoIP header version `0x04` per ISO 13400-2:2025. | Wire capture of discovery, activation and data phases. | QM / P1 | `REQ-NW-DIAG-001` | ISO 13400-2:2025; IANA service registry — accessed 2026-12-26 |
| `REQ-DIAG-IF-002` | Internal target interfaces shall use UDSonCAN ISO 15765-2 (CAN FD 64-byte payload per ISO 11898-1:2024), UDSonLIN per ISO 17987 and UDSonIP ISO 14229-5 toward AP services. | Multi-bus conformance capture and ISO-TP segmentation boundary test. | ASIL-B / P1 | `REQ-NW-DIAG-002`, `REQ-NW-IF-001` | ISO 11898-1:2024 [URL](https://www.iso.org/standard/86384.html) — accessed 2026-12-26 |
| `REQ-DIAG-IF-003` | SOVD interface shall use HTTP/REST + JSON over TLS with OAuth 2.0 authorisation and preserve a one-to-one trace from each SOVD operation to its UDS or native AP diagnostic primitives. | SOVD conformance test + operation traceability audit. | QM / SEC / P2 | `REQ-DIAG-FR-003` | ISO 17978-1:2026 [URL](https://www.iso.org/standard/85133.html); ASAM SOVD — accessed 2026-12-26 |
| `REQ-DIAG-IF-004` | Security events and `Dem` freeze frames shall be timestamped from `StbM` fed by `ECU-NW-TSYNC`, with sync-status flag indicating synced/holdover/free-running. | Timestamp offset measurement and IDS ingestion check. | SEC / P2 | `REQ-NW-IF-004` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.7 |

#### 2.2.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-ENV-001` | The diagnostic partition shall meet `HPC-CENTRAL` power and thermal envelope *(illustrative: 2–4 W typical, <= 6 W peak)* and shed non-safety SOVD traffic before safety-plane degradation. | Bench power and thermal soak under diagnostic stress. | QM / P2 | `REQ-NW-ENV-001`, `REQ-NW-ENV-004` | [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §4 |
| `REQ-DIAG-ENV-002` | OBD activation-line circuitry shall survive ISO 16750 / LV 124 transients, load-dump and ESD without false wake or spurious activation line assertion; UN R10 EMC compliance *(variant test plan pending)*. | EMC chamber, transient generator and ESD test. | ASIL-B / P2 | `REQ-NW-ENV-003` | UN R10; ISO 16750; LV 124 — accessed 2026-12-26 |
| `REQ-DIAG-ENV-003` | Parked quiescent contribution of OBD termination and DoIP PHY shall be <= 5 mA *(illustrative)* with activation-line wake only on authenticated source. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `REQ-NW-ENV-002` | `NFR-SDV-003` *(illustrative)* |

---
