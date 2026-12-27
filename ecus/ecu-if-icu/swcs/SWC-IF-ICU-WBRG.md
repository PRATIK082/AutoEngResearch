# SWC-IF-ICU-WBRG

**Parent ECU:** `ECU-IF-ICU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-icu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-icu.md).

### 5.3 `SWC-IF-ICU-WBRG` — Safety Warning & Cluster Bridging

**Block architecture (Diagram D14).** Traces `REQ-IF-ICU-S01`, `REQ-IF-ICU-S02`, `REQ-IF-ICU-S03`, `REQ-IF-ICU-I02`. Resident on the ASIL-B safety island; the unidirectional vehicle-state bridge accepts only verified producer frames and never permits QM guest writes to safety storage. Warning priority arbitration and channel selection are **not** ASIL-decomposed: the switching element retains ASIL-B(B) per ISO 26262-9:2018 Clause 5.4.9 Note 3 and Clause 5.4.10 [R7].

```mermaid
flowchart LR
  CAN["E2E CAN FD gateway and direct safety I/O"] --> E2E["R_E2EVerify CRC counter deadline"]
  DDS["HPC-ADAS MRM and AR overlay"] --> E2E
  E2E --> ARB["R_WarnArb priority and plausibility"]
  INV["Dual-inverted safety storage"] --> ARB
  ARB --> DISP["R_TellTaleDispatch cluster HUD centre"]
  ARB --> AUD["Ducking and chime request to ECU-IF-AUD"]
  ARB --> FS["R_FailSafePattern direct panel bypass"]
  LIVE["frame_live from VMRM"] --> FS
  ARB --> DEM["Dem B1291 B1342 U0100 U3000"]
  E2E --> DEM
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-ICU-S02`, ISO 26262-9 [R7].

```mermaid
flowchart TD
  RX["Receive vehicle state or warning packet"] --> CRC{"CRC and rolling counter valid"}
  CRC -- "No" --> HOLD["Hold last valid tell-tale or fail-safe default"]
  CRC -- "Yes" --> DL{"Deadline within FTTI budget"}
  DL -- "No" --> HOLD
  DL -- "Yes" --> INVCHECK{"Dual-inverted storage consistent"}
  INVCHECK -- "No" --> SAFE["Assert DISPLAY_SAFE and report U3000"]
  INVCHECK -- "Yes" --> PRIO{"Higher priority than active warning"}
  PRIO -- "Yes" --> OVERRIDE["Override active tell-tale and duck media"]
  PRIO -- "No" --> KEEP["Keep active tell-tale with debounce"]
  HOLD --> DEM["Report U0100 or U3000 snapshot"]
  OVERRIDE --> DEM
  SAFE --> DEM
```

**Sequence diagram (Diagram D16).** ADAS take-over cue, cluster tell-tale and ducking (traces `UC-IF-ICU-02`, `UC-IF-ICU-03`).

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS
  participant WBRG as SWC-IF-ICU-WBRG
  participant CLUS as ECU-IF-IC and ECU-IF-HUD
  participant SHELL as SWC-IF-ICU-SHELL
  participant AUD as ECU-IF-AUD
  participant DEM as ECU-SY-DEM
  ADAS->>WBRG: Publish mrm_state and ar_overlay with CRC and counter
  WBRG->>WBRG: R_E2EVerify deadline and dual-inverted storage
  WBRG->>SHELL: Reserve centre safety surface
  WBRG->>AUD: Request ducking and chime
  AUD-->>WBRG: Chime active acknowledgement
  WBRG->>CLUS: Dispatch E2E protected tell-tale and AR cue
  CLUS-->>WBRG: Render acknowledgement within 20 ms illustrative
  Note over WBRG,CLUS: On missed acknowledgement WBRG asserts direct fail-safe panel pattern
  WBRG->>DEM: Store U0100 if producer frames lost
```

**State machine (Diagram D17).** Traces `REQ-IF-ICU-S01`, `REQ-IF-ICU-S03`.

```mermaid
stateDiagram-v2
  [*] --> BRG_INIT
  BRG_INIT --> BRG_ARMED: Dual-inverted storage and clock monitor ok
  BRG_ARMED --> BRG_WARNING: Valid high-priority warning
  BRG_WARNING --> BRG_ARMED: Warning cleared and debounced
  BRG_ARMED --> BRG_FAILSAFE: E2E loss or frame_live timeout
  BRG_WARNING --> BRG_FAILSAFE: Render acknowledgement timeout
  BRG_FAILSAFE --> BRG_ARMED: Producer E2E and compositor stable
  BRG_FAILSAFE --> BRG_LOCKOUT: Persistent storage mismatch or supply fault
  BRG_LOCKOUT --> BRG_INIT: Safety-island reset and self-test
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_TellTaleReq` | In | `tell-tale_req`, `ar_overlay`, `mrm_state` | E2E PDU | 10 ms *(illustrative)* / event | CRC-8, 4-bit counter, deadline *(illustrative)* |
| `CH_VehState` | In | `veh_speed`, `gear_state`, `power_mode` | km/h, enum | 20 ms *(illustrative)* | CRC + counter via unidirectional bridge |
| `CH_FrameLive` | In | `frame_live`, `surface_prio` from `VMRM` | Boolean, enum | 10 ms *(illustrative)* | Safety-island direct wire |
| `CH_TellTaleOut` | Out | Cluster and HUD tell-tale command | E2E PDU | 10 ms *(illustrative)* | CRC + counter |
| `CH_FailSafePanel` | Out | Direct panel safety pattern | Parallel / GMSL2 bypass | Event | Dual-inverted enable |
| `CH_DuckReq` | Out | Acoustic warning and ducking request | Enum | Event | Safety-island direct wire |

**Scheduling and calibration.** 10 ms cyclic on safety island *(illustrative)*, ≤ 3 ms WCET *(illustrative)*; event-driven warning pre-emption with independent watchdog and clock monitor. Calibration: FTTI allocation < 20 ms *(illustrative)*, E2E CRC-8 / 4-bit counter / 100 ms timeout *(illustrative)*, warning priority ladder MRM > SRS/eCall > chassis > powertrain > driver information *(assumption)*, fail-safe render-ack timeout 20 ms *(illustrative)*, clear debounce 500 ms *(assumption)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Lost or corrupted producer frame | CRC, counter or deadline fail | Hold last valid tell-tale or fail-safe default | `U0100` | `0x19` with `power_mode` and `veh_speed` snapshot |
| Dual-inverted safety storage mismatch | Complementary bit check | Lock into `BRG_FAILSAFE` and halt QM updates | `B1342`, `U3000` | `0x22` DID `F190`; `0x31` tell-tale self-test aborted while driving |
| One-shot arbitration or channel fault | Render-ack and tell-tale feedback | Direct fail-safe pattern plus acoustic chime | `B1291` | `0x85` explicitly denied for ASIL-B tell-tale events |
| Stale vehicle state across sleep/wake | Power-mode and counter epoch check | Suppress navigation popups until bridge resync | `U0100`, `U2103` | `0x10` session + `0x19` ageing counters |
