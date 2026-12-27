# SWC-ZFR-ZGW-TSN

**Parent ECU:** `ZCU-FR`  
> Canonical package generated from 01d dossier. Source of truth: [zcu-fr.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-fr.md).

### 6.3 `SWC-ZFR-ZGW-TSN` — Zone Gateway, Dual-Domain gPTP Client & S2S Translation

**Allocation & partition:** AUTOSAR CP ASIL-D gateway partition with QM firewall and safety-island heartbeat monitor · **ASIL / SEC** *(illustrative)*: ASIL-D / SEC · **Primary requirements:** `REQ-ZFR-FR-004`, `REQ-ZFR-PERF-001`, `REQ-ZFR-PERF-003`, `REQ-ZFR-SF-004`, `REQ-ZFR-IF-003` · **Domain SWC ancestors:** `SWC-NW-S2S-TRANS`, `SWC-NW-ROUTE-MATRIX`, `SWC-ZC-HB-SUP`

Implements CRC-protected static route-table forwarding, FRER duplicate elimination, CP-to-AP Translation SWC with `safeTranslation`/`secureTranslation`, dual-domain gPTP client quality supervision (primary `ECU-NW-TSYNC` GM plus secondary domain, IWF quality and time-integrity skew rejection per IEEE 802.1ASdm-2024 / 802.1AS-2025), and `ZoneHeartbeat` emission with 3-miss / 60 ms debounce *(illustrative)*.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    RIM["Zone state from RIM-IO and THERM-PWR"]
    TSNA["TSN plane A frames and primary gPTP domain"]
    TSNB["TSN plane B frames and secondary domain"]
    SD["SOME/IP-SD offers and subscriptions"]
    CFG["Signed traffic matrix and route table"]
  end
  subgraph SWC["SWC-ZFR-ZGW-TSN CP ASIL-D gateway partition"]
    TC["Dual-domain time-integrity check"]
    STB["StbM and gPTP client"]
    RT["CRC static route table"]
    FRER["FRER replica elimination"]
    TRANS["Translation SWC S2S"]
    HBS["Heartbeat supervisor"]
    FW["Allowlist firewall"]
  end
  subgraph OUT["Downstream ports"]
    ETH["TSN plane A/B forwarding"]
    SERV["SOME/IP zone state and S2S events"]
    HB["ZoneHeartbeat to HPC-CENTRAL"]
    SYNC["StbM and sync-status to rim"]
    SEC["IDS security events"]
  end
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

*Diagram basis:* `REQ-ZFR-FR-004`, `REQ-ZFR-PERF-001`, `REQ-ZFR-IF-003` and dual-domain gPTP production pattern in [D7 web-evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.5.

#### 6.3.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive incoming TSN frame, gPTP Announce or S2S event"] --> N1{Route-table CRC and service-ID allowlist OK}
  N1 -->|No| SAFE["Fail-safe: Fail-no-forward, mark timebase untrusted and select valid secondary domain"]
  N1 -->|Yes| N2{E2E/SecOC and time-integrity skew within threshold}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Selected gPTP domain trusted and FRER sequence valid}
  N3 -->|No| HOLD["Hold last safe state; inhibit unsafe forwarding and unsynchronised fusion updates"]
  N3 -->|Yes| ACT["Execute bounded-latency S2S event or A/B plane forwarding"]
  SAFE --> DEM["Report Dem DFC `U1003-68` / `U1006-1C` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Route CRC mismatch or unlisted service causes fail-no-forward with last-known-good table; high time-integrity skew rejects the affected time domain and disables fusion timestamps until a trusted domain is restored (`REQ-ZFR-FR-004`, `REQ-ZFR-PERF-001`).

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant GM1 as "ECU-NW-TSYNC primary GM"
  participant GM2 as "Secondary gPTP domain HPC"
  participant ZGW as "SWC-ZFR-ZGW-TSN"
  participant SW as "ECU-NW-SW TSN switch"
  participant CGW as "HPC-CENTRAL ECU-NW-CGW"
  participant IDS as "IDS mirror"
  GM1->ZGW: Primary domain Sync Follow_Up Announce
  GM2->ZGW: Secondary domain Announce and drift TLV
  ZGW->>ZGW: IWF quality check and time-integrity skew comparison
  ZGW->SW: 802.1Qbv protected window and FRER R-TAG
  ZGW->CGW: SOME/IP zone state with safeTranslation and secureTranslation
  ZGW->CGW: ZoneHeartbeat every 20 ms
  alt Primary GM loss or high skew
  ZGW->SW: Select secondary domain and mark primary untrusted
  ZGW->IDS: StbM-timestamped sync-anomaly security event
  else Both domains valid
  ZGW->CGW: Publish trusted StbM status
  end
```

*Sequence basis:* `UC-ZFR-005`, `UC-ZFR-006`, `REQ-ZFR-PERF-001`.

#### 6.3.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> SYNC: Signed route table loaded and gPTP client started
  SYNC --> ACTIVE: Trusted primary or secondary time domain and heartbeat active
  ACTIVE --> HOLDOVER: Announce timeout on both domains
  ACTIVE --> DEGRADED: Plane A loss or FRER elimination gap
  HOLDOVER --> ACTIVE: Valid domain restored and skew within threshold
  DEGRADED --> ACTIVE: Plane B forwarding confirmed
  ACTIVE --> SAFE_DEFAULT: Route CRC mismatch or unlisted service
  SAFE_DEFAULT --> ACTIVE: Last-known-good table verified and clear
```

| Aspect | Specification |
|---|---|
| Inputs | Dual TSN plane A/B frames, primary and secondary 802.1AS Announce/Sync/Follow_Up with drift TLV, SOME/IP-SD offers, signed route table and Qbv/Qci/FRER configuration |
| Outputs | A/B plane forwarding, SOME/IP zone events via Translation SWC, `ZoneHeartbeat`, `StbM` and sync-status flag, IDS security events, Dem events |
| Scheduling / WCET | 10 ms heartbeat runnable and event-driven forwarding on TSN hardware schedule; gPTP event messages timestamped at PHY/MAC; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `HeartbeatPeriodMs` = 20, `HeartbeatMissThreshold` = 3, `TimeSkewRejectNs` *(illustrative; to be measured on target)*, `QbvGateCycleMs` <= 1, `FrerEliminationWindowUs` |
| Failure modes | Route-table CRC mismatch, FRER elimination gap, plane A/B link loss, dual-domain gPTP skew, GNSS spoof propagated from primary GM, unauthorised SOME/IP service offer |
| Safe state | Fail-no-forward, mark time untrusted, inhibit fusion timestamp use and select trusted secondary time domain; local `ECU-CH-EPS` path unaffected |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U1003-68` (route CRC), `U1006-1C` (sync status), `U1007-68` (FRER gap); `0x22` DID `0xF19C` dual-domain sync status, `0x2F` gated by `0x29` Authentication, `0x31` RID TSN loopback *(illustrative)* |

---

## 7. Cross-SWC Interaction, Diagnostics and Safe-State Ledger

```mermaid
sequenceDiagram
  participant TST as "Workshop tester via ECU-NW-DIAG"
  participant DCM as "ZCU-FR Dcm"
  participant PWR as "SWC-ZFR-THERM-PWR"
  participant RIM as "SWC-ZFR-RIM-IO"
  participant ZGW as "SWC-ZFR-ZGW-TSN"
  participant ISL as "Safety island"
  TST->>DCM: 0x10 0x02 ProgrammingSession
  DCM->>DCM: 0x29 Authentication challenge and response
  DCM->>PWR: 0x28 disable non-safety comm and verify standstill
  DCM->>ZGW: 0x85 02 suspend DTC recording
  TST->>DCM: 0x34-0x37 signed A/B image transfer
  DCM->>ISL: Verify HSM signature and stage inactive slot
  alt Image CRC or signature fail
    ISL->>DCM: Rollback to last-known-good slot
    DCM->>TST: Negative response 0x22 conditions not correct
  else Image valid
    DCM->>ZGW: 0x85 01 and 0x28 01 restore communication and DTC
    DCM->>TST: 0x10 0x01 and periodic reset 0x11 0x01
  end
```

*Sequence basis:* `UC-ZFR-007`, `REQ-ZFR-DIAG-003`, `REQ-ZFR-SEC-001`, `REQ-ZFR-SEC-003` and UN R156 01 series RXSWIN governance.

| Hazard / fault | Detection mechanism | FTTI *(illustrative)* | Safe state | DTC / Dem DFC |
|---|---|---|---|---|
| Corrupted E2E/SecOC PDU on FR radar/camera or steering-column switch | E2E Transformer CRC/counter/DataID + SecOC MAC | <= 20 ms | Safe-default substitution; inhibit fusion forwarding and non-safety rim actuation | `U1002-68` *(illustrative)* |
| LIN cluster bus-off or slave no-response | LinSM + 3-frame debounce *(illustrative)* | <= 60 ms | Safe-default actuator state; cluster isolated | `U1001-87` *(illustrative)* |
| Heat-pump or coolant eFuse overcurrent / short circuit | Smart switch current sense and latch | Calibrated trip *(illustrative)* | Consumer channel latched off; safety rail retained | `B11E0-13` *(illustrative)* |
| Steering-column switch stuck or PSI5 plausibility fault | Dual-channel cross-check on safety island | <= 20 ms | Status marked invalid; `ECU-CH-EPS` on `SAFETY-ISLAND` holds independent steering state | `B10A2-2F` *(illustrative)* |
| Dual-inverted safety-state mismatch | Safety island hardware comparison | <= 20 ms | Zone degraded; FR comfort and heat-pump rails off | Safety-island DFC *(illustrative)* |
| Primary GM loss or dual-domain gPTP skew | IWF quality check, drift TLV and time-integrity skew threshold *(illustrative)* | Holdover + measured recovery | Reject high-skew domain; select secondary domain; fusion guarded | `U1006-1C` *(illustrative)* |
| Route-table CRC mismatch or unlisted service | Static CRC + allowlist before forwarding | Immediate | Fail-no-forward; last-known-good table | `U1003-68` / security event *(illustrative)* |
| Loss of `ZCU-FR` supply | Safety island independent supply / other ZCU heartbeat | 3-miss / 60 ms *(illustrative)* | FR comfort off; `ECU-CH-EPS` on `SAFETY-ISLAND`, brake and HV paths unaffected | `U0140-87` receiver-side *(illustrative)* |

**Open calibration ledger:** LIN schedule-table timing per variant; `ZONE-FR-LOAD`/`ZONE-FR-PWR` eFuse trip curves and heat-pump inrush sequencing; coolant-pump and compressor derate setpoints shared with `ECU-EN-TSUP`; Qbv gate-cycle and guard-band tuning from measured burst profiles; FRER elimination window; dual-domain gPTP holdover, IWF skew threshold and measured end-station recovery; heartbeat debounce and wake-latency targets; PSI5/LIN steering-column plausibility thresholds; thermal derate thresholds; quiescent-current allocation; ASIL decomposition and FFI evidence; HARA/TARA sign-off; optional DoIP TLS 3496 enablement; ISO 16750 / LV 124 / UN R10 qualification plan. All remain *(assumption)* / *(illustrative)* pending bench, HIL and vehicle measurement.

---

## Reality Cross-Check

- The four-zone plus three-HPC topology and `ZCU-FR` canonical entry are a **derived engineering reference architecture**, not a bill of materials of one production vehicle; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.2 assigns front-right I/O, heat pump, coolant and front radar/camera rim to `ZCU-FR`, while steering actuation is explicitly assigned to `ECU-CH-EPS` on `SAFETY-ISLAND`.
- **Standard-defined facts verified against primary sources:** IEEE 802.1ASdm-2024 specifies dual gPTP domains, hot standby, interworking function and drift-tracking TLV for 1 us accuracy over 100 hops, consolidated into IEEE 802.1AS-2025; IEEE 802.1DG-2025 (approved 2025-05-28, published 2025-06-06) defines the selected automotive TSN feature set; AUTOSAR CP R24-11 places S2S in a Translation SWC above the RTE with `safeTranslation`/`secureTranslation`; LIN 2.2A / ISO 17987 specifies single-master schedule tables at 1-20 kbit/s, <= 16 nodes; UN R156 01 series (in force 2026-06-04) governs SUMS and RXSWIN; ISO 14229-1:2026 distinguishes `0x27` SecurityAccess from `0x29` Authentication.
- **Contradiction resolved:** `ZCU-FR` aggregates FR radar/camera rim and steering-column switches, but steering torque control is never delegated to its Ethernet/LIN rim path. `ECU-CH-EPS` on `SAFETY-ISLAND` owns steering with independent supply and clock, matching `REQ-ZFR-SF-001` and the placement matrix.
- **Contradiction resolved:** `ECU-NW-TSYNC` single-GM + BMCA-only failover is upgraded to dual-domain hot standby plus IWF and time-integrity skew rejection, reflecting production 2026 gPTP deployments, while retaining holdover for both domains.
- **Production-reality calibration:** Aptiv zone-controller portfolio documents up to 20 CAN / 28 LIN channels, 2.5 Gbit/s Ethernet and smart fusing; field reports show 802.1Qbv schedules and gPTP recovery (180 ms measured versus 50 ms assumed) can overrun, so dual-plane TSN and 10GBASE-T1 remain premium/ADS variant selections rather than volume defaults.
- No ASIL rating, FTTI, bus load, latency, current, power, memory or threshold in this dossier is a certified OEM value; all unsourced numbers are marked *(illustrative)* or *(assumption)* and require HARA, TARA, timing, traffic-matrix, thermal and hardware-qualification verification on the selected silicon and variant.

- **Vehicle-level failure-point handoff (`VLP-002`, `VLP-006`, `VLP-027` (P0-1 / P1-1)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), frozen-heartbeat / wrong-image detection and actuator-side cross-monitoring on `ECU-SY-SAFE` silence remain to be proven; steering torque authority stays exclusively on `ECU-CH-EPS` on `SAFETY-ISLAND` *(residual vehicle-level proof item)*.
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
21. LIN / ISO 17987 standards overview (LIN 2.2A, 1-20 kbit/s, <= 16 nodes, transport and network layer) — <https://www.lin-cia.org/standards> — accessed 2026-12-26.
22. Aptiv Zone Controllers portfolio (regional I/O, smart fusing, 2.5 Gbit/s Ethernet, ASIL-D) — <https://www.aptiv.com/en/solutions/advanced-compute/zone-controllers> — accessed 2026-12-26.
23. TU/e automotive gPTP ±500 ns target and < ±100 ns 3-hop measurement — <https://pure.tue.nl/ws/files/88856819/MSc_Thesis_Pablo_Martin_Guijo_public.pdf> — accessed 2026-12-26.
24. Secondary field report on zonal TSN deployment and gPTP recovery — <https://promwad.com/news/automotive-ethernet-backbones-what-changes-when-zonal-architectures-move-from-concept-to-production> — accessed 2026-12-26.
