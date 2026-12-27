# ECU-EN-WPTFOD Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wptfod.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wptfod.md).

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The FOD/LOD software is partitioned into four AUTOSAR CP SWCs on the `EDGE-LOCAL` safety MCU:

- `SWC-EN-WPTFOD-MOD` — MOD coil excitation/demodulation, metal-object classification and channel health.
- `SWC-EN-WPTFOD-LOD` — living-object fusion, moving-object detection and two-phase field-decay validation.
- `SWC-EN-WPTFOD-INH` — dual-inverted inhibit latch, comparator feedback supervision, hard-wired shutdown and FTTI budget enforcement.
- `SWC-EN-WPTFOD-DIA` — Dem/Dcm, UDS `0x27`/`0x29`, SecOC/E2E key material interface, authenticated config and OTA staging.

**Diagram 5 — End-to-end pre-check, transfer and LOD trip sequence** (traces `UC-WPTFOD-001`, `UC-WPTFOD-003`, `REQ-WPTFOD-SAF-001`):

```mermaid
sequenceDiagram
    participant GAP as "VA And GA Air Gap"
    participant MOD as "SWC-EN-WPTFOD-MOD"
    participant LOD as "SWC-EN-WPTFOD-LOD"
    participant INH as "SWC-EN-WPTFOD-INH"
    participant WPT as "ECU-EN-WPT"
    participant FLD as "Residual Field Sensor"
    participant SYSAFE as "ECU-SY-SAFE"
    participant DIA as "SWC-EN-WPTFOD-DIA"
    GAP->>MOD: "MOD coil responses and thermal channels"
    GAP->>LOD: "LOD radar capacitive and thermal channels"
    MOD->>LOD: "mod_object_detected and mod_health"
    LOD->>INH: "all_clear and decay_required false"
    INH->>WPT: "transfer_gate true E2E SecOC"
    Note over GAP,INH: "Fault injection: living object moves into air gap"
    GAP->>LOD: "Living object signature and motion"
    LOD->>INH: "lod_trip and decay_required true"
    INH->>WPT: "Dual inverted hardwired inverter inhibit"
    INH->>SYSAFE: "Hardwired HV shutdown request"
    WPT->>GAP: "Resonant gate off and field decay start"
    FLD->>LOD: "Residual magnetic field level"
    LOD->>INH: "field_decay_ok true after moving object recheck"
    INH->>DIA: "Latch LOD DTC with freeze frame and decay evidence"
```

Oops — a non-ASCII token slipped into a Mermaid label; I will fix that before finalising. Let me finish composing and then replace all non-ASCII in diagrams.

**Diagram 6 — ECU-level operational state machine** (traces `REQ-WPTFOD-FUN-001`, `REQ-WPTFOD-SAF-002`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "PRE_SWEEP MOD FOD LOD Before Energisation" as SWEEP
    state "SUPERVISING Continuous Transfer" as SUP
    state "TRIP_PENDING Debounce Or LOD" as PEN
    state "INHIBITED Gate Off And Shutdown" as INH
    state "DECAY_VERIFY Residual Field And Motion" as DEC
    state "SERVICE UDS 0x29 Unlocked" as DIAG
    [*] --> SLEEP
    SLEEP --> SWEEP : "Pad detected and vehicle stationary"
    SWEEP --> SUP : "All channels clear and transfer_gate released"
    SWEEP --> INH : "Object detected or sensor fault"
    SUP --> PEN : "MOD FOD LOD or E2E anomaly"
    PEN --> SUP : "Anomaly clears before debounce"
    PEN --> INH : "Debounce expired or immediate LOD"
    INH --> DEC : "Hardwired inhibit and residual field sensing"
    DEC --> INH : "Field above threshold or moving object"
    DEC --> DIAG : "Decay confirmed and authenticated service clear"
    DIAG --> SWEEP : "Cause removed and service reset"
    DEC --> [*] : "Vehicle off and DTC latched"
```

### 5.2 SWC-1: `SWC-EN-WPTFOD-MOD` — MOD Coil Array Acquisition and Metal-Object Classification

**Partitioning:** AUTOSAR CP safety partition on lockstep core A, ASIL-D *(illustrative)*; CDD drives modulated excitation coils and synchronous demodulation via MCAL ADC; RTE/VFB ports only to `SWC-EN-WPTFOD-LOD` and `SWC-EN-WPTFOD-DIA`. Implements `REQ-WPTFOD-FUN-001`, `REQ-WPTFOD-FUN-003`, `REQ-WPTFOD-PER-002`, `REQ-WPTFOD-SAF-004`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["MOD Sensor Hardware"]
        COILS["Underbody MOD Sense Coil Array"]
        THERM["FOD Thermal And Inductive Channels"]
        EXC["Excitation And Demodulation Front End"]
    end
    subgraph SWC["SWC-EN-WPTFOD-MOD"]
        DEMOD["Synchronous Demodulation"]
        REF["Reference Baseline Subtraction"]
        CLS["Metal Object Classifier"]
        DEB["Debounce And Confidence"]
        HLTH["Channel Health And Plausibility"]
    end
    COILS --> EXC
    EXC --> DEMOD
    THERM --> HLTH
    DEMOD --> REF
    REF --> CLS
    CLS --> DEB
    HLTH --> CLS
    DEB --> OUT["RTE Port To SWC-EN-WPTFOD-LOD"]
    HLTH --> DEM["Dem Event Port"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Acquire MOD channels and thermal channels"] --> B{"All channel plausibility and excitation checks pass?"}
    B -->|"no"| Z["FAIL_SAFE mod_clear false and request inhibit"]
    B -->|"yes"| C{"Baseline subtraction within calibrated envelope?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Metal-object score above 13-object reference threshold?"}
    D -->|"yes"| Z
    D -->|"no"| E{"Temperature rise or inductive anomaly present?"}
    E -->|"yes"| Z
    E -->|"no"| F{"Confidence stable across debounce window?"}
    F -->|"no"| Z
    F -->|"yes"| G["Publish mod_clear true and mod_health"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant HW as "MOD Coil Array And Thermal Front End"
    participant DEM as "Synchronous Demodulation"
    participant CLS as "Metal Object Classifier"
    participant LOD as "SWC-EN-WPTFOD-LOD"
    participant DEMDB as "Dem"
    HW->>DEM: "Excited coil responses and temperature"
    DEM->>CLS: "Baseline corrected channel vector"
    CLS->>CLS: "Compare against calibrated reference scores"
    alt "Metal object or channel fault"
        CLS->>LOD: "mod_object_detected true"
        CLS->>DEMDB: "Latch MOD DTC with channel freeze frame"
    else "All channels clear"
        CLS->>LOD: "mod_clear true and mod_health ok"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INACTIVE Pad Absent" as ID
    state "CALIBRATING Baseline Capture" as CAL
    state "SWEEPING Pre Energisation" as SWP
    state "MONITORING Transfer Active" as MON
    state "OBJECT_DETECTED" as OBJ
    state "CHANNEL_FAULT" as ERR
    [*] --> ID
    ID --> CAL : "Pad detected and coils powered"
    CAL --> SWP : "Baseline valid and CRC checked"
    CAL --> ERR : "Baseline out of range"
    SWP --> MON : "Sweep clear and gate released"
    SWP --> OBJ : "Metal object above threshold"
    MON --> OBJ : "Metal object or temperature anomaly"
    MON --> ERR : "Channel plausibility failure"
    OBJ --> ID : "Pad inactive and trip cleared"
    ERR --> ID : "Fault cleared and self test passed"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `mod_ch0..N`, `excitation_mon`, `fod_temp_ch` | ADC counts / degC | Range + excitation watchdog | MOD CDD / MCAL ADC |
| Input | `mod_baseline_crc`, `power_class`, `z_class` | uint32 / enum / enum | Authenticated config, CRC + version | `SWC-EN-WPTFOD-DIA` |
| Output | `mod_clear`, `mod_object_detected`, `mod_confidence`, `mod_health` | bool / uint8 / uint8 / enum | Local RTE + debounce | `SWC-EN-WPTFOD-LOD` |
| Output | `mod_fault_event` | uint16 enum + channel vector | Dem event freeze frame | `SWC-EN-WPTFOD-DIA` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ModAcquireRunnable` | 2 ms *(illustrative)*, P1 | <= 120 us *(illustrative)* | Synchronous demodulation, fixed point |
| `ModClassifyRunnable` | 2 ms *(illustrative)*, P1 | <= 80 us *(illustrative)* | Bounded comparison against reference table |

| Calibration item | Value | Status |
|---|---|---|
| `C_MOD_REFERENCE_SET` | 13 metal-object configurations and sizes *(calibration basis)* | [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) citing SAE J2954 ignition and temperature-increase tests, accessed 2026-12-26 |
| `C_MOD_SCORE_THRESHOLD` / `C_MOD_DEBOUNCE_MS` | *(illustrative)* | OEM sensor and SOTIF calibration |
| `C_POWER_CLASS_KVA` | WPT1 3.7 / WPT2 7.7 / WPT3 11.1 | [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology) accessed 2026-12-26 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Metal object above threshold | MOD channel score / thermal rise | Immediate `mod_clear = false`, inhibit | `U1011` MOD trip *(illustrative)*; `0x19`, DID `0xF2E1` *(illustrative)* |
| MOD coil open/short or excitation loss | Excitation monitor + channel plausibility | `mod_clear = false`, fail silent | `U1012` MOD channel fault *(illustrative)*; `0x31` coil self-test |
| Baseline drift / contamination | Baseline range + temperature compensation | Inhibit rather than release *(conservative bias)* | `U1013` MOD baseline invalid *(illustrative)* |

### 5.3 SWC-2: `SWC-EN-WPTFOD-LOD` — Living-Object Fusion and Two-Phase Field Decay

**Partitioning:** AUTOSAR CP safety partition on lockstep core B, ASIL-D *(illustrative)*; multi-modal LOD fusion (radar/sonar, capacitive and thermal channels per [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805)) plus residual magnetic-field decay supervision. Implements `REQ-WPTFOD-FUN-001..003`, `REQ-WPTFOD-PER-001`, `REQ-WPTFOD-PER-003`, `REQ-WPTFOD-SAF-001`, `REQ-WPTFOD-SAF-004`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["LOD And Decay Sensors"]
        RAD["LOD Radar Or Sonar Channels"]
        CAP["Capacitive Presence Channels"]
        THERM["Thermal Living Object Channels"]
        FLD["Residual Magnetic Field Probe"]
    end
    subgraph SWC["SWC-EN-WPTFOD-LOD"]
        FUSE["Multi Modal LOD Fusion"]
        MOTION["Moving Object Re Check"]
        DEC["Field Decay Verifier"]
        GATE["All Clear And Decay Gate"]
    end
    RAD --> FUSE
    CAP --> FUSE
    THERM --> FUSE
    MOD["SWC-EN-WPTFOD-MOD"] --> FUSE
    FLD --> DEC
    FUSE --> MOTION
    MOTION --> GATE
    DEC --> GATE
    GATE --> INH["SWC-EN-WPTFOD-INH"]
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Fuse LOD channels MOD result and residual field"] --> B{"Any LOD channel active or moving object detected?"}
    B -->|"yes"| Z["FAIL_SAFE lod_trip true and decay_required true"]
    B -->|"no"| C{"MOD channels clear and sensor health valid?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Restart requested after prior trip?"}
    D -->|"yes"| E{"Residual field below decay threshold and motion clear?"}
    E -->|"no"| Z
    E -->|"yes"| F["Release all_clear and field_decay_ok"]
    D -->|"no"| F
    Z --> DEC["Hold inhibit and continue decay and motion supervision"]
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SENS as "LOD And Residual Field Sensors"
    participant FUSE as "Multi Modal LOD Fusion"
    participant DEC as "Field Decay Verifier"
    participant INH as "SWC-EN-WPTFOD-INH"
    participant DIA as "SWC-EN-WPTFOD-DIA"
    SENS->>FUSE: "Radar capacitive thermal and MOD channel states"
    Note over SENS,INH: "Fault injection: living object moves into field"
    FUSE->>INH: "lod_trip true and decay_required true"
    SENS->>DEC: "Residual field level after shutdown"
    DEC->>DEC: "Compare with decay threshold and motion recheck"
    alt "Field still above threshold or moving object"
        DEC->>INH: "field_decay_ok false and keep inhibit"
    else "Decay confirmed and motion clear"
        DEC->>INH: "field_decay_ok true"
        DEC->>DIA: "Record decay duration in freeze frame"
    end
```

**Diagram 14 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE No Pad" as ID
    state "FUSING Multi Modal LOD" as FUS
    state "LOD_TRIP Shutdown Requested" as TRP
    state "DECAY_MONITOR Field And Motion" as DEC
    state "DECAY_CONFIRMED Restart Eligible" as OK
    state "LOD_FAULT Sensor Fault" as ERR
    [*] --> ID
    ID --> FUS : "Pad detected and pre sweep started"
    FUS --> TRP : "Living object or moving object detected"
    FUS --> ERR : "LOD channel plausibility failure"
    TRP --> DEC : "Inverter gate off and residual field sensing"
    DEC --> DEC : "Field above threshold or motion detected"
    DEC --> OK : "Field decayed and motion clear"
    OK --> FUS : "Authenticated service clear and new session"
    ERR --> DEC : "Inhibit and verify field decay"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `lod_radar`, `lod_cap`, `lod_temp`, `residual_field`, `mod_clear`, `mod_object_detected` | bool / ADC / enum | Dual-sense + range + plausibility | LOD front end, field probe, `MOD` |
| Input | `decay_threshold`, `lod_confidence_threshold` | float fixed / uint16 | Authenticated config CRC | `SWC-EN-WPTFOD-DIA` |
| Output | `lod_trip`, `decay_required`, `field_decay_ok`, `all_clear`, `lod_health` | bool / uint8 / enum | Local RTE + decay gating | `SWC-EN-WPTFOD-INH` |
| Output | `lod_fault_event`, `decay_duration_ms` | uint16 enum / uint16 | Dem freeze frame | `SWC-EN-WPTFOD-DIA` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `LodFusionRunnable` | 2 ms *(illustrative)*, highest application priority | <= 150 us *(illustrative)* | Independent core from MOD |
| `FieldDecayRunnable` | 5 ms *(illustrative)*, P1 | <= 120 us *(illustrative)* | Blocking restart until decay confirmed |

| Calibration item | Value | Status |
|---|---|---|
| `C_WPTFOD_FTTI_MS` | Derived from ISO 5474-4:2025 / SAE J2954 two-phase LOD shutdown and decay safety case; **not a fixed 50 ms or 20 ms figure** | `G-D6-02`, `REQ-WPTFOD-PER-001` |
| `C_FIELD_DECAY_THRESHOLD` | *(illustrative, EMF survey dependent)* | ISO 5474-4:2025 / SAE J2954 EMF limits |
| `C_LOD_CONFIDENCE` / `C_LOD_DEBOUNCE_MS` | *(illustrative)* | OEM SOTIF calibration |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Living object present or entering space | Multi-modal LOD fusion + motion re-check | Immediate inhibit + `ECU-SY-SAFE` shutdown + decay | `U2011` LOD trip *(illustrative)*; `0x19` with decay evidence |
| Magnetic field decay not confirmed | Residual field probe above threshold | Restart blocked, inhibit latched | `U2012` Field decay failure *(illustrative)*; `0x31` decay self-test |
| LOD sensor blind spot or contamination | Channel plausibility + SOTIF matrix | Conservative inhibit bias | `U2013` LOD sensor fault *(illustrative)*; `0x22` DID `0xF2E2` *(illustrative)* |

### 5.4 SWC-3: `SWC-EN-WPTFOD-INH` — Dual Inhibit Latch, Hardware Shutdown and FTTI Supervision

**Partitioning:** AUTOSAR CP safety partition spanning lockstep core A/B supervision plus CDD access to the **independent analogue comparator latch** on the PCB; ASIL-D *(illustrative)*. This is the only SWC authorised to assert `transfer_gate` to `ECU-EN-WPT`. Implements `REQ-WPTFOD-FUN-002`, `REQ-WPTFOD-PER-001..004`, `REQ-WPTFOD-SAF-001..003`, `REQ-WPTFOD-IF-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph INPUTS["Safety Predicates"]
        MOD["SWC-EN-WPTFOD-MOD"]
        LOD["SWC-EN-WPTFOD-LOD"]
        DIA["SWC-EN-WPTFOD-DIA Config And Auth"]
        E2E["E2E SecOC Monitor"]
        HVJB["ECU-PT-HV-JB Isolation And HVIL"]
        BMS["ECU-PT-BMS Charge Envelope"]
    end
    subgraph SWC["SWC-EN-WPTFOD-INH"]
        AGR["Predicate Aggregator"]
        LATCH["Dual Inverted Inhibit Latch"]
        FB["Comparator Feedback Check"]
        FTTI["FTTI Budget Watchdog"]
    end
    subgraph HWOUT["Independent Hardware Path"]
        CMP["Analogue Comparator Inhibit"]
        GDRV["ECU-EN-WPT Resonant Gate Driver"]
        SAFE["ECU-SY-SAFE Hardwired Shutdown"]
    end
    MOD --> AGR
    LOD --> AGR
    DIA --> AGR
    E2E --> AGR
    HVJB --> AGR
    BMS --> AGR
    AGR --> LATCH
    FB --> LATCH
    FTTI --> LATCH
    LATCH -->|"INHIBIT_A and INHIBIT_B"| GDRV
    CMP -->|"independent comparator gate off"| GDRV
    LATCH -->|"hardwired HV shutdown request"| SAFE
    GDRV -->|"latch and comparator feedback"| FB
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Evaluate all inhibit predicates every 2 ms illustrative"] --> B{"MOD LOD decay config E2E HVIL BMS all clear?"}
    B -->|"no"| Z["FAIL_SAFE Set dual inverted inhibit and hardwired shutdown"]
    B -->|"yes"| C{"Software latch state equals comparator feedback?"}
    C -->|"no"| Z
    C -->|"yes"| D{"FTTI watchdog and lockstep monitor healthy?"}
    D -->|"no"| Z
    D -->|"yes"| E{"Authenticated trip clear present after prior trip?"}
    E -->|"no"| Z
    E -->|"yes"| F["Release transfer_gate with E2E SecOC"]
    Z --> DEC["Hold inhibit until field decay and cause removal confirmed"]
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant MOD as "SWC-EN-WPTFOD-MOD"
    participant LOD as "SWC-EN-WPTFOD-LOD"
    participant INH as "SWC-EN-WPTFOD-INH"
    participant CMP as "Independent Comparator"
    participant WPT as "ECU-EN-WPT"
    participant SAFE as "ECU-SY-SAFE"
    participant DIA as "SWC-EN-WPTFOD-DIA"
    MOD->>INH: "mod_clear true"
    LOD->>INH: "all_clear true and field_decay_ok true"
    INH->>INH: "Check E2E config CRC HVIL BMS and feedback"
    INH->>WPT: "transfer_gate true E2E SecOC"
    Note over MOD,SAFE: "Fault injection: sensor fault or E2E loss"
    MOD->>INH: "mod_clear false and mod_health fault"
    INH->>WPT: "Dual inverted hardwired inhibit A and B"
    CMP->>WPT: "Independent comparator gate off"
    INH->>SAFE: "Hardwired HV shutdown request"
    INH->>DIA: "Latch trip DTC with freeze frame"
```

**Diagram 18 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INHIBITED Dual Latch Set" as INH
    state "CHECKING Predicate And Feedback" as CHK
    state "RELEASED Transfer Gate True" as REL
    state "DECAY_BLOCKED Restart Denied" as BLK
    state "LATCH_FAULT Disagreement" as ERR
    [*] --> INH
    INH --> CHK : "All clear predicates and decay confirmed"
    CHK --> REL : "Latch comparator feedback consistent"
    CHK --> ERR : "Inhibit disagreement or watchdog expiry"
    REL --> INH : "Any trip shutdown or E2E loss"
    ERR --> BLK : "Hold inhibit and verify field decay"
    BLK --> INH : "Cause removed and field decayed"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `mod_clear`, `all_clear`, `field_decay_ok`, `e2e_status`, `config_crc_ok`, `auth_trip_clear` | bool / enum / uint32 | Dual-inverted storage + plausibility | `MOD`, `LOD`, `DIA`, E2E monitor |
| Input | `hvil_ok`, `isolation_ok`, `bms_charge_limit` | bool / ohm / A | E2E + SecOC | `ECU-PT-HV-JB`, `ECU-PT-BMS` |
| Output | `INHIBIT_A`, `INHIBIT_B`, `HV_SHUTDOWN_REQ` | discrete dual inverted | Hardware comparator backup | `ECU-EN-WPT`, `ECU-SY-SAFE` |
| Output | `transfer_gate`, `field_decay_ok`, `fod_alarm`, `lod_alarm`, `inhibit_fault_event` | bool / uint16 enum | E2E CRC + counter + SecOC | `ECU-EN-WPT`, `ZCU-RR`, Dem |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `InhibitAggregateRunnable` | 2 ms *(illustrative)*, highest priority | <= 100 us *(illustrative)* | No blocking I/O, static allocation |
| `FeedbackCheckRunnable` | 2 ms *(illustrative)*, highest priority | <= 60 us *(illustrative)* | Comparator readback mandatory before release |

| Calibration item | Value | Status |
|---|---|---|
| `C_FOD_LOD_FTTI_MS` | Derived from ISO 5474-4:2025 field-decay and EMF-exposure safety case; **not `< 50 ms` or `< 20 ms`** | `G-D6-02`, `REQ-WPTFOD-PER-001` |
| `C_INHIBIT_DEBOUNCE_MS` | *(illustrative, zero debounce for LOD)* | OEM HARA + SOTIF calibration |
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Inhibit latch disagreement | Software state vs comparator feedback | Fail-safe latch-off, no gate release | `U3011` Inhibit feedback fault *(illustrative)*; `0x19`, DID `0xF2E3` *(illustrative)* |
| E2E / SecOC loss on safety PDUs | CRC, counter, MAC, timeout | Default to inhibit | `U3012` Safety PDU integrity fault *(illustrative)*; `0x19` |
| FTTI watchdog or lockstep error | WdgM / lockstep compare | Hardware comparator inhibit + shutdown | `U3013` Safety supervisor fault *(illustrative)*; `0x31` latch self-test |

### 5.5 SWC-4: `SWC-EN-WPTFOD-DIA` — Dem/Dcm, `0x27` vs `0x29`, Config and OTA Staging

**Partitioning:** AUTOSAR CP non-safety / ASIL-B *(illustrative)* diagnostic partition with freedom-from-interference boundary (no write access to inhibit latch or live sensor thresholds without `0x29` Authentication and pad-inactive precondition). Implements `REQ-WPTFOD-SEC-001..003`, `REQ-WPTFOD-DIA-001..003`, `REQ-WPTFOD-CFG-001..003`.

**Diagram 19 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph EXT["Diagnostic And Update Endpoints"]
        TESTER["Workshop Tester DoIP And CAN FD"]
        DCMGW["ECU-SY-DCM And ECU-SY-OTA"]
        HSM["ECU-SY-HSM"]
    end
    subgraph SWC["SWC-EN-WPTFOD-DIA"]
        AUTH["UDS 0x29 Auth And 0x27 Legacy"]
        DEM["Dem Event And Freeze Frame"]
        DID["DID 0x22 And RID 0x31"]
        CFG["Authenticated Config CRC And RXSWIN"]
        OTA["A B Slot Staging And Rollback"]
    end
    TESTER --> DCMGW
    DCMGW --> AUTH
    AUTH --> HSM
    AUTH --> DID
    AUTH --> CFG
    AUTH --> OTA
    DID --> DEM
    CFG --> INH["SWC-EN-WPTFOD-INH"]
    OTA --> INH
    DEM --> RTE["Dem NvM Storage"]
```

**Diagram 20 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive UDS request over DoIP or CAN FD"] --> B{"Pad inactive and HV contactors open?"}
    B -->|"no"| Z["FAIL_SAFE NRC 0x22 and no calibration or clear write"]
    B -->|"yes"| C{"0x29 Authentication certificate valid or legacy 0x27 unlocked?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Config CRC and monotonic version valid?"}
    D -->|"no"| Y["Inhibit transfer and flag U4011 variant coding fault"]
    D -->|"yes"| E["Execute DID read RID self test or signed A B staging"]
```

**Diagram 21 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant TST as "Workshop Tester"
    participant DCM as "ECU-SY-DCM"
    participant DIA as "SWC-EN-WPTFOD-DIA"
    participant HSM as "ECU-SY-HSM"
    participant INH as "SWC-EN-WPTFOD-INH"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM->>DIA: "Routed authenticated diagnostic session"
    DIA->>HSM: "Certificate and signature verification"
    HSM-->>DIA: "Authentication ok"
    TST->>DIA: "0x19 DTC and freeze frame or 0x31 MOD LOD self test"
    DIA-->>TST: "Response with decay evidence and channel health"
    TST->>DIA: "0x2E authenticated calibration or 0x14 clear"
    alt "CRC or signature invalid"
        DIA->>INH: "Inhibit transfer and latch U4011"
        DIA-->>TST: "NRC 0x22 or 0x31"
    else "Valid and version monotonic"
        DIA->>INH: "Publish new config CRC and version"
        DIA-->>TST: "Positive response and RXSWIN update"
    end
```

**Diagram 22 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "LOCKED Default" as LCK
    state "AUTHENTICATING 0x29 Or Legacy 0x27" as AUTH
    state "DIAGNOSTIC_SESSION Unlocked" as DIAG
    state "STAGING Signed A B Update" as STG
    state "CONFIG_INVALID Inhibit" as ERR
    [*] --> LCK
    LCK --> AUTH : "Pad inactive and UDS elevation requested"
    AUTH --> DIAG : "Certificate or seed key verified"
    AUTH --> LCK : "Authentication failed"
    DIAG --> STG : "Signed calibration or software manifest"
    STG --> LCK : "Verified and slot activated"
    STG --> ERR : "Signature CRC or version failure"
    ERR --> LCK : "Rollback to last verified slot"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `UDS request`, `RXSWIN`, `signed manifest` | bytes / string / DER | TLS/DoIP transport + HSM signature | `ECU-SY-DCM`, `ECU-SY-OTA` |
| Input | `dem_event`, `freeze_frame`, `inhibit_fault_event` | uint16 + struct | Dem debounce | `MOD`, `LOD`, `INH` |
| Output | `config_crc_ok`, `auth_trip_clear`, `calibration_id`, `security_event` | bool / uint32 / enum | CRC + monotonic version + `0x29` | `INH`, Dem / `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `DemEventHandler` | Event driven, P3 | <= 200 us *(illustrative)* | Non-blocking, bounded NvM queue |
| `DcmAuthHandler` | Event driven, P3 | *(assumption, HSM latency)* | Never preempts P1 safety runnables |

| Calibration item | Value | Status |
|---|---|---|
| `C_UDS_SECURITY_SERVICE` | `0x29` Authentication for calibration/trip clear; `0x27` legacy SecurityAccess only | ISO 14229-1:2026 baseline |
| `C_DIAG_PAD_INACTIVE` | Pad inactive and HV contactors open required for `0x31`/`0x2E` | `REQ-WPTFOD-DIA-002`, NRC `0x22` otherwise |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Config CRC or version invalid | CRC32 + monotonic counter | Inhibit transfer, do not apply calibration | `U4011` Variant coding invalid *(illustrative)*; `0x2E`, `0x22` |
| OTA boot or signature failure | HSM signature + boot counter | Rollback previous verified slot, inhibit transfer | `U2101` Boot verification failed *(illustrative)* |
| Unauthorised trip-clear attempt | Auth state + pad-active check | Reject with NRC `0x22` or `0x33`, log security event | `U4012` Security access denied *(illustrative)*; `0x19` |

### 5.6 Consolidated SWC interface and freedom-from-interference summary

| SWC | AUTOSAR partition | ASIL *(illustrative)* | Dominant safety duty | Non-interference rule |
|---|---|---|---|---|
| `SWC-EN-WPTFOD-MOD` | CP safety core A + CDD | ASIL-D | MOD coil classification and channel health | Cannot assert `transfer_gate`; output is a predicate only |
| `SWC-EN-WPTFOD-LOD` | CP safety core B | ASIL-D | LOD fusion, motion re-check, field decay | Cannot clear an inhibit latch directly |
| `SWC-EN-WPTFOD-INH` | CP safety core A/B + comparator CDD | ASIL-D | Sole `transfer_gate` authority and hardwired shutdown | Hardware comparator overrides any software state |
| `SWC-EN-WPTFOD-DIA` | CP QM/ASIL-B diagnostic partition | ASIL-B / QM | Dem/Dcm, `0x27`/`0x29`, config CRC, OTA | No live write to inhibit latch or safety thresholds without pad-inactive precondition |

### 5.7 SWE.4 MISRA C:2025 / CERT C-oriented fail-closed guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: fail-closed dual-channel WPTFOD inhibit gate */
#include <stdint.h>
#include <stdbool.h>

typedef struct {
    bool     mod_clear;
    bool     lod_clear;
    bool     field_decayed;
    bool     comparator_feedback_ok;
    bool     e2e_valid;
    bool     config_crc_ok;
    bool     hvil_isolation_ok;
    bool     auth_trip_clear;
    uint32_t pending_trip_count;
} WptFodInhibitInputsType;

/* Returns true only when every independent safety predicate is satisfied.
   Any NULL pointer or false predicate returns false (fail-closed). */
bool WptFod_ReleaseTransferGate(const WptFodInhibitInputsType *in)
{
    bool release = false;

    if (in != NULL) {
        if (in->pending_trip_count == 0U) {
            release = in->mod_clear && in->lod_clear &&
                      in->field_decayed && in->comparator_feedback_ok &&
                      in->e2e_valid && in->config_crc_ok &&
                      in->hvil_isolation_ok && in->auth_trip_clear;
        }
    }
    return release;
}
```

---
