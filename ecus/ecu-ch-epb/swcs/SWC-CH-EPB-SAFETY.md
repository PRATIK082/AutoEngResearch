# SWC-CH-EPB-SAFETY

**Parent ECU:** `ECU-CH-EPB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-epb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-epb.md).

### 6.3 `SWC-CH-EPB-SAFETY` — Dual-Inverted Gate and Partition Monitor

**Purpose:** independently verify E2E verdicts, MPU/FFI status, CRIT-2 hold supply and dual H-bridge current feedback, and hold the dual-inverted motor drive enable words. Any violation clears both enable words, preserving self-locked clamp and requesting service-brake hold. **Implements**: `REQ-EPB-SAF-002`, `REQ-EPB-SAF-003`, `REQ-EPB-SAF-004`.

```mermaid
flowchart LR
  DUTY["Raw left and right motor duty"] --> INV["Dual inverted enable AND gate"]
  E2E["E2E SecOC verdict"] --> INV
  CRIT["CRIT 2 supply and eFuse status"] --> INV
  FFI["MPU WdgM and timing FFI status"] --> INV
  CUR["H bridge current feedback"] --> INV
  INV -->|"PASS"| OUT["Guarded H bridge drive enable"]
  INV -->|"FAIL"| SAFE["Clear both enable words, zero duty, request BBW hold and warn"]
```

```mermaid
flowchart TD
  START["10 ms independent safety monitor"] --> INV{"Enable and enable_inv match inverted magic"}
  INV -->|"NO"| SAFE["Fail safe: zero duty, clear enables, Dem B1342"]
  INV -->|"YES"| SUP{"CRIT 2 hold supply and eFuse healthy"}
  SUP -->|"NO"| SAFE
  SUP -->|"YES"| FFI{"MPU WdgM timing and DMA FFI pass"}
  FFI -->|"NO"| SAFE
  FFI -->|"YES"| E2E{"E2E and SecOC verdicts OK"}
  E2E -->|"NO"| SAFE
  E2E -->|"YES"| CUR{"H bridge current within window"}
  CUR -->|"NO"| SAFE
  CUR -->|"YES"| PASS["Publish guarded enable and health"]
  SAFE --> BBW["Request ECU CH BBW hold and yellow park lamp"]
  PASS --> END["Report health to DIA"]
  BBW --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant CLAMP as SWC CH EPB CLAMP
  participant SAFETY as SWC CH EPB SAFETY
  participant MPU as MPU and WdgM
  participant HBD as Dual H bridge
  participant BBW as ECU CH BBW
  participant DIA as SWC CH EPB DIA
  CLAMP->>SAFETY: Raw motor duty plus current feedback
  MPU->>SAFETY: FFI and deadline status OK
  SAFETY->>HBD: Guarded drive enable with dual inverted words
  Note over MPU,HBD: Inject QM zonal task overrun and CRIT 2 eFuse trip
  MPU-->>SAFETY: Timing protection violation
  SAFETY->>HBD: Clear enable words and zero duty immediately
  SAFETY->>BBW: Hold request on service brake path
  SAFETY->>DIA: Dem C1A10 plus freeze frame and warning
  HBD-->>DIA: Self locked spindle retains clamp without power
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_EPB_RawDuty_L/R`, `CH_EPB_Current_L/R`, `E2EStatus`, `CRIT2_Health`, `FFI_Status` | %, A, enum, bool, bitfield | Independent monitor core | 10 ms *(illustrative)* |
| Out | `CH_EPB_DriveEnable`, `CH_EPB_BBW_HoldReq`, `CH_EPB_WarnReq` | bool, bool, bool | Guarded VFB / CAN FD E2E P05 | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_EpbMon` 10 ms *(illustrative)* on lockstep monitor core, WCET 0.6 ms *(illustrative)*; calibration: H-bridge current window, FFI watchdog deadlines, eFuse trip debounce.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Dual-inverted enable corruption | `enable != MAGIC` or `enable_inv != INVERSE` | Zero duty, retain self-locked clamp, request `BBW` | `B1342` |
| CRIT-2 loss or common eFuse trip | Supply/eFuse monitor | Zero duty, request `BBW` hold, warn | `C1A10`, `U0121` |
| MPU / timing FFI violation | Hardware MPU fault or WdgM deadline miss | Inhibit EPB release, Dem and safe state | `U0121`, `0x19` |
