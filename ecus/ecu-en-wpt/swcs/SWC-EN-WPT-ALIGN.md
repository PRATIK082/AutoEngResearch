# SWC-EN-WPT-ALIGN

**Parent ECU:** `ECU-EN-WPT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wpt.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wpt.md).

### 5.2 SWC-1: `SWC-EN-WPT-ALIGN` — DIPS Alignment, Pairing and Z-Class Validation

**Responsibility:** Processes DIPS auxiliary magnetic-field measurements, computes X/Y offset and Z-class ground clearance, authenticates GA pairing identity from the ISO 15118-20 WPT session boundary and issues `alignment_ok` only inside the certified tolerance window. Implements `REQ-WPT-FUN-001`, `REQ-WPT-PER-002`, `REQ-WPT-IF-001`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["DIPS And Vehicle Sensors"]
        DIPS["DIPS Auxiliary Coil Receivers"]
        CLR["Ground Clearance Sensor"]
    end
    subgraph SWC["SWC-EN-WPT-ALIGN"]
        FILT["DIPS Field Demodulation"]
        XY["X Y Offset Estimator"]
        ZC["Z Class Validator"]
        PAIR["GA Pairing Identity Check"]
        GATE["Alignment Gate"]
    end
    DIPS --> FILT
    CLR --> ZC
    FILT --> XY
    XY --> GATE
    ZC --> GATE
    ISO["ECU-EN-ISO15118 Pairing ID"] --> PAIR
    PAIR --> GATE
    GATE --> OUT["RTE Port To SWC-EN-WPT-FOD"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Sample DIPS auxiliary field and ground clearance"] --> B{"GA pairing identity unique and authorised?"}
    B -->|"no"| Z["FAIL_SAFE alignment_ok false and inhibit transfer"]
    B -->|"yes"| C{"Ground clearance inside configured Z class 100 to 250 mm?"}
    C -->|"no"| Z
    C -->|"yes"| D["Estimate X and Y offset"]
    D --> E{"Absolute X <= 75 mm and absolute Y <= 100 mm?"}
    E -->|"no"| Z
    E -->|"yes"| F{"Offset estimate stable across debounce window?"}
    F -->|"no"| Z
    F -->|"yes"| G["Publish alignment_ok and offset_xy"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant GA as "GA Pad DIPS Coils"
    participant RX as "DIPS Receiver Front End"
    participant EST as "X Y Offset Estimator"
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant GATE as "Alignment Gate"
    participant FOD as "SWC-EN-WPT-FOD"
    GA->>RX: "Auxiliary DIPS field and pad signature"
    RX->>EST: "Demodulated channel amplitudes"
    EST->>GATE: "x_offset_mm y_offset_mm"
    ISO->>GATE: "pairing_id and WPT session state"
    GATE->>GATE: "Check Z class and +/-75 +/-100 mm tolerance"
    alt "Outside tolerance or unknown pad"
        GATE->>FOD: "alignment_ok false"
    else "Inside tolerance"
        GATE->>FOD: "alignment_ok true and pairing_id"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE No Pad" as ID
    state "DETECTING DIPS Field" as DET
    state "PAIRED Identity Valid" as PAI
    state "ALIGNED Inside Tolerance" as ALN
    state "ALIGN_FAULT" as ERR
    [*] --> ID
    ID --> DET : "DIPS auxiliary field detected"
    DET --> PAI : "GA pairing identity authorised"
    DET --> ERR : "Unknown pad or ambiguous signature"
    PAI --> ALN : "Z class and XY tolerance valid"
    PAI --> ERR : "Ground clearance outside Z class"
    ALN --> PAI : "Offset drift beyond tolerance"
    ALN --> ID : "Pad inactive"
    ERR --> ID : "Pad removed and fault cleared"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `dips_ch0..4`, `ground_clearance_mm`, `pairing_id` | ADC counts / mm / hash | Range + plausibility | DIPS front end, `ECU-EN-ISO15118` |
| Output | `alignment_ok`, `x_offset_mm`, `y_offset_mm`, `z_class` | bool / mm / enum | Local RTE + debounce | `SWC-EN-WPT-FOD` |
| Output | `align_fault_event` | uint16 enum | Dem event | `SWC-EN-WPT-FOD` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `DipsDemodRunnable` | 20 ms *(illustrative)*, P2 | <= 200 us *(illustrative)* | Fixed-point demodulation |
| `AlignmentGateRunnable` | 100 ms *(illustrative)*, P2 | <= 120 us *(illustrative)* | Bounded debounce counter |

| Calibration item | Value | Status |
|---|---|---|
| `C_WPT_X_TOL_MM` / `C_WPT_Y_TOL_MM` | ±75 / ±100 | [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408), [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) accessed 2026-12-26 |
| `C_WPT_Z_CLASS_RANGE_MM` | Z1 100–150, Z2 140–210, Z3 170–250 | [SAE J2954 preview Table 2](https://www.avadocuments.com/preview/sae-j2954-202408.pdf) accessed 2026-12-26 |
| `C_ALIGN_DEBOUNCE_MS` | *(illustrative)* | OEM alignment calibration |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Ambiguous DIPS signature or unknown GA | Pairing ID mismatch / channel plausibility | `alignment_ok = false`, no transfer | `U1011` WPT alignment or pairing fault *(illustrative)*; `0x19`, DID `0xF1E1` *(illustrative)* |
| XY offset beyond ±75 / ±100 mm | Offset estimator range check | Inhibit resonant gate | `U1012` WPT misalignment *(illustrative)*; `0x22` DID `0xF1E2` *(illustrative)* |
| Ground clearance outside Z class | Clearance plausibility | Inhibit resonant gate | `U1013` Z-class violation *(illustrative)* |
