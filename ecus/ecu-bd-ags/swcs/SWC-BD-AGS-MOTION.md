# SWC-BD-AGS-MOTION

**Parent ECU:** `ECU-BD-AGS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ags.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ags.md).

#### Diagram 11 — `SWC-BD-AGS-MOTION` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant ARB as "SWC-BD-AGS-ARBIT"
  participant MOT as "SWC-BD-AGS-MOTION"
  participant NODE as "LIN smart shutter responder"
  participant EFUSE as "Aero eFuse and crash veto"
  ARB->>MOT: "AgsCmdOut bounded closure target"
  MOT->>EFUSE: "Read current sense and trip status"
  MOT->>NODE: "LIN actuator frame with counter and enhanced checksum"
  NODE-->>MOT: "Position Hall and potentiometer motor current NTC"
  alt Obstruction current spike or stall
    MOT->>NODE: "Single reversal then OPEN command"
    MOT->>EFUSE: "De-energise aero H-bridge only"
    MOT->>MOT: "Latch closure inhibit until authenticated reset"
  else Position confirmed
    MOT-->>ARB: "AgsPosition confirmed"
  end
```
