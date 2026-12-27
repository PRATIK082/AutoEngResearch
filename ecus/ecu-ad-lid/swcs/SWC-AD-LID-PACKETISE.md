# SWC-AD-LID-PACKETISE

**Parent ECU:** `ECU-AD-LID`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lid.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lid.md).

### 6.4 `SWC-AD-LID-PACKETISE` — ISO 23150 Packetisation, Partial-Scan Veto and Diagnostics

**Responsibility:** assemble `CalibratedPoints`, `SliceTimestamp` and `LaserHealth` into ISO 23150 point-cloud/feature objects with CRC-32, enforce the partial-scan veto, publish sensor performance/health interfaces and serve UDS diagnostics, signed calibration and A/B rollback. Traces `REQ-LID-DIA-001..004`, `REQ-LID-SAF-002`, `REQ-LID-SEC-002`, `UC-LID-005`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `CalibratedPoints` / `SliceTimestamp` | in | `SWC-AD-LID-TDC`, `SWC-AD-LID-PTPSTAMP` | 10–20 Hz *(illustrative)* | m, domain time, quality flags |
| `PointCloud` | out | `ECU-AD-SF`, `ECU-AD-RC` | 10–20 Hz *(illustrative)* | ISO 23150 DDS, CRC-32, MACsec, QoS deadline |
| `SensorHealthInformationInterface` | out | `ECU-AD-DC` | 10 ms + event *(illustrative)* | ISO 23150-20:2026 health/performance/calibration |
| UDS over DoIP | in/out | Tester, `ECU-SY-OTA`, `ECU-SY-DEM` | event | ISO 14229-1 services, ISO 13400 |

Diagram D17 — `PACKETISE` block architecture:

```mermaid
flowchart LR
  IN["CalibratedPoints and SliceTimestamp"] --> COMP{"Scan completeness and timebase valid?"}
  COMP -->|"no"| VETO["Partial-scan veto and U1A85"]
  COMP -->|"yes"| ISO["ISO 23150 point-cloud and feature formatting"]
  ISO --> CRC["CRC-32 and MACsec DDS publication"]
  UDS["UDS over DoIP"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> NVM["Signed calibration bitstream and A/B slots"]
  AUTH --> DEM["ECU-SY-DEM DTC and DID handler"]
```

Diagram D18 — `PACKETISE` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Assemble scan slice"] --> B{"LaserHealth and TimebaseValid OK?"}
  B -->|"no"| Z["Fail-silent veto and U1A16"]
  B -->|"yes"| C{"All sectors received and 150 ms deadline met?"}
  C -->|"no"| Z
  C -->|"yes"| D["Format ISO 23150 object and lidar-specific signals"]
  D --> E{"CRC-32 and signed calibration hash valid?"}
  E -->|"no"| Z
  E -->|"yes"| F["Publish PointCloud and SensorHealthInformationInterface"]
```

Diagram D19 — `PACKETISE` calibration and signed A/B rollback sequence (traces `UC-LID-005`, `REQ-LID-SEC-002`, `REQ-LID-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant PK as "SWC-AD-LID-PACKETISE"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration bitstream and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>PK: "0x27 SecurityAccess or 0x29 Authentication"
  TST->>PK: "0x31 signed TDC intrinsic and vehicle extrinsic calibration"
  PK->>HSM: "Verify signature and checksum"
  HSM-->>PK: "Verification verdict"
  alt "signature valid"
    PK->>NVM: "Commit calibration with monotonic version"
    PK-->>TST: "0x31 positive response"
  else "signature invalid"
    PK->>NVM: "Retain previous valid calibration and bitstream"
    PK->>DEM: "Report U1A86 and security event"
    PK-->>TST: "0x31 negative response"
  end
  OTA->>PK: "0x34 to 0x37 signed A/B image and FPGA bitstream under UN R156 01 series"
  PK->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>PK: "Activate new slot"
  else "hash invalid"
    HSM-->>PK: "Roll back to golden slot and fail-silent"
    PK->>DEM: "Report U1A81"
  end
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| LiDAR degraded / partial-scan veto | Sector completeness and 150 ms timeout | 1 cycle *(illustrative)* | `U1A16` / `U1A85` | `0x19`, `0x22` DID scan completeness, veto publication, set degradation bit |
| Timestamp discontinuity / holdover expiry | gPTP delta >1 ms *(assumption)*, 100 ms holdover | 1 cycle *(illustrative)* | `U1A80` | `0x19`, veto publication, re-evaluate `SYNC_LOCK` |
| FPGA bitstream / boot hash invalid | HSM secure boot and signed bitstream | immediate | `U1A81` | `0x34`–`0x37` golden slot rollback, log `ECU-SY-DEM` event |
| Laser / APD interlock fault | Dual-inverted interlock and bias range | immediate | `U1A82` | `0x19`, disable firing, fail-silent |
| Thermal or cover-glass soiling / icing | Temperature and contamination estimate | 3 cycles *(illustrative)* | `U1A83` | `0x19`, degradation flag, heater request |
| CRC-32 / E2E / saturated return overflow | CRC-32 check, E2E Profile 5, static return cap | 2 cycles *(illustrative)* | `U1A84` | `0x19`, quarantine slice, partial-scan veto |
| Calibration signature invalid | Signed hash compare on `0x31` / boot | immediate | `U1A86` | `0x31` rollback to previous valid calibration, fail-silent |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A16`, `U1A80`–`U1A86` *(assumption)* with status mask and snapshot | `REQ-LID-DIA-001`, `REQ-LID-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Scan completeness, last gPTP sync error, laser/APD health, window temperature/soiling, calibration hash; writes require `0x27` SecurityAccess or `0x29` Authentication | `REQ-LID-DIA-003`, `REQ-LID-DIA-004`, `REQ-LID-SEC-003` |
| Routine control | UDS `0x31` | TDC range offset, intensity correction, intrinsics and vehicle extrinsics; signed payload, checksum and monotonic version before NvM/FPGA commit | `REQ-LID-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image and FPGA bitstream via DoIP ISO 13400 under UN R156 01 series SUMS (in force 2026-06-04); golden slot retained; RXSWIN reported | `REQ-LID-SEC-002`, `UC-LID-005` |
| Security access / authentication | UDS `0x27` / `0x29` | Distinguish `0x27` SecurityAccess (seed/key) from `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; audit-logged per UN R155 | `REQ-LID-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms, `S3Server` 5000 ms *(standard ISO 14229 defaults)* | `REQ-LID-DIA-001` |

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; the sum is bounded by the 10–20 Hz point-cloud rate and 150 ms timeout *(illustrative)* within the D3 100–150 ms end-to-end FTTI context *(illustrative)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---|---|
| Laser firing, optical return and hardware strobe | Sensor head at rim | 0–20 ms *(assumption)* | Eye-safety interlock disables firing on fault |
| `LASERCTRL` interlock and optical health | `SWC-AD-LID-LASERCTRL` | <1 ms *(assumption)* | Dual-inverted firing disable, `U1A82` |
| `TDC` bounded range conversion | `SWC-AD-LID-TDC` | 3–6 ms *(assumption)* | Static return cap, quality flag, `U1A84` |
| `PTPSTAMP` hardware latch and holdover | `SWC-AD-LID-PTPSTAMP` | <1 ms *(assumption)* | `TimebaseValid` false, `U1A80` |
| `PACKETISE` ISO 23150 formatting and CRC-32 | `SWC-AD-LID-PACKETISE` | 2–4 ms *(assumption)* | Partial-scan veto, `U1A16` |
| **Total scan slice closure to DDS publication** | `ECU-AD-LID` | **<=10 ms *(illustrative)* of 50–100 ms scan period** | Preserves margin for `ECU-AD-SF` alignment and fusion |

---

## Reality Cross-Check

- **Virtual/functional vECU nature and G5 sensor SEooC:** `ECU-AD-LID` is one of the 22 canonical `ECU-AD-*` functional/virtual anchors with a **shared** placement: the optical/SPAD/TDC head is a supplier-certified `G5` sensor-rim SEooC, while ISO 23150 packetisation and health services are an `HPC-ADAS` vECU partition. It is **not 22 separate production metal ECUs**, and LiDAR is optional on base trims (`G1` in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md)).
- **ISO 23150:2026 series (verified against ISO catalogue):** ISO 23150:2023 (Edition 2) is **withdrawn** and replaced by ISO 23150-1:2026 (general principles), -2:2026 (object-level: potentially moving, road, static and free-space objects), -11/-12/-13/-14/-15:2026 (technology-specific; **-12:2026 is LiDAR-specific**) and -20:2026 (supportive sensor performance, sensor health information, sensor calibration and common sensor input interfaces). Electrical, mechanical and raw-data interfaces are excluded, so 1000BASE-T1 / GMSL2 / CAN FD bindings are implementation choices. AUTOSAR AP R24-11 `ara::adi::sensoritf` binds the logical interface as non-platform `ara::com` services; `SWS_ADI_00005` mandates processing by package timestamp, not arrival time, and ADI excludes sensor control, so calibration routes through UDS `0x31`. Current platform baseline is AUTOSAR R26-11 (published 2026-12-01).
- **Time-sync reality (`G10`):** the widely cited +/-500 ns over 7 hops at 100 Mb/s figure from AUTOSAR TSN explanation is an **AVB network synchronisation target**, not a guaranteed LiDAR scan-to-camera capture skew. Real association error is dominated by laser firing schedule, scan-start offset, SPAD/TDC latency and camera rolling-shutter skew; the <1 ms cross-modality budget and 100 ms holdover here are *(assumption)* items on the open calibration checklist.
- **E2E semantics:** AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**; Profile 5 uses explicit 8-bit counter, 16-bit CRC (polynomial 0x1021) and implicit 16-bit Data ID. CRC-32 point-cloud integrity and DDS QoS deadline/liveliness are complementary measures; event-based health topics require explicit timeout/liveliness reaction owners (`G9`).
- **ISO 21448:2022 (SOTIF) vs ISO 26262:** aerosol backscatter in rain/fog/snow, black low-reflectivity targets, sunlight saturation, cover-glass soiling and partial occlusion are functional insufficiencies with no E/E fault; scenario-based V&V per ISO 34505:2025, degradation flags and ODD restriction complement ASIL-B E/E safety. ISO/PAS 21448:2019 is withdrawn; ed. 2 remains ISO/WD 21448 (`G6`).
- **UN R151 Amd.1 / UN R152 / UN R157 envelopes (G13):** UN R151 Amd.1 defines a BSIS bicycle envelope (5–20 km/h, 0.9–4.25 m lateral, impact position 0–6 m from front-right corner, no signal required beyond 30 m rear / 7 m front) and UN R152 02 series plus Supplement 6 (adopted 2026-06-24, **not yet in force**, para 12.3.3 transitional provision) defines M1/N1 AEBS scope and AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3; UN R157 Rev.1 Revises ALKS MRM (<=4.0 m/s^2 aim, hazard lamps at MRM start, reactivation only after a new engine start/run cycle). These are **consumer context** for `ECU-AD-SF` / `ECU-AD-ADS` / `ECU-AD-BSM`, not LiDAR type-approval limits.
- **ISO 14229-1:2026 / UN R156:** `0x27` SecurityAccess (seed/key) and `0x29` Authentication (certificate / challenge-response) are distinct services; UN R156 01 series (in force 2026-06-04) governs SUMS, signed A/B update, rollback and RXSWIN, including signed FPGA bitstream integrity *(assumption)*.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ chains are ASIL-D **fail-silent without redundancy**; `ECU-AD-LID` is a sensor-rim SEooC plus `HPC-ADAS` vECU partition whose fault sets health/degradation flags and partial-scan veto rather than sustaining control. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) is a **forward-looking L3/L4** system-level property (G2) requiring diverse redundant sensing and OEM homologation, not a LiDAR-node property.
- **Calibration ledger:** every ASIL, FTTI, cycle, latency, range, point-rate, power, memory and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration checklist in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed, including ISO 60825-1 laser class confirmation, measured capture skew and OEM HARA.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier.

---

## References

1. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
2. ISO 26262-3:2018 (HARA and safety goals) and ISO 26262-9:2018 (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
3. ISO 34503:2023 (ODD taxonomy) and ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html — accessed 2026-12-26.
4. ISO 23150-1:2026, -2:2026, -12:2026, -20:2026 and withdrawn ISO 23150:2023: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87964.html · https://www.iso.org/standard/87976.html · https://www.iso.org/standard/83293.html — accessed 2026-12-26.
5. AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`) and FO E2E Protocol Specification (Profile 5): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26; AUTOSAR R26-11 release (2026-12-01): https://www.autosar.org/ — accessed 2026-12-26.
6. AUTOSAR FO R24-11 Explanation of Time Sensitive Network features (IEEE 802.1AS, AVB +/-500 ns target, Qbv/Qci/CB) and AP Communication Management (MACsec): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
7. UNECE UN Regulation No. 157 Rev.1 (ALKS transition demand, MRM): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R152 Supplement 6 draft (ECE/TRANS/WP.29/2026/84, adopted 2026-06-24, entry into force pending): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R151 Amendment 1 (BSIS bicycle envelope): https://unece.org/sites/default/files/2025-05/R151am1.e.pdf — accessed 2026-12-26.
8. UNECE UN Regulation No. 155 (CSMS) and UN R156 01 series (SUMS, in force 2026-06-04), ISO/SAE 21434:2021: https://unece.org/2020-16 · https://www.iso.org/standard/70918.html — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 (DoIP), ISO 11898-1/-2 (CAN FD), ISO 16750, UN R10, IEC 60825-1 (laser product safety): https://www.iso.org/standard/87962.html · https://www.iso.org/standard/87961.html — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).
