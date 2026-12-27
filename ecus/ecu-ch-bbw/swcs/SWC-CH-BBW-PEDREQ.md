# SWC-CH-BBW-PEDREQ

**Parent ECU:** `ECU-CH-BBW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw.md).

### 5.1 `SWC-CH-BBW-PEDREQ` — Driver Request & Pedal Feel Emulation

**Block architecture.** Dual pedal channels (`CH_PED_Demand_a`, `CH_PED_Demand_b` in m/s², E2E P05 [R5]) enter `R_PedAcq`; `R_PedPlaus` applies divergence and stuck-sensor checks *(illustrative 10 % / 30 ms hysteresis per `ALG-CH-003`)*; `R_FeelTorque` drives the pedal simulator motor/spring model; `R_DemandArb` merges the validated driver demand with stability-limited `CH_VDC_FrictionCmd` and gates ADS/AEB requests through the authority arbiter.

```mermaid
flowchart TD
  A["CH_PED_Demand_a and b E2E P05"] --> B["R_PedAcq debounce and range check"]
  C["Pedal travel and force analogue"] --> B
  B --> D["R_PedPlaus dual-channel divergence and stuck detection"]
  D --> E{"Plausible within 10 percent for 30 ms illustrative"}
  E -- "Yes" --> F["R_FeelTorque simulator force law"]
  E -- "No" --> G["Fail-silent demand and Dem C1A01"]
  F --> H["R_DemandArb min driver and VDC envelope"]
  I["CH_VDC_FrictionCmd E2E P04"] --> H
  J["CA_AEB_DecelReq via VDC SecOC"] --> H
  H --> K["CH_BBW_DecelReq to FORCE"]
  K --> L["CH_BBW_PedStatus to SWITCH"]
```

**Decision flowchart (plausibility and arbitration).**

```mermaid
flowchart TD
  S["Start 5 ms task"] --> T{"E2E P05 status OK or OKSOMELOST"}
  T -- "No" --> U["E2E error and Dem U0121"]
  T -- "Yes" --> V{"Channel a minus b within 10 percent illustrative"}
  V -- "No" --> W{"Divergence persists over 30 ms illustrative"}
  W -- "No" --> X["Debounce hold last valid demand"]
  W -- "Yes" --> Y["Demand invalid and C1A01"]
  V -- "Yes" --> Z{"Sensor stuck or out of range"}
  Z -- "Yes" --> Y
  Z -- "No" --> AA["Mean of a and b with rate limit"]
  AA --> AB{"ADS request authenticated and VDC granted"}
  AB -- "Yes" --> AC["Take maximum of driver and ADS bounded by VDC envelope"]
  AB -- "No" --> AD["Driver demand only"]
  AC --> AE["Publish CH_BBW_DecelReq"]
  AD --> AE
  U --> AF["Fail-silent demand zero"]
  Y --> AF
```

**Interaction sequence diagram.**

```mermaid
sequenceDiagram
  participant DRV as Driver
  participant PED as ECU-CH-PED
  participant E2E as SWC-CH-BBW-E2E
  participant REQ as SWC-CH-BBW-PEDREQ
  participant FRC as SWC-CH-BBW-FORCE
  participant DEM as Dem
  DRV->>PED: Pedal travel and force
  PED->>E2E: CH_PED_Demand_a and b with E2E P05
  E2E->>REQ: Verified dual demand and status
  REQ->>REQ: Plausibility and feel emulation
  REQ->>FRC: CH_BBW_DecelReq with ARB state
  Note over REQ,DEM: Inject single-channel stuck demand fault
  REQ->>DEM: Report C1A01 divergence confirmed
  REQ->>FRC: Fail-silent demand zero
  FRC-->>REQ: Achieved clamp and vehicle deceleration
  REQ-->>PED: Pedal feel torque fade on degraded mode
```

**State machine (pedal demand supervision).**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "DUAL_VALID" as DUAL_VALID
  state "DEBOUNCE_HOLD" as DEBOUNCE_HOLD
  state "SINGLE_CHANNEL_DEGRADED" as SINGLE_CHANNEL_DEGRADED
  state "FAIL_SILENT" as FAIL_SILENT
  state "SERVICE" as SERVICE
  [*] --> INIT
  INIT --> DUAL_VALID: Both E2E P05 channels OK
  INIT --> FAIL_SILENT: Self-test or E2E failure
  DUAL_VALID --> DEBOUNCE_HOLD: Divergence within 30 ms illustrative
  DEBOUNCE_HOLD --> DUAL_VALID: Channels reconverge
  DEBOUNCE_HOLD --> FAIL_SILENT: Divergence persists
  DUAL_VALID --> SINGLE_CHANNEL_DEGRADED: One channel lost and variance confirmed
  SINGLE_CHANNEL_DEGRADED --> DUAL_VALID: Both channels healthy again
  SINGLE_CHANNEL_DEGRADED --> FAIL_SILENT: Secondary loss
  FAIL_SILENT --> SERVICE: Fault stored and tester clear
  SERVICE --> INIT: IG_ON after repair
```

**Inputs / outputs, scheduling, calibration.**

| Direction | Signal / port | Unit / protection | Cycle *(illustrative)* |
|---|---|---|---|
| IN | `CH_PED_Demand_a`, `CH_PED_Demand_b` | m/s²; E2E P05 CRC-16 + 8-bit counter + Data ID [R5] | 5 ms |
| IN | Pedal travel, pedal force, simulator motor current | mm, N, A; dual ADC with independent reference | 5 ms |
| IN | `CH_VDC_FrictionCmd`, `CA_AEB_DecelReq` | m/s²; E2E P04 + SecOC [R5][R6] | 5 / 10 ms |
| OUT | `CH_BBW_DecelReq` (to `FORCE`), `CH_BBW_PedStatus` (to `SWITCH`) | m/s² + enum; internal RTE with E2E on external mirror | 5 ms |
| Calibration | `PedDivergencePct` 10 % *(illustrative)*, `PedDebounceMs` 30 ms *(illustrative)*, `FeelSpringK`, `FeelDamping`, `FeelFadeRate` *(illustrative)* | Signed `NvM` DIDs via `0x2E` under `0x27`/`0x29` | At `LV_INIT` / service |

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Reaction | DTC / UDS |
|---|---|---|---|
| Pedal channel divergence / stuck | Dual-channel comparison + rate-of-change | Fail-silent demand, fade feel torque, `BBW-RED` handover | `C1A01` *(illustrative)*, `0x19 0x02`, freeze-frame via `0x22` |
| E2E P05 CRC / counter / timeout | `E2E_P05Check` status `ERROR`, `WRONGSEQUENCE`, `NONEWDATA` [R5] | Ignore frame, count consecutive errors, inhibit demand after threshold | `U0121` (canonical), `0x19 0x04` |
| Simulator actuator short / open | Current vs commanded feel torque | Disable feel motor; mechanical pedal stop retained | `C1A02` *(illustrative)*, `0x31` routine self-test |
