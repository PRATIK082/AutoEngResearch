# SWC-IF-NAV-VISS

**Parent ECU:** `ECU-IF-NAV`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-nav.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-nav.md).

### 5.4 `SWC-IF-NAV-VISS` — VSS/VISS Gateway Client and Diagnostics Agent

**Block architecture (Diagram D10).** Traces `REQ-IF-NAV-I02`, `REQ-IF-NAV-SEC01`, `REQ-IF-NAV-D01`, `REQ-IF-NAV-F04`. All non-AUTOSAR cockpit clients and read-only ISO 15118 charging-status consumers are brokered through the AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) [R5][R6]; `ara::diag` provides per-SoftwareCluster UDS/DoIP/SOVD endpoints and RXSWIN reporting [R2][R12].

```mermaid
flowchart LR
  APPS["QM cockpit map applications"] --> GW["AUTOSAR AP VSS VISS gateway"]
  GW --> AUTH["R_VissAuth deny-by-default allowlist"]
  AUTH --> PUB["R_VissPublish navigation and vehicle signals"]
  ISO["ECU-EN-ISO15118 via HPC-CENTRAL"] --> RD["R_Iso15118Read TLS 1.3 status only"]
  RD --> PUB
  PUB --> HUB["HPC-CENTRAL firewall and IdsM"]
  DIAG["Workshop tester over DoIP"] --> DD["R_DiagDispatch UDS SOVD RXSWIN"]
  DD --> DEM["ECU-SY-DEM and ECU-SY-SOC"]
```

**Decision flowchart with fail-safe branch (Diagram D11).** Traces `REQ-IF-NAV-SEC01`, `REQ-IF-NAV-SEC02`, `REQ-IF-NAV-D02`.

```mermaid
flowchart TD
  REQ["VISS or diagnostic request"] --> AUTH{"Authorisation claim and role valid"}
  AUTH -- "No" --> DENY["Deny request and report security event to IdsM"]
  AUTH -- "Yes" --> PATH{"Path in allowlist"}
  PATH -- "No" --> DENY
  PATH -- "Yes" --> SVC{"Service write or routine"}
  SVC -- "Yes read only" --> OK["Serve authorised signal"]
  SVC -- "No" --> UDS{"0x29 Authentication passed"}
  UDS -- "No" --> DENY
  UDS -- "Yes" --> DRIVE{"Safety relevant drive state active"}
  DRIVE -- "Yes" --> ABORT["Abort 0x2E or 0x31 and retain safety events"]
  DRIVE -- "No" --> EXEC["Execute authenticated write with dual-bank commit"]
  DENY --> FB["Fail-safe deny by default"]
  ABORT --> FB
```

**Sequence diagram (Diagram D12).** Unauthorised VISS access, authenticated map coding and RXSWIN read (traces `UC-IF-NAV-06`, `REQ-IF-NAV-D02`).

```mermaid
sequenceDiagram
  participant APP as "QM cockpit app"
  participant VISS as "SWC-IF-NAV-VISS gateway"
  participant TST as "Workshop tester"
  participant DEM as "ECU-SY-DEM"
  participant SOC as "ECU-SY-SOC"
  APP->>VISS: VISS get vehicle speed without claim
  VISS->>VISS: R_VissAuth deny by default
  VISS->>SOC: Report authorisation security event
  TST->>VISS: UDS 0x29 Authentication then 0x2E map region coding
  VISS->>VISS: Check PARK and no latched ASIL-B tell-tale
  VISS->>DEM: Dual-bank commit with RXSWIN binding
  TST->>VISS: 0x22 read VIN F195 and RXSWIN DID
  VISS-->>TST: Return signed version and integrity validation data
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_VissReq` | In | VSS/VISS get/set/subscribe with token | JSON over TLS | Event | mTLS + role claim |
| `CH_IsoStatus` | In | ISO 15118-20 session and charger status | Struct | Event | TLS 1.3 via `HPC-CENTRAL` |
| `CH_UdsReq` | In | UDS ISO 14229-1 over DoIP / SOVD | Service PDU | Event | `0x29` Authentication + `0x27` separation |
| `CH_SecEvent` | Out | gPTP-stamped authorisation/security event | Struct | Event | MACsec + IdsM |

**Scheduling and calibration.** 50 ms cyclic *(illustrative)* plus event driven; diagnostic session activation < 2 s *(illustrative)*. Calibration: VISS role allowlist per variant [R5], `0x27` used only for legacy SecurityAccess seed/key while `0x29` Authentication is required for `0x2E`/`0x31` per ISO 14229-1:2026 [R2], RXSWIN DID readable over OBD [R12].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Unauthorised VISS path or role | Gateway authorisation failure | Deny by default; security-event report | `U2101` + security event | `0x19` security event read via `ECU-SY-SOC` |
| Rogue ISO 15118 session status | TLS certificate/pinning failure | Drop status; never authorise actuation | `U2103` | IdsM alert; no diagnostic write path |
| Interrupted map/variant flash | UCM power/resource check | Roll back to verified A/B bank | `U3000` | `0x22` RXSWIN read; `0x10` extended session |

---

## 6. End-to-End Timing and Safe-State Summary

```mermaid
sequenceDiagram
  participant TEL as "ECU-IF-TEL"
  participant CDC as "ECU-IF-CDC"
  participant NAV as "ECU-IF-NAV partitions"
  participant HUB as "HPC-CENTRAL"
  participant HMI as "ECU-IF-ICU and ECU-IF-IC"
  TEL->>NAV: GNSS fix and map delta with quality metadata
  CDC->>NAV: E2E wheel_speed yaw_rate power_mode
  NAV->>NAV: Map staleness check and fused pose within 100 ms illustrative
  NAV->>HUB: Authorised VSS VISS turn_cue and cue_status
  HUB->>HMI: Forward with firewall allowlist and E2E status
  Note over NAV,HMI: "On stale map or drift bound breach cue degrades to verify signage or safe hold"
  Note over NAV,HMI: "ASIL-B tell-tales on ECU-IF-IC always pre-empt QM navigation surfaces"
```

End-to-end guidance budget *(illustrative pending OEM HARA)*: E2E vehicle-state reception ≤ 5 ms → map match and pose fusion ≤ 20 ms → route/cue generation ≤ 50 ms → VSS/VISS + HMI presentation ≤ 25 ms, total ≤ 100 ms; service-discovery failover 100–500 ms *(illustrative)*. All values remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-NAV` | Open gap / action |
|---|---|---|---|
| Outdated map data is an intended-function hazard, not only an electronic fault | Map compilation 3–6 months and outdated map data shall be treated as incorrect [R17]; ISO 21448:2022 [R15] | `SWC-IF-NAV-MAP` staleness ledger and `SWC-IF-NAV-ROUTE` "verify signage" degradation address this directly; 180-day threshold is *(assumption)* | Calibrate staleness limit against OEM/NCAP map-update cadence and ADAS map-consumer contract |
| ISO 15118-20 governs V2G charging communication, not cockpit navigation | ISO 15118-20:2022 + Amd 1:2026 (TLS 1.3 for every session, bidirectional AC/DC, Plug and Charge) [R16] | Navigation only consumes read-only charger/session status via `HPC-CENTRAL`; ISO 15118 credentials stay in `ECU-EN-ISO15118` HSM | Verify no charging-control service is exposed via VSS/VISS to QM map apps |
| VSS/VISS gateway is a real AUTOSAR AP R24-11 interface | AUTOSAR AP R24-11 Automotive API Gateway SWS with VISSv2 references [R5], Firewall/IdsM [R6] | Non-AUTOSAR cockpit map applications are behind deny-by-default authorisation and security-event reporting | Confirm concrete VISS path catalogue and role claims per variant |
| UN R10 07-series extends immunity to 6 GHz and requires an RF statement | UN R10 07 series [R10] including consolidated EUR-Lex 2026/2583 | GNSS L1/L5 and backbone coax immunity plus published RF band/power/antenna statement applied to `ECU-IF-NAV` front-end path | Run ALSE/BCI 20 MHz–6 GHz immunity with active route guidance monitored |
| HMI ergonomics are standardised but timing numbers are engineering targets | ISO 15005:2017 [R7], ISO 15008:2017 [R8], NHTSA glance guidance [R18] | Dialogue priority, legibility metadata and <= 2 s / <= 12 s glance envelope applied; 100 ms cue and 50 ms touch budgets are *(illustrative)* | Validate legibility and glance in vehicle; do not cite 100 ms as a normative HMI limit |
| No public production specification exists for the exact SWC split and budgets | D5 web evidence §1.1, §3 and §5 | Four SWCs, E2E profile, 25 m drift bound and 180-day staleness limit are *(illustrative / assumption)* engineering allocations | Close via OEM HARA/SOTIF/TARA sign-off and selected-SoC measurement |

---

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (IEEE 1722 signal-service translation, transport fault conditions, MACsec, DDS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Specification of Communication Management (SOME/IP, DDS, MACsec, E2E protection) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
5. `[R5]` AUTOSAR Adaptive Platform R24-11 — Specification of Automotive API Gateway (VSS/VISS data-centric API for non-AUTOSAR clients, authorisation) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
6. `[R6]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall and Specification of IdsM — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IdsM.pdf — accessed 2026-12-26.
7. `[R7]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
8. `[R8]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
9. `[R9]` ISO 16505:2019/Amd 1:2021 — Camera-monitor systems safety, ergonomics and performance (applicability when cluster or centre display carries a regulated mirror view) — https://www.iso.org/standard/72000.html · https://www.iso.org/standard/79475.html — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 10, 07 series of amendments (in force 2025-06-12; consolidated EUR-Lex 2026/2583) — vehicle/ESA EMC immunity 20 MHz–6 GHz and paragraph 3.1.8 RF statement — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf · https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005 — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 156 — Software update and software update management system (RXSWIN via OBD, rollback/safe state) — https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf — accessed 2026-12-26.
13. `[R13]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (TARA) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
14. `[R14]` ISO 26262-9:2018 — Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clauses 6–7 FFI and dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
15. `[R15]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
16. `[R16]` ISO 15118-20:2022 + ISO 15118-20:2022/Amd 1:2026 — Vehicle to grid communication interface, 2nd generation network and application layer requirements (TLS 1.3 for every session, AC DER, bidirectional power transfer) — https://www.iso.org/standard/77845.html · https://www.iso.org/standard/87920.html — accessed 2026-12-26.
17. `[R17]` Navigation Data Standard (NDS.Classic / NDS.Live) and published map-staleness analysis — https://www.nds-association.org/en/association · https://www.nds-association.org/nds-live-ncap · https://link.springer.com/chapter/10.1007/978-3-658-45276-6_37 — accessed 2026-12-26.
18. `[R18]` NHTSA visual-manual driver distraction guidelines (<= 2 s single glance, <= 12 s cumulative eyes-off-road) — https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices — accessed 2026-12-26.
19. `[R19]` ISO 16750-2 cold-crank example (2.8 V for 15 ms before recovery to 6 V) — https://www.analog.com/en/resources/technical-articles/dont-get-cold-feet-with-your-asilb-coldcrank-specifications.html — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
