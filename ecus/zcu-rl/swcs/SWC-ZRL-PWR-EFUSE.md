# SWC-ZRL-PWR-EFUSE

**Parent ECU:** `ZCU-RL`  
> Canonical package generated from 01d dossier. Source of truth: [zcu-rl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-rl.md).

### 6.3 `SWC-ZRL-PWR-EFUSE` — ZONE-RL Power Distribution / eFuse & Sleep-Wake Supervision

**Allocation & partition:** AUTOSAR CP ASIL-D power partition plus safety-island hardware veto · **ASIL / SEC** *(illustrative)*: ASIL-D / P1 · **Primary requirements:** `REQ-ZRL-FR-003`, `REQ-ZRL-ENV-001`, `REQ-ZRL-ENV-002`, `REQ-ZRL-ENV-004` · **Domain SWC ancestors:** `SWC-ZC-PWR-EFUSE`

Sequences `ZONE-RL-LOAD` eFuse channels on validated wake, supervises current and temperature per channel, isolates tripped comfort rails and enforces TC10/CAN FD partial-networking/LIN sleep without removing the safety-island or `ECU-CH-EPB` supply.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    WAKE["Authenticated wake source"]
    EFB["eFuse current and temperature feedback"]
    ISL["Safety-island watchdog and rail veto"]
    EPB["EPB clamp-confirmed sleep gate"]
  end
  subgraph SWC["SWC-ZRL-PWR-EFUSE CP ASIL-D power partition"]
    SEQ["Wake and rail sequencer"]
    CUR["Current and thermal supervisor"]
    ISO["Channel isolation latch"]
    SLP["Sleep and partial-networking controller"]
    SUP["Safety-island supply guard"]
  end
  subgraph OUT["Downstream ports"]
    RAIL["Switched ZONE-RL-LOAD rails"]
    STATUS["eFuseStatus and sleep status"]
    DEM["Dem events"]
  end
  WAKE --> SEQ
  EPB --> SLP
  EFB --> CUR
  SEQ --> SUP
  SUP -->|"Safety rail"| RAIL
  SEQ --> ISO
  CUR -->|Overcurrent| ISO
  ISO -->|"Consumer rails"| RAIL
  ISO --> STATUS
  SLP -->|"Sleep gate"| RAIL
  CUR --> DEM
```

*Diagram basis:* `REQ-ZRL-ENV-001`, `REQ-ZRL-ENV-002`, `REQ-ZRL-ENV-004`; [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8.

#### 6.3.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive wake event, sleep timer or eFuse current sample"] --> N1{Wake source authenticated and EPB clamp state confirmed}
  N1 -->|No| SAFE["Fail-safe: Latch offending comfort channel off and retain safety and EPB rails"]
  N1 -->|Yes| N2{Channel current and temperature within calibrated trip curve}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{No pending safety or diagnostic wake request}
  N3 -->|No| HOLD["Hold last safe state; inhibit non-safety consumer rails and premature sleep"]
  N3 -->|Yes| ACT["Execute staged eFuse rail enable or controlled sleep entry"]
  SAFE --> DEM["Report Dem DFC `B11E0-13` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Overcurrent or thermal trip latches only the affected consumer channel off; the safety-island and `ECU-CH-EPB` supply remain active (`REQ-ZRL-FR-003`, `REQ-ZRL-ENV-004`).

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant PEPS as "ECU-BD-PEPS or BCM wake"
  participant PWR as "SWC-ZRL-PWR-EFUSE"
  participant EFU as "Smart power switch array"
  participant EPB as "ECU-CH-EPB"
  participant ISL as "Safety island"
  participant DEM as "Dem"
  PEPS->PWR: Authenticated wake source and attribution
  PWR->EPB: Query clamp and safety rail status
  EPB-->>PWR: Clamp hold confirmed
  PWR->ISL: Request safety-rail enable confirmation
  PWR->EFU: Stage ZONE-RL-LOAD consumer enable
  alt Overcurrent or overtemperature detected
  EFU->PWR: Trip status and current snapshot
  PWR->DEM: Report eFuse trip DFC and freeze-frame
  PWR->EFU: Latch consumer channel off, retain safety rail
  else Channel healthy
  PWR->ISL: Supervision heartbeat OK
  end
```

*Sequence basis:* `UC-ZRL-001`, `UC-ZRL-008`.

#### 6.3.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> STANDBY: PMIC powered and safety rail stable
  STANDBY --> ACTIVE: Authenticated wake and rail sequence complete
  ACTIVE --> TRIPPED: eFuse overcurrent or short circuit
  ACTIVE --> SLEEP: Sleep timer expiry and EPB clamp confirmed
  TRIPPED --> STANDBY: Fault cleared and channel re-enable authorized
  SLEEP --> STANDBY: Authenticated wake or TC10 wake
```

| Aspect | Specification |
|---|---|
| Inputs | Authenticated wake source; eFuse current/temperature/voltage ADC feedback; safety-island watchdog and hardware veto; EPB clamp-confirmed sleep gate |
| Outputs | `ZONE-RL-LOAD` switched rails; `eFuseStatus` and sleep status SOME/IP events; Dem events |
| Scheduling / WCET | 5 ms current-sense cyclic runnable *(illustrative)*; hardware comparator trip path independent of CPU; WCET <= 1 ms *(illustrative)* |
| Calibration *(illustrative)* | `RailSequencingMs`, `OvercurrentTripUs`, `QuiescentSleepTimerMs`, `WakeSourceMask` *(all illustrative)* |
| Failure modes | eFuse short circuit, channel overtemperature, stuck-high switch, safety-island supply fault, inrush brownout |
| Safe state | Latch tripped consumer channel off; retain safety-island and `ECU-CH-EPB` rails; block sleep until fault cleared |
| DTC / UDS *(illustrative OEM-specific mapping)* | `B11E0-13` (eFuse overcurrent/open load), `B20A4-13` (rail stuck high); `0x22` DID `0xF1A1`, `0x2E` gated by `0x29` Authentication, `0x31` RID eFuse self-test *(illustrative)* |
