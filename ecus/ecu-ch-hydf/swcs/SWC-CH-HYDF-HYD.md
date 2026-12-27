# SWC-CH-HYDF-HYD

**Parent ECU:** `ECU-CH-HYDF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hydf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hydf.md).

### 5.2 `SWC-CH-HYDF-HYD` — Hydraulic Fallback and Isolation Valve Control

**Architecture & responsibility.** `R_FailOpenDefault` enforces the de-energised safe state: isolation valves default to the direct pedal-to-wheel-cylinder path so loss of all electrical power leaves mechanical/hydraulic braking [R8][R9]. `R_ValveRef` maps authorised `DEM` commands into valve and pump actuation; `R_PressureCtrl` runs a bounded pressure loop with independent redundant sensors; `R_HydMon` checks achieved deceleration, `> 25 %` transverse asymmetry [R2], stall and thermal derate.

```mermaid
flowchart TD
  A["CH_HYDF_Cmd and EMS emergency class"] --> B["R_ValveRef variant hydraulic map"]
  C["Dual pedal pressure and wheel pressure sensors"] --> D["R_PressureCtrl bounded loop"]
  B --> D
  D --> E{"Dual inverted enable active and supply OK"}
  E -- "No" --> F["Fail open direct pedal hydraulic path"]
  E -- "Yes" --> G["Isolation and backup valves energised"]
  G --> H["R_HydMon achieved decel and asymmetry"]
  H --> I["CH_HYDF_HydState and Dem events"]
  H --> J["Thermal derate above 105 C assumption"]
  J --> D
  F --> I
```

**Sequence diagram (total electrical loss fallback takeover).**

```mermaid
sequenceDiagram
  participant PWR as PWR-LV-BACKUP and primary supply
  participant MON as SWC-CH-HYDF-MON
  participant HYD as SWC-CH-HYDF-HYD
  participant VAL as Isolation and fallback valves
  participant PED as ECU-CH-PED hydraulic input
  participant WC as Wheel cylinders
  participant DEMEM as Dem and EDR
  PWR->>MON: Supply voltage and eFuse state
  Note over PWR,MON: Total electrical loss injection
  MON->>HYD: Supply NOT_OK and dual inverted enable zero
  HYD->>VAL: De-energise isolation valves to fail-open default
  VAL-->>HYD: Valve position feedback unavailable when unpowered
  PED->>WC: Direct driver pedal force through hydraulic fallback path
  MON->>DEMEM: C1A01 fallback activated with freeze frame
```

**Interface / calibration / failure modes.** IN: `CH_HYDF_Cmd`, `CH_HYDF_EMSState`, dual pedal and wheel pressure, valve current, supply state; OUT: `CH_HYDF_HydState`, `CH_HYDF_ClampAct`, `CH_HYDF_FallbackActive`. Calibration: `PressureBuildTargetMs` 200 *(assumption from [R15])*, `RegErrorMpa` 0.1 *(assumption)*, `AsymThresholdPct` 25 [R2], `ThermalDerateC` 105 *(assumption)*. Failure: valve coil open/short → fail-open direct hydraulic path + `C1A01` *(illustrative)*; pressure sensor divergence → ignore electronic isolation and revert to direct hydraulic path + `C1A05` *(illustrative)*; transverse asymmetry `> 25 %` → `C1A05` *(illustrative)* and EMS escalation.
