# SWC-AD-BSM-HEALTH

**Parent ECU:** `ECU-AD-BSM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-bsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-bsm.md).

### 6.4 `SWC-AD-BSM-HEALTH` — Sensor Health, Timebase and Diagnostic Gateway

**Responsibility:** monitor E2E/timebase/thermal health of corner radars and rear camera, publish `SensorHealthMask`, and serve UDS `0x19`/`0x22`/`0x2E`/`0x31`/`0x34`–`0x37` diagnostics, signed calibration and A/B rollback. Traces `REQ-BSM-DIA-001..004`, `REQ-BSM-SEC-002`, `UC-BSM-005`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| E2E / gPTP status | in | `ECU-AD-SF`, `ECU-NW-TSYNC` | 10 ms *(illustrative)* | `E2E_P05Check` status, holdover flag |
| `SensorHealthMask` | out | `SWC-AD-BSM-DEBOUNCE`, `ECU-AD-DC` | 10 ms *(illustrative)* | Per-source validity and degradation bits |
| UDS over DoIP | in/out | Tester, `ECU-SY-OTA`, `ECU-SY-DEM` | event | ISO 14229-1 services, ISO 13400 transport |

Diagram D17 — `HEALTH` block architecture:

```mermaid
flowchart LR
  E2E["E2E status and gPTP holdover"] --> HB["Health aggregator and debounce"]
  THERM["Thermal and radome heater state"] --> HB
  HB --> MASK["SensorHealthMask publisher"]
  UDS["UDS over DoIP"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> NVM["Signed calibration and A/B slots"]
  AUTH --> DEM["ECU-SY-DEM DTC and DID handler"]
```

Diagram D18 — `HEALTH` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Aggregate sensor health inputs"] --> B{"Calibration hash and signed variant manifest valid?"}
  B -->|"no"| Z["Fail-silent BSM and report U1A62"]
  B -->|"yes"| C{"E2E and gPTP within debounce limits?"}
  C -->|"no"| Y["Set source degradation bit and quarantine"]
  C -->|"yes"| D["Publish SensorHealthMask OK"]
  Y --> E["3 healthy cycles assumption then clear degradation"]
```

Diagram D19 — `HEALTH` calibration and signed A/B rollback sequence (traces `UC-BSM-005`, `REQ-BSM-SEC-002`, `REQ-BSM-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant HL as "SWC-AD-BSM-HEALTH"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>HL: "0x27 SecurityAccess or 0x29 Authentication"
  TST->>HL: "0x31 signed corner radar alignment and BSIS corridor"
  HL->>HSM: "Verify signature and checksum"
  HSM-->>HL: "Verification verdict"
  alt "signature valid"
    HL->>NVM: "Commit calibration with monotonic version"
    HL-->>TST: "0x31 positive response"
  else "signature invalid"
    HL->>NVM: "Retain previous valid calibration"
    HL->>DEM: "Report U1A62 and security event"
    HL-->>TST: "0x31 negative response"
  end
  OTA->>HL: "0x34 to 0x37 signed A/B image under UN R156 01 series"
  HL->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>HL: "Activate new slot"
  else "hash invalid"
    HSM-->>HL: "Roll back to golden slot and fail-silent"
    HL->>DEM: "Report U1A66"
  end
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| BSM warning unavailable | Health mask or source loss | 3 cycles *(illustrative)* | `U1A13` | `0x19`, `0x22` DID suppression reason, clear warning, set degradation bit |
| Timestamp discontinuity | gPTP delta >1 ms *(assumption)* | 1 cycle *(illustrative)* | `U1A60` | `0x19`, discard frame, re-evaluate `SYNC_LOCK` |
| E2E CRC / counter / corner-radar timeout | AUTOSAR E2E Profile 5 `E2E_P05Check`, 60 ms timeout | 3 cycles *(illustrative)* | `U1A61` | `0x19`, quarantine radar, set degradation bit |
| Calibration or variant manifest invalid | Signed hash compare at boot | immediate | `U1A62` | `0x31` rollback to previous valid calibration, fail-silent |
| Health mask invalid / stationary veto failure | Mask E2E and plausibility check | 3 cycles *(illustrative)* | `U1A63` / `U1A64` | `0x19`, suppress warning and report diagnostic |
| Warning latch stuck-active | Hysteresis timeout monitor | 1 cycle *(illustrative)* | `U1A65` | `0x19`, clear telltale, fail-silent BSM |
| Boot / A/B image hash invalid | HSM secure boot and model hash | immediate | `U1A66` | `0x34`–`0x37` golden slot rollback, log `ECU-SY-DEM` event |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A13`, `U1A60`–`U1A66` *(assumption)* with status mask and snapshot | `REQ-BSM-DIA-001`, `REQ-BSM-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Left/right occupancy, warning state, suppression reason, last corner-radar health, calibration hash; writes require `0x27` SecurityAccess or `0x29` Authentication | `REQ-BSM-DIA-003`, `REQ-BSM-DIA-004`, `REQ-BSM-SEC-003` |
| Routine control | UDS `0x31` | Corner-radar alignment, BSIS corridor geometry, rear-camera extrinsics, stationary-object filter thresholds; signed payload, checksum and monotonic version before NvM commit | `REQ-BSM-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP ISO 13400 under UN R156 01 series SUMS (in force 2026-06-04); golden slot retained; RXSWIN reported | `REQ-BSM-SEC-002`, `UC-BSM-005` |
| Security access / authentication | UDS `0x27` / `0x29` | Distinguish `0x27` SecurityAccess (seed/key) from `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; audit-logged per UN R155 | `REQ-BSM-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms, `S3Server` 5000 ms *(standard ISO 14229 defaults)* | `REQ-BSM-DIA-001` |

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; warning latency is bounded by <=150 ms *(assumption)* while UN R151 Amd.1 para 6.5.10 requires an information signal 1.4 s before collision for vehicle speeds <=5 km/h *(sourced)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---|---|
| Corner radar / camera capture and gPTP timestamp | `ECU-AD-FR`, `ECU-AD-CAM-R`, `ZCU-*` | 0–20 ms *(assumption)* | Source quarantine on 60 ms radar timeout / 100 ms camera timeout |
| `WorldModel` surround objects | `ECU-AD-SF` | 20 ms *(illustrative)* | Degrade source, `DEGRADED_PERCEPTION` |
| `ZONEOCC` transform and corridor gate | `SWC-AD-BSM-ZONEOCC` | 2–4 ms *(assumption)* | Truncate object list to static cap, set coverage flag |
| `DEBOUNCE` veto and hysteresis | `SWC-AD-BSM-DEBOUNCE` | 1–2 ms *(assumption)* | Suppress warning on health-mask invalid |
| `WARNTX` E2E/SecOC and HMI publish | `SWC-AD-BSM-WARNTX` | <1 ms *(assumption)* | Clear telltale, fail-silent |
| **Total capture-to-HMI warning latency** | `ECU-AD-BSM` + HMI | **<=50 ms *(assumption)* of the 150 ms budget** | Preserves margin for false-positive veto and telltale rendering |

---

## Reality Cross-Check

- **Virtual/functional vECU nature:** `ECU-AD-BSM` is one of the 22 canonical `ECU-AD-*` functional/virtual anchors on `HPC-ADAS`, **not a separate production metal ECU**; corner radar and rear camera front-ends remain at zone controllers (gap `G1` in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md)). Its warning-only boundary is explicit: no CAN FD brake or steering request interface exists.
- **UN R151 Amendment 1 BSIS envelope (G13, verified against retrieved primary text):** UN R151 Amd.1 para 5.3.1.4 requires the BSIS information signal at the last point of information for a bicycle moving 5–20 km/h at 0.9–4.25 m lateral separation with an impact position 0–6 m relative to the vehicle front-right corner; no signal is required when the relative longitudinal distance from the front-right corner is >30 m to the rear or >7 m to the front. Para 6.5.10 credits 1.4 s advance warning for vehicle speeds <=5 km/h and specifies `dc` for speeds >25 km/h where stopping distance exceeds 15 m. Paras 6.5.8 and 6.7 require no activation when passing a traffic sign and demonstration of non-activation for other stationary objects such as parked cars and traffic cones. Supplement 3/4 add a near-front-wheel zone (0.25–0.9 m lateral, -0.6 to +0.6 m longitudinal relative to the most forward front wheel centre) and the first-point-of-information boundary. UN R151 in its original scope targets bicycles and heavy-vehicle blind-spot information; passenger-car corridor adaptation remains *(assumption)* pending OEM homologation basis.
- **UN R152 AEBS boundary:** UN R152 02 series plus Supplement 6 (adopted by WP.29 on 2026-06-24, **not yet in force**, with 12-month transitional provision para 12.3.3) covers M1/N1 rear-end AEBS for passenger car, pedestrian and bicycle and establishes AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3. BSM is neither AEBS nor ADS; it never participates in emergency braking.
- **ISO 23150:2026 series and AUTOSAR (verified against ISO catalogue):** ISO 23150:2023 (Edition 2) is **withdrawn** and replaced by the published 2026 multi-part series ISO 23150-1:2026 (general principles), -2:2026 (object-level: potentially moving, road, static and free-space objects), -11/-12/-13/-14/-15:2026 (technology-specific) and -20:2026 (supportive sensor performance, health, calibration and common sensor input interfaces). Electrical, mechanical and raw-data interfaces are explicitly excluded, so GMSL2 / 100BASE-T1 / CAN FD bindings are implementation choices. AUTOSAR AP R24-11 `ara::adi::sensoritf` binds the logical interface via non-platform `ara::com` services; `SWS_ADI_00005` mandates processing by package timestamp and ADI excludes sensor control, so calibration routes through UDS `0x31`. Current platform baseline is AUTOSAR R26-11 (published 2026-12-01).
- **E2E semantics:** AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**; Profile 5 uses explicit 8-bit counter, 16-bit CRC (polynomial 0x1021) and implicit 16-bit Data ID. Event-based HMI topics require explicit timeout/liveliness reaction owners (`G9`).
- **ISO 21448:2022 (SOTIF) vs ISO 26262:** stationary-object false alarms, glare, occlusion and rain attenuation are functional insufficiencies without E/E faults; UN R151 stationary-object test cases plus ISO 34505:2025 scenario-based evaluation complement ASIL-B E/E safety. ISO/PAS 21448:2019 is withdrawn; ed. 2 remains ISO/WD 21448 (`G6`).
- **ISO 14229-1:2026 / UN R156:** `0x27` SecurityAccess (seed/key) and `0x29` Authentication (certificate / challenge-response) are distinct services; UN R156 01 series (in force 2026-06-04) governs SUMS, signed A/B update, rollback and RXSWIN.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ chains are ASIL-D **fail-silent without redundancy**; `ECU-AD-BSM` is an ASIL-B advisory information function whose loss suppresses warnings and degrades ODD awareness, never an MRM actuator. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) is a **forward-looking L3/L4** system-level property requiring OEM homologation and independent actuation paths (G2), not a BSM failure-reaction claim.
- **Calibration ledger:** every ASIL, FTTI, cycle, latency, power, memory and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration checklist in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed, including corner-radar/camera capture-skew measurement and OEM HARA confirmation of ASIL-B.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier.

---

## References

1. UNECE UN Regulation No. 151 Amendment 1 — Blind Spot Information System for the Detection of Bicycles, para 5.3.1.4, 6.5.8, 6.5.10, 6.7: https://unece.org/sites/default/files/2025-05/R151am1.e.pdf — accessed 2026-12-26; UN R151 regulation page: https://unece.org/transport/documents/2021/08/standards/un-regulation-no-151-blind-spot-information-system-detection — accessed 2026-12-26.
2. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
3. ISO 26262-3:2018 (HARA and safety goals) and ISO 26262-9:2018 (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
4. ISO 34505:2025 (scenario evaluation) and ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78954.html · https://www.iso.org/standard/78952.html — accessed 2026-12-26.
5. ISO 23150-1:2026, -2:2026, -11:2026, -13:2026, -14:2026, -20:2026 and withdrawn ISO 23150:2023: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87963.html · https://www.iso.org/standard/87965.html · https://www.iso.org/standard/87966.html · https://www.iso.org/standard/87976.html · https://www.iso.org/standard/83293.html — accessed 2026-12-26.
6. AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`) and FO E2E Protocol Specification (Profile 5): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26; AUTOSAR R26-11 release (2026-12-01): https://www.autosar.org/ — accessed 2026-12-26.
7. AUTOSAR FO R24-11 Explanation of Time Sensitive Network features and AP Communication Management (MACsec): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
8. UNECE UN Regulation No. 152 02 series Supplement 6 draft (ECE/TRANS/WP.29/2026/84, adopted 2026-06-24, entry into force pending): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R155 / R156 01 series: https://unece.org/2020-16 — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 (DoIP), ISO 11898-1/-2 (CAN FD), ISO 16750, UN R10, ISO/SAE 21434:2021: https://www.iso.org/standard/87962.html · https://www.iso.org/standard/87961.html · https://www.iso.org/standard/70918.html — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).
