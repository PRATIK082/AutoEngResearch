# SWC-B

**Parent ECU:** `ECU-PT-MCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-mcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-mcu.md).

### 6.2 SWC-B: `GateDriverDesatGuard_SW` — Inverter Gate Driver and Desaturation Protection

**Role (ASIL-D *(illustrative)*):** Owns PWM shadow update, deadtime/cross-conduction interlock, hardware fault acquisition (DESAT, UVLO, OCP, driver temperature), STO latch and active-discharge coordination. Public main-inverter application-note evidence shows deadtime in the MCU PWM, mutual HS/LS supervision in the gate-driver pair, and DESAT as the third barrier against bridge shoot-through [S14]. Traces `REQ-MCU-FUN-003`, `REQ-MCU-PERF-002`, `REQ-MCU-SAF-003`.

**Diagram 8 — `GateDriverDesatGuard_SW` block architecture (traces `SWE2-MCU-001`, `MOD-MCU-002`).**

```mermaid
flowchart TD
  VREF["Alpha beta voltage request from FocTorqueCtl_SW"] --> PWM["GTM SVPWM and centroid alignment"]
  DEAD["Deadtime calibration"] --> PWM
  PWM --> INTER["HS LS cross-conduction interlock"]
  FLT["Hardware FLT_n and DESAT UVLO OCP"] --> LATCH["Trip latch with dual-inverted STO"]
  SPI["Gate-driver SPI fault word with CRC"] --> DIAG["Fault decoder and debounce"]
  DIAG --> LATCH
  STO_IN["STO request from FOC or watchdog"] --> LATCH
  INTER -- "Enable" --> OUT6["6 gate command outputs"]
  LATCH -- "Force all low" --> OUT6
  LATCH --> DIS["Active discharge request"]
  LATCH --> REPORT["STO status and Dem event"]
  VMON["PMIC and LV supply monitor"] --> LATCH
```

**Diagram 9 — `GateDriverDesatGuard_SW` decision flowchart (traces `REQ-MCU-PERF-002`, `REQ-MCU-SAF-005`).**

```mermaid
flowchart TD
  TICK["PWM sync ISR"] --> EN{"Dual-inverted STO enable pair agreed"}
  EN -- "No" --> TRIP["Latch STO all gates low"]
  EN -- "Yes" --> FLT{"FLT_n asserted or SPI DESAT UVLO OCP"}
  FLT -- "Yes" --> TRIP
  FLT -- "No" --> DEAD{"Deadtime within calibrated window"}
  DEAD -- "No" --> TRIP
  DEAD -- "Yes" --> CROSS{"HS and LS command overlap"}
  CROSS -- "Yes" --> TRIP
  CROSS -- "No" --> CUR{"Phase current deviation above limit for debounce"}
  CUR -- "Yes" --> TRIP
  CUR -- "No" --> PWM["Update PWM shadow registers and service window watchdog"]
  TRIP --> DIS["Command active discharge and open contactor via BMS"]
  DIS --> DTC["Store DTC freeze frame and block auto-recovery"]
```

**Diagram 10 — `GateDriverDesatGuard_SW` trip sequence (traces `UC-MCU-03`, `REQ-MCU-IF-004`).**

```mermaid
sequenceDiagram
  participant FOC as "FocTorqueCtl_SW"
  participant GATE as "GateDriverDesatGuard_SW"
  participant GTM as "GTM PWM unit"
  participant GD as "Isolated gate driver"
  participant PS as "Power stage"
  participant BMS as "ECU-PT-BMS"
  FOC->>GATE: "Voltage request plus dual-inverted enable"
  GATE->>GTM: "PWM compare and deadtime shadow"
  GTM->>GD: "6 gate commands"
  GD->>PS: "HS and LS switching"
  PS-->>GD: "Desaturation or over-current event"
  GD-->>GATE: "FLT_n hardware interrupt plus SPI fault word"
  GATE->>GTM: "Force all gate outputs low in hardware"
  GATE->>BMS: "STO latched and discharge request"
  BMS->>PS: "Main contactors open"
  GATE->>GATE: "Latch STO and report Dem freeze frame"
```

**Diagram 11 — `GateDriverDesatGuard_SW` state machine (traces `SWE3-MCU-002`, `REQ-MCU-SAF-006`).**

```mermaid
stateDiagram-v2
  state "GATE_INIT" as GATE_INIT
  state "GATE_ARMED" as GATE_ARMED
  state "PWM_ACTIVE" as PWM_ACTIVE
  state "DESAT_BLANK" as DESAT_BLANK
  state "TRIP_LATCH" as TRIP_LATCH
  state "ACTIVE_DISCHARGE" as ACTIVE_DISCHARGE
  state "RECOVERY_BLOCKED" as RECOVERY_BLOCKED
  [*] --> GATE_INIT
  GATE_INIT --> GATE_ARMED: "Gate driver SPI self-test passed"
  GATE_ARMED --> DESAT_BLANK: "First gate pulse after deadtime"
  DESAT_BLANK --> PWM_ACTIVE: "Blanking window elapsed without FLT_n"
  PWM_ACTIVE --> DESAT_BLANK: "Next switching cycle"
  PWM_ACTIVE --> TRIP_LATCH: "DESAT UVLO OCP or STO fault"
  DESAT_BLANK --> TRIP_LATCH: "FLT_n during blanking"
  GATE_ARMED --> TRIP_LATCH: "Enable pair mismatch"
  TRIP_LATCH --> ACTIVE_DISCHARGE: "Contactors opening"
  ACTIVE_DISCHARGE --> RECOVERY_BLOCKED: "DC-link below safe threshold"
  RECOVERY_BLOCKED --> GATE_INIT: "SERVICE reset and HV re-energisation"
```

**Inputs / outputs, scheduling and calibration (`MOD-MCU-002`).**

| Item | Detail |
|---|---|
| Inputs | `AlphaBeta_Vref`, `STO_Req` dual pair, window watchdog trigger, FLT_n hardware interrupt, gate-driver SPI status + CRC, PMIC/LV monitor, phase-current deviation flag |
| Outputs | 6 PWM/enable outputs with deadtime, hardware STO force, active-discharge request, `Gate_Status` to BMS/VCU, Dem events |
| Scheduling | `TASK_PWM_ISR` at 10–20 kHz *(illustrative)*; `DesatGuard_Run` in `TASK_CURRENT_10KHZ`; FLT_n asynchronous interrupt with highest priority |
| Calibration *(illustrative)* | Deadtime vs DC-link and temperature, DESAT blanking time, DESAT threshold configured in gate driver, OCP comparator threshold, current-deviation trip (10 percent / 5 ms from `REQ-PT-PERF-003`), active-discharge duration, fault-recovery gate |
| Internal data | Trip-latch flag with dual-inverted mirror, fixed-size SPI fault ring buffer, bounded debounce counters |
| Failure modes and DTC/UDS | DESAT or bridge short → immediate hardware trip + `P0A93`/`P1Axx` *(illustrative)*; UVLO or driver supply loss → STO + `P1Axx`; deadtime/interlock mismatch → STO + `P1Axx`; active discharge failure → `P0AA6` *(illustrative)*; no automatic clear while `READY`, requires `0x11` or `0x14` under `0x27`/`0x29` |
