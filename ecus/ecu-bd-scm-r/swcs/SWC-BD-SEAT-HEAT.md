# SWC-BD-SEAT-HEAT

**Parent ECU:** `ECU-BD-SCM-R`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-r.md).

#### Diagram 11 — `SWC-BD-SEAT-HEAT` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant HMI as HPC-CENTRAL comfort HMI
  participant HEAT as SWC-BD-SEAT-HEAT
  participant EFUSE as Smart eFuse channel
  participant NODE as Smart heater edge node
  participant DEM as Dem and FiM
  HMI->>HEAT: SeatHeatCmd level 2 over CAN FD E2E
  HEAT->>EFUSE: Read analog current sense and trip status
  EFUSE-->>HEAT: Current nominal and no trip
  HEAT->>NODE: LIN HeaterDutyCmd with counter
  NODE-->>HEAT: NTC temperature and channel current
  alt NTC above 42 degC
    HEAT->>NODE: Reduced duty cycle step
    HEAT->>DEM: Report thermal derate event
  else NTC open or short
    HEAT->>EFUSE: Request channel latch-off
    HEAT->>DEM: Report B2217-02 with snapshot
  end
```
