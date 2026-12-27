# SWC-EN-EFUSE-LIM

**Parent ECU:** `ECU-EN-EFUSE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-efuse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-efuse.md).

### 6.2 `SWC-EN-EFUSE-LIM` — I2t Curve, Capacitive Inrush and Selective Coordination

**Responsibility:** selects the calibrated I2t nominal current and shutoff energy per channel, runs capacitive-load charging mode, and enforces upstream/downstream discrimination against `ECU-EN-DCDC`. AUTOSAR CP ASIL-B *(illustrative)*. **Interface contract:** `Curve_Config` from NvM (CRC-checked), `Inrush_Mode` and `Limit_Setpoint` to `SWC-EN-EFUSE-CH`, `Coord_Status` to `SWC-EN-EFUSE-COORD`.

```mermaid
flowchart TD
    CFG["NvM curve set and wire class"] --> CRC{"Curve CRC and version valid"}
    CRC -->|"no"| SAFE["Conservative default curve and config DTC"]
    CRC -->|"yes"| LOAD{"Load type capacitive or resistive"}
    LOAD -->|"capacitive"| INR["Constant-current or slew-rate charging profile"]
    LOAD -->|"resistive"| NORM["Nominal I2t curve"]
    INR --> DISC{"Downstream discrimination window OK"}
    NORM --> DISC
    DISC -->|"no"| SAFE
    DISC -->|"yes"| OUT["Publish Limit_Setpoint and Inrush_Mode"]
```

```mermaid
flowchart TD
    REQ["Limit selection request"] --> V{"Variant and zone_id match"}
    V -->|"no"| DEF["Safe default curve and latch policy"]
    V -->|"yes"| W{"Wire gauge class valid"}
    W -->|"no"| DEF
    W -->|"yes"| T{"Thermal derate active"}
    T -->|"yes"| RED["Reduce nominal current by calibrated factor"]
    T -->|"no"| NOM["Use nominal curve"]
    RED --> OUT["Bounded setpoint to SWC-EN-EFUSE-CH"]
    NOM --> OUT
    DEF --> OUT
```

```mermaid
sequenceDiagram
    participant NVM as "NvM"
    participant LIM as "SWC-EN-EFUSE-LIM"
    participant CH as "SWC-EN-EFUSE-CH"
    participant DCDC as "ECU-EN-DCDC"
    NVM->>LIM: "curve_set and curve_crc"
    DCDC->>LIM: "upstream_trip_time and lv_bus_v"
    LIM->>LIM: "Verify CRC and discrimination margin"
    alt "margin insufficient"
        LIM->>CH: "Conservative default curve"
    else "margin sufficient"
        LIM->>CH: "curve_id and capacitive_charge_profile"
    end
```
