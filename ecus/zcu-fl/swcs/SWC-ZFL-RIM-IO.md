# SWC-ZFL-RIM-IO

**Parent ECU:** `ZCU-FL`  
> Canonical package generated from 01d dossier. Source of truth: [zcu-fl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-fl.md).

### 5.1 SWC-1 — `SWC-ZFL-RIM-IO` (Regional I/O & Actuator / LIN Master Control)

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  subgraph INPUTS["Upstream ports"]
    CAN["CAN FD rim PDU from PduR"]
    SOME["SOME/IP command from ZGW"]
    SENS["FL sensor signals"]
  end
  subgraph SWC["SWC-ZFL-RIM-IO ASIL-D partition"]
    E2E["E2E inverse transformer"]
    SEC["SecOC verify"]
    PL["Plausibility and debounce"]
    SAFE["Safe-default table"]
    SCH["LIN schedule master"]
    ACT["Actuator command arbiter"]
    DEM["Dem event reporter"]
  end
  subgraph OUTPUTS["Downstream ports"]
    LIN["LIN 2.2A clusters"]
    CANOUT["CAN FD rim response"]
    PUB["Zone state to ZGW"]
  end
  CAN --> E2E
  SOME --> SEC
  SENS --> PL
  E2E --> PL
  SEC --> PL
  PL -->|Valid| ACT
  PL -->|Invalid| SAFE
  SAFE --> ACT
  SAFE --> DEM
  ACT --> SCH
  ACT --> CANOUT
  SCH --> LIN
  ACT --> PUB
```

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  A["Receive rim PDU or command"] --> B{"E2E CRC counter DataID OK"}
  B -->|No| Z["Substitute configured safe default"]
  B -->|Yes| C{"SecOC MAC and freshness OK"}
  C -->|No| Z
  C -->|Yes| D{"Signal range and plausibility OK"}
  D -->|No| Z
  D -->|Yes| E{"Zone state permits actuation"}
  E -->|No| F["Hold last safe command and report block"]
  E -->|Yes| G{"eFuse rail enabled for target"}
  G -->|No| F
  G -->|Yes| H["Issue LIN schedule or CAN FD actuator frame"]
  Z --> Y["Report Dem DFC and increment error counter"]
  F --> Y
```

#### 5.1.3 Sequence diagram

```mermaid
sequenceDiagram
  participant APP as "HPC-CENTRAL or BCM logic"
  participant ZGW as "SWC-ZFL-ZGW-TSN"
  participant RIM as "SWC-ZFL-RIM-IO"
  participant BSW as "RTE COM PduR LinSM"
  participant SLV as "FL LIN slave actuator"
  participant DEM as "Dem"
  APP->>ZGW: SOME/IP DoorLockCommand E2E protected
  ZGW->>RIM: S/R command via VFB
  RIM->>RIM: Check E2E CRC counter DataID
  RIM->>BSW: Request LIN schedule slot
  BSW->>SLV: LIN header PID and command frame
  SLV-->>BSW: LIN response status
  BSW-->>RIM: Response timeout or checksum status
  alt Response invalid
    RIM->>DEM: Report LIN response DFC
    RIM->>ZGW: Publish safe-default actuator state
  else Response valid
    RIM->>ZGW: Publish confirmed actuator state
  end
```

#### 5.1.4 State machine view

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ACTIVE: RTE init and schedule table loaded
  ACTIVE --> DEGRADED: LIN bus-off or 3 frame errors
  ACTIVE --> SAFE_DEFAULT: E2E or SecOC or plausibility fail
  DEGRADED --> SAFE_DEFAULT: Debounce expiry
  SAFE_DEFAULT --> ACTIVE: Fault cleared and 5 valid frames
  ACTIVE --> SLEEP: LIN Go-to-Sleep and no pending command
  SLEEP --> ACTIVE: LIN wake or CAN FD partial networking wake
  SAFE_DEFAULT --> [*]: Reset or eFuse rail off
```

#### 5.1.5 Ports, scheduling, calibration and failure modes

| Aspect | Specification |
|---|---|
| Inputs | CAN FD rim ISignalIPdus via PduR (E2E + SecOC); SOME/IP door/lock/lighting events via `SWC-ZFL-ZGW-TSN`; raw FL sensor signals; eFuse rail-enable status from `SWC-ZFL-PWR-EFUSE`; `StbM` time base |
| Outputs | LIN 2.2A master headers + command frames; CAN FD rim actuator frames; `ZoneActuatorState` and `ZoneSensorState` SOME/IP events; Dem events |
| Scheduling | 10 ms cyclic main runnable *(illustrative)* on ASIL-D partition; LIN schedule table managed by LinSM at 1-20 kbit/s per [LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26; WCET <= 2 ms *(illustrative)*; interrupt-triggered E2E/SecOC check on reception |
| Calibration *(illustrative)* | `RimDebounceCount` = 3, `SensorTimeoutMs` = 100, `PlausibilityRateLimit` per signal, `SafeDefaultSubstitute` per actuator, `LinResponseTimeoutMs` = 50 |
| Failure modes | E2E CRC/counter/DataID mismatch; SecOC MAC/freshness failure; LIN no-response or checksum error; CAN FD bus-off; stuck actuator feedback; invalid safe-default table CRC |
| Safe state | Substitute configured safe default, inhibit rim actuation, report Dem DFC; never forward invalid PDU (`REQ-ZFL-FR-001`) |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U0140-87` (lost communication with BCM), `U1001-87` (LIN cluster 1 no response), `U1002-68` (E2E/SecOC invalid PDU), `C10A1-2F` (FL lamp plausibility); services `0x19` ReadDTCInformation, `0x22` DID `0xF19A` LIN cluster health, `0x2F` I/O Control gated by `0x29` Authentication, `0x31` RID self-test |
