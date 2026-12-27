# SWC-NW-T1S-PODL

**Parent ECU:** `ECU-NW-10T1S`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-10t1s.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-10t1s.md).

### 6.2 `SWC-NW-T1S-PODL` — PoDL PSE Budget, Class Arbitration & eFuse Isolation

**ASIL:** ASIL-B *(supporting, illustrative)* · **Partition:** AUTOSAR CP R24-11 on `ZCU-*` bridge partition · **Function:** PoDL PSE class arbitration, inrush sequencing, cable/wire-gauge thermal derate and per-node eFuse current/thermal supervision for the shared 10BASE-T1S pair.

#### Block architecture

```mermaid
flowchart LR
    CLASS["Signed PoDL class map"] --> BUDGET["PSE power budget calculator"]
    THERM["Cable and ambient thermal model"] --> BUDGET
    BUDGET --> INRUSH["Inrush scheduler"]
    INRUSH --> PSE["PoDL PSE output stage"]
    PSE --> ADC["Per node current and voltage ADC"]
    ADC --> TRIP["eFuse overcurrent comparator"]
    TRIP -->|"trip"| ISOLATE["Branch eFuse open"]
    TRIP -->|"normal"| RAIL["Rail status to PLCA and DIAG"]
    ISOLATE --> DIAG["T1S_PODL_OVCURRENT DFC"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["PodlGuard_Run 10 ms"] --> MAP["Signed class map CRC valid"]
    MAP -->|no| SAFE["Inhibit PoDL energisation and log T1S_CONFIG_CRC"]
    MAP -->|yes| BUD["Sum requested class power within thermal derate"]
    BUD -->|over| SHED["Deny start of non safety branch and recompute"]
    BUD -->|within| SEQ["Stagger inrush per branch"]
    SEQ --> CUR["Branch current and temperature within signed window"]
    CUR -->|no| TRIP["Open branch eFuse and report T1S_PODL_OVCURRENT"]
    CUR -->|yes| OK["Publish rail status and thermal margin"]
    SHED --> BUD
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PODL as "SWC NW T1S PODL"
    participant PSE as "PoDL PSE hardware"
    participant EF as "Per node eFuse array"
    participant N1 as "Rim PD node 1"
    participant DIAG as "SWC NW T1S DIAG"
    PODL->>PSE: "Apply signed class map and staggered inrush"
    PSE->>N1: "PoDL power over single pair"
    PSE->>EF: "Sample branch current and temperature"
    alt Branch overcurrent or thermal limit exceeded
        EF->>PSE: "Hardware trip branch only"
        PSE->>PODL: "Branch fault status"
        PODL->>DIAG: "T1S_PODL_OVCURRENT with branch ID"
    else Supply nominal
        EF->>PODL: "Current and voltage within window"
        PODL->>DIAG: "Rail health and thermal margin update"
    end
```

#### State / timing view (per-branch PoDL power)

```mermaid
stateDiagram-v2
    [*] --> PSE_OFF
    PSE_OFF --> INRUSH_STAGGER : map_crc_ok
    PSE_OFF --> CONFIG_FAULT : map_crc_fail
    INRUSH_STAGGER --> PSE_ON : branch_current_nominal
    INRUSH_STAGGER --> BRANCH_TRIP : overcurrent
    PSE_ON --> BRANCH_TRIP : overcurrent_or_overtemp
    PSE_ON --> THERMAL_DERATE : ambient_limit_reached
    THERMAL_DERATE --> PSE_ON : temperature_recovered
    THERMAL_DERATE --> BRANCH_TRIP : derate_exhausted
    BRANCH_TRIP --> INRUSH_STAGGER : authenticated_retry
    CONFIG_FAULT --> PSE_OFF : lkg_loaded
```

| Aspect | Specification |
|---|---|
| Inputs | Signed PoDL class map, per-branch current/voltage/temperature ADC, ambient thermal telemetry, supply voltage |
| Outputs | PSE enable/inrush commands, eFuse trip commands, rail health, thermal margin, `T1S_PODL_OVCURRENT` |
| Scheduling | 10 ms supervision *(illustrative)*; hardware comparator trip is asynchronous and independent of software |
| Calibration | PoDL class/power per node *(assumption pending BOM)*, wire gauge and trunk/stub thermal model, `InrushDelay_ms`, eFuse trip threshold *(all illustrative)* |
| Failure modes | PD short, cable pinch, inrush surge at cold temperature, PSE thermal saturation, parent zone brownout |
| DTC / UDS | `T1S_PODL_OVCURRENT`, `T1S_PODL_UNDERVOLT`, `T1S_CONFIG_CRC`; DID `0xF7A3` *(illustrative)*; eFuse reset only under `0x29`/`0x27` gate |
