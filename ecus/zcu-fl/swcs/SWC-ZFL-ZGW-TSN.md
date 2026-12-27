# SWC-ZFL-ZGW-TSN

**Parent ECU:** `ZCU-FL`  
> Canonical package generated from 01d dossier. Source of truth: [zcu-fl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-fl.md).

### 5.3 SWC-3 — `SWC-ZFL-ZGW-TSN` (Zone Gateway / TSN Bridge & Failover)

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  subgraph NORTH["Backbone and time"]
    PA["TSN plane A 1000BASE-T1"]
    PB["TSN plane B 1000BASE-T1"]
    GPTP["gPTP client and StbM"]
  end
  subgraph SWC["SWC-ZFL-ZGW-TSN ASIL-D and SEC"]
    RT["CRC-protected route table"]
    SEC["SecOC and service allowlist"]
    QBV["802.1Qbv schedule and Qci policer"]
    FRER["802.1CB FRER replicate and eliminate"]
    S2S["CP to AP Translation SWC"]
    HB["ZoneHeartbeat and 3-miss debounce"]
    DEM["Dem and security event reporter"]
  end
  subgraph SOUTH["Rim and diagnostics"]
    RIM["SWC-ZFL-RIM-IO"]
    DCM["Dcm and Dem routing"]
    REF["ECU-ZC-REF baseline SWCs"]
  end
  PA --> QBV
  PB --> QBV
  GPTP --> QBV
  QBV --> FRER
  FRER --> RT
  RT --> SEC
  SEC --> S2S
  S2S --> RIM
  S2S --> DCM
  S2S --> REF
  RIM --> S2S
  REF --> S2S
  HB --> DCM
  HB --> DEM
  RT --> DEM
  SEC --> DEM
```

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  A["Frame or SOME/IP event arrival"] --> B{"Route table CRC valid"}
  B -->|No| X["Fail-no-forward and report Dem"]
  B -->|Yes| C{"Service ID and PDU in allowlist"}
  C -->|No| Y["Drop frame and log security event"]
  C -->|Yes| D{"E2E and SecOC valid"}
  D -->|No| Z["Safe-default substitution and Dem DFC"]
  D -->|Yes| E{"gPTP sync status valid"}
  E -->|No| W["Mark timestamp untrusted and inhibit fusion forwarding"]
  E -->|Yes| F{"Plane A link healthy"}
  F -->|Yes| G["FRER replicate on A and B and schedule in Qbv window"]
  F -->|No| H["Failover to plane B and report link DFC"]
  G --> I{"Signal or service translation required"}
  I -->|Yes| J["Recalculate E2E CRC and SecOC MAC per safeTranslation"]
  I -->|No| K["Forward unchanged"]
  J --> L["Publish SOME/IP or rim PDU"]
  K --> L
```

#### 5.3.3 Sequence diagram

```mermaid
sequenceDiagram
  participant GM as "ECU-NW-TSYNC gPTP grandmaster"
  participant ZGW as "SWC-ZFL-ZGW-TSN"
  participant SW as "802.1Qbv gate schedule"
  participant HB as "HPC-CENTRAL heartbeat consumer"
  participant DEM as "Dem"
  GM->>ZGW: Sync and Follow_Up
  ZGW->>SW: Align local schedule to StbM time
  ZGW->>HB: ZoneHeartbeat every 20 ms E2E protected
  HB-->>ZGW: Heartbeat acknowledgement or subscription
  alt Plane A link loss
    SW->>ZGW: Link-down notification plane A
    ZGW->>SW: Failover to plane B and FRER elimination
    ZGW->>DEM: Report plane A link DFC
  else gPTP Announce timeout
    GM--xZGW: Announce missing
    ZGW->>ZGW: Enter holdover and mark time untrusted
    ZGW->>DEM: Report sync status DFC
  end
```

#### 5.3.4 Timing view (gPTP and Qbv alignment)

```mermaid
flowchart LR
  GM["ECU-NW-TSYNC gPTP grandmaster"] --> ZGW["ZCU-FL gPTP client and StbM"]
  ZGW --> SW["802.1Qbv protected class A window"]
  ZGW --> HB["HPC-CENTRAL heartbeat consumer"]
  GM --> HB
```

#### 5.3.5 State machine view

```mermaid
stateDiagram-v2
  [*] --> BOOT
  BOOT --> SYNCING: Route table CRC OK and TSN ports up
  BOOT --> NO_ROUTE: Route table CRC fail
  SYNCING --> NOMINAL: gPTP synced and BMCA converged
  SYNCING --> HOLDOVER: Announce timeout
  NOMINAL --> PLANE_B_ONLY: Plane A link loss
  PLANE_B_ONLY --> NOMINAL: Plane A recovered
  NOMINAL --> DEGRADED_ZONE: 3 heartbeat misses or safety island trip
  HOLDOVER --> DEGRADED_ZONE: Holdover timer expired
  DEGRADED_ZONE --> NOMINAL: Fault cleared and heartbeat restored
  NO_ROUTE --> [*]: Last-known-good restore or safe boot
```

#### 5.3.6 Ports, scheduling, calibration and failure modes

| Aspect | Specification |
|---|---|
| Inputs | Dual 1000BASE-T1 TSN ports (plane A/B); gPTP Sync/Follow_Up/Announce; CAN FD/LIN rim PDUs via `SWC-ZFL-RIM-IO`; `ECU-ZC-REF` baseline PDUs; signed route table and Qbv schedule; UDS diagnostic requests |
| Outputs | Time-aware scheduled frames, FRER R-TAG replicas/eliminated frames; SOME/IP events and OfferService/SubscribeEvent via SOME/IP-SD; `ZoneHeartbeat`; translated rim PDUs with recalculated E2E/SecOC; StbM-synchronised security events |
| Scheduling | gPTP event processing in TSN MAC interrupt context; `ZoneHeartbeat` 20 ms cyclic *(illustrative)*; route-table and allowlist check inline before forwarding; Qbv gate schedule generated from signed traffic matrix per [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |
| Calibration *(illustrative)* | `HeartbeatPeriodMs` = 20, `HeartbeatMissDebounce` = 3, `HoldoverTimeoutMs`, `FrerEliminationWindowMs`, `QbvCycleTimeUs`, `RouteTableCrcPoly`, `PolicerBucketSize` |
| Failure modes | Route-table CRC mismatch; unauthorised SOME/IP service offer; E2E/SecOC failure across S2S boundary; gPTP Announce timeout / grandmaster change; plane A or B link loss; FRER elimination gap; heartbeat loss |
| Safe state | Fail-no-forward on invalid route table; retain last-known-good table; drop unauthorised frames; zone degraded state with comfort rails off and safety island holding safe state |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U0140-87` (zone communication loss, receiver-side), `U1003-68` (route-table CRC), `U1004-68` (E2E/SecOC across translation), `U1005-87` (heartbeat loss), `U1006-1C` (gPTP sync status invalid), `U1007-87` (plane A/B link loss); DID `0xF19E` TSN sync status, `0xF19F` FRER counters, `0xF1A0` route-table CRC; RID `0x0303` FRER self-test; `0x28`/`0x85` during OTA per `REQ-ZFL-DIAG-003` |

---

## 6. Cross-SWC Interaction and Diagnostic / OTA Sequence

```mermaid
sequenceDiagram
  participant TST as "Workshop tester via ECU-NW-DIAG"
  participant DCM as "ZCU-FL Dcm"
  participant PWR as "SWC-ZFL-PWR-EFUSE"
  participant RIM as "SWC-ZFL-RIM-IO"
  participant ZGW as "SWC-ZFL-ZGW-TSN"
  participant ISL as "Safety island"
  TST->>DCM: 0x10 0x02 ProgrammingSession
  DCM->>DCM: 0x29 Authentication challenge and response
  DCM->>PWR: 0x28 disable non-safety comm and verify standstill
  DCM->>ZGW: 0x85 02 suspend DTC recording
  TST->>DCM: 0x34-0x37 signed A/B image transfer
  DCM->>ISL: Verify signature and stage inactive slot
  alt Image CRC or signature fail
    ISL->>DCM: Rollback to last-known-good slot
    DCM->>TST: Negative response 0x22 conditions not correct
  else Image valid
    DCM->>ZGW: 0x85 01 and 0x28 01 restore communication and DTC
    DCM->>TST: 0x10 0x01 and periodic reset 0x11 0x01
  end
```

*Sequence basis:* `UC-ZFL-007`, `REQ-ZFL-DIAG-003`, `REQ-ZFL-SEC-001`, `REQ-ZFL-SEC-003`.

---

## 7. Failure-Mode, Safe-State and Calibration Backlog

| Hazard / fault | Detection mechanism | FTTI *(illustrative)* | Safe state | DTC / Dem DFC |
|---|---|---|---|---|
| Corrupted E2E/SecOC PDU on FL wheel speed | E2E Transformer CRC/counter/DataID + SecOC MAC | <= 20 ms | Safe-default substitution; inhibit fusion forwarding | `U1002-68` *(illustrative)* |
| LIN cluster bus-off or slave no-response | LinSM + 3-frame debounce *(illustrative)* | <= 60 ms *(illustrative)* | Safe-default actuator state; cluster isolated | `U1001-87` *(illustrative)* |
| eFuse channel short circuit / overcurrent | Smart switch current sense and latch | Calibrated trip *(illustrative)* | Channel latched off; safety rail retained | `B11E0-13` *(illustrative)* |
| Dual-inverted safety-state mismatch | Safety island hardware comparison | <= 20 ms | Zone degraded; comfort rails off | Safety-island DFC *(illustrative)* |
| gPTP Grandmaster loss | Announce timeout + holdover timer | Holdover *(illustrative)* | Time marked untrusted; fusion inhibited | `U1006-1C` *(illustrative)* |
| Route-table CRC mismatch or unlisted service | Static CRC + allowlist before forwarding | Immediate | Fail-no-forward; last-known-good table | `U1003-68` / security event *(illustrative)* |
| Loss of `ZCU-FL` supply | Safety island independent supply / other ZCU heartbeat | 3-miss / 60 ms *(illustrative)* | Local G1/G4 paths unaffected; other zones degraded | `U0140-87` receiver-side *(illustrative)* |

**Open calibration ledger:** LIN schedule-table timing per variant; eFuse trip curves and inrush sequencing; Qbv gate-cycle and guard-band tuning; FRER elimination window; gPTP holdover budget; heartbeat debounce and wake-latency targets; thermal derate thresholds; quiescent-current allocation; ASIL decomposition independence evidence; FFI partition proof; HARA/TARA sign-off; DoIP/TLS policy enablement; ISO 16750 / LV 124 / UN R10 qualification plan. All remain *(assumption)* / *(illustrative)* pending bench, HIL and vehicle measurement.

---

## Reality Cross-Check

- The four-zone plus three-HPC topology and the `ZCU-FL` canonical entry are a **derived engineering reference architecture**, not a bill of materials of one production vehicle; variant subsets are selected from the 153-ID [canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and `DOM-SDV-003`.
- **Standard-defined facts verified against primary sources:** AUTOSAR CP R24-11 places signal-to-service translation in an Application SWC (Translation Software Component) above the RTE and requires recalculation of E2E CRC/MAC and SecOC/TLS MAC when the payload byte layout changes (`safeTranslation`, `secureTranslation`); E2E Transformer is invoked by RTE and its return codes must be evaluated by the receiving SWC; IEEE 802.1AS-2025 defines gPTP timing and best timeTransmitter selection with sub-microsecond accuracy cited by IEEE SA; IEEE 802.1DG-2025 defines the automotive TSN profile; LIN 2.2A / ISO 17987 specifies single-master schedule-table communication at 1-20 kbit/s, <= 16 nodes, 40 m bus length and wake-up/Go-to-Sleep; ISO 26262-3/-4 define HARA, safety goals, TSR and technical safety concept; ISO 16750-2:2023 defines 12 V electrical loads; UN R10 governs EMC.
- **Contradiction resolved:** `ZCU-FL` is simultaneously a gateway and a regional I/O/power controller, but ASIL-D safety is **not** delegated to its Ethernet/LIN rim path. G1/G4 local safety paths stay independent, matching `REQ-NW-SF-001` and `REQ-ZFL-SF-001`; the safety island supervises the zone without being the sole actuator loop.
- **Contradiction resolved:** `ECU-ZC-REF` appears in the catalogue with host `ZCU-FL`; it is treated as a software baseline composition on the same hardware, not a second physical controller *(assumption)*, so it inherits `ZCU-FL` partition boundaries and degraded-zone safe state.
- **Contradiction resolved:** SOME/IP-SD and DDS are distinct middleware bindings; `ZCU-FL` performs allowlisted SOME/IP/S2S gateway functions and does not assume a single unified service-discovery protocol. DoIP base transport provides neither authentication nor encryption by itself; `0x29` Authentication and optional TLS on port 3496 are explicit engineering decisions in `REQ-ZFL-SEC-003`/`REQ-ZFL-CFG-004`.
- No ASIL rating, FTTI, bus load, latency, current, power, memory or threshold in this dossier is a certified OEM value; all unsourced numbers are marked *(illustrative)* or *(assumption)* and require HARA, TARA, timing, traffic-matrix, thermal and hardware-qualification verification on the selected silicon and variant.

## References

1. AUTOSAR — R24-11 CP Layered Software Architecture (Signal-Service-Translation) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
2. AUTOSAR — R24-11 CP System Template §6.16 (Signal/Service Translation, `safeTranslation`, `secureTranslation`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf> — accessed 2026-12-26.
3. AUTOSAR — R24-11 CP SWS E2E Transformer — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf> — accessed 2026-12-26.
4. AUTOSAR — R24-11 CP SWS Secure Onboard Communication — <https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf> — accessed 2026-12-26.
5. AUTOSAR — R24-11 CP SWS Diagnostic Communication Manager (UDS `0x29` / `0x27`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
6. AUTOSAR — R24-11 FO SOME/IP Protocol and SOME/IP-SD — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf> ; <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf> — accessed 2026-12-26.
7. IEEE SA — IEEE 802.1AS-2025, Timing and Synchronization for Time-Sensitive Applications — <https://standards.ieee.org/ieee/802.1AS/11968/> — accessed 2026-12-26.
8. IEEE SA — IEEE 802.1DG-2025, TSN Profile for Automotive In-Vehicle Ethernet Communications — <https://standards.ieee.org/ieee/802.1DG/7480/> — accessed 2026-12-26.
9. IEEE 802.1 TSN Task Group — base standards incl. 802.1Qbv, 802.1Qci, 802.1CB and sub-microsecond timing note — <https://1.ieee802.org/tsn/> ; <https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications/> — accessed 2026-12-26.
10. LIN / ISO 17987 standards overview (LIN 2.2A, 1-20 kbit/s, transport and network layer services) — <https://www.lin-cia.org/standards> ; <https://webstore.ansi.org/preview-pages/ISO/preview_ISO+17987-2-2016.pdf> — accessed 2026-12-26.
11. ISO — ISO 26262-3:2018 Concept phase and ISO 26262-4:2018 Product development at the system level — <https://www.iso.org/standard/68385.html> ; <https://www.iso.org/standard/68386.html> — accessed 2026-12-26.
12. ISO — ISO 14229-1:2020 UDS and ISO 13400-2:2025 DoIP — <https://www.iso.org/standard/72439.html?browse=tc> ; <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
13. ISO — ISO/SAE 21434:2021 Road vehicle cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
14. ISO — ISO 16750-1:2023 General and ISO 16750-2:2023 Electrical loads — <https://www.iso.org/standard/77578.html> ; <https://www.iso.org/standard/76119.html> — accessed 2026-12-26.
15. EUR-Lex — UN Regulation No. 10 electromagnetic compatibility (2026/2583) — <https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583> — accessed 2026-12-26.
