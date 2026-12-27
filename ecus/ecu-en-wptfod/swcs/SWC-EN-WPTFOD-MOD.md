# SWC-EN-WPTFOD-MOD

**Parent ECU:** `ECU-EN-WPTFOD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wptfod.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wptfod.md).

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
