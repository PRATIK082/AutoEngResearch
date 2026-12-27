# SWC-CH-TPMS-PRES

**Parent ECU:** `ECU-CH-TPMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tpms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tpms.md).

### 6.2 `SWC-CH-TPMS-PRES` — Dual-Market Warning Windows

**Purpose:** evaluate pressure against cold placard/MAP or market percentage thresholds, accumulate the regulatory warning time windows and drive low-pressure and malfunction tell-tales plus DTC/freeze-frame reporting. **Implements**: `REQ-TPMS-FUN-002`, `REQ-TPMS-FUN-003`, `REQ-TPMS-PERF-001/002`.

```mermaid
flowchart LR
  P["Validated pressure kPa and cold placard"] --> CMP["Market threshold selector"]
  VARIANT["Signed market coding US UN R64 UN R141"] --> CMP
  CMP --> LOW{"Below low pressure threshold"}
  LOW -->|"YES"| ACC["Accumulate warning drive time"]
  LOW -->|"NO"| RST["Reset low pressure timer"]
  ACC --> WIN{"Window elapsed 20 min US or 10 min 60 min UN"}
  WIN -->|"YES"| LAMP["Low pressure tell tale and DTC"]
  WIN -->|"NO"| WAIT["Continue monitoring"]
  MAL["Malfunction timer from RF and BATT"] --> MW{"Malfunction window elapsed"}
  MW -->|"YES"| MLAMP["Malfunction tell tale and DTC"]
  RST --> WAIT
```

```mermaid
flowchart TD
  START["1 s warning evaluation runnable"] --> RFOK{"RF frames valid within debounce"}
  RFOK -->|"NO"| MAL["Increment malfunction timer toward 10 min UN R64 window"]
  RFOK -->|"YES"| MARKET{"Market coding valid"}
  MARKET -->|"NO"| SAFE["Fail safe: malfunction tell tale and preserve ESC default radius"]
  MARKET -->|"YES"| THR{"Pressure below market threshold"}
  THR -->|"NO"| CLR["Reset low pressure timer and clear warning"]
  THR -->|"YES"| TMR["Accumulate low pressure drive time"]
  TMR --> WIN{"Regulatory window elapsed"}
  WIN -->|"NO"| MON["Continue monitoring"]
  WIN -->|"YES"| WARN["Drive low pressure tell tale and Dem C0750 to C0765"]
  MAL --> MW{"Malfunction window elapsed"}
  MW -->|"YES"| MWARN["Drive malfunction tell tale and Dem U0121"]
  MW -->|"NO"| MON
  SAFE --> MWARN
```

```mermaid
sequenceDiagram
  autonumber
  participant TX as Wheel transmitter FL
  participant RF as SWC CH TPMS RF
  participant PRES as SWC CH TPMS PRES
  participant NVM as NvM market coding
  participant CLUS as Cluster tell tale
  NVM->>PRES: Market UN R64 R141 punctured 20 percent or 150 kPa
  TX->>RF: Pressure drops 25 percent below placard
  RF->>PRES: Validated FL pressure kPa
  PRES->>PRES: Accumulate low pressure drive time toward 10 min
  Note over TX,CLUS: Simulate 10 min cumulative drive below threshold
  PRES->>CLUS: Low pressure tell tale ON
  PRES->>PRES: Dem C0750 plus freeze frame
  Note over RF,PRES: Inject total RF loss for 10 min
  RF-->>PRES: No valid frames
  PRES->>CLUS: Malfunction tell tale ON per UN R64
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_TPMS_RawPress_1..4`, `CH_TPMS_RfHealth`, `CH_VehSpeed`, signed market coding | kPa, bitfield, km/h, enum | Internal VFB + NvM signature | 1 s *(illustrative)* |
| Out | `CH_TPMS_WarnState`, `CH_TPMS_LowPressCorner`, Dem events | enum, bitfield, event | CAN FD E2E P05 -> cluster gateway | 1 s *(illustrative)* |

**Scheduling & calibration:** `Task_TpmsPres` 1 s *(illustrative)*, WCET 0.5 ms *(illustrative)*; calibration: FMVSS 138 MAP 140/160/200/240 kPa table and 25 % / 20 min; UN R64 20 % or 150 kPa / 10 min puncture, 20 % / 60 min diffusion, 10 min malfunction; UN R141 C1 150 kPa / C2 220 kPa / 10 min; active speed floor <= 40 km/h (UN).

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Sustained RF loss | No valid frames for 10 min window | Malfunction tell-tale ON, `U0121` | `U0121`, `0x19` freeze frame |
| Invalid market coding | Signature check fail | Malfunction tell-tale, restrict radius publication | `C0750`, `U0300` *(illustrative)* |
| Low pressure below threshold | Pressure < market limit for window | Low-pressure tell-tale ON | `C0750`–`C0765` |
