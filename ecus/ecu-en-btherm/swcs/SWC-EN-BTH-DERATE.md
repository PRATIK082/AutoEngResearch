# SWC-EN-BTH-DERATE

**Parent ECU:** `ECU-EN-BTHERM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-btherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-btherm.md).

### 6.3 `SWC-EN-BTH-DERATE` — Thermal Derate Ceiling Publisher

**Responsibility:** compute bounded charge/discharge/export/regen derate ceilings from precursor level, coolant temperature and BMS limits, and publish them with E2E/SecOC to all D6 power consumers. ASIL-D *(illustrative)*.  
**AUTOSAR partition:** CP Safety SWC with sender-receiver and client-server RTE ports.  
**Interface contract:** reads `prec_level`, `cell_t_max`, `coolant_in_t`, `flow_ok`, `bms_power_limit`; writes `derate_ceiling`, `export_inhibit`, `regen_limit_factor`.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    IN["Precursor level cell temp coolant temp flow_ok"] --> MIN["Minimum-of ceilings selector"]
    BMS["BMS power limit via E2E"] --> MIN
    MAP["Authenticated chemistry derate map CRC"] --> MIN
    MIN --> RATE["Downward-fast upward-slow rate limiter"]
    RATE --> ENF["Dual-inverted ceiling validity storage"]
    ENF --> PDU["CAN FD E2EXf and SecOC TX PDUs"]
    PDU --> CONS["BMS OBC V2L and REGEN"]
```

#### 6.3.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Derate runnable"] --> B{"Config CRC valid?"}
    B -->|"no"| Z["Zero-power derate ceiling and inhibit"]
    B -->|"yes"| C{"prec_level 2 or coolant loss?"}
    C -->|"yes"| Z
    C -->|"no"| D{"prec_level 1 or cell temp above derate start?"}
    D -->|"yes"| E["Apply linear map ceiling and downward rate limit"]
    D -->|"no"| F["Recover ceiling with slow upward hysteresis"]
    E --> G["Publish E2E and SecOC protected derate_ceiling"]
    F --> G
    Z --> G
```

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant PREC as "SWC-EN-BTH-PRECURSOR"
    participant DER as "SWC-EN-BTH-DERATE"
    participant RTE as "RTE and E2EXf"
    participant BMS as "ECU-PT-BMS"
    participant V2L as "ECU-EN-V2L"
    PREC->>DER: "prec_level 1 and max cooling flag"
    DER->>DER: "Compute min ceiling from chemistry derate map"
    DER->>RTE: "Write derate_ceiling and export_inhibit"
    RTE->>BMS: "E2E and SecOC CAN FD ceiling"
    RTE->>V2L: "E2E export inhibit and derate ceiling"
    BMS-->>DER: "Acknowledge applied charge and discharge limit"
```

#### 6.3.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `prec_level`, `cell_t_max`, `coolant_in_t`, `flow_ok`, `bms_power_limit`, `derate_map_crc`.
- **Outputs:** `derate_ceiling`, `export_inhibit`, `regen_limit_factor`, Dem events.
- **Scheduling:** 10 ms *(illustrative)* cyclic runnable; downward transitions execute immediately, upward transitions rate-limited.
- **Calibration (`MOD-EN-BTH-DERATE`):** chemistry derate curves, hysteresis, upward recovery slope — *(assumption)* pending cell supplier data.
- **Failure modes / DTC/UDS:** `DTC-EN-BTH-01`, `DTC-EN-BTH-03`, `DTC-EN-BTH-07` (calibration fault). UDS `0x22` `derate_ceiling` *(illustrative)*.
