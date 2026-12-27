# SWC-EN-WPTFOD-LOD

**Parent ECU:** `ECU-EN-WPTFOD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wptfod.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wptfod.md).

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
