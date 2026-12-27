# SWC-BD-REAR-BRIDGE

**Parent ECU:** `ECU-BD-CLIM-Z`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-clim-z.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-clim-z.md).

#### Diagram 14 — `SWC-BD-REAR-BRIDGE` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant ZR as ZCU-RL or ZCU-RR
  participant BRIDGE as SWC-BD-REAR-BRIDGE
  participant RBLOW as Rear LIN blower module
  participant DEM as Dem and FiM
  ZR->>BRIDGE: RearSetpoint and rear defog E2E Profile 2
  BRIDGE->>BRIDGE: Check E2E coding and crank shed
  alt Rear zone healthy and not shed
    BRIDGE->>RBLOW: Rear blower and flap commands with counter
    RBLOW-->>BRIDGE: Rear current and Hall status
    BRIDGE-->>ZR: RearZoneStatus nominal
  else Rear LIN timeout or crank shed
    BRIDGE->>RBLOW: Rear blower off
    BRIDGE->>DEM: Report B2216-05 or U0140
    BRIDGE-->>ZR: Rear zone degraded and front defrost retained
  end
```
