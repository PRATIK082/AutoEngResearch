# ECU-EN-WPT Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wpt.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wpt.md).

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The WPT software is partitioned into three AUTOSAR CP SWCs on the G1 safety MCU. `SWC-EN-WPT-ALIGN` owns DIPS coarse/fine alignment, GA pairing and Z-class validation. `SWC-EN-WPT-RES` owns resonant inverter frequency/phase control, active rectification and thermal derate. `SWC-EN-WPT-FOD` owns MOD/FOD/LOD sensor fusion, magnetic-field decay verification and the independent hard-wired inverter inhibit.

**Diagram 5 — End-to-end alignment, TLS 1.3 session and LOD trip** (traces `UC-WPT-001`, `UC-WPT-002`, `UC-WPT-005`, `REQ-EN-SEC-001`):

```mermaid
sequenceDiagram
    participant GA as "GA Pad And Off Board Inverter"
    participant ALN as "SWC-EN-WPT-ALIGN"
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant FOD as "SWC-EN-WPT-FOD"
    participant RES as "SWC-EN-WPT-RES"
    participant SYSAFE as "ECU-SY-SAFE"
    participant DIA as "Dem"
    GA->>ALN: "DIPS auxiliary field and pad identity"
    ALN->>ALN: "Verify Z class and +/-75 mm +/-100 mm window"
    ALN->>FOD: "alignment_ok and pairing_id"
    FOD->>FOD: "MOD FOD LOD pre check clear"
    FOD->>RES: "transfer_gate released"
    ISO->>RES: "ISO 15118-20 WPT signed schedule over TLS 1.3"
    RES->>GA: "Resonant transfer at 79 to 90 kHz illustrative band"
    Note over GA,FOD: "Fault injection: living object enters air gap"
    FOD->>RES: "Independent comparator inverter inhibit"
    RES->>GA: "Stop resonant gate drive and verify field decay"
    FOD->>SYSAFE: "Hardwired HV shutdown request"
    FOD->>DIA: "Latch LOD DTC with freeze frame and decay evidence"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-WPT-FUN-001`, `REQ-WPT-SAF-001`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "PAIRING DIPS And Z Class" as PAIR
    state "EVCC_AUTH TLS 1.3 WPT" as AUTH
    state "PRE_CHECK MOD FOD LOD" as PRE
    state "TRANSFER Active Resonant" as TRF
    state "DERATE Thermal Or Power" as DER
    state "FIELD_DECAY Shutdown" as DEC
    state "FAULT_SAFE Inhibit Latched" as FLT
    state "SERVICE UDS Session" as DIAG
    [*] --> SLEEP
    SLEEP --> PAIR : "Parked over pad and DIPS detected"
    PAIR --> AUTH : "Alignment within Z class and pad paired"
    AUTH --> PRE : "TLS 1.3 mutual auth and signed schedule"
    PRE --> TRF : "MOD FOD LOD clear and BMS envelope valid"
    TRF --> DER : "Coil or inverter thermal ceiling reduced"
    DER --> TRF : "Ceiling recovered and sensors clear"
    PRE --> FLT : "MOD FOD LOD trip or isolation fault"
    TRF --> FLT : "FOD LOD E2E loss or overtemperature cut off"
    DER --> FLT : "Object detected or field decay required"
    FLT --> DEC : "Inverter gate off and field decay verification"
    DEC --> DIAG : "Decay confirmed and UDS 0x29 unlocked"
    DIAG --> PAIR : "Fault cleared and service reset"
    DEC --> [*] : "Vehicle off and DTC latched"
```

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

### 5.3 SWC-2: `SWC-EN-WPT-RES` — Resonant Inverter, Rectification and Thermal Control

**Responsibility:** Executes the 79–90 kHz resonant inverter frequency/phase control and active rectification into the HV DC link, clamps transfer power to `min(signed ISO 15118-20 WPT schedule, BMS charge acceptance, thermal ceiling)` and executes gate-off on `transfer_gate` loss or comparator trip. Implements `REQ-WPT-FUN-002`, `REQ-WPT-PER-002..004`, `REQ-WPT-ENV-003`, `REQ-WPT-IF-001`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["Resonant Power Hardware"]
        GA["GA Pad Magnetic Coupling"]
        COMP["Compensation Network And VA Coil"]
        INV["Resonant Inverter And Active Rectifier"]
        CMP["Comparator Overcurrent And Overtemp Trip"]
        TEMP["Coil And Inverter Temp Sensors"]
    end
    subgraph SWC["SWC-EN-WPT-RES"]
        SYNC["Frequency And Phase Sync"]
        PWR["Power Ceiling Arbiter"]
        REG["Resonant Regulator"]
        RAMP["Slew And Gate Modulator"]
        THM["Coil Thermal Derate"]
    end
    GA --> COMP
    COMP --> INV
    TEMP --> THM
    ISO["ECU-EN-ISO15118 Signed Schedule"] --> PWR
    BMS["ECU-PT-BMS Charge Limit E2E"] --> PWR
    THM --> PWR
    FOD["SWC-EN-WPT-FOD Transfer Gate"] --> RAMP
    COMP --> SYNC
    SYNC --> REG
    PWR --> REG
    REG --> RAMP
    RAMP -->|"PWM frequency phase"| INV
    CMP -->|"hardware independent inhibit"| INV
    INV -->|"HV DC link"| HVJB["ECU-PT-HV-JB"]
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["1 ms Resonant Task Start Illustrative"] --> B{"transfer_gate from SWC-EN-WPT-FOD true?"}
    B -->|"no"| Z["FAIL_SAFE Zero PWM duty and disable resonant inverter"]
    B -->|"yes"| C{"E2E and ADC plausibility valid?"}
    C -->|"no"| Z
    C -->|"yes"| D["Compute P_ref min signed schedule BMS thermal"]
    D --> E{"Frequency and phase locked in 79 to 90 kHz band?"}
    E -->|"no"| Z
    E -->|"yes"| F{"Coil and inverter temperature within limits?"}
    F -->|"no"| Y["Apply linear thermal derate then trip at cut off"]
    F -->|"yes"| G["Release bounded frequency phase commands"]
    Y --> H{"Cut off threshold exceeded?"}
    H -->|"yes"| Z
    H -->|"no"| G
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant BMS as "ECU-PT-BMS"
    participant PWR as "Power Ceiling Arbiter"
    participant REG as "Resonant Regulator"
    participant FOD as "SWC-EN-WPT-FOD"
    participant INV as "Resonant Inverter"
    ISO->>PWR: "Signed WPT power schedule TLS 1.3"
    BMS->>PWR: "bms_charge_limit E2E SecOC"
    PWR->>REG: "p_ref_clamped and thermal_derate"
    FOD->>REG: "transfer_gate true"
    REG->>INV: "Frequency phase and PWM via MCAL"
    alt "Comparator trip or FOD LOD inhibit"
        FOD->>INV: "Independent hardware gate off"
        FOD->>PWR: "transfer_gate false"
        INV->>INV: "Field decay verification"
    end
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INHIBITED Gate Off" as INH
    state "SYNC_LOCKED Frequency Capture" as SYN
    state "TRANSFERRING Regulated" as TRF
    state "DERATE Thermal Or Schedule" as DER
    state "TRIPPED Comparator Or FOD" as TRIP
    [*] --> INH
    INH --> SYN : "transfer_gate true and DIPS aligned"
    SYN --> TRF : "Frequency phase locked and current zero"
    TRF --> DER : "Thermal or signed schedule ceiling reduced"
    DER --> TRF : "Ceiling recovered and ramp complete"
    TRF --> INH : "Session complete and field decay confirmed"
    SYN --> TRIP : "Comparator or sync fault"
    TRF --> TRIP : "FOD LOD or comparator or E2E loss"
    DER --> TRIP : "Thermal cut off"
    TRIP --> INH : "Fault cleared and field decay verified"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `va_current`, `va_voltage`, `hv_dc_v`, `coil_temp`, `inverter_temp` | A / V / degC, 12-bit ADC scaled | ADC plausibility + comparator backup | MCAL ADC / temperature sensors |
| Input | `signed_wpt_power_kw`, `bms_charge_limit_a`, `thermal_ceiling_kw`, `transfer_gate` | kW / A / kW / bool | E2E + SecOC + range check | `ECU-EN-ISO15118`, `ECU-PT-BMS`, `SWC-EN-WPT-FOD` |
| Output | `pwm_freq_khz`, `pwm_phase`, `hv_dc_v`, `coil_temp` | kHz / deg / V / degC | Bounded slew + comparator backup | Resonant inverter / CAN FD E2E (`REQ-WPT-IF-002`) |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ResonantControlRunnable` | 1 ms *(illustrative)*, highest application priority | <= 400 us *(illustrative)* | Dedicated safety core, no Ethernet wait |
| `ThermalDerateRunnable` | 20 ms *(illustrative)*, P2 | <= 100 us *(illustrative)* | Fixed-point thermal map |

| Calibration item | Value | Status |
|---|---|---|
| `C_WPT_FREQ_BAND_KHZ` | 79–90 | [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) accessed 2026-12-26 |
| `C_WPT_POWER_CLASS_KVA` | WPT1 3.7 / WPT2 7.7 / WPT3 11.1 | [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408) accessed 2026-12-26 |
| `C_WPT_DERATE_START_C` | *(illustrative, coil/inverter supplier calibration)* | `REQ-WPT-ENV-003` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| VA coil or resonant current sensor plausibility fault | Redundant current sum + range check | Gate off + field decay | `U2011` WPT current plausibility *(illustrative)*; `0x19`, DID `0xF1E3` *(illustrative)* |
| Resonant inverter overcurrent / DC-link overvoltage | ADC + independent comparator | Hardware inhibit | `U2012` Resonant inverter trip *(illustrative)*; `0x31` inverter self-test |
| Coil or inverter overtemperature | Dual temperature sensors | Linear derate then latch-off | `U2013` WPT overtemperature *(illustrative)* |
| Frequency lock loss | Sync monitor | Inhibit gate, verify field decay | `U2014` Resonant sync lost *(illustrative)* |

### 5.4 SWC-3: `SWC-EN-WPT-FOD` — MOD/FOD/LOD, Field Decay and Diagnostics

**Responsibility:** Independent G1/G4 safety supervisor fusing MOD, FOD and LOD sensor channels, driving the comparator-based hardware inverter inhibit and `ECU-SY-SAFE` request, verifying magnetic-field decay before permitting restart, and owning Dem/UDS, `0x29` Authentication boundary, SecOC freshness and authenticated OTA staging. Implements `REQ-WPT-SAF-001..003`, `REQ-WPT-PER-001`, `REQ-WPT-FUN-003`, `REQ-WPT-SEC-001..002`, `REQ-WPT-DIA-001..003`, `REQ-WPT-CFG-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph SENS["Independent Safety Sensors"]
        MOD["Metal Object Detection Coils"]
        FODS["Foreign Object Thermal And Inductive Channel"]
        LODS["Living Object Detection Channel"]
        FLD["Residual Magnetic Field Sensor"]
        CMP["Comparator Hardware Inhibit"]
    end
    subgraph SWC["SWC-EN-WPT-FOD"]
        FUSE["MOD FOD LOD Sensor Fusion"]
        DECAY["Field Decay Verifier"]
        INH["Dual Inverted Inhibit Latch"]
        E2E["E2E And SecOC Monitor"]
        DEM["Dem And UDS 0x29 Boundary"]
        CFG["Config CRC And OTA Staging"]
    end
    MOD --> FUSE
    FODS --> FUSE
    LODS --> FUSE
    FLD --> DECAY
    ALN["SWC-EN-WPT-ALIGN"] --> FUSE
    BMS["ECU-PT-BMS Envelope"] --> FUSE
    FUSE --> INH
    DECAY --> INH
    E2E --> INH
    INH -->|"hardwired inverter inhibit and shutdown"| RES["SWC-EN-WPT-RES And ECU-SY-SAFE"]
    CMP -->|"independent comparator inhibit"| RES
    INH --> DEM
    CFG --> INH
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Continuous MOD FOD LOD supervision"] --> B{"Any MOD FOD LOD channel active?"}
    B -->|"yes"| Z["FAIL_SAFE Comparator inverter inhibit and field decay verification"]
    B -->|"no"| C{"Alignment and BMS and isolation predicates valid?"}
    C -->|"no"| Z
    C -->|"yes"| D{"E2E SecOC and dual inverted inhibit storage consistent?"}
    D -->|"no"| Z
    D -->|"yes"| E{"Restart requested after prior trip?"}
    E -->|"yes"| F{"Magnetic field decay confirmed below threshold?"}
    F -->|"no"| Z
    F -->|"yes"| G["Release transfer_gate"]
    E -->|"no"| G
    Z --> DEC["Verify field decay and latch DTC with freeze frame"]
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SENS as "MOD FOD LOD Sensors"
    participant FUSE as "Sensor Fusion"
    participant INH as "Inhibit Latch"
    participant RES as "SWC-EN-WPT-RES"
    participant FLD as "Field Decay Sensor"
    participant SYSAFE as "ECU-SY-SAFE"
    participant DEM as "Dem"
    SENS->>FUSE: "MOD FOD LOD channel states E2E"
    FUSE->>INH: "All clear request"
    INH->>RES: "transfer_gate true"
    Note over SENS,INH: "Fault injection: metal object enters field"
    SENS->>FUSE: "FOD channel active"
    FUSE->>INH: "Trip request"
    INH->>RES: "Hardwired inverter gate off"
    INH->>SYSAFE: "Hardwired HV shutdown request"
    FLD->>INH: "Field decay below threshold confirmation"
    INH->>DEM: "Latch FOD DTC with decay evidence"
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "SUPERVISING Clear" as SUP
    state "TRIP_PENDING Debounce" as PEN
    state "INHIBITED Gate Off" as INH
    state "DECAY_VERIFY Field Measurement" as DEC
    state "SERVICE UDS Session" as DIAG
    [*] --> SUP
    SUP --> PEN : "MOD FOD LOD or E2E anomaly"
    PEN --> SUP : "Anomaly clears before debounce"
    PEN --> INH : "Debounce expired or immediate LOD"
    INH --> DEC : "Inverter gate off and field sensing"
    DEC --> INH : "Field above decay threshold"
    DEC --> DIAG : "Decay confirmed and UDS 0x29 unlocked"
    DIAG --> SUP : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `mod_ch`, `fod_ch`, `lod_ch`, `residual_field`, `align_ok`, `bms_charge_limit` | bool / ADC / enum / A | Independent sensor channels + dual-sense | MOD/FOD/LOD hardware, `ALIGN`, `ECU-PT-BMS` |
| Input | `tls_state`, `wpt_session_authorisation`, `config_item` | enum / bool / CRC struct | TLS 1.3 for `-20`, TLS 1.2 for `-2`, CRC + version | `ECU-EN-ISO15118`, `ECU-SY-BOOT` |
| Output | `transfer_gate`, `hardwired_inhibit`, `shutdown_req` | bool / discrete / discrete | Dual-inverted storage + comparator | `SWC-EN-WPT-RES`, `ECU-SY-SAFE` |
| Output | `fod_lod_fault_event`, `field_decay_ok`, `security_event` | uint16 enum + freeze frame / bool | Dem event, no secrets | Dem / `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ModFodLodRunnable` | 2 ms *(illustrative)*, highest priority | <= 200 us *(illustrative)* | Independent from RES core |
| `FieldDecayRunnable` | 5 ms *(illustrative)*, P1 | <= 120 us *(illustrative)* | Blocking restart until confirmed |

| Calibration item | Value | Status |
|---|---|---|
| `C_FOD_LOD_FTTI_MS` | *(to be derived from ISO 5474-4:2025 field-decay and EMF safety case; NOT a fixed 50 ms figure)* | Closes `G-D6-02` |
| `C_FIELD_DECAY_THRESHOLD` | *(illustrative, EMF survey dependent)* | ISO 5474-4:2025 / SAE J2954 EMF limits |
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| MOD/FOD metal object detected | Dedicated sensor channel + comparator | Inverter inhibit + field decay | `U3011` WPT FOD trip *(illustrative)*; `0x19`, DID `0xF1E4` *(illustrative)* |
| LOD living object detected | Independent LOD channel | Immediate inhibit + hard-wired shutdown + field decay | `U3012` WPT LOD trip *(illustrative)*; `0x19` with decay evidence |
| Field decay not confirmed | Residual magnetic field sensor | Block restart and keep inhibit latched | `U3013` Field decay failure *(illustrative)*; `0x31` decay self-test |
| ISO 15118-20 over TLS 1.2 / plaintext | TLS version + namespace check | Reject WPT session, no transfer gate | `U3014` TLS downgrade blocked *(illustrative)*; `0x19` security event |
| Config CRC / version invalid | CRC32 + monotonic counter | Inhibit resonant inverter | `U4011` Variant coding invalid *(illustrative)*; `0x2E` |
| OTA boot / signature failure | HSM signature + boot counter | Rollback previous verified slot | `U2101` Boot verification failed *(illustrative)* |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: fail-closed WPT transfer gate */
#include <stdint.h>
#include <stdbool.h>

typedef struct {
    bool     mod_clear;
    bool     fod_clear;
    bool     lod_clear;
    bool     aligned;
    bool     field_decayed;
    bool     e2e_valid;
    bool     inhibit_storage_ok;
} WptSafetyInputsType;

/* Returns true only when every independent safety predicate is satisfied. */
bool Wpt_ReleaseTransferGate(const WptSafetyInputsType *in)
{
    bool release = false;

    if (in != NULL) {
        release = in->mod_clear && in->fod_clear && in->lod_clear &&
                  in->aligned && in->field_decayed && in->e2e_valid &&
                  in->inhibit_storage_ok;
    }
    return release; /* any NULL or false input -> false (fail-closed) */
}
```

---
