# SWC-PT-CMU-BAL

**Parent ECU:** `ECU-PT-CMU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-cmu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-cmu.md).

### 6.3 `SWC-PT-CMU-BAL` — Passive/Active Balancing with Thermal Guard

**Responsibility:** apply timed bleed or active transfer strictly inside calibrated cell-delta and temperature windows, with dual-inverted enable and immediate inhibit on any chain, cell or thermal fault. **Partition:** AUTOSAR CP R24-11 QM/ASIL-B *(illustrative)* SWC segregated from ASIL-D measurement by FFI. **Contract:** inputs `CMU_CellV`, `CMU_CellTemp`, `Bms_BalEnable_b`, `Cfg_BalLimits`; outputs `Bal_ChannelMask`, `Bal_Enable`, `Bal_EnableInv`, `Bal_Status`.

```mermaid
flowchart LR
  VEC["CMU_CellV and CMU_CellTemp"] --> GATE["Fault and window gate"]
  BMS["Bms_BalEnable_b"] --> GATE
  GATE --> SEL["Select channels above delta"]
  SEL --> TIMER["Bounded balancing timer"]
  TIMER --> EN["Dual inverted FET enable"]
  EN --> FET["Passive or active balancing circuit"]
  FET --> MON["Current and temperature monitor"]
  MON --> GATE
```

```mermaid
flowchart TD
  RUN["Balancing_Run 100 ms"] --> FAULT["No cell chain or thermal fault"]
  FAULT -->|no| SAFE["All balancing FETs off dual inverted disable"]
  FAULT -->|yes| WIN["Cell delta above threshold and temp inside window"]
  WIN -->|no| OFF["Balancing off"]
  WIN -->|yes| TIMER["Activate bounded timer and current clamp"]
  TIMER --> CUR["Balancing current and temp within envelope"]
  CUR -->|no| SAFE
  CUR -->|yes| ACT["Publish active channel mask"]
  SAFE --> DTC["Report balancing inhibit via BMS proxy"]
```

```mermaid
sequenceDiagram
  participant BMS as "ECU PT BMS master"
  participant SWC as "SWC PT CMU BAL"
  participant FET as "Balancing FETs"
  BMS->>SWC: "Bms_BalEnable_b and signed balancing window"
  SWC->>SWC: "Check cell delta temperature and chain health"
  alt any fault or window breach
    SWC->>FET: "Dual inverted disable all channels off"
    SWC->>BMS: "Balancing inhibited and fault status"
  else valid
    SWC->>FET: "Channel mask and bounded timer enable"
    SWC->>BMS: "Active balancing channels and duty"
  end
```
