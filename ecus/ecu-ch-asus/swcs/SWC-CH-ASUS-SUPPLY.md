# SWC-CH-ASUS-SUPPLY

**Parent ECU:** `ECU-CH-ASUS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-asus.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-asus.md).

### 6.3 `SWC-CH-ASUS-SUPPLY` — Rail, Thermal and Compressor Guard

**Purpose:** supervise the 12 V Terminal 30 logic feed, 48 V Terminal 40 active-chassis feed where equipped, and protected compressor feed; compute thermal derate and report common-cause eFuse status to the safety gate (D2 `G13`).

```mermaid
flowchart LR
  R12["12 V Terminal 30 logic"] --> MON["Rail and eFuse monitor"]
  R48["48 V Terminal 40 active chassis where equipped"] --> MON
  PNEU["Compressor feed and current"] --> MON
  TEMP["Compressor head and driver temperature"] --> DER["Thermal derate calculator"]
  MON --> OUT1["Port CH_ASUS_SupplyState"]
  DER --> OUT2["Port CH_ASUS_ThermalState"]
```

```mermaid
flowchart TD
  TOP["50 ms supply monitor"] --> RAIL{"All required rails within window"}
  RAIL -->|"NO"| SAFE["Request passive safe hold and log supply DTC"]
  RAIL -->|"YES"| TH{"Compressor head above derate threshold"}
  TH -->|"YES"| LIMIT["Inhibit compressor and notify VALVE"]
  TH -->|"NO"| OK["Publish nominal supply and thermal state"]
  SAFE --> OUT["Publish supply state to DIA"]
  LIMIT --> OUT
  OK --> OUT
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | 12 V / 48 V rail ADC, eFuse status, compressor current, temperature | V, A, C, bool | Hardware monitor + ADC plausibility | 50 ms *(illustrative)* |
| Out | `CH_ASUS_SupplyState`, `CH_ASUS_ThermalState`, `CH_ASUS_CompReady` | bitfields, bool | Internal VFB -> `VALVE` / `DIA` | 50 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Supply` 50 ms *(illustrative)*, WCET 0.5 ms *(illustrative)*; calibration: rail under/over-voltage windows, compressor overcurrent threshold, thermal derate curve *(illustrative)*. The 12 V Terminal 30 / 48 V Terminal 40 split is sourced `[R25]`.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| eFuse trip or rail undervoltage | Rail ADC and eFuse diagnostic | Passive-safe valve closure, compressor off | `C1C04` *(illustrative)* |
| Compressor over-temperature | Temperature ADC | Derate then inhibit compressor | `C1C03` *(illustrative)* |
