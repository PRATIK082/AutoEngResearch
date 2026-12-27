# SWC-BD-LED-CURR

**Parent ECU:** `ECU-BD-HLD-L`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-l.md).

#### Diagram 12 — `SWC-BD-LED-CURR` timing and state view (SWE.3)

```mermaid
stateDiagram-v2
  state "NOMINAL_CURRENT" as NOM
  state "THERMAL_DERATE_STEP1" as D1
  state "THERMAL_DERATE_STEP2" as D2
  state "CLASS_C_ONLY" as CLC
  state "HARDWARE_CUTOFF" as OFF
  [*] --> NOM
  NOM --> D1: Junction above 105 degC
  D1 --> D2: Junction above 115 degC
  D2 --> OFF: Junction above 125 degC
  D2 --> D1: Junction below 110 degC
  D1 --> NOM: Junction below 100 degC
  NOM --> CLC: Segment open or short outside Class C
  CLC --> NOM: Fault cleared and retest passed
  OFF --> CLC: Overcurrent cleared and eFuse reset
```
