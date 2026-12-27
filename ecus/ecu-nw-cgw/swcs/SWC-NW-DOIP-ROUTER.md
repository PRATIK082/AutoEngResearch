# SWC-NW-DOIP-ROUTER

**Parent ECU:** `ECU-NW-CGW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-cgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-cgw.md).

### 4.4 `SWC-NW-DOIP-ROUTER` — DoIP / UDS Diagnostic Routing & Auth Gate

**Role:** Implements ISO 13400-2:2025 mandatory DoIP gateway functions and UDS routing between the external diagnostic tester and CP/AP target ECUs, including `0x29` Authentication gating and OTA communication-control forwarding. **Standards:** ISO 13400-2:2025, ISO 14229-1:2026, ISO 14229-2 session timing, ISO 14229-5 UDSonIP, ISO 15765-2 UDSonCAN, AUTOSAR CP R24-11 `DiagnosticOverIP` (`SWS_DoIP_00101`..`00113`) and `DiagnosticCommunicationManager`. **Safety/security:** ASIL-B / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| External | UDP discovery / vehicle announcement, TCP 13400 or TLS 3496 *(assumption)*, routing activation `0x0005` (7 or 11 bytes) | Routing activation response (`0x10` confirmed; `0x00`/`0x02`/`0x06` negative), diagnostic power mode | ISO 13400-2:2025; configured `DoIPTesterSA` and physical activation line |
| Internal | UDS request from authenticated tester (`0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E`) | UDSonCAN (ISO 15765-2) / UDSonLIN / UDSonIP to target logical address | Logical-address map; P2/P2* preserved with <= 10 ms added overhead *(illustrative)* |
| Session | Standstill < 5 km/h *(illustrative)*, voltage > 11 V *(illustrative)*, `0x29` Authentication proof | Write/flash gate open or closed | UDS `0x29`; security-event log |

**Scheduling:** `Runnable_DoIP_Rx` event-driven on socket; `Runnable_DoIP_AliveCheck` per ISO 13400-2 connection maintenance; `Runnable_Dcm_Main` 10 ms *(illustrative)*; `Runnable_OtaRestoreGuard` 1 s timeout <= 5 s *(illustrative)*. Runs on M7 real-time partition, WCET <= 1.0 ms per diagnostic packet *(illustrative)*, CPU <= 12 % *(illustrative)*.

**Calibration / configuration:** activated `DoIPTesterSA` list, allowed logical-address map, TLS cipher profile *(assumption)*, routing activation max concurrent sockets *(illustrative: 2)*, `0x29` challenge/response timeout, standstill threshold 5 km/h *(illustrative)*, OTA `0x85 01`/`0x28 01` restore timeout 5 s *(illustrative)*.

```mermaid
flowchart TD
  subgraph EXT["External diagnostic boundary"]
    LINE["OBD activation line"]
    TEST["DoIP tester TCP or TLS"]
  end
  subgraph CORE["SWC-NW-DOIP-ROUTER"]
    DISC["Vehicle announcement and discovery"]
    ACT["Routing activation 0x0005 source address check"]
    SESS["Diagnostic power mode and alive check"]
    AUTH["0x29 Authentication and standstill gate"]
    LAM["Logical-address map and ISO-TP segmentation"]
    OTA["0x28 and 0x85 restore guard"]
    LOG["Security-event log"]
  end
  subgraph TARGET["Vehicle targets"]
    CAN["UDSonCAN ISO 15765-2 targets"]
    LIN["UDSonLIN targets"]
    AP["AP UDSonIP services"]
  end
  LINE --> DISC
  TEST --> ACT
  DISC --> ACT
  ACT --> SESS
  SESS --> AUTH
  AUTH --> LAM
  LAM --> CAN
  LAM --> LIN
  LAM --> AP
  OTA --> LAM
  ACT -->|"Unknown address or wrong socket"| LOG
  AUTH -->|"Authentication failed"| LOG
```

```mermaid
flowchart TD
  START["DoIP diagnostic request"]
  ACTLINE{"Activation line asserted and source address configured"}
  RA{"Routing activation 0x0005 accepted code 0x10"}
  AUTH{"0x29 Authentication satisfied for write or flash"}
  COND{"Standstill and voltage conditions met"}
  LADDR{"Target logical address in allowlist"}
  ROUTE["Forward UDS with ISO-TP segmentation and P2 budget"]
  DENY["Send DoIP negative response or UDS NRC 0x33 and log"]
  START --> ACTLINE
  ACTLINE -->|"No"| DENY
  ACTLINE -->|"Yes"| RA
  RA -->|"No"| DENY
  RA -->|"Yes"| AUTH
  AUTH -->|"No"| DENY
  AUTH -->|"Yes"| COND
  COND -->|"No"| DENY
  COND -->|"Yes"| LADDR
  LADDR -->|"No"| DENY
  LADDR -->|"Yes"| ROUTE
```

```mermaid
sequenceDiagram
  participant T as "Workshop tester"
  participant CGW as "SWC-NW-DOIP-ROUTER"
  participant AUTH as "0x29 Authentication"
  participant ECU as "Target ECU UDSonCAN"
  participant OTA as "ECU-SY-UCM"
  T->>CGW: "Vehicle announcement and TCP 13400 connect"
  CGW->>T: "Vehicle status diagnostic power mode ready"
  T->>CGW: "Routing activation 0x0005 with configured source address"
  CGW->>T: "Routing activation response 0x10"
  T->>CGW: "0x22 ReadDataByIdentifier VIN"
  CGW->>ECU: "UDSonCAN ISO-TP 0x22"
  ECU-->>CGW: "0x62 response"
  CGW-->>T: "DoIP diagnostic message 0x8001 response"
  Note over T,OTA: "Authenticated flash path with fault injection"
  T->>CGW: "0x29 Authentication request"
  CGW->>AUTH: "Challenge and proof verification"
  AUTH-->>CGW: "Authenticated"
  CGW->>ECU: "0x10 0x02 then 0x28 then 0x85 02"
  Note over T,OTA: "Fault injection: session timeout before restore"
  CGW->>CGW: "Restore timer <= 5 s expires"
  CGW->>ECU: "0x85 01 and 0x28 01 forced restore"
  CGW->>OTA: "Abort notification and security event"
```

```mermaid
stateDiagram-v2
  [*] --> NOT_READY
  NOT_READY --> DISCOVERABLE: "Activation line asserted and IP assigned"
  DISCOVERABLE --> ROUTING_ACTIVE: "0x0005 accepted code 0x10"
  ROUTING_ACTIVE --> READ_ONLY: "0x22 and 0x19 requests"
  READ_ONLY --> AUTHENTICATED: "0x29 Authentication and conditions OK"
  AUTHENTICATED --> OTA_PROGRAMMING: "0x10 0x02 with 0x28 and 0x85 02"
  OTA_PROGRAMMING --> RESTORING: "Session end or restore timeout"
  RESTORING --> ROUTING_ACTIVE: "0x85 01 and 0x28 01 confirmed"
  ROUTING_ACTIVE --> SOCKET_CLOSED: "Alive check timeout or disconnect"
  OTA_PROGRAMMING --> SOCKET_CLOSED: "Unrecoverable fault abort"
  SOCKET_CLOSED --> DISCOVERABLE: "New connection requested"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Routing activation on wrong socket or unknown tester SA | AUTOSAR `SWS_DoIP_00101`/`00104`/`00106`/`00160` | Response `0x00`/`0x02`/`0x06` and socket close | Security-event log; no DTC |
| `0x29` Authentication failure or missing standstill | Dcm auth gate, vehicle speed signal | Deny write/flash with NRC `0x33` *(illustrative)* | `CGW_DIAG_AUTH_DENIED` |
| Target logical address absent or bus-off | Logical-address map / CanSM | Negative response and `Dem` proxy event; no fabricated target DTC | `CGW_DIAG_ROUTE_FAIL`; receiver logs own `U0140-87` *(illustrative)* |
| P2/P2* timeout on UDSonCAN path | ISO 14229-2 session timer | Report timeout to tester; restore `0x85 01`/`0x28 01` | `CGW_DIAG_RESPONSE_TIMEOUT` |
| DoIP activation storm | Token bucket 5 attempts/10 s *(illustrative)* | Reject activation and log IDS event | `CGW_DOIP_FLOOD` |

---

## 5. Cross-Cutting Failure, DTC and Timing Summary

| Fault class | Detection mechanism | Safe state | DTC / UDS handling |
|---|---|---|---|
| Route-table corruption | Route + signature CRC | Inhibit forwarding, load last-known-good | `CGW_ROUTE_CRC` via `0x19`; no target DTC |
| E2E / SecOC failure | AUTOSAR E2E Transformer + SecOC/HSE | Discard PDU, safe default, 3-miss debounce *(illustrative)* | `CGW_E2E_SIGNAL_LOSS`, `CGW_SECOC_AUTH_FAIL` |
| Timebase loss or discontinuity | 802.1AS-2025 flags + holdover timer <= 30 s *(illustrative)* | `syncStatus false`; fusion rejects stamped frames | `CGW_TIME_SYNC_DEGRADED` |
| TSN plane loss | FRER sequence gap + PHY link | 802.1CB switchover to ring B | `CGW_BACKBONE_PLANE_LOSS` |
| Diagnostic misuse | Activation line, `0x29`, token bucket | Deny by default, close socket, IDS log | UDS NRC `0x33` *(illustrative)* + `CGW_DIAG_AUTH_DENIED` |
| Thermal / low-voltage | Temperature sensor, supply monitor | Shed non-safety trunks, preserve FFI | `CGW_THERMAL_DERATE`, `CGW_LV_RECOVERY` |

End-to-end worst-case path budget *(illustrative)*: rim CAN FD reception <= 2 ms + E2E/SecOC <= 0.5 ms + S2S translation and CRC recompute <= 1.2 ms + PFE Qbv wait <= 1 ms + HPC AP consume <= 2 ms = **<= 6.7 ms** inside the <= 10 ms S2S target and <= 20 ms supervision FTTI. These are engineering budgets, not measured production values.

---

## Reality Cross-Check

1. **S2S is real and normatively specified, with an important E2E caveat.** AUTOSAR CP R24-11 places signal-service-translation in an Application Software Component above the RTE, using `PortInterfaces`, COM stack, SOME/IP serializer and E2E Transformer; §6.16.5 explicitly requires breaking the E2E chain and recomputing CRC/MAC because translation changes the uint8 payload layout, and `[TPS_SYST_03044]` requires a mapped safe pair to be handled in one SWC. This dossier's `SWC-NW-S2S-TRANS` follows that rule rather than assuming transparent E2E passthrough.
2. **IEEE 1722 ACF tunneling is optional and maturity-limited.** AUTOSAR CP R24-11 `IEEE1722Tp` supports ACF_CAN, ACF_CAN_BRIEF and ACF_LIN via TSCF/NTSCF, but the RTE is not supported (CDD stream producer/consumer only), several requirements are marked DRAFT, and presentation-time accuracy is bounded by the main function period (spec example 5 ms). Therefore `REQ-CGW-FR-004` is scoped as variant-gated P3 and not a substitute for S2S or TSN Qbv.
3. **TSN deployment is selective, not universal full TSN.** IEEE 802.1DG-2025 (published 2025-06-06) and IEEE 802.1AS-2025 (published 2025-12-17) provide the automotive profile and gPTP baseline, including hot standby (802.1ASdm-2024) and time-impairment indication; field reports in [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.3 warn that GCLs built from synthetic traffic models fail on production zonal backbones. `REQ-CGW-CFG-002` therefore mandates measured burst profiles and last-known-good schedules.
4. **DoIP gateway role is mandatory; TLS is optional in the base standard.** ISO 13400-2:2025 makes discovery, status, connection management, data routing and error handling mandatory for the vehicle gateway, while TLS, DoIP entity status monitoring and DoIP firewall are optional. `REQ-CGW-SEC-002` deliberately elevates TLS on authenticated write/flash paths to an OEM security requirement driven by ISO/SAE 21434 and UN R155, rather than claiming TLS is mandated by ISO 13400-2.
5. **Gateway is a UN R155 critical element.** UN R155 guidance explicitly notes that gateways may be considered critical elements for sharing information or cyber security; `SWC-NW-CGW-FW` and `SWC-NW-DOIP-ROUTER` implement the resulting deny-by-default, authentication, rate-limiting and security-event logging obligations.
6. **Open calibration gaps.** The 12–22 W typical / <= 28 W peak power envelope, <= 5 mA sleep quiescent, 6 V cold-crank recovery, 4096-entry route table, 3-miss/60 ms debounce, 30 s holdover, 100 frames/s token bucket and 6.7 ms path budget are *(illustrative)* or *(assumption)* and must be replaced with measured vehicle/HIL data per `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`. The split of duty between `ECU-NW-CGW`, `ECU-NW-SW`, `ECU-NW-TSYNC`, `ECU-NW-FW` and `ECU-NW-DIAG` vECU partitions remains an OEM architecture decision.

---
`ECU-NW-CGW` gateway, time-sync and hardware-lifecycle controls address `G5-001`, `G5-002`, `W1-018`, `W2-002`, `W2-007`, `G1-038` and `G1-042` on interop, jitter, errata and PCN requalification.

## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, not linked.

1. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture (Signal-Service-Translation, Translation Software Component, byte-order differences) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
2. AUTOSAR CP R24-11 — System Template §6.16 Signal Service Translation (`SignalServiceTranslationProps`, `safeTranslation`, `secureTranslation`, `controlPnc`, §6.16.5 E2E CRC/MAC recomputation, `[TPS_SYST_03044]`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf> — accessed 2026-12-26.
3. AUTOSAR CP R24-11 — Specification of IEEE1722 Transport Protocol Module (ACF_CAN, ACF_CAN_BRIEF, ACF_LIN, TSCF/NTSCF, limitations, 5 ms main-function example) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf> — accessed 2026-12-26.
4. AUTOSAR CP R24-11 — Specification of Diagnostic over IP (routing activation `0x0005`, `SWS_DoIP_00101`..`00113`, response codes `0x00`/`0x02`/`0x06`/`0x10`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf> — accessed 2026-12-26.
5. AUTOSAR FO R24-11 — Requirements on IEEE1722 and SecOC protocol use cases `UC_001` SOME/IP and `UC_002` SignalBased — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_IEEE1722.pdf> — accessed 2026-12-26.
6. IEEE SA — IEEE Std 802.1AS-2025, Timing and Synchronization for Time-Sensitive Applications (best timeTransmitter, phase/frequency discontinuity) — <https://standards.ieee.org/ieee/802.1AS/11968/> — accessed 2026-12-26.
7. IEEE SA — IEEE Std 802.1DG-2025, TSN Profile for Automotive In-Vehicle Ethernet Communications — <https://standards.ieee.org/ieee/802.1DG/7480/> — accessed 2026-12-26.
8. IEEE 802.1 TSN Task Group — base standards 802.1Q-2022, 802.1Qbv-2015, 802.1Qci-2017, 802.1CB-2017 FRER, 802.1ASdm-2024 Hot Standby — <https://1.ieee802.org/tsn/> — accessed 2026-12-26.
9. IEEE SA — IEEE Std 1722-2016, Transport Protocol for Time-Sensitive Applications in Bridged Local Area Networks (superseded by 1722-2025) — <https://standards.ieee.org/ieee/1722/5979/> — accessed 2026-12-26.
10. ISO — ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP), Part 2 (mandatory gateway functions; optional TLS and DoIP firewall) — <https://www.iso.org/standard/13400-2> — accessed 2026-12-26.
11. ISO — ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26; UNECE — UN Regulation No. 155, Cyber security and cyber security management system — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
12. ISO — ISO 26262:2018 (Parts 2–9), Road vehicles — Functional safety — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26.
13. S32G3 Data Sheet Rev. 4 (2025-09-29) and S32G3 Product Brief Rev. 2 (PFE2 3 Gbps @ 64 B, 3× 2.5 Gbps MAC, 20 MB ECC SRAM, LLCE2 16× CAN FD up to 5 Mbit/s, HSE_H, XRDC 16 domains, -40 to 105 °C ambient / Tj 125 °C) — <https://www.nxp.com/docs/en/data-sheet/S32G3.pdf> ; <https://www.nxp.com/docs/en/product-brief/PBS32G3V2.pdf> — accessed 2026-12-26.
14. IEEE SA — TSN for Automotive (gPTP sub-microsecond accuracy range) — <https://engagestandards.ieee.org/rs/211-FYL-955/images/IEEE-SA_TSN_8.5x11_auto_flyer_2026_web.pdf?version=0> — accessed 2026-12-26; TU/e gPTP automotive measurement (±500 ns target, < ±100 ns at 3 hops) — <https://pure.tue.nl/ws/files/88856819/MSc_Thesis_Pablo_Martin_Guijo_public.pdf> — accessed 2026-12-26.

---

*End of ECU-NW-CGW dossier. Governing local references (plain code, not linked): `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/validate-mermaid.mjs`, `scripts/check_repo.mjs`.*
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
