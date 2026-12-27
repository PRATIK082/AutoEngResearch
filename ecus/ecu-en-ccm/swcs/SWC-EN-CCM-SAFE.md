# SWC-EN-CCM-SAFE

**Parent ECU:** `ECU-EN-CCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ccm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ccm.md).

### 5.3 SWC-2: `SWC-EN-CCM-SAFE` — Lock, HVIL, Port Thermal and Hardware Inhibit

**Responsibility:** Independent G2/G4 safety supervisor. Controls and verifies the charge-port lock actuator, monitors the dual-channel HVIL loop, port thermistor and drain sense, cross-checks pilot predicates, and drives the hardware contactor-inhibit latch plus hard-wired `ECU-SY-SAFE` shutdown within FTTI < 20 ms *(illustrative)*. Implements `REQ-CCM-SAF-001..003`, `REQ-CCM-PER-001`, `REQ-CCM-ENV-003`, `REQ-CCM-FUN-002..003`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["Port And Interlock Hardware"]
        LOCKM["Port Lock Motor And Position Sense"]
        HVILA["HVIL Channel A And B"]
        THERM["Port Thermistor And Drain Sense"]
        CMP["Comparator Hardware Trip"]
    end
    subgraph SWC["SWC-EN-CCM-SAFE"]
        LOCKC["Lock Control And Plausibility"]
        HVILE["Dual HVIL Evaluator"]
        ENVG["Thermal And Ingress Monitor"]
        GATE["Multi Party Enable Gate"]
        INH["Dual Inverted Inhibit Latch"]
    end
    LOCKM --> LOCKC
    HVILA --> HVILE
    THERM --> ENVG
    PIL["SWC-EN-CCM-PILOT"] --> GATE
    ISO["ECU-EN-ISO15118 Authorisation"] --> GATE
    BMS["ECU-PT-BMS Envelope"] --> GATE
    LOCKC --> GATE
    HVILE --> GATE
    ENVG --> GATE
    GATE --> INH
    INH -->|"hardwired enable and trip"| HVJB["ECU-PT-HV-JB And ECU-SY-SAFE"]
    CMP -->|"independent comparator trip"| HVJB
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Evaluate all HV enable predicates"] --> B{"HVIL channels A and B agree and closed?"}
    B -->|"no"| Z["FAIL_SAFE Latch off and hardwired contactor inhibit"]
    B -->|"yes"| C{"Port lock confirmed closed and PP valid?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Port temperature and drain sense within limits?"}
    D -->|"no"| Y["Derate then trip if threshold exceeded"]
    D -->|"yes"| E{"Pilot valid and EVCC authorisation and BMS envelope valid?"}
    E -->|"no"| Z
    E -->|"yes"| F{"Dual inverted enable storage consistent?"}
    F -->|"no"| Z
    F -->|"yes"| G["Release hardware gate and monitor continuously"]
    Y --> Z
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant DRV as "Driver And Plug"
    participant LOCK as "Lock Actuator"
    participant HVIL as "Dual HVIL Loop"
    participant SAFE as "SWC-EN-CCM-SAFE"
    participant PIL as "SWC-EN-CCM-PILOT"
    participant HVJB as "ECU-PT-HV-JB"
    participant SYSAFE as "ECU-SY-SAFE"
    participant DIA as "SWC-EN-CCM-DIAG"
    DRV->>LOCK: "Insert connector and request lock"
    LOCK->>SAFE: "lock_position_closed feedback"
    HVIL->>SAFE: "channel A and B continuity"
    PIL->>SAFE: "cp_state and pp_state E2E"
    SAFE->>SAFE: "Dual inverted enable consistency check"
    SAFE->>HVJB: "Contactor enable release"
    Note over HVIL,SAFE: "Fault injection: HVIL channel A opens"
    HVIL->>SAFE: "channel A open channel B closed"
    SAFE->>HVJB: "Hardware latch off within FTTI illustrative"
    SAFE->>SYSAFE: "Hardwired HV shutdown request"
    SAFE->>DIA: "Latch HVIL mismatch DTC and freeze frame"
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "UNLOCKED No Connector" as UNL
    state "LOCKING Actuator Moving" as LCKG
    state "LOCKED Interlock Closed" as LCKD
    state "ENABLED Gate Released" as EN
    state "DERATE Port Thermal" as DER
    state "FAULT_SAFE Inhibit Latched" as FLT
    [*] --> UNL
    UNL --> LCKG : "PP valid and lock command"
    LCKG --> LCKD : "Position feedback and HVIL closed"
    LCKD --> EN : "All predicates and dual storage valid"
    EN --> DER : "Port temperature above derate start illustrative"
    DER --> EN : "Temperature recovered"
    LCKG --> FLT : "Lock stall or HVIL mismatch"
    LCKD --> FLT : "Comparator trip or drain ingress"
    EN --> FLT : "HVIL open or PP invalid or E2E loss"
    DER --> FLT : "Overtemperature cut-off"
    FLT --> UNL : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `cp_state`, `cp_limit_a`, `pp_state`, `pilot_valid` | enum / A / enum / bool | E2E CRC + SecOC | `SWC-EN-CCM-PILOT` |
| Input | `evcc_authorisation`, `bms_charge_limit_a`, `power_mode` | bool / A / enum | E2E + range/plausibility | `ECU-EN-ISO15118`, `ECU-PT-BMS`, `ECU-EN-PWR` |
| Input | `hvil_a`, `hvil_b`, `lock_pos`, `port_temp`, `drain_state` | bool / degC / enum | Dual-channel comparison + ADC plausibility | Port hardware |
| Output | `hv_enable_discrete`, `shutdown_req_discrete`, `gate_predicate` | discrete / bool | Dual-inverted storage + comparator backup | `ECU-PT-HV-JB`, `ECU-SY-SAFE`, `ECU-EN-OBC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `InterlockRunnable` | 5 ms *(illustrative)*, highest application priority | <= 200 us *(illustrative)* | Dedicated safety core, no Ethernet wait |
| `LockControlRunnable` | 20 ms *(illustrative)*, P2 | <= 250 us *(illustrative)* | Bounded actuator timeout |
| `InhibitWatchRunnable` | 2 ms *(illustrative)*, P1 | <= 100 us *(illustrative)* | Dual-inverted storage readback |

| Calibration item | Value | Status |
|---|---|---|
| `C_FTTI_HVIL_MS` | < 20 *(illustrative)* | `REQ-CCM-PER-001`, pending OEM HARA |
| `C_PORT_DERATE_START_C` | *(illustrative, port supplier calibration)* | `REQ-CCM-ENV-003` |
| `C_ISO_MIN_DC_OHM_PER_V` / `C_ISO_MIN_AC_OHM_PER_V` | 100 / 500 | Normative: [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26 |
| `C_LOCK_STALL_TIMEOUT_MS` | *(illustrative)* | Port actuator qualification |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| HVIL channel mismatch or open during charge | Dual-channel comparator + software readback | Hardware latch-off + `ECU-SY-SAFE` request | `U2011` HVIL mismatch *(illustrative)*; `0x19` freeze frame |
| Port lock stall or false-open | Position feedback vs command timeout | Inhibit contactor enable, lock retry limited | `U2012` Port lock fault *(illustrative)*; `0x31` lock self-test |
| Port overtemperature or drain ingress | Thermistor / drain ADC plausibility | Derate then inhibit | `U2013` Port thermal or ingress *(illustrative)*; `0x22` DID `0xF1C3` *(illustrative)* |
| Dual-inverted enable mismatch | Independent storage comparison | Permanent inhibit until service reset | `U2014` Safety enable mismatch *(illustrative)*; `0x31` inhibit self-test |
