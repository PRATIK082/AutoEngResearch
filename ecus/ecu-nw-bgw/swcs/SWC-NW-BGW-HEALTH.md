# SWC-NW-BGW-HEALTH

**Parent ECU:** `ECU-NW-BGW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-bgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-bgw.md).

### 4.4 `SWC-NW-BGW-HEALTH` — Endpoint Liveness, Auth & Security Event Reporting

**Role:** Supervises SOME/IP-SD TTL, DDS liveliness and TLS session health; enforces `0x29` Authentication for allowlist and QoS writes; manages staged signed allowlist updates; emits StbM-timestamped SEv/QSEv to `ECU-NW-FW` IdsM and publishes service-health flags. **Safety/security:** ASIL-B / SEC. **Status**: Approved · `**Implements**: REQ-BGW-FR-004, REQ-BGW-SEC-003, REQ-BGW-DIAG-001, REQ-BGW-CFG-001`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Health | SD TTL, DDS liveliness, TLS session state, `StbM` sync status | Service-health state (available / absent / quarantined), absence flags | Dual-inverted CRC state |
| Auth | Dcm `0x29` Authentication result, signed UCM campaign | Allow-list activation / rollback | `0x27` legacy only; HSM signature verify |
| Reporting | SEv from SD/DDS/Map SWCs | StbM-timestamped QSEv to IdsM, own Dem DFCs | IDS protocol; no fabricated target DTCs |

**Scheduling:** `Runnable_HealthSweep` 20 ms *(illustrative)*; `Runnable_AllowlistStage` event-driven on UCM; 3-miss / 60 ms debounce *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Health and authority inputs"]
    SDH["SOME-IP-SD TTL events"]
    DDSH["DDS liveliness events"]
    TLS["TLS and DDS Security session state"]
    UCM["Signed UCM allowlist campaign and 0x29 auth"]
    STB["StbM sync status"]
  end
  subgraph CORE["SWC-NW-BGW-HEALTH"]
    DEB["3 miss 60 ms debounce"]
    STATE["Dual-inverted service-health state"]
    ACT["Atomic inactive to active allowlist switch"]
    SEV["StbM stamped SEv to QSEv"]
    DEM["Own Dem DFC reporting"]
  end
  subgraph OUT["Outputs"]
    FLAG["Service absence and quarantine flags"]
    IDSM["ECU-NW-FW IdsM"]
    DCM["Dcm 0x19 0x22 0x29 0x2E"]
  end
  SDH --> DEB
  DDSH --> DEB
  TLS --> DEB
  DEB --> STATE
  UCM --> ACT
  ACT --> STATE
  STATE --> FLAG
  STATE --> DEM
  DEM --> DCM
  STB --> SEV
  STATE --> SEV
  SEV --> IDSM
```

```mermaid
flowchart TD
  START["Health event or allowlist update"]
  CRC{"Signed allowlist CRC and 0x29 auth valid"}
  DEB{"3 consecutive misses or auth failure"}
  ABSENT["Quarantine endpoint publish service absence"]
  STAGE["Stage inactive allowlist and verify at epoch"]
  LKG["Rollback last-known-good allowlist"]
  OK["Requalify endpoint publish available"]
  START --> CRC
  CRC -->|"No"| LKG
  CRC -->|"Yes"| DEB
  DEB -->|"Yes"| ABSENT
  DEB -->|"No"| STAGE
  STAGE -->|"Verified"| OK
  STAGE -->|"Failed"| LKG
  ABSENT -->|"Liveness and auth restored"| OK
  LKG --> ABSENT
```

```mermaid
sequenceDiagram
  participant UCM as "ECU-SY-UCM and Dcm 0x29"
  participant HLT as "SWC-NW-BGW-HEALTH"
  participant SD as "SWC-NW-BGW-SD"
  participant DDS as "SWC-NW-BGW-DDS"
  participant IDSM as "ECU-NW-FW IdsM"
  UCM->>HLT: "0x29 Authentication and staged signed allowlist"
  HLT->>HLT: "Verify HSM signature and dual CRC"
  HLT->>SD: "Atomically activate at service epoch"
  HLT->>DDS: "Activate DDS domain and QoS map"
  Note over SD,DDS: "Fault injection: endpoint liveness loss"
  SD->>HLT: "3 TTL misses"
  DDS->>HLT: "Liveliness lease expired"
  HLT->>HLT: "Quarantine endpoint publish service absence"
  HLT->>IDSM: "StbM stamped QSEv BGW_ENDPOINT_TIMEOUT"
```

```mermaid
stateDiagram-v2
  [*] --> BOOT_VERIFY
  BOOT_VERIFY --> AVAILABLE: "Signed allowlist CRC OK"
  BOOT_VERIFY --> LKG_ACTIVE: "CRC mismatch load LKG"
  LKG_ACTIVE --> AVAILABLE: "Signed replacement verified"
  LKG_ACTIVE --> INHIBITED: "No valid allowlist"
  AVAILABLE --> DEGRADED: "3 miss debounce or auth failure"
  DEGRADED --> AVAILABLE: "Endpoint liveness and auth restored"
  AVAILABLE --> STAGING: "Authenticated UCM campaign"
  STAGING --> AVAILABLE: "Atomic activation or rollback"
  INHIBITED --> BOOT_VERIFY: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Endpoint TTL / liveliness loss | 20 ms health sweep, 3-miss debounce *(illustrative)* | Quarantine endpoint, publish service absence | `BGW_ENDPOINT_TIMEOUT` DFC + QSEv |
| Unauthenticated allowlist write | Dcm `0x29` gate | Reject NRC `0x34` *(illustrative)*, SEv | `BGW_AUTH_DENIED` |
| `StbM` sync invalid | `syncStatus` flag | Timestamp QSEv with local clock and mark unsynchronised | `BGW_TIME_INVALID` QSEv |

---

## 5. Cross-Cutting Failure, DTC and Timing Summary

| Fault class | Detection mechanism | Safe state | DTC / UDS handling |
|---|---|---|---|
| Allowlist CRC / signature failure | Boot + 100 ms dual-inverted CRC | Load LKG; else inhibit discovery/bridging | `BGW_SD_ALLOWLIST_CRC`, `BGW_LKG_ALLOWLIST_ACTIVE` |
| Rogue offer / DDS participant | Signed allowlist + DDS Security auth | Reject and quarantine endpoint, SEv/QSEv | `BGW_UNLISTED_OFFER`, `BGW_DDS_AUTH_FAIL` |
| QoS incompatibility | QoS compatibility comparator | Withhold endpoint; no silent downgrade | `BGW_QOS_MISMATCH` |
| Payload / E2E / latency fault | Schema bounds, E2E recompute, one-way timer | Drop sample, publish service absence | `BGW_BRIDGE_SCHEMA`, `BGW_BRIDGE_E2E`, `BGW_BRIDGE_LATENCY` |
| Endpoint liveness loss | SD TTL + DDS liveliness 3-miss debounce | Service-absence flag, no stale use | `BGW_ENDPOINT_TIMEOUT` |
| Discovery flood | Token bucket *(illustrative: 100 offers/s, burst 20)* | Rate-limit source, retain authorised sessions | `BGW_SD_FLOOD` QSEv |

Engineering latency budget *(illustrative)*: SD arbitration <= 5 ms + policy allowlist check <= 0.2 ms + SOME/IP↔CDR transform <= 0.5 ms + TLS/DDS Security <= 1 ms + transport <= 3 ms = **<= 9.7 ms** inside the <= 10 ms one-way bridge target; service control never enters the <= 20 ms ASIL-D actuator FTTI.

---

## Reality Cross-Check

1. **SOME/IP-SD and DDS Service Discovery are separately standardised — no standard bridge exists.** AUTOSAR FO R24-11 publishes `PRS_SOMEIPServiceDiscoveryProtocol` and `PRS_DDSServiceDiscoveryProtocol` as distinct specifications; AUTOSAR AP R24-11 separately standardises DDS protocols and DDS Security integration. There is **no** R24-11 standard cross-protocol SOME/IP↔DDS bridge service, so `SWC-NW-BGW-MAP` is explicitly an OEM/Tier-1 integration *(assumption)* whose latency, QoS mapping, E2E boundary and security conformance must be verified before series use ([web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.4, §6 G6).
2. **S2S is a CP↔SOME/IP mechanism, not a SOME/IP↔DDS mechanism.** AUTOSAR CP R24-11 realises signal-to-service translation in a Translation Software Component over SOME/IP (`ECU-NW-CGW`); AP R24-11 `RS_CM_00004` and `RS_CM_00006` (IEEE 1722 ACF) are labelled DRAFT in R24-11. `ECU-NW-BGW` must therefore not claim standardised S2S or ACF bridging into DDS; E2E CRC/DataID is terminated and recomputed at any payload-layout change.
3. **TLS and DoIP firewall are optional in base standards.** ISO 13400-2:2025 lists TLS (port 3496), DoIP entity status monitoring and DoIP firewall as optional; `REQ-BGW-SEC-002` makes TLS 1.3 / DDS Security an OEM TARA-driven decision rather than a claimed ISO mandate, complementing UDS `0x29` Authentication (distinct from `0x27` SecurityAccess per ISO 14229-1:2026).
4. **MACsec is a link property, not an end-to-end service property.** AUTOSAR AP R24-11 `EXP_MACsec` specifies point-to-point IEEE 802.1AE protection with MKA; `ECU-NW-FW` terminates MACsec per hop, while `ECU-NW-BGW` applies TLS/DDS Security for cross-domain sessions where configured.
5. **10GBASE-T1 and CAN XL caveats do not alter the service bridge.** Multi-gig 802.3ch links are ADS-premium *(assumption)*, and CAN XL (ISO 11898-1:2024, 2048 byte, AUTOSAR `CanXlProps`) remains evaluation/FPGA-stage; neither is assumed as a volume BGW transport.
6. **Open calibration gaps.** The <= 3–6 W partition budget, <= 256 MB DDR, 1024 SD / 512 DDS cache entries, 5 ms SD arbitration, 500 ms DDS convergence, 10 ms bridge latency, 3-miss/60 ms debounce, 100 offers/s rate limit and 9.7 ms path budget are *(illustrative)* or *(assumption)* and require signed service catalogue, QoS conformance, TARA and HIL verification for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`.

---

## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, not linked.

1. AUTOSAR FO R24-11 — SOME/IP Protocol Specification — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf> ; SOME/IP Service Discovery Protocol Specification — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf> — accessed 2026-12-26.
2. AUTOSAR FO R24-11 — DDS Service Discovery Protocol Specification — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_DDSServiceDiscoveryProtocol.pdf> — accessed 2026-12-26.
3. AUTOSAR AP R24-11 — Release Overview (2.1.1.4 DDS Protocols, 2.1.1.5 Deterministic Communication with TSN) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf> — accessed 2026-12-26.
4. AUTOSAR AP R24-11 — Specification of Communication Management — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf> — accessed 2026-12-26.
5. AUTOSAR AP R24-11 — Technical Report on DDS Security Integration — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_DDSSecurityIntegration.pdf> — accessed 2026-12-26.
6. AUTOSAR AP R24-11 — Requirements on Communication Management (`RS_CM_00004`, `RS_CM_00006` labelled DRAFT) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf> — accessed 2026-12-26.
7. AUTOSAR AP R24-11 — Specification of Intrusion Detection System Manager — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IntrusionDetectionSystemManager.pdf> ; Explanation of MACsec and MKA Protocols — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf> — accessed 2026-12-26.
8. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture (Signal-Service-Translation, Translation Software Component) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
9. ISO — ISO 13400-2:2025, DoIP (optional TLS port 3496 and DoIP firewall) — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
10. ISO — ISO 14229-1:2026, Unified diagnostic services (`0x27` SecurityAccess distinct from `0x29` Authentication) — <https://www.iso.org/standard/87227.html> — accessed 2026-12-26.
11. ISO — ISO/SAE 21434:2021 — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26; ISO — ISO 26262:2018 — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26.
12. IEEE SA — IEEE Std 802.3ch-2020 (2.5/5/10GBASE-T1) — <https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications> — accessed 2026-12-26; ISO — ISO 11898-1:2024 (CAN XL) — <https://www.iso.org/standard/86384.html> — accessed 2026-12-26.

---

*End of ECU-NW-BGW dossier. Governing local references (plain code, not linked): `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/validate-mermaid.mjs`, `scripts/check_repo.mjs`.*
