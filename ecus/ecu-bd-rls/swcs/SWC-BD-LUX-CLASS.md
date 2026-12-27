# SWC-BD-LUX-CLASS

**Parent ECU:** `ECU-BD-RLS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-rls.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-rls.md).

#### Diagram 11 — `SWC-BD-LUX-CLASS` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant FE as Ambient photodiodes
  participant LUX as SWC-BD-LUX-CLASS
  participant ZCU as ZCU-FL lighting decision
  participant DEM as Dem and FiM
  FE->>LUX: Wide and narrow ambient ADC plus NTC
  LUX->>LUX: Compensation plausibility and filtering
  alt Lux plausible
    LUX-->>ZCU: AmbientLuxOut and LuxValidity
    ZCU->>ZCU: UN R48 Annex 13 1000 lx ON 2 s and 7000 lx OFF 5 to 300 s
  else Saturation or implausible step or stuck
    LUX->>DEM: Report B2214-XX with snapshot
    LUX-->>ZCU: LuxValidity INVALID and 0xFFFF sentinel
  end
```
