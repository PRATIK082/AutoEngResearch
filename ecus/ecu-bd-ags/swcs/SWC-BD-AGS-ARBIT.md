# SWC-BD-AGS-ARBIT

**Parent ECU:** `ECU-BD-AGS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ags.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ags.md).

#### Diagram 8 — `SWC-BD-AGS-ARBIT` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant CRASH as "ECU-CH-CRASH and ECU-CH-PED-PROT"
  participant ZCU as "ZCU-FL gateway and hardwired veto"
  participant ARB as "SWC-BD-AGS-ARBIT"
  participant MOT as "SWC-BD-AGS-MOTION"
  CRASH->>ZCU: "PedImpactConf E2E Profile 5 and SecOC MAC"
  ZCU->>ARB: "RTE veto with authenticity status"
  alt No active impact and cooling margin valid
    ARB->>MOT: "Bounded AgsCmdOut closure target"
    MOT-->>ARB: "Position confirmation"
  else Impact confidence or communication loss
    ZCU->>ZCU: "Assert discrete hardwired fail-open enable"
    ARB->>MOT: "Immediate OPEN and latch closure inhibit"
  end
```
