# SWC-ZC-BASE-UPDATE

**Parent ECU:** `ECU-ZC-REF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-zc-ref.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-zc-ref.md).

### 4.4 `SWC-ZC-BASE-UPDATE` — Baseline UDS/Dem Responder & A/B Update Staging

**Role:** Migrates legacy `SWC-ZC-UPDATE` plus baseline `Dcm`/`Dem` handling into the `ZCU-FL` CP partition under the `ZCU-FL` diagnostic identity. Handles target-side UDS ISO 14229-1:2026 services routed by `ECU-NW-DIAG`, `0x29` Authentication (preferred) and legacy `0x27` SecurityAccess, A/B slot staging with HSM signature and anti-rollback checks, and `0x85 01`/`0x28 01` restoration. SOVD access is mediated by the `ECU-NW-DIAG` Classic Diagnostic Adapter. **Safety/security:** ASIL-B / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Diagnostic ingress | UDSonCAN via `ECU-NW-CGW` from `ECU-NW-DIAG` (`0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x3E`, `0x85`) | Positive responses / NRCs `0x33`, `0x34`, `0x36`, `0x37` *(illustrative policy)* | ISO 15765-2; own-Dem-only discipline |
| Update | Signed A/B image and `0x34`–`0x37` transfer from `ECU-SY-UCM` | Active slot swap marker, trial boot, rollback | HSM signature, anti-rollback counter, power-fail-safe marker |
| Fault reporting | Own `Dem` events, `0x85 02` suspension | Freeze frame + StbM timestamp | Safety events retained despite `0x85 02` |

**Scheduling:** `Runnable_Dcm_Main` 10 ms *(illustrative)*; `Runnable_Update_RestoreGuard` 100 ms with <= 5 s restore timeout *(illustrative)*; flash write path in bootloader partition with bounded erase/write loops. **Calibration:** DID/RID allowlist, `0x27` attempt limit *(illustrative: 3)*, `0x29` role-to-service matrix, anti-rollback counter policy, restore timeout.

```mermaid
flowchart TD
  subgraph IN["Routed diagnostic ingress"]
    DIAG["ECU-NW-DIAG and ECU-NW-CGW"]
    SOVD["SOVD Classic Diagnostic Adapter"]
  end
  subgraph CORE["SWC-ZC-BASE-UPDATE"]
    AUTH["0x29 Authentication and legacy 0x27 gate"]
    DCM["Dcm session DID RID and NRC handling"]
    OWN["Own Dem DFC and freeze frame"]
    AB["A-B slot staging and swap marker"]
    HSM["HSM signature and anti-rollback check"]
    REST["0x85 01 and 0x28 01 restore guard"]
  end
  subgraph HOST["ZCU-FL storage"]
    FLASH["A-B flash banks"]
  end
  DIAG --> AUTH
  SOVD --> DIAG
  AUTH --> DCM
  DCM --> AB
  DCM --> OWN
  AB --> HSM
  HSM --> FLASH
  REST --> DCM
  OWN -->|"Timestamped own DFC"| DIAG
```

```mermaid
flowchart TD
  START["Target-side UDS request"]
  ID{"ZCU-FL diagnostic identity and variant hash valid"}
  AUTH{"0x29 or permitted legacy 0x27 role satisfied"}
  COND{"Standstill and voltage conditions met"}
  SID{"SID DID in allowlist"}
  OTA{"Programming or 0x85 02 active"}
  EXEC["Execute service and arm restore guard"]
  REST["Force 0x85 01 and 0x28 01 on end or timeout"]
  DENY["NRC 0x33 or 0x34 and own security-event DFC"]
  START --> ID
  ID -->|"No"| DENY
  ID -->|"Yes"| AUTH
  AUTH -->|"No"| DENY
  AUTH -->|"Yes"| COND
  COND -->|"No"| DENY
  COND -->|"Yes"| SID
  SID -->|"No"| DENY
  SID -->|"Yes"| OTA
  OTA -->|"Yes"| EXEC
  OTA -->|"No"| EXEC
  EXEC --> REST
  REST -->|"Restore confirmed"| EXEC
  REST -->|"Timeout"| DENY
```

```mermaid
sequenceDiagram
  participant U as "ECU-SY-UCM campaign"
  participant D as "ECU-NW-DIAG and ECU-NW-CGW"
  participant B as "SWC-ZC-BASE-UPDATE"
  participant H as "HSM and A-B flash"
  U->>D: "Signed campaign manifest and routing activation 0xE0"
  D->>B: "0x29 Authentication proof then 0x10 0x02"
  B->>H: "Verify role standstill and variant hash"
  H-->>B: "Role granted"
  D->>B: "0x28 and 0x85 02 then 0x34 0x36 0x37"
  B->>H: "Write inactive slot with power-fail-safe marker"
  B->>H: "Verify signature and anti-rollback counter"
  Note over U,H: "Fault injection: aborted session before restore"
  B->>B: "Restore timer <= 5 s expires"
  B->>D: "Forced 0x85 01 and 0x28 01 plus own Dem event"
  B-->>U: "Rollback to last-known-good slot"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Unauthenticated write/flash attempt | `0x29` role or `0x27` key check | NRC `0x33`/`0x34` *(illustrative)*; no write | `ZC_DIAG_AUTH_DENIED` via own `Dem` |
| Invalid image signature or rollback | HSM verify + anti-rollback counter | Reject activation, retain last-known-good slot | `ZC_UPDATE_SIG_FAIL` |
| OTA restore failure | `Runnable_Update_RestoreGuard` timeout <= 5 s *(illustrative)* | Forced `0x85 01`/`0x28 01`, abort campaign | `ZC_OTA_RESTORE_FAIL` |
| Peer-ECU network loss | E2E/heartbeat supervision | Do not fabricate peer DTC; report own loss DFC | Own `ZC_COM_LOSS`; receiver logs `U0140-87` *(illustrative)* |

`**Implements**:` `SWE1-ZC-001`, `REQ-ZC-FR-004`, `REQ-ZC-DIA-001`, `REQ-ZC-SEC-002`, `REQ-ZC-SEC-003`. **Status**: Approved.

---

## 5. Operating Modes, DTC/UDS Discipline and Failure Summary

```mermaid
stateDiagram-v2
  [*] --> SLEEP
  SLEEP --> WAKE_ATTRIB: "Authenticated wake source"
  WAKE_ATTRIB --> RAIL_SEQ: "Variant hash and supply valid"
  RAIL_SEQ --> RUN: "eFuse groups stable and heartbeating"
  RUN --> DIAG_SESSION: "Routed UDS diagnostic or SOVD adapter request"
  DIAG_SESSION --> OTA_STAGING: "0x29 role plus 0x10 0x02 and 0x85 02"
  OTA_STAGING --> RESTORING: "Session end abort or restore timeout"
  RESTORING --> RUN: "0x85 01 and 0x28 01 confirmed and slot valid"
  RUN --> DEGRADED_ZONE: "Heartbeat 3-miss or eFuse trip"
  DEGRADED_ZONE --> RUN: "Fault cleared and bounded restart"
  RESTORING --> DEGRADED_ZONE: "Restore failed or image CRC invalid"
  DEGRADED_ZONE --> SLEEP: "Sleep timer expired"
```

**Target-side UDS and diagnostic alignment:** `ECU-ZC-REF` is a UDS target behind `ECU-NW-DIAG`, so DoIP ISO 13400-2:2025 (UDP 13400 discovery, TCP 13400 or optional TLS 3496, `0x0005` activation incl. `0xE0` central security, `0x8001`..`0x8003`) terminates upstream. `0x29` Authentication (APCE/ACR, role per connection) is the preferred gate for `0x2E`/`0x2F`/`0x31`/`0x34`–`0x37` while `0x27` SecurityAccess remains for legacy G5 compatibility; SOVD ISO 17978 HTTP/REST requests reach the baseline only via the `ECU-NW-DIAG` Classic Diagnostic Adapter with OAuth-to-`0x29` role mapping. DTCs are **own-`Dem` only** under the `ZCU-FL` diagnostic identity; a generic `U0140-87` (FTB `0x87`) *(illustrative OEM-specific mapping)* is logged by an affected receiver, never fabricated by the proxy.

| Fault class | Detection mechanism | Safe state | DTC / UDS handling |
|---|---|---|---|
| Rim PDU E2E/SecOC failure | E2E Transformer + SecOC/HSM | Safe-default substitution, 3-miss debounce *(illustrative)* | `ZC_RIM_E2E_LOSS`, `ZC_SECOC_AUTH_FAIL` via `0x19` |
| eFuse overcurrent or island supply fault | ADC read-back + dual-inverted enable | Latch trip, shed comfort loads, preserve island supply | `ZC_EFUSE_TRIP`, `ZC_PWR_UNDERVOLT` |
| Route CRC mismatch | Dual-inverted CRC table | Fail-no-forward, last-known-good map | `ZC_ROUTE_CRC` |
| Heartbeat 3-miss / 60 ms *(illustrative)* | `ZoneHeartbeat` supervision | Inherit `ZCU-FL` degraded-zone state | `ZC_COM_LOSS`; peer logs own `U0140-87` *(illustrative)* |
| Auth bypass / OTA restore failure | `0x29`/`0x27` gate + restore guard | NRC `0x33`/`0x34`, forced `0x85 01`/`0x28 01`, rollback | `ZC_DIAG_AUTH_DENIED`, `ZC_OTA_RESTORE_FAIL` |

End-to-end worst-case path budget *(illustrative)*: rim CAN FD reception <= 1.0 ms + E2E/SecOC <= 0.5 ms + S2S translation and CRC recompute <= 1.2 ms + SOME/IP serialization <= 0.5 ms = **<= 3.2 ms** inside the `REQ-ZC-PERF-003` <= 1.2 ms per-stage translation target and `ZCU-FL` supervision FTTI <= 20 ms. These are engineering budgets, not measured production values.

---

## Reality Cross-Check

1. **Variant consolidation is the governing architectural fact.** [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §3.6, §8 and [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §1 explicitly define `ECU-ZC-REF` as a **software baseline on `ZCU-FL`, never a second hardware controller** *(assumption)*. This dossier therefore declares no separate BOM, supply, clock or independent G1/G4 path, and reports its `Dem` events under the `ZCU-FL` diagnostic identity while keeping SWC-level traceability to the legacy `ecus/zone-controller` package.
2. **S2S translation is real, with an E2E caveat.** AUTOSAR CP R24-11 places signal-service-translation in an Application Software Component above the RTE using `PortInterfaces`, COM, SOME/IP Serializer and E2E Transformer; §6.16.5 requires breaking the E2E chain and recomputing CRC/MAC because translation changes the uint8 payload layout. `SWC-NW-S2S-TRANS` implements that rule rather than transparent E2E passthrough.
3. **IEEE 1722 ACF tunneling is forward-compatible, not series baseline.** AUTOSAR CP R24-11 `IEEE1722Tp` supports ACF_CAN/ACF_LIN via TSCF/NTSCF but has CDD-only limitations without RTE, and AP R24-11 `RS_CM_00004`/`RS_CM_00006` are labelled DRAFT; therefore `REQ-ZC-IF-003` treats it as an option, with SOME/IP-based S2S as the baseline.
4. **Diagnostics security is an explicit engineering decision.** ISO 13400-2:2025 makes DoIP gateway functions mandatory while TLS port 3496, DoIP entity status monitoring and DoIP firewall are optional; activation type `0xE0` is the OEM-specific central-security approach. ISO 14229-1:2026 retains both `0x29` Authentication and `0x27` SecurityAccess, so this baseline prefers `0x29` while documenting `0x27` only for legacy G5 targets. SOVD (ISO 17978-1:2026 / -3:2026) reaches the baseline through `ECU-NW-DIAG`'s Classic Diagnostic Adapter because AUTOSAR AP Diagnostic Management does not support the DoIP gateway role.
5. **ASIL decomposition and FFI discipline.** `ASIL-B(D)` on `REQ-ZC-FR-002`, `REQ-ZC-PERF-003`, `REQ-ZC-SF-003` and `REQ-ZC-SEC-001` is valid only with a parent safety requirement, sufficient independence evidence and dependent failure analysis per ISO 26262-9:2018 Clause 5.4.9/Table 1 and Clause 7; hardware metric targets stay at the original ASIL on `ZCU-FL`.
6. **Open calibration gaps.** Incremental quiescent <= 2 mA, 6–10 W typical / 16 W peak `ZCU-FL` envelope, 512-entry route table, 10 ms eFuse trip, 20 ms heartbeat / 60 ms 3-miss debounce, 10000 mA *(illustrative code sample)* trip limit, standstill 5 km/h, <= 5 s OTA restore and <= 3.2 ms path budget are *(illustrative)* or *(assumption)* and require measured vehicle/HIL data per `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`. Partition boundaries between `ECU-ZC-REF`, `SWC-ZC-HB-SUP`, `ECU-NW-CGW` and `ECU-SY-SAFE` remain an OEM integration decision.

---

## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, never linked.

1. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture (Signal-Service-Translation, Translation Software Component, byte-order differences) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
2. AUTOSAR CP R24-11 — System Template §6.16 Signal Service Translation (`safeTranslation`, `secureTranslation`, §6.16.5 E2E CRC/MAC recomputation, `[TPS_SYST_03044]`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf> — accessed 2026-12-26.
3. AUTOSAR CP R24-11 — Specification of IEEE1722 Transport Protocol Module (ACF_CAN/ACF_LIN, TSCF/NTSCF, CDD-only limitations) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf> — accessed 2026-12-26.
4. AUTOSAR FO R24-11 — SOME/IP Protocol Specification and SOME/IP Service Discovery Protocol Specification — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf> ; <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf> — accessed 2026-12-26.
5. AUTOSAR CP R24-11 — Specification of Diagnostic Communication Manager (`0x27` SecurityAccess and `0x29` Authentication) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
6. ISO — ISO 14229-1:2026, Road vehicles — Unified diagnostic services (UDS), Part 1: Application layer — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
7. ISO — ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP), Part 2 (mandatory gateway functions; optional TLS port 3496, `0xE0` central-security activation) — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
8. ISO — ISO 17978-1:2026 and ISO 17978-3:2026, Road vehicles — Service-oriented vehicle diagnostics (SOVD), general principles and API — <https://www.iso.org/standard/85133.html> ; <https://www.iso.org/standard/86587.html> — accessed 2026-12-26.
9. AUTOSAR AP R25-11 — Explanation of Service-Oriented Vehicle Diagnostics (Classic Diagnostic Adapter, UDS as a subset) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf> — accessed 2026-12-26.
10. ISO — ISO 11898-1:2024, Road vehicles — Controller area network (CAN), Part 1: Data link layer and physical signalling — <https://www.iso.org/standard/86384.html> — accessed 2026-12-26.
11. IEEE SA — IEEE Std 802.1AS-2025, Timing and Synchronization for Time-Sensitive Applications; IEEE Std 802.1DG-2025, TSN Profile for Automotive In-Vehicle Ethernet Communications — <https://standards.ieee.org/ieee/802.1AS/11968> ; <https://standards.ieee.org/ieee/802.1DG/7480> — accessed 2026-12-26.
12. ISO — ISO 26262:2018 (Parts 2–9), Road vehicles — Functional safety — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26; ISO — ISO 21448:2022, Road vehicles — Safety of the intended functionality — <https://www.iso.org/standard/69801.html> — accessed 2026-12-26.
13. ISO — ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26; UNECE — UN Regulation No. 155 [2025/5] and UN Regulation No. 156 01 series (in force 2026-06-04) — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
14. [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §3, §8, §9; [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.6, §3, §4; [legacy zone-controller handbook](../../../ecus/zone-controller/README.md) §1–§8 — accessed 2026-12-26.
