# SWC-A

**Parent ECU:** `ECU-PT-MCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-mcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-mcu.md).

### 6.1 SWC-A: `FocTorqueCtl_SW` — Torque Vector Control and Field-Oriented Control

**Role (ASIL-D *(illustrative)*):** Converts the E2E-validated torque request into bounded `Id`/`Iq` current references and voltage commands for the gate-driver PWM path, while enforcing speed, DC-link, resolver and current-plausibility gates. Traces `REQ-MCU-FUN-001`, `REQ-MCU-FUN-002`, `REQ-MCU-SAF-002`, `REQ-MCU-SAF-004`.

**Diagram 4 — `FocTorqueCtl_SW` block architecture (traces `SWE2-MCU-001`, `MOD-MCU-001`).**

```mermaid
flowchart LR
  IN["E2E torque request and BMS power limits"] --> G["Ordered safety gates"]
  RES["Resolver sin cos and speed"] --> Park["Clarke Park transform"]
  ADC["Phase currents Iu Iv Iw"] --> Park
  G --> MAP["Torque to Id Iq map MTPA and field weakening"]
  MAP --> PI["d q PI current regulator with feedforward"]
  Park --> PI
  VDC["DC-link voltage"] --> Lim["Voltage and overmodulation limiter"]
  PI --> Lim
  Lim --> INV["Inverse Park to alpha beta"]
  INV --> SVPWM["Space vector PWM and deadtime request"]
  SVPWM --> OUT["Gate PWM duty shadow registers"]
  G --> MON["Independent torque plausibility monitor"]
  Park --> MON
  MON -- "Divergence" --> STO["STO request to GateDriverDesatGuard_SW"]
  TCAP["Thermal torque cap"] --> G
```

**Diagram 5 — `FocTorqueCtl_SW` decision flowchart (traces `REQ-MCU-SAF-004`, `REQ-MCU-PERF-003`).**

```mermaid
flowchart TD
  START["Current-loop tick 100 us"] --> E2E{"E2E CRC counter Data ID and freshness OK"}
  E2E -- "No" --> STO["Force STO and report U0293 or P1Axx"]
  E2E -- "Yes" --> RES{"Resolver amplitude and speed plausibility OK"}
  RES -- "No" --> STO
  RES -- "Yes" --> CUR{"Phase-current offset and sum error OK"}
  CUR -- "No" --> STO
  CUR -- "Yes" --> CAP{"Apply min of VCU torque BMS power and thermal cap"}
  CAP --> FW{"Speed above base speed"}
  FW -- "Yes" --> FWCALC["Field weakening Id negative within voltage limit"]
  FW -- "No" --> MTPA["MTPA Id Iq lookup from static map"]
  FWCALC --> PI["d q PI current regulation and decoupling"]
  MTPA --> PI
  PI --> SAT{"Current and voltage demand within limits"}
  SAT -- "No" --> CLAMP["Saturate Id Iq and flag current limit"]
  SAT -- "Yes" --> SVPWM["SVPWM output to gate guard"]
  CLAMP --> SVPWM
  SVPWM --> PLAUS{"Realised torque plausibility vs request"}
  PLAUS -- "No" --> STO
  PLAUS -- "Yes" --> OK["Publish actual torque and continue"]
```

**Diagram 6 — `FocTorqueCtl_SW` interaction sequence (traces `UC-MCU-01`, `UC-MCU-05`).**

```mermaid
sequenceDiagram
  participant VCU as "ECU-PT-VCU"
  participant RTE as "RTE and E2E Transformer"
  participant FOC as "FocTorqueCtl_SW"
  participant HW as "Resolver and phase ADC"
  participant GATE as "GateDriverDesatGuard_SW"
  participant DEM as "Dem"
  VCU->>RTE: "PT_VCU_TorqueCmd with E2E P4 and SecOC"
  RTE->>FOC: "Validated torque request and status"
  HW->>FOC: "Angle speed and phase currents"
  FOC->>FOC: "MTPA field weakening and d q PI"
  FOC->>GATE: "Alpha beta voltage and STO enable pair"
  GATE-->>FOC: "Gate fault word and PWM confirmation"
  FOC-->>RTE: "Realised torque and DC-link status"
  RTE-->>VCU: "PT_MCU_ActualTorque"
  alt Resolver or E2E fault
    FOC->>GATE: "STO request dual-inverted"
    FOC->>DEM: "Report fault event and freeze frame"
    GATE->>DEM: "Confirm STO latched"
  end
```

**Diagram 7 — `FocTorqueCtl_SW` state machine (traces `SWE3-MCU-001`, `REQ-MCU-SAF-006`).**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "IDLE_STO" as IDLE_STO
  state "TORQUE_TRACKING" as TORQUE_TRACKING
  state "FIELD_WEAKENING" as FIELD_WEAKENING
  state "REGEN" as REGEN
  state "THERMAL_DERATE" as THERMAL_DERATE
  state "SAFE_TORQUE_OFF" as SAFE_TORQUE_OFF
  [*] --> INIT
  INIT --> IDLE_STO: "Boot self-test passed"
  IDLE_STO --> TORQUE_TRACKING: "HV ready and E2E valid and positive torque"
  IDLE_STO --> REGEN: "HV ready and negative torque and BMS charge limit"
  TORQUE_TRACKING --> FIELD_WEAKENING: "Speed above base speed"
  FIELD_WEAKENING --> TORQUE_TRACKING: "Speed below base speed"
  TORQUE_TRACKING --> THERMAL_DERATE: "Junction cap reduced"
  REGEN --> THERMAL_DERATE: "Charge power limited"
  THERMAL_DERATE --> TORQUE_TRACKING: "Temperature recovered"
  TORQUE_TRACKING --> SAFE_TORQUE_OFF: "E2E or resolver or plausibility fault"
  FIELD_WEAKENING --> SAFE_TORQUE_OFF: "Voltage saturation fault"
  REGEN --> SAFE_TORQUE_OFF: "BMS charge inhibit"
  THERMAL_DERATE --> SAFE_TORQUE_OFF: "Overtemperature stop"
  SAFE_TORQUE_OFF --> INIT: "Diagnosed reset in SERVICE only"
```

**Inputs / outputs, scheduling and calibration (`MOD-MCU-001`).**

| Item | Detail |
|---|---|
| Inputs | `PT_VCU_TorqueCmd` (Nm, rpm, flags, E2E), `PT_BMS_PowerLimits` (kW, V, deg C), resolver sin/cos and speed, phase currents `Iu/Iv/Iw`, DC-link voltage, thermal torque cap, STO feedback |
| Outputs | `AlphaBeta_Vref`, Id/Iq references, `STO_Req`, `PT_MCU_ActualTorque`, `E2E_Status`, Dem events and freeze-frame snapshot |
| Scheduling | `TASK_CURRENT_10KHZ` 100 us *(illustrative)*; `FocTorqueCtl_Run` WCET < 40 us *(illustrative)*; 10 ms status publication |
| Calibration *(illustrative)* | Torque-to-Id/Iq MTPA map, field-weakening `Id` ramp, PI `Kp`/`Ki` vs speed and temperature, current-limit envelope, resolver amplitude window, torque plausibility tolerance (10 percent / 5 ms from `REQ-PT-PERF-003`), thermal-cap priority order |
| Internal data | Static const lookup tables, bounded PI integrators with anti-windup, fixed-size E2E counter history; no heap allocation |
| Failure modes and DTC/UDS | Resolver amplitude/speed jump → STO + `P1Axx` *(illustrative)*; current-offset or saturation → STO + `P1Axx`; E2E CRC/counter/freshness fault → STO + `U0293`/`U0100` *(illustrative)*; BMS limit timeout → zero/derated torque + `U0293`; freeze frame per `REQ-MCU-DIA-002`, read via `0x19` / `0x22`, cleared via `0x14` after `0x27` SecurityAccess |
