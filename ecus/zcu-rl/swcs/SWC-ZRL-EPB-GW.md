# SWC-ZRL-EPB-GW

**Parent ECU:** `ZCU-RL`  
> Canonical package generated from 01d dossier. Source of truth: [zcu-rl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-rl.md).

### 6.2 `SWC-ZRL-EPB-GW` — EPB & Suspension Safety Command Gateway

**Allocation & partition:** AUTOSAR CP ASIL-D safety gateway partition, FFI-isolated from comfort rim SWCs and paired with `ECU-CH-EPB` local ASIL-D partition · **ASIL / SEC** *(illustrative)*: ASIL-D / SecOC · **Primary requirements:** `REQ-ZRL-FR-003`, `REQ-ZRL-SF-001`, `REQ-ZRL-SF-003`, `REQ-ZRL-IF-004` · **Domain SWC ancestors:** `SWC-ZC-HB-SUP`, `SWC-CH-EPB-CTRL` gateway ancestor

Authenticates and E2E-protects EPB gateway commands and ESC/EPB heartbeat supervision for `ECU-CH-EPB` on its hardware-isolated ASIL-D partition of `ZCU-RL` (`G2+G4`), cross-checks RL/RR wheel-speed plausibility, and relays suspension damping/ride-height requests to `ECU-CH-ASUS`/`ECU-CH-CDC`/`ECU-CH-SCM`. It never computes clamp force or asserts release authority: `ECU-CH-EPB` executes clamp hold or safe release locally per ESC command, with paired-zone state mirror.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    ESC["ESC and HPC-CENTRAL park or release request"]
    WSS["RL and RR wheel-speed signals"]
    EPBFB["ECU-CH-EPB clamp and heartbeat feedback"]
    SUSP["Suspension demand from dynamics"]
  end
  subgraph SWC["SWC-ZRL-EPB-GW CP ASIL-D safety gateway"]
    E2E["E2E inverse transformer"]
    SEC["SecOC MAC verify"]
    HB["ESC and EPB heartbeat supervisor"]
    WSP["Wheel-speed plausibility"]
    ARB["Command authority arbiter"]
    SAFE["Hold-clamp safe state"]
    DEMR["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    EPB["Authenticated EPB gateway command"]
    SUSPOUT["Suspension actuator gateway"]
    PUB["EPB and suspension status to ZGW"]
    DEM["Dem events"]
  end
  ESC --> E2E
  E2E --> SEC
  SEC -->|Valid| ARB
  SEC -->|Invalid| SAFE
  WSS --> WSP
  EPBFB --> HB
  WSP --> ARB
  HB --> ARB
  ARB --> EPB
  ARB --> SUSPOUT
  SAFE -->|"Hold request only"| EPB
  SAFE --> DEMR
  DEMR --> DEM
  ARB --> PUB
```

*Diagram basis:* `REQ-ZRL-FR-003`, `REQ-ZRL-SF-001`, `REQ-ZRL-IF-004` and [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.3.

#### 6.2.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive park, auto-hold or ESC safe-release request"] --> N1{E2E CRC counter DataID and SecOC MAC OK}
  N1 -->|No| SAFE["Fail-safe: Request local EPB hold via ECU-CH-EPB and inhibit release command"]
  N1 -->|Yes| N2{ESC and EPB heartbeat within debounce and no replay}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{RL/RR wheel-speed and standstill plausibility OK}
  N3 -->|No| HOLD["Hold last safe state; inhibit unauthenticated EPB release and suspension commands"]
  N3 -->|Yes| ACT["Execute authenticated EPB gateway command and suspension relay"]
  SAFE --> DEM["Report Dem DFC `U10B1-87` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any authentication, freshness or plausibility fault withholds release authority and requests local clamp hold by `ECU-CH-EPB`; `ZCU-RL` never bypasses the local EPB path (`REQ-ZRL-FR-003`, `REQ-ZRL-SF-001`).

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant ESC as "ECU-CH-ESC"
  participant GW as "SWC-ZRL-EPB-GW"
  participant EPB as "ECU-CH-EPB ASIL-D partition"
  participant WSS as "RL and RR wheel-speed"
  participant DEM as "Dem"
  participant MIR as "Paired ZCU-RR state mirror"
  ESC->GW: Park hold or safe release request with E2E and SecOC
  WSS->GW: RL and RR wheel-speed frames
  GW->>GW: Check MAC freshness and standstill plausibility
  GW->EPB: Authenticated gateway command, no clamp-force authority
  EPB-->>GW: Clamp applied or held status and heartbeat
  GW->MIR: Mirrored EPB state for degraded-zone failover
  alt Gateway or heartbeat fault
  GW->DEM: Report EPB gateway DFC
  GW->EPB: Inhibit release, request local hold
  else Command valid
  GW->ESC: Confirm clamp status
  end
```

*Sequence basis:* `UC-ZRL-003`, `REQ-ZRL-FR-003`, D7 domain §9 R1/R2.

#### 6.2.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> ARMED: E2E keys and EPB heartbeat established
  ARMED --> ACTIVE: Authenticated gateway command authority active
  ACTIVE --> HOLD_REQUEST: Heartbeat loss or plausibility fault
  ACTIVE --> DEGRADED: Suspension gateway timeout
  HOLD_REQUEST --> ACTIVE: Fault cleared and 5 valid cycles
  DEGRADED --> HOLD_REQUEST: Debounce expiry
  ACTIVE --> SAFE_DEFAULT: MAC or E2E failure
  SAFE_DEFAULT --> INIT: Reset or safety rail off
```

| Aspect | Specification |
|---|---|
| Inputs | ESC and `HPC-CENTRAL` park/release requests (E2E + SecOC); RL/RR wheel-speed signals; `ECU-CH-EPB` clamp/heartbeat feedback; suspension demand |
| Outputs | Authenticated EPB gateway command (no clamp-force authority); suspension actuator relay; EPB/suspension status to `SWC-ZRL-ZGW-TSN`; paired-zone state mirror; Dem events |
| Scheduling / WCET | 10 ms cyclic safety runnable *(illustrative)* on ASIL-D safety gateway partition; hardware watchdog and lockstep supervision; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `EpbHeartbeatPeriodMs` = 20, `EpbMissThreshold` = 3, `StandstillThresholdKmh` = 0.5 *(illustrative)*, `SuspensionTimeoutMs` = 100 |
| Failure modes | EPB gateway E2E/SecOC failure, replayed release command, ESC heartbeat loss, wheel-speed disagreement, suspension bus-off |
| Safe state | Withhold release authority; `ECU-CH-EPB` holds mechanical clamp via self-locking spindle; report Dem DFC and mirror state |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10B1-87` (EPB gateway timeout), `U1002-68` (E2E/SecOC invalid PDU), `C10B2-2F` (wheel-speed plausibility); `0x22` DID `0xF1B0` EPB gateway health, `0x2F` gated by `0x29` Authentication, `0x31` RID gateway self-test *(illustrative)* |
