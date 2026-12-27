# SWC-ZRL-RIM-IO

**Parent ECU:** `ZCU-RL`  
> Canonical package generated from 01d dossier. Source of truth: [zcu-rl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-rl.md).

### 6.1 `SWC-ZRL-RIM-IO` — Rear-Left Rim I/O, LIN Master & Rear Camera Aggregation

**Allocation & partition:** AUTOSAR CP ASIL-D partition on zone application core, safety-island monitored · **ASIL / SEC** *(illustrative)*: ASIL-D / SecOC · **Primary requirements:** `REQ-ZRL-FR-001`, `REQ-ZRL-FR-002`, `REQ-ZRL-SF-003`, `REQ-ZRL-IF-001` · **Domain SWC ancestors:** `SWC-ZC-RIM-IO`, `SWC-ZC-HB-SUP`

Terminates rear-left LIN 2.2A clusters and CAN FD rim branches, runs deterministic LIN schedule tables for the RL door/seat, fuel supply and rear-left lighting, and pre-aggregates rear camera and RL wheel-speed telemetry with E2E/SecOC validation before publishing zone state to `SWC-ZRL-ZGW-TSN`.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    CAN["CAN FD rim PDU from PduR"]
    SOME["SOME/IP command from ZGW"]
    CAM["Rear camera and RL wheel speed"]
    FUEL["Fuel pump and seat feedback"]
  end
  subgraph SWC["SWC-ZRL-RIM-IO CP ASIL-D partition"]
    E2E["E2E inverse transformer"]
    SEC["SecOC verify"]
    PL["Plausibility and debounce"]
    SAFE["Safe-default table"]
    SCH["LIN schedule master"]
    ACT["Actuator command arbiter"]
    DEM["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    LIN["LIN 2.2A master clusters"]
    CANOUT["CAN FD rim response"]
    PUB["Zone state to ZGW"]
    EPBG["Wheel-speed and door status to EPB gateway"]
  end
  CAN --> E2E
  SOME --> SEC
  CAM --> PL
  FUEL --> PL
  E2E --> PL
  SEC --> PL
  PL -->|Valid| ACT
  PL -->|Invalid| SAFE
  SAFE --> ACT
  SAFE --> DEM
  ACT --> SCH
  ACT --> CANOUT
  ACT --> EPBG
  SCH --> LIN
  ACT --> PUB
```

*Diagram basis:* `REQ-ZRL-FR-001`, `REQ-ZRL-IF-001`, `REQ-ZRL-SF-003`.

#### 6.1.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive rim PDU or rear camera and wheel-speed frame"] --> N1{E2E CRC counter DataID OK}
  N1 -->|No| SAFE["Fail-safe: Substitute configured safe-default and inhibit RL rim actuation"]
  N1 -->|Yes| N2{SecOC MAC and freshness OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Signal range and anti-pinch plausibility OK}
  N3 -->|No| HOLD["Hold last safe state; inhibit non-safety rim output and invalid sensor forwarding"]
  N3 -->|Yes| ACT["Execute LIN schedule slot or authenticated CAN FD rim frame"]
  SAFE --> DEM["Report Dem DFC `U1002-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any failed E2E/SecOC or plausibility check substitutes a configured safe default, reports the local Dem DFC and never forwards invalid wheel-speed or camera data (`REQ-ZRL-SF-003`).

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant APP as "HPC-CENTRAL or BCM logic"
  participant ZGW as "SWC-ZRL-ZGW-TSN"
  participant RIM as "SWC-ZRL-RIM-IO"
  participant BSW as "RTE COM PduR LinSM"
  participant SLV as "RL LIN slave actuator"
  participant DEM as "Dem"
  APP->ZGW: SOME/IP DoorLockCommand and rear lighting request with E2E
  ZGW->RIM: S/R command via VFB
  RIM->>RIM: Check E2E CRC counter DataID and SecOC MAC
  RIM->BSW: Request LIN schedule slot
  BSW->SLV: LIN header PID and command frame
  SLV-->>BSW: LIN response status
  BSW-->>RIM: Response timeout or checksum status
  alt Response or check invalid
  RIM->DEM: Report LIN or E2E DFC
  RIM->ZGW: Publish safe-default actuator state
  else Response valid
  RIM->ZGW: Publish confirmed actuator and wheel-speed state
  end
```

*Sequence basis:* `UC-ZRL-002`, `UC-ZRL-004`.

#### 6.1.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> ACTIVE: RTE init and LIN schedule table loaded
  ACTIVE --> DEGRADED: LIN bus-off or 3 frame errors
  ACTIVE --> SAFE_DEFAULT: E2E or SecOC or plausibility fail
  DEGRADED --> SAFE_DEFAULT: Debounce expiry
  SAFE_DEFAULT --> ACTIVE: Fault cleared and 5 valid frames
  ACTIVE --> SLEEP: LIN Go-to-Sleep and no pending command
  SLEEP --> ACTIVE: LIN wake or CAN FD partial-networking wake
  SAFE_DEFAULT --> INIT: Reset or eFuse rail off
```

| Aspect | Specification |
|---|---|
| Inputs | CAN FD rim ISignalIPdus via PduR (E2E + SecOC); SOME/IP door/lighting events; rear camera and RL wheel-speed signals; `eFuseStatus`; `StbM` dual-domain time base |
| Outputs | LIN 2.2A master frames; CAN FD rim actuator frames; `ZoneActuatorState`/`ZoneSensorState` SOME/IP events; wheel-speed and door status to `SWC-ZRL-EPB-GW`; Dem events |
| Scheduling / WCET | 10 ms cyclic main runnable *(illustrative)* on ASIL-D partition; LIN schedule table managed by LinSM at 1-20 kbit/s; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `RimDebounceCount` = 3, `SensorTimeoutMs` = 100, `AntiPinchForceLimit`, `SafeDefaultSubstitute` per actuator, `LinResponseTimeoutMs` = 50 *(illustrative)* |
| Failure modes | E2E CRC/counter/DataID mismatch; SecOC MAC/freshness failure; LIN no-response or checksum error; CAN FD bus-off; stuck latch feedback; invalid safe-default table CRC |
| Safe state | Substitute configured safe default, inhibit RL rim actuation, report Dem DFC; never forward invalid wheel-speed or camera telemetry |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U0140-87`, `U1001-87`, `U1002-68`, `B20A1-2F` (RL latch plausibility); `0x19`, `0x22` DID `0xF19A`, `0x2F` gated by `0x29` Authentication, `0x31` RID self-test *(illustrative)* |
