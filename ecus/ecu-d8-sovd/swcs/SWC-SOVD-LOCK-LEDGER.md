# SWC-SOVD-LOCK-LEDGER

**Parent ECU:** `ECU-D8-SOVD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-d8-sovd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d8-sovd.md).

### 4.5 `SWC-SOVD-LOCK-LEDGER` — Software-Cluster SOVD Lock, Rate-Limit & Security-Event Ledger

**Role:** Enforces SOVD locks at Software Cluster subcomponent level (not Machine/component level per `SWS Diagnostics R25-11 §4.1.3`), returning NRC `0x21 (BusyRepeatRequest)` via `SWS_DM_01375` when a session change or service cannot proceed under lock, and applies CPU/socket/mDNS quotas with `StbM`-timestamped IDS event mirroring. **Partitioning / safety:** AP R25-11 DM lock supervisor + `ECU-SY-SEC` IDS client; QM / SEC with ASIL-B(D) FFI boundary *(illustrative)*.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | Concurrent SOVD requests, session lock state, resource quotas | Exclusive lock grant or NRC `0x21` / HTTP 409 *(illustrative)* | Lock table keyed by `SoftwareClusterSovdAddress` |
| Egress | Auth denials, rate-limit trips, lock contention, own `Dem` DFCs | Timestamped security events to `ECU-SY-SEC`; own `Dem` events | `StbM` sync-status flag; zero bearer-token or key material |
| Boundary | Resource starvation | Shed SOVD workers before safety-plane degradation | Static quota <= 5 % AP CPU, <= 8 sessions *(illustrative)* |

**Scheduling / calibration:** Lock supervisor event-driven on request and timeout; ledger flush 100 ms *(illustrative)*. Calibration: lock lease TTL *(illustrative: 30 s)*, rate-limit burst, worker/socket quota, IDS event severity map.

```mermaid
flowchart TD
  subgraph IN["Concurrent operations"]
    OP["SOVD operation requests"]
    TOK["Auth and proximity context"]
  end
  subgraph CORE["SWC-SOVD-LOCK-LEDGER"]
    LOCK["Software Cluster lock table"]
    QUOTA["CPU socket and mDNS quotas"]
    TIMER["Lock lease TTL and watchdog"]
    LEDGER["StbM-stamped own DFC and IDS event ledger"]
  end
  subgraph OUT["Feedback"]
    DM["DM SOVD Server NRC 0x21"]
    IDS["ECU-SY-SEC"]
    DEM["ECU-SY-DEM"]
  end
  OP --> LOCK
  TOK --> LOCK
  OP --> QUOTA
  LOCK --> TIMER
  QUOTA --> LEDGER
  TIMER --> LEDGER
  LOCK -->|"Lock held by other client"| DM
  LEDGER --> IDS
  LEDGER --> DEM
```

```mermaid
flowchart TD
  START["SOVD operation at Software Cluster"]
  QUOTA{"Quota and rate limit available"}
  LOCK{"Subcomponent lock free or lease expired"}
  LEASE{"Lease renewal or release valid"}
  OK["Grant exclusive lock and log correlation id"]
  BUSY["Return NRC 0x21 BusyRepeatRequest"]
  SHED["Shed SOVD worker and emit SOVD_QUOTA_SHED"]
  START --> QUOTA
  QUOTA -->|"No"| SHED
  QUOTA -->|"Yes"| LOCK
  LOCK -->|"No"| BUSY
  LOCK -->|"Yes"| LEASE
  LEASE -->|"No"| BUSY
  LEASE -->|"Yes"| OK
  BUSY --> SHED
```

```mermaid
sequenceDiagram
  participant C1 as "SOVD client A"
  participant C2 as "SOVD client B"
  participant L as "SWC-SOVD-LOCK-LEDGER"
  participant I as "ECU-SY-SEC"
  C1->>L: "Acquire lock on subcomponent SC-1"
  L-->>C1: "Exclusive lock granted"
  C2->>L: "Acquire lock on subcomponent SC-1"
  L-->>C2: "NRC 0x21 BusyRepeatRequest"
  L->>I: "StbM-stamped SOVD_LOCK_BUSY event"
  Note over C1,I: "Fault injection: client A session dies before release"
  L->>L: "Lock lease TTL expires and release lock"
  L->>I: "SOVD_LOCK_TIMEOUT event"
  C2->>L: "Retry lock on SC-1"
  L-->>C2: "Exclusive lock granted"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Lock contention on Software Cluster | Lock table state | NRC `0x21` per `SWS_DM_01375`; no deadlock | `SOVD_LOCK_BUSY` |
| Lock lease expiry or client disconnect | Lease timer | Release lock, cancel in-flight operation, force mode restore | `SOVD_LOCK_TIMEOUT` |
| Quota exhaustion or IDS mirror failure | Quota monitor / IDS heartbeat | Shed non-safety SOVD workers, keep G1/G2 unaffected | `SOVD_QUOTA_SHED` |

`**Implements**:` `SWE1-SOVD-001`, `REQ-SOVD-SF-002`, `REQ-SOVD-PERF-004`, `REQ-SOVD-IF-004`. **Status**: Approved.

---

## 5. Operating Modes, DTC/UDS Discipline and Timing Summary

```mermaid
stateDiagram-v2
  [*] --> NOT_READY
  NOT_READY --> DISCOVERABLE: "TLS keys loaded and DEXT CRC valid"
  DISCOVERABLE --> TLS_ESTABLISHED: "mDNS answer and TLS handshake"
  TLS_ESTABLISHED --> READ_ONLY: "OAuth role resolved read_only"
  READ_ONLY --> PROXIMITY_PENDING: "Privileged method requested"
  PROXIMITY_PENDING --> AUTHORIZED: "SovdProximityChallenge proof accepted"
  PROXIMITY_PENDING --> READ_ONLY: "Proof missing or stale HTTP 401"
  AUTHORIZED --> OPERATION_ACTIVE: "Subcomponent lock granted"
  OPERATION_ACTIVE --> RESTORING: "Operation end abort or restore timeout"
  RESTORING --> READ_ONLY: "0x85 01 and 0x28 01 confirmed"
  OPERATION_ACTIVE --> FAIL_CLOSED: "DEXT CRC TLS or IDS fault"
  DISCOVERABLE --> FAIL_CLOSED: "mDNS flood or VLAN violation"
  FAIL_CLOSED --> READ_ONLY: "Last-known-good config and rate limit cleared"
  TLS_ESTABLISHED --> IDLE: "Session inactivity timeout"
  IDLE --> DISCOVERABLE: "New client request"
```

**Distinct `0x27` vs `0x29` discipline (ISO 14229-1:2026):** `0x29` Authentication (APCE certificate exchange or ACR challenge-response) establishes a revocable, role-scoped authorisation per connection and is the role model for SOVD OAuth scopes via DEXT `DiagnosticAuthRoles`/`DiagnosticAccessPermission`. `0x27` SecurityAccess is the legacy symmetric seed-and-key gate with attempt counters and NRC `0x36`/`0x37`; it is **not** exposed at the SOVD HTTP API and exists only on G5 legacy targets behind `ECU-SY-DCM` with documented CSMS risk acceptance.

| SOVD resource / mode | UDS equivalent | Handling in `ECU-D8-SOVD` |
|---|---|---|
| `/capabilities` and `/components` | DEXT / `SovdServerInstantiation` metadata | Self-describing JSON; no client ODX needed; `SWS_DM_01372`/`01373` |
| `/data` | `0x22` ReadDataByIdentifier / `0x2E` WriteDataByIdentifier | DEXT `compuMethod` conversion; write requires OAuth scope + proximity |
| `/faults` | `0x19` ReadDTCInformation / `0x14` ClearDiagnosticInformation | Target DTC origin preserved through CDA; own `Dem` DFCs separate |
| `/operations` | `0x31` RoutineControl / `0x2F` InputOutputControl | Request-only through `ECU-SY-DCM`; `ECU-SY-SAFE` independent inhibit |
| `communication_control` | `0x28` CommunicationControl | Standardised SOVD mode only; forced restore via CDA |
| `control_dtc_settings` | `0x85` ControlDTCSetting | Standardised SOVD mode only; safety DTC reporting never suppressed |
| Software update | `0x10 0x02`, `0x34`–`0x37` via `ECU-SY-UCM` | `ara::ucm::PackageManagement` component update; OTA client vehicle update; UN R156 01 series RXSWIN |
| `0x27` vs `0x29` | Separate ISO 14229-1:2026 services | SOVD OAuth roles derive from `0x29` DEXT roles; `0x27` legacy only behind `ECU-SY-DCM` |

**Fault class summary:**

| Fault class | Detection | Minimum-risk / fail-silent state | DFC / UDS handling |
|---|---|---|---|
| mDNS storm or non-diagnostic VLAN | Rate limiter + VLAN allowlist | Suppress answers, no internal forward | `SOVD_DISCOVERY_FLOOD`, IDS event |
| TLS failure or OAuth denial | HSM/PKI + `SovdAuthorization` | HTTP 401 `insufficient-access-rights` (`SWS_DM_01376`) | `SOVD_TLS_FAIL`, `SOVD_AUTH_DENIED` |
| Proximity bypass attempt | `SovdProximityChallenge` | Deny privileged method, read-only retained | `SOVD_PROXIMITY_FAIL` |
| Lock contention | Subcomponent lock table | NRC `0x21` (`SWS_DM_01375`) | `SOVD_LOCK_BUSY` |
| CDA timeout or mapping CRC loss | P2/P2* timer + dual CRC | Fail-closed read-only, force `0x85 01`/`0x28 01` | `SOVD_CDA_TIMEOUT`, `SOVD_CDA_MAP_CRC` |
| Thermal / low-voltage | Supply and temperature monitor | Shed SOVD workers, preserve safety plane | `SOVD_QUOTA_SHED` |

End-to-end worst-case budget *(illustrative)*: mDNS/TLS setup <= 2 s *(assumption)* + OAuth/proximity check <= 3 ms + URI entity routing <= 1 ms + DEXT-to-JSON serialisation <= 20 ms + CDA translation <= 2 ms + `ECU-SY-DCM`/UDSonCAN target time (excluded) = **<= 26 ms** SOVD-side processing after TLS setup, within the <= 250 ms `REQ-SOVD-PERF-001` dispatch budget. These are engineering budgets, not measured production values; SOVD never participates in an FTTI path.

---

## Reality Cross-Check

1. **ISO 17978 parts 1–3 became the SOVD ISO series in 2026.** ISO 17978-1:2026 (general information, definitions, rules and basic principles), ISO 17978-2:2026 (use cases definition) and ISO 17978-3:2026 (API) were published March–May 2026 and align with the ISO 20077 ExVe methodology; ASAM SOVD 1.0.0 (2022-07) is the predecessor API and ASAM SOVD 1.1 (2026-01) introduced ISO-guideline-compliant wording changes such as "Terminate the execution of an operation" ([network topology addenda](../../03b-networks/topology-addenda-2026.md) §10; ISO catalogue pages accessed 2026-12-26). ISO catalogue pages returned HTTP 403 to automated retrieval during this run; ISO titles, part numbers and dates are anchored through the repository's 2026-12-26 evidence corpus and the AUTOSAR R25-11 primary PDFs actually retrieved.
2. **AUTOSAR AP R25-11 makes the Diagnostic Manager an SOVD Server and mandates DNS-SD/mDNS + TLS.** `SWS_DM_01369` requires the DM to act as SOVD Server; `SWS_DM_01370` requires DNS-SD and mDNS; `SWS_DM_01371` requires TLS via `SovdModuleInstantiation.securePropsForTcp`; `SWS_DM_01372`/`01373` map the DM to an SOVD component and each Diagnostic Server instance to a subcomponent using `SoftwareClusterSovdAddress`; `SWS_DM_01374` dispatches by SOVD path; `SWS_DM_01375` returns NRC `0x21` on SOVD lock; `SWS_DM_01376` returns HTTP 401 with `error_code` `insufficient-access-rights` on failed access-right verification. These requirements are normative in the retrieved R25-11 PDF, not inferred.
3. **Material standards-version calibration gap: AUTOSAR AP R25-11 does not yet fully support ASAM SOVD 1.1 / ISO 17978-3:2026.** §4.1.3 of the retrieved SWS Diagnostics explicitly states that the SOVD API based on 1.1 / ISO 17978-3:2026 is "not yet (fully) supported", that SOVD entities `area`, `app` and `function` are unsupported, custom SOVD modes and custom capabilities are unsupported, SOVD locks are only available on Software Cluster subcomponent level, and the `symptom` attribute of a SOVD fault is unsupported. `ECU-D8-SOVD` therefore restricts the baseline to supported resources/modes and records the 1.1 feature delta as an open calibration gap pending AP R26-11 conformance evidence.
4. **AUTOSAR AP DM explicitly does not implement the DoIP gateway.** §4.1.2 of SWS Diagnostics R25-11 states that the DoIP gateway is not supported by the DM and no routing to underlying sub-networks is foreseen; `0x00` EID/GID/VIN default and DoIP payload type `0x9001` are also unsupported. This confirms the architectural separation: `ECU-NW-DIAG` owns ISO 13400-2 gateway routing, `ECU-SY-DCM` owns UDS service dispatch, and `ECU-D8-SOVD` owns the HTTP/TLS/DNS-SD SOVD endpoint plus SOVD-to-UDS translation acting as an on-board test client.
5. **OAuth and proximity are SOVD-native roles built on the UDS `0x29` role model.** EXP SOVD §3.2.1 states that `SovdAuthorization` resolves OAuth tokens using the DEXT model for UDS `0x29` (`DiagnosticAuthRoles`, `DiagnosticAccessPermission`), and `SovdProximityChallenge` delegates proof of proximity to the application. UDS `0x27` SecurityAccess remains a distinct legacy seed-key mechanism in ISO 14229-1:2026; no SOVD-to-`0x27` bridge is standardised.
6. **Open calibration gaps (all engineering assumptions, not verified production values):** HTTPS TCP 443 and `_sovd._tcp` mDNS service naming; TLS version/cipher profile and certificate pinning; OAuth issuer/JWKS pinning and proximity-exempt method list; trusted diagnostic VLAN IDs and rate cap <= 4 mDNS replies/s; OAuth role-to-`0x29` permission matrix; ODX SOVD-to-UDS mapping version and RXSWIN DID mapping; 1–3 W typical / <= 5 W peak power and <= 10 mA quiescent; <= 5 % AP CPU, <= 8 concurrent sessions, <= 16 384 B JSON buffer, <= 250 ms dispatch and <= 5 s mode restore; ASIL-B(D) FFI decomposition and standstill 5 km/h / voltage 11 V gates; ISO 21448:2022 SOTIF interaction. All require OEM HARA/TARA, CSMS/TARA, HIL timing/thermal and SOVD conformance sign-off.

---

## References

All sources accessed **2026-12-26**. Standards-body, RFC and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, never linked.

1. ISO — ISO 17978-1:2026, Road vehicles — Service-oriented vehicle diagnostics (SOVD), Part 1: General information, definitions, rules and basic principles — <https://www.iso.org/standard/85133.html> — accessed 2026-12-26.
2. ISO — ISO 17978-2:2026, Road vehicles — Service-oriented vehicle diagnostics (SOVD), Part 2: Use cases definition — <https://www.iso.org/standard/86586.html> — accessed 2026-12-26.
3. ISO — ISO 17978-3:2026, Road vehicles — Service-oriented vehicle diagnostics (SOVD), Part 3: Application programming interface (API) — <https://www.iso.org/standard/86587.html> — accessed 2026-12-26.
4. ASAM — ASAM SOVD, Service-Oriented Vehicle Diagnostics (self-describing HTTP/REST + JSON, OAuth, UDS as a subset, proximity/remote/in-vehicle) — <https://www.asam.net/standards/detail/sovd> — accessed 2026-12-26.
5. AUTOSAR AP R25-11 — Explanation of Service-Oriented Vehicle Diagnostics (SOVD Gateway reverse proxy, mDNS, Diagnostic Manager as SOVD server, SOVD-to-UDS translation, OAuth authorization, proximity challenge, UCM integration) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf> — accessed 2026-12-26.
6. AUTOSAR AP R25-11 — Specification of Diagnostics (`SWS_DM_01369`–`SWS_DM_01376`, `SovdGatewayInstantiation`, `SovdServerInstantiation`, `SoftwareClusterSovdAddress`, `securePropsForTcp`, SOVD 1.1 / ISO 17978-3:2026 limitations, DoIP gateway unsupported by DM) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf> — accessed 2026-12-26.
7. IETF — RFC 6762, Multicast DNS — <https://www.rfc-editor.org/rfc/rfc6762> — accessed 2026-12-26; IETF — RFC 6763, DNS-Based Service Discovery — <https://www.rfc-editor.org/rfc/rfc6763> — accessed 2026-12-26; IETF — RFC 6749, The OAuth 2.0 Authorization Framework — <https://www.rfc-editor.org/rfc/rfc6749> — accessed 2026-12-26.
8. ISO — ISO 14229-1:2026, Road vehicles — Unified diagnostic services (UDS), Part 1: Application layer (`0x27` SecurityAccess vs `0x29` Authentication, `0x19`, `0x22`, `0x28`, `0x2E`, `0x2F`, `0x31`, `0x85`) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
9. ISO — ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP), Part 2: Transport protocol and network layer services (optional TLS on TCP 3496, `0xE0` secured routing activation) — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
10. ISO — ISO 26262:2018 (Parts 2–9), Road vehicles — Functional safety — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26; ISO — ISO 21448:2022, Road vehicles — Safety of the intended functionality — <https://www.iso.org/standard/69801.html> — accessed 2026-12-26.
11. ISO — ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26; UNECE — UN Regulation No. 155, Cyber security and cyber security management system — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
12. UNECE — UN Regulation No. 156, 01 series (Software updates and Software Update Management System, RXSWIN, in force 2026-06-04) — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
13. [Discovery audit §2 row 8, §3, §6 row 8](../audits/missing-ecu-discovery.md); [network topology addenda §10 `NET-TOPO-026`](../../03b-networks/topology-addenda-2026.md); [D8 domain derivation](../domains/08-safety-cyber-ota-diagnostics.md) §8; [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) §`G-D8-05`; [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) §`GAP-D5-13` — accessed 2026-12-26.
