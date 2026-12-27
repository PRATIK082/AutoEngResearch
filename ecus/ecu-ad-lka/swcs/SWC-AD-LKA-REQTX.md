# SWC-AD-LKA-REQTX

**Parent ECU:** `ECU-AD-LKA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lka.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lka.md).

### 6.4 `SWC-AD-LKA-REQTX` — E2E/SecOC Request Transmission and Diagnostic Gateway

**Responsibility:** protect and publish the 10 ms CAN FD EPS request through `SAFETY-ISLAND`, publish `LkaStatus` DDS, and serve UDS `0x19`/`0x22`/`0x2E`/`0x31`/`0x34`–`0x37` diagnostics, signed calibration and A/B rollback. Traces `REQ-LKA-DIA-001..004`, `REQ-LKA-IF-003`, `REQ-LKA-SEC-002`, `UC-LKA-005`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `BoundedSteerReq` | in | `SWC-AD-LKA-TORQUELIMIT` | 10 ms *(illustrative)* | Nm/rad + digest |
| `ReleaseEnable` | in | `SWC-AD-LKA-OVERRIDEGATE` | 10 ms *(illustrative)* | Dual-inverted enable |
| `EPS Motion Request` | out | `SAFETY-ISLAND` → `ECU-CH-EPS` | 10 ms *(illustrative)* | CAN FD, E2E Profile 5, SecOC MAC |
| `LkaStatus` | out | `ECU-AD-DC`, `ECU-SY-DEM`, `ECU-SY-EDR` | 10 ms + event *(illustrative)* | DDS / SOME/IP, degradation mask and DID snapshot |

Diagram D17 — `REQTX` block architecture:

```mermaid
flowchart LR
  REQ["BoundedSteerReq and ReleaseEnable"] --> GATE{"Dual-inverted enable valid?"}
  GATE -->|"no"| CANCEL["Emit cancellation frame and report DTC"]
  GATE -->|"yes"| P5["AUTOSAR E2E Profile 5 protect"]
  P5 --> MAC["SecOC MAC and CAN FD transmit"]
  MAC --> MON["Transmission deadline and ACK monitor"]
  UDS["UDS over DoIP"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> NVM["Signed calibration and A/B slots"]
  AUTH --> DEM["ECU-SY-DEM DTC and DID handler"]
```

Diagram D18 — `REQTX` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Prepare 10 ms EPS request"] --> B{"ReleaseEnable dual-inverted pair valid?"}
  B -->|"no"| Z["Fail-silent cancellation and U1A11"]
  B -->|"yes"| C{"E2E Profile 5 and SecOC context healthy?"}
  C -->|"no"| Z
  C -->|"yes"| D{"CAN FD ACK and deadline within 30 ms assumption?"}
  D -->|"no"| E["3-cycle debounce then U1A51 and request cancel"]
  D -->|"yes"| F["Publish request and LkaStatus"]
```

Diagram D19 — `REQTX` calibration and signed A/B rollback sequence (traces `UC-LKA-005`, `REQ-LKA-SEC-002`, `REQ-LKA-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant RQ as "SWC-AD-LKA-REQTX"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>RQ: "0x29 Authentication"
  TST->>RQ: "0x31 signed lane envelope calibration"
  RQ->>HSM: "Verify signature and checksum"
  HSM-->>RQ: "Verification verdict"
  alt "signature valid"
    RQ->>NVM: "Commit calibration with monotonic version"
    RQ-->>TST: "0x31 positive response"
  else "signature invalid"
    RQ->>NVM: "Retain previous valid calibration"
    RQ->>DEM: "Report U1A52 and security event"
    RQ-->>TST: "0x31 negative response"
  end
  OTA->>RQ: "0x34 to 0x37 signed A/B image under UN R156 01 series"
  RQ->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>RQ: "Activate new slot"
  else "hash invalid"
    HSM-->>RQ: "Roll back to golden slot and fail-silent"
    RQ->>DEM: "Report U1A55"
  end
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| Lane confidence collapse / suppressed request | Lane confidence threshold and SOTIF plausibility | 1–3 cycles *(illustrative)* | `U1A11` | `0x19`, `0x22` DID suppression reason, cancel request and HMI notice |
| Timestamp discontinuity | gPTP delta >1 ms *(assumption)* | 1 cycle *(illustrative)* | `U1A50` | `0x19`, discard frame, re-evaluate `SYNC_LOCK` |
| E2E CRC / counter / CAN FD ACK loss | AUTOSAR E2E Profile 5 `E2E_P05Check` and ACK monitor | 3 cycles *(illustrative)* | `U1A51` | `0x19`, cancel request, set degradation bit |
| Map/lane calibration mismatch | Signed calibration hash and extrinsic bound check | immediate | `U1A52` | `0x31` rollback to previous valid calibration, fail-silent |
| Implausible vehicle dynamics / envelope violation | E2E + speed/lateral-accel range check | 3 cycles *(illustrative)* | `U1A53` | `0x19`, clamp then suppress, report supervisor |
| Supervisor disagreement or override stuck | Independent evaluator verdict / override plausibility | 1 cycle *(illustrative)* | `U1A54` | `0x19`, immediate cancellation via `SAFETY-ISLAND` |
| Boot / A/B image hash invalid | HSM secure boot and model hash | immediate | `U1A55` | `0x34`–`0x37` golden slot rollback, log `ECU-SY-DEM` security event |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A11`, `U1A50`–`U1A55` *(assumption)* with status mask and snapshot | `REQ-LKA-DIA-001`, `REQ-LKA-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Suppression reason, lane confidence, override state, request digest, calibration hash; writes require `0x27` SecurityAccess or `0x29` Authentication | `REQ-LKA-DIA-003`, `REQ-LKA-DIA-004`, `REQ-LKA-SEC-003` |
| Routine control | UDS `0x31` | Lane envelope, torque limits, confidence hysteresis, camera-to-vehicle extrinsics; signed payload, checksum and monotonic version before NvM commit | `REQ-LKA-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP ISO 13400 under UN R156 01 series SUMS (in force 2026-06-04); golden slot retained; RXSWIN reported | `REQ-LKA-SEC-002`, `UC-LKA-005` |
| Security access / authentication | UDS `0x27` / `0x29` | Distinguish `0x27` SecurityAccess (seed/key) from `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; audit-logged per UN R155 | `REQ-LKA-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms, `S3Server` 5000 ms *(standard ISO 14229 defaults)* | `REQ-LKA-DIA-001` |

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; the sum is bounded by the D3 FTTI budget of 100–150 ms *(illustrative)* with supervisor sub-chain <20 ms *(illustrative)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---|---|
| Camera capture and gPTP timestamp | `ECU-AD-CAM-F`, `ZCU-FL` | 0–20 ms *(assumption)* | Frame quarantine on timestamp jump or >100 ms timeout *(illustrative)* |
| `WorldModel` lane features and alignment | `ECU-AD-SF` | 20 ms *(illustrative)* | Degrade lane source, `DEGRADED_PERCEPTION` |
| `LANEPATH` association and polynomial fit | `SWC-AD-LKA-LANEPATH` | 3–5 ms *(assumption)* | Truncate boundaries to static cap, set confidence collapse |
| `TORQUELIMIT` request and clamp | `SWC-AD-LKA-TORQUELIMIT` | 1–2 ms *(assumption)* | Clamp to envelope or suppress on implausible dynamics |
| `OVERRIDEGATE` and `REQTX` E2E/SecOC | `SWC-AD-LKA-OVERRIDEGATE`, `SWC-AD-LKA-REQTX` | 1–3 ms *(assumption)* | Invalidate dual-inverted enable, fail-silent cancellation |
| Independent supervisor check | `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | <20 ms *(illustrative)* | Request cancellation or MRM via D2/D1 |
| **Total lane perception to supervisor decision** | `ECU-AD-LKA` + `SAFETY-ISLAND` | **<=50 ms *(illustrative)* of the 100–150 ms FTTI budget** | Preserves margin for `ECU-CH-EPS` actuation |

---

## Reality Cross-Check

- **Virtual/functional vECU nature:** `ECU-AD-LKA` is one of the 22 canonical `ECU-AD-*` functional/virtual anchors on `HPC-ADAS`, **not a separate production metal ECU**. Production topologies typically integrate LKA into a domain controller sharing compute with ACC/AEB and sensor perception; the four named SWCs are a virtual-ECU partition decomposition (gap `G1` in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md)).
- **ISO 23150:2026 series:** ISO 23150:2023 (Edition 2) is withdrawn and replaced by ISO 23150-1:2026 (general principles), -2:2026 (object-level), -11/-12/-13/-14:2026 (radar / lidar / camera / ultrasonic technology-specific logical interfaces) and -20:2026 (sensor performance/health). ISO 23150 defines a *logical* interface only, so GMSL2 / 100BASE-T1 / CAN FD bindings are implementation choices. AUTOSAR AP R24-11 `ara::adi::sensoritf` binds it as non-platform `ara::com` services; `SWS_ADI_00005` mandates processing by package timestamp, and ADI does not support sensor control/calibration — calibration therefore routes through UDS `0x31` / OEM service.
- **E2E semantics:** AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**; Profile 5 uses explicit 8-bit counter, 16-bit CRC (polynomial 0x1021) and implicit 16-bit Data ID, and the consumer must implement timeout/liveliness and debounce reaction (`G9`).
- **ISO 21448:2022 (SOTIF) vs ISO 26262:** faded lane markings, glare, snow and construction-zone confusion are functional insufficiencies with no E/E fault; lane confidence gating, ODD restriction and scenario-based V&V per ISO 34505:2025 are required in addition to ASIL-D E/E safety. ISO/PAS 21448:2019 is withdrawn; ed. 2 remains ISO/WD 21448 (`G6`).
- **UN R157 / UN R152 envelopes:** UN R157 Rev.1 (01 series) provides ALKS lane-keeping and MRM concepts (MRM deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, reactivation only after a new engine start/run cycle); this dossier does **not** claim general L3 type approval. UN R152 Supplement 6 draft paras 5.4.4.1–5.4.4.2 (adopted June 2026, entry into force pending) require AEBS deactivation while ADS is active and automatic reactivation on ADS deactivation; `ECU-AD-DC` owns that interlock, which `ECU-AD-LKA` respects via `ActiveMode` (`G7`).
- **AUTOSAR / ISO 14229 / UN R156 baseline:** AUTOSAR R26-11 (published 2026-12-01) is the current platform baseline; ISO 14229-1:2026 distinguishes `0x27` SecurityAccess from `0x29` Authentication; UN R156 01 series (in force 2026-06-04) governs SUMS, signed A/B update, rollback and RXSWIN.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ domain controllers are ASIL-D **fail-silent without redundancy**, so `ECU-AD-LKA` cancels or suppresses steering requests on fault rather than sustaining lateral control; dual-compute diversity and UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) are **forward-looking L3/L4** system properties pending OEM homologation and G2 evidence.
- **Calibration ledger:** every ASIL, FTTI, cycle, latency, torque, lateral-accel, power, memory and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration checklist in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed, including camera rolling-shutter skew and OEM HARA decomposition tuple per ISO 26262-9:2018 Clause 5.4.9 / Table 1.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier.

---

## References

1. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
2. ISO 26262-3:2018 (HARA and safety goals) and ISO 26262-9:2018 (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
3. ISO 34503:2023 (ODD taxonomy) and ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html — accessed 2026-12-26.
4. ISO 23150-1:2026, -2:2026, -20:2026 (sensor-to-fusion logical interface, object-level and sensor health/performance) and withdrawn ISO 23150:2023: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html · https://www.iso.org/standard/83293.html — accessed 2026-12-26.
5. AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`) and FO E2E Protocol Specification (Profile 5): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26; AUTOSAR R26-11 release (2026-12-01): https://www.autosar.org/ — accessed 2026-12-26.
6. AUTOSAR FO R24-11 Explanation of Time Sensitive Network features (IEEE 802.1AS, Qbv, Qci, CB) and AP Communication Management (MACsec): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
7. UNECE UN Regulation No. 157 Rev.1 (ALKS transition demand, lane-keeping and MRM): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R152 Supplement 6 to 02 series draft (AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.2): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26.
8. UNECE UN Regulation No. 155 (CSMS) and UN R156 01 series (SUMS, in force 2026-06-04), ISO/SAE 21434:2021: https://unece.org/2020-16 · https://www.iso.org/standard/70918.html — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication) and ISO 13400 (DoIP), ISO 11898-1/-2 (CAN FD), ISO 16750, UN R10: https://www.iso.org/standard/87962.html · https://www.iso.org/standard/87961.html — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).
