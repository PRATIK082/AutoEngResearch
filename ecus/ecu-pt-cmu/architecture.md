# ECU-PT-CMU Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-cmu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-cmu.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
  CELL["Battery cell stack and NTC sensors"] --> AFE["AFE cell monitor slave 1..n"]
  AFE --> CHAIN["Isolated differential daisy chain 2 Mbps 8 bit CRC"]
  CHAIN --> BMS["ECU PT BMS master"]
  AFE --> PIN["Hardware OV UV OT fault pin"]
  PIN --> BMS
  PIN --> HJB["ECU PT HV JB independent contactor path"]
  BMS --> VCU["ECU PT VCU power limits"]
  BMS --> TMS["ECU PT TMS thermal"]
  BMS --> DEM["Dem and DCM UDS DoIP proxy"]
  DEM --> TEST["Authorised workshop tester"]
```

```mermaid
flowchart LR
  subgraph APP["AFE and AUTOSAR CP R24-11 Slave Application Layer"]
    SCAN["SWC PT CMU CELLSCAN ASIL D"]
    THERM["SWC PT CMU THERM ASIL D"]
    BAL["SWC PT CMU BAL QM B"]
    CHK["SWC PT CMU CHAIN ASIL D"]
  end
  subgraph RTE["Chain Framing and Safety Boundary"]
    CRC["8 bit chain CRC and counter"]
    AUTH["Authenticated master poll gate"]
  end
  subgraph BSW["AFE Driver and Hardware"]
    ADC["Differential ADC and averaging"]
    CMP["Independent OV UV OT comparator and fault pin"]
    BLEED["Balancing FETs and timer"]
    ISO["Isolated daisy chain transceiver"]
  end
  ADC --> SCAN
  ADC --> THERM
  SCAN --> CRC
  THERM --> CRC
  CRC --> AUTH
  AUTH --> ISO
  SCAN --> BAL
  THERM --> BAL
  BAL --> BLEED
  CMP --> PINH["Hardware fault pin to BMS and HV JB"]
  CHK --> CRC
  CHK --> CMP
```

```mermaid
stateDiagram-v2
  [*] --> SLEEP
  SLEEP --> INIT : master_wake_or_hw_fault_pin
  INIT --> SAFE_FAULT : loopback_or_signature_or_slave_count_fail
  INIT --> SCAN_ACTIVE : addressed_crc_and_counter_ok
  SCAN_ACTIVE --> BALANCING : delta_above_threshold_and_temp_ok
  SCAN_ACTIVE --> FAULT_REPORT : cell_ov_uv_ot_or_sense_fault
  BALANCING --> SCAN_ACTIVE : delta_below_threshold_or_timer_done
  BALANCING --> FAULT_REPORT : chain_crc_fail_or_temp_fault
  FAULT_REPORT --> SAFE_FAULT : balancing_off_and_fault_pin_asserted
  SAFE_FAULT --> INIT : master_service_reset_and_loopback_ok
  SAFE_FAULT --> [*]
```

**Trace:** `REQ-PT-CMU-SAF-001`..`004`, `REQ-PT-CMU-IF-001`, `UC-CMU-01`..`UC-CMU-07`.

---
