# SWC-BD-ZONE-SETPOINT

**Parent ECU:** `ECU-BD-CLIM-Z`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-clim-z.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-clim-z.md).

#### Diagram 8 — `SWC-BD-ZONE-SETPOINT` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant BCM as ECU-BD-BCM
  participant ZONE as SWC-BD-ZONE-SETPOINT
  participant AIR as SWC-BD-AIR-DIST
  participant DEM as Dem and FiM
  BCM->>ZONE: DefrostReq E2E_OK SecOC_OK
  ZONE->>ZONE: Check dual-inverted enable and demist hysteresis
  alt Valid defrost request
    ZONE->>AIR: DefrostOverrideOut recirculation OFF and max blower
    AIR-->>ZONE: Defrost airflow confirmation
  else E2E or enable fault
    ZONE->>AIR: Fresh-air defrost default
    ZONE->>DEM: Report B2216-01 with snapshot
  end
```
