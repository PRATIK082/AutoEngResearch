# SWC-PT-EAXLE-PLAU

**Parent ECU:** `ECU-PT-EAXLE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-eaxle.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-eaxle.md).

### 6.3 `SWC-PT-EAXLE-PLAU` — `CrossMotorPlaus_SW` (Cross-Motor Coherence and Safe-State Latch)

**Role (ASIL-D *(illustrative)*):** Compares commanded split against both inverter actual torque, speed and fault words, detects single-channel divergence or inverter fault escalation, and latches the axle safe state. Traces `REQ-PT-EAXLE-FUN-003`, `REQ-PT-EAXLE-SAF-002`, `REQ-PT-EAXLE-IF-004`.

**Diagram 12 — Block architecture.**

```mermaid
flowchart LR
    CMD["Commanded left right split"] --> CMP["Torque and speed coherence comparator"]
    ACTL["Left MCU actual torque speed fault"] --> CMP
    ACTR["Right MCU actual torque speed fault"] --> CMP
    TOL["Signed tolerance band"] --> CMP
    CMP -->|"Within band and no inverter fault"| OK["Coherence OK"]
    CMP -->|"Divergence or DESAT or E2E fault"| LATCH["Safe state latch"]
    LATCH --> ZERO["Zero torque to both inverters"]
    LATCH --> STO["STO ASC or freewheeling coordination with MCU"]
    LATCH --> DEM["Dem P1A50 or U0293 and freeze frame"]
```

**Diagram 13 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["2 ms cross motor plausibility tick"] --> E2E{"Both MCU feedback E2E valid"}
    E2E -- "No" --> FS["Latch safe state zero torque and DTC"]
    E2E -- "Yes" --> FAULT{"Either inverter DESAT OC or thermal trip active"}
    FAULT -- "Yes" --> FS
    FAULT -- "No" --> TORQ{"Actual torque within tolerance of command"}
    TORQ -- "No" --> FS
    TORQ -- "Yes" --> SPEED{"Left right speed and DC link coherent"}
    SPEED -- "No" --> FS
    SPEED -- "Yes" --> OK["Publish coherence OK"]
    FS --> SAFE["Coordinate inverter STO ASC or freewheeling and unlock diff"]
```

**Diagram 14 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant SPLT as "AxleSplit_SW"
    participant PLAU as "CrossMotorPlaus_SW"
    participant MCUL as "ECU PT MCU left"
    participant MCUR as "ECU PT MCU right"
    participant VCU as "ECU PT VCU"
    SPLT-->>PLAU: "Commanded left right split"
    MCUL->>PLAU: "Actual left torque speed fault word E2E"
    MCUR->>PLAU: "Actual right torque speed fault word E2E"
    PLAU->>PLAU: "Tolerance band and inverter fault evaluation"
    alt Divergence or inverter hardware trip
      PLAU->>MCUL: "Zero torque and safe state coordination"
      PLAU->>MCUR: "Zero torque and safe state coordination"
      PLAU-->>VCU: "Propulsion unavailable P1A50"
    else Coherent
      PLAU-->>SPLT: "Plausibility passed"
    end
```

**Diagram 15 — State view.**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "COHERENT" as COHERENT
  state "DEBOUNCE" as DEBOUNCE
  state "SAFE_LATCHED" as SAFE_LATCHED
  [*] --> INIT
  INIT --> COHERENT: "Both channels E2E valid"
  COHERENT --> DEBOUNCE: "Torque or speed deviation detected"
  DEBOUNCE --> COHERENT: "Deviation clears before debounce"
  DEBOUNCE --> SAFE_LATCHED: "Deviation persists or inverter trip"
  COHERENT --> SAFE_LATCHED: "E2E loss or DESAT fault word"
  SAFE_LATCHED --> INIT: "Diagnosed reset in SERVICE"
```

**Inputs / outputs, scheduling and calibration (`MOD-EAXLE-003`).**

| Item | Detail |
|---|---|
| Inputs | Commanded split, both `PT_MCU_ActualTorque`, speeds, inverter fault words, signed tolerance band, E2E status |
| Outputs | `Coherence_OK`, `Safe_Torque_Off_Req`, `Propulsion_Unavailable`, Dem `P1A50`/`U0293` freeze frame |
| Scheduling | 2 ms runnable *(illustrative)*; inverter DESAT detection remains local in `ECU-PT-MCU` (<2 µs reporting class [S-38]) |
| Calibration *(illustrative)* | Torque tolerance percent and debounce ms (10 percent / 5 ms from D1 example), speed-delta bound, DC-link coherence window |
| Failure modes and DTC/UDS | Single-channel torque stall, resolver loss, DESAT/OC, E2E loss → zero torque, inverter safe state coordination, unlock diff; `0x19`, RID `0x0431` in `SERVICE` |
