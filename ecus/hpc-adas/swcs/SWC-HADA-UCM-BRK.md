# SWC-HADA-UCM-BRK

**Parent ECU:** `HPC-ADAS`  
> Canonical package generated from 01d dossier. Source of truth: [hpc-adas.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-adas.md).

### 6.4 `SWC-HADA-UCM-BRK` — A/B Partition UCM Campaign & Cross-HPC Service Broker

**Allocation & partition:** AUTOSAR AP `ara::vucm`/`ara::ucm` client plus allowlisted `ECU-NW-BGW` broker VM · **ASIL / SEC** *(illustrative)*: ASIL-B / SEC · **Primary requirements:** `REQ-HADA-FR-004`, `REQ-HADA-SEC-001`, `REQ-HADA-DIAG-003`, `REQ-HADA-CFG-002` · **Domain SWC ancestors:** `SWC-HPC-UCM-BROKER`, `SWC-NW-BGW-SD`

Stages signed A/B ADAS partition images under `ara::vucm` campaign control, verifies function groups in State Management `Verify` mode and rolls back to golden image on boot-confirm failure; brokers allowlisted DDS/SOME/IP service offers with `ara::iam` and MACsec protection. UCM itself does not authenticate clients; campaign authorization and HSM signature verification sit in this SWC and `ECU-SY-OTA`.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    PKG["Signed OTA package from HPC-CENTRAL"]
    VSTATE["Vehicle state PARK standstill and SOC"]
    IAM["ara::iam roles and service allowlist"]
    SD["DDS participants and SOME/IP-SD offers"]
  end
  subgraph SWC["SWC-HADA-UCM-BRK AP UCM and broker VM"]
    AUTH["Campaign and signature verification"]
    GATE["PARK and safety veto gate"]
    UCMC["ara::ucm Transfer Process Activate"]
    VER["State Management Verify"]
    RBK["Golden-slot rollback"]
    BRKR["Allowlisted service broker"]
    IAML["ara::iam and ACL check"]
  end
  subgraph OUT["Downstream ports"]
    SLOT["Inactive A/B slot staging and activation"]
    BRKO["Allowlisted service-bridge instances"]
    SEC["IDS security events"]
    UCMO["UCM progress and RXSWIN status"]
  end
  PKG --> AUTH
  AUTH --> GATE
  VSTATE --> GATE
  GATE -->|Authorised| UCMC
  UCMC --> VER
  VER -->|"Verify fail"| RBK
  RBK -->|Rollback| SLOT
  VER -->|Confirm| SLOT
  IAM --> IAML
  IAML --> BRKR
  IAML --> UCMC
  SD --> BRKR
  BRKR --> BRKO
  BRKR --> UCMO
  IAML -->|Denied| SEC
```

*Diagram basis:* `REQ-HADA-DIAG-003`, `REQ-HADA-SEC-001`; [hpc-central.md](./hpc-central.md) §5.3 UCM reality cross-check.

#### 6.4.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive signed OTA package, activation request or service offer"] --> N1{HSM signature, monotonic anti-rollback and ara::iam authorization OK}
  N1 -->|No| SAFE["Fail-safe: Rollback to golden A/B slot and reject unlisted service offer"]
  N1 -->|Yes| N2{PARK, standstill, voltage, SOC and absent thermal derate}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Function-group Verify and service allowlist OK}
  N3 -->|No| HOLD["Hold last safe state; inhibit activation, new service bridges and non-safety diagnostics"]
  N3 -->|Yes| ACT["Execute confirmed partition activation or allowlisted bridge instance"]
  SAFE --> DEM["Report Dem DFC `U10D8-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Failed signature, anti-rollback, Verify or boot-confirm restores the last-known-good A/B slot while safety island and MRM remain active; unlisted service offers are denied with an IDS event.

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant OTA as "HPC-CENTRAL ECU-SY-OTA"
  participant DCM as "HPC-ADAS Dcm and ara::diag"
  participant UCM as "SWC-HADA-UCM-BRK"
  participant HSM as "HSM and ECU-SY-PKI"
  participant SM as "State Management Verify"
  participant ISL as "Safety island"
  participant EDR as "ECU-SY-EDR"
  OTA->UCM: Signed A/B package and RXSWIN metadata
  UCM->HSM: Verify signature and monotonic anti-rollback
  HSM-->>UCM: Signature valid
  UCM->DCM: 0x10 0x02 and 0x29 Authentication, 0x28 and 0x85 02
  UCM->SM: Activate and request function-group Verify
  alt Verify or boot-confirm fail
  UCM->ISL: Rollback to golden A/B slot, MRM unaffected
  UCM->EDR: Latch rollback evidence
  else Verify pass
  SM->UCM: Function groups confirmed
  UCM->DCM: 0x85 01 and 0x28 01 restore, report RXSWIN
  end
```

*Sequence basis:* `UC-HADA-007`, `REQ-HADA-DIAG-003`, UN R156 01 series.

#### 6.4.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> IDLE: Signing keys and allowlist loaded
  IDLE --> STAGING: Authenticated package transfer to inactive A/B slot
  STAGING --> VERIFY: Activate and State Management Verify
  VERIFY --> CONFIRMED: Function groups and RXSWIN confirmed
  VERIFY --> ROLLBACK: Verify or boot-confirm failure
  ROLLBACK --> IDLE: Golden slot active and DTC restored
  CONFIRMED --> IDLE: Campaign closed
```

| Aspect | Specification |
|---|---|
| Inputs | Signed OTA package and RXSWIN; canonical vehicle state PARK/standstill/SOC; `ara::iam` roles and service allowlist; DDS participants and SOME/IP-SD offers |
| Outputs | Inactive A/B slot staging and activation; allowlisted service-bridge instances; IDS security events; UCM progress and RXSWIN status |
| Scheduling / WCET | Event-driven campaign task on QM/ASIL-B broker VM; activation gated by safety-island health; no timing impact on 20-100 ms fusion loop |
| Calibration *(illustrative)* | `ParkThresholdKmh`, `MinSocPercent`, `VerifyTimeoutMs`, `ServiceAllowlistVersion` *(all illustrative)* |
| Failure modes | Invalid signature or anti-rollback counter, Verify timeout, function-group boot failure, unlisted DDS participant or SOME/IP service offer |
| Safe state | Rollback to golden A/B slot, restore `0x85 01`/`0x28 01`, deny unlisted services and log IDS event |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10D8-68` (UCM activation or rollback), `U10D9-68` (unauthorised service offer); `0x22` DID `0xF1D8` RXSWIN and slot state, `0x31` RID rollback self-test *(illustrative)* |

---

## 7. Cross-SWC Interaction, Diagnostics and Safe-State Ledger

```mermaid
sequenceDiagram
  participant OTA as "HPC-CENTRAL ECU-SY-OTA"
  participant DCM as "HPC-ADAS Dcm"
  participant HYP as "SWC-HADA-HYP-ISO"
  participant FUS as "SWC-HADA-FUSION"
  participant PLN as "SWC-HADA-PLN-CTRL"
  participant ISL as "Safety island"
  OTA->>DCM: 0x10 0x02 and 0x29 Authentication
  DCM->>HYP: 0x28 disable QM comm and 0x85 02 suspend DTC
  OTA->>DCM: 0x34-0x37 signed A/B ADAS partition image
  DCM->>ISL: HSM signature check and inactive slot staging
  ISL->>HYP: Keep safety island and MRM channel active
  alt Image or Verify fail
    ISL->>DCM: Rollback to golden slot, retain MRM path
    DCM->>OTA: Negative response 0x22 conditions not correct
  else Image and Verify pass
    DCM->>FUS: Re-establish dual-domain time integrity
    FUS->>PLN: Publish trusted DDS fused objects
    DCM->>HYP: 0x85 01 and 0x28 01 restore, report RXSWIN
  end
```

*Sequence basis:* `UC-HADA-007`, `REQ-HADA-DIAG-003`, `REQ-HADA-SEC-001`, UN R156 01 series RXSWIN governance.

| Hazard / fault | Detection mechanism | FTTI *(illustrative)* | Safe state | DTC / Dem DFC |
|---|---|---|---|---|
| Sensor disagreement or fusion deadline miss | DDS liveness, deadline QoS and safety-island cross-check | <= 20 ms *(illustrative)* | MRM via `ECU-AD-CTRL`/`ECU-CH-CA`; safe stop and EDR latch | `U10D3-68` *(illustrative)* |
| Invalid dual-domain gPTP timebase or high skew | IWF quality check, drift TLV and time-integrity skew rejection | Holdover + measured recovery | Reject unsynchronised frames and request MRM if both domains fail | `U10D3-68` *(illustrative)* |
| QM VM CPU/DMA/GPU starvation | Hypervisor budget policing and IOMMU isolation | <= 20 ms *(illustrative)* | Quarantine or restart QM VM; safety island and MRM unaffected | `U10D0-68` *(illustrative)* |
| Safety-island lockstep or ECC fault | Lockstep comparison and ECC handler | <= 20 ms *(illustrative)* | Assert independent MRM veto; `ECU-CH-EPS` on `SAFETY-ISLAND` holds safe state | `U10D1-68` *(illustrative)* |
| Constrained request E2E/SecOC failure | E2E Transformer CRC/counter/DataID + SecOC MAC | Immediate | Inhibit request and trigger MRM; chassis ECUs retain authority | `U1002-68` *(illustrative)* |
| Liquid cooling loss or overtemperature | Cold-plate temperature sensors and derate controller | Calibrated *(illustrative)* | Shed QM perception/visualisation; retain safety island and MRM | `U10D2-13` *(illustrative)* |
| A/B slot Verify or boot-confirm failure | HSM signature, anti-rollback and State Management Verify | Campaign-bounded | Rollback to golden image; RXSWIN retained; EDR evidence latched | `U10D8-68` *(illustrative)* |
| Loss of `HPC-ADAS` compute supply | Safety island independent supply and `ECU-SY-SAFE` heartbeat | 3-miss / 60 ms *(illustrative)* | MRM by independent redundant channel; brake/steer/HV paths intact | `U0140-87` receiver-side *(illustrative)* |

**Open calibration ledger:** Fusion frame deadline and DDS QoS profiles; time-integrity skew threshold, dual-domain gPTP holdover and measured end-station recovery; hypervisor CPU/memory/DMA/GPU/NPU budgets and IOMMU ownership; 10GBASE-T1 versus 1/2.5/5GBASE-T1 link selection per variant; Qbv gate schedules and FRER elimination window from measured burst profiles; constrained torque and decel envelopes tied to OEM HARA; SOTIF ODD and unknown-unsafe scenario catalogue per ISO 21448:2022; liquid cold-plate duty cycle and 200 W/SoC thermal validation; SEooC-FFI and DFA independence evidence; MACsec/SecOC/TLS key management; HARA/TARA sign-off. All remain *(assumption)* / *(illustrative)* pending bench, HIL and vehicle measurement.

---

## Reality Cross-Check

- The four-zone plus three-HPC topology and `HPC-ADAS` canonical entry are a **derived engineering reference architecture**, not a bill of materials of one production vehicle; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.6 assigns D3 ADAS vECUs to `HPC-ADAS`, with `ECU-CH-CA`/`ECU-AD-CTRL` redundant channels and `ECU-CH-EPS` on `SAFETY-ISLAND`.
- **Standard-defined facts verified against primary sources:** IEEE 802.1ASdm-2024 dual-domain hot standby, IWF and drift-tracking TLV (1 us over 100 hops) were consolidated into IEEE 802.1AS-2025; 2026 production AV gPTP deployment uses two interfaces carrying two domains with time-integrity checks that reject high-skew updates; IEEE 802.1DG-2025 (published 2025-06-06) defines the selected automotive TSN profile; AUTOSAR AP R24-11 restricts adaptive applications to POSIX PSE51 and specifies MACsec Layer 2 protection with MKA; ISO 26262-9:2018 Clause 5 Table 1 decomposes safety requirements only, not safety goals, with hardware metrics retained at parent ASIL; ISO 21448:2022 governs SOTIF; UN R156 01 series (in force 2026-06-04) governs SUMS/RXSWIN.
- **Production-reality calibration:** 10GBASE-T1 on every zone uplink and full four-zone dual-plane TSN are not volume-proven defaults; default `HPC-ADAS` sensor aggregation to 1/2.5/5GBASE-T1 with 10GBASE-T1 as premium/ADS option *(assumption)*, and size the liquid cold plate from measured SoC + PHY power rather than the 200 W/SoC literature example.
- **Contradiction resolved:** A hypervisor alone is not a safety argument; `HPC-ADAS` requires an independent lockstep ASIL-D safety island, IOMMU/DMA/GPU bandwidth budgets and DFA evidence before any `ASIL-B(D)` / `ASIL-D(D)` decomposition is claimed.
- **Contradiction resolved:** DDS and SOME/IP-SD are distinct middleware bindings; `HPC-ADAS` uses DDS for ADS fusion/planning and allowlisted `ECU-NW-BGW` bridging for SOME/IP vehicle services, not a single unified discovery protocol.
- No ASIL rating, FTTI, bus load, latency, current, power, memory or threshold in this dossier is a certified OEM value; all unsourced numbers are marked *(illustrative)* or *(assumption)* and require HARA, TARA, SOTIF, DFA, timing, traffic-matrix, thermal and hardware-qualification verification on the selected silicon and variant.

- **Vehicle-level failure-point handoff (`VLP-007`, `VLP-017` (P0-6)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), minimum-risk manoeuvre and ASIL-D actuation must not depend on `HPC-CENTRAL` or QM HPC partitions, and shared-memory / DMA / scheduler coexistence FFI and DFA evidence remains open *(residual vehicle-level proof item)*.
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
23. AUTOSAR — R24-11 AP Requirements on Communication Management (DDS and S2S, DRAFT status of RS_CM_00004/00006) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf> — accessed 2026-12-26.
24. IEEE — 802.3ch-2020 2.5/5/10GBASE-T1 and OPEN Alliance TC9 — <https://www.ieee802.org/3/ch/> — accessed 2026-12-26.
25. 2026 production AV sensor aggregation and 2.5/5/10G+ links — <https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf> — accessed 2026-12-26.
26. QNX for Automotive hypervisor and mixed-criticality consolidation brief — <https://qnx.software/content/dam/qnx-xwalk/pdf/industry-briefs/qnx-automotive-solutions-short.pdf> — accessed 2026-12-26.
27. Delta AD/ADAS ECU liquid cold plate and 200 W ADAS SoC thermal literature example — <https://www.deltaww.com/en-US/products/fans-and-thermal-management_automotive-thermal/AD-ADAS-ECU-Cold-Plate> — accessed 2026-12-26.
28. ITU-T X.1381 security guidelines for Ethernet-based in-vehicle networks — <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items> — accessed 2026-12-26.
