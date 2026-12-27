# SWC-AD-GNSS-DIA

**Parent ECU:** `ECU-AD-GNSS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-gnss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-gnss.md).

### 6.5 `SWC-AD-GNSS-DIA` — Diagnostics, UDS Privilege Boundary and Calibration

**Role:** implement UDS/Dcm/Dem services, signed antenna lever-arm and RF calibration, variant manifest binding, security-event logging and signed A/B rollback with UN R156 RXSWIN anti-downgrade. Traces `REQ-AD-GNSS-DIA-001..004`, `REQ-AD-GNSS-SEC-004`, `REQ-AD-GNSS-CFG-002`, `REQ-AD-GNSS-CFG-003`, `UC-AD-GNSS-006`.

**AUTOSAR partitioning:** Adaptive `ara::diag` Diagnostic Manager with Classic Dem mirror; HSM-backed authentication and NvM calibration storage.

**Interface / signal / service contract:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| UDS request/response | in/out | `ECU-SY-DCM` / tester over DoIP ISO 13400 | event | `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37`, `0x27`, `0x29`; `P2Server` 50 ms, `P2*` 5000 ms *(standard)* |
| `DemEvent` | in | All GNSS SWCs | event | DTC, status mask, snapshot, security-event classification |
| `SignedCalibration` | in/out | HSM and NvM | event | lever-arm vector, RF bias table, trust anchor; signature, checksum, monotonic version |
| `VariantManifest` | out | All GNSS SWCs | boot + event | signed constellation/band/dead-reckoning parameter set; config lock |

Diagram D21 — `SWC-AD-GNSS-DIA` architecture:

```mermaid
flowchart LR
    T["Tester via DoIP"] --> DCM["Dcm UDS dispatcher"]
    DCM --> AUTH["0x29 Authentication and 0x27 SecurityAccess gate"]
    AUTH --> HSM["HSM certificate and key store"]
    DCM --> CAL["Signed calibration and variant manager"]
    HSM --> CAL
    CAL --> NVM["NvM A/B slots and RXSWIN"]
    DCM --> DEM["Dem DTC and event memory"]
    DEM --> EDR["ECU-SY-EDR and ECU-AD-DSSAD"]
```

Diagram D22 — `SWC-AD-GNSS-DIA` calibration and rollback sequence (traces `UC-AD-GNSS-006`, `REQ-AD-GNSS-SEC-004`, `REQ-AD-GNSS-DIA-003`):

```mermaid
sequenceDiagram
    participant TST as "Tester via DoIP"
    participant DIA as "SWC-AD-GNSS-DIA"
    participant HSM as "HSM and secure boot"
    participant NVM as "Calibration and A/B slots"
    participant DEM as "ECU-SY-DEM"
    TST->>DIA: "0x29 Authentication certificate and challenge response"
    DIA->>HSM: "Verify certificate chain and role"
    alt "authentication valid"
        HSM-->>DIA: "Elevated role granted"
        TST->>DIA: "0x31 signed lever-arm calibration"
        DIA->>HSM: "Verify signature checksum monotonic version"
        HSM-->>DIA: "Verification pass"
        DIA->>NVM: "Commit calibration and log security event"
        DIA-->>TST: "0x31 positive response"
    else "authentication invalid or 0x27 used for safety write"
        HSM-->>DIA: "Deny"
        DIA->>DEM: "Log UDS authentication failure"
        DIA-->>TST: "NRC 0x33 security access denied"
    end
    TST->>DIA: "0x34 to 0x37 signed A/B image"
    DIA->>HSM: "Verify active slot and RXSWIN"
    alt "hash valid and no downgrade"
        HSM-->>DIA: "Activate new slot"
    else "hash invalid or downgrade"
        HSM-->>DIA: "Roll back to golden slot and UNAVAILABLE"
        DIA->>DEM: "Report image integrity DTC"
    end
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values and thresholds below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`, except where quoted from a cited standard.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-AD-GNSS-01` | Antenna A or B open, short or LNA overcurrent window violation | `SWC-AD-GNSS-RF` | Disable faulty chain, inhibit heading, set `ANTENNA_FAULT` | `0x19`, `0x22` DID `F7A1` | ASIL-B *(illustrative)* / P1 |
| `DTC-AD-GNSS-02` | In-band or out-of-band jamming with C/N0 collapse and AGC saturation | `SWC-AD-GNSS-INT` | RF quarantine, INS dead-reckoning, set `JAM_DETECTED` | `0x19`, `0x22` DID `F7A4` | ASIL-B/D *(illustrative)* / P1 |
| `DTC-AD-GNSS-03` | Spoofing or meaconing confirmed by RF plus INS/map cross-plausibility | `SWC-AD-GNSS-INT` | Discard RF, deassert `TimeValid`, `LOCALISATION_DEGRADED`, security log | `0x19`, `0x22` DID `F7A4` | ASIL-D *(illustrative)* / P0 |
| `DTC-AD-GNSS-04` | RTCM correction signature invalid, replayed or trust anchor expired | `SWC-AD-GNSS-RF` / `SWC-AD-GNSS-INT` | Discard corrections, downgrade RTK, security event | `0x19`, `0x22` DID `F7A3` | SEC / P1 |
| `DTC-AD-GNSS-05` | Correction age stale beyond assumption or RTK ambiguity fix lost | `SWC-AD-GNSS-RF` / `SWC-AD-GNSS-POS` | RTK-fixed to float or code differential downgrade | `0x19`, `0x22` DID `F7A3` | ASIL-B *(illustrative)* / P2 |
| `DTC-AD-GNSS-06` | GNSS/INS innovation divergence or dead-reckoning timer expiry | `SWC-AD-GNSS-POS` | `PVT_UNAVAILABLE`, ODD exit and transition demand via `ECU-AD-ODD` | `0x19`, `0x22` DID `F7A2` | ASIL-D *(illustrative)* / P0 |
| `DTC-AD-GNSS-07` | UTC clock step or rate jump exceeding assumption | `SWC-AD-GNSS-TIME` | Deassert `TimeValid`, reject grandmaster discipline, drift counter | `0x19`, `0x22` DID `F7A5` | ASIL-D *(illustrative)* / P0 |
| `DTC-AD-GNSS-08` | E2E Profile 5 CRC/counter loss or DDS QoS deadline miss on `PvtState` | `SWC-AD-GNSS-POS` | Consumer quarantine, 3-cycle debounce then `LOCALISATION_DEGRADED` | `0x19`, `0x22` DID `F7A2` | ASIL-D *(illustrative)* / P1 |
| `DTC-AD-GNSS-09` | Calibration hash, lever-arm table or signed variant manifest invalid | `SWC-AD-GNSS-DIA` | Retain previous valid calibration, `PVT_UNAVAILABLE`, config DTC | `0x19`, `0x2E`, `0x22` | SEC / ASIL-D *(illustrative)* / P0 |
| `DTC-AD-GNSS-10` | Diagnostic authentication failure or `0x27` attempt to write safety calibration | `SWC-AD-GNSS-DIA` | NRC `0x33`, security-event log, rate-limit timer | `0x29`, `0x27`, `0x19` | SEC / P0 |
| `DTC-AD-GNSS-11` | A/B slot image hash mismatch or UN R156 RXSWIN downgrade attempt | `SWC-AD-GNSS-DIA` | Golden slot rollback, secure boot fail-silent | `0x34`–`0x37`, `0x19` | SEC / P0 |
| `DTC-AD-GNSS-12` | HPC-ADAS thermal or supply derate affecting RF chain integrity | `SWC-AD-GNSS-RF` / `SWC-AD-GNSS-INT` | Shed QM correction parsing, protect safety PVT and `TimeValid` path | `0x19`, `0x22` DID `F7A1` | ASIL-B *(illustrative)* / P2 |

**Diagnostic privilege rule (ISO 14229-1:2026):** `0x27` SecurityAccess is a legacy, rate-limited seed/key gate for non-safety diagnostic reads and must never be the sole authority for `0x2E` calibration writes, lever-arm or trust-anchor changes, or variant manifest updates. Those operations require `0x29` Authentication (HSM-backed certificate/challenge-response) in an extended diagnostic session with role-based authorisation and security-event logging per UN R155 [2025/5] and UN R156 01 series.

**Open calibration items:** (1) OEM HARA/TARA and SOTIF scenario closure to confirm ASIL-B/D *(illustrative)* allocations, FTTI and decomposition tuple per ISO 26262-9:2018; (2) RF chamber jamming margin, AGC/C/N0 thresholds, antenna-current windows and out-of-band rejection *(assumption pending RF hardware)*; (3) correction service authentication scheme, trust-anchor provisioning and RTCM 10403.4 message-set selection *(assumption)*; (4) dual-antenna baseline length, lever-arm calibration and dead-reckoning timers per variant *(assumption)*; (5) E2E DataIDs, SecOC freshness values, DDS QoS profile and SOME/IP service IDs *(illustrative)*; (6) numeric DTC/DID/RID allocation and 1PPS strobe electrical interface *(assumption)*; (7) `ECU-NW-TSYNC` dual-domain hot-standby integration timing and measured gPTP recovery on target silicon (D7 G3).

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET and RF chamber measurement; the PVT path is bounded by the D3 FTTI budget of 100–150 ms *(illustrative)* with localisation-integrity verdict <=20 ms *(illustrative)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| RF capture, antenna supervision and correction decode | `SWC-AD-GNSS-RF` | 0–5 ms *(assumption)* | Drop stale correction frame, set `CORRECTION_UNAUTH` or stale bit |
| Spoof/jam and integrity arbitration | `SWC-AD-GNSS-INT` | 2–4 ms *(assumption)* | Conservative `DEGRADED` verdict, RF quarantine |
| RTK resolve and tight INS coupling | `SWC-AD-GNSS-POS` | 5–8 ms *(assumption)* | Fall back to INS prediction, enlarge accuracy bound |
| ISO 23150-20 / `ara::adi::sensoritf` protect and publish | `SWC-AD-GNSS-POS` | 1–2 ms *(assumption)* | E2E/DDS deadline miss debounce, fail-silent after 3 cycles *(assumption)* |
| 1PPS/ToA gate and `ECU-NW-TSYNC` distribution | `SWC-AD-GNSS-TIME` | <1 ms *(assumption)* | Deassert `TimeValid`, local oscillator holdover and hot-standby domain |
| Independent `SAFETY-ISLAND` localisation check | `ECU-AD-CA` / `ECU-AD-CTRL` | <20 ms *(illustrative)* | ODD exit / transition demand / MRM via `ECU-AD-ODD` and `ECU-AD-ADS` |
| **Total GNSS integrity to ODD verdict** | `ECU-AD-GNSS` + `SAFETY-ISLAND` | **<=40 ms *(illustrative)* of the 100–150 ms FTTI budget** | Preserves margin for D2/D1 actuation |

---

## Reality Cross-Check

1. **ISO 23150-1:2026 / -20:2026 scope.** [ISO 23150-1:2026](https://www.iso.org/standard/87975.html) defines general principles and [ISO 23150-20:2026](https://www.iso.org/standard/87976.html) covers supportive and sensor input interfaces (sensor performance, health, calibration and common sensor input), replacing the withdrawn 2021/2023 editions *(catalogued 2026-12-26 in [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md))*. ISO 23150 is a **logical/semantic** interface: RF, coax, antenna supply and RTCM bearer physics are out of scope, so the dual-chain and correction-bearer bindings here are `DERIVED` engineering choices *(assumption)*. AUTOSAR AP R24-11 maps these signals into `ara::adi::sensoritf` non-platform services whose capability vector and optional signals are fixed at **design time** ([AUTOSAR AP SWS Sensor Interfaces](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf), retrieved `accessed 2026-12-26`); `SWS_ADI_00005` requires consumers to process sensor data by the **package timestamp, not arrival time**, and ADI does not support sensor control or calibration, so antenna/correction calibration must route through UDS `0x31` / OEM service.
2. **RTCM correction standard version.** [RTCM publications](https://www.rtcm.org/publications) and [RTCM standards](https://www.rtcm.org/rtcm-standards) (retrieved `accessed 2026-12-26`) list **RTCM Standard 10403.4 (2023-12-01)** with downloadable tables for proprietary message types and SSR provider IDs; the discovery audit cites 10403.3. This dossier treats 10403.4 as the current public DGNSS corrections baseline while leaving message-set selection, corrections authentication and service-provider interoperability as an **Open** calibration item.
3. **IEC 61108-1:2003 scope caveat.** [IEC 61108-1:2003](https://webstore.iec.ch/en/publication/4515) (retrieved `accessed 2026-12-26`) specifies minimum performance, test methods and required test results for **shipborne GPS receiver equipment** based on IMO resolutions, not an automotive GNSS ECU standard. It is therefore cited as a foundational receiver-performance reference only; automotive qualification remains ISO 16750-2:2023, UN R10 07-series EMC, OEM RF chamber and ISO 21448:2022 scenario validation.
4. **gPTP grandmaster reality (D7 G3).** [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) G3 rejects the 01c single-GNSS GM + BMCA-only failover model: IEEE 802.1ASdm-2024 / 802.1AS-2025 add dual-domain hot standby, interworking function, drift-tracking TLV and time-integrity skew rejection, with a field report of **180 ms measured gPTP recovery against a 50 ms assumed budget**. Consequently `ECU-AD-GNSS` does **not** own grandmaster election or holdover; it owns only the validated 1PPS/ToA discipline gate, while `ECU-NW-TSYNC` owns dual-domain hot standby and measured recovery budgets.
5. **Safety and SOTIF boundary.** [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) Clause 5.4.9 / Table 1 constrains ASIL decomposition and dependent-failure analysis; an ASIL-D label on `HPC-ADAS` is not granted by the partition alone, so the `SAFETY-ISLAND` localisation-sufficiency evaluator is mandatory for L3. [ISO 21448:2022](https://www.iso.org/standard/77490.html) governs functional insufficiencies without an E/E fault (multipath, attenuation, sensor limits) and explicitly excludes cybersecurity threats and hazards directly caused by sensor technology; spoofing is handled under ISO/SAE 21434 and UN R155 [2025/5], while ODD definition and scenario evaluation use ISO 34503:2023 and ISO 34505:2025.
6. **Production reality and authority split.** `ECU-AD-GNSS` is an architecture-level **virtual ECU partition on `HPC-ADAS`**, not a separate metal box, and its roof antenna/front-end stays at the rim per G2. Multi-band RTK and tight INS coupling are production-proven in ADAS/ADS stacks but the specific RF chain count, correction authentication scheme and dead-reckoning timer remain `Production-emerging` *(assumption)*. [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf) ADS/MRM obligations and [UN R152 Supp. 6](https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf) AEBS/ADS mutual exclusion require that localisation loss escalate to ODD exit and MRM, never to an unverified actuator command.
7. **Diagnostic and update governance.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) separates `0x27` SecurityAccess from `0x29` Authentication; safety calibration and correction trust anchors require `0x29` with HSM-backed challenge-response. UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) bind firmware, calibration and RXSWIN to CSMS/SUMS anti-downgrade controls.
8. **Retrieval transparency.** During this session `websearch` returned HTTP 429 (4 attempts); `ctx_index` fallback successfully retrieved the RTCM publications/standards pages, IEC 61108-1 product page and two AUTOSAR R24-11 primary PDFs (`accessed 2026-12-26`). ISO, IEEE and UNECE URLs are carried from the repository's 2026-12-26 evidence corpus where direct re-fetch returned HTTP 403; their standard titles and scope statements are not independently re-quoted beyond that corpus.
9. **Neutrality.** No exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used only as the neutral HMI domain substring.

---

## References

1. ISO 23150-1:2026 — Road vehicles — Data communication between sensors and data fusion unit for automated driving functions — Part 1: General information and principles: https://www.iso.org/standard/87975.html — accessed 2026-12-26.
2. ISO 23150-20:2026 — Supportive and sensor input interfaces (sensor performance, sensor health, calibration and common sensor input): https://www.iso.org/standard/87976.html — accessed 2026-12-26.
3. RTCM — Published Standards and Publications (DGNSS standards, RTCM Standard 10403.4 dated 2023-12-01, proprietary message types and SSR provider ID tables): https://www.rtcm.org/publications · https://www.rtcm.org/rtcm-standards — accessed 2026-12-26.
4. IEC 61108-1:2003 — Maritime navigation and radiocommunication equipment and systems — GNSS — Part 1: GPS receiver equipment — Performance standards, methods of testing and required test results (shipborne scope): https://webstore.iec.ch/en/publication/4515 — accessed 2026-12-26.
5. AUTOSAR AP R24-11 — Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SensorHealthInformationInterface`, `SensorTimeSync`, `SensorExternalDisturbed`, capability vector, `SWS_ADI_00005`): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26.
6. AUTOSAR FO R24-11 — Explanation of Time Sensitive Network features (IEEE 802.1AS gPTP profiling, Qbv/Qci/CB, AVB +/-500 ns link target): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
7. AUTOSAR FO R24-11 — E2E Protocol Specification and Requirements on E2E (Profile 5 counter/CRC-16, detection-only semantics): https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf — accessed 2026-12-26.
8. AUTOSAR R26-11 release (published 2026-12-01) and AP EXP Platform Design (mixed-criticality partitioning and SEooC caveats): https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf — accessed 2026-12-26.
9. IEEE Std 802.1AS-2025 (gPTP) and IEEE 802.1ASdm-2024 (Hot Standby and Clock Drift Error Reduction, dual-domain IWF and drift TLV): https://standards.ieee.org/standard/802_1AS-2025.html · https://ieeexplore.ieee.org/document/10707145 — accessed 2026-12-26.
10. ISO 26262-3:2018 (HARA and Safety Goals), ISO 26262-6:2018 (software product development) and ISO 26262-9:2018 Clause 5.4.9 / Table 1 (ASIL decomposition, coexistence and dependent failures): https://www.iso.org/standard/68385.html · https://www.iso.org/standard/68398.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
11. ISO 21448:2022 — Safety of the intended functionality (SOTIF); ISO 34503:2023 (ODD taxonomy); ISO 34505:2025 (scenario-based evaluation): https://www.iso.org/standard/77490.html · https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html — accessed 2026-12-26.
12. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html — accessed 2026-12-26.
13. UNECE UN Regulation No. 157 Rev.1 (ALKS, transition demand and MRM) and UN R152 Supplement 6 draft (AEBS/ADS mutual exclusion): https://unece.org/sites/default/files/2025-06/R157r1e.pdf · https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26.
14. UN R155 [2025/5] (CSMS) and UN R156 01 series (SUMS, in force 2026-06-04); ISO 24089:2023 (software update engineering): https://unece.org/sites/default/files/2025-05/ECE-TRANS-WP.29-2025-05e.pdf · https://www.iso.org/standard/80623.html — accessed 2026-12-26.
15. UN R10 07-series EMC and ISO 16750-2:2023 — Road vehicles — Environmental conditions and electrical testing — Part 2: Electrical loads: https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf · https://www.iso.org/standard/76119.html — accessed 2026-12-26.
16. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` SecurityAccess vs `0x29` Authentication); ISO 13400 DoIP: https://www.iso.org/standard/87962.html · https://www.iso.org/standard/80885.html — accessed 2026-12-26.
17. ETSI TS 102 941 / TS 103 097 / TS 103 601 — ITS trust management, security header and certificate formats, and certificate revocation: https://www.etsi.org/deliver/etsi_ts/102900_102999/102941/02.02.01_60/ts_102941v020201p.pdf · https://etsi.org/deliver/etsi_ts/103000_103099/103097/02.02.01_60/ts_103097v020201p.pdf · https://www.etsi.org/deliver/etsi_ts/103600_103699/103601/02.01.01_60/ts_103601v020101p.pdf — accessed 2026-12-26.
18. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md), [discovery audit](../audits/missing-ecu-discovery.md).
