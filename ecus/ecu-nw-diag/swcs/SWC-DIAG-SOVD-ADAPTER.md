# SWC-DIAG-SOVD-ADAPTER

**Parent ECU:** `ECU-NW-DIAG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-diag.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-diag.md).

### 4.4 `SWC-DIAG-SOVD-ADAPTER` — SOVD HTTP/REST Edge Adapter & Classic Diagnostic Adapter

**Role:** Provides the service-oriented vehicle diagnostics edge API over HTTPS/REST + JSON with OAuth 2.0 authorisation on the AP partition of `HPC-CENTRAL`, exposing self-describing resources for HPC diagnostic data and mapping classic ECU operations through a Classic Diagnostic Adapter onto `SWC-DIAG-AUTH-GATE` and `SWC-DIAG-UDS-ROUTER`. **Standards:** ASAM SOVD, ISO 17978-1:2026, ISO 17978-3:2026, AUTOSAR AP R25-11 `ara::diag` Diagnostic Management. **Safety/security:** QM / SEC; strictly subordinate to UDS authorisation roles.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| External | HTTPS REST `/components`, `/faults`, `/operations`, `/modes` with OAuth bearer token | JSON diagnostic data, fault records, operation results | TLS, OAuth 2.0, role-to-UDS mapping |
| Internal | Mapped UDS/Dem requests | Authorised UDS requests via `AUTH-GATE` → `UDS-ROUTER`; AP-native DM calls | No direct bus access; UDS authorisation never bypassed |
| Modes | SOVD `communication_control`, `control_dtc_settings` *(standardised SOVD modes per AUTOSAR AP DM)* | Equivalent `0x28`/`0x85` behaviour with restore guard | Bounded timeout, `Dem` event report |

**Scheduling:** Event-driven request handler on AP partition with bounded worker pool *(illustrative: 4 workers)*; request timeout 250 ms to dispatch *(illustrative)*; no critical ASIL control responsibility. **Calibration:** OAuth issuer/JWKS pinning, resource-to-DID/RID map, allowed SOVD modes, TLS profile *(assumption)*.

```mermaid
flowchart TD
  CLI["SOVD client proximity remote or in-vehicle"]
  subgraph AP["AUTOSAR AP R25-11 partition"]
    TLS["HTTPS TLS and OAuth validation"]
    RES["Self-describing REST resources"]
    CDA["Classic Diagnostic Adapter mapping"]
    DM["ara::diag DM UDS and SOVD"]
  end
  subgraph CP["CP partition"]
    AUTH["SWC-DIAG-AUTH-GATE"]
    ROUT["SWC-DIAG-UDS-ROUTER"]
  end
  CLI --> TLS
  TLS --> RES
  RES -->|"HPC native data"| DM
  RES -->|"Legacy ECU operation"| CDA
  CDA --> AUTH
  AUTH --> ROUT
  DM -->|"Own Dem evidence"| RES
```

```mermaid
flowchart TD
  START["SOVD HTTP REST request"]
  TOK{"OAuth token valid and scope sufficient"}
  RES{"Component resource in signed catalogue"}
  MODE{"Mode operation allowed in current session"}
  MAP{"Map to UDS DID RID or native AP call"}
  OK["Dispatch through AUTH-GATE and return JSON"]
  DENY["HTTP 401 or 403 and log DIAG_SOVD_AUTH_DENIED"]
  FALL["HTTP 404 or 409 and log DIAG_SOVD_RESOURCE_DENIED"]
  START --> TOK
  TOK -->|"No"| DENY
  TOK -->|"Yes"| RES
  RES -->|"No"| FALL
  RES -->|"Yes"| MODE
  MODE -->|"No"| FALL
  MODE -->|"Yes"| MAP
  MAP --> OK
```

```mermaid
sequenceDiagram
  participant C as "SOVD client"
  participant A as "SWC-DIAG-SOVD-ADAPTER"
  participant G as "SWC-DIAG-AUTH-GATE"
  participant R as "SWC-DIAG-UDS-ROUTER"
  C->>A: "GET /components with OAuth bearer token"
  A->>A: "Validate issuer signature and scope"
  A->>G: "Request mapped role for 0x19 ReadDTCInformation"
  G-->>A: "Scoped read role granted"
  A->>R: "Forward mapped 0x19 request"
  R-->>A: "Target DTC snapshot with own-Dem separation"
  A-->>C: "JSON /faults response"
  Note over C,R: "Failure injection: token scope escalation attempt"
  C->>A: "POST /operations/flash_write with read-only token"
  A-->>C: "HTTP 403 Forbidden"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Invalid, expired or over-scoped OAuth token | Token validation against pinned JWKS | HTTP 401/403; no UDS dispatch | `DIAG_SOVD_AUTH_DENIED` |
| Unknown component or operation | Signed resource catalogue | HTTP 404/409; no legacy bus traffic | `DIAG_SOVD_RESOURCE_DENIED` |
| AP DM UDS/SOVD capability mismatch | Capability negotiation | Disable unsupported endpoints; report degraded status | `DIAG_SOVD_MODE_UNSUPPORTED` |

`**Implements**:` `SWE1-DIAG-001`, `REQ-DIAG-FR-003`, `REQ-DIAG-SEC-005`, `REQ-DIAG-IF-003`. **Status**: Approved.

---

## 5. Operating Modes, DTC/UDS Discipline and Timing Summary

```mermaid
stateDiagram-v2
  [*] --> NOT_READY
  NOT_READY --> DISCOVERABLE: "Activation line asserted and IP assigned"
  DISCOVERABLE --> ROUTING_ACTIVE: "0x0005 accepted with code 0x10"
  ROUTING_ACTIVE --> READ_ONLY: "0x22 and 0x19 requests"
  READ_ONLY --> AUTHENTICATED: "0x29 Authentication and conditions OK"
  AUTHENTICATED --> OTA_PROGRAMMING: "0x10 0x02 with 0x28 and 0x85 02"
  OTA_PROGRAMMING --> RESTORING: "Session end or restore timeout"
  RESTORING --> ROUTING_ACTIVE: "0x85 01 and 0x28 01 confirmed"
  ROUTING_ACTIVE --> FAIL_CLOSED: "Route CRC fault or activation flood"
  FAIL_CLOSED --> READ_ONLY: "Last-known-good map restored"
  ROUTING_ACTIVE --> SOCKET_CLOSED: "Alive check or inactivity timeout"
  OTA_PROGRAMMING --> SOCKET_CLOSED: "Unrecoverable fault abort"
  SOCKET_CLOSED --> DISCOVERABLE: "New connection requested"
```

**Distinct `0x27` vs `0x29` discipline (ISO 14229-1:2026):** `0x27` SecurityAccess is the legacy symmetric seed-and-key gate with attempt counters and NRC `0x36`/`0x37`; `0x29` Authentication is the preferred asymmetric PKI certificate exchange (APCE) or challenge-response (ACR) mechanism that establishes a revocable, role-scoped authorisation per connection. Both services remain in the 2026 edition (whose foreword lists ResponseOnEvent `0x86` corrections as the main change); `ECU-NW-DIAG` uses `0x29` for all new write/actuator/flash flows and restricts `0x27` to G5 legacy targets.

| DoIP payload / UDS SID | Meaning in `ECU-NW-DIAG` |
|---|---|
| `0x0001` / `0x0004` | Vehicle announcement / vehicle identification response |
| `0x0002` / `0x0003` | Vehicle discovery request / response (UDP 13400) |
| `0x0005` / `0x0006` | Routing activation request / response (`0x00`, `0x02`, `0x06`, `0x07`, `0x08`, `0x10`) |
| `0x0007` / `0x0008` | Alive check request / response |
| `0x8001` / `0x8002` / `0x8003` | Diagnostic message request / positive response / negative ACK (`0x09` target busy) |
| `0x10`, `0x28`, `0x85` | Session control, CommunicationControl, ControlDTCSetting with restore guard |
| `0x22`, `0x2E`, `0x19`, `0x14` | DID read/write, DTC read/clear; proxy logs own `Dem` only |
| `0x27` vs `0x29` | Legacy seed-key gate vs preferred role-scoped Authentication |
| `0x31`, `0x34`–`0x37`, `0x3E`, `0x84` | RoutineControl, flash download sequence, TesterPresent, SecuredDataTransmission |

**Fault class summary:**

| Fault class | Detection | Safe state | DTC / UDS handling |
|---|---|---|---|
| Activation storm / unknown SA | Token bucket + SA allowlist | Reject `0x00`/`0x06`, close socket | `DIAG_DOIP_FLOOD`, IDS event; no target DTC |
| Auth bypass attempt | `0x29`/`0x27` role check + OAuth scope | NRC `0x33`/`0x34`, HTTP 403 | `DIAG_AUTH_DENIED`, `DIAG_SOVD_AUTH_DENIED` |
| Route-table CRC failure | Dual-inverted CRC check | Last-known-good map, read-only | `DIAG_ROUTE_CRC` |
| Target unreachable / bus-off | `CanSM` / ISO-TP timeout | DoIP NACK `0x09`, restore `0x85 01`/`0x28 01` | `DIAG_TARGET_UNREACHABLE`; receiver logs own `U0140-87` *(illustrative)* |
| Thermal / low-voltage | Supply and temperature monitor | Shed SOVD load, preserve DoIP read path | `DIAG_THERMAL_DERATE`, `DIAG_LV_RECOVERY` |

End-to-end worst-case budget *(illustrative)*: DoIP receive <= 0.4 ms + auth role check <= 1.0 ms + logical-address lookup and ISO-TP segmentation <= 1.5 ms + CAN FD queuing <= 2.0 ms + target processing (excluded) = **<= 4.9 ms** added overhead per direction, within the <= 10 ms `REQ-DIAG-PERF-001` target and ISO 14229-2 P2/P2*. These are engineering budgets, not measured production values.

---

## Reality Cross-Check

1. **DoIP gateway functions are mandatory; TLS, entity status monitoring and DoIP firewall are optional.** ISO 13400-2:2025 (Edition 3, published 2025-06) specifies mandatory IP assignment, vehicle announcement/discovery, basic status, connection establishment/maintenance, data routing and error handling, and explicitly lists DoIP entity status monitoring, TLS and DoIP entity firewall capabilities as optional. TLS on port 3496 is therefore modelled as an OEM CSMS/TARA decision in `REQ-DIAG-SEC-002`, not as a standard-mandated property; server authentication is required by the TLS profile while client authentication is optional because UDS normally authenticates the client.
2. **`0xE0` central-security activation and TLS enforcement `0x07` are real but policy-bound.** ISO 13400-2:2025 and AUTOSAR CP `DiagnosticOverIP` define activation type `0xE0` as the OEM-specific central-security approach and response code `0x07` as "denied because the specified activation type requires a secure TLS TCP_DATA socket". `0x08` denotes vehicle critical state, for example interrupted software update. Exact `DoIPTesterSA` ranges, `0xE0` confirmation workflow and TLS cipher profiles remain OEM calibration *(assumption)*.
3. **ISO 14229-1:2026 retains both `0x27` and `0x29`.** The fourth edition (published 2026-06-05) incorporates Amendment 1:2022 and lists corrections to ResponseOnEvent (`0x86`) as its main change; the service set is unchanged. `0x29` Authentication (APCE / ACR, role per connection, revocable certificate) is preferred over `0x27` SecurityAccess (symmetric seed-key, attempt counters), which remains necessary for legacy G5 targets. Security guidance recommends migrating from `0x27` to `0x29` on new architectures.
4. **SOVD is an ISO/ASAM standardised complement, not a replacement for the DoIP gateway.** ISO 17978-1:2026 (general information) and ISO 17978-3:2026 (API) standardise service-oriented vehicle diagnostics using HTTP/REST, JSON and OAuth for proximity, remote and in-vehicle use cases, with UDS accessible through a Classic Diagnostic Adapter. AUTOSAR AP R25-11 Diagnostic Management implements a UDS server and SOVD server but explicitly states that the **DoIP gateway is not supported by AP DM** — so ISO 13400-2 gateway routing stays on the CP `ECU-NW-DIAG` / `ECU-NW-CGW` path while SOVD maps through the adapter.
5. **Proxy DTC discipline is an engineering rule, not a standard DTC assignment.** `U0140-87` (FTB `0x87`) is an *(illustrative OEM-specific mapping)* for receiver-side network loss; `ECU-NW-DIAG` reports only its own `Dem` DFCs and timestamped security events, never target-ECU DTCs. UN R155 [2025/5] treats gateways and external diagnostic interfaces as critical elements, justifying the activation-line, auth, rate-limit and event-log controls.
6. **Open calibration gaps.** TLS 3496 enablement, `0xE0` confirmation workflow, `DoIPTesterSA` list, logical-address map, `0x27`/`0x29` security-level matrix, SOVD OAuth issuer/JWKS pinning, 2–4 W typical / <= 6 W peak power, <= 5 mA quiescent, 5 activations/10 s token bucket, 2 s/300 s inactivity profile, standstill 5 km/h and <= 10 ms routing overhead are *(illustrative)* or *(assumption)* pending OEM CSMS/TARA, HARA, HIL timing and thermal sign-off. The split of duty between `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-FW` and `ECU-SY-SEC` vECU partitions remains an OEM architecture decision.

---

- **Vehicle-level failure-point handoff (`VLP-019`, `VLP-020` (P0-7 / P1-4)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), fail-closed DoIP/SOVD boundary, `0x29` Authentication with `0x27` fallback separation, and bounded `0x85`/`0x28` session restoration remain to be proven at vehicle level *(residual vehicle-level proof item)*.
## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, never linked.

1. ISO — ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP), Part 2: Transport protocol and network layer services (mandatory gateway functions; optional TLS, DoIP entity status monitoring and firewall; protocol version `0x04`) — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
2. ISO — ISO 14229-1:2026, Road vehicles — Unified diagnostic services (UDS), Part 1: Application layer (`0x27` SecurityAccess, `0x29` Authentication, `0x86` corrections) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
3. ISO — ISO 17978-1:2026, Road vehicles — Service-oriented vehicle diagnostics (SOVD), Part 1: General information, definitions, rules and basic principles — <https://www.iso.org/standard/85133.html> — accessed 2026-12-26.
4. ISO — ISO 17978-3:2026, Road vehicles — Service-oriented vehicle diagnostics (SOVD), Part 3: Application programming interface (API) — <https://www.iso.org/standard/86587.html> — accessed 2026-12-26.
5. ASAM — ASAM SOVD, Service-Oriented Vehicle Diagnostics (HTTP/REST, JSON, OAuth, UDS as a subset, proximity/remote/in-vehicle) — <https://www.asam.net/standards/detail/sovd> — accessed 2026-12-26.
6. AUTOSAR AP R25-11 — Explanation of Service-Oriented Vehicle Diagnostics (SOVD reference architecture, HPC feasibility, UDS integration) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf> — accessed 2026-12-26.
7. AUTOSAR AP R25-11 — Specification of Diagnostics (UDS/SOVD Diagnostic Management, DoIP gateway unsupported by DM, DoIP protocol version 4, SOVD mode limitations) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf> — accessed 2026-12-26.
8. AUTOSAR CP R24-11 — Specification of Diagnostic over IP (`0x0005` routing activation, `0xE0` central security, response codes `0x00`/`0x02`/`0x06`/`0x07`/`0x08`/`0x10`, `DoIPRoutingActivationSecurityRequired`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf> — accessed 2026-12-26.
9. AUTOSAR CP R24-11 — Specification of Diagnostic Communication Manager (`0x29` Authentication and `0x27` SecurityAccess) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
10. ACM Digital Library — Formal Security Analysis of Vehicle Diagnostic Protocols (DoIP TLS optionality, TLS 1.2/1.3 cipher suites, server-only authentication requirement, TLS 1.3 recommendation) — <https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184> — accessed 2026-12-26.
11. Diadrom — ISO 14229-1:2026: what changed in the new UDS edition (`0x27` and `0x29` retained; `0x86` corrections) — <http://diadrom.com/insights/iso-14229-1-2026-what-changed> — accessed 2026-12-26.
12. ISO — ISO 26262:2018 (Parts 2–9), Road vehicles — Functional safety — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26; ISO — ISO 21448:2022, Road vehicles — Safety of the intended functionality — <https://www.iso.org/standard/69801.html> — accessed 2026-12-26.
13. ISO — ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26; UNECE — UN Regulation No. 155, Cyber security and cyber security management system — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
14. ISO — ISO 11898-1:2024 / ISO 15765-2 / ISO 17987 / ISO 14229-2 / ISO 14229-5 — <https://www.iso.org/standard/86384.html> — accessed 2026-12-26.
15. [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §3, §7.2, §8, §9; [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.6, §3, §4 — accessed 2026-12-26.
