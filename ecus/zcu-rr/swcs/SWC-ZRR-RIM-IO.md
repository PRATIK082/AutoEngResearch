# SWC-ZRR-RIM-IO

**Parent ECU:** `ZCU-RR`  
> Canonical package generated from 01d dossier. Source of truth: [zcu-rr.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-rr.md).

### 6.1 `SWC-ZRR-RIM-IO` — Rear-Right Rim I/O, LIN Master, A2B Audio & Aftertreatment Gateway

**Allocation & partition:** AUTOSAR CP ASIL-D partition for safety rim + QM partition for A2B media, separated by FFI firewall · **ASIL / SEC** *(illustrative)*: ASIL-D rim / QM media · **Primary requirements:** `REQ-ZRR-FR-001`, `REQ-ZRR-FR-002`, `REQ-ZRR-SF-003`, `REQ-ZRR-IF-001` · **Domain SWC ancestors:** `SWC-ZC-RIM-IO`, `SWC-ZC-HB-SUP`

Terminates rear-right LIN 2.2A clusters and CAN FD rim branches, runs deterministic LIN schedule tables for the power tailgate, kick sensor, RR door/seat and active exhaust, supervises A2B audio transport to `ECU-IF-AMP` with QM/ASIL FFI separation, and pre-aggregates SCR/AEX, ARS/TPMS/CAMB and RR wheel-speed telemetry with E2E/SecOC validation.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    CAN["CAN FD rim PDU from PduR"]
    SOME["SOME/IP command from ZGW"]
    A2B["A2B audio stream and link status"]
    CHAS["SCR ARS TPMS CAMB and wheel-speed frames"]
  end
  subgraph SWC["SWC-ZRR-RIM-IO CP ASIL-D / QM split"]
    E2E["E2E inverse transformer"]
    SEC["SecOC verify"]
    PL["Plausibility and anti-pinch debounce"]
    SAFE["Safe-default table"]
    SCH["LIN schedule master"]
    ACT["Actuator command arbiter"]
    MED["QM A2B media gate"]
    DEM["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    LIN["LIN 2.2A master clusters"]
    CANOUT["CAN FD rim response"]
    A2BOUT["A2B audio and mute control"]
    PUB["Zone state to ZGW"]
    HVILIN["Tailgate and wheel-speed status to CCM-HVIL"]
  end
  CAN --> E2E
  SOME --> SEC
  CHAS --> PL
  A2B --> MED
  E2E --> PL
  SEC --> PL
  PL -->|Valid| ACT
  PL -->|Invalid| SAFE
  SAFE --> ACT
  SAFE --> DEM
  ACT --> SCH
  ACT --> CANOUT
  ACT --> HVILIN
  ACT --> PUB
  MED -->|"QM media"| A2BOUT
  SAFE -->|"Audio mute on fault"| MED
```

*Diagram basis:* `REQ-ZRR-FR-001`, `REQ-ZRR-IF-001`, `REQ-ZRR-SF-004`.

#### 6.1.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive rim PDU, tailgate command or A2B link event"] --> N1{E2E CRC counter DataID OK}
  N1 -->|No| SAFE["Fail-safe: Substitute safe-default, reverse or halt tailgate and mute A2B audio"]
  N1 -->|Yes| N2{SecOC MAC and freshness OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Tailgate anti-pinch and chassis sensor plausibility OK}
  N3 -->|No| HOLD["Hold last safe state; inhibit non-safety rim actuation and invalid sensor forwarding"]
  N3 -->|Yes| ACT["Execute LIN schedule slot, CAN FD rim frame or A2B stream"]
  SAFE --> DEM["Report Dem DFC `U1002-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any failed E2E/SecOC or anti-pinch check substitutes a safe default, halts tailgate motion, mutes QM A2B media and reports Dem DFC; invalid telemetry is never forwarded (`REQ-ZRR-SF-003`, `REQ-ZRR-SF-004`).

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant APP as "HPC-CENTRAL or BCM logic"
  participant ZGW as "SWC-ZRR-PWR-ZGW"
  participant RIM as "SWC-ZRR-RIM-IO"
  participant BSW as "RTE COM PduR LinSM"
  participant SLV as "RR LIN slave actuator"
  participant AMP as "ECU-IF-AMP A2B"
  participant DEM as "Dem"
  APP->ZGW: SOME/IP TailgateCommand and rear lighting request with E2E
  ZGW->RIM: S/R command via VFB
  RIM->>RIM: Check E2E CRC counter DataID and SecOC MAC
  RIM->BSW: Request LIN schedule slot
  BSW->SLV: LIN header PID and command frame
  SLV-->>BSW: LIN response and anti-pinch status
  BSW-->>RIM: Response timeout or checksum status
  alt Response invalid or anti-pinch fault
  RIM->DEM: Report LIN or anti-pinch DFC
  RIM->AMP: Mute A2B audio and publish safe-default actuator state
  else Response valid
  RIM->ZGW: Publish confirmed actuator and chassis sensor state
  end
```

*Sequence basis:* `UC-ZRR-002`, `UC-ZRR-004`, `REQ-ZRR-SF-004`.

#### 6.1.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> ACTIVE: RTE init and LIN schedule table loaded
  ACTIVE --> DEGRADED: LIN bus-off or 3 frame errors
  ACTIVE --> SAFE_DEFAULT: E2E or SecOC or anti-pinch fail
  DEGRADED --> SAFE_DEFAULT: Debounce expiry
  SAFE_DEFAULT --> ACTIVE: Fault cleared and 5 valid frames
  ACTIVE --> SLEEP: LIN Go-to-Sleep and A2B power-down
  SLEEP --> ACTIVE: LIN wake or CAN FD partial-networking wake
  SAFE_DEFAULT --> INIT: Reset or eFuse rail off
```

| Aspect | Specification |
|---|---|
| Inputs | CAN FD rim ISignalIPdus via PduR (E2E + SecOC); SOME/IP tailgate/door events; A2B audio stream and link status; SCR/AEX/ARS/TPMS/CAMB telemetry; `eFuseStatus`; `StbM` time base |
| Outputs | LIN 2.2A master frames; CAN FD rim actuator frames; A2B audio and mute control; `ZoneActuatorState`/`ZoneSensorState` SOME/IP events; tailgate and wheel-speed status to `SWC-ZRR-CCM-HVIL`; Dem events |
| Scheduling / WCET | 10 ms cyclic main runnable *(illustrative)* on ASIL-D rim partition; QM A2B media task pinned to isolated core; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `RimDebounceCount` = 3, `AntiPinchForceLimit`, `SensorTimeoutMs` = 100, `A2bMuteDebounceMs`, `LinResponseTimeoutMs` = 50 *(illustrative)* |
| Failure modes | E2E CRC/counter/DataID mismatch; SecOC MAC/freshness failure; LIN bus-off or no-response; tailgate anti-pinch fault; A2B link loss; stuck aftertreatment actuator |
| Safe state | Substitute safe default, halt tailgate, isolate rim cluster, mute QM audio and report Dem DFC |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U0140-87`, `U1001-87`, `U1002-68`, `B20C1-2F` (tailgate anti-pinch plausibility), `B20C2-13` (A2B link loss); `0x19`, `0x22` DID `0xF19A`, `0x2F` gated by `0x29` Authentication, `0x31` RID self-test *(illustrative)* |
