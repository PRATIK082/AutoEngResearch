# SWC-PT-TMS-SAFE

**Parent ECU:** `ECU-PT-TMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tms.md).

### 6.4 `SWC-PT-TMS-SAFE` — Local-Fallback Advertisement and Partition Supervision

**ASIL:** B *(illustrative)* · **Function:** enforce dual-inverted validity, advertise local safe cooling demand on any HPC policy failure, and supervise FFI/WdgM/OTA rollback.

#### Block architecture

```mermaid
flowchart LR
    SUP["WdgM and partition health"] --> INV["Dual inverted validity gate"]
    E2E["E2E and freshness status"] --> INV
    OTA["A B slot and anti rollback"] --> INV
    INV --> FALL["Local fallback advertisement"]
    FALL --> CAN["CAN FD mirror to BMS MCU VCU"]
    FALL --> DEM["Dem and DCM DoIP"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["SafeFallback_Run 10 ms"] --> WDG["Watchdog and partition healthy"]
    WDG -->|no| FALL["Advertise TmsPolicyTimeout force local fallback"]
    WDG -->|yes| INV["Dual inverted validity agrees"]
    INV -->|no| FALL
    INV -->|yes| OTA["Active slot signature and anti rollback OK"]
    OTA -->|no| FALL
    OTA -->|yes| OK["Allow ARB and POLICY GW to publish"]
    FALL --> DEM["Report local Dem and security event"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SUP as "SWC PT TMS SAFE"
    participant ARB as "SWC PT TMS ARB"
    participant BMS as "ECU PT BMS"
    participant MCU as "ECU PT MCU"
    SUP->>SUP: "Check WdgM inverted validity and slot signature"
    alt Any supervisory failure
        SUP->>ARB: "Inhibit policy publication"
        SUP->>BMS: "CAN FD TmsPolicyTimeout E2E P4"
        SUP->>MCU: "CAN FD TmsPolicyTimeout E2E P4"
        Note over BMS,MCU: "Local safe cooling demand and local derate only and torque loop untouched"
    else healthy
        SUP->>ARB: "Publication enable"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> MONITOR
    MONITOR --> ENABLED : all_supervision_ok
    MONITOR --> FALLBACK : failure_detected
    ENABLED --> MONITOR : tick_10ms
    FALLBACK --> MONITOR : fault_cleared_and_signed_slot_ok
```

| Aspect | Specification |
|---|---|
| Inputs | WdgM status, `policy_valid`/`policy_valid_inv`, E2E status, MACsec status, OTA slot signature |
| Outputs | `TmsPolicyTimeout`, `TmsPublishEnable`, local Dem events |
| Scheduling | 10 ms supervision *(illustrative)*; hardware-independent fallback path via CAN FD mirror |
| Calibration | `FallbackAssert_ms` *(illustrative 10 ms)*, `WdgM_Deadline_ms` *(illustrative 50 ms)* |
| Failure modes | Watchdog starvation, stuck validity word, unsigned A/B slot, gateway freeze |
| DTC / UDS | `TmsPolicyTimeout`, `TmsArbitratorConflict`, `TmsFreshnessLoss`; RID `0x0305` only with HVIL open and propulsion inactive |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection SWC | Safe state | UDS / DID / RID |
|---|---|---|---|---|
| `TmsPolicyTimeout` (local Dem) | SOME/IP or CAN FD advisory freshness expired *(illustrative 50 ms)* | `SWC-PT-TMS-POLICY-GW`, `SWC-PT-TMS-SAFE` | D6 local safe cooling demand; `BMS`/`MCU` local derate | `0x19`, DID `0xF4T2`, freeze frame with battery/inverter/coolant temp |
| `TmsArbitratorConflict` (local Dem) | Authority matrix mismatch or two active arbitrators (`G-04`) | `SWC-PT-TMS-ARB`, `SWC-PT-TMS-SAFE` | HPC inhibits policy publication; D6 local loop | `0x19`, DID `0xF4T0`; `0x22` reads `TmsArbitratorId` |
| `TmsFreshnessLoss` (local Dem) | E2E CRC/counter/timeout on ingested thermal signal | `SWC-PT-TMS-ARB`, `SWC-PT-TMS-SAFE` | Exclude failed input; hold last bounded model estimate | `0x19`, `0x14` |
| `TmsModelInvalid` / `TmsModelClamped` (local Dem) | RC model divergence beyond bound *(illustrative 5 deg C)* | `SWC-PT-TMS-MODEL` | Clamp estimate; ARB falls back to raw threshold table | `0x19`, DID `0xF4T1` |
| `TmsServiceDenied` (security event) | SOME/IP request for torque, HVIL or contactor service | `SWC-PT-TMS-POLICY-GW` | Deny and log to IDS mirror; no effect on local loops | `0x29` Authentication preferred over `0x27` SecurityAccess |
| `P0A93` (context mirror in `BMS`) | Thermal management performance insufficient | `ECU-PT-BMS` (owner), `ECU-PT-TMS` (advisory input) | Battery charge/discharge derate | UN R100 driver tell-tale retained by `BMS`; `ECU-PT-TMS` does not suppress |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-04 — deduplication of `ECU-PT-TMS` against D6 thermal ECUs.** The D1 web-evidence [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) states that production battery, inverter and engine cooling loops are closed locally by `ECU-EN-BTHERM`, `ECU-EN-COOLP`, `ECU-EN-HEAT` and engine electronics, while both `ECU-EN-TSUP` and `ECU-PT-TMS` claim central thermal arbitration in the 01c catalogue. This dossier resolves the overlap with a single signed authority matrix (Section 5.3): `ECU-PT-TMS` is the sole HPC policy arbitrator and `ECU-EN-TSUP` is the D6 executor of that policy, never a second independent arbitrator. Local loops remain closed by D6 controllers.
2. **G-11 / G-15 — no SOME/IP in the torque or thermal safety loop.** [AUTOSAR Adaptive Platform overview](https://www.autosar.org/standards/adaptive-platform) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) show that Signal-to-Service Translation bridges Classic signal-based control and Adaptive SOME/IP services; [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) defines powertrain torque interfaces on Classic Platform. [AUTOSAR_ADAPTIVE_AP_RS_CommunicationManagement](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf) requires SOME/IP, SOME/IP-SD and E2E as independent layers, which provide supervision but not a deterministic safety torque loop. `REQ-PT-TMS-IF-004` and `REQ-PT-TMS-SAF-001` therefore bind HPC policy as advisory with a CAN FD fail-safe mirror and local fallback.
3. **UN R100 thermal-propagation authority.** UN R100 [2024/1955] ([EUR-Lex 2024/1955](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955)) and the 05-series supplement proposals require RESS thermal-propagation detection and driver warning (5-minute warning window or 2-hour non-propagation). That warning and the thermal-runaway contactor path belong to `ECU-PT-BMS`; `REQ-PT-TMS-ENV-004` forbids HPC comfort or policy logic from suppressing or delaying it.
4. **ISO 14229-1:2026 diagnostic security.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains distinct `0x27` SecurityAccess and `0x29` Authentication (APCE / challenge-response). `REQ-PT-TMS-SEC-003` specifies `0x29` as preferred for DoIP workshop/OTA authentication with `0x27` legacy fallback; the two are never treated as interchangeable.
5. **Catalogue deviations and calibration ledger.** Catalogue row `USER-09` lists `HPC-CENTRAL` / `S32G / HPC partition` / `SOME/IP, CAN FD gateway` / `ASIL-B` / `HPC`, consistent with `G3`, but does not state: (a) the single-arbitrator deduplication rule versus `ECU-EN-TSUP` (`G-04`); (b) the advisory-only boundary versus `BMS`/`MCU` local derate (`G-15`); (c) the CAN FD fallback mirror ownership; (d) partition CPU/memory budget. Open calibration ledger: `BatteryDerate_Start_degC`, `InverterCoolant_Start_degC`, `DemandRateLimit_PctPerTick`, `PolicyFreshness_Timeout_ms`, `Ack_MissThreshold`, `ModelDivergence_Bound_degC`, `ComfortDefer_SocPct` and `FallbackAssert_ms` *(all illustrative)* require OEM thermal and safety sign-off.

---

## References

All sources accessed **2026-12-26**:

1. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
2. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture (Signal-to-Service Translation) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
3. AUTOSAR — Adaptive Platform overview (SOME/IP, Signal-to-Service Translation) — https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-26)
4. AUTOSAR AP R24-11 — Requirements on Communication Management — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf (accessed 2026-12-26)
5. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
6. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
7. ISO 26262-3:2018 — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
8. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
9. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
10. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
11. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
12. UNECE, UN Regulation No. 100 [2024/1955] — electric power train safety — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955 (accessed 2026-12-26)
13. UNECE, UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
14. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
15. VDA QMC — Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
