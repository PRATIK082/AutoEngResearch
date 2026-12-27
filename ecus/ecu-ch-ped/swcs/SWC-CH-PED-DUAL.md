# SWC-CH-PED-DUAL

**Parent ECU:** `ECU-CH-PED`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped.md).

### 6.1 `SWC-CH-PED-DUAL` — Diverse Dual-Channel Sensor Acquisition

**Purpose:** sample two physically and electrically diverse pedal sensor channels, convert to travel/force, and detect open/short, stuck, offset and cross-channel divergence within FTTI.

```mermaid
flowchart LR
  A["Sensor A travel channel"] --> ADA["AFE A range and ratiometric check"]
  B["Sensor B force or travel channel"] --> ADB["AFE B range and ratiometric check"]
  ADA --> PLAUS["Cross channel mapping and divergence check"]
  ADB --> PLAUS
  PLAUS -->|"OK"| PUB["Publish travel A B and force to DEMAND"]
  PLAUS -->|"FAULT"| SAFE["Publish fault bitfield to SAFETY and disable feel"]
```

```mermaid
flowchart TD
  START["10 ms dual sensor runnable"] --> RNG{"A and B within calibrated voltage range"}
  RNG -->|"NO"| OPEN["Open or short suspect start debounce"]
  OPEN --> DB{"Fault persistent beyond debounce"}
  DB -->|"YES"| DTC["Set channel DTC C0040 to C0042 and request FALLBACK"]
  DB -->|"NO"| START
  RNG -->|"YES"| STUCK{"Channel slope above minimum movement"}
  STUCK -->|"NO"| STUCKDB{"Pedal commanded motion without sensor change"}
  STUCKDB -->|"YES"| DTC
  STUCKDB -->|"NO"| DIV{"A vs B mapped demand divergence within limit"}
  STUCK -->|"YES"| DIV
  DIV -->|"NO"| DTC
  DIV -->|"YES"| OK["Publish validated dual travel and force"]
```

```mermaid
sequenceDiagram
  autonumber
  participant AFE as Dual sensor AFE driver
  participant DUAL as SWC CH PED DUAL
  participant DEMAND as SWC CH PED DEMAND
  participant SAF as SWC CH PED SAFETY
  AFE->>DUAL: Sample channel A and B 10 ms
  DUAL->>DUAL: Range slope and divergence checks
  DUAL->>DEMAND: Validated travel A B and force
  Note over AFE,SAF: Inject channel B stuck at idle voltage
  AFE-->>DUAL: Channel A moves channel B constant
  DUAL->>DUAL: Divergence exceeds 10 percent for 30 ms illustrative
  DUAL->>SAF: C0041 divergence fault and FALLBACK request
  SAF->>SAF: Clear demand enable and open hydraulic isolation
```

| Aspect | Specification |
|---|---|
| Inputs | Channel A travel sensor, channel B force/diverse travel sensor, 2 ms ADC timestamps, signed sensor-offset calibration |
| Outputs | Validated travel A/B (mm), force (N), `ChannelPlausibility` bitfield, Dem events |
| Scheduling | 2 ms ADC ISR, 10 ms runnable *(illustrative)*; WCET 0.8 ms *(illustrative)* |
| Calibration | Voltage ranges, ratiometric ratio, stuck-sensor debounce, divergence > 10 percent / 30 ms *(illustrative)*, zero offsets |
| Failure modes | Sensor open/short, stuck track, offset drift, ratiometric supply loss, common-cause mechanical linkage fault |
| DTC / UDS | `C0040`–`C0042` *(illustrative)*; `0x19` freeze frame, `0x31` zero learn in SERVICE |

**Implements:** `SWE1-PED-001`, `REQ-PED-FUN-001`, `REQ-PED-SAF-003`. **Status**: Approved *(pending pedal rig calibration)*.
