# SWC-BD-AIR-DIST

**Parent ECU:** `ECU-BD-CLIM-Z`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-clim-z.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-clim-z.md).

#### Diagram 11 — `SWC-BD-AIR-DIST` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant ZONE as SWC-BD-ZONE-SETPOINT
  participant AIR as SWC-BD-AIR-DIST
  participant FLAP as LIN flap responder
  participant BLOW as LIN blower responder
  participant DEM as Dem and FiM
  ZONE->>AIR: DefrostOverrideOut and flap targets
  AIR->>FLAP: LIN FlapCmdOut with counter
  AIR->>BLOW: LIN BlowerDutyOut with counter
  FLAP-->>AIR: Hall position stall and Response_Error
  BLOW-->>AIR: Motor current NTC and eFuse status
  alt Flap stall or blower overcurrent
    AIR->>FLAP: Cut motor and fallback to fresh-air default
    AIR->>DEM: Report B2216-02 or B2216-04 with snapshot
  else Actuators confirmed
    AIR-->>ZONE: Airflow achieved
  end
```
