# ECU-EN-SOLAR Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-solar.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-solar.md).

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The solar ECU software is partitioned into three AUTOSAR CP SWCs on `ZCU-FL`. `SWC-EN-SOL-MPPT` samples PV string voltage/current and computes the bounded duty-cycle perturbation. `SWC-EN-SOL-PROT` owns reverse-blocking supervision, 12 V overcharge cut-off, optional dual-circuit HV-trickle gating and string isolation. `SWC-EN-SOL-DIAG` owns Dem/UDS, `0x29` Authentication boundary, SecOC freshness and authenticated OTA staging.

**Diagram 5 — End-to-end parked trickle, LV SoC ceiling and overvoltage trip** (traces `UC-SOL-001`, `UC-SOL-003`, `UC-SOL-004`):

```mermaid
sequenceDiagram
    participant PV as "Roof PV Strings"
    participant MP as "SWC-EN-SOL-MPPT"
    participant IBS as "ECU-EN-IBS"
    participant PR as "SWC-EN-SOL-PROT"
    participant PWR as "ECU-EN-PWR"
    participant EFUSE as "ECU-EN-EFUSE"
    participant DIA as "Dem"
    PV->>MP: "String voltage and current"
    MP->>PR: "mppt_duty and available_power"
    IBS->>PR: "lv_soc lv_bus_v E2E"
    PWR->>PR: "power_mode and shed_level"
    PR->>PR: "Check charge acceptance and reverse blocking"
    PR->>EFUSE: "PV feed enable within acceptance"
    Note over IBS,PR: "Fault injection: LV bus above overvoltage cut off"
    IBS->>PR: "lv_bus_v above cut off threshold illustrative"
    PR->>EFUSE: "Independent comparator PV cut off and reverse block"
    PR->>DIA: "Latch U3011 with freeze frame"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-SOL-FUN-001`, `REQ-SOL-SAF-001`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "PV_SENSE Irradiance Check" as SENSE
    state "MPPT_TRACKING LV Feed" as MPPT
    state "SHED_LIMITED Power Mode" as SHED
    state "HV_TRICKLE Optional Dual Circuit" as HVF
    state "OVERCHARGE_CUT_OFF Reverse Block" as CUT
    state "FAULT_SAFE Isolated" as FLT
    state "SERVICE UDS Session" as DIAG
    [*] --> SLEEP
    SLEEP --> SENSE : "Irradiance above wake threshold illustrative"
    SENSE --> MPPT : "LV SOC below ceiling and E2E valid"
    MPPT --> SHED : "shed_level raised by ECU-EN-PWR"
    SHED --> MPPT : "Shed level cleared"
    MPPT --> HVF : "Dual circuit option and LV and HV thresholds valid"
    HVF --> MPPT : "HV acceptance closed or LV buffer below threshold"
    MPPT --> CUT : "LV bus reaches overvoltage ceiling"
    HVF --> CUT : "LV or HV overcharge threshold reached"
    SHED --> CUT : "Comparator overvoltage trip"
    CUT --> FLT : "Reverse blocking latched and string isolated"
    MPPT --> FLT : "PV leakage or module hot spot"
    FLT --> DIAG : "PV disconnected and UDS 0x29 unlocked"
    DIAG --> SENSE : "Fault cleared and service reset"
    CUT --> SENSE : "Voltage recovered and cut off reset"
```

### 5.2 SWC-1: `SWC-EN-SOL-MPPT` — PV String Measurement and MPPT Control

**Responsibility:** Samples per-string PV voltage and current, detects irradiance/shading transitions, computes a bounded perturb-and-observe / incremental-conductance duty step and publishes `mppt_duty` and `solar_available_power` to `SWC-EN-SOL-PROT`. Implements `REQ-SOL-FUN-001`, `REQ-SOL-PER-002`, `REQ-SOL-IF-001`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["PV String Front End"]
        VS["String Voltage Sensor"]
        IS["String Current Sensor"]
        PWM["Buck Boost PWM Driver"]
    end
    subgraph SWC["SWC-EN-SOL-MPPT"]
        FILT["PV Measurement Filter"]
        PO["P and O Incremental Conductance MPPT"]
        SHADE["Partial Shade Restart Detector"]
        STEP["Bounded Duty Step Limiter"]
    end
    VS --> FILT
    IS --> FILT
    FILT --> PO
    SHADE --> PO
    PO --> STEP
    STEP -->|"mppt_duty"| PWM
    STEP --> OUT["RTE Port To SWC-EN-SOL-PROT"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Sample PV string voltage and current"] --> B{"Measurements inside hardware range and plausible?"}
    B -->|"no"| Z["FAIL_SAFE Duty zero and request PROT string isolation"]
    B -->|"yes"| C["Compute PV power P equals V times I"]
    C --> D{"Irradiance drop or partial shading detected?"}
    D -->|"yes"| E["Restart MPP scan from bounded duty window"]
    D -->|"no"| F{"Power increased with last perturbation?"}
    F -->|"yes"| G["Keep perturbation direction"]
    F -->|"no"| H["Reverse perturbation direction"]
    E --> I["Apply bounded duty step and slew limit"]
    G --> I
    H --> I
    I --> J["Publish mppt_duty and solar_available_power"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant HW as "PV String ADC"
    participant FILT as "Measurement Filter"
    participant MPPT as "MPPT Controller"
    participant PROT as "SWC-EN-SOL-PROT"
    participant PWM as "Buck Boost PWM"
    HW->>FILT: "v_pv and i_pv"
    FILT->>MPPT: "Filtered PV operating point"
    MPPT->>MPPT: "P and O or incremental conductance step"
    MPPT->>PROT: "solar_available_power"
    PROT-->>MPPT: "charge_acceptance_ceiling"
    MPPT->>PWM: "Bounded mppt_duty"
    alt "ADC implausible or string open"
        FILT->>PROT: "pv_measurement_fault"
        MPPT->>PWM: "Duty zero"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE Dark Or Disabled" as ID
    state "SCAN MPP Sweep" as SC
    state "TRACKING At MPP" as TR
    state "SHADE_RESTART" as SH
    state "LIMITED Charge Acceptance Cap" as LIM
    state "MPPT_FAULT" as ERR
    [*] --> ID
    ID --> SC : "Irradiance above wake threshold illustrative"
    SC --> TR : "MPP located"
    TR --> SH : "Partial shading or irradiance step"
    SH --> SC : "Bounded scan restart"
    TR --> LIM : "LV charge acceptance ceiling reduced"
    LIM --> TR : "Ceiling recovered"
    ID --> ERR : "String open or short plausibility"
    TR --> ERR : "ADC out of range"
    ERR --> ID : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `v_pv`, `i_pv`, `pv_temp` | V / A / degC, 12-bit ADC scaled | Range + open/short plausibility | MCAL ADC / PV string sensors |
| Input | `charge_acceptance_ceiling` | W | Local RTE + range check | `SWC-EN-SOL-PROT` |
| Output | `mppt_duty`, `solar_available_power`, `pv_fault` | per-mille / W / enum | Bounded slew + duty clamp | PWM driver, `SWC-EN-SOL-PROT` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `PvSampleRunnable` | 100 ms *(illustrative)*, P2 | <= 100 us *(illustrative)* | Fixed-point power computation |
| `MpptStepRunnable` | 200 ms *(illustrative)*, P2 | <= 200 us *(illustrative)* | Bounded duty step and scan window |

| Calibration item | Value | Status |
|---|---|---|
| `C_MPPT_PERIOD_MS` | 100–500 *(illustrative)* | D6 baseline line 225 |
| `C_MPPT_DUTY_STEP_MAX` | *(illustrative, converter dynamics dependent)* | OEM PV converter calibration |
| `C_PV_WAKE_IRRADIANCE` | *(illustrative)* | PV panel area dependent |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| PV string open or short circuit | V/I plausibility window | Duty zero, request string isolation | `U1011` PV string fault *(illustrative)*; `0x19`, DID `0xF1F1` *(illustrative)* |
| PV ADC saturation or offset | Redundant range check | Duty zero, latch fault | `U1012` PV measurement plausibility *(illustrative)*; `0x22` DID `0xF1F2` *(illustrative)* |
| MPPT tracking instability | Power oscillation counter | Fall back to constant-voltage track | `U1013` MPPT instability *(illustrative)* |

### 5.3 SWC-2: `SWC-EN-SOL-PROT` — Reverse-Blocking, Overcharge Cut-off and HV-Trickle Gate

**Responsibility:** Independent G2/G4 protection path. Fuses `ECU-EN-IBS` LV SOC/voltage, `ECU-EN-PWR` shed level and optional `ECU-PT-BMS` HV acceptance with PV availability; enforces reverse-blocking, hardware comparator LV overvoltage cut-off, chassis leakage detection and dual-circuit HV-trickle gating. Implements `REQ-SOL-SAF-001..003`, `REQ-SOL-PER-001`, `REQ-SOL-FUN-001..003`, `REQ-SOL-IF-001`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph IN["E2E Protected Supply Inputs"]
        IBS["ECU-EN-IBS lv_soc lv_bus_v"]
        PWR["ECU-EN-PWR shed_level"]
        BMS["ECU-PT-BMS hv_charge_acceptance"]
        MP["SWC-EN-SOL-MPPT available_power"]
    end
    subgraph HW["Protection Hardware"]
        REV["Reverse Blocking Element"]
        CMP["Comparator Overvoltage Cut Off"]
        LEK["PV Chassis Leakage Sense"]
    end
    subgraph SWC["SWC-EN-SOL-PROT"]
        E2E["E2E And SecOC Check"]
        LVACC["LV Charge Acceptance Evaluator"]
        HVG["Dual Circuit HV Gate"]
        CUTOFF["Cut Off And Reverse Block Latch"]
        COREQ["Comparator Consistency Check"]
    end
    IBS --> E2E
    PWR --> E2E
    BMS --> E2E
    MP --> LVACC
    E2E --> LVACC
    E2E --> HVG
    LVACC --> CUTOFF
    HVG --> CUTOFF
    COREQ --> CUTOFF
    CMP --> COREQ
    LEK --> COREQ
    REV --> CUTOFF
    CUTOFF -->|"pv_enable and string_isolate"| EFUSE["ECU-EN-EFUSE And Buck Boost"]
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Evaluate LV charge acceptance and hardware cut off"] --> B{"LV bus voltage below comparator cut off?"}
    B -->|"no"| Z["FAIL_SAFE Hardware PV cut off and reverse blocking latch"]
    B -->|"yes"| C{"E2E valid on lv_soc shed_level and power_mode?"}
    C -->|"no"| Z
    C -->|"yes"| D{"LV battery acceptance and PV leakage clear?"}
    D -->|"no"| Z
    D -->|"yes"| E{"HV trickle option requested?"}
    E -->|"no"| F["Release LV only PV feed"]
    E -->|"yes"| G{"LV buffer above HV transfer threshold and BMS acceptance valid?"}
    G -->|"no"| F
    G -->|"yes"| H["Release gated HV trickle feed"]
    Z --> DEM["Latch DTC with freeze frame"]
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant IBS as "ECU-EN-IBS"
    participant PWR as "ECU-EN-PWR"
    participant PROT as "SWC-EN-SOL-PROT"
    participant CMP as "Comparator Overvoltage"
    participant EFUSE as "ECU-EN-EFUSE"
    participant DIA as "Dem"
    IBS->>PROT: "lv_soc and lv_bus_v E2E"
    PWR->>PROT: "shed_level E2E"
    PROT->>PROT: "Check LV acceptance and reverse blocking"
    PROT->>EFUSE: "PV feed enable"
    Note over CMP,PROT: "Fault injection: 12 V bus overvoltage"
    CMP->>PROT: "Hardware cut off trip"
    PROT->>EFUSE: "String isolate and reverse block latch"
    PROT->>DIA: "Latch U3011 with freeze frame"
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "BLOCKED Reverse Block Active" as BLK
    state "LV_FEED Enabled" as LVF
    state "SHED_LIMITED" as SHD
    state "HV_TRICKLE Gated" as HVF
    state "CUT_OFF Latched" as CUT
    [*] --> BLK
    BLK --> LVF : "LV voltage below cut off and E2E valid"
    LVF --> SHD : "shed_level raised"
    SHD --> LVF : "shed_level cleared"
    LVF --> HVF : "Dual circuit option and both acceptance gates valid"
    HVF --> LVF : "HV acceptance closed"
    BLK --> CUT : "Comparator overvoltage or leakage trip"
    LVF --> CUT : "Overvoltage or E2E loss"
    SHD --> CUT : "Comparator trip or E2E loss"
    HVF --> CUT : "LV or HV charge acceptance violated"
    CUT --> BLK : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `lv_soc`, `lv_bus_v`, `shed_level`, `power_mode`, `hv_charge_acceptance` | % / V / enum / enum / bool | E2E CRC + counter + SecOC on safety frames | `ECU-EN-IBS`, `ECU-EN-PWR`, `ECU-PT-BMS` |
| Input | `mppt_duty`, `solar_available_power`, `comparator_trip`, `leakage_flag` | per-mille / W / bool / bool | Hardware comparator + ADC plausibility | `SWC-EN-SOL-MPPT`, PV protection hardware |
| Output | `pv_enable`, `string_isolate`, `hv_trickle_gate`, `cut_off_state` | bool / discrete / bool / enum | Dual-inverted storage + comparator | `ECU-EN-EFUSE`, buck/boost, optional HV DC-DC |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ProtectionRunnable` | 10 ms *(illustrative)*, highest application priority | <= 150 us *(illustrative)* | No blocking network wait; comparator independent |
| `HvTrickleGateRunnable` | 100 ms *(illustrative)*, P2 | <= 100 us *(illustrative)* | LV-buffer-first state check |

| Calibration item | Value | Status |
|---|---|---|
| `C_LV_CUTOFF_V` | *(illustrative, battery supplier charge ceiling)* | ISO 16750-2 Code A 6–16 V operating range |
| `C_HV_TRICKLE_LV_SOC_MIN_PCT` | > 90 *(sourced demonstrator example, not normative)* | [VIPV HV-feed demonstration](https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516) accessed 2026-12-26 |
| `C_HV_TRICKLE_HV_SOC_MAX_PCT` | < 98 *(sourced demonstrator example, not normative)* | [VIPV HV-feed demonstration](https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516) accessed 2026-12-26 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| LV overvoltage or reverse current | Comparator + reverse-blocking sense | Hardware cut-off and string isolation | `U3011` LV overcharge cut-off *(illustrative)*; `0x19`, DID `0xF1F3` *(illustrative)* |
| PV chassis leakage or hot-spot | Leakage / thermal channel | String isolation via `ECU-EN-EFUSE` | `U3012` PV insulation fault *(illustrative)* |
| `ECU-EN-IBS` E2E loss | CRC/counter/timeout | PV converter inhibit | `U3013` LV supervision lost *(illustrative)*; `0x19` |
| Comparator vs software cut-off mismatch | Dual-inverted storage readback | Permanent inhibit until service reset | `U3014` Cut-off consistency fault *(illustrative)*; `0x31` self-test |

### 5.4 SWC-3: `SWC-EN-SOL-DIAG` — Diagnostics, Security Boundary and OTA Staging

**Responsibility:** Owns Dem event freeze frames, UDS `0x10`/`0x14`/`0x19`/`0x22`/`0x27`/`0x29`/`0x2E`/`0x31`, `0x29` Authentication boundary (distinct from legacy `0x27` SecurityAccess), SecOC freshness monitoring, authenticated config CRC and A/B OTA rollback. Implements `REQ-SOL-DIA-001..002`, `REQ-SOL-SEC-001..002`, `REQ-SOL-CFG-002`, `REQ-SOL-FUN-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph EXT["Diagnostic And Update Boundary"]
        TST["DoIP Tester"]
        HSM["ECU-SY-HSM"]
        BOOT["ECU-SY-BOOT"]
        PWR["ECU-EN-PWR"]
    end
    subgraph SWC["SWC-EN-SOL-DIAG"]
        DCM["Dcm Dispatcher"]
        AUTH["UDS 0x29 Authentication"]
        DEM["Dem And Freeze Frame"]
        CFG["Config CRC And Version"]
        OTA["A B Slot Staging"]
        SEC["SecOC Freshness Monitor"]
        SHED["Shed Policy Adapter"]
    end
    TST --> DCM
    DCM --> AUTH
    AUTH --> HSM
    DCM --> DEM
    DCM --> CFG
    DCM --> OTA
    OTA --> BOOT
    SEC --> DEM
    PWR --> SHED
    SHED --> PROT["SWC-EN-SOL-PROT"]
    CFG --> PROT
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive UDS or shed request"] --> B{"PV strings disconnected and HV contactors open?"}
    B -->|"no"| N["Return NRC 0x22 and inhibit routine"]
    B -->|"yes"| C{"Service requires elevated privilege?"}
    C -->|"no"| D["Allow 0x19 and 0x22 read services"]
    C -->|"yes"| E{"UDS 0x29 Authentication via HSM passed?"}
    E -->|"no"| Z["FAIL_SAFE Deny 0x2E 0x31 and log security event"]
    E -->|"yes"| F{"Config CRC and monotonic version valid?"}
    F -->|"no"| Y["Inhibit PV converter enable and latch U4011"]
    F -->|"yes"| G["Execute calibration write routine or A B OTA staging"]
    Y --> Z
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant PWR as "ECU-EN-PWR"
    participant DG as "SWC-EN-SOL-DIAG"
    participant PR as "SWC-EN-SOL-PROT"
    participant TST as "DoIP Tester"
    participant HSM as "ECU-SY-HSM"
    participant DEM as "Dem"
    PWR->>DG: "shed_level E2E SecOC"
    DG->>PR: "shed_ceiling and enable policy"
    TST->>DG: "0x31 reverse blocking self test"
    DG->>HSM: "UDS 0x29 challenge response"
    HSM-->>DG: "Authentication verified"
    DG->>PR: "Self test request with PV disconnected"
    alt "PV active or 0x29 failed"
        DG->>TST: "NRC 0x22 or 0x34"
        DG->>DEM: "Log security or precondition event"
    end
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "DEFAULT Session" as DEF
    state "EXTENDED Session" as EXT
    state "AUTH_PENDING 0x29" as AP
    state "AUTH_UNLOCKED" as UNL
    state "ROUTINE_ACTIVE" as RUN
    state "OTA_STAGED A B" as OTA
    state "SECURITY_LOCKED" as LCK
    [*] --> DEF
    DEF --> EXT : "0x10 DiagnosticSessionControl"
    EXT --> AP : "Elevated service requested"
    AP --> UNL : "HSM challenge response valid"
    AP --> LCK : "Authentication failed"
    UNL --> RUN : "0x31 routine with PV disconnected"
    UNL --> OTA : "Signed A B image staged"
    RUN --> EXT : "Routine complete"
    OTA --> DEF : "Boot rollback or slot switch"
    LCK --> DEF : "Session timeout and event latched"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `shed_level`, `power_mode`, `uds_request`, `ota_image` | enum / UDS PDU / signed blob | E2E + SecOC + `0x29` + HSM signature | `ECU-EN-PWR`, Tester, `ECU-SY-BOOT` |
| Input | `fault_event`, `secoc_fault` | Dem event + freeze frame | Debounce + counter | `SWC-EN-SOL-MPPT`, `SWC-EN-SOL-PROT` |
| Output | `shed_ceiling`, `config_valid` | W / bool | CRC + monotonic version | `SWC-EN-SOL-PROT` |
| Output | `security_event` | uint16 enum | No secret payload | `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ShedAdapterRunnable` | 100 ms *(illustrative)*, P3 | <= 100 us *(illustrative)* | Bounded shed table |
| `DcmDispatchRunnable` | Event-driven, P3 | <= 1 ms *(illustrative)* | Non-blocking HSM calls |

| Calibration item | Value | Status |
|---|---|---|
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |
| `C_OTA_PRECOND_SOC_PCT` | >= 30 *(illustrative)* | `REQ-EN-SEC-004` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Variant coding CRC / version invalid | CRC32 + monotonic counter | Inhibit PV converter enable | `U4011` Variant coding invalid *(illustrative)*; `0x2E` |
| OTA boot / signature failure | HSM signature + boot counter | Rollback previous verified slot | `U2101` Boot verification failed *(illustrative)* |
| SecOC freshness or replay fault | Counter + MAC verification | Discard command, inhibit PV on repeated loss | `U4012` SecOC authentication failure *(illustrative)* |
| UDS routine requested with PV strings active | String-disconnect and contactor precondition | NRC `0x22`, no routine execution | Diagnostic log entry |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: fail-closed PV overcharge cut-off */
#include <stdint.h>
#include <stdbool.h>

#define SOL_LV_CUTOFF_MV 14600U /* illustrative: calibrate to 12 V battery ceiling */

typedef struct {
    uint16_t lv_bus_mv;
    uint16_t lv_soc_pct;
    bool     ibs_e2e_valid;
    bool     comparator_clear;
    bool     reverse_block_ok;
} SolProtectionType;

/* Returns true only when PV feed is safe; any invalid input blocks the feed. */
bool Sol_AllowPvFeed(const SolProtectionType *p)
{
    bool allow = false;

    if (p != NULL) {
        allow = p->ibs_e2e_valid && p->comparator_clear &&
                p->reverse_block_ok && (p->lv_bus_mv < SOL_LV_CUTOFF_MV);
    }
    return allow; /* fail-closed on NULL, E2E loss, comparator trip or overvoltage */
}
```

---
