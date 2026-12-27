# SWC-EN-IBS-INT

**Parent ECU:** `ECU-EN-IBS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ibs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ibs.md).

### 6.1 `SWC-EN-IBS-INT` — Shunt, Voltage and Temperature Acquisition

**Responsibility:** acquire shunt voltage, KL30 terminal voltage and battery temperature with offset/saturation plausibility, scale to physical current using the authenticated shunt value, and qualify `data_valid`. ASIL-B *(illustrative)*.  
**AUTOSAR partition:** CP Sensor SWC with 10 ms *(illustrative)* cyclic runnable and hardware-triggered ADC conversion.  
**Interface contract:** reads raw ADC channels, shunt calibration (68 µΩ *(sourced typical)*) and reference voltage status; writes `lv_i`, `lv_bus_v`, `lv_temp`, `afe_fault`, `data_valid`.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    SH["Shunt ADC and PGA"] --> SCALE["Shunt scaling 68 uOhm and offset trim"]
    KL["KL30 voltage ADC"] --> PL["Dual reference and plausibility check"]
    TMP["Battery temperature sensor"] --> PL
    SCALE --> PL
    CFG["Authenticated shunt calibration CRC"] --> SCALE
    PL --> SAT["Saturation open-shunt and rate-of-change detector"]
    SAT --> QUANT["Qualified lv_i lv_bus_v lv_temp"]
    SAT --> DEM["Dem AFE fault events"]
```

#### 6.1.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["10 ms acquisition runnable"] --> B{"Shunt calibration CRC OK?"}
    B -->|"no"| Z["data_valid false and Dem calibration event"]
    B -->|"yes"| C{"ADC within range and references plausible?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Shunt voltage implies current outside 1500 A peak?"}
    D -->|"yes"| Z
    D -->|"no"| E["Compute scaled lv_i lv_bus_v lv_temp"]
    E --> F{"Open-shunt or rate-of-change plausibility passed?"}
    F -->|"no"| Z
    F -->|"yes"| G["Publish qualified measurements with data_valid true"]
```

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant HW as "AFE Shunt and Temperature"
    participant INT as "SWC-EN-IBS-INT"
    participant SOC as "SWC-EN-IBS-SOC"
    participant DIAG as "SWC-EN-IBS-DIAG"
    HW->>INT: "Raw shunt KL30 and temperature ADC"
    INT->>INT: "Scale and check saturation plausibility"
    alt "Plausible"
        INT->>SOC: "lv_i lv_bus_v lv_temp with data_valid true"
    else "AFE fault or calibration CRC invalid"
        INT->>DIAG: "Report Dem event and set data_valid false"
        INT->>SOC: "Inhibit integration update"
    end
```

#### 6.1.4 I/O, scheduling, calibration and failure modes

- **Inputs:** raw shunt/KL30/temperature ADC, reference voltage monitor, shunt calibration CRC.
- **Outputs:** `lv_i`, `lv_bus_v`, `lv_temp`, `afe_fault`, `data_valid`.
- **Scheduling:** 10 ms *(illustrative)* cyclic runnable, WCET <= 500 us *(illustrative)*.
- **Calibration (`MOD-EN-IBS-INT`):** shunt nominal 68 µΩ *(sourced typical)*, offset trim, saturation bounds, peak-current limit 1500 A *(sourced)*, plausibility slope — CRC-protected per `REQ-EN-IBS-CFG-002`.
- **Failure modes / DTC/UDS:** `DTC-EN-IBS-01` (shunt fault / saturation), `DTC-EN-IBS-02` (SOC drift / integrator fault), `DTC-EN-IBS-06` (profile CRC invalid). UDS `0x19` freeze frame, `0x31` shunt-offset self-test *(illustrative)*.
