# SWC-EN-OBC-SAFE

**Parent ECU:** `ECU-EN-OBC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-obc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-obc.md).

### 5.4 SWC-3: `SWC-EN-OBC-SAFE` — Isolation, Ground-Fault, HVIL & Thermal Protection

**Responsibility:** Independent G1/G4 safety supervisor. Samples isolation resistance (derived from injected measurement voltage per UN R100 Annex 5A principle), residual/ground-fault current, HVIL loop and module/coolant temperatures; cross-checks all HV-enable predicates; drives independent gate-driver inhibit and asserts hard-wired HV shutdown through `ECU-SY-SAFE` within FTTI < 20 ms *(illustrative)*. Implements `REQ-OBC-SAF-001..003`, `REQ-OBC-PER-001`, `REQ-OBC-ENV-003`, `REQ-OBC-IF-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph SENS["Local Hardware Sensors"]
        ISO_S["Isolation Measurement Circuit"]
        GFC["Ground Fault And Residual Current Sensor"]
        HVIL["HVIL Loop"]
        TEMP["IGBT SiC And Coolant Temp Sensors"]
    end
    subgraph SWC["SWC-EN-OBC-SAFE"]
        FILT["Debounce And Plausibility"]
        R100["UN R100 Isolation Evaluator"]
        THERM["Thermal Derate And Cut-Off"]
        GATE["Multi Party Enable Gate"]
        INHIB["Dual Inverted Inhibit Driver"]
    end
    ISO_S --> FILT
    GFC --> FILT
    HVIL --> FILT
    TEMP --> FILT
    FILT --> R100
    FILT --> THERM
    R100 --> GATE
    THERM --> GATE
    CCM["ECU-EN-CCM CP PP E2E"] --> GATE
    BMS["ECU-PT-BMS Envelope E2E"] --> GATE
    EVCC["SWC-EN-OBC-EVCC Auth Gate"] --> GATE
    GATE --> INHIB
    INHIB -->|"independent hardware inhibit"| HW["SiC Gate Driver"]
    INHIB -->|"hardwired shutdown request"| SYSAFE["ECU-SY-SAFE"]
    GATE -->|"derate_ceiling gate_enable"| PFC["SWC-EN-OBC-PFC"]
    GATE --> DEM["Dem And Dcm Via SWC-EN-OBC-DIA"]
```

**Diagram 16 — Decision flowchart** (SWE.3):

```mermaid
flowchart TD
    A["Sample Isolation And Ground Fault And HVIL And Temp"] --> B{"E2E and ADC plausibility valid?"}
    B -->|"no"| F["Fail Safe Gate Driver Inhibit"]
    B -->|"yes"| C{"Isolation >= 500 ohm/V AC or >= 100 ohm/V DC R100?"}
    C -->|"no"| F
    C -->|"yes"| D{"Ground fault and HVIL within calibrated trip?"}
    D -->|"no"| F
    D -->|"yes"| E{"Coolant and module temp above derate ceiling 65 degC Illustrative?"}
    E -->|"yes"| G["Issue linear derate ceiling to SWC-EN-OBC-PFC"]
    E -->|"no"| H{"CP PP BMS EVCC gates all valid?"}
    G --> H
    H -->|"no"| F
    H -->|"yes"| I["Release dual inverted gate enable and monitor consistency"]
    I --> J{"Dual inverted storage consistent?"}
    J -->|"no"| F
    J -->|"yes"| K["Continue 1 ms monitoring Illustrative"]
    F --> L["Assert hardwired shutdown to ECU-SY-SAFE and latch DTC"]
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SENS as "Isolation GFC HVIL Temp Sensors"
    participant SAFE as "SWC-EN-OBC-SAFE"
    participant GATE as "Gate Driver And ECU-SY-SAFE"
    participant PFC as "SWC-EN-OBC-PFC"
    participant DIA as "SWC-EN-OBC-DIA"
    SENS->>SAFE: "isolation_r i_ground_fault hvil_state obc_temp"
    SAFE->>SAFE: "Debounce and dual-inverted consistency check"
    alt "Isolation below UN R100 limit illustrative"
        SAFE->>GATE: "Hardware inhibit and hardwired HV shutdown within 20 ms illustrative"
        SAFE->>PFC: "gate_enable false and i_ref zero"
        SAFE->>DIA: "Latch isolation DTC and freeze frame"
    else "Thermal ceiling exceeded"
        SAFE->>PFC: "Reduced derate_ceiling_a"
        PFC->>SAFE: "Acknowledge reduced current"
        SAFE->>DIA: "Report thermal derate event"
    else "All gates valid"
        SAFE->>PFC: "gate_enable true and dual-inverted enable"
    end
```

**Diagram 18 — Safety state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "MONITORING Gates Open" as MON
    state "DERATING Thermal Or CP" as DER
    state "TRIP_PENDING Debounce" as PEND
    state "SAFE_STATE Hardware Inhibit" as SAFE
    state "SERVICE_RESET" as RST
    [*] --> MON
    MON --> DER : "Coolant or CP or BMS ceiling reduced"
    DER --> MON : "Ceiling recovered and plausibility OK"
    MON --> PEND : "Isolation GFC HVIL or E2E fault detected"
    DER --> PEND : "Thermal cut-off or precursor latched"
    PEND --> SAFE : "Debounce elapsed within FTTI 20 ms illustrative"
    SAFE --> SAFE : "Hardwired shutdown held and DTC latched"
    SAFE --> RST : "UDS 0x29 unlocked and fault cleared"
    RST --> MON : "Dual inverted self test passed"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `isolation_r_ohm_per_v`, `i_ground_fault_ma`, `hvil_state`, `obc_temp_c`, `coolant_temp_c`, `coolant_flow` | ohm/V / mA / bool / degC / rpm | Debounce + plausibility | Local ADC / `ECU-EN-COOLP` E2E |
| Input | `cp_state`, `pp_state`, `bms_charge_limit_a`, `session_authorisation` | enum / A / bool | E2E CRC + counter + timeout | `ECU-EN-CCM`, `ECU-PT-BMS`, `SWC-EN-OBC-EVCC` |
| Output | `gate_enable`, `gate_enable_inv`, `derate_ceiling_a`, `hw_shutdown_req` | bool pair / A / bool | Dual-inverted storage + comparator | `SWC-EN-OBC-PFC`, gate driver, `ECU-SY-SAFE` |
| Output | `safe_fault_code`, `freeze_frame` | uint16 / struct | Dem latched event | `SWC-EN-OBC-DIA` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `SafetyMonitorRunnable` | 1 ms *(illustrative)*, highest ASIL priority | <= 300 us *(illustrative)* | Independent core / lockstep monitoring |
| `IsolationEvalRunnable` | 10 ms *(illustrative)* | <= 400 us *(illustrative)* | Measurement window bounded; UN R100 500 ohm/V AC / 100 ohm/V DC limit ([UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26) |
| `InhibitCheckRunnable` | 1 ms *(illustrative)* | <= 100 us *(illustrative)* | Runs before PWM release every cycle |

| Calibration item | Value | Status |
|---|---|---|
| `C_ISO_LIMIT_AC_OHM_PER_V` / `C_ISO_LIMIT_DC_OHM_PER_V` | >= 500 / >= 100 ([UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26) | Sourced regulatory floor; OEM trip margin *(assumption)* |
| `C_FTTI_MS` | < 20 *(illustrative)* | `REQ-EN-PER-001`; pending OEM HARA |
| `C_GFC_TRIP_MA` / `C_HVIL_DEBOUNCE_MS` | *(illustrative, OEM-specific)* | Requires electrical-safety validation |
| `C_THERM_DERATE_C` / `C_THERM_CUTOFF_C` | 65 / *(illustrative)* | D6 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Isolation resistance below UN R100 limit | `IsolationEvalRunnable` threshold with debounce | Hardware inhibit + hard-wired HV shutdown + contactor open request | `U3011` Isolation resistance low *(illustrative)*; `0x22` DID `0xF1A3` `isolation_r` *(illustrative)* |
| Ground-fault / residual current trip | GFC sensor + comparator | Independent gate inhibit within FTTI | `U3012` Ground fault detected *(illustrative)*; freeze frame |
| HVIL open or connector unlocked | HVIL loop + `pp_state` / `lock_state` | Inhibit power stage, request `ECU-SY-SAFE` | `U3013` HVIL open during charge *(illustrative)*; `0x19` |
| Dual-inverted enable mismatch or config CRC fault | Consistency check / authenticated config CRC | Permanent inhibit until service reset | `U3014` Safety enable inconsistency *(illustrative)*; `0x31` inhibit self-test *(illustrative)* |
| Overtemperature cut-off | Module and coolant sensors + comparator | Latch-off, request thermal derate across D6 | `U3015` OBC overtemperature *(illustrative)*; `0x19` |
