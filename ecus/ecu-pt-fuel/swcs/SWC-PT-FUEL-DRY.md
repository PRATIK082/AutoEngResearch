# SWC-PT-FUEL-DRY

**Parent ECU:** `ECU-PT-FUEL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fuel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fuel.md).

### 6.4 `SWC-PT-FUEL-DRY` — `DryRunProt_SW` (Dry-Run, Stall and Safe-State Supervision)

**Role (ASIL-B *(illustrative)*):** Detects dry-run, pump stall, current-ratio deviation and over-temperature, enforces bounded retry and coordinates crash hard-wire cut and diagnostic reporting. Traces `REQ-PT-FUEL-FUN-004`, `REQ-PT-FUEL-SAF-001`, `REQ-PT-FUEL-SAF-002`, `REQ-PT-FUEL-SAF-004`.

**Diagram 16 — Block architecture.**

```mermaid
flowchart LR
    CUR["Pump current and duty"] --> SIG["Feature extraction: current error ratio and duty error ratio"]
    LEV["Level percent and valid flag"] --> DRY["Dry run and stall detector"]
    SIG --> DRY
    THERM["Tank and driver temperature"] --> OVT["Thermal derate"]
    DRY --> RETRY["Bounded retry counter"]
    OVT --> RETRY
    CRASH["Crash hard wire cut"] --> LATCH["Safe state latch"]
    RETRY -->|"Limit exceeded"| LATCH
    LATCH --> PWM["PumpPwm_SW disable"]
    LATCH --> DEM["Dem P0230 and safe state report to ECM"]
```

**Diagram 17 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["12.5 ms dry run supervision tick"] --> CRASH{"Crash or rollover hard wire active"}
    CRASH -- "Yes" --> OFF["Latch pump off and report hazard cut"]
    CRASH -- "No" --> DRY{"Level low or current below dry floor"}
    DRY -- "Yes" --> RETRY{"Retry count below calibrated cap"}
    RETRY -- "Yes" --> CLAMP["Clamp duty and schedule bounded retry"]
    RETRY -- "No" --> OFF
    DRY -- "No" --> TEMP{"Driver or fuel temperature above derate"}
    TEMP -- "Yes" --> CLAMP
    TEMP -- "No" --> OK["Allow normal pump operation"]
    OFF --> ECM["Report fault and passive safe state to ECM"]
```

**Diagram 18 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant SIG as "Pump current and level signals"
    participant DRY as "DryRunProt_SW"
    participant PWM as "PumpPwm_SW"
    participant CRASH as "Crash hard wire line"
    participant ECM as "ECU PT ECM or PCM"
    SIG->>DRY: "Current ratio duty ratio level percent"
    DRY->>DRY: "Dry run stall and thermal classification"
    alt Dry run confirmed and retry cap reached
      DRY->>PWM: "Disable pump output"
      DRY-->>ECM: "Fuel starvation fault and freeze frame"
    else Crash signal asserted
      CRASH->>PWM: "Hardware power stage disable"
      DRY-->>ECM: "Crash fuel cut confirmation"
    else Normal
      DRY-->>PWM: "Allow duty within thermal cap"
    end
```

**Diagram 19 — State view.**

```mermaid
stateDiagram-v2
  state "ARMED" as ARMED
  state "MONITORING" as MONITORING
  state "DUTY_CLAMPED" as DUTY_CLAMPED
  state "RETRY_CAP" as RETRY_CAP
  state "PUMP_DISABLED" as PUMP_DISABLED
  [*] --> ARMED
  ARMED --> MONITORING: "Engine running and pump enabled"
  MONITORING --> DUTY_CLAMPED: "Over temperature or low level warning"
  DUTY_CLAMPED --> MONITORING: "Thermal and level recovered"
  MONITORING --> RETRY_CAP: "Dry run or stall detected"
  DUTY_CLAMPED --> RETRY_CAP: "Dry run persists"
  RETRY_CAP --> PUMP_DISABLED: "Retry cap exhausted or crash cut"
  PUMP_DISABLED --> ARMED: "Diagnosed reset with fuel available"
```

**Inputs / outputs, scheduling and calibration (`MOD-FUEL-004`).**

| Item | Detail |
|---|---|
| Inputs | Pump current, measured duty, level percent and validity, tank/driver temperature, crash hard-wire status |
| Outputs | `Pump_Disable_Req`, `Duty_Therm_Cap`, `DryRun_Fault`, Dem events, `SafeState_Report` to ECM |
| Scheduling | 12.5 ms runnable *(illustrative)*; crash cut hardware-backed |
| Calibration *(illustrative)* | Current error ratio and duty error ratio thresholds for brushless ERFS fault signatures, dry-run floor, retry cap, thermal derate start/trip |
| Failure modes and DTC/UDS | Dry run, stall, motor resistance increase, pressure sensor bias induced over-duty → clamp or disable and report to ECM; `0x19`/`0x22`, `0x27` SecurityAccess for calibration writes |

### 6.5 MISRA C:2025 / CERT C-oriented SWE.4 pattern (`UTP-FUEL-004`)

```c
#include <stdint.h>
#include "Dem.h"
#include "PumpPwm_SW.h"

#define FUEL_DUTY_MAX_PCT 100U
#define FUEL_LIMP_DUTY_PCT 50U

/* Bounded duty saturation and fail-safe timeout (SWE4-FUEL-001). */
uint8_t PumpPwm_ApplyCommand(const uint8_t cmd_duty_pct,
                             const uint8_t e2e_status,
                             const uint8_t hw_trip,
                             uint8_t *const out_duty_pct)
{
    uint8_t applied = 0U;
    if (out_duty_pct == NULL) {
        return 1U;
    }
    if (hw_trip != 0U) {
        applied = 0U;
        (void)Dem_SetEventStatus(DEM_E_FUEL_PUMP_CIRCUIT, DEM_EVENT_STATUS_FAILED);
    } else if (e2e_status != 0U) {
        applied = FUEL_LIMP_DUTY_PCT; /* Passive-safe limp; ECM detects link loss. */
    } else if (cmd_duty_pct > FUEL_DUTY_MAX_PCT) {
        applied = FUEL_DUTY_MAX_PCT; /* CERT C INT30-C style explicit bound. */
    } else {
        applied = cmd_duty_pct;
    }
    *out_duty_pct = applied;
    return (hw_trip != 0U) ? 1U : 0U;
}
```

*Static-analysis notes:* no dynamic allocation, explicit `NULL` check (CERT C EXP34-C), bounded range saturation, no integer wrap, static configuration constants, and `Dem_SetEventStatus` return deliberately ignored only on the non-safety reporting path with documented deviation *(assumption)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0230` | Fuel pump primary circuit or ERFS monitoring failure | `PumpPwm_SW`, `DryRunProt_SW` | Pump off or bounded limp; ECM owns MIL | `0x19`, `0x22` DID `0xF42A`, `0x14` |
| `P0231` | Fuel pump control circuit shorted low | `PumpPwm_SW` | Pump off | `0x19`, freeze frame |
| `P0232` | Fuel pump control circuit shorted high | `PumpPwm_SW` | Pump off | `0x19`, freeze frame |
| `P023F` | Fuel pump control circuit open | `PumpPwm_SW` | Pump off | `0x19`, freeze frame |
| `P018B` | Fuel rail pressure sensor performance stuck in range | `PressReg_SW` | Report to ECM; bounded safe pressure mode | `0x19`, `0x31` RID `0x0420` |
| `P018C` / `P018D` | Rail pressure sensor circuit low / high | `PressReg_SW` | Flag sensor invalid to ECM | `0x19`, `0x22` |
| `U0100` | Lost communication with `ECU-PT-ECM` / `PCM` | `PumpPwm_SW`, `DryRunProt_SW` | Bounded limp then passive-safe pump off | `0x19`, freeze frame |
| `U0293` | SecOC/E2E freshness or CRC failure | `PumpPwm_SW` | Fail-silent rejection; no duty increase | `0x19`, `0x27` SecurityAccess |
| `P1A40` | Dry-run retry cap or over-temperature shutdown *(illustrative)* | `DryRunProt_SW` | Pump disabled until diagnosed reset | `0x19`, `0x31` RID `0x0421` |
| `P1A41` | Calibration-write authentication or SecurityAccess failure *(illustrative)* | `PumpPwm_SW` | Reject write; retain signed calibration; no duty increase | `0x27` SecurityAccess vs `0x29` Authentication per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **Gap `G-02` — FIC production integration and its consequence for `ECU-PT-FUEL`.** The web-evidence ledger records that series passenger-car ECM integrates injector/ignition pre-drivers, supplies and CAN FD in one unit, so a standalone `ECU-PT-FIC` ASIL-D injection ECU is a production contradiction [S-32][S-34][S-35]. This dossier honours `G-02` by explicitly excluding injection timing, ignition pre-driver and rail-pressure closed-loop authority from `ECU-PT-FUEL`: the fuel module is a zonal pump/level actuator supervised by the homologated `ECU-PT-ECM` / `PCM`, and the same integrated controller owns both low-pressure pump demand and high-pressure injection control. The `ECU-PT-FIC` dossier (owned separately) carries the full merge-vs-motorsport disposition.
2. **Gap `G-03` — OBD/MIL/IUPR ownership cannot be zonally offloaded.** UN R154 §5.10 and UN R83 §4.10 require OBD detection over vehicle life with unencrypted in-use-performance data available to authorities and independent operators, and UN R180 §7.8 adds time-resolved NOx/OBM data at the OBD port [S-23][S-24][S-25]. ZCU-RL may host the fuel pump driver and LIN/CAN FD actuator interface, but `ECU-PT-ECM` / `PCM` retains MIL logic, IUPR counters, intrusive test decision and standardised P0/P2/P3/U DTC wording per SAE J2012 and ISO 15031-6 [S-26][S-27]. `REQ-PT-FUEL-IF-003` makes this split explicit. UN R180 Annex 5 EEEDWS vehicle-user warnings and inducement ([Supplement 1 ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf)), including ADS-targeted warnings when an ADS feature is active, stay with `ECU-PT-ECM`/`PCM`; `ECU-PT-FUEL` supplies fuel-consumption/level evidence only.
3. **ERFS production control and diagnostics.** Published electronic returnless fuel system descriptions show a pump driver module receiving a duty or pressure request from the engine controller, applying a 25 kHz PWM signal to the pump (example maximum current 15 A), and returning a duty-cycled diagnostic signal on a fuel-pump-monitor line; brushed command duty maps to twice pump duty with a discrete off range, and loss of diagnostic signal or out-of-range duty sets P1233/P1235/P1237-style faults. Brushless ERFS fault-diagnosis literature shows the engine controller deriving commanded pump speed while a tank-zone module generates three-phase PWM, with current error ratio, PWM duty cycle error ratio and pressure-sensor bias signatures used to isolate motor resistance increase and sensor bias. This dossier uses those mechanisms without adopting any single platform's numeric threshold as normative; all calibration values remain *(illustrative)*.
4. **ISO 21448:2022 (SOTIF) applicability.** Fuel starvation from a plausible but incorrect level estimate, or excessive pump duty from a biased rail-pressure sensor without an E/E fault, is an intended-functionality hazard. `HAZ-FUEL-001` therefore pairs ISO 26262 safety goals with a SOTIF triggering-condition analysis of level slosh, sensor bias and duty-to-pressure model error; mitigation uses independent current-based dry-run detection and ECM-owned pressure supervision.
5. **Quiescent reality (`G-14`) and environmental scope.** Catalog D1 quiescent values of 2–5 mA are ~20–80× higher than sourced engine-management SBC standby of 60–140 µA and ~100 µA low-IQ buck class [S-48]; `REQ-PT-FUEL-ENV-003` re-baselines standby accordingly. UN R10 immunity contributes to the ISO 26262 external environment, while ISO 16750-1/-2 exclude EMC, so `REQ-PT-FUEL-ENV-001` and `REQ-PT-FUEL-ENV-002` are kept separate.
6. **Open calibration and verification ledger.** `Pump_Duty_Max_Pct`, `PWM_Carrier_kHz`, `Duty_Slew_Pct_per_ms`, `Overcurrent_Trip_A`, `DryRun_Current_Floor_A`, `Level_Slosh_Gain`, `Limp_Duty_Pct`, `Limp_Timeout_ms`, `FRP_Low_V`, `FRP_High_V`, `Intrusive_dP_kPa` and `Auth_Fail_Threshold` are OEM-, sender- and pump-supplier-specific *(illustrative)* and require signed calibration, ERFS HIL fault injection and UN R10/LV 124 evidence before production `**Status**: Approved` release.

---

## References

All sources accessed **2026-12-26**:

1. UN Regulation No. 154 [2026/1130], criteria emissions, WLTP and OBD — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202601130 (accessed 2026-12-26)
2. UN Regulation No. 83, OBD and IUPR data availability — https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf (accessed 2026-12-26)
3. UNECE, Proposal for a new UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
4. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
5. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
6. ISO 15031-6:2015, Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html?browse=tc (accessed 2026-12-26)
7. ISO 21448:2022, Road vehicles — Safety of the intended functionality — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
8. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
9. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
10. UNECE, UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
11. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
12. UNECE, UN R155 / UN R156 01 series, cybersecurity and software updates — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
13. Electronic Returnless Fuel System fuel pump driver module theory and FPM diagnostic duty codes — https://www.scannerdanner.com/media/kunena/attachments/417/fpdmtheory.pdf (accessed 2026-12-26)
14. ASE Advanced Engine Performance Specialist Test L1 Composite Vehicle Type 4 Reference Booklet, FPCM and fuel pressure sensor operation — https://www.laspositascollege.edu/auto/assets/asenatef/L1_CV4_2021_210112_142316.pdf (accessed 2026-12-26)
15. Fault Diagnosis and Isolation for Brushless Electronic Returnless Fuel Systems, PHM Society Conference — https://papers.phmsociety.org/index.php/phmconf/article/download/1122/918 (accessed 2026-12-26)
16. Service information, fuel system control module diagnostics and P018B/P0231/P0232/P023F criteria — https://service-info.gm.com/gsi/mode6/pdf/2013/13OBDG02A%20FSCM%20Diagnostics.pdf (accessed 2026-12-26)
17. Pulse-width modulated fuel pump systems and P0230 diagnostic criteria — https://www.underhoodservice.com/subaru-pulse-width-modulated-fuel-pumps/ (accessed 2026-12-26)
18. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
19. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
20. AUTOSAR FO R24-11, Safety Requirements for Classic and Adaptive Platform — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-26)
21. Analog Devices, Improve Your Automotive ECU Design with a Low-IQ Buck Converter — https://www.analog.com/media/en/reference-design-documentation/design-notes/ds54-improve-your-automotive-ecu-design-with-a-low-iq-buck-converter.pdf (accessed 2026-12-26)
22. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
