# SWC-EN-V2G-GRID

**Parent ECU:** `ECU-EN-V2G`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2g.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2g.md).

### 6.1 `SWC-EN-V2G-GRID` — EPS Acquisition, IEEE 1547-2018 Interconnection and P/Q Setpoint Arbitration

**ID:** `SWC-EN-V2G-GRID` · **Partition:** AUTOSAR CP ASIL-D *(illustrative)* safety core, 1 ms *(illustrative)* task · **Responsibility:** acquire isolated EPS voltage, frequency and phase angle; evaluate regional voltage/frequency ride-through versus trip windows; compute active/reactive setpoints under the single-authority ceiling; enforce HVIL, isolation and BMS/thermal envelopes. Implements `REQ-V2G-FUN-002`, `REQ-V2G-SAF-001`, `REQ-V2G-PER-001..002`, `REQ-V2G-IF-002`, `REQ-V2G-CFG-002`.

**Diagram 6 — Block architecture (SWE.2):**

```mermaid
flowchart LR
    subgraph HW["Isolated EPS Front End"]
        ADC["EPS Voltage And Current ADC"]
        ZC["Zero Crossing Comparator"]
    end
    subgraph SWC["SWC-EN-V2G-GRID"]
        FILT["Bounded Median And RMS"]
        PLL["Phase Locked Loop"]
        RT["Ride Through And Trip Evaluator"]
        ARB["Single Authority P Q Arbiter"]
        CFG["Authenticated Grid Profile Reader"]
        MON["Isolation And HVIL Plausibility"]
    end
    ADC --> FILT
    ZC --> PLL
    FILT --> RT
    PLL --> RT
    CFG --> RT
    CFG --> ARB
    MON --> ARB
    RT --> ARB
    ARB -->|"p_setpoint q_setpoint grid_state"| ISL["SWC-EN-V2G-ISLAND"]
    DER["SWC-EN-V2G-DER"] -->|"signed P Q ceiling"| ARB
    BMS["ECU-PT-BMS And ECU-EN-TSUP"] -->|"E2E limits"| ARB
    RT -->|"trip flags and freeze frame"| DEM["Dem Event Port"]
```

**Diagram 7 — Decision flowchart with explicit fail-safe branch (SWE.3):**

```mermaid
flowchart TD
    A["Acquire EPS RMS voltage frequency and phase"] --> B{"ADC plausibility and range valid?"}
    B -->|"no"| FS["Fail safe: zero export and assert trip latch"]
    B -->|"yes"| C{"Grid profile CRC and version valid?"}
    C -->|"no"| FS
    C -->|"yes"| D{"EPS inside certified ride through category?"}
    D -->|"no"| TRIP["Trip: disconnect and latch fault"]
    D -->|"yes"| E{"HVIL closed and isolation above floor?"}
    E -->|"no"| FS
    E -->|"yes"| F{"BMS and thermal ceilings valid E2E?"}
    F -->|"no"| FS
    F -->|"yes"| G["Compute min of signed DER BMS thermal and grid PQ ceilings"]
    G --> DER["Publication To SWC-EN-V2G-ISLAND"]
    FS --> DEM["Dem event and freeze frame"]
    TRIP --> DEM
```

**Diagram 8 — Interaction sequence (SWE.2 / SWE.3):**

```mermaid
sequenceDiagram
    participant ADC as "EPS ADC Front End"
    participant PLL as "Phase Locked Loop"
    participant RT as "Ride Through Evaluator"
    participant ARB as "P Q Arbiter"
    participant ISL as "SWC-EN-V2G-ISLAND"
    ADC->>PLL: "Filtered voltage samples and zero crossings"
    PLL->>RT: "EPS frequency phase angle and ROCOF estimate"
    RT->>RT: "Compare against active regional ride through curve"
    alt "inside ride through window"
        RT->>ARB: "grid_state synchronized and volt var request"
        ARB->>ISL: "bounded p_setpoint q_setpoint and enable request"
    else "outside ride through window"
        RT->>ISL: "grid trip flags and immediate disconnect request"
        RT->>ARB: "zero P Q ceiling"
    end
```

**I/O and failure modes:** Inputs `eps_v_rms`, `eps_freq_hz`, `eps_phase`, `grid_profile_crc`, `bms_discharge_limit`, `derate_ceiling`, `hvil_state`, `isolation_r`; outputs `p_setpoint`, `q_setpoint`, `grid_trip_flags`, `grid_state`. Comparator trip on ADC saturation or PLL divergence; watchdog expiry drives dual-inverted enable invalid; fail-silent on invalid E2E CRC.
