# SWC-PT-CMU-THERM

**Parent ECU:** `ECU-PT-CMU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-cmu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-cmu.md).

### 6.2 `SWC-PT-CMU-THERM` — Cell/NTC Temperature Scan and Thermal Runaway Flags

**Responsibility:** acquire NTC temperatures through AFE GPIO inputs, check warn/interrupt/trip hierarchy (>60 deg C warn, >65 deg C current interrupt, >70 deg C independent hardware contactor open *(sourced [S-43])*), flag thermal runaway precursors and inhibit balancing above balancing window. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC plus AFE comparator. **Contract:** inputs `NTC_ADC[1..7]`, `Cfg_ThermalLimits`, `CellV_Valid_b`; outputs `CMU_CellTemp[1..M]`, `Cmu_ThermalWarn_b`, `Cmu_ThermalTrip_b`, `Cmu_BalInhibit_b`.

```mermaid
flowchart LR
  NTC["NTC GPIO inputs"] --> CONV["Resistance to deg C conversion"]
  CONV --> LIMIT["Warn interrupt trip comparison"]
  LIMIT --> PRE["Thermal runaway precursor flag"]
  PRE --> CRC["Chain frame to BMS"]
  LIMIT --> PIN["AFE hardware trip path"]
  LIMIT --> BAL["Balancing inhibit"]
```

```mermaid
flowchart TD
  RUN["CellTherm_Run 10 ms"] --> VALID["NTC inputs plausible"]
  VALID -->|no| SAFE["Thermal trip flag and balancing off"]
  VALID -->|yes| WARN["Temperature above warn threshold"]
  WARN -->|yes| INT["Temperature above interrupt threshold"]
  WARN -->|no| OK["Publish temperatures and allow balancing"]
  INT -->|yes| SAFE
  INT -->|no| DER["Warn flag and balancing inhibited"]
  SAFE --> PIN["Hardware fault pin independent of software"]
```

```mermaid
sequenceDiagram
  participant NTC as "Cell and module NTC sensors"
  participant SWC as "SWC PT CMU THERM"
  participant BMS as "ECU PT BMS master"
  participant HW as "AFE hardware fault pin"
  NTC->>SWC: "Resistance samples via AFE GPIO"
  SWC->>SWC: "Convert to deg C and compare 60 65 70 hierarchy"
  alt interrupt or trip threshold
    HW->>BMS: "Independent hardware fault pin"
    SWC->>BMS: "Thermal trip flag and balancing inhibit"
  else warn only
    SWC->>BMS: "Warn flag and derate request"
  end
```
