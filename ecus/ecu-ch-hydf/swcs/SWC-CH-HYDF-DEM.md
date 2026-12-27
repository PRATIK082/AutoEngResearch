# SWC-CH-HYDF-DEM

**Parent ECU:** `ECU-CH-HYDF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hydf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hydf.md).

### 5.4 `SWC-CH-HYDF-DEM` — Demand Plausibility and Emergency Arbiter

**Architecture & responsibility.** `R_DemandMirror` keeps an independent plausibility reference from `ECU-CH-PED` and `ECU-CH-VDC`; `R_EmergencyArb` combines `EMS` emergency class and `MON` independence flags before authorising `HYD`; `R_MrmCap` caps ADS/MRM deceleration aim at `<= 4.0 m/s²` unless severe failure [R12]; `R_StandstillInhibit` holds roll-away prevention and blocks drive-away until a repair and clear cycle [R1][R12].

```mermaid
flowchart TD
  A["Mirrored pedal demand P05"] --> B["R_DemandMirror"]
  C["VDC secondary and MRM demand P04 SecOC"] --> B
  D["CH_HYDF_ReserveHealth from MON"] --> E{"R_EmergencyArb dual condition"}
  F["CH_HYDF_EMSState from EMS"] --> E
  G["Dual inverted hardware enable flags"] --> E
  E -- "No" --> H["Fail open hydraulic default and zero electronic command"]
  E -- "Yes" --> I{"R_MrmCap envelope check"}
  B --> I
  I -- "Invalid" --> H
  I -- "Valid" --> J["CH_HYDF_Cmd to HYD and status feedback"]
  J --> K["R_StandstillInhibit at standstill"]
```

**State machine (overall ECU operating modes).**

```mermaid
stateDiagram-v2
  state "HYDF_INIT" as HYDF_INIT
  state "STANDBY_SUPERVISION" as STANDBY_SUPERVISION
  state "HYDRAULIC_FALLBACK" as HYDRAULIC_FALLBACK
  state "EMS_EMERGENCY" as EMS_EMERGENCY
  state "SAFE_STOP_HOLD" as SAFE_STOP_HOLD
  state "FAIL_SILENT_LOCKOUT" as FAIL_SILENT_LOCKOUT
  [*] --> HYDF_INIT
  HYDF_INIT --> STANDBY_SUPERVISION: Variant CRC and reserve self test pass
  HYDF_INIT --> FAIL_SILENT_LOCKOUT: Variant CRC or self test fail
  STANDBY_SUPERVISION --> HYDRAULIC_FALLBACK: Total electrical loss of primary BBW
  STANDBY_SUPERVISION --> EMS_EMERGENCY: Reserve red and acoustic ladder elapsed
  HYDRAULIC_FALLBACK --> SAFE_STOP_HOLD: Direct pedal braking to standstill
  EMS_EMERGENCY --> SAFE_STOP_HOLD: At most 20 km/h then standstill and EPB hold
  SAFE_STOP_HOLD --> FAIL_SILENT_LOCKOUT: No drive away until repair
  FAIL_SILENT_LOCKOUT --> HYDF_INIT: UDS 0x14 clear and power cycle
```

**Interface / calibration / failure modes.** IN: `CH_HYDF_ReserveHealth`, `CH_HYDF_EMSState`, mirrored demand, inverted enable flags; OUT: `CH_HYDF_Cmd` (kN/MPa equivalent), `CH_HYDF_FallbackAck`. Calibration: `MrmDecelCap` 4.0 m/s² [R12], `SecondaryDecelMin` 2.44 m/s² [R5], `HandoverDebounceMs` *(assumption)*. Failure: inverted-flag correlation (both equal) → inhibit + `C1A08` *(illustrative)*; stale mirrored demand → ignore + `U0121` *(canonical)*.
