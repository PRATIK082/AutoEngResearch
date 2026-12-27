# SWC-PT-HVJB-HVIL

**Parent ECU:** `ECU-PT-HV-JB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hv-jb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hv-jb.md).

### 6.1 `SWC-PT-HVJB-HVIL` — `HvilGuard_SW` (HVIL Decode and Containment)

**Role (ASIL-D *(illustrative)*):** Decodes the BMS-sourced HVIL loop from send and return window comparators plus redundant shunt current into closed, open, short-to-battery or short-to-ground, and asserts hardware contactor disable on any non-closed state. Traces `REQ-PT-HVJB-FUN-002`, `REQ-PT-HVJB-PERF-001`, `REQ-PT-HVJB-SAF-002`, `REQ-PT-HVJB-IF-003` (gap `G-09`).

**Diagram 4 — Block architecture.**

```mermaid
flowchart LR
    SEND["HVIL Send window 2 bit"] --> DEC["Four state decode logic"]
    RET["HVIL Return window 2 bit"] --> DEC
    SH["Redundant shunt current sense"] --> PLAUS["Cross check differential voltage vs loop current"]
    DEC --> PLAUS
    PLAUS -->|"Closed and consistent"| OK["HVIL Closed flag"]
    PLAUS -->|"Open short to batt or short to gnd"| HW["Hardware disable latch"]
    HW --> CDRV["ContactorDrv_SW and coil drivers"]
    HW --> DIS["PrechargeSup_SW active discharge"]
    HW --> DEM["Dem event P0AA6 or U0293"]
    CFG["Signed loop resistance and connector count"] --> DEC
```

**Diagram 5 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["2 ms HVIL supervision tick"] --> WIN{"Send above upper and return in window"}
    WIN -- "No" --> FS["Assert hardware contactor disable and active discharge"]
    WIN -- "Yes" --> CUR{"Shunt current within calibrated loop band"}
    CUR -- "No" --> FS
    CUR -- "Yes" --> DIFF{"V send minus V return equals load drop"}
    DIFF -- "No" --> FS
    DIFF -- "Yes" --> SHORT{"Short to battery or short to ground bits active"}
    SHORT -- "Yes" --> FS
    SHORT -- "No" --> OK["Publish HVIL_Closed and permit command gate"]
    FS --> DTC["Latch P0AA6 or P1A03 with HVIL freeze frame"]
```

**Diagram 6 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant BMS as "ECU PT BMS HVIL source"
    participant CNCT as "HV connectors and service disconnect"
    participant WIN as "Window comparators and shunt"
    participant HVIL as "HvilGuard_SW"
    participant HW as "Hardware disable latch"
    participant CDRV as "ContactorDrv_SW"
    BMS->>CNCT: "5 V 10 mA constant current loop"
    CNCT->>WIN: "HVIL Send and Return voltages"
    WIN->>HVIL: "4 window bits and shunt current"
    HVIL->>HVIL: "Four state decode and plausibility"
    HVIL-->>BMS: "CAN FD E2E HVIL_State"
    alt Connector unplug or short detected
      CNCT-->>WIN: "Window violation before HV pins separate"
      WIN->>HW: "Hardware fault bit bypassing MCU"
      HW->>CDRV: "Force all coil outputs off"
      HVIL->>BMS: "HVIL not closed and discharge request"
    end
```

**Diagram 7 — State view.**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "CLOSED_OK" as CLOSED_OK
  state "OPEN_FAULT" as OPEN_FAULT
  state "SHORT_FAULT" as SHORT_FAULT
  state "DISABLE_LATCHED" as DISABLE_LATCHED
  [*] --> INIT
  INIT --> CLOSED_OK: "Window and shunt within signed loop dataset"
  INIT --> DISABLE_LATCHED: "Loop open or mismatch at boot"
  CLOSED_OK --> OPEN_FAULT: "Open connection detected"
  CLOSED_OK --> SHORT_FAULT: "Short to battery or ground or send return short"
  OPEN_FAULT --> DISABLE_LATCHED: "Hardware disable asserted"
  SHORT_FAULT --> DISABLE_LATCHED: "Hardware disable asserted"
  DISABLE_LATCHED --> INIT: "Diagnosed reset in SERVICE with HVIL restored"
```

**Inputs / outputs, scheduling and calibration (`MOD-HVJB-001`).**

| Item | Detail |
|---|---|
| Inputs | `HVIL_Send_Higher/Lower`, `HVIL_Return_Higher/Lower`, `HVIL_Shunt_mA`, signed loop resistance and connector count, `IMD_Status` |
| Outputs | `HVIL_State`, `HW_Disable_Req`, `ActiveDischarge_Req`, Dem `P0AA6`/`P1A03` and freeze frame |
| Scheduling | `TASK_SAFETY_2MS` 2 ms *(illustrative)*; hardware comparator path independent of CPU |
| Calibration *(illustrative)* | Loop current ~10 mA, 5 V LDO, 200 Ω four-connector load [S-08]; window thresholds calibrated per connector count; shunt current band; debounce <10 ms |
| Failure modes and DTC/UDS | Open connector, short-to-battery, short-to-ground, send-to-return short, shunt drift → contactor open + active discharge; `0x22` DID `0xF40D`, `0x19`/`0x14`, RID `0x0311` in `SERVICE` |
