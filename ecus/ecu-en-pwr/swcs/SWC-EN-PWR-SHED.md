# SWC-EN-PWR-SHED

**Parent ECU:** `ECU-EN-PWR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pwr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pwr.md).

### 6.2 `SWC-EN-PWR-SHED` — Staged Load Shedding and Critical Mask

**Responsibility:** compute shed stage from IBS startability margin and channel criticality, enforce a hard-coded `PWR-LV-CRITICAL` exclusion mask and dual-inverted stage validity storage. ASIL-B *(illustrative)*.  
**AUTOSAR partition:** AP safety partition publishing `ShedStage` via `ara::com` with MACsec.  
**Interface contract:** reads `BatteryState`, `PowerMode`, `Reservation`, `QuiescentEstimate`; writes `shed_level`, `exclusion_mask_ok`, Dem events.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    SOC["IBS lv_soc and startability_ok"] --> MARG["Startability margin estimator"]
    Q["Measured quiescent current per zone"] --> MARG
    MODE["PowerMode and session reservations"] --> STAGE["Stage selector with hysteresis"]
    MARG --> STAGE
    TBL["Authenticated shed table CRC"] --> STAGE
    MASK["Hard-coded PWR-LV-CRITICAL exclusion mask"] --> ENF["Stage enforcement and dual-inverted validity"]
    STAGE --> ENF
    ENF --> PUB["ara::com ShedStage service"]
    ENF --> DEM["Dem events"]
```

#### 6.2.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Shed evaluation"] --> B{"Table CRC and exclusion mask OK?"}
    B -->|"no"| Z["Hold local zonal defaults and DTC-EN-PWR-05"]
    B -->|"yes"| C{"Startability margin below Stage 3 floor?"}
    C -->|"yes"| S3["Shed Stage 3 comfort channels"]
    C -->|"no"| D{"Rest current above 80 mA threshold?"}
    D -->|"yes"| S4["Shed Stage 4 and request zone LPM"]
    D -->|"no"| S0["Stage 0 release with slow hysteresis"]
    S3 --> ENF["Apply critical exclusion mask and dual-inverted storage"]
    S4 --> ENF
    S0 --> ENF
    ENF --> OUT["Publish E2E and MACsec ShedStage"]
```

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant IBS as "ECU-EN-IBS"
    participant SHED as "SWC-EN-PWR-SHED"
    participant MODE as "SWC-EN-PWR-MODE"
    participant GW as "Zonal Gateway"
    participant EFUSE as "ECU-EN-EFUSE"
    IBS->>SHED: "lv_soc lv_i startability_ok"
    MODE->>SHED: "PowerMode REST and no OTA reservation"
    SHED->>SHED: "Select stage and apply critical exclusion mask"
    SHED->>GW: "SOME/IP ShedStage 3 with MACsec"
    GW->>EFUSE: "CAN FD E2E and SecOC shed_level"
    EFUSE-->>SHED: "Channel ack and measured post-shed current"
    alt "Critical channel requested in shed table"
        SHED->>SHED: "Block release and log DTC-EN-PWR-08"
    else "Mask clean"
        SHED->>IBS: "Updated startability projection"
    end
```

#### 6.2.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `lv_soc`, `lv_i`, `startability_ok`, `quiescent_est_ma`, `power_mode`, `shed_table_crc`.
- **Outputs:** `shed_level`, `exclusion_mask_ok`, `ota_deferred`, Dem events.
- **Scheduling:** 200 ms *(illustrative)* cyclic shed evaluation, immediate downward transition on startability floor breach.
- **Calibration (`MOD-EN-PWR-SHED`):** stage thresholds, hysteresis, channel criticality map, 80 mA standby threshold *(sourced from public IBS service data)*, zone LPM policy.
- **Failure modes / DTC/UDS:** `DTC-EN-PWR-02` (spurious wake), `DTC-EN-PWR-05` (config CRC), `DTC-EN-PWR-08` (critical exclusion mask violation). UDS `0x31` staged-shed self-test *(illustrative)*.
