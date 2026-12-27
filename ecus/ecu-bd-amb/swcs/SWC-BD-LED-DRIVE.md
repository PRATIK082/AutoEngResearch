# SWC-BD-LED-DRIVE

**Parent ECU:** `ECU-BD-AMB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-amb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-amb.md).

#### Diagram 14 — `SWC-BD-LED-DRIVE` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant MIX as SWC-BD-RGB-MIX
  participant DRV as SWC-BD-LED-DRIVE
  participant NODE as LIN RGB responder
  participant EFUSE as Smart eFuse group
  MIX->>DRV: RgbSetpointOut for dashboard and door zones
  DRV->>EFUSE: Read channel current and trip status
  DRV->>NODE: LIN RGB frame with counter and enhanced checksum
  NODE-->>DRV: Channel current NTC Response_Error
  alt Overtemperature or short circuit
    DRV->>EFUSE: Latch-off affected ambient channel only
    DRV->>DRV: Preserve ASIL B eFuse group untouched
  else Channels nominal
    DRV-->>MIX: Channel confirmation
  end
```
