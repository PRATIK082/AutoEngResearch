# Network Security Zones and Trust Boundaries

**Layer:** `book/03b-networks/` | **Status:** Draft baseline, 2026-12-26  
**Owner:** Network architecture and cybersecurity engineering  
**Related pages:** [Gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md) | [Diagnostics platform](../03-platform/diagnostics/README.md) | [Body diagnostics](../02-domains/body/07-diagnostics/README.md) | [Diagnostics over network](diagnostics-over-network.md) | [Network level chain](level-chain.md)  
**Canonical anchors:** `REQ-BODY-SYS-012`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016`, `REQ-BODY-SYS-017`, `REQ-BODY-SYS-018`, `REQ-BODY-SYS-021`, `REQ-ZC-GATEWAY-001`..`REQ-ZC-GATEWAY-009`, `SWC-ZC-GATEWAY`, `SCN-BODY-SYS-016`, `SCN-ZC-GATEWAY-006`  
**Normative basis:** ISO/SAE 21434:2021, UNECE R155, UNECE R156, ITU-T X.1381, AUTOSAR Classic and Adaptive Platform R25-11, ISO 14229-1:2026, ISO 13400-2:2025

This page defines the vehicle network security zones, the trust boundaries between them, the firewall rule set (`SEC-NET-NNN`), message authentication via SecOC/MAC, diagnostic access control, and security-event evidence. It complements the topology and timing catalogue in [Gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md) and the transport detail in [Diagnostics over network](diagnostics-over-network.md). Every zone, rule, and threshold here is an engineering baseline for the repository's zonal/domain reference architecture, not a certified OEM design; numeric thresholds that are not fixed by a cited standard are marked *(illustrative)* or *(assumption)*.

## 1. Regulatory and Engineering Frame

| Aspect | Normative basis | Engineering consequence in this layer |
|---|---|---|
| Cybersecurity risk management | ISO/SAE 21434:2021 (TARA, concept, product development, post-production) | Zone and trust-boundary definitions must derive from asset/threat analysis; firewall rules are risk-treatment controls, not a compliance checklist |
| Type approval and CSMS | UNECE R155 (Annex 5 threats, CSMS certificate, monitoring and reporting) | Applies to the vehicle type and manufacturer CSMS; no individual ECU or firewall rule is "R155 certified" by itself |
| Software update interface | UNECE R156, ISO 24089:2023 | Update and diagnostic paths must protect authenticity/integrity, preserve safe execution, and keep version/RXSWIN evidence |
| In-vehicle Ethernet security | ITU-T X.1381 (03/2023) | Segment with physical buses, VLANs, gateways/firewalls; DoIP has no built-in authentication or encryption |
| Broadcast bus constraint | CAN broadcast nature; ITU-T X.1381 | A node on a CAN/CAN FD segment sees all traffic on that segment; safety and infotainment traffic separation depends on gateway policy enforcement and message authentication |

Functional safety and cybersecurity are separate properties: AUTOSAR E2E CRC/counter/DataID protects against random faults, whereas SecOC/MAC protects against intentional spoofing and replay. A firewall drop must not be able to violate a safety inhibit or starve a safety-critical PDU; this freedom-from-interference argument traces to `REQ-BODY-SYS-026` and is detailed in [Network level chain](level-chain.md).

## 2. Security Zone Catalogue

Zones are numbered by increasing external exposure. `Z1` and `Z2` carry the highest safety criticality; `Z5` and `Z6` are the primary entry points for attack. Cross-zone traffic is denied by default and permitted only by the rules in section 4.

| Zone | Name | Networks and interfaces | Typical nodes | Trust level | Key assets | Boundary control |
|---|---|---|---|---|---|---|
| `Z1` | Safety control backbone | CAN FD safety segment, dual-channel FlexRay where fitted, TSN Ethernet safety VLAN *(assumption)* | Brake/steering ECUs, VCU, safety island of zone controller | Highest safety criticality; no direct external path | Motion, torque, braking, restraint commands | SecOC/MAC plus E2E on critical PDUs; strict gateway allowlist `SEC-NET-001` |
| `Z2` | Body and comfort edge | CAN FD body bus, LIN clusters, 10BASE-T1S where fitted | BCM, door/seat/lighting modules, LIN responders, `SWC-ZC-GATEWAY` P1 | Controlled in-vehicle | Latch, lock, window, lighting, wake/PN state | E2E and optional SecOC `SEC-NET-003`, diagnostic address filter `SEC-NET-007` |
| `Z3` | Backbone service domain | 100/1000BASE-T1 switched Ethernet, VLAN-separated, SOME/IP and SOME/IP-SD, gPTP | Central HPC, domain controllers, zone gateway P3 | Mixed criticality | Vehicle state services, sensor data, time base | VLAN isolation, service allowlist `SEC-NET-004`, TLS/MACsec `SEC-NET-005` |
| `Z4` | Diagnostic and workshop boundary | DoIP TCP/UDP 13400, optional TLS 3496, OBD connector CAN FD channel | Gateway DoIP edge, Dcm servers in ECUs | Externally reachable, authenticated | UDS sessions, DTC/snapshot data, coding, reprogramming | Routing activation and session gate `SEC-NET-006`/`SEC-NET-008` |
| `Z5` | Telematics and external connectivity | Cellular, Wi-Fi, V2X, TLS to backend, OTA download path | TCU / connectivity unit, OTA master | Externally reachable, high threat | Backend credentials, update packages, remote commands | Border firewall `SEC-NET-009`, signed packages and mutual TLS `SEC-NET-010` |
| `Z6` | Infotainment and consumer devices | Ethernet infotainment VLAN, USB, Bluetooth, smartphone projection | Cockpit/infotainment ECU, media and phone interfaces | Externally reachable, untrusted media | User data, projection sessions, local network access | Strict no-forward to `Z1`/`Z2` except signed service proxies `SEC-NET-011` |

**Trust boundaries (TB) and crossing rules:**

- `TB-1`: `Z5`/`Z6`/`Z4` to `Z3` - border gateway; terminate external TLS, authenticate peer, drop unknown services.
- `TB-2`: `Z3` to `Z2` - zone gateway P1/P3 boundary; protocol translation (SOME/IP to CAN FD/LIN), E2E/SecOC verification, signal allowlist and rate limiting.
- `TB-3`: `Z2` to `Z1` - safety arbitration boundary; no QM-originated command may cross without E2E/SecOC validity and an independent safety monitor gate.
- `TB-4`: `Z4` to any UDS server - diagnostic routing activation, session/security-level gate, actuator standstill interlock, and timestamped audit log.

## 3. Trust-Boundary and Zone Map

The following diagram traces `SEC-NET-001`..`SEC-NET-011`, `REQ-BODY-SYS-016`, `REQ-ZC-GATEWAY-008`, and `SCN-ZC-GATEWAY-006`. Firewall placement follows the central and zonal gateway capabilities described in [Gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md).

```mermaid
flowchart LR
    EXT["External: Backend, Workshop Tester, Phone, USB"] -->|"TB-1"| BGW["Border Gateway and Firewall"]
    BGW --> Z5["Z5 Telematics and OTA"]
    BGW --> Z6["Z6 Infotainment and Consumer"]
    BGW --> Z4["Z4 Diagnostic Edge: DoIP and OBD"]
    BGW -->|"SEC-NET-009 / 011"| Z3["Z3 Backbone Service VLAN: SOME/IP and gPTP"]
    Z3 -->|"TB-2: SEC-NET-004 / 005"| ZGW["Zone Gateway P1 / P3"]
    Z4 -->|"TB-4: SEC-NET-006 / 008"| ZGW
    ZGW -->|"TB-2: SEC-NET-002 / 003"| Z2["Z2 Body CAN FD and LIN"]
    ZGW -->|"TB-3: SEC-NET-001"| Z1["Z1 Safety Control Backbone"]
    ZGW --> IDS["Security Event Collector and IDS"]
    Z1 --> SAFE["Independent Safety Monitor and Safe-State Gate"]
    Z2 --> SAFE
```

A compromised infotainment or telematics node cannot reach `Z1` directly: all traffic traverses at least one gateway that enforces deny-by-default rules, and safety commands additionally require message-level authenticity and a safety monitor gate.

## 4. Firewall Rule Set (`SEC-NET-NNN`)

Rules are expressed as deterministic match/action entries in a CRC-protected configuration owned by the gateway (`REQ-ZC-GATEWAY-008`, `REQ-ZC-GATEWAY-009`). Evaluation order is fixed: explicit deny -> explicit allow -> default deny; safety-critical acceptance is evaluated on a dedicated high-priority path so that a flood of rejected frames cannot delay it *(assumption)*. All rate limits, burst sizes, and lockout durations below are *(illustrative)* unless stated as a standard value.

| Rule ID | Direction and boundary | Match condition | Action | Rationale | Source / Trace | Verification |
|---|---|---|---|---|---|---|
| `SEC-NET-001` | `Z3`/`Z2` -> `Z1` (`TB-3`) | CAN ID/SOME/IP service not in safety route allowlist, or SecOC MAC/E2E invalid | Drop; increment counter; report security event; never substitute permissive default | Prevents spoofed motion commands crossing into the safety backbone | `REQ-BODY-SYS-021`, `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-008` | HIL spoof and CRC/MAC fault injection |
| `SEC-NET-002` | `Z3` -> `Z2` (`TB-2`) | CAN FD frame ID or DLC outside configured PDU matrix; LIN schedule slot mismatch | Drop and log with gPTP timestamp status | Bounds protocol translation to the validated communication matrix | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-008` | Matrix fuzz test, bus trace |
| `SEC-NET-003` | `Z2` -> `Z3` (`TB-2`) | Safety-relevant body PDU missing E2E CRC/counter/DataID or freshness stale (timeout 100 ms *(illustrative)*) | Mark invalid; substitute configured safe default; notify Dem and IDS | Stops stale or corrupted latch/lock/window state from propagating to HPC services | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-ZC-GATEWAY-003` | E2E fault injection, HIL |
| `SEC-NET-004` | `Z3` internal (`TB-1`/`TB-2`) | SOME/IP service ID, instance, event group or client not authorised in SD allowlist | Reject subscription/method; log | SOME/IP-SD has no inherent authentication; restrict service discovery | `REQ-ZC-GATEWAY-002`, `REQ-ZC-GATEWAY-008` | SOME/IP-SD negative test |
| `SEC-NET-005` | `Z3` backbone | Unencrypted or unauthenticated backbone session where TLS/MACsec is required by TARA | Reject connection; fall back only to explicitly permitted local service | Protects service traffic against eavesdropping and tampering | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-017` | TLS/MACsec negative test |
| `SEC-NET-006` | `Z4` -> `Z3`/`Z2` (`TB-4`) | DoIP routing activation from unauthorised logical address, invalid activation type, or concurrent connection above limit (2 *(illustrative)*) | Reject with DoIP routing activation negative response; log | DoIP itself provides no authentication; gateway is the control point | `REQ-BODY-SYS-014`, `REQ-ZC-GATEWAY-004`, `REQ-ZC-GATEWAY-008` | DoIP conformance and negative test |
| `SEC-NET-007` | `Z4` -> `Z2` (`TB-4`) | UDS target logical address not present in diagnostic address map, or service not permitted in active session/security level | Drop before ISO-TP segmentation; NRC `0x33` where a UDS channel exists | Prevents lateral diagnostic access to unaddressed body ECUs | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-014`, `REQ-ZC-GATEWAY-004` | Diagnostic routing matrix test |
| `SEC-NET-008` | `Z4` -> `Z1`/`Z2` (`TB-4`) | `0x2E`, `0x2F`, `0x31`, `0x34`-`0x37` without `0x27`/`0x29` unlock, standstill (< 5 km/h *(illustrative)*), or voltage gate | Reject with NRC `0x33`/`0x22`; log security event; enforce 30 s actuation timeout *(illustrative)* | Externally reachable diagnostic writes and actuator routines are high-risk assets | `REQ-BODY-SYS-014`, `REQ-ZC-GATEWAY-008`, `REQ-ZC-GATEWAY-009` | Penetration test, standstill interlock test |
| `SEC-NET-009` | `Z5` -> `Z3` (`TB-1`) | Inbound backend connection without mutual TLS, expired/revoked certificate, or unexpected source | Terminate session; report to IDS and CSMS monitoring interface | Border containment for cellular/Wi-Fi attack surface | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-017`, `REQ-BODY-SYS-019` | Certificate-expiry and spoofed-backend test |
| `SEC-NET-010` | `Z5` -> OTA master | Update package signature, manifest hash, or anti-rollback check fails at gateway or target | Abort campaign before activation; set DTC; log | End-to-end update trust survives a compromised transport or storage node (UNECE R156 intent) | `REQ-BODY-SYS-030`, `REQ-ZC-UPDATE-003` | Negative signature/rollback HIL test |
| `SEC-NET-011` | `Z6` -> `Z3`/`Z2` | Consumer VLAN frame targeting any service other than explicitly published infotainment proxy | Drop by default; rate-limit permitted proxy to 100 frames/s *(illustrative)* | Isolates consumer device compromise from vehicle control | `REQ-BODY-SYS-016`, `REQ-ZC-GATEWAY-008` | VLAN escape and flood test |
| `SEC-NET-012` | Any boundary | Frame rate above per-interface threshold (e.g. 500 frames/s on CAN FD body bus *(illustrative)*) or repeated denied frames | Apply token-bucket drop; bus-off containment; log with gPTP timestamp | Limits denial-of-service and repeated-wake battery drain | `REQ-BODY-SYS-022`, `REQ-ZC-GATEWAY-006`, `REQ-ZC-GATEWAY-007`, `PP-BODY-001` | Flood test, sleep-current regression |

**Rule integrity.** The active rule table and routing table are stored with a CRC and version counter; a corrupted table falls back to the last known-good table and raises a DTC (`REQ-ZC-GATEWAY-009`, `REQ-BODY-SYS-029`). Rule changes are permitted only inside a secured diagnostic session (`0x2E`/`0x31` after `0x27` or `0x29`) and are audit-logged. A security event must never assert or clear a safety output directly; safety reactions come from the independent safety monitor (`REQ-BODY-SYS-026`).

## 5. SecOC / MAC and E2E Separation

AUTOSAR Secure Onboard Communication (SecOC) adds a message authentication code and a freshness value to PDUs, protecting authenticity and detecting replay on CAN FD, LIN, and Ethernet; in R25-11 SecOC requirements moved to the Foundation standard, and Adaptive Platform provides `ara::com` protection plus MACsec, IPsec, and TLS options. Keys and freshness counters are held in an HSM/SHE or equivalent secure element; no plaintext key belongs in application SWC code or `.rodata` (`REQ-BODY-SYS-018`).

| Mechanism | Detects | Does not detect | Typical placement in this architecture | Evidence |
|---|---|---|---|---|
| AUTOSAR E2E Profile (CRC, alive counter, DataID) | Random corruption, repetition, loss, delay, insertion, masquerade (profile-dependent) | Deliberate attacker able to compute CRC | Safety-relevant CAN FD/LIN/SOME/IP signals at every gateway translation boundary (`REQ-BODY-SYS-021`) | HIL E2E fault injection |
| SecOC / MAC with freshness value | Intentional spoofing, tampering, replay within freshness window | Random hardware bit flips on their own; physical bus denial | `Z1` safety commands, `Z2` lock/latch/actuator commands where TARA requires authenticity *(assumption)* | HIL spoof/replay and MAC negative test |
| TLS / DTLS / MACsec | On-path tampering and eavesdropping on IP links | Compromised endpoint or in-vehicle CAN broadcast segment | `Z5` backend link, `Z3` service backbone, optional DoIP TLS on port 3496 | TLS conformance and penetration test |
| Signature and anti-rollback | Unauthorised or downgraded software | Runtime bus spoofing | OTA packages at OTA master and target bootloader (`REQ-BODY-SYS-030`) | Negative signature/rollback test |

**Freshness and key management constraints:** freshness counter synchronisation and resynchronisation strategy are OEM/project-specific *(assumption)*; a resynchronisation window must be bounded so that a replayed authenticated frame cannot re-arm an actuator. MAC truncation length, key rotation interval, and HSM throughput budget are *(illustrative)* and must be confirmed against the selected microcontroller datasheet and TARA. SecOC is an addition to E2E, not a replacement: safety mechanisms still verify E2E status and signal timeout before actuation.

## 6. Diagnostic Access Control and Firewall Decision Pipeline

Diagnostic traffic is the highest-risk legitimate path through the gateway because it can read fault memory, write coding, move actuators, and download firmware. The firewall decision pipeline below traces `SEC-NET-006`..`SEC-NET-008`, `REQ-ZC-GATEWAY-004`, `REQ-ZC-GATEWAY-008`, and `REQ-BODY-SYS-014`. UDS session/security semantics and timing are detailed in [Diagnostics over network](diagnostics-over-network.md) and [Diagnostics platform](../03-platform/diagnostics/README.md).

```mermaid
flowchart TD
    RX["DoIP 0x8001 or CAN FD ISO-TP Request"] --> ACT{"Routing Activation and Source Allowlist OK?"}
    ACT -- "No" --> DENY1["SEC-NET-006: Reject and Log Security Event"]
    ACT -- "Yes" --> ADDR{"Target Address and Service Allowed in Session?"}
    ADDR -- "No" --> DENY2["SEC-NET-007: Drop or NRC 0x33"]
    ADDR -- "Yes" --> AUTH{"High-Privilege Service?"}
    AUTH -- "No" --> FWD["Forward with P2 / P2* Supervision"]
    AUTH -- "Yes" --> SEC{"0x29 Authentication or 0x27 Seed-Key OK?"}
    SEC -- "No" --> DENY3["SEC-NET-008: NRC 0x34 / 0x35 / 0x36 / 0x37"]
    SEC -- "Yes" --> COND{"Standstill, Voltage and Actuation Timeout OK?"}
    COND -- "No" --> DENY4["SEC-NET-008: NRC 0x22 and Log"]
    COND -- "Yes" --> FWD
    FWD --> LOG["Timestamped Audit Log via StbM / gPTP"]
    FWD --> OTA{"Programming Session Active?"}
    OTA -- "Yes" --> RESTORE["Restore 0x85 01 and 0x28 After Flash"]
    OTA -- "No" --> DONE["Return UDS Response"]
    RESTORE --> DONE
```

**Access-control rules:**

1. `0x27` SecurityAccess is a unidirectional seed/key unlock with published weaknesses; `0x29` Authentication (ISO 14229-1:2020 and later, NRC `0x34 authenticationRequired`) is preferred for new high-privilege concepts. Seeds must come from an HSM RNG, attempt counters and delay timers must enforce lockout (NRC `0x36`/`0x37`), and security must re-lock on session change, S3Server timeout, or reset.
2. DoIP routing activation (0x0005/0x0006) on TCP port 13400 is necessary but not sufficient; optional TLS on port 3496 and gateway source-address checks provide the access control that DoIP itself lacks.
3. Diagnostic actuator tests (`0x2F`, `0x31`) and coding (`0x2E`) respect vehicle standstill (< 5 km/h *(illustrative)*), supply voltage range, and a bounded override timeout (30 s *(illustrative)*); anti-pinch and obstruction protection are never bypassed.
4. Each rejected or authorised security-relevant diagnostic request is logged with StbM/gPTP timestamp and synchronisation status (`REQ-ZC-GATEWAY-005`), and forwarded to the vehicle security event collector for post-production monitoring under UNECE R155.

## 7. Diagnostic Authentication Sequence

The sequence below traces `SEC-NET-006`, `SEC-NET-007`, `SEC-NET-008`, `REQ-BODY-SYS-014`, and `SCN-ZC-GATEWAY-006` for an external tester attempting an authenticated `0x2E` coding write followed by a rejected unauthenticated attempt. Message names are normative; DIDs and seeds are *(illustrative)*.

```mermaid
sequenceDiagram
    participant T as Workshop Tester
    participant GW as Gateway DoIP Edge
    participant DCM as Target ECU Dcm
    participant HSM as HSM / Key Storage
    participant IDS as Security Event Collector

    T->>GW: DoIP RoutingActivationRequest 0x0005
    GW->>GW: SEC-NET-006 check source logical address
    GW-->>T: RoutingActivationResponse 0x0006 positive
    T->>GW: 0x8001 UDS 0x10 0x03 ExtendedSession
    GW->>GW: SEC-NET-007 session and address allowlist
    GW->>DCM: Forward 0x10 0x03 over ISO-TP
    DCM-->>T: 0x50 0x03 P2 50 ms P2star 5000 ms
    T->>DCM: 0x2E DID write without unlock
    DCM-->>T: NRC 0x33 securityAccessDenied
    DCM->>IDS: Rejected write event with StbM timestamp
    T->>DCM: 0x29 Authentication verifyCertificateUnidirectional
    DCM->>HSM: Verify certificate chain and challenge
    HSM-->>DCM: Verification OK
    DCM-->>T: 0x69 Authentication positive
    T->>DCM: 0x2E DID write with standstill precondition
    DCM->>DCM: SEC-NET-008 standstill and voltage gate
    DCM-->>T: 0x6E DID write positive
    DCM->>IDS: Authorised secured-write audit record
    Note over T,DCM: S3Server 5000 ms expiry re-locks authentication
```

## 8. Verification, Monitoring, and Open Items

| Verification activity | Applies to | Evidence |
|---|---|---|
| Firewall rule review and configuration CRC audit | `SEC-NET-001`..`SEC-NET-012`, `REQ-ZC-GATEWAY-008`, `REQ-ZC-GATEWAY-009` | Rule-table inspection, negative configuration CRC test |
| HIL spoof, replay, and E2E/MAC fault injection | `SEC-NET-001`, `SEC-NET-003`, SecOC/MAC section | No spoofed safety command reaches actuator; safe default applied |
| DoIP/UDS negative and fuzz testing | `SEC-NET-006`..`SEC-NET-008` | NRCs `0x33`/`0x34`/`0x35`/`0x36`/`0x37`/`0x22`, no unauthenticated write |
| Penetration and VLAN-escape testing | `SEC-NET-004`, `SEC-NET-005`, `SEC-NET-011` | No consumer-to-safety path; flood contained by `SEC-NET-012` |
| IDS/CSMS event-forwarding check | Section 7, UNECE R155 post-production | Timestamped, tamper-evident logs reaching collector |

**Open items:** (1) TARA-derived selection of which `Z2` frames carry SecOC versus E2E only is not yet fixed in the public baseline; (2) freshness resynchronisation policy and key-rotation interval require the chosen HSM datasheet; (3) production deployment of TLS on DoIP and `0x29` Authentication is OEM-specific and must be confirmed before claiming the corresponding risk treatment; (4) concrete VLAN IDs, CAN IDs, and SOME/IP service IDs are variant-specific and intentionally not invented here.

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ISO/SAE 21434:2021 governs cybersecurity risk management across the vehicle lifecycle; UNECE R155 requires a certified CSMS for vehicle type approval, not per-ECU certification | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155 PDF](https://unece.org/sites/default/files/2021-03/R155e.pdf), [VCA guidance](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) | Standard / Verified |
| ITU-T X.1381 recommends segmentation by bus domains, VLANs, and firewalls/security gateways; CAN is broadcast, and DoIP has no built-in authentication or encryption | [ITU-T X.1381 (03/2023) PDF](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) | Standard / Verified |
| Gateway capabilities include protocol translation, routing, diagnostic routing, firewall, and message mirroring | [NXP Automotive Gateway white paper](https://www.nxp.com/docs/en/white-paper/AUTOGWDEVWPUS.pdf) | Vendor claim / Verified |
| AUTOSAR SecOC provides MAC and freshness protection; in R25-11 SecOC requirements moved to the Foundation standard; Adaptive Platform adds `ara::com` protection, MACsec, IPsec, and TLS | [AUTOSAR CP TR Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf), [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) | Standard / Verified |
| DoIP uses TCP/UDP port 13400 with optional TLS on 3496; routing activation and diagnostic message payload 0x8001 are defined in ISO 13400-2:2025 | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [AUTOSAR CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) | Standard / Verified |
| SecurityAccess 0x27 is a weak unidirectional seed/key unlock; ISO 14229-1:2020 added Authentication 0x29 with NRC 0x34 | [ACM Formal Security Analysis](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184), [Diadrom 0x29 Authentication](https://diadrom.com/insights/securing-the-diagnostic-channel), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) | Standard / Verified / Vendor analysis |
| P2Server 50 ms, P2*Server 5000 ms, S3Server 5000 ms are ISO 14229-1/2 default timings | [py-uds Time Parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html) | Standard / Verified |
| Repository anchors `REQ-ZC-GATEWAY-001`..`009`, `SEC-NET-*` rule IDs and `U0140-87` receiver-side attribution | [SWC-ZC-GATEWAY](../../ecus/zone-controller/swcs/SWC-ZC-GATEWAY.md), [Diagnostics platform](../03-platform/diagnostics/README.md), [Reality-check report](../../docs/reality-check/REALITY_CHECK_REPORT.md) | Verified (repo baseline) |
| Zone thresholds (100 ms supervision timeout, 2 concurrent DoIP testers, 2 frames/s to 500 frames/s rate limits, 100 frames/s proxy cap, 5 km/h standstill, 30 s override timeout, HSM key/MAC budgets) | Engineering assumptions for this reference architecture; see [SWC-ZC-GATEWAY](../../ecus/zone-controller/swcs/SWC-ZC-GATEWAY.md) and [Zone controller level chain](../../ecus/zone-controller/level-chain.md) | (illustrative) / (assumption) |

## References

1. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25, Standard.
2. [UNECE Regulation No. 155 - Cyber security and cyber security management system](https://unece.org/sites/default/files/2021-03/R155e.pdf) - accessed 2026-12-25, Standard.
3. [UNECE Regulation No. 156 - Software update and software updates management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25, Standard.
4. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) - accessed 2026-12-25, Standard.
5. [AUTOSAR CP TR Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf) - accessed 2026-12-25, Standard.
6. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) - accessed 2026-12-25, Standard.
7. [AUTOSAR CP SWS Diagnostic over IP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) - accessed 2026-12-25, Standard.
8. [AUTOSAR CP SWS Diagnostic Communication Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-25, Standard.
9. [ISO 14229-1:2026 - Unified diagnostic services - Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25, Standard.
10. [ISO 13400-2:2025 - Diagnostic communication over Internet Protocol](https://www.iso.org/standard/13400-2) - accessed 2026-12-25, Standard.
11. [py-uds Time Parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html) - accessed 2026-12-25, Verified documentation.
12. [ACM - Formal Security Analysis of Vehicle Diagnostic Protocols](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184) - accessed 2026-12-25, Peer-reviewed analysis.
13. [Diadrom - UDS 0x29 authentication and ISO 21434](https://diadrom.com/insights/securing-the-diagnostic-channel) - accessed 2026-12-25, Vendor analysis.
14. [NXP - Automotive Gateway for the Secure Connected Car (white paper)](https://www.nxp.com/docs/en/white-paper/AUTOGWDEVWPUS.pdf) - accessed 2026-12-25, Vendor white paper.
15. [Vehicle Certification Agency - Cyber security and software updating](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) - accessed 2026-12-25, Regulatory guidance.
16. Repository baseline: [Gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [Diagnostics platform](../03-platform/diagnostics/README.md), [Body diagnostics](../02-domains/body/07-diagnostics/README.md), [SWC-ZC-GATEWAY](../../ecus/zone-controller/swcs/SWC-ZC-GATEWAY.md), [Reality-check report](../../docs/reality-check/REALITY_CHECK_REPORT.md) - accessed 2026-12-26, Verified repo sources.
