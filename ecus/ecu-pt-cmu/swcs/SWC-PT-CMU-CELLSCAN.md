# SWC-PT-CMU-CELLSCAN

**Parent ECU:** `ECU-PT-CMU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-cmu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-cmu.md).

### 6.1 `SWC-PT-CMU-CELLSCAN` — Cell Voltage Acquisition and Plausibility

**Responsibility:** command differential ADC scans with configurable averaging up to 256 samples *(sourced device class)*, validate cell-voltage range, cell-to-cell delta and voltage jump plausibility, publish `CMU_CellV[1..N]` with chain CRC. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* AFE driver/SWC. **Contract:** inputs `ADC_CellV_mV[1..14]`, `Cfg_CellLimits`, `Chain_Counter`; outputs `CMU_CellV[1..N]`, `Cmu_CellFaultFlags`, `Cmu_ScanStatus`.

```mermaid
flowchart LR
  ADC["Differential ADC averaging"] --> RANGE["Range and OV UV check"]
  CFG["Signed chemistry limits"] --> RANGE
  RANGE --> DELTA["Cell to cell delta check"]
  DELTA --> JUMP["Temporal jump plausibility"]
  JUMP --> CRC["Chain frame with 8 bit CRC"]
  CRC --> ISO["Isolated transceiver to BMS"]
  RANGE --> FAULT["Hardware fault pin and Dem proxy"]
  DELTA --> FAULT
```

```mermaid
flowchart TD
  RUN["CellScan_Run 10 ms"] --> ADC["ADC conversion and averaging done"]
  ADC -->|no| SAFE["Balancing off and master fault frame"]
  ADC -->|yes| RANGE["All cells within OV UV limits"]
  RANGE -->|no| SAFE
  RANGE -->|yes| JUMP["Voltage jumps below plausibility limit"]
  JUMP -->|no| SAFE
  JUMP -->|yes| PUB["Publish cell vector with CRC and counter"]
  SAFE --> PIN["Assert AFE hardware fault pin"]
```

```mermaid
sequenceDiagram
  participant BMS as "ECU PT BMS master"
  participant SWC as "SWC PT CMU CELLSCAN"
  participant AFE as "AFE ADC and comparator"
  BMS->>SWC: "Authenticated cell scan poll with counter"
  SWC->>AFE: "Configure averaging and start conversion"
  AFE-->>SWC: "Differential cell voltages and comparator flags"
  alt range or jump fault
    AFE->>BMS: "Independent hardware fault pin"
    SWC->>BMS: "Fault frame with balancing off"
  else plausible
    SWC->>BMS: "CMU_CellV vector with 8 bit CRC"
  end
```
