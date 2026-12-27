# SWC-PT-SCR-OBM-RELAY

**Parent ECU:** `ECU-PT-SCR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-scr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-scr.md).

### 6.4 `SWC-PT-SCR-OBM-RELAY` — G-03 / G-12 Legal Ownership Firewall and OBM Evidence Relay

**ASIL:** QM *(illustrative)* · **Function:** package time-resolved NOx, DEF and dosing evidence for `ECU-PT-ECM` OBD/OBM/IUPR maturity and prohibit local regulatory output.

#### Block architecture

```mermaid
flowchart LR
    RAW["Time resolved NOx DEF and dosing evidence"] --> AGG["Per trip evidence aggregator"]
    AGG --> OWN["Ownership gate no MIL no IUPR no OBM status"]
    OWN --> E2E["E2E P4 evidence PDU plus SecOC"]
    E2E --> ECM["ECU PT ECM"]
    OWN --> DEM["Local zonal Dem only"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ObmEvidence_Run 100 ms"] --> OWN["Request is local Dem or raw evidence"]
    OWN -->|"MIL or IUPR or OBM status or OBD port"| DENY["Reject and log ownership violation"]
    OWN -->|raw evidence| AGG["Aggregate time resolved NOx and DEF evidence"]
    AGG --> CHECK["E2E and SecOC context valid"]
    CHECK -->|no| DROP["Drop frame and local Dem event"]
    CHECK -->|yes| SEND["Publish raw evidence to ECM"]
    DENY --> DEM["Local compliance event"]
    DROP --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant MOD as "SWC PT SCR NOX MODEL"
    participant TH as "SWC PT SCR DEF THERM"
    participant RELAY as "SWC PT SCR OBM RELAY"
    participant ECM as "ECU PT ECM"
    participant TEST as "Workshop or authority tester"
    MOD->>RELAY: "Time resolved upstream downstream NOx and conversion"
    TH->>RELAY: "DEF level quality and dose evidence"
    RELAY->>ECM: "CAN FD E2E raw evidence PDU"
    ECM->>ECM: "Mature P20EE P204F IUPR and UN R180 OBM status"
    TEST->>ECM: "UDS 0x19 or OBD Classic or SAE J1979-2 OBDonUDS"
    ECM-->>TEST: "Unencrypted OBD OBM and IUPR data"
    Note over RELAY: "ECU PT SCR never answers regulatory OBD service"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> AGGREGATE : tick_100ms
    AGGREGATE --> PUBLISH : evidence_buffered
    AGGREGATE --> VIOLATION : regulatory_output_requested
    PUBLISH --> IDLE : e2e_protected
    VIOLATION --> IDLE : rejection_logged
```

| Aspect | Specification |
|---|---|
| Inputs | `ScrConversion_Pct`, `SCR_NoxUpstream_ppm`, `SCR_NoxDownstream_ppm`, `DefAvailable`, `ScrDoseInhibit`, `ScrActuatorFault` |
| Outputs | `ScrObmEvidence_PDU` to `ECU-PT-ECM` only; no MIL, no IUPR, no OBM status, no OBD port publication |
| Scheduling | 100 ms aggregation *(illustrative)*; event-driven on fault edge; QM partition with FFI from ASIL-B dosing path |
| Calibration | `EvidenceWindow_ms` *(illustrative 100 ms)*, `ObmTrip_Criteria` — maturity owned by `ECU-PT-ECM` homologation dataset |
| Failure modes | Evidence PDU loss, timestamp mismatch, duplicate counter, unauthorised diagnostic write attempting to clear OBM status |
| DTC / UDS | No OBD DTC in this SWC; local `ComplianceOwnershipViolation` event; OBD/OBM/UDS responses served exclusively by `ECU-PT-ECM` |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `P20EE` SCR NOx conversion below threshold | Downstream NOx above homologated limit after maturity | **`ECU-PT-ECM` / `PCM` only** | `ECM` torque derate and MIL per UN R154/UN R83; UN R180 OBM status 'Error' + warning/inducement | Unencrypted OBD + time-resolved NOx via `ECM`; `ECU-PT-SCR` supplies raw evidence |
| `P204F` DEF system performance / empty / quality | `DefAvailable` false or DEF quality out of range after maturity | **`ECU-PT-ECM` / `PCM` only** | Dosing inhibited, `ECM` inducement | IUPR and OBDonUDS `0x19` served by `ECM` |
| `P2BA9` NOx exceedance inducement *(illustrative family)* | Persistent NOx exceedance / DEF depletion | **`ECU-PT-ECM` / `PCM` only** | Harmonised inducement per UN R180 Annex 5 | `ECM` owns driver warning and enforcement |
| `ScrDoseFault` (local Dem) | Dose deviation > 10 pct for > 300 ms *(illustrative)* | `SWC-PT-SCR-DOSE-CTL` | Dosing de-energised closed; `ScrActuatorFault` to `ECM` | UDS `0x19` local Dem only; DID `0xF4C2` |
| `ScrNoxSensorFault` (local Dem) | NOx sensor range/plausibility fault | `SWC-PT-SCR-NOX-MODEL` | Raw `ScrNoxSensorInvalid` to `ECM`; dosing capped by fallback map | `0x19`; DID `0xF4C1` upstream/downstream NOx |
| `ScrZcuHeartbeatLoss` (local Dem) | 3 missed `ZCU_RR_Heartbeat` / 60 ms *(illustrative)* | Zonal supervision on `ZCU-RR` | Passive-safe closed dosing, heater off; `ECM` derate | `0x19` after zonal recovery; no MIL from `ECU-PT-SCR` |
| `ComplianceOwnershipViolation` (local event) | Attempt to assert MIL/IUPR/OBM status or OBD port data from ZCU | `SWC-PT-SCR-OBM-RELAY` | Request denied; event logged to IDS mirror | Enforces `G-03` and `G-12` firewall |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-03 / G-12 — OBD, OBM and IUPR legal ownership.** The D1 web-evidence [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) records that UN R154 [2026/1130] §5.10 and UN R83 §4.10 require OBD over vehicle life with unencrypted in-use-performance data, and UN R180 §7.8 requires time-resolved NOx and auxiliary signals at the standard OBD port. Live web verification on 2026-12-26 confirmed [UNECE ECE/TRANS/WP.29/2026/37](https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf) §7.3.1 OBM monitoring status values 'Normal', 'Intermediate' and 'Error', [Supplement 1 (ECE/TRANS/WP.29/2026/157)](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf) Annex 5 user warnings and harmonised inducement, and [SAE J1979-2:202604 OBDonUDS](https://www.sae.org/standards/j1979-2_202604-e-e-diagnostic-test-modes-obdonuds) with [CARB J1979-2 guidance](https://ww2.arb.ca.gov/sae-j1979-2-guidance) (2027 engine model year transition). Consequently `ECU-PT-SCR` is a **raw-evidence zonal dosing controller**, not a regulatory OBD/OBM authority; `REQ-PT-SCR-DIA-001` and `REQ-PT-SCR-DIA-003` enforce that split.
2. **G-11 — no SOME/IP in the dosing or torque loop.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) defines torque interfaces on Classic Platform, while [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR Adaptive Platform overview](https://www.autosar.org/standards/adaptive-platform) place Signal-to-Service Translation between signal-based CP and SOME/IP AP domains. `REQ-PT-SCR-IF-004` prohibits SOME/IP for all dosing, NOx control and torque signals.
3. **E2E profile selection and SecOC optionality.** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) defines Profile 4 (16-bit counter, 32-bit CRC, 32-bit Data ID, 16-bit length) and Profile 11 (4-bit counter, CRC-8-SAE J1850, 12/16-bit Data ID); [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) defines PDU-level MAC and freshness. Both are optional and selected per PDU by project design.
4. **ISO 14229-1:2026 diagnostic security split.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI certificate exchange APCE or challenge-response ACR) as distinct services; `REQ-PT-SCR-SEC-003` selects `0x29` preferred with `0x27` fallback for legacy tools.
5. **Catalogue deviations and calibration ledger.** Catalogue row `WEB-B` lists `ZCU-RR` / `S32K3` / `CAN FD / LIN` / `ASIL-B` / `ZCU`, consistent with `G2`, but does not specify: (a) the `ECM`/`PCM` legal OBD/OBM/IUPR ownership boundary (`G-03`); (b) UN R180 OBM evidence handoff and SAE J1979-2 migration (`G-12`); (c) passive-safe de-energise-to-close dosing default and heater overtemp cut; (d) µA-class standby contribution versus 2–5 mA legacy quiescent (`G-14`). Open calibration ledger: `DoseSlewRate_gpsPerMs`, `DoseDeviation_Threshold_Pct`, `DoseDeviation_Debounce_ms`, `MinDosingTemp_degC`, `Nh3Storage_Capacity_g`, `Slip_Limit_ppm`, `DefConc_Min/Max_Pct`, `Heater_MaxTemp_degC`, `Heartbeat_Timeout_ms`, `EvidenceWindow_ms` and `P20EE`/`P204F` maturity counters *(all illustrative)* require OEM emissions and zonal sign-off before production release.

---

## References

All sources accessed **2026-12-26**:

1. UNECE, UN Regulation No. 154 [2026/1130] — criteria emissions, WLTP and OBD — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202601130 (accessed 2026-12-26)
2. UNECE, UN Regulation No. 83 — Addendum 82 (R083r5am17e), OBD and IUPR — https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf (accessed 2026-12-26)
3. UNECE, Proposal for a new UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data (ECE/TRANS/WP.29/2026/37) — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
4. UNECE, Proposal for Supplement 1 to UN Regulation No. 180 (OBM) (ECE/TRANS/WP.29/2026/157) — https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf (accessed 2026-12-26)
5. SAE J1979-2:202604 — E/E Diagnostic Test Modes: OBDonUDS — https://www.sae.org/standards/j1979-2_202604-e-e-diagnostic-test-modes-obdonuds (accessed 2026-12-26)
6. California Air Resources Board, Guidance for Engines Using the SAE J1979-2 (OBDonUDS) Protocol — https://ww2.arb.ca.gov/sae-j1979-2-guidance (accessed 2026-12-26)
7. SAE J2012:202509 — Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
8. ISO 15031-6:2015 — Road vehicles — Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html?browse=tc (accessed 2026-12-26)
9. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
10. ISO 26262-3:2018 — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
11. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
12. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
13. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
14. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
15. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
16. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
17. AUTOSAR — Adaptive Platform overview — https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-26)
18. UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
19. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
