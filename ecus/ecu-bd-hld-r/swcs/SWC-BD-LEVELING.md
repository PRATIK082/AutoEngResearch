# SWC-BD-LEVELING

**Parent ECU:** `ECU-BD-HLD-R`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-r.md).

#### Diagram 14 — `SWC-BD-LEVELING` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS leveling producer
  participant LEV as SWC-BD-LEVELING
  participant SERVO as Leveling servo responder
  participant DEM as Dem and FiM
  ADAS->>LEV: LevelingCmd E2E Profile 2
  LEV->>LEV: Clamp to legal cut-off travel
  LEV->>SERVO: LIN drive direction and Hall target
  SERVO-->>LEV: Hall position and motor current
  alt Hall no-progress or stall
    LEV->>SERVO: Motor cut-off
    LEV->>DEM: Report B2212-06 with snapshot
    DEM-->>ADAS: ADB inhibit and nominal level held
  else Target reached
    LEV-->>ADAS: LevelingAchieved and symmetry OK
  end
```
