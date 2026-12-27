# SWC-EN-DCDC-PROT

**Parent ECU:** `ECU-EN-DCDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-dcdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-dcdc.md).

### 6.3 `SWC-EN-DCDC-PROT` — Power-Mode, Limp-Home & Gate Protection

**Responsibility:** translate vehicle power-mode, thermal ceilings and shed levels into converter operating ceilings; enforce limp-home and staged load shedding; command fast latch-off on short circuit or stuck gate. ASIL-B / ASIL-D *(illustrative)*.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    PWR["SOME/IP PowerMode via ZCU gateway"] --> SIG["Signal to service translation and E2E"]
    TSUP["ThermalCeiling advisory"] --> SIG
    IBS["ECU-EN-IBS lv_soc and startability"] --> SIG
    SIG --> ARB["Power-mode and ceiling arbiter"]
    FLT["LIM thermal derate and REG limp flag"] --> ARB
    ARB --> MODE["Mode table OFF STBY ACTIVE LIMP"]
    MODE --> CEIL["Output voltage and current ceiling"]
    CEIL --> REG["SWC-EN-DCDC-REG"]
    MODE --> SHED["Staged shed request to EFUSE"]
    DESAT["Hardware desat and short circuit"] --> LATCH["Fast latch-off"]
    LATCH --> GATE["Hardware gate driver"]
    LATCH --> MODE
```

#### 6.3.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Power-mode cycle"] --> B{"E2E and SecOC on mode inputs valid?"}
    B -->|"no"| HOLD["Hold last safe ceiling and Dem PREFAILED"]
    B -->|"yes"| C{"Startability margin below threshold?"}
    C -->|"yes"| SHED["Request staged shed level and enter LIMP"]
    C -->|"no"| D{"Thermal derate flag set?"}
    D -->|"yes"| SHED
    D -->|"no"| E{"Mode OFF or HV absent?"}
    E -->|"yes"| STBY["Standby gate off battery feeds critical rail"]
    E -->|"no"| ACT["ACTIVE with nominal ceilings"]
    SHED --> F{"Desat or short circuit latch?"}
    ACT --> F
    F -->|"yes"| LATCH["Hardware latch-off and DTC-EN-DCDC-05 or 10"]
    F -->|"no"| OUT["Issue ceilings to REG and shed to EFUSE"]
    HOLD --> OUT
```

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant PWR as "ECU-EN-PWR"
    participant TSUP as "ECU-EN-TSUP"
    participant PROT as "SWC-EN-DCDC-PROT"
    participant REG as "SWC-EN-DCDC-REG"
    participant EFUSE as "ECU-EN-EFUSE"
    participant DEM as "Dem and Dcm"
    PWR->>PROT: "power_mode and shed_level E2E"
    TSUP->>PROT: "ThermalCeiling advisory E2E"
    PROT->>PROT: "Bound advisories to local calibrated envelope"
    alt "Startability or thermal limit"
        PROT->>REG: "Reduced voltage current ceiling"
        PROT->>EFUSE: "Shed non-critical channels in stages"
        PROT->>DEM: "DTC-EN-DCDC-11 limp-home active"
    else "Normal active"
        PROT->>REG: "Nominal ceilings"
    end
    Note over PROT,EFUSE: "Fault injection: hardware desat trip"
    PROT->>REG: "Immediate latch-off inhibit"
    REG->>DEM: "DTC-EN-DCDC-05 or DTC-EN-DCDC-10"
```

#### 6.3.4 State machine (SWE.3)

```mermaid
stateDiagram-v2
    state "OFF Gate Latched" as OFF
    state "STANDBY Battery Only" as STBY
    state "ACTIVE Nominal" as ACT
    state "LIMP_HOME Derated" as LIMP
    state "SHED_COORDINATION" as SHED
    state "LATCHOFF Fault" as LATCH
    [*] --> OFF
    OFF --> STBY : "Wake reason valid"
    STBY --> ACT : "HV available and enable envelope granted"
    ACT --> SHED : "Startability margin or thermal ceiling exceeded"
    SHED --> LIMP : "Shed command acknowledged and ceilings reduced"
    LIMP --> ACT : "Margin recovered and E2E valid"
    ACT --> STBY : "IG_OFF or HV removed"
    ACT --> LATCH : "Hardware desat or short circuit"
    LIMP --> LATCH : "Overtemperature trip"
    LATCH --> STBY : "Fault cleared and service reset"
```

#### 6.3.5 I/O, scheduling, calibration and failure modes

- **Inputs:** SOME/IP `PowerMode`, `ThermalCeiling`, CAN FD `shed_level`, `lv_soc`/`startability_ok`, `thermal_derate_flag`, hardware desat/short-circuit status.
- **Outputs:** `lv_target_v`, `i_ceiling_a`, `shed_request`, `dcdc_mode`, `limp_home_active`, hardware latch-off command.
- **Scheduling:** 10 ms *(illustrative)* policy cycle; hardware desat latch-off is asynchronous and independent of software scheduling.
- **Calibration:** staged shed levels 0–3 *(illustrative)*, startability margin threshold *(illustrative)*, advisory bounding limits, limp-home voltage/current ceilings *(illustrative)*, derate hysteresis.
- **Failure modes / DTC/UDS:** `DTC-EN-DCDC-11` (limp-home / staged shedding active), `DTC-EN-DCDC-05` (short-circuit latch-off), `DTC-EN-DCDC-10` (desat/stuck gate), `DTC-EN-DCDC-08` (E2E/SecOC or CAN timeout). UDS `0x22` DID `dcdc_mode`, `0x31` RID gate-driver self-test *(illustrative)*.
