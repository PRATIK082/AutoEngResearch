# SWC-PT-AEX-FLAPCTL

**Parent ECU:** `ECU-PT-AEX`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-aex.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-aex.md).

### 6.1 `SWC-PT-AEX-FLAPCTL` — Flap Position Control and Passive-Safe Drive

**Responsibility:** closed-loop position control, end-stop handling, dual-inverted H-bridge enable, passive-open spring-return supervision. **Partition:** AUTOSAR CP R24-11 `ASIL-A` *(illustrative)* application SWC on `ZCU-RR`. **Contract:** inputs `Aex_PosTarget_pct`, `Aex_PosActual_pct`, `Aex_Inhibit_b`, `Aex_LinAge_ms`; output `Aex_HBridgeCmd`, `Aex_PosActual_pct`, `Aex_DrvFault`.

```mermaid
flowchart LR
  TGT["Aex_PosTarget_pct with E2E"] --> GATE["Safe gate and plausibility"]
  POS["Aex_PosActual_pct"] --> GATE
  GATE --> PI["Bounded position controller"]
  PI --> LIM["Slew and duty clamp"]
  LIM --> EN["Dual inverted H bridge enable"]
  EN --> ACT["Actuator and passive open spring"]
  ACT --> POS
  GATE --> DEM["Dem stall and timeout events"]
```

```mermaid
flowchart TD
  START["FlapCtl_Run 20 ms"] --> E2E["E2E and heartbeat valid"]
  E2E -->|no| SAFE["Disable H bridge and passive open"]
  E2E -->|yes| INH["Thermal inhibit clear"]
  INH -->|no| SAFE
  INH -->|yes| PLAUS["Position sensor plausible"]
  PLAUS -->|no| SAFE
  PLAUS -->|yes| CURR["Motor current below stall limit"]
  CURR -->|no| SAFE
  CURR -->|yes| DRV["Closed loop to target with slew clamp"]
  SAFE --> DTC["Report DTC and fail silent"]
```

```mermaid
sequenceDiagram
  participant ECM as "ECU PT ECM or PCM"
  participant GW as "ZCU RR gateway E2E"
  participant SWC as "SWC PT AEX FLAPCTL"
  participant DRV as "H bridge and actuator"
  ECM->>GW: "Target position and inhibit over CAN FD"
  GW->>SWC: "Checked position target and inhibit"
  alt inhibit or E2E or stall fault
    SWC->>DRV: "H bridge off and passive open target"
    SWC->>ECM: "Fault status and freeze frame trigger"
  else valid request
    SWC->>DRV: "Bounded duty and dual inverted enable"
    DRV-->>SWC: "Position and current feedback"
    SWC->>ECM: "Actual position and health"
  end
```
