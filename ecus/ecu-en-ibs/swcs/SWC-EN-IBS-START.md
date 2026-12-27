# SWC-EN-IBS-START

**Parent ECU:** `ECU-EN-IBS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ibs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ibs.md).

### 6.3 `SWC-EN-IBS-START` — Startability (SOF) and Quiescent-Drain Alarm

**Responsibility:** derive SOF/startability from SOC, SOH, temperature and internal resistance estimate; detect quiescent drain above the sourced ~80 mA standby threshold with staged escalation; publish `startability_ok` and `quiescent_ma`. ASIL-B *(illustrative)*.  
**AUTOSAR partition:** CP Safety-related Application SWC, 100 ms *(illustrative)* cyclic runnable with immediate alarm on persistent drain.  
**Interface contract:** reads `lv_soc`, `lv_soh`, `lv_i`, `lv_temp`, `learning_active`, `data_valid`; writes `startability_ok`, `quiescent_ma`, `drain_alarm`, Dem events.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    SOC["lv_soc lv_soh lv_temp"] --> SOF["SOF and cranking margin estimator"]
    I["Qualified lv_i in sleep"] --> Q["Quiescent current averaging 80 mA threshold"]
    CFG["Authenticated battery and vehicle load profile"] --> SOF
    CFG --> Q
    SOF --> OK["startability_ok"]
    Q --> ALM["drain_alarm and quiescent_ma"]
    VALID["data_valid"] --> GATE["Conservative validity gate"]
    OK --> GATE
    ALM --> GATE
    GATE --> OUT["LIN 2.0+ TX to ZCU-RR"]
```

#### 6.3.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["100 ms startability runnable"] --> B{"data_valid true and learning recent?"}
    B -->|"no"| CON["Conservative startability_ok false and Dem qualification event"]
    B -->|"yes"| C{"SOC SOH and temperature above startability floor?"}
    C -->|"no"| LOW["startability_ok false and shed request"]
    C -->|"yes"| D{"Averaged parked quiescent above 80 mA threshold?"}
    D -->|"yes"| DRN["drain_alarm and escalate at 80-200 / 200-1000 mA"]
    D -->|"no"| HI["startability_ok true"]
    LOW --> OUT["Publish qualified startability and quiescent_ma"]
    DRN --> OUT
    HI --> OUT
    CON --> OUT
```

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant SOC as "SWC-EN-IBS-SOC"
    participant START as "SWC-EN-IBS-START"
    participant LIN as "LIN 2.0+ Interface"
    participant ZCU as "ZCU-RR Master Gateway"
    participant PWR as "ECU-EN-PWR"
    SOC->>START: "lv_soc lv_soh learning_active"
    START->>START: "Compute SOF and average parked quiescent current"
    alt "Startability low or drain above 80 mA"
        START->>LIN: "startability_ok false drain_alarm true"
        LIN->>ZCU: "LIN response frame"
        ZCU->>PWR: "CAN FD E2E startability_ok false"
        PWR-->>ZCU: "Stage 3 or 4 shed and OTA deferral"
    else "Startability OK"
        START->>LIN: "startability_ok true quiescent_ma"
        LIN->>ZCU: "LIN response frame"
        ZCU->>PWR: "CAN FD E2E BatteryState"
    end
```

#### 6.3.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `lv_soc`, `lv_soh`, `lv_i`, `lv_temp`, `learning_active`, `data_valid`, vehicle load profile.
- **Outputs:** `startability_ok`, `quiescent_ma`, `drain_alarm`, Dem events.
- **Scheduling:** 100 ms *(illustrative)* cyclic; immediate drain alarm on sustained > 80 mA parked current.
- **Calibration (`MOD-EN-IBS-START`):** startability SOC floor, internal-resistance model, quiescent thresholds 80 / 200 / 1000 mA *(sourced)*, dwell debounce *(assumption)*.
- **Failure modes / DTC/UDS:** `DTC-EN-IBS-03` (low-voltage prediction error), `DTC-EN-IBS-04` (LIN timeout), `DTC-EN-IBS-07` (quiescent-drain alarm). UDS `0x22` `startability_ok`, `quiescent_ma`.
