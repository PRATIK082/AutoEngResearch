# SWC-EN-CTH-SAFE

**Parent ECU:** `ECU-EN-CTHERM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ctherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ctherm.md).

### 6.3 `SWC-EN-CTH-SAFE` — Sensor Plausibility, Compressor/PTC Protection and Safe State

**Responsibility:** performs independent plausibility and range checks on cabin/evaporator/coolant/PTC temperature and PTC current, verifies `ptc_i` against commanded `ptc_stage` (stuck-relay detection), checks refrigerant pressure and compressor acknowledgement consistency, drives the dual-inverted software enable and hardwired cut-out request, and enforces safe state within FTTI < 100 ms *(illustrative)*. ASIL-B *(illustrative)*.

```mermaid
stateDiagram-v2
    [*] --> NOMINAL
    state "NOMINAL: all plausibility checks pass" as NOMINAL
    state "SUSPECT: debounce counter running" as SUSPECT
    state "DERATE: duty ceiling reduced" as DERATE
    state "LATCH_OFF: PTC stages disabled cut-out asserted" as LATCH_OFF
    state "SAFE_STATE: PTC off compressor zero cut-out asserted" as SAFE_STATE
    state "RECOVERY_BLOCKED: ignition cycle required" as RECOVERY_BLOCKED
    NOMINAL --> SUSPECT: "single_channel_out_of_range OR current_mismatch"
    SUSPECT --> NOMINAL: "check_recovers_before_debounce"
    SUSPECT --> DERATE: "debounce_threshold_reached"
    DERATE --> NOMINAL: "temperature_and_current_recover"
    DERATE --> SAFE_STATE: "overtemp OR coolant_flow_loss OR stuck_relay"
    NOMINAL --> SAFE_STATE: "hardwired_cutout_feedback_mismatch"
    SAFE_STATE --> LATCH_OFF: "cutout_ack_verified"
    LATCH_OFF --> RECOVERY_BLOCKED: "Dem_event_latched"
    RECOVERY_BLOCKED --> NOMINAL: "ignition_cycle AND fault_cleared AND crc_ok"
```

```mermaid
sequenceDiagram
    participant ADC as "ADC and IoHwAb"
    participant SAFE as "SWC-EN-CTH-SAFE"
    participant PTC as "SWC-EN-CTH-PTC"
    participant EFUSE as "ECU-EN-EFUSE"
    participant HW as "Hardwired PTC cutout"
    participant DEM as "Dem and Dcm"
    ADC->>SAFE: "ptc_i case_t evap_t coolant_t"
    EFUSE->>SAFE: "overcurrent_flag ch_state"
    SAFE->>SAFE: "range rate and stage-current plausibility"
    alt "stuck relay or overtemp or overcurrent"
        SAFE->>PTC: "safe_state_request = TRUE"
        SAFE->>HW: "cutout_assert = TRUE"
        HW-->>SAFE: "cutout_feedback = OPEN"
        SAFE->>EFUSE: "ptc_stage_enable = 0 via dual-inverted enable"
        SAFE->>DEM: "Dem_SetEventStatus FAILED + freeze frame"
    else "nominal"
        SAFE->>PTC: "safety_ceiling = min(TSUP_ceiling thermal_ceiling)"
    end
    DEM-->>DEM: "UDS 0x19 and 0x22 readout on request"
```

| Aspect | Design |
|---|---|
| Inputs | Raw ADC `ptc_i`, `case_t`, `evap_t`, `coolant_t`, `coolant_flow`; `ptc_stage` command feedback; `overcurrent_flag` from `ECU-EN-EFUSE`; cut-out feedback; `ptc_duty_ceiling` from TSUP |
| Outputs | `safety_ceiling`, `safe_state_request`, `cutout_assert`, dual-inverted `ptc_enable_a` / `ptc_enable_b`, `comp_rpm_limit = 0` override, Dem event status |
| Scheduling | 10 ms *(illustrative)* ASIL-B OS task, highest priority in `ZCU-FL` safety partition; bounded loops and static storage |
| Calibration | Temperature range/rate-of-change limits, current-vs-stage tolerance band, debounce counts, coolant-flow minimum *(illustrative)*, recovery key-cycle policy *(assumption)* |
| Failure modes / DTC | PTC overtemperature, PTC overcurrent, stuck relay / welded contactor, sensor open/short/plausibility, refrigerant pressure fault, coolant-flow loss → `DTC-EN-CTH-01..04` *(illustrative)* and `DTC-EN-HEAT-01..04` peer events |
