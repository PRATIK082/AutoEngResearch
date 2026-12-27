# SWC-CH-ASUS-VALVE

**Parent ECU:** `ECU-CH-ASUS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-asus.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-asus.md).

### 6.2 `SWC-CH-ASUS-VALVE` — Levelling and Valve Allocation

**Purpose:** convert height error into bounded valve open times and compressor demand, enforce speed and clearance limits, and issue raw requests to the dual-inverted safety gate.

```mermaid
flowchart LR
  ERR["Corner height error and load"] --> DEAD{"Error above deadband"}
  DEAD -->|"NO"| IDLE["All valves closed compressor off"]
  DEAD -->|"YES"| CLIP["Bound by speed clearance and VDC envelope"]
  CLIP --> ALLOC["Inlet or exhaust valve phase allocator"]
  ALLOC --> SUP{"Compressor available"}
  SUP -->|"YES"| COMP["Compressor enable request"]
  SUP -->|"NO"| VENT["Valve only levelling"]
  COMP --> RAW["Raw valve and compressor request to DIA"]
  VENT --> RAW
  IDLE --> RAW
```

```mermaid
flowchart TD
  EN["50 ms valve runnable"] --> ARM{"Height state valid and VDC envelope OK"}
  ARM -->|"NO"| CLOSE["Close all valves and stop compressor"]
  ARM -->|"YES"| ERR{"Height error above deadband"}
  ERR -->|"NO"| CLOSE
  ERR -->|"YES"| SPD{"Speed within levelling window"}
  SPD -->|"NO"| CLOSE
  SPD -->|"YES"| PHASE{"Corner below or above target"}
  PHASE -->|"Below target"| INLET["Open inlet valves and request compressor if pressure low"]
  PHASE -->|"Above target"| EXHAUST["Open exhaust valves with compressor off"]
  INLET --> GATE["Request guarded enable from DIA"]
  EXHAUST --> GATE
  CLOSE --> GATE
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_ASUS_HeightErr`, `CH_ASUS_HeightState`, `CH_ASUS_CompressorPressure`, `CH_ASUS_ThermalState` | mm, bitfield, bar, enum | Internal VFB from `HEIGHT` / `SUPPLY` | 50 ms *(illustrative)* |
| Out | `CH_ASUS_RawValveReq_1..4`, `CH_ASUS_RawCompReq` | ms open time, bool | Internal VFB -> `DIA` | 50 ms *(illustrative)* |
| Out | `CH_ASUS_ValveCmd`, `CH_ASUS_Compressor`, `CH_ASUS_Active` | duty %, bool, bool | E2E P05 via `DIA` | 50 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Valve` 50 ms *(illustrative)*, WCET 1.1 ms *(illustrative)*; calibration: height deadband, valve open-time map, pressure reserve target, speed/clearance inhibit thresholds *(illustrative)*.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Air-spring valve stuck open or short | Valve current feedback vs commanded duty | Close affected circuit, hold height, passive-safe state | `C1C02` *(illustrative)*, `0x31` valve self-test |
| Compressor stall or over-temperature | Current draw and head temperature | Compressor off, valve-only levelling or hold | `C1C03` *(illustrative)*, `ATP-ASUS-002` |
