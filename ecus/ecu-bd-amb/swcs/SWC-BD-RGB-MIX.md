# SWC-BD-RGB-MIX

**Parent ECU:** `ECU-BD-AMB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-amb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-amb.md).

#### Diagram 8 — `SWC-BD-RGB-MIX` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant SYNC as SWC-BD-THEME-SYNC
  participant MIX as SWC-BD-RGB-MIX
  participant DRV as SWC-BD-LED-DRIVE
  participant DEM as Dem and FiM
  SYNC->>MIX: RgbTheme and fade progress
  MIX->>MIX: Verify E2E and gamma table CRC
  alt Calibration valid
    MIX->>DRV: Bounded RgbSetpointOut per zone
    DRV-->>MIX: Channel confirmation
  else CRC invalid
    MIX->>DEM: Report B2219-09 with snapshot
    MIX->>DRV: All channels off
  end
```
