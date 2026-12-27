# SWC-PT-ISG-SAFEGATE

**Parent ECU:** `ECU-PT-ISG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-isg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-isg.md).

### 6.3 `SWC-PT-ISG-SAFEGATE` — Torque Plausibility, E2E/SecOC and FSR Safe State

**Responsibility:** verify command/decode plausibility, E2E/SecOC freshness, torque deviation and HV interlock state; select FSR safe state (0-torque control, ASC or freewheeling) and request active discharge. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC. **Contract:** inputs `Vcu_TorqueCmd_nm`, `Isg_ActualTorque_nm`, `E2E_Status`, `SecOC_Status`, `Hvil_Closed_b`, `Hw_Trip_b`; outputs `Isg_GateInhibit_b`, `Isg_SafeState`, `Isg_ActiveDischargeReq_b`, `Isg_SafeStatus`.

```mermaid
flowchart LR
  CMD["Torque command E2E SecOC"] --> CHK["Command range and freshness"]
  ACT["Actual torque and resolver"] --> CMP["Torque deviation monitor"]
  CHK --> CMP
  HV["HVIL and contactor state"] --> CMP
  HW["DESAT and OC hardware trip"] --> CMP
  CMP --> FSR["FSR safe state selector"]
  FSR --> INH["Gate inhibit and active discharge"]
  FSR --> DEM["Dem safety events"]
```

```mermaid
flowchart TD
  RUN["SafeGate_Run 5 ms"] --> AUTH["E2E and SecOC ok"]
  AUTH -->|no| SAFE["Gate inhibit zero torque or ASC freewheel"]
  AUTH -->|yes| HVIL["HVIL and contactor state valid for HV variant"]
  HVIL -->|no| SAFE
  HVIL -->|yes| HW["No DESAT OC or OT hardware trip"]
  HW -->|no| SAFE
  HW -->|yes| TOL["Torque deviation below calibrated tolerance"]
  TOL -->|no| SAFE
  TOL -->|yes| PASS["Allow validated torque command"]
  SAFE --> DIS["Request active discharge on HV variant"]
  SAFE --> DTC["Latch safety DTC and propulsion unavailable"]
```

```mermaid
sequenceDiagram
  participant VCU as "ECU PT VCU"
  participant BMS as "ECU PT BMS and HV JB"
  participant SWC as "SWC PT ISG SAFEGATE"
  participant HW as "Gate driver and active discharge"
  VCU->>SWC: "Torque command with E2E and SecOC"
  BMS->>SWC: "HVIL closed and contactor state"
  alt freshness loss or HVIL open or torque deviation
    SWC->>HW: "Gate inhibit and FSR safe state and active discharge"
    SWC->>VCU: "Propulsion unavailable and torque zero confirmed"
  else valid
    SWC->>VCU: "Torque enable and actual torque status"
  end
```
