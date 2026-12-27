# SWC-BD-THEME-SYNC

**Parent ECU:** `ECU-BD-AMB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-amb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-amb.md).

#### Diagram 11 — `SWC-BD-THEME-SYNC` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant CENT as HPC-CENTRAL
  participant BCM as ECU-BD-BCM
  participant SYNC as SWC-BD-THEME-SYNC
  participant MIX as SWC-BD-RGB-MIX
  CENT->>SYNC: DriveModeState E2E Profile 2
  SYNC->>SYNC: Arbitrate welcome and door-event priority
  alt RUN and no crash veto
    SYNC->>MIX: FadeProgress ramp over bounded 20 ms ticks
  else CrashOffReq or ShedCommand
    BCM->>SYNC: CrashOffReq or crank shed
    SYNC->>MIX: All channels off
  end
```
