# SWC-D1-OBM-INDUCE

**Parent ECU:** `ECU-D1-OBM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-d1-obm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d1-obm.md).

### 6.5 `SWC-D1-OBM-INDUCE` — Driver Warning, 2,400 km Ladder and Start-Prevention Interlock

**ASIL:** B *(illustrative pending OEM HARA)* on the standstill/start-prevention interface; QM (legislated) on Annex 5 warning policy · **Partition:** AUTOSAR CP R24-11 ASIL-B interface partition on `ECU-PT-ECM`/`PCM` · **Function:** escalate driver warnings and request standstill-only start prevention after 2,400 km without repair, with fail-safe against unintended in-motion torque intervention.

#### Block architecture

```mermaid
flowchart LR
    ST["OBM Error status from STATUS"] --> LAD["Distance to inducement and warning ladder"]
    LAD --> MSG["Driver warning stage and text request"]
    MSG --> HMI["HPC COCKPIT display only"]
    LAD --> INTER["Independent standstill and Park Neutral check"]
    INTER --> DUAL["Dual inverted start prevention enable"]
    DUAL --> ECM["ECU PT ECM start interlock"]
    SUP["Supply and WdgM supervision"] --> DUAL
    DUAL -->|"mismatch or moving"| SAFE["No intervention and InducementInterlockFault"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["InduceLadder_Run 100 ms"] --> ERR["OBM status Error confirmed"]
    ERR -->|no| CLEAR["No warning escalation and no start prevention"]
    ERR -->|yes| DIST["Distance since first Error vs ladder threshold"]
    DIST -->|"below warning stage"| WARN1["Issue stage 1 driver warning"]
    DIST -->|"above 2400 km no repair"| ARM["Arm start prevention request"]
    ARM --> SPD["Vehicle speed below threshold and Park or Neutral"]
    SPD -->|no| SAFE["Deny start prevention and log interlock fault"]
    SPD -->|yes| INV["Dual inverted enable words agree and WdgM ok"]
    INV -->|no| SAFE
    INV -->|yes| REQ["Issue StartPreventionReq to ECM with E2E"]
    WARN1 --> OUT["Publish ObmInducementStage to HMI"]
    REQ --> OUT
    CLEAR --> OUT
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant STATUS as "SWC D1 OBM STATUS"
    participant INDUCE as "SWC D1 OBM INDUCE"
    participant VSSD as "ASIL D standstill and speed path"
    participant HMI as "HPC COCKPIT display"
    participant START as "ECU PT ECM start interlock"
    STATUS->>INDUCE: "ObmStatus Error and distance since first Error"
    INDUCE->>HMI: "Escalating driver warning stage and text ID"
    alt 2400 km exceeded and repair not registered
        INDUCE->>VSSD: "Independent standstill validation request"
        VSSD-->>INDUCE: "Speed and gear state with E2E"
        alt Standstill valid and dual inverted enable agrees
            INDUCE->>START: "StartPreventionReq with E2E and inverted enable"
            START-->>INDUCE: "Interlock applied at next start attempt"
        else Moving or enable mismatch
            INDUCE->>START: "No intervention request"
            INDUCE->>INDUCE: "InducementInterlockFault Dem event"
        end
    else Below threshold or repair authenticated
        INDUCE->>HMI: "Warning stage cleared"
    end
```

#### State / timing view (100 ms interlock cage)

```mermaid
stateDiagram-v2
    [*] --> NO_INDUCEMENT
    NO_INDUCEMENT --> WARNING_STAGE : obm_error_matured
    WARNING_STAGE --> LADDER_ESCALATED : distance_threshold_crossed
    WARNING_STAGE --> NO_INDUCEMENT : authenticated_repair
    LADDER_ESCALATED --> ARMED : 2400km_no_repair
    ARMED --> START_PREVENTED : standstill_validated_and_dual_enable_ok
    ARMED --> FAIL_SAFE : motion_detected_or_enable_mismatch
    START_PREVENTED --> NO_INDUCEMENT : authenticated_repair_reset
    FAIL_SAFE --> WARNING_STAGE : interlock_fault_cleared
```

| Aspect | Specification |
|---|---|
| Inputs | `ObmStatus_Nox/Pm`, `Odometer_km`, `DistanceSinceError_km`, `VehicleSpeed_kph`, `TransmissionPosition`, `SupplyVoltage_V`, `WdgM_Status` |
| Outputs | `ObmInducementStage`, `DistanceToInducement_km`, warning text ID to `HPC-COCKPIT`, `StartPreventionReq` to `ECU-PT-ECM`, dual-inverted enable, `InducementInterlockFault` |
| Scheduling | 100 ms interlock cage *(illustrative)*; WCET 1.0 ms *(assumption)*; FTTI 2 s warning *(assumption)*; start prevention evaluated only at standstill >= 1 s *(assumption)* |
| Calibration | Annex 5 warning ladder stages, 2,400 km no-repair start prevention *(UNECE 2026-03-11 press release)*, standstill speed threshold *(illustrative)* |
| Failure modes | Spurious start denial while in motion, HMI display dead, standstill signal stuck-at, dual-inverted enable mismatch, supply dip |
| DTC / UDS | Local Dem `InducementInterlockFault`; UDS `0x19` / `0x31` induced-fault test at standstill with `0x29` Authentication or `0x27` SecurityAccess |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `P20EE` SCR NOx conversion below threshold | Downstream NOx above homologated limit after maturity | **`ECU-D1-OBM` on `ECU-PT-ECM`/`PCM` only** using `ECU-PT-SCR` raw evidence | NOx OBM status `Error`; `ECM` torque derate and MIL per UN R154/UN R83; Annex 5 warning/inducement | Unencrypted OBD + time-resolved NOx at standard port; `ECU-PT-SCR` supplies raw evidence only (`G-03`) |
| `P204F` DEF system performance / empty / quality | `DefAvailable` false or DEF quality out of range after maturity | **`ECU-D1-OBM` on `ECU-PT-ECM`/`PCM` only** | Dosing inhibited by `ECU-PT-SCR`; `ECM` MIL/inducement | IUPR and OBDonUDS `0x19` served by `ECU-D1-OBM` |
| `P2BA9` NOx exceedance inducement *(illustrative family)* | Persistent NOx exceedance / DEF depletion | **`ECU-D1-OBM` on `ECU-PT-ECM`/`PCM` only** | 2,400 km ladder to start prevention at standstill *(UNECE press release)* | `ECU-D1-OBM` owns driver warning and harmonised inducement |
| `ObmEvidenceInvalid` (local Dem) | E2E/SecOC failure, stale frame or plausibility conflict for > 300 ms *(illustrative)* | `SWC-D1-OBM-EVID` | Fail-silent: withhold `Normal` claim, retain last authenticated status | UDS `0x19` local Dem; DID `0xF5A0` *(illustrative)* |
| `IuprIntegrityFault` (local Dem) | NvM CRC, dual-inverted enable or read-back mismatch | `SWC-D1-OBM-IUPR` | Freeze counters; never fabricate ratio; deny unauthenticated clear | UDS `0x19`; DID `0xF5A1`; clear only after `0x29`/`0x27` |
| `EvpDigestMismatch` (local Dem) | EVP object set inconsistent with stored integrity digest | `SWC-D1-OBM-EVP` | Withhold EVP snapshot and log security event | UDS `0x19`; DID `0xF5A2`; append-only journal preserved |
| `InducementInterlockFault` (local Dem) | Start-prevention request with speed nonzero, standstill invalid or inverted enable mismatch | `SWC-D1-OBM-INDUCE` | No start-prevention request; no in-motion torque intervention; ASIL-B safe state | UDS `0x19`; RID `0x0310` standstill self-test with `0x29`/`0x27` |
| `ComplianceOwnershipViolation` (local event) | ZCU or HPC attempts to assert OBM status, MIL, IUPR, OBD-port data or inducement | `SWC-D1-OBM-STATUS` / `SWC-D1-OBM-EVP` firewall | Request denied; event mirrored to IDS | Enforces `G-03`, `G-12`, `G-11`, `G-15` |

---

## Reality Cross-Check

1. **G-03 / G-12 — legal ownership boundary and why `ECU-D1-OBM` is a distinct canonical ID.** The D1 web-evidence [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) records that UN R154 §5.10 and UN R83 §4.10 require OBD over the entire vehicle life with unencrypted in-use-performance data, and UN R180 §7.8 adds time-resolved NOx and auxiliary signals at the standard OBD port. [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 1 and §3 anchor UN R180 OBM/EVP to [UNECE press release 2026-03-11](https://unece.org/environment/press/new-un-regulation-will-ensure-lifetime-monitoring-vehicle-pollution), [ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf) §7.3 OBM status `Normal`/`Intermediate`/`Error` and Annex 5 warnings/inducement, and [UN R83 Annex 11](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) IUPR 0.1 floor. Zone-hosted emissions actuators cannot own type-approved diagnostics, so `ECU-D1-OBM` is instantiated on homologated `ECU-PT-ECM`/`PCM` and `ECU-PT-SCR` / ZCU nodes remain raw-evidence relays only. `REQ-D1-OBM-DIA-001` and `REQ-D1-OBM-FUN-005` enforce that split.
2. **UN R180 EVP and 2,400 km inducement.** The UNECE press release referenced in the discovery audit defines OBM plus the Environmental Vehicle Passport and a 2,400 km no-repair start-prevention limit. Exact Annex 5 stage timing, warning text, EVP object identifiers and per-market applicability are **type-approval authority and OEM programme decisions** *(assumption)*; the dossier treats the 2,400 km figure as sourced from the discovery anchor and marks all ladder debounce, warning latency and stage distances *(illustrative)*.
3. **IUPR and OBDonUDS migration.** [UN R83 Annex 11](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) supplies the 0.1 in-use-performance floor and numerator/denominator statistical basis; [UN R154 Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) §3.5.2 caps MI activation averaging at 10 driving cycles. [SAE J1979-2:202604 OBDonUDS](https://www.sae.org/standards/j1979-2_202604-e-e-diagnostic-test-modes-obdonuds) and [CARB J1979-2 guidance](https://ww2.arb.ca.gov/sae-j1979-2-guidance) describe the 2027 engine model year migration; exact DID/PID mappings (`0xF5A0`..`0xF5A2`, RID `0x0310`) are *(illustrative)* pending the OEM service database.
4. **ISO 14229-1:2026 diagnostic security split.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI certificate exchange APCE or challenge-response ACR) as distinct services. `REQ-D1-OBM-SEC-003` selects `0x29` preferred with `0x27` fallback for legacy tools, while mandated OBD read-only data stays unencrypted per UN R83/R154/R180.
5. **No SOME/IP in legal OBM or inducement loops and E2E profile selection.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) place Signal-to-Service Translation between signal-based CP and SOME/IP AP domains; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) defines Profile 4 and Profile 11; [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) defines PDU-level SecOC MAC and freshness. `REQ-D1-OBM-IF-003` prohibits SOME/IP for OBM, IUPR, EVP and inducement signals.
6. **Safety, security and OTA baseline.** ASIL-B on the inducement/start interlock interface, 2 s warning FTTI, 100 ms acquisition cage, WCET and FFI figures are *(illustrative)* or *(assumption)* pending OEM HARA/TARA and SEooC-FFI analysis under ISO 26262-9:2018 Clause 5.4.9 / Table 1; ISO 21448:2022 SOTIF is not the primary hazard basis for this QM-legislated function but informs false-negative OBM status detection *(assumption)*. UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) govern CSMS/SUMS, signed OBM datasets and RXSWIN treatment.
7. **Catalogue deviations and calibration ledger.** `ECU-D1-OBM` is a `DERIVED` Wave B addition absent from the 153-entry [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md); it is allocated to the existing `EDGE-LOCAL` homologated `ECU-PT-ECM`/`PCM` host rather than an invented physical ECU. Open calibration ledger: NOx/PM OBM deterioration thresholds, `Intermediate`/`Error` debounce cycles, IUPR specific/general denominator definitions, EVP object ID set and digest scheme, Annex 5 ladder stage distances and warning text, `StandstillSpeed_kph`, `EvidenceWindow_ms`, `NoxMaxSlope_ppmPerS`, `OdometerMaxJump_km`, and DID `0xF5A0`..`0xF5A2` / RID `0x0310` allocation *(all illustrative or assumption)* require type-approval authority and OEM sign-off before production release.
8. **Live web verification limitation.** Two `websearch` calls and primary-URL fetches for UN R180 OBM/EVP and ISO 14229-1:2026 returned HTTP 429 / 403 during this session; all regulatory figures above are carried from the repository's 2026-12-26 web-verified primary-source corpus ([missing-ecu-discovery.md](../audits/missing-ecu-discovery.md), [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md), `ecu-pt-ecm.md`, `ecu-pt-scr.md`) and the real primary URLs listed below. Direct clause-level re-verification of WP.29/2026/157 Annex 5 and the UNECE press release text remains an open calibration gap.

---

## References

All sources accessed **2026-12-26**:

1. UNECE, Press release: New UN Regulation will ensure lifetime monitoring of vehicle pollution (OBM, EVP, 2,400 km start prevention) — https://unece.org/environment/press/new-un-regulation-will-ensure-lifetime-monitoring-vehicle-pollution (accessed 2026-12-26)
2. UNECE, Proposal for a new UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data (ECE/TRANS/WP.29/2026/37) — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
3. UNECE, Proposal for Supplement 1 to UN Regulation No. 180 (OBM) (ECE/TRANS/WP.29/2026/157), §7.3 and Annex 5 — https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf (accessed 2026-12-26)
4. UNECE, UN Regulation No. 83 (R083r5am17e), OBD and Annex 11 IUPR — https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf (accessed 2026-12-26)
5. UNECE, UN Regulation No. 154 [2026/1130], criteria emissions, WLTP and OBD Annex C5 — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202601130 (accessed 2026-12-26); UN R154 Annex C5 — https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf (accessed 2026-12-26)
6. SAE J1979-2:202604 — E/E Diagnostic Test Modes: OBDonUDS — https://www.sae.org/standards/j1979-2_202604-e-e-diagnostic-test-modes-obdonuds (accessed 2026-12-26)
7. California Air Resources Board, Guidance for Engines Using the SAE J1979-2 (OBDonUDS) Protocol — https://ww2.arb.ca.gov/sae-j1979-2-guidance (accessed 2026-12-26)
8. SAE J2012:202509 — Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
9. ISO 15031-6:2015 — Road vehicles — Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html?browse=tc (accessed 2026-12-26)
10. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` SecurityAccess and `0x29` Authentication) — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
11. ISO 26262-3:2018 — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
12. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
13. ISO 26262-9:2018 — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses, Clause 5.4.9 / Table 1 — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
14. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
15. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
16. UN Regulation No. 155 [2025/5] — Cybersecurity and Cybersecurity Management System — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng (accessed 2026-12-26)
17. UN Regulation No. 156 01 series — Software Updates and Software Update Management System — https://unece.org/transport/documents/2023/03/standards/un-regulation-no-156-software-updates-and-software-update (accessed 2026-12-26)
18. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
19. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
20. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
21. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
22. UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — EMC — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
23. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
