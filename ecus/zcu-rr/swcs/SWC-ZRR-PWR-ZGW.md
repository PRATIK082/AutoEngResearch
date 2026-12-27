# SWC-ZRR-PWR-ZGW

**Parent ECU:** `ZCU-RR`  
> Canonical package generated from 01d dossier. Source of truth: [zcu-rr.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-rr.md).

### 6.3 `SWC-ZRR-PWR-ZGW` — eFuse Power/Sleep, Dual-Domain gPTP Client & Zone Gateway

**Allocation & partition:** AUTOSAR CP ASIL-D gateway/power partition with QM firewall and safety-island heartbeat monitor · **ASIL / SEC** *(illustrative)*: ASIL-D / SEC · **Primary requirements:** `REQ-ZRR-FR-004`, `REQ-ZRR-PERF-001`, `REQ-ZRR-PERF-003`, `REQ-ZRR-ENV-002`, `REQ-ZRR-IF-003` · **Domain SWC ancestors:** `SWC-ZC-PWR-EFUSE`, `SWC-NW-S2S-TRANS`, `SWC-NW-ROUTE-MATRIX`, `SWC-ZC-HB-SUP`

Sequences `ZONE-RR-LOAD`/`ZONE-RR-PWR` eFuse rails and sleep/wake, implements CRC-protected static route-table forwarding, FRER duplicate elimination, CP-to-AP Translation SWC with `safeTranslation`/`secureTranslation`, dual-domain gPTP client quality supervision (IEEE 802.1ASdm-2024 / 802.1AS-2025), and `ZoneHeartbeat` emission with 3-miss / 60 ms debounce *(illustrative)*.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    RIM["Zone state from RIM-IO and CCM-HVIL"]
    WAKE["Authenticated wake source"]
    EFB["eFuse current and temperature feedback"]
    TSNA["TSN plane A and primary gPTP domain"]
    TSNB["TSN plane B and secondary domain"]
    SD["SOME/IP-SD offers"]
    CFG["Signed traffic matrix and route table"]
  end
  subgraph SWC["SWC-ZRR-PWR-ZGW CP ASIL-D gateway partition"]
    SEQ["Rail and sleep sequencer"]
    CUR["eFuse current supervisor"]
    TC["Dual-domain time-integrity check"]
    STB["StbM and gPTP client"]
    RT["CRC static route table"]
    FRER["FRER replica elimination"]
    TRANS["Translation SWC S2S"]
    HBS["Heartbeat supervisor"]
    FW["Allowlist firewall"]
  end
  subgraph OUT["Downstream ports"]
    RAIL["ZONE-RR-LOAD and ZONE-RR-PWR rails"]
    ETH["TSN plane A/B forwarding"]
    SERV["SOME/IP zone events and S2S"]
    HB["ZoneHeartbeat"]
    SYNC["StbM and sync-status"]
    SEC["IDS security events"]
  end
  WAKE --> SEQ
  EFB --> CUR
  SEQ -->|"Consumer rails"| RAIL
  CUR -->|"Trip signal"| SEQ
  TSNA --> STB
  TSNB --> TC
  TC -->|"Valid domain"| STB
  TC -->|"High skew"| SEC
  CFG --> RT
  SD -->|"Offer check"| FW
  TSNA --> FRER
  TSNB --> FRER
  FRER --> RT
  RT --> FW
  FW --> TRANS
  FW -->|Denied| SEC
  RIM --> TRANS
  STB --> TRANS
  TRANS --> SERV
  TRANS --> ETH
  HBS -->|"20 ms period"| HB
  STB --> SYNC
```

*Diagram basis:* `REQ-ZRR-FR-004`, `REQ-ZRR-PERF-001`, `REQ-ZRR-ENV-002`, `REQ-ZRR-IF-003`.

#### 6.3.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive TSN frame, gPTP Announce, S2S event or eFuse sample"] --> N1{Route-table CRC and service-ID allowlist OK}
  N1 -->|No| SAFE["Fail-safe: Fail-no-forward, latch tripped rail off and select valid secondary domain"]
  N1 -->|Yes| N2{E2E/SecOC, current limit and time-integrity skew OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Selected gPTP domain trusted and FRER sequence valid}
  N3 -->|No| HOLD["Hold last safe state; inhibit unsafe forwarding, tripped consumer rail and unsynchronised fusion"]
  N3 -->|Yes| ACT["Execute bounded-latency S2S event, A/B forwarding or rail enable"]
  SAFE --> DEM["Report Dem DFC `U1003-68` / `B11E0-13` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Route CRC mismatch or unlisted service causes fail-no-forward with last-known-good table; eFuse trips isolate only consumer rails while the safety-island and HVIL gate supply remain active.

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant GM1 as "ECU-NW-TSYNC primary GM"
  participant GM2 as "Secondary gPTP domain HPC"
  participant ZGW as "SWC-ZRR-PWR-ZGW"
  participant SW as "ECU-NW-SW TSN switch"
  participant CGW as "HPC-CENTRAL ECU-NW-CGW"
  participant EFU as "Smart power switches"
  participant IDS as "IDS mirror"
  GM1->ZGW: Primary domain Sync Follow_Up Announce
  GM2->ZGW: Secondary domain Announce and drift TLV
  ZGW->>ZGW: IWF quality check and skew comparison
  ZGW->EFU: Stage ZONE-RR-LOAD then ZONE-RR-PWR enable
  ZGW->SW: 802.1Qbv protected window and FRER R-TAG
  ZGW->CGW: SOME/IP zone state with safeTranslation and secureTranslation
  ZGW->CGW: ZoneHeartbeat every 20 ms
  alt Primary GM loss or eFuse trip
  ZGW->SW: Select secondary domain or latch tripped rail off
  ZGW->IDS: StbM-timestamped sync or power anomaly event
  else Domains and rails healthy
  ZGW->CGW: Publish trusted StbM and eFuse status
  end
```

*Sequence basis:* `UC-ZRR-005`, `UC-ZRR-006`, `UC-ZRR-008`.

#### 6.3.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> SYNC: Signed route table loaded and gPTP client started
  SYNC --> ACTIVE: Trusted time domain, rails and heartbeat active
  ACTIVE --> HOLDOVER: Announce timeout on both domains
  ACTIVE --> DEGRADED: Plane A loss, FRER gap or eFuse trip
  HOLDOVER --> ACTIVE: Valid domain restored and skew within threshold
  DEGRADED --> ACTIVE: Plane B forwarding and fault cleared
  ACTIVE --> SLEEP: Sleep timer expiry and A2B power-down
  SLEEP --> INIT: Authenticated wake or TC10 wake
```

| Aspect | Specification |
|---|---|
| Inputs | Zone state from RIM-IO and CCM-HVIL; authenticated wake source; eFuse ADC feedback; dual TSN plane A/B frames; primary and secondary 802.1AS messages with drift TLV; SOME/IP-SD offers; signed route table |
| Outputs | `ZONE-RR-LOAD`/`ZONE-RR-PWR` switched rails; A/B plane forwarding; SOME/IP zone events via Translation SWC; `ZoneHeartbeat`; `StbM` sync status; IDS events; Dem events |
| Scheduling / WCET | 10 ms heartbeat and 5 ms current-sense runnables *(illustrative)*; event-driven TSN forwarding and hardware eFuse comparator; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `HeartbeatPeriodMs` = 20, `HeartbeatMissThreshold` = 3, `OvercurrentTripUs`, `TimeSkewRejectNs`, `QbvGateCycleMs` <= 1, `FrerEliminationWindowUs` *(all illustrative)* |
| Failure modes | Route-table CRC mismatch, FRER elimination gap, plane A/B link loss, dual-domain gPTP skew, eFuse short circuit, unauthorised service offer |
| Safe state | Fail-no-forward, mark time untrusted, latch affected consumer rail off and retain safety-island/HVIL supply |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U1003-68`, `U1006-1C`, `U1007-68`, `B11E0-13`; `0x22` DID `0xF19C`, `0x2E` gated by `0x29` Authentication, `0x31` RID TSN and eFuse self-test *(illustrative)* |

---

## 7. Cross-SWC Interaction, Diagnostics and Safe-State Ledger

```mermaid
sequenceDiagram
  participant TST as "Workshop tester via ECU-NW-DIAG"
  participant DCM as "ZCU-RR Dcm"
  participant CCM as "SWC-ZRR-CCM-HVIL"
  participant HVJB as "ECU-PT-HV-JB"
  participant ZGW as "SWC-ZRR-PWR-ZGW"
  participant ISL as "Safety island"
  TST->>DCM: 0x10 0x02 ProgrammingSession
  DCM->>DCM: 0x29 Authentication challenge and response
  DCM->>ZGW: 0x28 disable non-safety comm and verify standstill
  DCM->>CCM: 0x85 02 suspend DTC recording and force HVIL open
  CCM->>HVJB: Hardware HVIL gate open, contactors inhibited
  TST->>DCM: 0x34-0x37 signed A/B image transfer
  DCM->>ISL: Verify HSM signature and stage inactive slot
  alt Image CRC or signature fail
    ISL->>DCM: Rollback to last-known-good slot and keep HVIL open
    DCM->>TST: Negative response 0x22 conditions not correct
  else Image valid
    DCM->>CCM: Re-evaluate HVIL continuity after reset
    DCM->>ZGW: 0x85 01 and 0x28 01 restore communication and DTC
    DCM->>TST: 0x10 0x01 and periodic reset 0x11 0x01
  end
```

*Sequence basis:* `UC-ZRR-007`, `REQ-ZRR-DIAG-003`, `REQ-ZRR-SEC-001`, `REQ-ZRR-SEC-003` and UN R156 01 series RXSWIN governance.

| Hazard / fault | Detection mechanism | FTTI *(illustrative)* | Safe state | DTC / Dem DFC |
|---|---|---|---|---|
| Corrupted E2E/SecOC PDU on RR wheel-speed or TPMS/ARS/CAMB | E2E Transformer CRC/counter/DataID + SecOC MAC | <= 20 ms | Safe-default substitution; inhibit fusion forwarding | `U1002-68` *(illustrative)* |
| HVIL line cut, port-lock stuck or CCM/IBS message loss | Independent dual-channel hardware comparator + E2E/SecOC | Hardware trip | HVIL gate open; `ECU-PT-HV-JB` contactors remain open | `B12C1-13` *(illustrative)* |
| Tailgate anti-pinch or LIN slave no-response | Anti-pinch current model + LinSM 3-frame debounce | <= 60 ms | Tailgate halted or reversed; cluster isolated; A2B muted | `B20C1-2F` / `U1001-87` *(illustrative)* |
| eFuse overcurrent / short circuit | Smart switch current sense and latch | Calibrated trip *(illustrative)* | Consumer channel latched off; safety and HVIL rails retained | `B11E0-13` *(illustrative)* |
| Dual-inverted safety-state mismatch or comparator disagreement | Safety island hardware comparison | <= 20 ms | Zone degraded; RR comfort off; HVIL gate open | Safety-island DFC *(illustrative)* |
| Primary GM loss or dual-domain gPTP skew | IWF quality check and time-integrity skew threshold | Holdover + measured recovery | Reject high-skew domain; select secondary domain | `U1006-1C` *(illustrative)* |
| Route-table CRC mismatch or unlisted service | Static CRC + allowlist before forwarding | Immediate | Fail-no-forward; last-known-good table | `U1003-68` / security event *(illustrative)* |
| Loss of `ZCU-RR` supply | Safety island independent supply / paired `ZCU-RL` heartbeat; default-open HVIL | 3-miss / 60 ms *(illustrative)* | RR comfort off; contactors open; brake/steer/HV local paths unaffected | `U0140-87` receiver-side *(illustrative)* |

**Open calibration ledger:** LIN schedule-table timing per variant; `ZONE-RR-LOAD`/`ZONE-RR-PWR` eFuse trip curves and A2B amplifier power-up sequencing; HVIL comparator thresholds, CP/PP tolerance and port-lock/temperature limits shared with `ECU-EN-CCM` and `ECU-PT-HV-JB`; IBS undervoltage wake threshold; tailgate anti-pinch force curve; Qbv gate-cycle and guard-band tuning from measured burst profiles; FRER elimination window; dual-domain gPTP holdover, IWF skew threshold and measured recovery; thermal derate thresholds; quiescent-current allocation; ASIL decomposition, HVIL independence and FFI evidence; HARA/TARA sign-off; optional DoIP TLS 3496 enablement; ISO 16750 / LV 124 / UN R10 qualification plan. All remain *(assumption)* / *(illustrative)* pending bench, HIL and vehicle measurement.

---

## Reality Cross-Check

- The four-zone plus three-HPC topology and `ZCU-RR` canonical entry are a **derived engineering reference architecture**, not a bill of materials of one production vehicle; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.4 assigns rear-right I/O, charge port, IBS, amplifier and tailgate to `ZCU-RR`, with R7 hardwired port lock and HVIL gate to `ECU-PT-HV-JB`.
- **Standard-defined facts verified against primary sources:** ISO 15118-20:2022 + Amd 1:2026 defines EVCC/SECC charging communication, terminated at `ECU-EN-ISO15118` on `HPC-CENTRAL` rather than on the zone gateway; AUTOSAR CP R24-11 Translation SWC recalculates CRC/MAC for changed payload layout (`safeTranslation`, `secureTranslation`); IEEE 802.1ASdm-2024 / 802.1AS-2025 define dual-domain hot standby, IWF and drift-tracking TLV; IEEE 802.1DG-2025 defines the automotive TSN profile; UN R156 01 series (in force 2026-06-04) governs SUMS/RXSWIN; ISO 14229-1:2026 distinguishes `0x27` and `0x29`.
- **Contradiction resolved:** `ZCU-RR` hosts the charge-port gateway but never closes HV contactors in software. The hardwired dual-channel HVIL gate is default-open and forces `ECU-PT-HV-JB` contactors open on line cut or loss of supply, matching matrix R7 and `REQ-ZRR-SF-001`.
- **Contradiction resolved:** A2B audio is a QM media trunk sharing the physical ZCU; it is partitioned from ASIL-D rim and HVIL paths by FFI firewall, core pinning and audio mute on safety fault.
- **Production-reality calibration:** Aptiv zone-controller portfolio confirms high-channel rim consolidation and smart fusing; 802.1Qbv schedules built from synthetic traffic and measured gPTP recovery (180 ms vs 50 ms assumed) can overrun, so dual-plane TSN remains a premium/ADS variant selection.
- No ASIL rating, FTTI, bus load, latency, current, power, memory or threshold in this dossier is a certified OEM value; all unsourced numbers are marked *(illustrative)* or *(assumption)* and require HARA, TARA, timing, traffic-matrix, thermal and hardware-qualification verification on the selected silicon and variant.

## References

1. AUTOSAR — R24-11 CP Layered Software Architecture (Translation Software Component, `safeTranslation`/`secureTranslation`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
2. AUTOSAR — R24-11 CP System Template §6.16 (Signal/Service Translation) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf> — accessed 2026-12-26.
3. AUTOSAR — R24-11 CP SWS E2E Transformer and E2E Library — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf> ; <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf> — accessed 2026-12-26.
4. AUTOSAR — R24-11 FO SecOC, SOME/IP and SOME/IP-SD — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf> ; <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf> ; <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf> — accessed 2026-12-26.
5. AUTOSAR — R24-11 CP SWS Diagnostic Communication Manager (`0x27` SecurityAccess, `0x29` Authentication) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
6. IEEE SA — IEEE Std 802.1ASdm-2024 (Hot Standby and Clock Drift Error Reduction) — <https://ieeexplore.ieee.org/document/10707145> ; <https://1.ieee802.org/tsn/802-1asdm> — accessed 2026-12-26.
7. IEEE SA — IEEE Std 802.1AS-2025 (gPTP, time-transmitter selection and phase/frequency discontinuity indication) — <https://standards.ieee.org/standard/802_1AS-2025.html> ; <https://ieeexplore.ieee.org/document/11302966/amendments> — accessed 2026-12-26.
8. IEEE SA — IEEE Std 802.1DG-2025 (TSN Profile for Automotive In-Vehicle Ethernet Communications) — <https://standards.ieee.org/ieee/802.1DG/7480/> ; <https://1.ieee802.org/publication-ieee-802-1dg-2025/> — accessed 2026-12-26.
9. IEEE 802.1 TSN Task Group — 802.1Qbv, 802.1Qci, 802.1CB and sub-microsecond timing — <https://1.ieee802.org/tsn/> ; <https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications> — accessed 2026-12-26.
10. IEEE E&IP@ATD 2026 — Deploying gPTP in Production Autonomous Vehicles (dual gPTP domains, time-integrity skew rejection) — <https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf> — accessed 2026-12-26.
11. ISO — ISO 26262-3:2018 Concept phase and ISO 26262-4:2018 System level — <https://www.iso.org/standard/68385.html> ; <https://www.iso.org/standard/68386.html> — accessed 2026-12-26.
12. ISO — ISO 26262-9:2018 Clause 5.4.9 / Table 1 (ASIL decomposition and dependent failure analysis) — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
13. ISO — ISO 21448:2022 SOTIF — <https://www.iso.org/standard/77490.html> — accessed 2026-12-26.
14. ISO/SAE — ISO/SAE 21434:2021 Road vehicle cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
15. ISO — ISO 14229-1:2026 UDS (`0x27` SecurityAccess vs `0x29` Authentication) and ISO 13400-2:2025 DoIP (optional TLS port 3496) — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
16. UNECE — UN Regulation No. 155 CSMS [2025/5] — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
17. UNECE — UN Regulation No. 156 01 series (in force 2026-06-04), SUMS and RXSWIN — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
18. ISO — ISO 16750-1:2023 General and ISO 16750-2:2023 Electrical loads — <https://www.iso.org/standard/77578.html> ; <https://www.iso.org/standard/76119.html> — accessed 2026-12-26.
19. EUR-Lex — UN Regulation No. 10 electromagnetic compatibility (2026/2583) — <https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583> — accessed 2026-12-26.
20. D7 domain web-evidence — primary-source reality cross-check ledger — [web-evidence/07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) — accessed 2026-12-26.
21. ISO — ISO 15118-20:2022 Road vehicles — Vehicle-to-grid communication interface (EVCC/SECC) — <https://www.iso.org/standard/78176.html> — accessed 2026-12-26.
22. LIN / ISO 17987 standards overview (LIN 2.2A, 1-20 kbit/s, <= 16 nodes) — <https://www.lin-cia.org/standards> — accessed 2026-12-26.
23. Aptiv Zone Controllers portfolio (regional I/O, smart fusing, 2.5 Gbit/s Ethernet, ASIL-D) — <https://www.aptiv.com/en/solutions/advanced-compute/zone-controllers> — accessed 2026-12-26.
24. TU/e automotive gPTP ±500 ns target and < ±100 ns 3-hop measurement — <https://pure.tue.nl/ws/files/88856819/MSc_Thesis_Pablo_Martin_Guijo_public.pdf> — accessed 2026-12-26.
25. Secondary field report on zonal TSN deployment and gPTP recovery — <https://promwad.com/news/automotive-ethernet-backbones-what-changes-when-zonal-architectures-move-from-concept-to-production> — accessed 2026-12-26.
