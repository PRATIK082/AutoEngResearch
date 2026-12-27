# SWC-PT-HVJB-CDRV

**Parent ECU:** `ECU-PT-HV-JB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hv-jb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hv-jb.md).

### 6.2 `SWC-PT-HVJB-CDRV` — `ContactorDrv_SW` (Dual-Channel Contactor Drive and Read-Back)

**Role (ASIL-D *(illustrative)*):** Enforces dual-channel BMS command agreement, precharge-before-main sequencing, coil-current and voltage read-back, and independent contactor-open assertion on any disagreement. Traces `REQ-PT-HVJB-FUN-001`, `REQ-PT-HVJB-SAF-004`, `REQ-PT-HVJB-IF-002`.

**Diagram 8 — Block architecture.**

```mermaid
flowchart LR
    CMD1["BMS hard wired command channel A"] --> AGR["Dual channel agreement and E2E gate"]
    CMD2["BMS hard wired command channel B"] --> AGR
    CANM["CAN FD mirror and SecOC status"] --> AGR
    AGR --> SEQ["Precharge before main sequencer"]
    PCH["PrechargeSup_SW convergence"] --> SEQ
    HVIL["HvilGuard_SW closed flag"] --> SEQ
    SEQ --> DRV["Dual coil driver with dual inverted enable"]
    DRV --> CONT["Main and charge contactors"]
    READ["Coil current and contactor voltage read back"] --> MON["Independent read back monitor"]
    CONT --> READ
    MON -- "Mismatch" --> OPEN["Force open and latch DTC"]
    MON -- "Match" --> PUB["Publish PT_HVJB_ContactorState"]
```

**Diagram 9 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["Contactor command tick 2 ms"] --> HVIL{"HVIL closed and no hardware disable"}
    HVIL -- "No" --> OPEN["Open all contactors and request discharge"]
    HVIL -- "Yes" --> AGR{"Channel A equals channel B and SecOC valid"}
    AGR -- "No" --> OPEN
    AGR -- "Yes" --> PRE{"Precharge converged"}
    PRE -- "No" --> HOLD["Keep main open precharge only if not timed out"]
    HOLD --> TMO{"Precharge timeout"}
    TMO -- "Yes" --> OPEN
    TMO -- "No" --> START
    PRE -- "Yes" --> DRV["Energise main with dual inverted enable"]
    DRV --> RB{"Coil current and voltage drop match expected"}
    RB -- "No" --> OPEN
    RB -- "Yes" --> PUB["Confirm closed and publish E2E state"]
```

**Diagram 10 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant BMS as "ECU PT BMS"
    participant CDRV as "ContactorDrv_SW"
    participant PCHG as "PrechargeSup_SW"
    participant HW as "Dual coil drivers"
    participant CONT as "Main contactors"
    BMS->>CDRV: "Dual hard wired closure request"
    CDRV->>PCHG: "Precharge enable request"
    PCHG-->>CDRV: "DC link convergence confirmed"
    CDRV->>HW: "Dual inverted enable words and coil PWM"
    HW->>CONT: "Energise coils"
    CONT-->>HW: "Coil current and contact voltage feedback"
    HW-->>CDRV: "Read back match"
    CDRV-->>BMS: "CAN FD E2E PT_HVJB_ContactorState closed"
    alt Read back mismatch or channel divergence
      CDRV->>HW: "Force dual channel open"
      CDRV-->>BMS: "Contactor fault and discharge request"
    end
```

**Diagram 11 — State view.**

```mermaid
stateDiagram-v2
  state "OPEN" as OPEN
  state "PRECHARGING" as PRECHARGING
  state "CLOSE_PENDING" as CLOSE_PENDING
  state "CLOSED" as CLOSED
  state "OPENING" as OPENING
  state "WELD_LOCKOUT" as WELD_LOCKOUT
  [*] --> OPEN
  OPEN --> PRECHARGING: "Dual command and HVIL closed"
  PRECHARGING --> CLOSE_PENDING: "DC link converged"
  PRECHARGING --> OPENING: "Timeout or HVIL open"
  CLOSE_PENDING --> CLOSED: "Coil and voltage read back match"
  CLOSE_PENDING --> OPENING: "Read back mismatch"
  CLOSED --> OPENING: "IG OFF or fault or pyro containment"
  OPENING --> OPEN: "Voltage decay below weld threshold"
  OPENING --> WELD_LOCKOUT: "Voltage stays near DC link beyond debounce"
  WELD_LOCKOUT --> OPEN: "Pyrofuse fired and diagnosed reset in SERVICE"
```

**Inputs / outputs, scheduling and calibration (`MOD-HVJB-002`).**

| Item | Detail |
|---|---|
| Inputs | Dual hard-wired BMS closure channels, SecOC/CAN FD mirror, `Precharge_Converged`, `HVIL_Closed`, coil current, contactor voltage, DC-link voltage |
| Outputs | `Contactor_Drv_A/B`, `Dual_Enable_Word`, `PT_HVJB_ContactorState`, Dem `P1A02`/`U0100`/`U0293` |
| Scheduling | `TASK_SAFETY_2MS` 2 ms *(illustrative)*; coil inrush current profile bounded by hardware current limit |
| Calibration *(illustrative)* | Convergence delta voltage, precharge timeout 500 ms drive / 3 s EVSE capability [S-12], coil hold PWM, read-back tolerance, weld debounce 100 ms |
| Failure modes and DTC/UDS | Channel divergence, coil open/short, stuck contactor, precharge timeout → open all contactors; `0x22` DID `0xF40C`, `0x31` RID `0x0310` only in `SERVICE` with HV de-energised |
