# SWC-CH-BBR-ACT

**Parent ECU:** `ECU-CH-BBW-RED`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw-red.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw-red.md).

### 5.4 `SWC-CH-BBR-ACT` — Backup Actuator and Fallback Control

**Architecture & responsibility.** `R_BackupRef` converts `CH_BBR_Cmd` into independent actuator force or hydraulic isolation-valve commands; `R_ClampCtrl` runs a bounded PI loop with independent pressure/spindle/current sensing; `R_HydFallback` selects the `VAR-CVAN-001` mechanical/hydraulic fallback valve map [R9]; `R_ActMon` checks achieved secondary deceleration, `> 25 %` transverse asymmetry [R3], stall and thermal derate.

```mermaid
flowchart TD
  A["CH_BBR_Cmd and EMS emergency class"] --> B["R_BackupRef variant actuator map"]
  C["Independent pressure spindle current sensors"] --> D["R_ClampCtrl bounded PI"]
  B --> D
  D --> E{"Dual-inverted enable active"}
  E -- "No" --> F["Zero torque and mechanical release"]
  E -- "Yes" --> G["Backup H-bridge or hydraulic isolation valves"]
  G --> H["R_ActMon achieved deceleration and asymmetry"]
  H --> I["CH_BBR_ClampAct and Dem events"]
  H --> J["Thermal derate above 105 C assumption"]
  J --> D
```

**Failure modes / DTC / UDS:** backup actuator stall or clamp deviation → `C1A01` *(canonical)* and `0x19 0x02`; thermal/overcurrent → graduated derate then inhibit, `C1A04` *(illustrative)* and `0x22` DID; transverse asymmetry `> 25 %` → `C1A05` *(illustrative)*. Pressure build `0–10 MPa` in 200 ms *(assumption from [R12])*, static error `+/-0.1 MPa` *(assumption)*.
