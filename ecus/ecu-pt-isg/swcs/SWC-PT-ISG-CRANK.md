# SWC-PT-ISG-CRANK

**Parent ECU:** `ECU-PT-ISG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-isg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-isg.md).

### 6.2 `SWC-PT-ISG-CRANK` — Crank, Restart, Assist and Regen Arbitration

**Responsibility:** execute start/stop and hybrid restart state machine, arbitrate crank priority over assist and regen, enforce BMS regen/charge limits and ESC regen truncation. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC. **Contract:** inputs `Hcu_CrankReq_b`, `Vcu_TorqueReq_nm`, `Bms_ChargeLimit_kW`, `Esc_Truncation_nm`, `EngSpeed_rpm`; outputs `Isg_TorqueReq_nm`, `Isg_Mode`, `Isg_RestartAbort_b`.

```mermaid
flowchart LR
  CR["Hcu_CrankReq_b"] --> PRIO["Crank priority arbiter"]
  VCU["Vcu_TorqueReq_nm"] --> LIM["BMS and ESC envelope clamp"]
  BMS["Bms_ChargeLimit_kW"] --> LIM
  ESC["Esc_Truncation_nm"] --> LIM
  PRIO --> LIM
  ENG["Engine speed feedback"] --> ST["Restart state machine"]
  LIM --> ST
  ST --> OUT["Isg_TorqueReq_nm and mode"]
```

```mermaid
flowchart TD
  RUN["CrankArb_Run 5 ms"] --> E2E["HCU VCU BMS E2E ok"]
  E2E -->|no| SAFE["Torque request zero and restart abort"]
  E2E -->|yes| CRANK["Crank request active"]
  CRANK -->|yes| LIM1["Apply crank torque and timeout limits"]
  CRANK -->|no| LIM2["Clamp assist or regen to BMS and ESC"]
  LIM1 --> ST["State transition with engine speed"]
  LIM2 --> ST
  ST -->|abort or timeout| SAFE
  ST --> OUT["Publish torque request and mode"]
  SAFE --> DTC["Report U0100 U0293 or P1A52"]
```

```mermaid
sequenceDiagram
  participant HCU as "ECU PT HCU or SSS"
  participant BMS as "ECU PT BMS"
  participant SWC as "SWC PT ISG CRANK"
  participant FOC as "SWC PT ISG FOC"
  HCU->>SWC: "Crank request and engine speed"
  BMS->>SWC: "Charge and discharge limits E2E"
  alt crank timeout or comm loss
    SWC->>FOC: "Torque request zero and restart abort"
    SWC->>HCU: "Restart abort status and DTC"
  else valid
    SWC->>FOC: "Crank or assist or regen torque within BMS ESC limits"
  end
```
