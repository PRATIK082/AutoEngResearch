# SWC-EN-REGEN-BLEND

**Parent ECU:** `ECU-EN-REGEN`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-regen.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-regen.md).

### 5.3 SWC-2: `SWC-EN-REGEN-BLEND` — Category A/B Torque Split and Friction Handover

**Responsibility:** Converts driver deceleration demand and `regen_ceiling_nm` into a Category A or Category B regen torque request (`regen_torque_req`) and friction-blend allocation (`brake_blend_alpha`, `friction_torque_req`), including low-speed fade, handover rate limiting and ABS/ESC override response. Implements `REQ-REG-FUN-001..003`, `REQ-REG-SAF-001`, `REQ-REG-IF-001`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph IN["Demands And Limits"]
        PED["Pedal And Lift Off Demand"]
        ENV["SWC-EN-REGEN-ENV Ceiling"]
        ESC["ECU-CH-ESC Stability Limit"]
    end
    subgraph SWC["SWC-EN-REGEN-BLEND"]
        CAT["Category A B Selector"]
        ALPHA["Alpha Blend Schedule"]
        FADE["Low Speed And Handover Fade"]
        RATE["Torque Rate Limiter"]
        FILL["Friction Fill Calculator"]
    end
    PED --> CAT
    CAT --> ALPHA
    ENV --> ALPHA
    ESC --> FADE
    ALPHA --> FADE
    FADE --> RATE
    FADE --> FILL
    RATE -->|"regen_torque_req E2E SecOC"| MCU["ECU-PT-MCU"]
    FILL -->|"brake_blend_alpha friction_torque_req"| EBCM["ECU-CH-EBCM"]
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Compute demanded deceleration and regen ceiling"] --> B{"Category B service brake or Category A lift off?"}
    B -->|"Category A"| C{"Accelerator released or neutral and no service brake?"}
    C -->|"no"| Z["FAIL_SAFE regen zero and friction covers demand"]
    B -->|"Category B"| D["Compute alpha from speed SOC and demand map"]
    C -->|"yes"| D
    D --> E{"ABS or ESC override active?"}
    E -->|"yes"| Z
    E -->|"no"| F["Clamp regen to min alpha demand ceiling and motor speed"]
    F --> G{"Low speed fade or rapid handover?"}
    G -->|"yes"| H["Apply fade and closed loop friction compensation"]
    G -->|"no"| I["Apply torque rate limit"]
    H --> J["Publish regen_torque_req and friction_torque_req"]
    I --> J
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant DRV as "Driver Input"
    participant ENV as "SWC-EN-REGEN-ENV"
    participant BL as "SWC-EN-REGEN-BLEND"
    participant ESC as "ECU-CH-ESC"
    participant MCU as "ECU-PT-MCU"
    participant EBCM as "ECU-CH-EBCM"
    DRV->>BL: "Brake pedal demand or lift off"
    ENV->>BL: "regen_ceiling_nm"
    BL->>BL: "Compute alpha and friction fill"
    BL->>MCU: "regen_torque_req E2E SecOC"
    BL->>EBCM: "brake_blend_alpha and friction_torque_req"
    MCU-->>BL: "motor_torque_actual feedback"
    Note over ESC,BL: "Fault injection: regen torque loss during blend"
    ESC->>BL: "Deceleration error and ABS override"
    BL->>EBCM: "Increased friction_torque_req closed loop"
    BL->>MCU: "regen_torque_req zero"
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE No Demand" as ID
    state "CAT_A_COAST Lift Off" as CA
    state "CAT_B_BLEND Active" as CB
    state "HANDOVER_FADE Speed Or Loss" as HO
    state "ABS_FRICTION_ONLY" as AF
    state "BLEND_FAULT" as ERR
    [*] --> ID
    ID --> CA : "Lift off and SOC headroom"
    ID --> CB : "Service brake demand"
    CB --> HO : "Low speed or regen ceiling drop"
    CA --> HO : "Ceiling drop or low speed"
    HO --> CB : "Fade complete and ceiling stable"
    HO --> AF : "ABS or ESC override"
    AF --> CB : "Slip cleared and friction stable"
    CA --> ERR : "E2E loss or torque mismatch"
    CB --> ERR : "E2E loss or torque mismatch"
    HO --> ERR : "Friction fill unavailable"
    ERR --> ID : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `brake_demand`, `accel_released`, `regen_ceiling_nm`, `stability_slip_limit`, `vehicle_speed`, `motor_torque_actual` | Nm / bool / Nm / enum / km/h / Nm | E2E + plausibility | Driver interface, `ENV`, `ESC`, `MCU` |
| Output | `regen_torque_req`, `brake_blend_alpha`, `friction_torque_req`, `brake_lamp_req` | Nm / ratio / Nm / bool | E2E CRC + SecOC on regen PDU; rate limiter | `ECU-PT-MCU`, `ECU-CH-EBCM`, body lamp function |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `BlendComputeRunnable` | 10 ms *(illustrative)*, P1 | <= 250 us *(illustrative)* | Saturated arithmetic, bounded α table |
| `HandoverMonitorRunnable` | 5 ms *(illustrative)*, P1 | <= 120 us *(illustrative)* | Closed-loop deceleration error check |

| Calibration item | Value | Status |
|---|---|---|
| `C_BLEND_ALPHA_MAP` | *(illustrative, OEM brake calibration)* | Must satisfy UN R13-H 5.2.7 all-wheel distribution |
| `C_LOW_SPEED_FADE_KMH` | *(illustrative, motor/loss dependent)* | Calibrate on dynamometer |
| `C_HANDOVER_RATE_NM_PER_MS` | *(illustrative)* | Friction fill timing per [TRL regenerative braking investigation](https://www.trl.co.uk/uploads/trl/documents/PPR582.pdf) accessed 2026-12-26 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Regen torque unavailable or motor feedback mismatch | Dual torque channel comparison | Zero regen + closed-loop friction fill | `U2011` Regen torque plausibility *(illustrative)*; `0x19`, DID `0xF1D3` *(illustrative)* |
| ABS/ESC override during blend | ESC override flag + slip flag | Immediate regen removal, friction takeover | `U2012` ABS regen override *(illustrative)* |
| Friction fill shortfall | Demanded vs delivered deceleration error | Driver warning + brake-assist escalation | `U2013` Brake blend shortfall *(illustrative)*; `0x31` self-test |
