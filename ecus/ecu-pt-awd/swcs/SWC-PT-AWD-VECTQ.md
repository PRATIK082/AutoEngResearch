# SWC-PT-AWD-VECTQ

**Parent ECU:** `ECU-PT-AWD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-awd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-awd.md).

### 6.2 `SWC-PT-AWD-VECTQ` — Axle Coupling and Differential Torque Distribution

**Responsibility:** convert clamped `MDiff` and coupling demand into left/right clutch current/pressure commands using `MOut1 = 1/2 (MIn + MDiff)` and `MOut2 = 1/2 (MIn - MDiff)`, respecting actuator potential and dual-inverted enable. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC. **Contract:** inputs `Awd_MdiffCmd_nm`, `Awd_CouplingCmd_pct`, `PtTqWhl`, `Awd_ActuatorPotential_nm`, current readback; outputs left/right clutch drives, `PtTqDistrb_AwdActual`, `Awd_DrvFault`.

```mermaid
flowchart LR
  MD["Clamped MDiff and coupling"] --> SPLIT["MOut1 and MOut2 split law"]
  TQ["PtTqWhl total input torque"] --> SPLIT
  POT["Actuator potential"] --> SPLIT
  SPLIT --> MAP["Current pressure map"]
  MAP --> EN["Dual inverted driver enable"]
  EN --> CL["Left and right clutches and coupling"]
  CL --> FB["Current readback"]
  FB --> MON["Torque and current plausibility"]
  MON --> SPLIT
```

```mermaid
flowchart TD
  RUN["VectorTq_Run 5 ms"] --> VALID["Arbiter status active and E2E ok"]
  VALID -->|no| SAFE["Zero MDiff disable drives passive coupling"]
  VALID -->|yes| SUM["Check MOut1 plus MOut2 equals MIn"]
  SUM -->|mismatch| SAFE
  SUM -->|ok| LIM["Clamp MDiff to actuator potential"]
  LIM --> DRV["Command clutch currents with slew limit"]
  DRV --> FB["Current readback within tolerance"]
  FB -->|no| SAFE
  FB -->|yes| PUB["Publish actual split and potential"]
  SAFE --> DTC["Report P1A32 or P1A34 fault"]
```

```mermaid
sequenceDiagram
  participant ARB as "SWC PT AWD ESCARB"
  participant TH as "SWC PT AWD CLUTHTH"
  participant SWC as "SWC PT AWD VECTQ"
  participant CL as "Clutch actuators"
  ARB->>SWC: "Clamped MDiff and coupling command"
  TH->>SWC: "Actuator potential from clutch thermal model"
  alt potential below request or current mismatch
    SWC->>CL: "Disable drives and passive coupling"
    SWC->>ARB: "Actual MDiff zero and derate status"
  else valid
    SWC->>CL: "Left and right current commands dual inverted enable"
    CL-->>SWC: "Current readback"
    SWC->>ARB: "Actual split and potential"
  end
```
