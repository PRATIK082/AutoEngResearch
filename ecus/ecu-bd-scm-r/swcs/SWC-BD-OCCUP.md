# SWC-BD-OCCUP

**Parent ECU:** `ECU-BD-SCM-R`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-r.md).

#### Diagram 14 — `SWC-BD-OCCUP` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant NODE as Occupancy mat LIN responder
  participant OCC as SWC-BD-OCCUP
  participant SRS as ECU-CH-SRS consumer
  participant DEM as Dem and FiM
  NODE->>OCC: LIN raw channel frame with counter and checksum
  OCC->>OCC: Self-test plausibility and saturation checks
  alt Classification valid
    OCC->>SRS: OccupancyState and confidence E2E Profile 2
  else Sensor fault or self-test fail
    OCC->>SRS: OccupancyState INVALID sentinel
    OCC->>DEM: Report B2217-07 with snapshot
    DEM-->>OCC: FiM inhibit adaptive restraint reliance
  end
```
