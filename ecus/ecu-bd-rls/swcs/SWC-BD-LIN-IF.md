# SWC-BD-LIN-IF

**Parent ECU:** `ECU-BD-RLS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-rls.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-rls.md).

#### Diagram 14 — `SWC-BD-LIN-IF` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant NODE as Optical LIN responder
  participant IF as SWC-BD-LIN-IF
  participant E2E as AUTOSAR E2E Transformer
  participant DEC as ZCU-FL lighting decision
  participant DEM as Dem and FiM
  NODE-->>IF: 0x3D lux rain validity counter checksum
  IF->>IF: Verify checksum counter and configured profile frame age
  alt Frame valid and sensor VALID
    IF->>E2E: AmbientLux and RainIntensity with Data-ID
    E2E-->>DEC: Protected CAN FD I-PDU
  else Checksum counter timeout or INVALID
    IF->>E2E: INVALID sentinel 0xFFFF and status
    IF->>DEM: Report B2214-08 or U0140
    E2E-->>DEC: Protected INVALID status
  end
```
