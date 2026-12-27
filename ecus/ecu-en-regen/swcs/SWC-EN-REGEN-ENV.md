# SWC-EN-REGEN-ENV

**Parent ECU:** `ECU-EN-REGEN`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-regen.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-regen.md).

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
