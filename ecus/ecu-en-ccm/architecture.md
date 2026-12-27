# ECU-EN-CCM Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ccm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ccm.md).

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The CCM software is partitioned into three AUTOSAR CP SWCs on the `ZCU-RR` safety MCU. `SWC-EN-CCM-PILOT` owns CP/PP decode and IEC 61851-1 current-limit derivation plus the bounded EVCC ceiling interface. `SWC-EN-CCM-SAFE` owns port lock, HVIL, thermal/drain supervision and hardware contactor inhibit with authority to assert `ECU-SY-SAFE`. `SWC-EN-CCM-DIAG` owns Dem/Dcm, `0x29` Authentication boundary, SecOC key handles and authenticated OTA staging.

**Diagram 5 — End-to-end plug-in, PnC session and CP fault injection** (traces `UC-CCM-001`, `UC-CCM-002`, `UC-CCM-004`, `REQ-EN-SEC-001`):

```mermaid
sequenceDiagram
    participant DRV as "Driver And Connector"
    participant PIL as "SWC-EN-CCM-PILOT"
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant SAFE as "SWC-EN-CCM-SAFE"
    participant HVJB as "ECU-PT-HV-JB"
    participant OBC as "ECU-EN-OBC"
    participant DIA as "SWC-EN-CCM-DIAG"
    DRV->>PIL: "Insert connector and close lock"
    PIL->>PIL: "Sample CP state B C and PP resistance per IEC 61851-1"
    PIL->>SAFE: "pp_state cp_duty lock_state E2E SecOC"
    PIL->>ISO: "CP 5 percent duty digital comms required"
    ISO->>ISO: "EVCC TLS 1.3 mutual X.509 auth with SECC"
    ISO->>PIL: "Bounded AC or AC_BPT signed current ceiling"
    SAFE->>HVJB: "HVIL valid and hardware enable released"
    SAFE->>OBC: "cp_limit_a and gate predicate E2E"
    Note over PIL,SAFE: "Fault injection: CP drops to state E during charge"
    PIL->>SAFE: "cp_state E and cp_limit_a zero"
    SAFE->>HVJB: "Hardware contactor inhibit within FTTI illustrative"
    SAFE->>DIA: "Report CP fault DTC with freeze frame"
    DIA->>ISO: "Session stop notification and neutral event log"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-CCM-FUN-001`, `REQ-CCM-SAF-001`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "STANDBY Pilot Sense" as STBY
    state "PRESENT PP And Lock Valid" as PRES
    state "AUTH EVCC TLS Profile" as AUTH
    state "GATE_RELEASED HVIL Valid" as GATE
    state "CHARGE_LIMITED CP Dynamic" as CHG
    state "V2L_EXPORT Adapter Interlock" as V2L
    state "FAULT_SAFE Inhibit" as SAFE
    state "SERVICE UDS Session" as DIAG
    [*] --> SLEEP
    SLEEP --> STBY : "Wake on plug or CP edge"
    STBY --> PRES : "CP state B and PP coding valid and lock closed"
    PRES --> AUTH : "CP 5 percent duty or digital session requested"
    AUTH --> GATE : "Signed ceiling and BMS envelope valid"
    GATE --> CHG : "HVIL closed and contactors closed"
    CHG --> V2L : "V2L adapter authorised and AC charge inhibited"
    V2L --> CHG : "Adapter removed and mode returns"
    CHG --> GATE : "CP duty reduced and current ramped down"
    GATE --> PRES : "Session complete and current zero"
    PRES --> SAFE : "PP out of range or lock open or port overtemp"
    AUTH --> SAFE : "TLS 1.2 downgrade on -20 or auth timeout"
    GATE --> SAFE : "HVIL open or isolation breach"
    CHG --> SAFE : "CP state E F or E2E loss or drain ingress"
    V2L --> SAFE : "Adapter interlock loss or export fault"
    SAFE --> DIAG : "UDS 0x29 unlocked and HV contactors open"
    DIAG --> STBY : "Fault cleared and service reset"
    SAFE --> [*] : "Vehicle off and DTC latched"
```

### 5.2 SWC-1: `SWC-EN-CCM-PILOT` — CP/PP Decode and Ceiling Arbitration

**Responsibility:** Samples CP voltage state and 1 kHz PWM duty/frequency, decodes PP resistance coding per IEC 61851-1 Annex B, derives the analogue CP current ceiling and arbitrates it with the bounded signed ceiling from `ECU-EN-ISO15118` (EVCC). Implements `REQ-CCM-FUN-001..003`, `REQ-CCM-PER-002..003`, `REQ-CCM-SEC-001`, `REQ-CCM-IF-001..003`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["MCAL And Analogue"]
        CPADC["CP Voltage And PWM Capture"]
        PPADC["PP Resistance ADC"]
    end
    subgraph SWC["SWC-EN-CCM-PILOT"]
        CPDEC["CP State And Duty Decoder"]
        PPDEC["PP Coding Decoder"]
        LIMIT["IEC 61851-1 Current Map"]
        ARB["Analogue And EVCC Ceiling Arbiter"]
        TLSCHK["EVCC TLS Profile Guard"]
        E2E["E2E And SecOC Wrapper"]
    end
    CPADC --> CPDEC
    PPADC --> PPDEC
    CPDEC --> LIMIT
    PPDEC --> ARB
    LIMIT --> ARB
    ISO["ECU-EN-ISO15118 EVCC"] --> TLSCHK
    TLSCHK --> ARB
    ARB --> E2E
    E2E --> OUT["RTE Port To SWC-EN-CCM-SAFE And ECU-EN-OBC"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Sample CP voltage duty frequency and PP resistance"] --> B{"CP frequency within 1 kHz plus minus 5 percent?"}
    B -->|"no"| Z["FAIL_SAFE cp_limit_a zero and request SAFE inhibit"]
    B -->|"yes"| C{"CP state B or C and PP coding valid?"}
    C -->|"no"| Z
    C -->|"yes"| D["Derive analogue I_cp from IEC 61851-1 Table A.8"]
    D --> E{"5 percent duty digital communication required?"}
    E -->|"no"| H["Use analogue I_cp as ceiling"]
    E -->|"yes"| F{"EVCC TLS profile matches namespace?"}
    F -->|"-20 over TLS 1.2 or plaintext"| Z
    F -->|"-20 TLS 1.3 or -2 TLS 1.2"| G["Use min I_cp and signed EVCC ceiling"]
    G --> H
    H --> I{"Duty step within response window?"}
    I -->|"no"| Z
    I -->|"yes"| J["Publish E2E protected cp_limit_a and cp_state"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant HW as "CP PP Analogue"
    participant DEC as "CP And PP Decoders"
    participant MAP as "IEC 61851-1 Current Map"
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant ARB as "Ceiling Arbiter"
    participant SAFE as "SWC-EN-CCM-SAFE"
    HW->>DEC: "CP voltage state and duty plus PP resistance"
    DEC->>MAP: "valid duty percentage"
    MAP->>ARB: "analogue cp_limit_a"
    ISO->>ARB: "signed_evce_limit tls_version namespace"
    ARB->>ARB: "Reject -20 over TLS 1.2 and clamp ceiling"
    ARB->>SAFE: "cp_limit_a cp_state E2E SecOC"
    alt "CP frequency out of window or PP invalid"
        DEC->>SAFE: "cp_limit_a zero and pilot_fault"
        SAFE->>SAFE: "Hardware contactor inhibit"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE No Pilot" as IDLE
    state "STATE_B Connected" as B
    state "STATE_C Ready" as C
    state "DIGITAL_COMM 5 Percent" as DIG
    state "LIMIT_ACTIVE" as ACT
    state "PILOT_FAULT" as ERR
    [*] --> IDLE
    IDLE --> B : "CP state B and PP valid"
    B --> C : "CP state C and lock closed"
    C --> DIG : "5 percent duty detected"
    C --> ACT : "Analogue duty 10 to 97 percent"
    DIG --> ACT : "EVCC TLS profile valid and signed ceiling"
    ACT --> C : "Session stop and duty returns"
    IDLE --> ERR : "CP state E F or PP short"
    B --> ERR : "PP out of range or duty invalid"
    C --> ERR : "Frequency out of window"
    DIG --> ERR : "TLS 1.2 downgrade on -20"
    ACT --> ERR : "CP state E F or dynamic duty violation"
    ERR --> IDLE : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `cp_v`, `cp_duty`, `cp_freq`, `pp_ohm` | V / % / Hz / ohm, 12-bit ADC scaled | ADC plausibility + range + dual-sense | MCAL ADC / analogue front end |
| Input | `signed_evce_limit_a`, `tls_version`, `app_namespace` | A / enum / enum | TLS 1.3 for `-20`, TLS 1.2 for `-2`, HSM-bound | `ECU-EN-ISO15118` via G3→G2 gateway |
| Output | `cp_state`, `cp_limit_a`, `pp_state`, `pilot_valid` | enum / A / enum / bool | E2E CRC + counter, SecOC MAC | `SWC-EN-CCM-SAFE`, `ECU-EN-OBC`, `ECU-EN-WPT` |
| Output | `pilot_fault_event`, `tls_profile_event` | uint16 enum | Dem event, no secrets | `SWC-EN-CCM-DIAG` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `CpCaptureRunnable` | 2 ms *(illustrative)*, P1 | <= 120 us *(illustrative)* | Hardware timer capture, bounded ISR |
| `PpDecodeRunnable` | 10 ms *(illustrative)*, P2 | <= 80 us *(illustrative)* | Fixed-point resistance lookup |
| `CeilingArbiterRunnable` | 10 ms *(illustrative)* plus immediate on CP edge, P1 | <= 200 us *(illustrative)* | Double-buffered inputs, no blocking network wait |

| Calibration item | Value | Status |
|---|---|---|
| `C_CP_FREQ_MIN_HZ` / `C_CP_FREQ_MAX_HZ` | 950 / 1050 *(illustrative from (1 ± 5) kHz)* | [IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf) accessed 2026-12-26 |
| `C_CP_DUTY_DIGITAL_PCT` | 5 *(3..7 window)* | [IEC 61851-1:2017](https://webstore.iec.ch/en/publication/33644) accessed 2026-12-26 |
| `C_CP_DEBOUNCE_MS` | <= 20 *(illustrative)* | Align `REQ-CCM-PER-002` |
| `C_EVCC_TLS_MIN_20` | TLS 1.3 (`[V2G20-1264]`) | Sourced; `-20` never over TLS 1.2 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| CP frequency out of window / duty invalid | Timer capture + range check | `cp_limit_a = 0`, hardware inhibit | `U1011` CP pilot invalid *(illustrative)*; `0x19`, DID `0xF1C1` *(illustrative)* |
| PP resistance out of cable-coding range | Dual-range ADC plausibility | Inhibit contactor enable | `U1012` PP coding invalid *(illustrative)*; `0x22` DID `0xF1C2` *(illustrative)* |
| ISO 15118-20 offered over TLS 1.2 / plaintext | TLS version + namespace cross-check | Reject ceiling, hold analogue-only or safe state | `U1013` TLS profile downgrade *(illustrative)*; `0x19` security event |
| EvCC signed ceiling exceeds CP limit | Min-envelope check | Clamp to min and flag mismatch | `U1014` Ceiling conflict *(illustrative)*; `0x31` self-test |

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

### 5.4 SWC-3: `SWC-EN-CCM-DIAG` — Diagnostics, Security Boundary and OTA Staging

**Responsibility:** Owns Dem event reporting with freeze frame, UDS `0x10`/`0x14`/`0x19`/`0x22`/`0x27`/`0x29`/`0x2E`/`0x31`, `0x29` Authentication boundary (distinct from legacy `0x27` SecurityAccess), SecOC freshness key handles, authenticated calibration CRC/version and A/B OTA rollback coordination. Implements `REQ-CCM-DIA-001..003`, `REQ-CCM-SEC-002..003`, `REQ-CCM-CFG-003`, `REQ-CCM-FUN-003`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph EXT["Diagnostic And Update Boundaries"]
        TEST["DoIP Tester"]
        HSM["ECU-SY-HSM"]
        BOOT["ECU-SY-BOOT"]
    end
    subgraph SWC["SWC-EN-CCM-DIAG"]
        DCM["Dcm Service Dispatcher"]
        AUTH["UDS 0x29 Authentication Gate"]
        DEM["Dem Event And Freeze Frame"]
        CFG["Authenticated Config CRC"]
        OTA["A B Slot Staging And Rollback"]
        SEC["SecOC Freshness And Monitor"]
    end
    TEST --> DCM
    DCM --> AUTH
    AUTH -->|"HSM challenge response"| HSM
    DCM --> DEM
    DCM --> CFG
    DCM --> OTA
    OTA --> BOOT
    SEC --> DEM
    CFG -->|"config_valid"| SAFE["SWC-EN-CCM-SAFE"]
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive UDS request over DoIP"] --> B{"HV contactors open and PARK and IG_OFF?"}
    B -->|"no"| N["Return NRC 0x22 conditions not correct and inhibit routine"]
    B -->|"yes"| C{"Service requires elevated privilege?"}
    C -->|"no"| D["Allow 0x19 and 0x22 read services"]
    C -->|"yes"| E{"UDS 0x29 Authentication via HSM passed?"}
    E -->|"no"| Z["FAIL_SAFE Deny 0x2E 0x31 and log security event"]
    E -->|"yes"| F{"Config CRC and monotonic version valid?"}
    F -->|"no"| Y["Inhibit HV enable and latch U4011"]
    F -->|"yes"| G["Execute 0x2E or 0x31 or A B OTA staging"]
    Y --> Z
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant TST as "DoIP Tester"
    participant DCM as "Dcm Dispatcher"
    participant AUTH as "UDS 0x29 Gate"
    participant HSM as "ECU-SY-HSM"
    participant SAFE as "SWC-EN-CCM-SAFE"
    participant DEM as "Dem"
    TST->>DCM: "0x31 RoutineControl lock self test"
    DCM->>DCM: "Check PARK IG_OFF contactors open"
    DCM->>AUTH: "Privilege check"
    AUTH->>HSM: "Challenge response verification"
    HSM-->>AUTH: "Authentication passed"
    AUTH->>DCM: "Unlock routine"
    DCM->>SAFE: "Request lock self test"
    alt "Contactors closed or 0x29 failed"
        DCM->>TST: "NRC 0x22 or 0x34"
        DCM->>DEM: "Log security or precondition event"
    end
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "DEFAULT Session" as DEF
    state "EXTENDED Session" as EXT
    state "AUTH_PENDING 0x29 Challenge" as AP
    state "AUTH_UNLOCKED" as UNL
    state "ROUTINE_ACTIVE" as RUN
    state "OTA_STAGED A B" as OTA
    state "SECURITY_LOCKED" as LCK
    [*] --> DEF
    DEF --> EXT : "0x10 DiagnosticSessionControl"
    EXT --> AP : "Elevated service requested"
    AP --> UNL : "HSM challenge response valid"
    AP --> LCK : "Authentication failed"
    UNL --> RUN : "0x31 routine with HV open"
    UNL --> OTA : "Signed A B image staged"
    RUN --> EXT : "Routine complete"
    OTA --> DEF : "Boot rollback or slot switch"
    LCK --> DEF : "Session timeout and event latched"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `uds_request`, `ota_image`, `config_item` | UDS PDU / signed blob / CRC struct | DoIP + `0x29` Authentication + HSM signature | Tester / `ECU-SY-BOOT` |
| Input | `fault_event`, `tls_profile_event`, `secoc_fault` | Dem event ID + freeze frame | Debounce + counter | `SWC-EN-CCM-PILOT`, `SWC-EN-CCM-SAFE` |
| Output | `config_valid`, `diagnostic_inhibit` | bool / bool | CRC + monotonic version | `SWC-EN-CCM-SAFE`, `SWC-EN-CCM-PILOT` |
| Output | `security_event` | uint16 enum | No key or billing secret payload | `ECU-SY-SOC` via gateway |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `DcmDispatchRunnable` | Event-driven, P3 | <= 1 ms *(illustrative)* | Non-blocking HSM calls |
| `DemReportRunnable` | 100 ms *(illustrative)* | <= 150 us *(illustrative)* | Freeze frame ring buffer, fixed size |
| `ConfigCheckRunnable` | On boot + on `0x2E`, P2 | <= 300 us *(illustrative)* | CRC32 + version monotonic check |

| Calibration item | Value | Status |
|---|---|---|
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` SecurityAccess legacy only | ISO 14229-1:2026 baseline, [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) |
| `C_OTA_PRECOND_SOC_PCT` | >= 30 *(illustrative)* | `REQ-EN-SEC-004` |
| `C_OTA_PRECOND_LV_V` | >= 12.4 *(illustrative)* | `REQ-EN-SEC-004` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Variant coding CRC or version invalid | CRC32 + monotonic counter | Inhibit HV enable, default safe gate | `U4011` Variant coding invalid *(illustrative)*; `0x2E` authenticated rewrite |
| OTA boot / signature verification failure | HSM signature + boot counter | Rollback previous verified slot | `U2101` Boot verification failed *(illustrative)* |
| SecOC freshness or replay fault | Counter + MAC verification | Discard command, inhibit on repeated loss | `U4012` SecOC authentication failure *(illustrative)* |
| UDS routine requested while HV live | Contactor + current-zero precondition | NRC `0x22`, no routine execution | Diagnostic log entry only |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: bounded, no dynamic memory, explicit init */
#include <stdint.h>
#include <stdbool.h>

#define CCM_CP_FREQ_MIN_HZ 950U   /* illustrative: 1 kHz +/- 5 % */
#define CCM_CP_FREQ_MAX_HZ 1050U  /* illustrative */

typedef struct {
    uint16_t duty_pct;
    uint16_t freq_hz;
    uint8_t  cp_state;
    bool     pp_valid;
} CcmPilotType;

/* Returns false and forces zero ceiling on any invalid pilot input. */
bool Ccm_DeriveCpLimit(const CcmPilotType *pilot, uint16_t *limit_a)
{
    bool ok = false;
    uint16_t lim = 0U;

    if ((pilot != NULL) && (limit_a != NULL)) {
        if ((pilot->freq_hz >= CCM_CP_FREQ_MIN_HZ) &&
            (pilot->freq_hz <= CCM_CP_FREQ_MAX_HZ) &&
            pilot->pp_valid) {
            if ((pilot->duty_pct >= 10U) && (pilot->duty_pct <= 85U)) {
                lim = (uint16_t)((30U * pilot->duty_pct) / 50U); /* D x 0.6 A */
                ok = true;
            } else if ((pilot->duty_pct > 85U) && (pilot->duty_pct <= 96U)) {
                lim = (uint16_t)((5U * (pilot->duty_pct - 64U)) / 2U); /* (D-64) x 2.5 A */
                ok = true;
            } else if ((pilot->duty_pct > 96U) && (pilot->duty_pct <= 97U)) {
                lim = 80U;
                ok = true;
            } else {
                lim = 0U; /* 5 % digital comms or out-of-range -> no analogue ceiling */
            }
        }
        *limit_a = lim;
    }
    return ok;
}
```

---
