# SWC-EN-V2L-ISLAND

**Parent ECU:** `ECU-EN-V2L`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2l.md).

### 6.3 `SWC-EN-V2L-ISLAND` — Anti-Islanding, Reverse-Power & HV Safety Interlock

**Responsibility:** enforce reverse-power interlock against charging, regional anti-islanding detection, HVIL/isolation boundary and hard-wired safe-state escalation independent of HPC availability. ASIL-D *(illustrative)*.  
**AUTOSAR partition:** CP Safety SWC with direct access to independent safety monitor and hard-wired escalation line.  
**Interface contract:** reads `charge_active`, `adapter_state`, `hvil_ok`, `iso_res_ohm_per_v`, `islanding_flags`, `sync_ok`; writes `export_inhibit`, `escalation_req`, `enable_a`, `enable_b`, Dem events.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    CHG["Charge active and adapter state from CCM"] --> REV["Reverse-power interlock"]
    HV["HVIL and isolation resistance monitor"] --> ISOK["ISO 6469-3 boundary check"]
    ISL["Islanding detectors ROCOF frequency voltage"] --> TRIP["Regional grid-code trip evaluator"]
    SYNC["sync_ok from SWC-EN-V2L-SYNC"] --> TRIP
    REV --> OR["Safety OR tree"]
    ISOK --> OR
    TRIP --> OR
    OR --> DUAL["Dual-inverted export-inhibit storage"]
    DUAL --> HW["Independent monitor and hardwired safe-state line"]
    OR --> DEM["Dem event reporting"]
```

#### 6.3.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Interlock and islanding runnable"] --> B{"Charge active or adapter invalid?"}
    B -->|"yes"| INH["Assert export_inhibit and clear enables A B"]
    B -->|"no"| C{"HVIL closed and isolation >= 100 Ohm/V DC?"}
    C -->|"no"| TRIP["Assert hardwired thermal or electrical trip and HV shutdown"]
    C -->|"yes"| D{"V2G active and islanding or sync criteria failed?"}
    D -->|"yes"| TRIP
    D -->|"no"| E["Release inhibit with dual-inverted validity check"]
    INH --> DEM["Report DTC and freeze frame"]
    TRIP --> DEM
```

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant CCM as "ECU-EN-CCM"
    participant ISL as "SWC-EN-V2L-ISLAND"
    participant MON as "Independent Safety Monitor"
    participant SAFE as "ECU-SY-SAFE"
    participant HVJB as "ECU-PT-HV-JB"
    participant DEM as "Dem"
    CCM->>ISL: "charge_active false and adapter lock valid"
    ISL->>ISL: "Check HVIL and ISO 6469-3 isolation floor"
    alt "Islanding or isolation or interlock fault"
        ISL->>MON: "Clear dual-inverted enables and assert hardwired line"
        MON->>SAFE: "Electrical safe-state request inside FTTI"
        SAFE->>HVJB: "Open HV contactors"
        ISL->>DEM: "Log DTC-EN-V2L-04 or 05 with freeze frame"
    else "All interlocks clear"
        ISL-->>MON: "Export inhibit released"
    end
```

#### 6.3.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `charge_active`, `adapter_state`, `hvil_ok`, `iso_res_ohm_per_v`, `islanding_flags`, `sync_ok`, `enable_a`/`enable_b` feedback.
- **Outputs:** `export_inhibit`, `escalation_req`, Dem events, hard-wired trip status.
- **Scheduling:** 1 ms *(illustrative)* cyclic check with immediate hard-wired path on isolation/HVIL breach.
- **Calibration (`MOD-EN-V2L-ISLAND`):** regional anti-islanding thresholds and trip times *(assumption)*; ISO 6469-3 / UN R100 isolation floor is normative (100 Ohm/V DC, 500 Ohm/V AC).
- **Failure modes / DTC/UDS:** `DTC-EN-V2L-02` (reverse-power interlock violation), `DTC-EN-V2L-04` (anti-islanding trip), `DTC-EN-V2L-05` (isolation/HVIL fault). UDS `0x19` freeze frame, `0x31` islanding self-test.
