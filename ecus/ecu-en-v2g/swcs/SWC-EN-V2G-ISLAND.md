# SWC-EN-V2G-ISLAND

**Parent ECU:** `ECU-EN-V2G`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2g.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2g.md).

### 6.2 `SWC-EN-V2G-ISLAND` — Diverse Anti-Islanding, Reverse-Power Interlock and Independent Grid Disconnect

**ID:** `SWC-EN-V2G-ISLAND` · **Partition:** AUTOSAR CP ASIL-D *(illustrative)* safety core plus independent hardware trip latch · **Responsibility:** combine passive EPS window/phase monitoring with active islanding detection (e.g. impedance or frequency drift injection *(assumption pending grid-code approval)*), enforce reverse-power interlock against charging, and own the dual-inverted grid-disconnect authority with hard-wired shutdown to `ECU-SY-SAFE`. Implements `REQ-V2G-SAF-001..003`, `REQ-V2G-PER-001`, `REQ-V2G-IF-002`.

**Diagram 9 — Block architecture (SWE.2):**

```mermaid
flowchart LR
    subgraph SWC["SWC-EN-V2G-ISLAND"]
        PASS["Passive EPS Window And ROCOF"]
        ACT["Active Islanding Detector"]
        REV["Reverse Power Interlock"]
        VOTE["Diverse Detection Arbitrator"]
        DUAL["Dual Inverted Enable Storage"]
        LATCH["Trip Latch And Reset Gate"]
    end
    GRID["SWC-EN-V2G-GRID"] -->|"EPS measurements and grid_state"| PASS
    GRID --> ACT
    CCM["ECU-EN-CCM CP PP State"] --> REV
    INV["ECU-EN-V2L Feedback"] --> REV
    PASS --> VOTE
    ACT --> VOTE
    REV --> VOTE
    VOTE --> DUAL
    DUAL --> LATCH
    CMP["Independent Comparator Trip"] --> LATCH
    WDG["Watchdog And PMIC"] --> LATCH
    LATCH -->|"hardwired grid disconnect"| RELAY["AC Grid Contactor Drivers"]
    LATCH -->|"hardwired shutdown"| SAFE["ECU-SY-SAFE"]
    LATCH -->|"E2E grid_trip_cmd"| INV
    LATCH --> DEM["Dem Trip Event"]
```

**Diagram 10 — Decision flowchart with explicit fail-safe branch (SWE.3):**

```mermaid
flowchart TD
    A["Enter export enable cage"] --> B{"Dual inverted enable words consistent?"}
    B -->|"no"| FS["Fail safe: clear enable latch and open grid contactor"]
    B -->|"yes"| C{"Passive EPS window and phase drift within limits?"}
    C -->|"no"| T["Anticipate trip: start diverse active detection"]
    C -->|"yes"| D{"Active detector and reverse power interlock clear?"}
    D -->|"no"| T
    D -->|"yes"| E{"Comparator and watchdog independent paths clear?"}
    E -->|"no"| FS
    E -->|"yes"| OK["Permit export enable for this cage only"]
    T --> F{"Islanding confirmed or timer expired?"}
    F -->|"yes"| L["Latch trip and require authorised reset"]
    F -->|"no"| FS
    L --> DEM["Dem event and freeze frame"]
    FS --> DEM
```

**Diagram 11 — Interaction sequence with fault injection (SWE.2 / SWE.3):**

```mermaid
sequenceDiagram
    participant GRID as "SWC-EN-V2G-GRID"
    participant PASS as "Passive EPS Detector"
    participant ACT as "Active Detector"
    participant LATCH as "Trip Latch"
    participant RELAY as "Grid Contactor Drivers"
    participant SAFE as "ECU-SY-SAFE"
    GRID->>PASS: "EPS RMS frequency and phase"
    GRID->>ACT: "Grid impedance drift injection window"
    PASS->>LATCH: "Passive anomaly flag"
    ACT->>LATCH: "Active islanding confidence flag"
    alt "diverse detection confirms EPS loss"
        LATCH->>LATCH: "Set trip latch and clear dual inverted enable"
        LATCH->>RELAY: "Hardwired open command"
        LATCH->>SAFE: "Hardwired HV shutdown request"
    else "comparator hardware trip injected"
        LATCH->>RELAY: "Hardware latch opens contactor independently"
        LATCH->>SAFE: "Hardwired shutdown"
    else "all checks clear"
        LATCH->>GRID: "Cage enable granted"
    end
```

**I/O, scheduling and calibration:** 1 ms *(illustrative)* cage, WCET <= 400 us *(illustrative)*, passive and active detection thresholds and active-injection parameters are region-specific *(assumption)* and require IEEE 1547-2018 / utility certification evidence; trip latch resets only in `SERVICE` with PARK, IG_OFF, contactors open and diagnostic `0x29` or authorised `0x27` privilege.
