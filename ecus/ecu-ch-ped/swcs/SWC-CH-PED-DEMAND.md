# SWC-CH-PED-DEMAND

**Parent ECU:** `ECU-CH-PED`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped.md).

### 6.3 `SWC-CH-PED-DEMAND` — Dual Deceleration Demand Mapping

**Purpose:** map the two independent pedal travel channels into conservative deceleration demands with separate E2E Data IDs, zero-point clamping and explicit saturation, without allowing feel-actuator state to alter demand.

```mermaid
flowchart LR
  A["Travel channel A mm"] --> MAPA["Demand curve A m/s2"]
  B["Travel channel B mm"] --> MAPB["Demand curve B m/s2"]
  MAPA --> CONS["Conservative demand arbitration min or plausibility bound"]
  MAPB --> CONS
  ADS["ADS active pedal request"] --> GATE{"ODD and confidence valid"}
  GATE -->|"YES"| CONS
  GATE -->|"NO"| CANCEL["Cancel ADS target keep driver demand"]
  CONS --> P1["Port CH_PED_Demand_a Data ID A"]
  CONS --> P2["Port CH_PED_Demand_b Data ID B"]
  CANCEL --> P1
  CANCEL --> P2
```

```mermaid
flowchart TD
  IN["10 ms demand mapping"] --> PLAUS{"Dual channels plausible"}
  PLAUS -->|"NO"| SAFE["Set demand zero and request FALLBACK"]
  PLAUS -->|"YES"| SAT{"Mapped demand within calibrated max decel"}
  SAT -->|"NO"| CLIP["Saturate to max decel and set saturation flag"]
  SAT -->|"YES"| OK["Publish Demand_a and Demand_b"]
  CLIP --> OK
  SAFE --> OUT["Pass to SAFETY gate"]
  OK --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant DUAL as SWC CH PED DUAL
  participant DEMAND as SWC CH PED DEMAND
  participant SAF as SWC CH PED SAFETY
  participant BBW as ECU CH BBW
  DUAL->>DEMAND: Validated travel A B
  DEMAND->>DEMAND: Independent demand curves and saturation
  DEMAND->>SAF: Demand_a and Demand_b with separate Data IDs
  SAF->>BBW: Dual guarded CAN FD P05 PDUs
  Note over DUAL,BBW: Inject ADS active pedal confidence drop
  DUAL-->>DEMAND: ODD exit and low confidence
  DEMAND->>SAF: Cancel ADS target preserve driver demand
  SAF->>BBW: Updated dual driver demand PDUs
```

| Aspect | Specification |
|---|---|
| Inputs | Validated travel A/B, signed demand curves, ADS active-pedal target and confidence DID |
| Outputs | `CH_PED_Demand_a`, `CH_PED_Demand_b` (m/s²), saturation flag, ADS cancellation flag |
| Scheduling | `Task_Demand` 10 ms *(illustrative)*; WCET 0.7 ms *(illustrative)* |
| Calibration | Travel-to-deceleration curves per channel, max deceleration clamp, zero deadband, conservative selection policy *(illustrative)* |
| Failure modes | Divergent mapping, calibration mismatch, stale ADS target, saturation masking a sensor fault |
| DTC / UDS | `C0040`, `U0293` *(illustrative)*; `0x19` freeze frame, `0x22` dual-channel DID |

**Implements:** `SWE1-PED-001`, `REQ-PED-FUN-001`, `REQ-PED-IF-003`. **Status**: Approved *(pending HIL calibration)*.
