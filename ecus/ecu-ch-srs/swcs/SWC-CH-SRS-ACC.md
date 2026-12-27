# SWC-CH-SRS-ACC

**Parent ECU:** `ECU-CH-SRS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-srs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-srs.md).

### 6.1 `SWC-CH-SRS-ACC` — Acceleration Acquisition and PSI5 Satellite Interface

**Purpose:** sample internal longitudinal, lateral and vertical accelerometers and decode PSI5 v2.3 satellite frames (125 kbps nominal, Manchester current modulation, 8–24 data bits with parity or 3-bit CRC, 1 µs MCU timestamp), flagging stale, corrupted or saturated channels.

```mermaid
flowchart LR
  INT["Internal accel ADC"] --> TS["1 us timestamp and saturation guard"]
  SAT["PSI5 two wire satellite frames"] --> DEC["Manchester decode parity or 3 bit CRC"]
  DEC --> TS
  TS --> PLAUS["Internal vs satellite plausibility"]
  PLAUS --> OUT["Port CH_SRS_Accel_1..4 and CH_SRS_AccState"]
```

```mermaid
flowchart TD
  START["2 ms acquisition runnable"] --> CRC{"PSI5 parity or 3 bit CRC valid"}
  CRC -->|"NO"| DROP["Discard frame and increment CRC error counter"]
  CRC -->|"YES"| SAT{"Saturation or timestamp staleness"}
  SAT -->|"YES"| DROP
  SAT -->|"NO"| PLAUS{"Internal and satellite acceleration plausible"}
  PLAUS -->|"NO"| DEG["Mark channel degraded"]
  PLAUS -->|"YES"| OK["Publish time stamped acceleration"]
  DROP --> DB{"Errors exceed debounce"}
  DB -->|"YES"| DEG
  DB -->|"NO"| START
  DEG --> OUT["Publish acc state to CRASH and SAFING"]
  OK --> OUT
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | Internal accel ADC, PSI5 satellite frames | g / m/s², 125 kbps Manchester | Parity or 3-bit CRC + timestamp staleness | 2 ms *(illustrative)* |
| Out | `CH_SRS_Accel_1..4`, `CH_SRS_AccState`, `CH_SRS_TimeStamp` | m/s², bitfield, µs | Internal ASIL-D VFB -> `CRASH` / `SAFING` | 2 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Acc` 2 ms *(illustrative)*, WCET 0.7 ms *(illustrative)*; calibration: PSI5 frame mapping, satellite placement gains, saturation limits, CRC error debounce; PSI5 physical parameters are sourced from `[R27]`.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| PSI5 CRC or parity loss | Frame check and timeout | Exclude satellite, reduce discrimination redundancy, warn | `B0050` *(illustrative)*, `0x19` |
| Internal accelerometer saturation or offset | Range and internal vs satellite cross-check | Disable affected axis deployment path, latch warning | `B0040` *(illustrative)* |
