# SWC-EN-WPTFOD-INH

**Parent ECU:** `ECU-EN-WPTFOD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wptfod.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wptfod.md).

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
