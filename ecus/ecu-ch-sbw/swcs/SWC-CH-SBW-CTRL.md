# SWC-CH-SBW-CTRL

**Parent ECU:** `ECU-CH-SBW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-sbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-sbw.md).

### 6.2 `SWC-CH-SBW-CTRL` — Dual Road-Wheel Angle and Torque Control Loops

**Purpose:** run two physically and logically independent closed loops on channel A and channel B windings; convert the bounded angle set point into dual resolver-validated motor commands with rack-force observer, anti-windup and speed-dependent angle ceiling; arbitrate `ECU-CH-VDC` stability limits, `ECU-CH-RWS` yaw coordination and `ECU-CH-CA` / `ECU-AD-CTRL` requests with monotonic SOTIF ramp-out.

```mermaid
flowchart LR
  TGT["SBW RoadAngleTarget"] --> ARB["Authority arbiter and VDC envelope"]
  ADAS["CA MRM SteerReq E2E SecOC"] --> SOTIF["ODD and confidence gate"]
  SOTIF --> ARB
  VDC["VDC YawLimit and RWS limit"] --> ARB
  ARB --> LIM["Speed dependent angle and rate limiter"]
  LIM --> LOOPA["Loop A angle and torque PI"]
  LIM --> LOOPB["Loop B angle and torque PI"]
  RESA["Resolver A and current A"] --> LOOPA
  RESB["Resolver B and current B"] --> LOOPB
  LOOPA --> RAWA["Raw duty A"]
  LOOPB --> RAWB["Raw duty B"]
  RAWA --> MONOUT["Request MON guarded enable"]
  RAWB --> MONOUT
```

```mermaid
flowchart TD
  ST["2 to 5 ms dual loop runnable"] --> EN{"Driver demand valid and MON enabled"}
  EN -->|"NO"| SAFE["Zero phase duty both channels"]
  EN -->|"YES"| CHA{"Channel A resolver and current plausible"}
  EN -->|"YES"| CHB{"Channel B resolver and current plausible"}
  CHA -->|"NO"| ISOA["Isolate channel A request MON single channel B"]
  CHA -->|"YES"| PIAA["Loop A PI with anti windup and saturation"]
  CHB -->|"NO"| ISOB["Isolate channel B request MON single channel A"]
  CHB -->|"YES"| PIBB["Loop B PI with anti windup and saturation"]
  PIAA --> AGREE{"Angle A and B agree within threshold"}
  PIBB --> AGREE
  AGREE -->|"YES"| BOTH["Balanced dual winding torque split"]
  AGREE -->|"NO"| DIVG["Angle divergence fault request MON"]
  ISOA --> SINGLE["Single channel derated angle ceiling"]
  ISOB --> SINGLE
  BOTH --> PWM["Raw duty A and B to MON"]
  SINGLE --> PWM
  DIVG --> SAFE
```

```mermaid
sequenceDiagram
  autonumber
  participant DEM as SWC CH SBW DEM
  participant DIA as SWC CH SBW DIA
  participant CTRL as SWC CH SBW CTRL
  participant MON as SWC CH SBW MON
  participant INV as Dual inverter and rack
  DEM->>CTRL: Road angle target 12 deg illustrative
  DIA->>CTRL: VDC limit and ADAS SecOC status valid
  CTRL->>CTRL: Split set point and run loop A and loop B
  CTRL->>MON: Raw duty A and duty B with angle agreement OK
  MON->>INV: Guarded enable A and B plus PWM
  INV-->>CTRL: Resolver angle A and B plus phase currents
  Note over INV,MON: Inject channel B resolver open circuit
  INV-->>CTRL: Channel B angle invalid and current window fail
  CTRL->>MON: Channel B isolated, request single channel A continuation
  MON->>INV: Clear enable B keep enable A with derated angle ceiling
  MON->>DIA: Request Dem C0481 and red warning
```

```mermaid
stateDiagram-v2
  [*] --> PASSIVE
  PASSIVE --> DUAL_TRACK: Driver demand above zero and dual resolver healthy
  DUAL_TRACK --> ARB_ACTIVE: ADAS authority granted within ODD
  ARB_ACTIVE --> DUAL_TRACK: ADAS ramp out or driver override
  DUAL_TRACK --> SINGLE_TRACK: One winding or resolver isolated
  SINGLE_TRACK --> DUAL_TRACK: Fault cleared and diagnostic reset
  SINGLE_TRACK --> FAULT_SAFE: Second independent channel fault
  DUAL_TRACK --> FAULT_SAFE: Dual resolver divergence common cause
  ARB_ACTIVE --> FAULT_SAFE: Unbounded authority conflict
  FAULT_SAFE --> PASSIVE: Minimum risk stop and workshop repair
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `SBW_RoadAngleTarget`, `SBW_RateLimit` | deg, deg/s | Internal VFB from `DEM` | 5 ms *(illustrative)* |
| In | `CA_MRM_SteerReq`, `VDC_YawLimit`, `VDC_RWS_Limit` | deg, deg/s, deg | E2E P04 + SecOC via `DIA` | 5 ms *(illustrative)* |
| In | `SBW_ResolverA/B`, `SBW_PhaseCurrentA/B` | deg, A | Dual SENT/resolver + ADC diagnostic | 2–5 ms *(illustrative)* |
| Out | `SBW_RawDutyA/B`, `SBW_AngleAgreement`, `SBW_ActState` | duty %, bool, enum | Internal VFB -> `MON` | 2–5 ms *(illustrative)* |
| Out | `SBW_RoadAngle_A/B`, `SBW_RackForce_A/B` | deg, N | E2E P05/P04 via `DIA` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_CtrlA` / `Task_CtrlB` 2–5 ms on isolated cores *(illustrative)*, WCET 1.6 ms each *(illustrative)*; calibration: dual-loop PI gains per winding, rack-force observer limits, resolver divergence threshold and debounce *(illustrative)*, speed-dependent angle ceiling, SOTIF confidence ramp-out rate *(assumption)*, thermal derate above 105 C board *(illustrative)*. UN R79 Annex 4 ASE 100 m radius / 80 km/h and 15/30 daN effort are sourced acceptance targets, not calibration constants.

**Failure modes and DTC / UDS** *(hex codes illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Winding A or B open / short / desat | Phase current window, desat, resolver loss | Isolate affected winding, continue on surviving channel with derated ceiling | `C0471`–`C0485` per winding, `0x31` inverter self-test |
| Dual resolver angle divergence | Independent angle comparison > threshold *(illustrative)* | Inhibit both PWM bridges, request `MON` safe state | `C0480`, `C0481` *(illustrative)* |
| End-stop stall or mechanical jam | Angle not tracking duty, current spike | Limit duty, de-energise both bridges, red warning | `C0486` *(illustrative)*, freeze frame |
| ADAS authority conflict or stale request | E2E/SecOC timeout, ODD/confidence loss | Monotonic ADAS ramp-out, driver authority restored | `U0293`, `C1A10` *(illustrative)* |
