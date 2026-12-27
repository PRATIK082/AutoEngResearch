# SWC-EN-DCDC-LIM

**Parent ECU:** `ECU-EN-DCDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-dcdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-dcdc.md).

### 6.2 `SWC-EN-DCDC-LIM` — HV/LV Isolation & Protection Envelope

**Responsibility:** supervision of HV/LV isolation resistance, HVIL, HV DC window, LV/ADC plausibility and thermal ceiling; issues the authoritative local gate-inhibit mask. ASIL-D *(illustrative)*.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    ISOFE["Isolation sense and leakage current monitor"] --> RES["Ohm per V calculation"]
    HVIL["HVIL and HV DC sense"] --> HVCHK["HV window and contactor state check"]
    TEMP["Coolant and junction temp sense"] --> THCHK["Thermal ceiling and rate check"]
    ADC2["Dual ADC LV sense"] --> PLAUS["Cross-channel plausibility"]
    CFG["Variant HV class config"] --> RES
    CFG --> HVCHK
    RES --> VOTE["Safety envelope voter"]
    HVCHK --> VOTE
    THCHK --> VOTE
    PLAUS --> VOTE
    VOTE --> MASK["Inhibit mask to REG and PROT"]
    VOTE --> HWTRIP["Hardware gate-off and SAFE request"]
    VOTE --> DEMR["Dem event reporting"]
```

#### 6.2.2 Decision flowchart (SWE.3)

Isolation threshold is the [UN R100](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) DC minimum of 100 Ohm/V of working voltage (accessed 2026-12-26); debounce is 3 cycles *(illustrative)*.

```mermaid
flowchart TD
    A["Envelope cycle"] --> B{"Config CRC and HV class valid?"}
    B -->|"no"| INH["Assert inhibit and gate-off"]
    B -->|"yes"| C{"Isolation resistance >= 100 Ohm/V DC?"}
    C -->|"no"| INH
    C -->|"yes"| D{"HVIL closed and HV DC inside class window?"}
    D -->|"no"| INH
    D -->|"yes"| E{"Dual LV ADC readings within plausibility delta?"}
    E -->|"no"| INH
    E -->|"yes"| F{"Junction and coolant below derate ceiling?"}
    F -->|"no"| DER["Set thermal derate flag to PROT"]
    F -->|"yes"| OK["Grant enable envelope"]
    INH --> DTC["Latch corresponding DTC and freeze frame"]
    DER --> DTC
```

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant SENS as "HV LV and Isolation Sensors"
    participant LIM as "SWC-EN-DCDC-LIM"
    participant REG as "SWC-EN-DCDC-REG"
    participant PROT as "SWC-EN-DCDC-PROT"
    participant SAFE as "ECU-SY-SAFE"
    participant DEM as "Dem and Dcm"
    SENS->>LIM: "HV DC HVIL isolation resistance and dual LV ADC"
    LIM->>LIM: "Compute Ohm per V and plausibility vote"
    alt "Isolation below UN R100 floor or HVIL open"
        LIM->>REG: "Inhibit mask all"
        LIM->>SAFE: "Hardware gate-off and hardwired HV trip"
        LIM->>DEM: "DTC-EN-DCDC-03 or DTC-EN-DCDC-04"
    else "Thermal margin exceeded"
        LIM->>PROT: "Thermal derate flag and temperature raw"
        PROT->>REG: "Reduced current and voltage ceiling"
        LIM->>DEM: "DTC-EN-DCDC-06 PREFAILED"
    else "All envelope checks pass"
        LIM->>REG: "Enable envelope granted"
    end
```

#### 6.2.4 I/O, scheduling, calibration and failure modes

- **Inputs:** HV DC voltage, HVIL state, isolation leakage measurement, dual LV voltage ADC, coolant/junction temperature, variant HV class config.
- **Outputs:** `inhibit_mask`, `thermal_derate_flag`, `iso_res_ohm_per_v`, hardware trip line, `SAFE` hard-wired request, Dem events.
- **Scheduling:** 5 ms *(illustrative)* envelope cycle with an asynchronous < 20 ms *(illustrative)* hardware comparator path independent of the CPU; voter executes before every gate-enable update.
- **Calibration:** isolation trip threshold >= 100 Ohm/V DC per [UN R100 05 series](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) accessed 2026-12-26; ADC plausibility delta *(illustrative)*; thermal derate start 65 C and hard cut-off 95 C *(assumption)*; debounce 3 cycles *(illustrative)*.
- **Failure modes / DTC/UDS:** `DTC-EN-DCDC-03` (isolation below limit), `DTC-EN-DCDC-04` (HV out of range / HVIL open), `DTC-EN-DCDC-06` (overtemperature/coolant loss), `DTC-EN-DCDC-09` (config CRC). UDS `0x22` DID `iso_res_ohm_per_v`; `0x31` RID isolation self-test *(illustrative)*.
