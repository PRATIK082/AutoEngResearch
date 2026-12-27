# ECU-EN-EFUSE Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-efuse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-efuse.md).

## 5. Software Architecture and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph APP["ASIL-B Protection Partition and QM Load Partition"]
        CH["SWC-EN-EFUSE-CH: channel state and I2t accumulator"]
        LIM["SWC-EN-EFUSE-LIM: curve inrush and coordination"]
        COORD["SWC-EN-EFUSE-COORD: shed arbitration"]
        DIAG["SWC-EN-EFUSE-DIAG: Dem UDS config and auth"]
    end
    subgraph RTE["AUTOSAR RTE and VFB"]
        PORTS["Sender Receiver and Client Server ports"]
        E2ET["E2E Transformer"]
    end
    subgraph BSW["AUTOSAR CP Basic Software"]
        COM["COM and CAN FD stack"]
        SECOC["SecOC"]
        DEM["Dem and FiM"]
        DCM["Dcm and UDS"]
        OS["AUTOSAR OS tasks and OS-Applications"]
        SPI["SPI Driver and eFuse Device Driver"]
        NVM["NvM and curve CRC"]
    end
    COORD --> PORTS
    DIAG --> PORTS
    CH --> PORTS
    LIM --> PORTS
    PORTS --> E2ET
    E2ET --> COM
    COM --> SECOC
    CH --> SPI
    CH --> DEM
    DIAG --> DCM
    DCM --> DEM
    DIAG --> NVM
    LIM --> NVM
    OS --> CH
    OS --> LIM
    OS --> COORD
    OS --> DIAG
```

```mermaid
flowchart TD
    START["Evaluate channel command and shed bitmap"] --> CRC{"Config curve CRC and E2E valid"}
    CRC -->|"no"| SAFE["Safe state: latch affected channels OFF and apply safe default"]
    CRC -->|"yes"| SPIOK{"SPI readback and switch health OK"}
    SPIOK -->|"no"| SAFE
    SPIOK -->|"yes"| CMD{"Channel commanded ON"}
    CMD -->|"no"| OFF["OFF: verify zero current and detect stuck-on"]
    CMD -->|"yes"| CAP{"Capacitive load inrush pending"}
    CAP -->|"yes"| CHARGE["Constant-current slew charging and I2t freeze"]
    CAP -->|"no"| I2T{"I2t energy below curve threshold"}
    CHARGE --> I2T
    I2T -->|"no"| TRIP["Hardware trip: latch OFF and report Dem freeze frame"]
    I2T -->|"yes"| STUCK{"Off-commanded current anomaly"}
    STUCK -->|"yes"| TRIP
    STUCK -->|"no"| ON["ON: publish ch_state and current telemetry"]
    OFF -->|"current present"| TRIP
    TRIP --> SAFE
```

```mermaid
sequenceDiagram
    participant PWR as "ECU-EN-PWR"
    participant COORD as "SWC-EN-EFUSE-COORD"
    participant LIM as "SWC-EN-EFUSE-LIM"
    participant CH as "SWC-EN-EFUSE-CH"
    participant SW as "eFuse switch array"
    participant IBS as "ECU-EN-IBS"
    IBS->>PWR: "lv_soc and startability_ok"
    PWR->>COORD: "shed_req and power_mode E2E protected"
    COORD->>COORD: "validate E2E and select local shed table on loss"
    COORD->>LIM: "channel_on_mask and shed_group"
    LIM->>CH: "curve_id capacitive_mode and current_limit"
    CH->>SW: "SPI ON command with CRC and sequence counter"
    SW-->>CH: "i_out v_out temp and fault bits"
    alt "I2t threshold exceeded or short fault"
        CH->>SW: "SPI latch-off command"
        CH->>COORD: "trip_flag and ch_id"
        COORD->>PWR: "channel_fault_status"
    else "inrush within curve"
        CH->>COORD: "ch_state = ON"
    end
```

```mermaid
stateDiagram-v2
    [*] --> OFF
    state "OFF: channel disabled" as OFF
    state "INIT: curve CRC and zone identity check" as INIT
    state "CHARGE: capacitive inrush limiting" as CHARGE
    state "ON: protected feed energized" as ON
    state "IDLE: low-power idle output ON" as IDLE
    state "SHED: staged load shed" as SHED
    state "TRIP_LATCH: I2t or short latch-off" as TRIP_LATCH
    state "SAFE_STATE: safe enable deasserted" as SAFE_STATE
    OFF --> INIT: "wakeup AND supply in range"
    INIT --> SAFE_STATE: "curve_crc_invalid OR zone_id_mismatch"
    INIT --> OFF: "command_off"
    INIT --> CHARGE: "command_on AND capacitive_load"
    INIT --> ON: "command_on AND resistive_load"
    CHARGE --> ON: "inrush_complete AND I2t_below_limit"
    CHARGE --> TRIP_LATCH: "I2t_energy_exceeded"
    ON --> IDLE: "parked AND idle_eligible"
    IDLE --> ON: "wake_event OR load_current_above_threshold"
    ON --> SHED: "shed_group_matched"
    SHED --> OFF: "output_disabled"
    ON --> TRIP_LATCH: "overcurrent OR short OR thermal_shutdown"
    OFF --> TRIP_LATCH: "stuck_on_current_detected"
    TRIP_LATCH --> SAFE_STATE: "safety_relevant_feed"
    TRIP_LATCH --> INIT: "diagnostic_clear AND key_cycle AND auth_passed"
    SAFE_STATE --> INIT: "ignition_cycle AND fault_cleared"
    SAFE_STATE --> OFF: "IG_OFF"
```

---
