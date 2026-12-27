# SWC-BD-RAIN-CLASS

**Parent ECU:** `ECU-BD-RLS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-rls.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-rls.md).

#### Diagram 8 — `SWC-BD-RAIN-CLASS` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant FE as Optical front end
  participant RAIN as SWC-BD-RAIN-CLASS
  participant ZCU as ZCU-FL wiper decision
  participant DEM as Dem and FiM
  FE->>RAIN: Synchronous IR reflection and dry reference ADC
  ZCU->>RAIN: WiperStrokeStatus over LIN
  RAIN->>RAIN: Blank wiper pass and debounce wet dry transitions
  alt Plausible rain measurement
    RAIN-->>ZCU: RainIntensityOut with validity and counter
  else Emitter fault or contamination confidence loss
    RAIN->>DEM: Report B2214-XX with raw ADC snapshot
    RAIN-->>ZCU: RainValidity INVALID
  end
```
