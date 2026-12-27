# SWC-PT-HVJB-PCHG

**Parent ECU:** `ECU-PT-HV-JB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hv-jb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hv-jb.md).

### 6.3 `SWC-PT-HVJB-PCHG` — `PrechargeSup_SW` (Precharge, Discharge and Thermal Supervision)

**Role (ASIL-D *(illustrative)*):** Controls the precharge contactor and resistor, verifies DC-link convergence before main closure, and commands/verifies active discharge of the DC link within the sourced <1 s bound. Traces `REQ-PT-HVJB-FUN-003`, `REQ-PT-HVJB-PERF-002`, `REQ-PT-HVJB-PERF-003`, `REQ-PT-HVJB-ENV-005`.

**Diagram 12 — Block architecture.**

```mermaid
flowchart LR
    VPK["Pack voltage from BMS"] --> CMP["Convergence comparator"]
    VDC["DC link voltage sense"] --> CMP
    TMR["Precharge timeout timer"] --> CMP
    CMP --> PREL["Precharge relay control"]
    CMP --> ABT["Abort and discharge request"]
    DIS["Discharge switch command"] --> MON["Voltage decay monitor"]
    VDC --> MON
    RTH["Precharge resistor thermal model"] --> DER["Duty cycle and retry inhibit"]
    ABT --> DIS
    MON --> RPT["Discharge confirmed flag"]
```

**Diagram 13 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["Precharge or discharge cycle request"] --> ISO{"Isolation and HVIL OK"}
    ISO -- "No" --> FS["Abort precharge and command active discharge"]
    ISO -- "Yes" --> CONV{"DC link within convergence band before timeout"}
    CONV -- "No" --> TMO{"Timeout elapsed or resistor over temperature"}
    TMO -- "No" --> START
    TMO -- "Yes" --> FS
    CONV -- "Yes" --> MAIN["Permit main closure"]
    FS --> DIS["Enable discharge switch and monitor decay"]
    DIS --> SAFE{"DC link below safe voltage within 1 s"}
    SAFE -- "No" --> ESC["Escalate fault and block READY"]
    SAFE -- "Yes" --> DONE["Report discharge confirmed"]
```

**Diagram 14 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant BMS as "ECU PT BMS"
    participant PCHG as "PrechargeSup_SW"
    participant PRE as "Precharge contactor and resistor"
    participant DC as "HV DC link capacitance"
    participant DIS as "Active discharge switch"
    BMS->>PCHG: "Precharge enable with pack voltage"
    PCHG->>PRE: "Close precharge contactor"
    PRE->>DC: "Charge DC link through resistor"
    DC-->>PCHG: "DC link voltage feedback"
    PCHG-->>BMS: "Convergence confirmed within calibrated timeout"
    alt Timeout or isolation fault
      PCHG->>PRE: "Open precharge contactor"
      PCHG->>DIS: "Enable active discharge"
      DC-->>PCHG: "Voltage below safe threshold within 1 s"
      PCHG-->>BMS: "Discharge confirmed and P1A02"
    end
```

**Diagram 15 — State view.**

```mermaid
stateDiagram-v2
  state "IDLE" as IDLE
  state "PRECHARGING" as PRECHARGING
  state "CONVERGED" as CONVERGED
  state "DISCHARGING" as DISCHARGING
  state "DISCHARGED" as DISCHARGED
  state "THERMAL_INHIBIT" as THERMAL_INHIBIT
  [*] --> IDLE
  IDLE --> PRECHARGING: "Valid request and resistor within thermal budget"
  PRECHARGING --> CONVERGED: "DC link convergence before timeout"
  PRECHARGING --> DISCHARGING: "Timeout or fault"
  PRECHARGING --> THERMAL_INHIBIT: "Resistor over temperature"
  CONVERGED --> DISCHARGING: "De energisation command"
  DISCHARGING --> DISCHARGED: "Voltage below safe threshold"
  DISCHARGED --> IDLE: "Ready for next cycle"
  THERMAL_INHIBIT --> IDLE: "Cool down and retry count within limit"
```

**Inputs / outputs, scheduling and calibration (`MOD-HVJB-003`).**

| Item | Detail |
|---|---|
| Inputs | `V_Pack_V`, `V_DCLink_V`, `Precharge_En`, `HVIL_Closed`, `IMD_Status`, precharge resistor temperature estimate |
| Outputs | `Precharge_Relay_Cmd`, `Discharge_Switch_Cmd`, `Precharge_Converged`, `Discharge_Confirmed`, Dem `P1A02`/`P1A03` |
| Scheduling | `TASK_SAFETY_2MS` 2 ms *(illustrative)*; resistor thermal model 10 ms *(illustrative)* |
| Calibration *(illustrative)* | Drive precharge timeout 500 ms, EVSE capability 3 s and overall 7 s / 10 s [S-12][S-13], convergence band, safe discharge voltage, resistor thermal time constant |
| Failure modes and DTC/UDS | Precharge timeout, resistor overload, discharge switch stuck open → abort and propulsion unavailable; `0x19`/`0x22`, RID `0x0310`/`0x0312` in `SERVICE` |
