# SWC-C

**Parent ECU:** `ECU-PT-MCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-mcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-mcu.md).

### 6.3 SWC-C: `ThermalDeratingDiag_SW` — Thermal Derating and Diagnostics

**Role (ASIL-D *(illustrative)* for derate cap and safe-stop path; QM for non-safety diagnostic reporting):** Estimates power-module junction temperature from a calibrated power-loss model fed by `Id`/`Iq`, switching frequency and DC-link voltage, cross-checks baseplate/cold-plate NTC sensors, computes staged torque caps, and coordinates Dem event storage, freeze frame and UDS data. Traces `REQ-MCU-FUN-001`, `REQ-MCU-DIA-001`..`003`, `UC-MCU-04`.

**Diagram 12 — `ThermalDeratingDiag_SW` block architecture (traces `SWE2-MCU-001`, `MOD-MCU-003`).**

```mermaid
flowchart TD
  IQ["Id Iq and DC-link voltage"] --> LOSS["Switching and conduction loss model"]
  FSW["PWM frequency and modulation index"] --> LOSS
  LOSS --> EST["Junction temperature estimator"]
  NTC["Baseplate and cold-plate NTC"] --> PLAUS["Sensor plausibility and open short detection"]
  PLAUS --> EST
  COOL["Coolant flow and temperature status from TMS"] --> PLAUS
  EST --> STAGE["Staged derate mapper"]
  CAP["Calibrated Tj and NTC thresholds"] --> STAGE
  STAGE -- "Torque cap" --> FOC["FocTorqueCtl_SW"]
  STAGE -- "Overtemp stop" --> GATE["GateDriverDesatGuard_SW"]
  PLAUS -- "Sensor fault" --> DEM["Dem event and freeze frame"]
  STAGE -- "Derate stage and temperature" --> DEM
  DEM --> UDS["Dcm DID RID and 0x19 DTC readout"]
```

**Diagram 13 — `ThermalDeratingDiag_SW` decision flowchart (traces `REQ-MCU-DIA-002`, `UC-MCU-04`).**

```mermaid
flowchart TD
  TICK["Thermal tick 100 ms"] --> NTC{"NTC range and dual-sensor plausibility OK"}
  NTC -- "No" --> SFAULT["Sensor fault: apply conservative cap and Dem event"]
  NTC -- "Yes" --> LOSS["Compute conduction and switching losses"]
  LOSS --> TJ["Estimate junction Tj with first-order thermal model"]
  TJ --> T1{"Tj or baseplate above derate stage 1"}
  T1 -- "No" --> NOM["Nominal cap 100 percent"]
  T1 -- "Yes" --> D1["Apply stage 1 torque cap and driver warning"]
  D1 --> T2{"Tj or baseplate above derate stage 2"}
  T2 -- "No" --> HOLD["Hold stage 1 or 2 cap"]
  T2 -- "Yes" --> D2["Apply stage 2 cap and request TMS cooling"]
  D2 --> T3{"Overtemperature stop threshold exceeded"}
  T3 -- "No" --> HOLD
  T3 -- "Yes" --> STOP["STO and contactor-open request with P0A93 freeze frame"]
```

**Diagram 14 — `ThermalDeratingDiag_SW` diagnostic sequence (traces `UC-MCU-04`, `UC-MCU-07`).**

```mermaid
sequenceDiagram
  participant TMS as "ECU-PT-TMS"
  participant THERM as "ThermalDeratingDiag_SW"
  participant FOC as "FocTorqueCtl_SW"
  participant GATE as "GateDriverDesatGuard_SW"
  participant DEM as "Dem and Dcm"
  participant TST as "Authorised tester"
  TMS->>THERM: "Coolant flow and temperature status"
  THERM->>THERM: "Loss model and junction estimate"
  THERM->>FOC: "Staged torque cap"
  alt Overtemperature stop
    THERM->>GATE: "STO request"
    THERM->>DEM: "P0A93 plus freeze frame"
  end
  TST->>DEM: "UDS 0x22 DID inverter temperature and 0x19 DTC"
  DEM-->>TST: "Temperature estimate DTC and freeze frame"
  TST->>DEM: "UDS 0x2E calibration write with 0x27 SecurityAccess"
  DEM-->>TST: "Positive response or NRC in READY interlock"
```

**Diagram 15 — `ThermalDeratingDiag_SW` state machine (traces `SWE3-MCU-003`, `REQ-MCU-DIA-003`).**

```mermaid
stateDiagram-v2
  state "THERM_INIT" as THERM_INIT
  state "NOMINAL" as NOMINAL
  state "DERATE_1" as DERATE_1
  state "DERATE_2" as DERATE_2
  state "OVERTEMP_STOP" as OVERTEMP_STOP
  state "SENSOR_FAULT" as SENSOR_FAULT
  [*] --> THERM_INIT
  THERM_INIT --> NOMINAL: "NTC and model self-check passed"
  NOMINAL --> DERATE_1: "Temperature above stage 1 threshold"
  DERATE_1 --> DERATE_2: "Temperature above stage 2 threshold"
  DERATE_2 --> DERATE_1: "Temperature below stage 2 hysteresis"
  DERATE_1 --> NOMINAL: "Temperature below stage 1 hysteresis"
  NOMINAL --> SENSOR_FAULT: "NTC open short or implausible"
  DERATE_1 --> SENSOR_FAULT: "NTC open short or implausible"
  DERATE_2 --> OVERTEMP_STOP: "Stop threshold exceeded"
  SENSOR_FAULT --> OVERTEMP_STOP: "Conservative cap failed safety check"
  SENSOR_FAULT --> NOMINAL: "Sensor recovered and fault cleared in SERVICE"
  OVERTEMP_STOP --> NOMINAL: "Cooled down and diagnosed reset"
```

**Inputs / outputs, scheduling and calibration (`MOD-MCU-003`).**

| Item | Detail |
|---|---|
| Inputs | `Id`/`Iq`, DC-link voltage, PWM frequency/modulation, baseplate and cold-plate NTC, coolant flow/temperature from `ECU-PT-TMS`, UDS requests via Dcm |
| Outputs | Staged torque cap, overtemperature STO request, cooling demand status, `PT_MCU_ActualTorque` temperature field, Dem events + freeze frame, DID read-out |
| Scheduling | `TASK_THERM_100MS` 100 ms *(illustrative)*; Dem event storage in `TASK_DIAG_1000MS` QM partition with ASIL-D event forwarding through protected port |
| Calibration *(illustrative)* | Thermal resistance/capacitance parameters, switching/conduction loss coefficients, stage 1 / stage 2 / stop thresholds and hysteresis, NTC open/short range, coolant-flow loss derate factor |
| Internal data | Static thermal model state (first-order RC network), bounded moving average for NTC, const calibration lookup tables |
| Failure modes and DTC/UDS | NTC open/short or divergence → conservative cap + `P0A93` *(illustrative)*; coolant flow loss → staged derate + `P0A93`; junction overtemperature → STO + `P0A93` with freeze frame; failed calibration write in `READY` → UDS NRC `0x22` conditionsNotCorrect *(illustrative OEM policy)* |

### 6.4 Shared SWE.3 module contract and SWE.4 code-level pattern

| Contract item | Requirement |
|---|---|
| Runnables | `FocTorqueCtl_Run`, `DesatGuard_Run`, `JunctionEst_Run`, `ThermalDerating_Run`, `E2ECheck_Run`, `DemReport_Run` |
| Return codes | `MCU_OK`, `MCU_E_E2E`, `MCU_E_TIMEOUT`, `MCU_E_RESOLVER`, `MCU_E_CURRENT`, `MCU_E_GATEFAULT`, `MCU_E_THERMAL`, `MCU_E_ENABLE_MISMATCH` — explicit enum, no implicit fall-through |
| Memory | Static allocation only; no `malloc`/`free`; const calibration tables; fixed-size ring buffers; dual-inverted safety enable pair in separate memory sections |
| Safety guards | E2E CRC/counter/Data ID + freshness check before actuation; inverted-enable agreement; bounded loops; watchdog service only on healthy path |
| Language rules | MISRA C:2025 and CERT C; explicit initialisation; single-entry/single-exit runnables; no dynamic allocation; no recursion |

**SWE.4 illustrative defensive pattern (conforms to `REQ-MCU-SAF-004`/`005`; static allocation, dual-inverted enable, Dem guard).**

```c
#include <stdint.h>
#include "E2E.h"
#include "Dem.h"
#include "FocTorqueCtl_SW.h"

static uint16 torque_cmd_counter_prev;
static uint8  sto_latched;
static uint16 sto_enable;
static uint16 sto_enable_inv;

Std_ReturnType FocTorqueCtl_Run(const E2E_P04ConfigType *cfg,
                                const uint8 *pdu, uint16 len,
                                uint32 age_ms, int16 torque_req_nm)
{
    E2E_P04CheckStateType state;
    Std_ReturnType rc = E2E_E_OK;

    if ((cfg == NULL) || (pdu == NULL)) {
        return MCU_E_E2E;
    }
    state.Counter = torque_cmd_counter_prev;
    state.Status  = E2E_P04STATUS_OK;
    rc = E2E_P04Check(cfg, &state, pdu, len);
    if ((rc != E2E_E_OK) || (state.Status != E2E_P04STATUS_OK)) {
        sto_latched = 1U;
        Dem_ReportErrorStatus(DEM_EVENT_MCU_E2E, DEM_EVENT_STATUS_FAILED);
        return MCU_E_E2E;
    }
    torque_cmd_counter_prev = state.Counter;
    if (age_ms > MCU_TORQUE_TIMEOUT_MS) {
        sto_latched = 1U;
        Dem_ReportErrorStatus(DEM_EVENT_MCU_TIMEOUT, DEM_EVENT_STATUS_FAILED);
        return MCU_E_TIMEOUT;
    }
    if ((sto_enable ^ 0xFFFFU) != sto_enable_inv) {
        sto_latched = 1U;
        Dem_ReportErrorStatus(DEM_EVENT_MCU_ENABLE, DEM_EVENT_STATUS_FAILED);
        return MCU_E_ENABLE_MISMATCH;
    }
    if (sto_latched != 0U) {
        return MCU_E_GATEFAULT;
    }
    /* Bounded torque-to-Id/Iq path continues only after all guards pass. */
    return Foc_ApplyTorqueLimit(torque_req_nm);
}
```

---

## 7. Consolidated DTC / UDS / DID / RID Map

| Code | Class | Condition | Reaction | UDS access |
|---|---|---|---|---|
| `P0A93` | Inverter cooling / power-stage fault *(illustrative OEM allocation; code listed in `REQ-PT-DIA-005`)* | DESAT, OCP, junction overtemperature, coolant flow loss, NTC fault | STO + active discharge request + derate/stop | `0x19` read with freeze frame; `0x14` clear under `0x27`/`0x29` |
| `P0AA6` | HV isolation / discharge fault | Isolation below UN R100 limit or active-discharge verification failure [S9] | STO + contactor-open request via `BMS` | `0x19`, `0x22`, workshop lockout |
| `U0293` | Lost communication with HV control module *(illustrative allocation)* | `PT_BMS_PowerLimits` timeout or E2E failure | Zero power limit; torque cap to zero; STO if sustained | `0x19` + freeze frame with E2E counter state |
| `U0100` | Lost communication with VCU | `PT_VCU_TorqueCmd` absent beyond 20 ms *(illustrative)* | STO within 10 ms *(illustrative)* | `0x19` + freeze frame |
| `P1Axx` | OEM-specific inverter safety fault *(illustrative range)* | Resolver plausibility, phase-current offset, deadtime/interlock mismatch, enable mismatch | STO latch, no auto-recovery in `READY` | `0x19` read; `0x31` guided routine in `SERVICE` only |

| UDS service / identifier | Function | Interlock |
|---|---|---|
| `0x10` DiagnosticSessionControl (`0x01` default, `0x03` extended) | Session entry | Gate calibration write prohibited in `READY`/`HV_PRECHARGE` |
| `0x11` ECUReset | Hard/soft reset | STO retained across reset until HV re-verified |
| `0x14` ClearDiagnosticInformation | Clear DTCs | Requires `0x27`/`0x29` and HV de-energised |
| `0x19` ReadDTCInformation | DTC and freeze-frame readout | Read-only, default session |
| `0x22` ReadDataByIdentifier | DID `0xF190` VIN, `0xF195` serial, `0xF18C` boot SW ID, plus inverter temp, DC-link V, torque, junction estimate *(illustrative DID allocation)* | Read-only |
| `0x27` / `0x29` SecurityAccess / SecureAccess | Unlock calibration and routines | Brute-force counter and security-event log |
| `0x2E` WriteDataByIdentifier | Signed inverter calibration slot | `READY`/`HV_PRECHARGE` inhibited; A/B anti-rollback |
| `0x31` RoutineControl | RID `0x0304` gate-driver self-test, `0x0305` active-discharge test, `0x0306` resolver offset learn *(illustrative RID allocation)* | `SERVICE` only with HV de-energised |
| `0x3E` TesterPresent | Keep session alive | No torque authority |

---

## Reality Cross-Check

1. **IEC 61800-5-1 explicitly excludes EV traction drives.** [S12]/[S13] state that traction and electric vehicle BDM/CDM are excluded from its scope. Therefore this dossier must **not** claim IEC 61800-5-1 compliance for `ECU-PT-MCU`; it is used only as an engineering reference for short-circuit coordination and overload-protection test structure. The governing electrical-safety requirements are UN R100 and the ISO 6469 series [S9], [S10], [S11].
2. **ISO 26262 does not cover electric shock or thermal hazards unless caused by malfunctioning E/E behaviour.** [S1] explicitly excludes electric shock, fire, smoke, heat, radiation and energy release except where directly caused by malfunctioning safety-related E/E systems. The ASIL-D safety goal `SG-PT-001` addresses unintended torque; HV isolation, touch protection and de-energisation are allocated to UN R100 / ISO 6469-3 requirements and must appear as separate verification items in `ATP-MCU-002`.
3. **AUTOSAR E2E is detection-only and does not guarantee actuality.** [S4]/[S6] state that E2E protection alone is insufficient for an ASIL-D communication claim and that E2E profiles do not incorporate timestamps. `REQ-MCU-PERF-003` and `REQ-MCU-SAF-004` therefore pair E2E Profile 4 CRC/counter/Data ID [S8] with receiver-side age timeout and SecOC authenticity, and require a quantitative residual-error-probability argument for the chosen CAN FD network.
4. **Catalogue ASIL-D label is illustrative, not an FMEDA result.** Public ISO 26262-5:2018 interpretations give SPFM >= 99 percent, LFM >= 90 percent and PMHF < 10 FIT for ASIL-D [S15], but no part-number-level FMEDA has been performed here. The lockstep, watchdog, DESAT and dual-inverted-enable mechanisms in `HWE-MCU-003` are architectural candidates only; `STP-MCU-002` must supply fault-injection coverage evidence before releasing the safety case.
5. **Protection against shoot-through is layered and partly outside MCU software.** Public main-inverter documentation [S14] shows MCU deadtime, mutual HS/LS gate-driver supervision and gate-driver DESAT as three successive barriers; PCB layout and isolated driver channels are part of the safety argument. `GateDriverDesatGuard_SW` cannot claim single-handed ASIL-D shoot-through prevention, and `REQ-MCU-PERF-002` must be validated on the actual power module and gate-driver combination.
6. **UN R100 isolation and de-energisation are vehicle-level requirements with subsystem allocation.** 100 ohm/V DC / 500 ohm/V AC isolation resistance, < 0.1 ohm bonding at >= 0.2 A, and <= 60 V DC / <= 30 V AC within 1 s after connector separation [S9], [S10] are satisfied by the complete HV system (pack, harness, inverter, motor, contactors, active discharge). Allocating active discharge to `ECU-PT-MCU` is an *(assumption)* requiring vehicle-level `ATP-MCU-002` confirmation.
7. **Revision tracking.** ISO/DIS 26262-3 and ISO/DIS 26262-5 are in enquiry as of 2026 [S16]; the 2018 edition remains the active baseline for this dossier, and a delta assessment is required when Edition 3 publishes.
8. **Open calibration ledger (all *(illustrative)* / *(assumption)* pending bench data).** PWM/current-loop frequency; deadtime vs DC-link and junction temperature; DESAT blanking and threshold; current-deviation trip (10 percent / 5 ms inherited from `REQ-PT-PERF-003`); torque/E2E timeout (20 ms / 10 ms); MTPA and field-weakening maps; junction thermal RC parameters and derate stage thresholds; NTC plausibility window; cold-crank hold-up capacitance; active-discharge resistor sizing and discharge time; SecOC freshness window.

---

## References

All URLs below were accessed **2026-12-26**.

1. `[S1]` ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase (item definition, HARA, safety goals, scope exclusions) — <https://www.iso.org/standard/68385.html> — accessed 2026-12-26.
2. `[S2]` ISO 26262-5:2018, Product development at the hardware level (hardware safety requirements, architectural metrics, random hardware failures) — <https://www.iso.org/standard/68387.html> — accessed 2026-12-26.
3. `[S3]` ISO 26262 road vehicles functional safety series overview and 2018 revision news — <https://www.iso.org/publication/PUB200262.html>, <https://www.iso.org/news/ref2358.html> — accessed 2026-12-26.
4. `[S4]` AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library (Document 428; E2E Library suitability up to ASIL D, user responsibility for profile justification) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf> — accessed 2026-12-26.
5. `[S5]` AUTOSAR CP R24-11, Specification of Module E2E Transformer — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf> — accessed 2026-12-26.
6. `[S6]` AUTOSAR CP R24-11, Overview of Functional Safety Measures (E2E Profile 4 mechanisms, detection-only limitation, no data actuality guarantee) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf> — accessed 2026-12-26.
7. `[S7]` AUTOSAR CP R25-11, Layered Software Architecture (Application, RTE, Services, ECU Abstraction, MCAL, Complex Drivers) — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
8. `[S8]` AUTOSAR FO R19-11, E2E Protocol Specification (Profile 4 control fields: 16-bit length, 16-bit counter, 32-bit CRC polynomial 0x1F4ACFB13, 32-bit Data ID; detectable fault models) — <https://www.autosar.org/fileadmin/standards/R19-11/FO/AUTOSAR_PRS_E2EProtocol.pdf> — accessed 2026-12-26.
9. `[S9]` UN Regulation No. 100, Revision 3 Amendment 5 (03 series supplement 4, entry into force 12 June 2025; direct contact IPXXD/IPXXB, bonding resistance, isolation resistance, water exposure) — <https://unece.org/sites/default/files/2025-08/R100r3a5e.pdf> — accessed 2026-12-26.
10. `[S10]` EUR-Lex consolidated UN Regulation No. 100 (para 5.1.1, 5.1.2.2, 5.1.3.1/5.1.3.2) — <https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng> — accessed 2026-12-26.
11. `[S11]` ISO 6469-3:2021, Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety (preview: voltage classes, isolation, de-energization, short-circuit protection) — <https://webstore.ansi.org/preview-pages/ISO/preview_ISO+6469-3-2021.pdf> — accessed 2026-12-26.
12. `[S12]` IEC 61800-5-1:2022, Adjustable speed electrical power drive systems — Part 5-1: Safety requirements (scope explicitly excludes traction and electric vehicle BDM/CDM) — <https://webstore.iec.ch/en/publication/62103> — accessed 2026-12-26.
13. `[S13]` IEC 61800-5-1 Ed. 3.0 sample (clause 4.2 single-fault/abnormal conditions; 4.3 short-circuit and overload protection; 4.3.5 motor overload and overtemperature protection) — <https://cdn.standards.iteh.ai/samples/101634/ecf375d597c4487391feabcff2571fb3/IEC-61800-5-1-2022.pdf> — accessed 2026-12-26.
14. `[S14]` Public TC3xx main-inverter functional-safety application note AN1101 (isolated gate driver, SPI and FLT_n/FLTA/FLTB pins, MCU deadtime, mutual HS/LS interlock, DESAT shutdown hierarchy) — <https://documentation.infineon.com/aurixtc3xx/docs/nnc1745576047829> — accessed 2026-12-26.
15. `[S15]` Public ISO 26262:2018 ASIL-D hardware metric interpretation (SPFM >= 99 percent, LFM >= 90 percent, PMHF < 10 FIT) — <https://www.embien.com/blog/introduction-to-iso-26262-functional-safety-in-automotive> — accessed 2026-12-26.
16. `[S16]` ISO/DIS 26262-3 (Edition 3 enquiry draft, status of forthcoming revision) — <https://www.iso.org/standard/90022.html> — accessed 2026-12-26.
