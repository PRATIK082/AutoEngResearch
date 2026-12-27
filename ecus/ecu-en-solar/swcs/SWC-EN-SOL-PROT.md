# SWC-EN-SOL-PROT

**Parent ECU:** `ECU-EN-SOLAR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-solar.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-solar.md).

### 5.3 SWC-2: `SWC-EN-SOL-PROT` — Reverse-Blocking, Overcharge Cut-off and HV-Trickle Gate

**Responsibility:** Independent G2/G4 protection path. Fuses `ECU-EN-IBS` LV SOC/voltage, `ECU-EN-PWR` shed level and optional `ECU-PT-BMS` HV acceptance with PV availability; enforces reverse-blocking, hardware comparator LV overvoltage cut-off, chassis leakage detection and dual-circuit HV-trickle gating. Implements `REQ-SOL-SAF-001..003`, `REQ-SOL-PER-001`, `REQ-SOL-FUN-001..003`, `REQ-SOL-IF-001`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph IN["E2E Protected Supply Inputs"]
        IBS["ECU-EN-IBS lv_soc lv_bus_v"]
        PWR["ECU-EN-PWR shed_level"]
        BMS["ECU-PT-BMS hv_charge_acceptance"]
        MP["SWC-EN-SOL-MPPT available_power"]
    end
    subgraph HW["Protection Hardware"]
        REV["Reverse Blocking Element"]
        CMP["Comparator Overvoltage Cut Off"]
        LEK["PV Chassis Leakage Sense"]
    end
    subgraph SWC["SWC-EN-SOL-PROT"]
        E2E["E2E And SecOC Check"]
        LVACC["LV Charge Acceptance Evaluator"]
        HVG["Dual Circuit HV Gate"]
        CUTOFF["Cut Off And Reverse Block Latch"]
        COREQ["Comparator Consistency Check"]
    end
    IBS --> E2E
    PWR --> E2E
    BMS --> E2E
    MP --> LVACC
    E2E --> LVACC
    E2E --> HVG
    LVACC --> CUTOFF
    HVG --> CUTOFF
    COREQ --> CUTOFF
    CMP --> COREQ
    LEK --> COREQ
    REV --> CUTOFF
    CUTOFF -->|"pv_enable and string_isolate"| EFUSE["ECU-EN-EFUSE And Buck Boost"]
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Evaluate LV charge acceptance and hardware cut off"] --> B{"LV bus voltage below comparator cut off?"}
    B -->|"no"| Z["FAIL_SAFE Hardware PV cut off and reverse blocking latch"]
    B -->|"yes"| C{"E2E valid on lv_soc shed_level and power_mode?"}
    C -->|"no"| Z
    C -->|"yes"| D{"LV battery acceptance and PV leakage clear?"}
    D -->|"no"| Z
    D -->|"yes"| E{"HV trickle option requested?"}
    E -->|"no"| F["Release LV only PV feed"]
    E -->|"yes"| G{"LV buffer above HV transfer threshold and BMS acceptance valid?"}
    G -->|"no"| F
    G -->|"yes"| H["Release gated HV trickle feed"]
    Z --> DEM["Latch DTC with freeze frame"]
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant IBS as "ECU-EN-IBS"
    participant PWR as "ECU-EN-PWR"
    participant PROT as "SWC-EN-SOL-PROT"
    participant CMP as "Comparator Overvoltage"
    participant EFUSE as "ECU-EN-EFUSE"
    participant DIA as "Dem"
    IBS->>PROT: "lv_soc and lv_bus_v E2E"
    PWR->>PROT: "shed_level E2E"
    PROT->>PROT: "Check LV acceptance and reverse blocking"
    PROT->>EFUSE: "PV feed enable"
    Note over CMP,PROT: "Fault injection: 12 V bus overvoltage"
    CMP->>PROT: "Hardware cut off trip"
    PROT->>EFUSE: "String isolate and reverse block latch"
    PROT->>DIA: "Latch U3011 with freeze frame"
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "BLOCKED Reverse Block Active" as BLK
    state "LV_FEED Enabled" as LVF
    state "SHED_LIMITED" as SHD
    state "HV_TRICKLE Gated" as HVF
    state "CUT_OFF Latched" as CUT
    [*] --> BLK
    BLK --> LVF : "LV voltage below cut off and E2E valid"
    LVF --> SHD : "shed_level raised"
    SHD --> LVF : "shed_level cleared"
    LVF --> HVF : "Dual circuit option and both acceptance gates valid"
    HVF --> LVF : "HV acceptance closed"
    BLK --> CUT : "Comparator overvoltage or leakage trip"
    LVF --> CUT : "Overvoltage or E2E loss"
    SHD --> CUT : "Comparator trip or E2E loss"
    HVF --> CUT : "LV or HV charge acceptance violated"
    CUT --> BLK : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `lv_soc`, `lv_bus_v`, `shed_level`, `power_mode`, `hv_charge_acceptance` | % / V / enum / enum / bool | E2E CRC + counter + SecOC on safety frames | `ECU-EN-IBS`, `ECU-EN-PWR`, `ECU-PT-BMS` |
| Input | `mppt_duty`, `solar_available_power`, `comparator_trip`, `leakage_flag` | per-mille / W / bool / bool | Hardware comparator + ADC plausibility | `SWC-EN-SOL-MPPT`, PV protection hardware |
| Output | `pv_enable`, `string_isolate`, `hv_trickle_gate`, `cut_off_state` | bool / discrete / bool / enum | Dual-inverted storage + comparator | `ECU-EN-EFUSE`, buck/boost, optional HV DC-DC |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ProtectionRunnable` | 10 ms *(illustrative)*, highest application priority | <= 150 us *(illustrative)* | No blocking network wait; comparator independent |
| `HvTrickleGateRunnable` | 100 ms *(illustrative)*, P2 | <= 100 us *(illustrative)* | LV-buffer-first state check |

| Calibration item | Value | Status |
|---|---|---|
| `C_LV_CUTOFF_V` | *(illustrative, battery supplier charge ceiling)* | ISO 16750-2 Code A 6–16 V operating range |
| `C_HV_TRICKLE_LV_SOC_MIN_PCT` | > 90 *(sourced demonstrator example, not normative)* | [VIPV HV-feed demonstration](https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516) accessed 2026-12-26 |
| `C_HV_TRICKLE_HV_SOC_MAX_PCT` | < 98 *(sourced demonstrator example, not normative)* | [VIPV HV-feed demonstration](https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516) accessed 2026-12-26 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| LV overvoltage or reverse current | Comparator + reverse-blocking sense | Hardware cut-off and string isolation | `U3011` LV overcharge cut-off *(illustrative)*; `0x19`, DID `0xF1F3` *(illustrative)* |
| PV chassis leakage or hot-spot | Leakage / thermal channel | String isolation via `ECU-EN-EFUSE` | `U3012` PV insulation fault *(illustrative)* |
| `ECU-EN-IBS` E2E loss | CRC/counter/timeout | PV converter inhibit | `U3013` LV supervision lost *(illustrative)*; `0x19` |
| Comparator vs software cut-off mismatch | Dual-inverted storage readback | Permanent inhibit until service reset | `U3014` Cut-off consistency fault *(illustrative)*; `0x31` self-test |
