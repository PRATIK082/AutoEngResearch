# ECU-EN-REGEN Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-regen.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-regen.md).

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The regen arbiter is partitioned into three AUTOSAR CP SWCs on the VCU safety partition. `SWC-EN-REGEN-ENV` computes the physical charge-acceptance and thermal ceiling. `SWC-EN-REGEN-BLEND` splits demanded deceleration into regenerative and friction shares (α) with low-speed fade and handover compensation. `SWC-EN-REGEN-SAFE` owns E2E/SecOC supervision, dual-channel plausibility, zero-torque fail-safe, Dem reporting and authenticated calibration.

**Diagram 5 — End-to-end blended stop with ABS override** (traces `UC-REG-001`, `UC-REG-003`, `REQ-EN-SAF-002`):

```mermaid
sequenceDiagram
    participant DRV as "Driver Brake Demand"
    participant ESC as "ECU-CH-ESC"
    participant BMS as "ECU-PT-BMS"
    participant ENV as "SWC-EN-REGEN-ENV"
    participant BL as "SWC-EN-REGEN-BLEND"
    participant SAF as "SWC-EN-REGEN-SAFE"
    participant MCU as "ECU-PT-MCU"
    participant EBCM as "ECU-CH-EBCM"
    participant DIA as "Dem"
    DRV->>BL: "Brake pedal demand and deceleration target"
    BMS->>ENV: "bms_charge_limit and cell_t_max E2E SecOC"
    ENV->>BL: "regen_ceiling_nm"
    ESC->>SAF: "stability_slip_limit E2E"
    SAF->>BL: "Plausibility gate passed"
    BL->>MCU: "regen_torque_req E2E SecOC"
    BL->>EBCM: "brake_blend_alpha and friction_torque_req"
    Note over ESC,SAF: "Fault injection: wheel slip above ABS threshold"
    ESC->>SAF: "ABS override and regen_to_zero"
    SAF->>MCU: "Zero regen torque within FTTI illustrative"
    SAF->>EBCM: "Closed loop friction fill"
    SAF->>DIA: "Latch regen override DTC with freeze frame"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-REG-FUN-001`, `REQ-REG-SAF-001`):

```mermaid
stateDiagram-v2
    state "INACTIVE Zero Regen" as INACT
    state "CAT_A Lift Off Regen" as CATA
    state "CAT_B Blended Service Brake" as CATB
    state "FADE Low Speed Or Torque Limit" as FADE
    state "DERATE BMS Or Thermal Clamp" as DER
    state "ABS_OVERRIDE Friction Only" as ABS
    state "FAULT_SAFE Zero Regen" as FLT
    state "SERVICE UDS Session" as DIAG
    [*] --> INACT
    INACT --> CATA : "Accelerator release and SOC headroom valid"
    INACT --> CATB : "Service brake demand and E2E valid"
    CATB --> DER : "BMS or cell temperature ceiling reduced"
    CATA --> DER : "Charge acceptance reduced"
    DER --> CATB : "Ceiling recovered and friction compensated"
    CATB --> FADE : "Speed below fade threshold illustrative"
    FADE --> INACT : "Standstill reached"
    CATA --> INACT : "Accelerator reapplied"
    CATB --> ABS : "ABS or ESC slip intervention"
    CATA --> ABS : "ABS or ESC slip intervention"
    ABS --> CATB : "Slip cleared and friction handover stable"
    CATB --> FLT : "E2E loss or torque plausibility fault"
    CATA --> FLT : "BMS overcharge envelope violation"
    DER --> FLT : "Config CRC invalid or thermal cut-off"
    FLT --> DIAG : "Standstill and UDS 0x29 unlocked"
    DIAG --> INACT : "Fault cleared and service reset"
    FLT --> [*] : "Vehicle off and DTC latched"
```

### 5.2 SWC-1: `SWC-EN-REGEN-ENV` — Battery Charge Acceptance and Thermal Envelope

**Responsibility:** Computes the allowable regenerative torque ceiling from BMS charge acceptance, cell-temperature derate, SOC headroom, motor speed-torque capability and advisory `ECU-EN-TSUP` thermal limit with local G1 fallback. Implements `REQ-REG-FUN-001`, `REQ-REG-FUN-003`, `REQ-REG-PER-002`, `REQ-REG-SAF-001`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph IN["E2E Protected Inputs"]
        BMS["ECU-PT-BMS Charge Limit And SOC"]
        BTH["ECU-EN-BTHERM Cell Temp"]
        MCU["ECU-PT-MCU Speed And Torque Capability"]
        TSUP["ECU-EN-TSUP Advisory Ceiling"]
    end
    subgraph SWC["SWC-EN-REGEN-ENV"]
        E2E["E2E And SecOC Check"]
        SOC["SOC Headroom Evaluator"]
        THERM["Cell And Inverter Derate"]
        SPEED["Motor Speed Torque Map"]
        MIN["Single Authority Min Envelope"]
        FB["Local Fallback Ceiling"]
    end
    BMS --> E2E
    BTH --> E2E
    MCU --> E2E
    TSUP --> FB
    E2E --> SOC
    E2E --> THERM
    E2E --> SPEED
    SOC --> MIN
    THERM --> MIN
    SPEED --> MIN
    FB --> MIN
    MIN --> OUT["RTE Port To SWC-EN-REGEN-BLEND"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive BMS cell SOC temperature and motor speed"] --> B{"E2E CRC counter and freshness valid?"}
    B -->|"no"| Z["FAIL_SAFE regen_ceiling_nm zero and request SAFE"]
    B -->|"yes"| C{"Cell temperature and SOC within charge acceptance?"}
    C -->|"no"| Z
    C -->|"yes"| D["Compute SOC and temperature derate factor"]
    D --> E{"Motor speed and inverter capability valid?"}
    E -->|"no"| Z
    E -->|"yes"| F["Compute min of BMS thermal motor and fallback ceilings"]
    F --> G{"Ceiling continuous and rate plausible?"}
    G -->|"no"| Z
    G -->|"yes"| H["Publish regen_ceiling_nm to BLEND"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant BMS as "ECU-PT-BMS"
    participant BTH as "ECU-EN-BTHERM"
    participant TSUP as "ECU-EN-TSUP"
    participant E2E as "Envelope E2E Check"
    participant MIN as "Min Envelope Arbiter"
    participant BL as "SWC-EN-REGEN-BLEND"
    BMS->>E2E: "bms_charge_limit and soc E2E SecOC"
    BTH->>E2E: "cell_t_max and cell_t_min E2E"
    TSUP->>MIN: "advisory thermal ceiling SOME IP"
    E2E->>MIN: "validated charge acceptance"
    MIN->>MIN: "Clamp min BMS thermal motor fallback"
    MIN->>BL: "regen_ceiling_nm"
    alt "E2E loss or cell overcharge risk"
        E2E->>BL: "regen_ceiling_nm zero"
        E2E->>MIN: "Request SAFE zero torque and friction fill"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "UNSUPERVISED No Valid Envelope" as UNS
    state "FULL_CHARGE_ACCEPTANCE" as FULL
    state "SOC_CLAMPED" as SOC
    state "THERMAL_DERATED" as THM
    state "FALLBACK_LOCAL_CEILING" as FB
    state "ENVELOPE_FAULT" as ERR
    [*] --> UNS
    UNS --> FULL : "BMS and thermal E2E valid"
    FULL --> SOC : "SOC headroom below calibrated threshold"
    FULL --> THM : "Cell or inverter temperature derate"
    SOC --> FULL : "Headroom recovered"
    THM --> FULL : "Temperature recovered"
    FULL --> FB : "G3 TSUP lost and local ceiling active"
    FB --> FULL : "G3 TSUP restored and plausible"
    UNS --> ERR : "E2E timeout"
    FULL --> ERR : "Charge acceptance collapses"
    SOC --> ERR : "SOC at upper limit"
    THM --> ERR : "Overtemperature cut-off"
    ERR --> UNS : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `bms_charge_limit_a`, `soc_pct`, `cell_t_max`, `cell_t_min`, `motor_torque_cap_nm`, `vehicle_speed` | A / % / degC / Nm / km/h | E2E CRC + counter, SecOC | `ECU-PT-BMS`, `ECU-EN-BTHERM`, `ECU-PT-MCU` |
| Input | `advisory_thermal_ceiling` | Nm | SOME/IP→signal translation + range/freshness | `ECU-EN-TSUP` via G3 |
| Output | `regen_ceiling_nm`, `env_valid` | Nm / bool | Local RTE + rate limiter | `SWC-EN-REGEN-BLEND` |
| Output | `envelope_fault_event` | uint16 enum | Dem event with freeze frame | `SWC-EN-REGEN-SAFE` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ChargeAcceptanceRunnable` | 10 ms *(illustrative)*, P1 | <= 200 us *(illustrative)* | Fixed-point interpolated maps |
| `ThermalDerateRunnable` | 20 ms *(illustrative)*, P2 | <= 100 us *(illustrative)* | Bounded lookup tables |

| Calibration item | Value | Status |
|---|---|---|
| `C_REGEN_TASK_MS` / `C_REGEN_WCET_US` | 10 ms / <= 400 us *(illustrative)* | `REQ-REG-PER-002` |
| `C_SOC_HEADROOM_PCT` | *(illustrative, cell-chemistry dependent)* | OEM BMS calibration |
| `C_CELL_T_DERATE_WINDOW_C` | *(illustrative, cell-chemistry dependent)* | OEM BMS calibration |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| BMS charge limit E2E loss or stale | E2E CRC/counter/timeout | `regen_ceiling_nm = 0`, friction fill | `U1011` BMS envelope signal lost *(illustrative)*; `0x19`, DID `0xF1D1` *(illustrative)* |
| Cell temperature outside charge window | Range + dual-sensor plausibility | Zero regen with friction fill | `U1012` Cell temperature derate fault *(illustrative)*; `0x22` DID `0xF1D2` *(illustrative)* |
| G3 thermal ceiling stale or out of range | Freshness + range check | Local fallback ceiling, flag advisory loss | `U1013` Thermal advisory lost *(illustrative)* |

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

### 5.4 SWC-3: `SWC-EN-REGEN-SAFE` — E2E/SecOC, Plausibility, Diagnostics and OTA

**Responsibility:** Supervises E2E/SecOC on regen and stability PDUs, dual-channel torque plausibility, fail-safe zero-torque arbitration, Dem freeze-frame reporting, `0x29` Authentication boundary and authenticated A/B OTA rollback. Implements `REQ-REG-SAF-002..003`, `REQ-REG-SEC-001..002`, `REQ-REG-DIA-001..002`, `REQ-REG-CFG-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph BUS["CAN FD And Diagnostic Boundary"]
        CAN["Safety Relevant CAN FD PDUs"]
        TST["DoIP Tester And HSM"]
        BOOT["ECU-SY-BOOT"]
    end
    subgraph SWC["SWC-EN-REGEN-SAFE"]
        E2EV["E2E And SecOC Verifier"]
        DUAL["Dual Torque Channel Check"]
        ZERO["Zero Torque Fail Safe Arbiter"]
        DEM["Dem And Freeze Frame"]
        AUTH["UDS 0x29 Authentication"]
        CFG["Config CRC And OTA Staging"]
    end
    CAN --> E2EV
    E2EV --> DUAL
    DUAL --> ZERO
    ZERO -->|"zero_torque_req"| MCU["ECU-PT-MCU"]
    ZERO -->|"friction_fill_req"| EBCM["ECU-CH-EBCM"]
    E2EV --> DEM
    TST --> AUTH
    AUTH --> CFG
    CFG --> BOOT
    CFG -->|"config_valid"| ZERO
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Supervise safety PDUs and torque channels"] --> B{"E2E CRC counter and SecOC MAC valid?"}
    B -->|"no"| Z["FAIL_SAFE Zero regen torque and friction fill"]
    B -->|"yes"| C{"Dual torque channels agree within calibrated tolerance?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Config CRC and monotonic version valid?"}
    D -->|"no"| Z
    D -->|"yes"| E{"Dem freeze frame and security event captured?"}
    E -->|"no"| F["Log event without blocking safety path"]
    E -->|"yes"| G["Allow blended regen command"]
    F --> G
    Z --> DEM["Latch DTC and driver warning"]
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant CAN as "CAN FD Bus"
    participant SAF as "SWC-EN-REGEN-SAFE"
    participant BL as "SWC-EN-REGEN-BLEND"
    participant TST as "DoIP Tester"
    participant HSM as "ECU-SY-HSM"
    participant DEM as "Dem"
    CAN->>SAF: "regen_torque_req and motor_torque_actual E2E SecOC"
    SAF->>SAF: "Verify CRC counter MAC and dual channel"
    alt "E2E or SecOC fault"
        SAF->>BL: "Zero regen gate"
        SAF->>DEM: "Latch U3011 with freeze frame"
    else "Valid"
        SAF->>BL: "Plausibility gate passed"
    end
    TST->>SAF: "0x2E regen map write request"
    SAF->>HSM: "UDS 0x29 challenge response"
    HSM-->>SAF: "Authentication verified"
    SAF->>SAF: "CRC and monotonic version check"
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "MONITORING Active" as MON
    state "FAULT_PENDING Debounce" as PEN
    state "ZERO_REGEN_SAFE" as ZERO
    state "SERVICE_AUTH 0x29" as AUTH
    state "OTA_STAGED A B" as OTA
    state "SERVICE UDS Session" as SRV
    [*] --> MON
    MON --> PEN : "E2E or plausibility anomaly"
    PEN --> MON : "Anomaly cleared before debounce"
    PEN --> ZERO : "Debounce expired"
    ZERO --> SRV : "Standstill and UDS 0x29 unlocked"
    SRV --> MON : "Fault cleared and service reset"
    ZERO --> MON : "Fault cleared and service reset"
    MON --> AUTH : "0x29 Authentication requested"
    AUTH --> OTA : "Signed A B image staged"
    OTA --> MON : "Rollback or verified slot switch"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `regen_torque_req`, `motor_torque_actual`, `bms_charge_limit`, `stability_slip_limit` | Nm / A / enum | E2E CRC + counter + SecOC MAC | CAN FD safety PDUs |
| Input | `uds_request`, `config_item`, `ota_image` | UDS PDU / CRC struct / signed blob | `0x29` Authentication + HSM signature | Tester / `ECU-SY-BOOT` |
| Output | `zero_torque_gate`, `friction_fill_req` | bool / bool | Independent from BLEND path | `SWC-EN-REGEN-BLEND`, `ECU-CH-EBCM` |
| Output | `regen_fault_event`, `security_event` | uint16 enum + freeze frame | Dem event, no secrets | `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `SafetySupervisorRunnable` | 5 ms *(illustrative)*, highest priority | <= 180 us *(illustrative)* | No blocking HSM or diagnostic call |
| `DemReportRunnable` | 100 ms *(illustrative)*, P3 | <= 150 us *(illustrative)* | Fixed-size freeze-frame buffer |

| Calibration item | Value | Status |
|---|---|---|
| `C_E2E_TIMEOUT_MS` | 50 *(illustrative)* | `REQ-REG-SAF-002` |
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E CRC/counter or SecOC MAC fault | E2E + SecOC verification | Zero regen + friction fill | `U3011` Regen safety PDU fault *(illustrative)*; `0x19` |
| Dual torque channel mismatch | Independent torque comparison | Zero regen + friction fill | `U3012` Torque plausibility fault *(illustrative)*; `0x31` self-test |
| Config CRC / version invalid | CRC32 + monotonic counter | Friction-only braking | `U4011` Variant coding invalid *(illustrative)*; `0x2E` |
| OTA boot signature failure | HSM signature + boot counter | Rollback previous verified slot | `U2101` Boot verification failed *(illustrative)* |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: saturating bounded envelope clamp */
#include <stdint.h>
#include <stdbool.h>

typedef struct {
    uint16_t bms_limit_nm;
    uint16_t thermal_ceiling_nm;
    uint16_t motor_ceiling_nm;
    uint16_t stability_ceiling_nm;
    bool     e2e_valid;
    bool     abs_override;
} RegenEnvelopeType;

/* Safe state: returns 0 Nm whenever supervision is invalid or ABS overrides. */
uint16_t Regen_ClampTorque(const RegenEnvelopeType *env)
{
    uint16_t ceiling = 0U;

    if ((env != NULL) && env->e2e_valid && (!env->abs_override)) {
        ceiling = env->bms_limit_nm;
        if (env->thermal_ceiling_nm < ceiling) {
            ceiling = env->thermal_ceiling_nm;
        }
        if (env->motor_ceiling_nm < ceiling) {
            ceiling = env->motor_ceiling_nm;
        }
        if (env->stability_ceiling_nm < ceiling) {
            ceiling = env->stability_ceiling_nm;
        }
    }
    return ceiling;
}
```

---
