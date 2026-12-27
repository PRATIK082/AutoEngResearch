# SWC-BD-AGS-THERM

**Parent ECU:** `ECU-BD-AGS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ags.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ags.md).

#### Diagram 14 — `SWC-BD-AGS-THERM` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant ECM as "ECU-PT-ECM and ECU-PT-TMS"
  participant TSUP as "ECU-EN-TSUP"
  participant THERM as "SWC-BD-AGS-THERM"
  participant ARB as "SWC-BD-AGS-ARBIT"
  ECM->>THERM: "Coolant oil charge-air temperature and towing flag"
  TSUP->>THERM: "Battery temperature and cooling request"
  THERM->>THERM: "Evaluate worst-case margin and hysteresis"
  alt Thermal margin low or calibration CRC invalid
    THERM->>ARB: "ThermalAllowance zero and cooling override"
    THERM->>ECM: "Raw AgsThermalEvidence open request"
  else Thermal margin sufficient
    THERM->>ARB: "Bounded closure allowance"
  end
```
