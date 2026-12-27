# SWC-HCKP-DMS-HMI

**Parent ECU:** `HPC-COCKPIT`  
> Canonical package generated from 01d dossier. Source of truth: [hpc-cockpit.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-cockpit.md).

### 6.4 `SWC-HCKP-DMS-HMI` — Driver Monitoring, Attention Warning & DMS Partition Supervisor

**Allocation & partition:** AUTOSAR AP ASIL-B / QM-split cabin vision partition with safety-VM warning channel · **ASIL / SEC** *(illustrative)*: ASIL-B / P1 · **Primary requirements:** `REQ-HCKP-FR-003`, `REQ-HCKP-SF-003`, `REQ-HCKP-IF-004`, `REQ-HCKP-ENV-004` · **Domain SWC ancestors:** `ECU-AD-DMS`, `SWC-HPC-DMS-HMI`

Acquires GMSL2 cabin camera frames with dual-domain gPTP timestamps, detects driver presence, gaze, drowsiness and occlusion, and emits E2E/SecOC-protected ASIL-B attention warnings to `SWC-HCKP-WARN-OVERLAY` and DMS state to `HPC-ADAS`. Monitors SOTIF sensor-degradation and misleading-warning scenarios per ISO 21448:2022.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    CAM["GMSL2 cabin camera frames"]
    TIME["Dual-domain StbM and sync status"]
    VSTATE["Driving mode and speed from HPC-CENTRAL"]
    ADA["ADS state from HPC-ADAS"]
  end
  subgraph SWC["SWC-HCKP-DMS-HMI AP ASIL-B / QM DMS"]
    E2E["E2E and MACsec verify"]
    TI["Frame time-integrity check"]
    DET["Face gaze and drowsiness inference"]
    SOT["SOTIF degradation monitor"]
    ARB["Warning priority and debounce"]
    DEMR["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    WARN["Driver attention warning to safety overlay"]
    DMS["DMS state to HPC-ADAS"]
    SOTIF["Occlusion and degradation status"]
    DEM["Dem events"]
  end
  CAM --> TI
  TIME --> TI
  CAM --> E2E
  E2E --> DET
  TI -->|"Valid time"| DET
  TI -->|Skew| SOT
  DET --> ARB
  VSTATE --> ARB
  ADA --> ARB
  SOT --> ARB
  ARB --> WARN
  ARB --> DMS
  SOT --> SOTIF
  SOT --> DEMR
  DEMR --> DEM
```

*Diagram basis:* `REQ-HCKP-FR-003`, `REQ-HCKP-IF-004`, ISO 21448:2022.

#### 6.4.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive cabin camera frame or driver-state update"] --> N1{GMSL2 link E2E and MACsec integrity OK}
  N1 -->|No| SAFE["Fail-safe: Assert conservative driver-attention warning and report camera degradation"]
  N1 -->|Yes| N2{Frame time-integrity and camera calibration OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Attention, occlusion and SOTIF confidence within limits}
  N3 -->|No| HOLD["Hold last safe state; inhibit suppression of warning on occlusion or invalid timebase"]
  N3 -->|Yes| ACT["Execute DMS state and E2E-protected attention warning"]
  SAFE --> DEM["Report Dem DFC `U10C8-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Camera occlusion, link loss or invalid timebase never suppresses a driver warning; a conservative attention warning is asserted through the safety overlay and reported to `HPC-ADAS` (`REQ-HCKP-FR-003`, `REQ-HCKP-SF-003`).

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant CAM as "GMSL2 cabin camera"
  participant IWF as "Dual-domain IWF"
  participant DMS as "SWC-HCKP-DMS-HMI"
  participant WARN as "SWC-HCKP-WARN-OVERLAY"
  participant ADA as "HPC-ADAS"
  participant DEM as "Dem"
  CAM->DMS: GMSL2 cabin frame with ingress timestamp
  IWF->DMS: Trusted StbM timebase and quality
  DMS->>DMS: Gaze drowsiness and SOTIF confidence inference
  DMS->ADA: DMS state with E2E and SecOC
  alt Drowsiness occlusion or timebase invalid
  DMS->WARN: Conservative attention warning request
  DMS->DEM: Report DMS degradation DFC
  else Driver attentive
  DMS->WARN: Clear attention warning
  end
```

*Sequence basis:* `UC-HCKP-004`, `REQ-HCKP-FR-003`, ISO 21448:2022.

#### 6.4.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> CALIBRATING: GMSL2 link and camera calibration started
  CALIBRATING --> ACTIVE: Trusted timebase and driver presence confirmed
  ACTIVE --> WARNING: Drowsiness or attention threshold crossed
  WARNING --> ACTIVE: Driver attentive and warning cleared
  ACTIVE --> DEGRADED: Occlusion link loss or skew
  DEGRADED --> WARNING: Conservative warning asserted
  DEGRADED --> ACTIVE: Camera quality restored
```

| Aspect | Specification |
|---|---|
| Inputs | GMSL2 cabin camera frames with ingress timestamp; dual-domain `StbM` and IWF quality; driving mode/speed; ADS state |
| Outputs | E2E/SecOC-protected driver attention warning to `SWC-HCKP-WARN-OVERLAY`; DMS state to `HPC-ADAS`; SOTIF degradation status; Dem events |
| Scheduling / WCET | 20-50 ms DMS inference cycle *(illustrative)*; PSE51 partition with fixed NPU/CPU budget; warning arbitration synchronous |
| Calibration *(illustrative)* | `DrowsinessThreshold`, `GazeOffRoadMs`, `OcclusionTimeoutMs`, `DmsWarningDebounceMs` *(all illustrative)* |
| Failure modes | GMSL2 cabin link loss, camera occlusion, infrared illumination fault, timestamp skew, DNN confidence drop, misleading false-warning scenario |
| Safe state | Assert conservative driver-attention warning on the safety overlay and publish degraded DMS state to `HPC-ADAS` |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10C8-68` (DMS camera or inference fault), `U10C9-68` (SOTIF degradation); `0x22` DID `0xF1C6` DMS state, `0x31` RID camera self-test *(illustrative)* |

---

## 7. Cross-SWC Interaction, Diagnostics and Safe-State Ledger

```mermaid
sequenceDiagram
  participant OTA as "HPC-CENTRAL ECU-SY-OTA"
  participant DCM as "HPC-COCKPIT Dcm"
  participant HYP as "SWC-HCKP-VM-ISO"
  participant SVM as "SWC-HCKP-WARN-OVERLAY"
  participant QVM as "SWC-HCKP-COMP-MEDIA"
  participant ISL as "Safety island"
  OTA->>DCM: 0x10 0x02 and 0x29 Authentication
  DCM->>HYP: 0x28 disable QM comm and 0x85 02 suspend DTC
  DCM->>SVM: Hold direct cluster tell-tale path active
  OTA->>QVM: 0x34-0x37 signed QM guest A/B image
  QVM->>ISL: HSM signature and anti-rollback verification
  ISL->>SVM: Keep ASIL-B safety VM alive during staging
  alt Image or Verify fail
    ISL->>QVM: Rollback to golden QM partition
    QVM->>SVM: Confirm tell-tales still presented
    DCM->>OTA: Negative response 0x22 conditions not correct
  else Image and Verify pass
    DCM->>HYP: 0x85 01 and 0x28 01 restore, report RXSWIN
    DCM->>OTA: Confirm per-partition activation
  end
```

*Sequence basis:* `UC-HCKP-007`, `REQ-HCKP-DIAG-003`, `REQ-HCKP-SEC-001`, UN R156 01 series RXSWIN governance.

| Hazard / fault | Detection mechanism | FTTI *(illustrative)* | Safe state | DTC / Dem DFC |
|---|---|---|---|---|
| QM compositor hang or runaway DMA | Hypervisor heartbeat, budget policing and IOMMU fault | <= 100 ms *(illustrative)* | Quarantine or restart QM guest; ASIL-B safety overlay retained | `U10C0-68` *(illustrative)* |
| GMSL2 cluster or HUD display link loss | Link quality monitor and direct display-path check | <= 100 ms *(illustrative)* | Assert default safety tell-tale on redundant display surface; report DFC | `U10C4-13` *(illustrative)* |
| Corrupted or replayed tell-tale request | E2E CRC/counter/DataID + SecOC MAC | Immediate | Ignore invalid request; keep highest-priority active tell-tale | `U10C3-68` *(illustrative)* |
| DMS camera occlusion or invalid timestamp | SOTIF confidence monitor and dual-domain IWF quality | <= 100 ms *(illustrative)* | Conservative driver attention warning; degraded DMS state to `HPC-ADAS` | `U10C8-68` *(illustrative)* |
| A2B audio link loss | A2B link supervision and mute controller | Calibrated *(illustrative)* | Mute QM audio; safety HMI unaffected | `U10C7-68` *(illustrative)* |
| Safety-VM heartbeat loss | ASIL-B safety island lockstep and heartbeat monitor | <= 100 ms *(illustrative)* | Default tell-tale on direct path; `ECU-SY-SAFE` notified; EDR latch | `U10C1-68` *(illustrative)* |
| Thermal throttle or cooling loss | Case and coolant temperature derate controller | Calibrated *(illustrative)* | Shed QM graphics quality and rear media before safety VM impact | `U10C2-13` *(illustrative)* |
| Per-partition A/B OTA Verify failure | HSM signature, anti-rollback and State Management Verify | Campaign-bounded | Rollback to golden QM image; cluster safety surface retained; RXSWIN reported | `U10C6-68` *(illustrative)* |

**Open calibration ledger:** Supervisor tick, heartbeat debounce and warning assertion latency tied to OEM ASIL-B HMI FTTI; hypervisor CPU/memory/DMA/GPU budgets and IOMMU ownership; direct cluster/HUD display-path independence verification; warning priority table and ISO 15005/15008 usability review; DMS drowsiness/occlusion thresholds and SOTIF unknown-unsafe scenario catalogue; dual-domain gPTP holdover and measured end-station recovery; Qbv/Qci schedules and FRER elimination window from measured burst profiles; forced-air versus liquid cooling duty cycle; SEooC-FFI and DFA independence evidence; MACsec/SecOC/TLS key management; HARA/TARA sign-off. All remain *(assumption)* / *(illustrative)* pending bench, HIL and vehicle measurement.

---

## Reality Cross-Check

- The four-zone plus three-HPC topology and `HPC-COCKPIT` canonical entry are a **derived engineering reference architecture**, not a bill of materials of one production vehicle; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.7 assigns D5 cockpit/IVI vECUs and `ECU-AD-DMS` to `HPC-COCKPIT`, with R5 requiring the cluster safety surface to be retained on QM guest failure or OTA rollback.
- **Standard-defined facts verified against primary sources:** Type-1 hypervisor consolidation of QNX, Linux and Android-like guests on one SoC is production reality, with ISO 26262 ASIL-D context for the safety OS and ISO/SAE 21434 process assurance, but a hypervisor alone is not a safety argument; IOMMU ownership, DMA isolation and shared GPU bandwidth require explicit FFI evidence; IEEE 802.1ASdm-2024 dual gPTP domains with hot standby, IWF and drift-tracking TLV were consolidated into IEEE 802.1AS-2025; IEEE 802.1DG-2025 defines the automotive TSN profile; AUTOSAR AP R24-11 restricts adaptive applications to POSIX PSE51 and specifies MACsec Layer 2 protection with MKA; ISO 26262-9:2018 Clause 5 Table 1 decomposes safety requirements only, not safety goals, with dependent failure analysis required; ISO 21448:2022 governs SOTIF; UN R156 01 series (in force 2026-06-04) governs SUMS/RXSWIN.
- **Production-reality calibration:** Public OEM HPC power figures are not published, so 35-70 W nominal / 95 W peak and 105 degC junction are *(illustrative)* / *(assumption)* to be replaced by measured SoC + GMSL2/A2B PHY power at worst-case ambient.
- **Contradiction resolved:** `HPC-COCKPIT` hosts ASIL-B tell-tales alongside QM media on one SoC, but the safety VM uses an independent supply, clock and direct display path; QM compositor failure or rollback never removes driver-visible safety information.
- **Contradiction resolved:** DDS and SOME/IP-SD are distinct middleware bindings; cockpit uses SOME/IP-SD and allowlisted `ECU-NW-BGW` bridging to ADS DDS domains, not a unified discovery protocol.
- No ASIL rating, FTTI, bus load, latency, current, power, memory or threshold in this dossier is a certified OEM value; all unsourced numbers are marked *(illustrative)* or *(assumption)* and require HARA, TARA, SOTIF, DFA, timing, traffic-matrix, thermal and hardware-qualification verification on the selected silicon and variant.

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
21. AUTOSAR — R24-11 AP Platform Design (PSE51, Machine, OS, FFI) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf> — accessed 2026-12-26.
22. AUTOSAR — R24-11 AP Explanation of MACsec and MKA Protocols — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf> — accessed 2026-12-26.
23. QNX for Automotive hypervisor and mixed-criticality consolidation brief — <https://qnx.software/content/dam/qnx-xwalk/pdf/industry-briefs/qnx-automotive-solutions-short.pdf> — accessed 2026-12-26.
24. Audi E3 1.2 five-HCP production architecture and HCP3 infotainment media release — <https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925>, <https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954> — accessed 2026-12-26.
25. ISO — ISO 15005:2017 Road vehicles — Ergonomic aspects of transportation and control systems — Dialogue management principles — <https://www.iso.org/standard/15463.html> — accessed 2026-12-26.
26. ITU-T X.1381 security guidelines for Ethernet-based in-vehicle networks — <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items> — accessed 2026-12-26.
