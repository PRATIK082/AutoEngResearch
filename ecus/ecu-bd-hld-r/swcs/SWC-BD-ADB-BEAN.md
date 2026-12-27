# SWC-BD-ADB-BEAN

**Parent ECU:** `ECU-BD-HLD-R`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-r.md).

#### Diagram 8 — `SWC-BD-ADB-BEAN` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant ZCU as ZCU-FR RTE
  participant BEAN as SWC-BD-ADB-BEAN
  participant PEER as ECU-BD-HLD-L
  participant DRV as SWC-BD-THERM-DERATE
  participant DEM as Dem and FiM
  ZCU->>BEAN: AdbShadingMask with E2E_OK and SecOC_OK
  BEAN->>PEER: Request symmetry state
  PEER-->>BEAN: PeerShadingState within tolerance
  alt Shading valid and ambient under 7000 lx
    BEAN->>DRV: SegmentMaskOut and current limits
    DRV-->>BEAN: Two-frame confirmation
  else Timeout or asymmetry or ambient above 7000 lx
    BEAN->>DRV: Class C default segment mask
    BEAN->>DEM: Report B2212-01 or B2212-02
    DEM-->>ZCU: Non-flashing AFS failure tell-tale
  end
```
