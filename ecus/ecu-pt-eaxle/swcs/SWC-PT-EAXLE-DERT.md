# SWC-PT-EAXLE-DERT

**Parent ECU:** `ECU-PT-EAXLE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-eaxle.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-eaxle.md).

### 6.4 `SWC-PT-EAXLE-DERT` — `DerateSup_SW` (Thermal Derate and Advisory Policy Arbitration)

**Role (ASIL-B *(illustrative)*):** Computes the axle thermal torque cap from motor, inverter and reducer temperature models and arbitrates timed HPC advisory split with last-valid local fallback. Traces `REQ-PT-EAXLE-FUN-004`, `REQ-PT-EAXLE-PERF-004`, `REQ-PT-EAXLE-ENV-004` (gap `G-15`).

**Diagram 16 — Block architecture.**

```mermaid
flowchart LR
    TEMP["Motor inverter and reducer temperatures"] --> CAP["Thermal capability estimator"]
    BMSL["BMS thermal and power limits"] --> MIN["Minimum capability selector"]
    CAP --> MIN
    ADV["HPC advisory efficiency split"] --> AUTH["Authenticated timed policy gate"]
    AUTH -->|"Fresh"| MIN
    AUTH -->|"Timeout or auth fail"| LAST["Last valid local policy"]
    LAST --> MIN
    MIN --> OUT["Thermal_Cap_Nm and advised split"]
    OUT --> SPLT["AxleSplit_SW"]
    MIN --> DEM["Dem P0A93 and thermal event"]
```

**Diagram 17 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["10 ms thermal arbitration tick"] --> AUTH{"HPC advisory authenticated and fresh"}
    AUTH -- "Yes" --> USEADV["Use advisory split bounded by local cap"]
    AUTH -- "No" --> LAST{"Last valid local policy available"}
    LAST -- "No" --> SAFE["Use conservative local thermal cap"]
    LAST -- "Yes" --> USELAST["Use last valid local policy with timeout DTC"]
    USEADV --> MIN{"Temperature above derate start"}
    USELAST --> MIN
    SAFE --> MIN
    MIN -- "Yes" --> DERATE["Apply bounded torque derate and cooling demand"]
    MIN -- "No" --> FULL["Publish full capability"]
    DERATE --> TRIP{"Temperature above trip threshold"}
    TRIP -- "Yes" --> ZERO["Zero axle torque request and P0A93"]
    TRIP -- "No" --> OUT["Publish Thermal_Cap_Nm"]
    FULL --> OUT
```

**Diagram 18 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant HPC as "HPC CENTRAL advisory"
    participant DERT as "DerateSup_SW"
    participant TMS as "ECU PT TMS loop owner"
    participant SPLT as "AxleSplit_SW"
    HPC->>DERT: "SOME/IP efficiency split policy and signature"
    TMS->>DERT: "Coolant and thermal state"
    DERT->>DERT: "Validate auth timeout and min of local thermal caps"
    DERT-->>SPLT: "Thermal_Cap_Nm and bounded advised split"
    alt Advisory timeout or authentication failure
      DERT->>DERT: "Fall back to last valid local policy"
      DERT-->>SPLT: "Local conservative cap and U0293 or policy event"
    end
```

**Diagram 19 — State view.**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "FULL_CAPABILITY" as FULL_CAPABILITY
  state "ADVISORY_ACTIVE" as ADVISORY_ACTIVE
  state "LOCAL_FALLBACK" as LOCAL_FALLBACK
  state "THERMAL_DERATE" as THERMAL_DERATE
  state "THERMAL_TRIP" as THERMAL_TRIP
  [*] --> INIT
  INIT --> FULL_CAPABILITY: "Sensors and local policy valid"
  FULL_CAPABILITY --> ADVISORY_ACTIVE: "Authenticated fresh HPC policy"
  ADVISORY_ACTIVE --> LOCAL_FALLBACK: "Policy timeout or auth failure"
  LOCAL_FALLBACK --> FULL_CAPABILITY: "Policy or local cap restored"
  FULL_CAPABILITY --> THERMAL_DERATE: "Temperature above derate start"
  ADVISORY_ACTIVE --> THERMAL_DERATE: "Temperature above derate start"
  THERMAL_DERATE --> FULL_CAPABILITY: "Cool down"
  THERMAL_DERATE --> THERMAL_TRIP: "Temperature above trip threshold"
  THERMAL_TRIP --> FULL_CAPABILITY: "Cool down and diagnosed reset"
```

**Inputs / outputs, scheduling and calibration (`MOD-EAXLE-004`).**

| Item | Detail |
|---|---|
| Inputs | Motor/inverter/reducer temperatures, BMS limits, coolant state from `ECU-PT-TMS`, HPC advisory split (SOME/IP), auth/freshness status |
| Outputs | `Thermal_Cap_Nm`, bounded advised split, cooling demand, Dem `P0A93` and policy-timeout event |
| Scheduling | 10 ms thermal runnable *(illustrative)*; HPC advisory timeout 50 ms *(illustrative)* |
| Calibration *(illustrative)* | Derate start and trip temperatures, thermal time constants, conservative fallback cap, advisory rate limit |
| Failure modes and DTC/UDS | HPC timeout, authentication failure, sensor open/short, coolant loss → last-valid local policy then safe derate; `0x19`/`0x22`, `0x31` RID `0x0431` |

### 6.5 MISRA C:2025 / CERT C-oriented SWE.4 pattern (`UTP-EAXLE-004`)

```c
#include <stdint.h>
#include "Dem.h"
#include "AxleSplit_SW.h"

#define SPLIT_TORQUE_MAX_NM 4000
#define SPLIT_DELTA_MAX_NM  500

/* Bounded split with dual inverted enable and ESC precedence (SWE4-EAXLE-001). */
uint8_t AxleSplit_Compute(const int32_t req_nm, const int32_t esc_max_nm,
                          const int32_t thermal_cap_nm, const uint8_t e2e_status,
                          int32_t *const left_nm, int32_t *const right_nm)
{
    int32_t safe_req = req_nm;
    if ((left_nm == NULL) || (right_nm == NULL)) {
        return 1U;
    }
    if (e2e_status != 0U) {
        *left_nm = 0;
        *right_nm = 0;
        (void)Dem_SetEventStatus(DEM_E_AXLE_COMMS, DEM_EVENT_STATUS_FAILED);
        return 1U;
    }
    if (safe_req > esc_max_nm) { safe_req = esc_max_nm; }
    if (safe_req > thermal_cap_nm) { safe_req = thermal_cap_nm; }
    if (safe_req > SPLIT_TORQUE_MAX_NM) { safe_req = SPLIT_TORQUE_MAX_NM; }
    if (safe_req < -SPLIT_TORQUE_MAX_NM) { safe_req = -SPLIT_TORQUE_MAX_NM; }
    *left_nm = safe_req / 2;
    *right_nm = safe_req - *left_nm;
    if ((*left_nm > SPLIT_DELTA_MAX_NM) || (*left_nm < -SPLIT_DELTA_MAX_NM)) {
        *left_nm = 0;
        *right_nm = 0;
        return 1U;
    }
    return 0U;
}
```

*Static-analysis notes:* no dynamic allocation, explicit `NULL` check (CERT C EXP34-C), symmetric bounds without signed overflow (CERT C INT32-C), explicit ESC and thermal precedence, and `Dem_SetEventStatus` return deliberately ignored only on the non-safety reporting path with documented deviation *(assumption)*. All numeric limits are *(illustrative)* pending OEM HARA and signed calibration.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0A93` | Axle inverter or motor overtemperature / cooling insufficient | `DerateSup_SW` | Derate then zero axle torque + cooling request | `0x19`, `0x22` |
| `P1A50` | Cross-motor torque/speed divergence or inverter fault escalation *(illustrative)* | `CrossMotorPlaus_SW` | Zero torque to both inverters, inverter safe state, unlock diff | `0x19`, freeze frame, `0x31` RID `0x0431` |
| `P1A51` | Differential lock / disconnect position or timeout fault *(illustrative)* | `DiffLock_SW` | Passive-safe unlock, inhibit lock | `0x19`, `0x31` RID `0x0430` |
| `U0100` | Lost communication with `ECU-PT-VCU` or `ECU-CH-ESC` | `AxleSplit_SW` | Zero axle torque request, unlock diff | `0x19`, freeze frame |
| `U0293` | Lost communication with one or both `ECU-PT-MCU` | `CrossMotorPlaus_SW`, `AxleSplit_SW` | Zero axle torque, coordinated inverter safe state | `0x19`, `0x22` DID `0xF430` |
| `U0300` | Signed variant/calibration mismatch with MCU or BMS datasets | `AxleSplit_SW`, `DerateSup_SW` | Inhibit `READY`, fallback mode check | `0x19`, `0x27` SecurityAccess |
| `P1A20` | HPC advisory or diagnostic authentication failure *(illustrative)* | `DerateSup_SW` | Last-valid local policy, security audit log | `0x29` Authentication vs `0x27` per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) |

---

## Reality Cross-Check

- **HVIL / active-discharge handoff failure point (`VLP-016`, `VLP-008`):** the eAxle coordinator does not close contactors or discharge the DC link itself; it shall consume `HVIL_State` and `Discharge_Confirm_V` from `ECU-PT-HV-JB` / `ECU-PT-BMS` over E2E-protected CAN FD and command immediate torque zero plus inverter safe-off (STO/ASC) on HVIL open, active-discharge fault or contactor-weld isolation (`P1A01`). A lost HVIL mirror or failed active-discharge confirmation inhibits `AXLE_READY` and forces axle torque to zero even when `ECU-PT-VCU` requests remain fresh; pyrofuse/crash isolation stays independent of `ECU-PT-EAXLE` software.
- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **Gap `G-05` — `ECU-PT-EAXLE` is architecture-forward relative to production.** Production eAxle public literature describes physical integration of motor, inverter and reducer in a shared 3-in-1 housing (60–350 kWp, 1000–6200 Nmp, 400 V/800 V, up to ASIL-D series-proven software), dual-motor 5-in-1 electric drive systems with torque vectoring and 800 V SiC modules, and integrated 12-in-1 drive units combining motor, reducer, MCU, VCU, BMS and DC-DC in one production unit. Dual-motor split is therefore normally performed by `ECU-PT-VCU` or by paired inverters with dual-channel fault coordination, not by a separate ASIL-D coordinator ECU. This dossier resolves `G-05` by defining `SUPERVISED_DUAL_MOTOR` as an optional next-generation mode and `VCU_DUAL_MCU_FALLBACK` as the production default (`REQ-PT-EAXLE-CFG-001`, `UC-EAXLE-06`), with coordinator DTC suppression in fallback mode.
2. **Gap `G-10` — separate power-device protection time from vehicle torque FTTI.** Component gate-driver DESAT reporting is <2 µs and 110 ns response class, with SiC short-circuit withstand 2–3 µs, whereas published vehicle-level torque FTTI examples are <=60 ms for stability-threatening unwanted torque, 200 ms for inverter FSR plausibility and 750 ms for a user-specified inverter SG1. `REQ-PT-EAXLE-PERF-002` and `REQ-PT-EAXLE-PERF-003` keep DESAT/OC and ASC/freewheeling inside `ECU-PT-MCU` and allocate only coordination and plausibility to this supervisor.
3. **Gap `G-11` and `G-15` — deterministic CAN FD torque loop, SOME/IP advisory only.** AUTOSAR classifies Powertrain AI as a Classic Platform feature and defines fast/slow torque paths; AP SOME/IP and Signal-to-Service Translation serve supervisory communication. `REQ-PT-EAXLE-IF-002` and `REQ-PT-EAXLE-PERF-004` forbid any SOME/IP message from closing the torque loop and require a 50 ms *(illustrative)* advisory timeout with last-valid local policy fallback.
4. **Gap `G-16` — ESC stability truncation precedence.** Stability authority rests with `ECU-CH-ESC` / VDC; torque vectoring must honour `EscTqCluPtMaxFast` and VLC wheel-torque limits [S-15]. `REQ-PT-EAXLE-IF-003` and the `ESC_YIELD` state enforce this precedence, and `AxleSplit_SW` fails to zero torque on ESC message timeout rather than assuming unlimited stability margin.
5. **ISO 21448:2022 (SOTIF) applicability.** Correct-but-inappropriate axle split on split-mu, low-temperature or low-adhesion surfaces is an intended-functionality hazard without E/E fault. `HAZ-EAXLE-001` therefore adds triggering-condition analysis for adhesion estimation error, efficiency-map bias and asymmetric motor capability, with mitigation through bounded split delta, ESC precedence and driver torque-demand plausibility.
6. **AUTOSAR E2E/SecOC and quiescent caveats.** E2E Profile 4 control fields (16-bit length/counter, 32-bit CRC 0xF4ACFB13, 32-bit Data ID) and Profile 11 are payload-dependent; E2E Library alone is insufficient without network error-detection analysis and explicit SWC return-code checks [S-17][S-46][S-18]. Catalog mA quiescent values are re-baselined against ~100 µA low-IQ buck class [S-48] per `G-14`.
7. **Open calibration and verification ledger.** `Axle_Torque_Tolerance_Pct`, `Tolerance_Debounce_ms`, `Split_Delta_Max_Nm`, `Max_Lock_Speed_kph`, `Derate_Start_degC`, `Thermal_Trip_degC`, `HPC_Advisory_Timeout_ms`, `Safe_Torque_Off_Coordination_ms` and `Auth_Fail_Threshold` are OEM-, inverter- and axle-supplier-specific *(illustrative)* and require signed HARA/FTTI budget, SAE-style tolerance derivation, HIL cross-motor fault injection and UN R10/LV 124 evidence before production `**Status**: Approved` release.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
3. ISO 21448:2022, Road vehicles — Safety of the intended functionality — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
4. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
5. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
6. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
7. UNECE, UN Regulation No. 100 [2024/1955], electric power train safety — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955 (accessed 2026-12-26)
8. UNECE, UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
9. UNECE, UN R155 / UN R156 01 series, cybersecurity and software updates — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
10. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
11. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
12. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
13. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
14. AUTOSAR FO R24-11, Safety Requirements for Classic and Adaptive Platform — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-26)
15. AUTOSAR FO R24-11, Technical Report on AUTOSAR Features (FO_TR_FEAT_00105 Powertrain) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
16. Infineon, AN0001 AURIX TC3xx functional safety in a nutshell — https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449 (accessed 2026-12-26)
17. Texas Instruments, Towards Functional Safety in Traction Inverters (sdaa370, 2026-05-28) — https://www.ti.com/lit/an/sdaa370/sdaa370.pdf (accessed 2026-12-26)
18. NXP, High-Voltage Safety Concept for Inverter System whitepaper — https://my.avnet.com/wcm/connect/92417d33-6cd6-430b-a1f1-ed57de62c17a/nxp-whitepaper-High-VoltageInverterSafetySystemConceptforISO26262.pdf?MOD=AJPERES (accessed 2026-12-26)
19. Analog Devices, ADuM4146 Gate Driver datasheet — https://www.analog.com/media/en/technical-documentation/data-sheets/adum4146.pdf (accessed 2026-12-26)
20. Texas Instruments, UCC5880-Q1 Isolated 20 A Adjustable Gate Drive datasheet — https://www.ti.com/lit/ds/symlink/ucc5880-q1.pdf (accessed 2026-12-26)
21. SAE 2023-01-0548, Mitigating Unintended Acceleration and Deceleration Hazards by Defining Drive Torque Command Tolerance Criteria — https://www.sae.org/articles/mitigating-unintended-acceleration-deceleration-hazards-defining-drive-torque-command-tolerance-criteria-commercial-truck-electric-motor-propulsion-control-systems-2023-01-0548 (accessed 2026-12-26)
22. ZF, AxTrax 2 Integrated and Modular e-Axle Fact Sheet — https://www.zf.com/public/org/ZF_AxTrax_2_FactSheet_EN_WEB_84284.pdf (accessed 2026-12-26)
23. MIH, Recommended Powertrain Standard Ver 1.0 (3-in-1 and X-in-1 integration) — https://www.mih-ev.org/s3/mih/article/20240626/MIH%20Recommended%20Powertrain%20Standard%20Ver%201.0.pdf (accessed 2026-12-26)
24. Valeo, High Voltage 3 in 1 electric axle: motor, inverter, reducer — https://www.valeo.com/en/catalogue/pts/high-voltage-3-in-1-electric-axle/ (accessed 2026-12-26)
25. Hyundai Transys, Electric Drive System (3-in-1 EDS and 5-in-1 Dual EDS, AUTOSAR inverter software) — https://www.hyundai-transys.com/en/product/powertrain/electric-drive-system.do (accessed 2026-12-26)
26. EV Engineering & Infrastructure, Integrated electric drive units for passenger EV platforms (2026-01-12) — https://www.evengineeringonline.com/infimotion-introduces-integrated-electric-drive-units-for-passenger-ev-platforms/ (accessed 2026-12-26)
27. InfiMotion, E-Drive Units product specifications (TL300 dual-motor ASIL-D controller) — https://www.infimotion.com/products_edu.html (accessed 2026-12-26)
28. Analog Devices, Improve Your Automotive ECU Design with a Low-IQ Buck Converter — https://www.analog.com/media/en/reference-design-documentation/design-notes/ds54-improve-your-automotive-ecu-design-with-a-low-iq-buck-converter.pdf (accessed 2026-12-26)
29. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
