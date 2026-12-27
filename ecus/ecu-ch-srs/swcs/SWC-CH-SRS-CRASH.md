# SWC-CH-SRS-CRASH

**Parent ECU:** `ECU-CH-SRS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-srs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-srs.md).

### 6.2 `SWC-CH-SRS-CRASH` — Time Zero, Delta-V and Crash Discrimination

**Purpose:** establish `time zero` per 49 CFR 563.5, integrate longitudinal and optional lateral delta-V at 100 samples/s over 0–250 ms (or 0 to End-of-Event + 30 ms, whichever is shorter), run frontal/side/rollover discriminators and occupant/occupancy classification, produce fire decision A for the safety µC, and write the locked EDR record.

```mermaid
flowchart LR
  ACC["Time stamped accel and satellite state"] --> T0["Time zero detection 0.8 km/h in 20 ms or 5 ms lateral"]
  T0 --> DV["Delta V integration 100 Hz 0 to 250 ms"]
  OCC["Occupancy belt and seat status"] --> DISC["Frontal side rollover discriminators"]
  DV --> DISC
  DISC --> DEC_A["Fire decision A to SAFING"]
  DISC --> EDR["Lock EDR deployment time 0 to 250 ms +/-2 ms 1 ms"]
  DISC --> HV["E2E P05 HV disconnect and crash status"]
```

```mermaid
flowchart TD
  MON["5 ms crash runnable or wake up"] --> T0{"49 CFR 563.5 time zero"}
  T0 -->|"NO"| MON
  T0 -->|"YES"| TRIG{"Trigger threshold 8 km/h in 150 ms or deployment"}
  TRIG -->|"NO"| NONDEP["Record non deploy event if criteria met and unlock"]
  TRIG -->|"YES"| CLASS{"Frontal side or rollover deployable"}
  CLASS -->|"NO"| NONDEP
  CLASS -->|"YES"| SAFE{"Safing sensor and safety MCU agree"}
  SAFE -->|"NO"| NONDEP
  SAFE -->|"YES"| FIRE["Stage 1 and optional nth stage or pretensioner fire decision"]
  FIRE --> EDR["Lock EDR record and pyro diagnostic lockout"]
  EDR --> HV["HV disconnect request and crash broadcast"]
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_SRS_Accel_1..4`, `CH_SRS_AccState`, occupancy/belt status | m/s², bitfield | Internal ASIL-D VFB | 2–5 ms *(illustrative)* |
| Out | `CH_SRS_FireDec_A`, `CH_CRASH_Pulse` | bool, m/s² | Internal guarded cross-µC channel | 5 ms *(illustrative)* |
| Out | `CH_SRS_FireCmd`, `CH_SRS_CrashConfirmed`, `CH_SRS_HVDisconnectReq`, EDR record | bool, bool, bool, NvM | E2E P05 + SecOC for external PDUs; NvM lock | Event |

**Scheduling & calibration:** `Task_Crash` 5 ms *(illustrative)* plus `OFF` wake-up monitor 10 ms *(illustrative)*, WCET 1.3 ms *(illustrative)*; calibration: 49 CFR 563.5 time-zero and trigger thresholds *(sourced)*, frontal/side/rollover discriminator curves *(OEM confidential)*, stage firing windows, EDR 1 ms timestamp scaling *(sourced)*.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Time-zero or EDR timestamp drift | 1 ms calibration self-test and cross-µC timer compare | Inhibit deployment on affected path, latch warning | `B1342`, `ATP-SRS-002` |
| Crash discriminator plausibility fault | Dual-µC discriminator cross-check | Inhibit firing, retain non-pyro post-crash broadcasts | `B0001`–`B0050` *(illustrative)* |
