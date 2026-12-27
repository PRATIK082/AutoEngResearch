# SWC-PT-HVJB-PYRO

**Parent ECU:** `ECU-PT-HV-JB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hv-jb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hv-jb.md).

### 6.4 `SWC-PT-HVJB-PYRO` — `PyroGuard_SW` (Weld Detection, Pyrofuse and Safe-State Latch)

**Role (ASIL-D *(illustrative)*):** Detects contactor weld from commanded-open contactor voltage decay, latches the minimum-risk state, and commands the independent pyrofuse path where equipped. Traces `REQ-PT-HVJB-SAF-003`, `REQ-PT-HVJB-PERF-004`, `REQ-PT-HVJB-SAF-005` (gap `G-09`).

**Diagram 16 — Block architecture.**

```mermaid
flowchart LR
    OPENCMD["Commanded open state"] --> WELD["Voltage decay and weld debounce"]
    VCONT["Contactor terminal voltage"] --> WELD
    VDC["DC link voltage"] --> WELD
    WELD -->|"Weld confirmed"| LATCH["Safe state latch"]
    PYROEN["Variant pyrofuse present"] --> FIRE["Independent pyrofuse driver"]
    LATCH --> FIRE
    LATCH --> DIS["Active discharge request"]
    LATCH --> RPT["Weld DTC P1A01 and propulsion unavailable"]
    IMD["ISOLATION FAULT OR CRASH SIGNAL"] --> LATCH
```

**Diagram 17 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["Post open monitoring tick"] --> CMD{"Contactor commanded open"}
    CMD -- "No" --> NORM["Continue normal supervision"]
    CMD -- "Yes" --> DEC{"Voltage decayed below threshold"}
    DEC -- "Yes" --> OK["Open confirmed"]
    DEC -- "No" --> TMR{"Near DC link for over weld debounce"}
    TMR -- "No" --> START
    TMR -- "Yes" --> WELD["Latch weld fault and P1A01"]
    WELD --> PYRO{"Pyrofuse equipped and reserve energy OK"}
    PYRO -- "Yes" --> FIRE["Fire pyrofuse and confirm trunk open"]
    PYRO -- "No" --> DIS["Active discharge and inhibit READY"]
    FIRE --> DIS
    DIS --> SAFE["Propulsion unavailable to BMS and VCU"]
```

**Diagram 18 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant CDRV as "ContactorDrv_SW"
    participant PYRG as "PyroGuard_SW"
    participant SENSE as "Contactor voltage and DC link sense"
    participant PYRO as "Independent pyrofuse driver"
    participant BMS as "ECU PT BMS"
    CDRV->>PYRG: "Commanded open transition"
    SENSE->>PYRG: "Contactor terminal voltage and DC link voltage"
    PYRG->>PYRG: "Voltage decay weld debounce"
    alt Weld detected beyond debounce
      PYRG->>PYRO: "Fire pyrofuse on independent reserve supply"
      PYRO-->>PYRG: "Firing current and trunk isolation feedback"
      PYRG->>BMS: "CAN FD E2E weld contained and propulsion unavailable"
      PYRG->>PYRG: "Report P1A01 freeze frame"
    else Voltage decayed normally
      PYRG-->>CDRV: "Open confirmed"
    end
```

**Diagram 19 — State view.**

```mermaid
stateDiagram-v2
  state "ARMED" as ARMED
  state "MONITOR_OPEN" as MONITOR_OPEN
  state "OPEN_CONFIRMED" as OPEN_CONFIRMED
  state "WELD_CONTAINMENT" as WELD_CONTAINMENT
  state "LOCKED_OUT" as LOCKED_OUT
  [*] --> ARMED
  ARMED --> MONITOR_OPEN: "Contactor open command issued"
  MONITOR_OPEN --> OPEN_CONFIRMED: "Voltage decay below threshold"
  MONITOR_OPEN --> WELD_CONTAINMENT: "Near DC link beyond weld debounce"
  WELD_CONTAINMENT --> LOCKED_OUT: "Pyrofuse fired or discharge confirmed"
  OPEN_CONFIRMED --> ARMED: "Next closure cycle"
  LOCKED_OUT --> ARMED: "Hardware replacement and authorised SERVICE reset"
```

**Inputs / outputs, scheduling and calibration (`MOD-HVJB-004`).**

| Item | Detail |
|---|---|
| Inputs | `Contactor_Cmd_State`, `V_Contactor_V`, `V_DCLink_V`, `Weld_Debounce_ms`, `Pyro_Equipped`, `IMD_Status`, crash signal via hard-wired safety line |
| Outputs | `Pyro_Fire_Req`, `SafeState_Latch`, `ActiveDischarge_Req`, Dem `P1A01` freeze frame, `Propulsion_Unavailable` |
| Scheduling | `TASK_SAFETY_2MS` 2 ms *(illustrative)*; weld comparator and pyrofuse firing path hardware-backed |
| Calibration *(illustrative)* | Weld voltage proximity band, weld debounce 100 ms [G-09], pyrofuse firing current and reserve-energy hold time, crash hard-wired assertion threshold *(OEM-specific)* |
| Failure modes and DTC/UDS | Welded main or charge contactor, pyrofuse driver open, reserve supply depleted → active discharge and propulsion unavailable; `0x19`/`0x14`, `0x27` SecurityAccess, RID `0x0312` in `SERVICE` |

### 6.5 MISRA C:2025 / CERT C-oriented SWE.4 pattern (`UTP-HVJB-004`)

```c
#include <stdint.h>
#include "Dem.h"
#include "HvilGuard_SW.h"

/* Dual-inverted safety enable and E2E return-code discipline (SWE4-HVJB-001). */
static uint16_t hv_enable_pos = 0x5A5AU;
static uint16_t hv_enable_inv = 0xA5A5U;

uint8_t HvilGuard_Evaluate(const uint8_t send_win, const uint8_t ret_win,
                           const uint16_t shunt_ma, uint8_t *const hw_disable)
{
    uint8_t rc = 0U;
    if ((hw_disable == NULL) || (send_win > 3U) || (ret_win > 3U)) {
        return 1U; /* Fail-safe: caller treats non-zero as disable. */
    }
    /* Explicit return-value checks are mandatory per AUTOSAR E2E guidance. */
    if ((send_win != 3U) || (ret_win != 1U) || (shunt_ma < 8000U) || (shunt_ma > 12000U)) {
        hv_enable_pos = 0x0000U;
        hv_enable_inv = 0xFFFFU;
        *hw_disable = 1U;
        (void)Dem_SetEventStatus(DEM_E_HVIL_OPEN_OR_SHORT, DEM_EVENT_STATUS_FAILED);
        rc = 1U;
    } else if ((hv_enable_pos != 0x5A5AU) || (hv_enable_inv != 0xA5A5U)) {
        *hw_disable = 1U;
        rc = 1U;
    } else {
        *hw_disable = 0U;
    }
    return rc;
}
```

*Static-analysis notes:* no dynamic allocation, bounded branches, explicit `NULL` check (CERT C EXP34-C), explicit oversized-value guard (CERT C INT30-C), dual-inverted enable read-back (MISRA C:2025 directional safety pattern), and `Dem_SetEventStatus` return deliberately ignored only for the non-safety reporting path with documented deviation *(assumption)*. Window bit encoding (send == 3, return == 1 for closed) follows the 2-bit window comparator decoding of the sourced HVIL reference design and must be bound to the signed harness dataset [S-08].

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0AA6` | HVIL open, short-to-battery, short-to-ground or shunt disagreement | `HvilGuard_SW` | All contactors open + active discharge <1 s | `0x19`, `0x22` DID `0xF40D`, `0x14` |
| `P1A01` | Contactor weld >100 ms *(illustrative)* after open command | `PyroGuard_SW` | Pyrofuse fired + propulsion unavailable + discharge | `0x19`, RID `0x0312` in `SERVICE` |
| `P1A02` | Precharge timeout / DC-link non-convergence | `PrechargeSup_SW`, `ContactorDrv_SW` | Precharge abort, all contactors open | `0x19`, `0x31` RID `0x0310` |
| `P1A03` | Active discharge failure or residual HV voltage | `PrechargeSup_SW`, `HvilGuard_SW` | Inhibit `READY`, repeat discharge, tell-tale | `0x19`, `0x22` |
| `U0100` | Lost communication with `ECU-PT-BMS` | `ContactorDrv_SW` | No closure from CAN FD alone; open all contactors | `0x19`, freeze frame |
| `U0293` | SecOC/E2E freshness or CRC failure on safety frames | `ContactorDrv_SW`, `HvilGuard_SW` | Fail-silent rejection, contactors open | `0x19`, `0x27` SecurityAccess |
| `P1A20` | Diagnostic authentication or SecurityAccess failure *(illustrative)* | `PyroGuard_SW` | Diagnostic lockout; hardware HVIL unaffected | `0x27` vs `0x29` per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **Gap `G-09` resolution — HVIL source, loop electrical design and weld criterion.** The D1 web-evidence ledger records that HVIL generation and monitoring is typically battery/BMS-centred and calls for explicit HVIL source, loop current, window thresholds, contactor voltage-decay weld criterion and active-discharge verification time. This dossier resolves each item: (a) source is `ECU-PT-BMS` with 12 V input stepped to a 5 V loop LDO and ~10 mA constant-current generator; (b) 200 Ω load for four HV connectors with break-before-make HVIL pins [S-08]; (c) modified window comparators on both HVIL-Send and HVIL-Return with 1.67 V / 3.33 V references in the cited reference design, plus redundant shunt current sensing to catch send-to-return shorts that current sensing alone misses [S-08]; (d) contactor weld declared when commanded-open contactor voltage stays near DC-link for >100 ms *(illustrative)*; (e) active discharge completes in **<1 s** [S-11], with EV disconnect contactor response <=100 ms and state E/F fault <=5 s [S-14]. Production window thresholds remain OEM-calibrated to connector count and harness resistance and are carried in the open calibration ledger.
2. **ISO 26262 scope boundary and mixed safety goals.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) does not address electric shock, fire or energy release unless directly caused by malfunctioning safety-related E/E systems, so the HV-JB safety case combines ISO 26262 for contactor/HVIL control with UN R100 [S-09] and FMVSS 305 [S-10] for shock, isolation and thermal propagation. Published MCU-level BMS examples distinguish thermal-runaway ASIL-D / FTTI <=800 ms from electric-shock ASIL-B / FTTI <=30 ms [S-06]; the catalog's blanket ASIL-D must therefore be read as *(illustrative pending OEM HARA)* and decomposed per safety goal via ISO 26262-9 Clause 5.4.9 / Table 1.
3. **Regulatory isolation and charging response times.** UN R100 [2024/1955] §5.1.3 and FMVSS 305 S5.3(a) require 100 Ω/V DC and 500 Ω/V AC isolation [S-09][S-10]. NLR analysis of SAE J1772:2024-01, IEC 61851-23:2023-12, DIN SPEC 70121, ISO 15118-2 and ISO 15118-20 gives 3 s EVSE precharge capability, 7 s overall timeout for DIN/ISO 15118-2/SAE J1772 and 10 s for ISO 15118-20 [S-12]; these are seconds-scale charging requirements, not millisecond torque-loop requirements.
4. **AUTOSAR E2E and SecOC caveats.** AUTOSAR R24-11 E2E Profile 4 (16-bit length/counter, 32-bit CRC 0xF4ACFB13, 32-bit Data ID) and Profile 11 (4-bit counter, 8-bit CRC-8-SAE J1850) are payload-dependent choices; E2E and SecOC are optional features, and the E2E Library alone is insufficient without network-level error-detection analysis and explicit SWC return-code checks [S-17][S-46][S-18]. `SWE4-HVJB-001` enforces explicit return-code handling and per-PDU profile binding.
5. **Cross-ECU note on gap `G-02` (FIC production integration).** The `ECU-PT-FIC` standalone ASIL-D injector controller in the catalogue is contradicted by production integration of injector/ignition pre-drivers, supplies and CAN FD into the homologated ECM/PCM [S-32][S-34][S-35]; `G-02` is treated in full in the fuel-supply dossier [ecu-pt-fuel.md](./ecu-pt-fuel.md) and owned by the `ECU-PT-FIC` dossier. The HV-JB has no direct injector or fuel-pump safety interface; fuel-cut requests remain under ECM/PCM and VCU authority.
6. **Open calibration and verification ledger.** `HVIL_Loop_mA`, `HVIL_Lower_V`, `HVIL_Upper_V`, `HVIL_Shunt_Band_mA`, `Weld_VDelta_V`, `Weld_Debounce_ms`, `Precharge_Timeout_ms`, `Discharge_Confirm_V`, `Contactor_Coil_Hold_Duty`, `Resistor_Thermal_Tau`, `Pyro_Reserve_Energy_J` and `Auth_Fail_Threshold` are OEM-, connector- and contactor-supplier-specific *(illustrative)* and require signed dataset sign-off, HIL fault injection and UN R100/UN R10 test evidence before production `**Status**: Approved` release.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
3. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
4. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
5. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
6. UNECE, UN Regulation No. 100 [2024/1955], electric power train safety — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955 (accessed 2026-12-26)
7. UNECE, UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
8. UNECE, UN R155 / UN R156 01 series, cybersecurity and software updates — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
9. 49 CFR §571.305, FMVSS 305 electric-powered vehicles electrical shock protection — https://www.ecfr.gov/current/title-49/section-571.305 (accessed 2026-12-26)
10. Automotive High-Voltage Interlock Loop (HVIL) Reference Design, TIDA-020069 / TIDUF61 — https://www.ti.com/lit/ug/tiduf61/tiduf61.pdf and https://www.ti.com/tool/TIDA-020069 (accessed 2026-12-26)
11. ASE, Electrified Propulsion Vehicles (xEV) High-Voltage Electrical Safety Standards, 2025-01-14 — https://ase.com/wp-content/uploads/ASE_xEV_Electrical_Safety_Standards_Industry.pdf (accessed 2026-12-26)
12. National Renewable Energy Laboratory, Quantifying Time to Charge (FY25 OSTI 95535, 2025-07-16) — https://docs.nlr.gov/docs/fy25osti/95535.pdf (accessed 2026-12-26)
13. SAE J1772:2024-01, Electric Vehicle and Plug-in Hybrid Electric Vehicle Conductive Charge Coupler — https://www.sae.org/standards/j1772_202401-sae-electric-vehicle-plug-hybrid-electric-vehicle-conductive-charge-coupler (accessed 2026-12-26)
14. ISO 15118-20:2022, Vehicle-to-grid communication interface, 2nd generation — https://www.iso.org/standard/77845.html (accessed 2026-12-26)
15. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
16. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
17. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
18. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
19. AUTOSAR FO R24-11, Safety Requirements for Classic and Adaptive Platform — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-26)
20. Analog Devices, Improve Your Automotive ECU Design with a Low-IQ Buck Converter — https://www.analog.com/media/en/reference-design-documentation/design-notes/ds54-improve-your-automotive-ecu-design-with-a-low-iq-buck-converter.pdf (accessed 2026-12-26)
21. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
