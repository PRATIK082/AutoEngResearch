# SWC-PT-ISG-FOC

**Parent ECU:** `ECU-PT-ISG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-isg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-isg.md).

### 6.1 `SWC-PT-ISG-FOC` — Field-Oriented Control and Field Weakening

**Responsibility:** resolver-based rotor angle/speed estimation, Clarke/Park current control, MTPA and field weakening, torque-to-current command within DC-link and thermal limits. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC on fast current-loop task. **Contract:** inputs `Isg_TorqueCmd_nm`, `Resolver_Angle`, `Idq_Feedback_A`, `Vdc_V`, `Inv_Temp_degC`; outputs `Gate_Duty_ABC`, `Isg_ActualTorque_nm`, `Isg_FocFault`.

```mermaid
flowchart LR
  RES["Resolver angle and speed"] --> PARK["Clarke Park transform"]
  CUR["Phase current feedback"] --> PARK
  TQ["Clamped torque command"] --> MTPA["MTPA and field weakening"]
  VDC["DC link voltage"] --> MTPA
  PARK --> PI["Current PI controllers"]
  MTPA --> PI
  PI --> PWM["Bounded SVPWM and deadtime"]
  PWM --> GD["Isolated gate driver"]
  GD --> INV["Inverter and machine"]
  INV --> CUR
```

```mermaid
flowchart TD
  RUN["IsgFoc_Run 100 to 200 us"] --> RESOK["Resolver and current plausible"]
  RESOK -->|no| SAFE["Gate inhibit and zero torque"]
  RESOK -->|yes| VDCCHK["DC link and temp within envelope"]
  VDCCHK -->|no| SAFE
  VDCCHK -->|yes| FW["Compute Id Iq with field weakening"]
  FW --> SAT["Saturate current and duty"]
  SAT --> DRV["Emit bounded SVPWM"]
  DRV --> MON["Actual torque within tolerance"]
  MON -->|no| SAFE
  MON -->|yes| PUB["Publish actual torque"]
  SAFE --> DTC["Report resolver or torque fault"]
```

```mermaid
sequenceDiagram
  participant SAFE as "SWC PT ISG SAFEGATE"
  participant FOC as "SWC PT ISG FOC"
  participant HW as "Gate driver and power stage"
  SAFE->>FOC: "Validated torque command and enable"
  FOC->>HW: "Bounded SVPWM gate duties"
  HW-->>FOC: "Phase current and DC link feedback"
  alt resolver loss or torque deviation
    FOC->>HW: "Gate inhibit and safe state"
    FOC->>SAFE: "Actual torque fault status"
  else nominal
    FOC->>SAFE: "Actual torque and current headroom"
  end
```
