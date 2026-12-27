# SWC-EN-IBS-SOC

**Parent ECU:** `ECU-EN-IBS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ibs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ibs.md).

### 6.2 `SWC-EN-IBS-SOC` — SOC/SOH Coulomb Counting and Learning

**Responsibility:** temperature-compensated Coulomb counting, OCV-based SOC/SOH recalibration in the sourced learning window and conservative bounding on data invalidity. ASIL-B *(illustrative)*.  
**AUTOSAR partition:** CP Application SWC with 10 ms *(illustrative)* integration and event-driven learning runnable.  
**Interface contract:** reads `lv_i`, `lv_bus_v`, `lv_temp`, `data_valid`, `battery_profile_crc`; writes `lv_soc`, `lv_soh`, `learning_active`, Dem events.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    I["Qualified lv_i lv_bus_v lv_temp"] --> CC["Temperature-compensated Coulomb counter"]
    CAP["Authenticated capacity and OCV curve"] --> CC
    CC --> WIN["Learning-window detector -500 mA to +50 mA"]
    WIN --> OCV["OCV SOC and SOH recalibrator"]
    OCV --> BOUND["SOC bound and drift limiter"]
    CC --> BOUND
    VALID["data_valid from SWC-EN-IBS-INT"] --> BOUND
    BOUND --> OUT["lv_soc lv_soh learning_active"]
    BOUND --> DEM["Dem SOC drift event"]
```

#### 6.2.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["10 ms SOC runnable"] --> B{"data_valid true?"}
    B -->|"no"| HOLD["Hold last qualified SOC with conservative bounds"]
    B -->|"yes"| C{"Current in -500 mA to +50 mA window and dwell >= 2 h?"}
    C -->|"yes"| D["OCV recalibration of SOC and SOH"]
    C -->|"no"| E["Integrate current into SOC with efficiency model"]
    D --> F{"Recalibration delta above drift threshold?"}
    F -->|"yes"| G["Report SOC drift learning event and bound step"]
    F -->|"no"| I["Publish lv_soc and lv_soh"]
    E --> I
    HOLD --> I
    G --> I
```

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant INT as "SWC-EN-IBS-INT"
    participant SOC as "SWC-EN-IBS-SOC"
    participant START as "SWC-EN-IBS-START"
    participant DEM as "Dem"
    INT->>SOC: "lv_i lv_bus_v lv_temp data_valid"
    alt "Learning window valid"
        SOC->>SOC: "OCV recalibration and SOH update"
        SOC->>DEM: "Report learning completion or drift event"
    else "Normal integration"
        SOC->>SOC: "Coulomb count within SOC bounds"
    end
    SOC->>START: "lv_soc lv_soh and learning_active"
```

#### 6.2.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `lv_i`, `lv_bus_v`, `lv_temp`, `data_valid`, `battery_profile_crc`.
- **Outputs:** `lv_soc`, `lv_soh`, `learning_active`, Dem events.
- **Scheduling:** 10 ms *(illustrative)* integration; OCV recalibration on learning-window completion (2–4 h ICE, up to 2 days BEV *(sourced)*).
- **Calibration (`MOD-EN-IBS-SOC`):** capacity, OCV curve, charge efficiency, drift threshold, SOC bounds — chemistry-specific *(assumption)*, CRC-protected.
- **Failure modes / DTC/UDS:** `DTC-EN-IBS-02` (SOC drift / integrator fault), `DTC-EN-IBS-06` (profile CRC invalid). UDS `0x22` `lv_soc`, `lv_soh`, `0x31` learning reset RID.
