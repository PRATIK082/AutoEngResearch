# SWC-EN-48VDC-NET

**Parent ECU:** `ECU-EN-48VDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-48vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-48vdc.md).

### 5.3 SWC-2: `SWC-EN-48VDC-NET` — 48 V / 12 V Power-Net Supervisor

**Responsibility:** Supervises both bus voltage/current/state-of-power, computes 48 V state-of-power and 12 V reserve, arbitrates source priority between `ECU-EN-DCDC` (HV-to-12 V), `ECU-EN-48VDC` (48 V <-> 12 V) and `ECU-EN-IBS`, publishes the bounded 48 V power envelope to `ECU-CH-ASUS` / `ECU-CH-ARS` / `ECU-PT-ISG`, and issues selective shedding requests to `ECU-EN-EFUSE`. Implements `REQ-48V-FUN-001..003`, `REQ-48V-PER-003`, `REQ-48V-IF-002`, `REQ-48V-SAF-005`.

**Diagram 10 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph INPUTS["G2 G3 And G4 Inputs"]
        PWR["ECU-EN-PWR Power Mode"]
        IBS["ECU-EN-IBS 12 V SOC"]
        DCDC["ECU-EN-DCDC HV To 12 V State"]
        EFUSE["ECU-EN-EFUSE Channel Status"]
        CHAS["ECU-CH-ASUS And ECU-CH-ARS And ECU-PT-ISG"]
        TSUP["ECU-EN-TSUP Thermal Ceiling"]
    end
    subgraph SWC["SWC-EN-48VDC-NET"]
        EST["48 V State Of Power Estimator"]
        RES["12 V Critical Reserve Guard"]
        SRC["Source Priority Arbiter"]
        ENV["48 V Power Envelope Publisher"]
        SHED["Selective Shedding Arbitrator"]
        MON["Bus Trend And SOTIF Trigger Monitor"]
    end
    PWR -->|"power_mode shed_level E2E"| SRC
    IBS -->|"lv_soc lv_v E2E"| RES
    DCDC -->|"hv12_available_w E2E"| SRC
    EFUSE -->|"efuse_critical_ok channel_i E2E"| SHED
    TSUP -->|"derate_ceiling E2E"| ENV
    CHAS -->|"p48_request_w"| ENV
    EST --> SRC
    RES --> SRC
    SRC -->|"current_limit direction"| CONV["SWC-EN-48VDC-CONV"]
    SRC --> ENV
    ENV -->|"p48_envelope_w E2E"| CHAS
    SRC --> SHED
    SHED -->|"shed_request E2E"| EFUSE
    MON -->|"droop_trigger"| SAFE["SWC-EN-48VDC-SAFE"]
```

**Diagram 11 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Read power mode 12 V SOC 48 V state of power and requests"] --> B{"All E2E and SecOC checks valid?"}
    B -->|"no"| F["Fail safe: zero transfer request and critical rail hold"]
    B -->|"yes"| C{"12 V above critical reserve?"}
    C -->|"no"| G["Inhibit boost, shed non critical channels, request HV to 12 V support"]
    C -->|"yes"| D{"48 V actuator request within bus envelope?"}
    D -->|"no"| E["Clamp p48_envelope_w to state of power limit and flag droop risk"]
    D -->|"yes"| H{"48 V surplus available for regenerative transfer?"}
    E --> I["Publish clamped envelope via E2E"]
    H -->|"yes"| J["Set direction regenerative and bound by IBS acceptance"]
    H -->|"no"| K{"12 V below setpoint?"}
    K -->|"yes"| L["Set direction buck and select DCDC or 48 V source by priority"]
    K -->|"no"| M["Set current reference zero and hold standby"]
    G --> F
    F --> DIA["Report E2E or envelope DTC via SWC-EN-48VDC-DIA"]
```

**Diagram 12 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INIT Awaiting E2E" as INIT
    state "NORMAL Source Arbitration" as NORM
    state "BUCK_REQUEST 48 To 12" as BUCK
    state "BOOST_REQUEST 12 To 48" as BOOST
    state "REGEN_ARBITRATION Surplus" as REGEN
    state "SHEDDING Selective Loads" as SHED
    state "SUPERVISOR_SAFE Critical Hold" as SAFE
    [*] --> INIT
    INIT --> NORM : "All E2E and SecOC channels valid"
    NORM --> BUCK : "12 V below setpoint and source priority selects 48 V"
    NORM --> BOOST : "48 V below restart and 12 V reserve OK"
    NORM --> REGEN : "48 V surplus and IBS acceptance valid"
    BUCK --> SHED : "Source deficit or thermal ceiling reduced"
    BOOST --> SHED : "12 V approaching critical reserve"
    REGEN --> NORM : "Surplus absorbed"
    SHED --> NORM : "Loads shed and margins recovered"
    BUCK --> NORM : "12 V at setpoint"
    BOOST --> NORM : "48 V restarted"
    INIT --> SAFE : "E2E loss or config CRC mismatch"
    NORM --> SAFE : "SOTIF droop trigger or persistent plausibility fault"
    BUCK --> SAFE : "Critical reserve breach"
    BOOST --> SAFE : "Critical reserve breach"
    SHED --> SAFE : "Shed command failed or eFuse critical status lost"
    SAFE --> INIT : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `power_mode`, `shed_level`, `derate_ceiling`, `hv12_available_w` | enum / W | E2E CRC + counter | `ECU-EN-PWR`, `ECU-EN-TSUP`, `ECU-EN-DCDC` |
| Input | `lv_soc`, `lv_v`, `lv_acceptance_a`, `efuse_critical_ok` | % / V / A / bool | E2E CRC + counter | `ECU-EN-IBS`, `ECU-EN-EFUSE` |
| Input | `p48_request_w`, `v48_bus`, `i48_bus` | W / V / A | Bounds check + plausibility | `ECU-CH-ASUS`, `ECU-CH-ARS`, `ECU-PT-ISG`, `SWC-EN-48VDC-CONV` |
| Output | `current_limit`, `direction`, `p48_limit_w` | A / enum / W | Local RTE + range/plausibility guard | `SWC-EN-48VDC-CONV` |
| Output | `p48_envelope_w`, `shed_request`, `droop_trigger` | W / bitmask / bool | E2E CRC + counter + SecOC | 48 V actuator ECUs, `ECU-EN-EFUSE`, `SWC-EN-48VDC-SAFE` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `StateOfPowerRunnable` | 10 ms *(illustrative)*, priority P2 | <= 200 us *(illustrative)* | Bounded fixed-point estimator, no dynamic allocation |
| `EnvelopePublishRunnable` | 5 ms *(illustrative)*, priority P2 | <= 120 us *(illustrative)* | Matches 5 ms sourced chassis control cycle |
| `ShedArbitrationRunnable` | 20 ms *(illustrative)*, priority P3 | <= 250 us *(illustrative)* | Reads double-buffered eFuse status |

| Calibration item | Value | Status |
|---|---|---|
| `C_V48_RESTART_V` | 36 *(illustrative)* | Align with LV 148 48 V bus profile *(assumption)* |
| `C_V12_CRITICAL_RESERVE_V` | 11.0 *(illustrative)* | Above ISO 16750-2 code A 6 V lower limit with reserve |
| `C_P48_ENVELOPE_HYST_W` | 150 *(illustrative)* | Prevent actuator envelope oscillation |
| `C_SOTIF_DROOP_TRIGGER_MS` | 10 *(illustrative)* | ISO 21448:2022 trigger-condition threshold *(assumption)* |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E / SecOC loss on power command | CRC, counter, freshness check | Zero transfer request, critical rail hold | `U3011` Power command E2E loss *(illustrative)*; `0x19` security event |
| 12 V critical reserve breach | Dual ADC + IBS plausibility | Inhibit boost, shed non-critical channels | `U3012` 12 V critical reserve *(illustrative)*; `0x22` DID `0xF1A3` |
| 48 V actuator request exceeds state of power | Min-envelope clamp | Clamp `p48_envelope_w`, notify actuator ECUs | `U3013` 48 V envelope conflict *(illustrative)* |
| SOTIF bus droop without E/E fault | Trend monitor vs `C_SOTIF_DROOP_TRIGGER_MS` | Request minimum-risk actuator derate | `U3014` Power-net droop trigger *(illustrative)* |
