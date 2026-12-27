# SWC-BD-DRL-TURN

**Parent ECU:** `ECU-BD-HLD-R`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-r.md).

#### Diagram 11 — `SWC-BD-DRL-TURN` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant LCM as ECU-BD-LCM
  participant DRL as SWC-BD-DRL-TURN
  participant NODE as LIN lamp responder
  participant DEM as Dem and FiM
  LCM->>DRL: TurnHazardCmd and VehicleSpeed E2E
  DRL->>DRL: Enforce 90 per min flash and 1 s ON plus 1.5 s extinction
  DRL->>NODE: LIN DrlTurnDutyOut with counter
  NODE-->>DRL: Channel current and LED open short status
  alt Channel open or short
    DRL->>DEM: Report B2212-07
    DEM-->>LCM: TellTaleReq and isolated channel
  else Channel healthy
    DRL-->>LCM: LampFaultBitmap nominal
  end
```
