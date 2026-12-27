# ECU-EN-OBC Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-obc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-obc.md).

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The OBC software is partitioned into four AUTOSAR Classic SWCs on the G1 safety MCU. `SWC-EN-OBC-EVCC` handles the ISO 15118-20 contract/session boundary via `ECU-EN-ISO15118` (G3) and never touches power hardware. `SWC-EN-OBC-PFC` owns the deterministic PFC and AC/DC control loop. `SWC-EN-OBC-SAFE` owns isolation, ground-fault, HVIL and thermal protection with authority to inhibit gate drivers and request hard-wired shutdown. `SWC-EN-OBC-DIA` owns Dem/Dcm, variant coding, SecOC key-handling boundary and OTA staging.

**Diagram 5 — End-to-end AC Mode 3 + PnC session with fault injection** (traces `UC-OBC-001`, `UC-OBC-002`, `UC-OBC-005`, `REQ-EN-SEC-001`):

```mermaid
sequenceDiagram
    participant DRV as "Driver And Plug"
    participant CCM as "ECU-EN-CCM"
    participant ISO as "ECU-EN-ISO15118"
    participant EVCC as "SWC-EN-OBC-EVCC"
    participant PFC as "SWC-EN-OBC-PFC"
    participant SAFE as "SWC-EN-OBC-SAFE"
    participant DIA as "SWC-EN-OBC-DIA"
    participant BMS as "ECU-PT-BMS"
    DRV->>CCM: "Insert connector and lock"
    CCM->>SAFE: "pp_state cp_state hvil_state E2E"
    CCM->>ISO: "CP 5 percent duty digital comms required"
    ISO->>EVCC: "ServiceDiscovery and TLS 1.3 ClientHello relay"
    EVCC->>ISO: "Mutual X.509 auth and contract certificate check"
    ISO->>EVCC: "AC ServiceID 1 signed energy limits"
    EVCC->>PFC: "evse_current_limit and session_authorisation"
    BMS->>SAFE: "bms_charge_limit cell_t_max E2E"
    SAFE->>PFC: "All gates valid and derate_ceiling released"
    PFC->>PFC: "PFC and AC DC loop at 1 ms illustrative"
    Note over SAFE,PFC: "Fault injection: isolation below 500 ohm/V illustrative"
    SAFE->>PFC: "Independent gate-driver inhibit"
    SAFE->>DIA: "Report isolation DTC with freeze frame"
    DIA->>ISO: "Terminate V2G session and log TLS neutral event"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-OBC-FUN-001`, `REQ-OBC-SAF-001`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "STANDBY Pilot Sense" as STBY
    state "AUTH TLS 1.3 PnC" as AUTH
    state "PRECHARGE DC Link" as PRE
    state "CHARGING PFC Active" as CHG
    state "AC_BPT Export Active" as BPT
    state "DERATE Thermal Or CP Limit" as DER
    state "FAULT_SAFE Gate Inhibit" as SAFE
    state "SERVICE UDS Session" as DIAG
    [*] --> SLEEP
    SLEEP --> STBY : "Wake on CP or plug event"
    STBY --> AUTH : "CP state B and PP valid and 5 percent duty"
    AUTH --> PRE : "TLS 1.3 mutual auth and BMS envelope valid"
    PRE --> CHG : "HVIL closed and isolation valid and contactors closed"
    CHG --> BPT : "AC_BPT authorised and grid code valid"
    CHG --> DER : "Coolant or CP or BMS ceiling reduced"
    BPT --> DER : "Islanding guard or thermal ceiling reduced"
    DER --> CHG : "Ceiling recovered and E2E valid"
    DER --> BPT : "Ceiling recovered and signed dispatch valid"
    CHG --> STBY : "Session complete and current at zero"
    PRE --> SAFE : "HVIL open or isolation trip"
    CHG --> SAFE : "HVIL open or ground fault or thermal cut-off or E2E loss"
    BPT --> SAFE : "Anti-islanding or reverse-power interlock loss"
    DER --> SAFE : "Precursor latch or config CRC mismatch"
    SAFE --> DIAG : "UDS 0x29 unlocked and HV contactors open"
    DIAG --> STBY : "Fault cleared and service reset"
    SAFE --> [*] : "Vehicle off and DTC latched"
```

### 5.2 SWC-1: `SWC-EN-OBC-EVCC` — ISO 15118-20 EVCC / Plug & Charge Communication

**Responsibility:** Terminal of the ISO 15118-20 EVCC-side application contract received from `ECU-EN-ISO15118` (G3), including `supportedAppProtocol` selection, ServiceID negotiation (`1` = `AC`, `5` = `AC_BPT`), PnC contract-certificate authorisation status, EXI decoder error supervision and mapping of signed energy limits into bounded local numeric ceilings for `SWC-EN-OBC-PFC`. Implements `REQ-OBC-FUN-002`, `REQ-OBC-SEC-001..002`, `REQ-OBC-DIA-003`, `REQ-OBC-IF-003`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph G3["G3 HPC Boundary"]
        ISO["ECU-EN-ISO15118 TLS 1.3 And V2GTP"]
        HSM["ECU-SY-HSM Certificate Store"]
    end
    subgraph SWC["SWC-EN-OBC-EVCC"]
        SAP["AppProtocol Negotiator"]
        SVC["ServiceID Mapper AC And AC_BPT"]
        EXI["EXI Schema Validator"]
        PNC["PnC Authorisation State"]
        LIM["Signed Limit Sanitizer"]
        LOG["Session Event Logger"]
    end
    ISO -->|"EXI stream and TLS status"| EXI
    EXI --> SAP
    SAP --> SVC
    SVC --> PNC
    HSM -.->|"key handles only no private keys"| PNC
    PNC --> LIM
    LIM -->|"evse_current_limit session_id"| OUT["RTE Port To SWC-EN-OBC-PFC"]
    EXI --> LOG
    LOG --> DEM["Dem Event Port"]
```

**Diagram 8 — Decision flowchart** (SWE.3):

```mermaid
flowchart TD
    A["Receive EXI session message from ECU-EN-ISO15118"] --> B{"TLS 1.3 mutual auth complete?"}
    B -->|"no"| C["Reject application data and log V2G security event"]
    B -->|"yes"| D{"supportedAppProtocol matches ISO 15118-20?"}
    D -->|"no"| E["Hold legacy path at G3 and inhibit session gate"]
    D -->|"yes"| F{"Requested ServiceID in AC 1 or AC_BPT 5?"}
    F -->|"no"| G["Send unsupported service and keep current limit zero"]
    F -->|"yes"| H{"PnC contract certificate and revocation valid?"}
    H -->|"no"| I["Fall back to EIM at G3 and inhibit local authorisation"]
    H -->|"yes"| J{"Signed energy limit within CP and BMS envelopes?"}
    J -->|"no"| K["Clamp to minimum envelope and flag mismatch"]
    J -->|"yes"| L["Publish bounded current limit and session gate"]
    C --> DEM["Dem event and freeze frame"]
    E --> DEM
    G --> DEM
    I --> DEM
    K --> DEM
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SECC as "SECC Via ECU-EN-ISO15118"
    participant EXI as "EXI Schema Validator"
    participant PNC as "PnC Authorisation State"
    participant LIM as "Signed Limit Sanitizer"
    participant PFC as "SWC-EN-OBC-PFC"
    participant DEM as "Dem"
    SECC->>EXI: "SupportedAppProtocolReq with ISO 15118-20"
    EXI->>EXI: "Decode W3C EXI 1.0 schema check"
    EXI->>PNC: "ServiceDiscoveryRes ServiceID 5 AC_BPT"
    PNC->>PNC: "Verify TLS 1.3 mutual auth and contract status"
    PNC->>LIM: "Authorised schedule and signed limits"
    LIM->>LIM: "Clamp against CP duty and BMS envelope"
    LIM->>PFC: "session_authorisation and evse_current_limit"
    alt "EXI decode error or TLS alert"
        EXI->>DEM: "Log session diagnostic event without secrets"
        LIM->>PFC: "session_authorisation false"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE No Session" as IDLE
    state "NEGOTIATING AppProtocol" as NEG
    state "AUTHENTICATING PnC" as AUTH
    state "ACTIVE Signed Limits" as ACT
    state "LIMIT_CLAMPED Envelope Conflict" as CLM
    state "SESSION_ERROR" as ERR
    [*] --> IDLE
    IDLE --> NEG : "CP 5 percent duty and TLS 1.3 up"
    NEG --> AUTH : "ISO 15118-20 selected and ServiceID valid"
    AUTH --> ACT : "Contract certificate and revocation OK"
    ACT --> CLM : "Signed limit exceeds CP or BMS envelope"
    CLM --> ACT : "Resynchronised within envelope"
    ACT --> IDLE : "SessionStop and current zero"
    NEG --> ERR : "EXI decode error or TLS 1.2 downgrade attempt"
    AUTH --> ERR : "Revocation failure or auth timeout"
    ACT --> ERR : "Session timeout or TLS alert"
    ERR --> IDLE : "Session closed and diagnostic event latched"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `exi_payload`, `tls_state`, `service_id`, `pnc_status` | EXI schema / enum | TLS 1.3 channel integrity; no private keys | `ECU-EN-ISO15118` via RTE/VFB signal-to-service boundary |
| Input | `cp_limit_a`, `bms_charge_limit_a`, `config_variant` | A / enum | E2E CRC + counter (`REQ-OBC-SAF-002`) | `SWC-EN-OBC-SAFE`, `SWC-EN-OBC-DIA` |
| Output | `session_authorisation`, `evse_current_limit_a`, `service_active` | bool / A / enum | Local RTE + range/plausibility guard | `SWC-EN-OBC-PFC` |
| Output | `evcc_session_event`, `exi_error_code`, `tls_alert_code` | uint16 / enum | Dem event, no secret payload | `SWC-EN-OBC-DIA` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `ExiDecodeRunnable` | Event-driven on V2GTP frame, priority P2 | <= 2 ms *(illustrative)* | G3 interface task on safety MCU, bounded EXI buffer *(assumption)* |
| `SessionStateRunnable` | 20 ms *(illustrative)*, priority P2 | <= 300 us *(illustrative)* | No blocking HSM calls; HSM responses asynchronous |
| `LimitPublishRunnable` | 10 ms *(illustrative)*, priority P1 | <= 200 us *(illustrative)* | Writes double-buffered limits to `PFC` |

| Calibration item | Value | Status |
|---|---|---|
| `C_EVCC_SESSION_TIMEOUT_MS` | 5000 *(illustrative)* | Align with `REQ-OBC-PER-003` |
| `C_EVCC_RENEG_TIMEOUT_MS` | 2000 *(illustrative)* | Align with `REQ-OBC-PER-003` |
| `C_EVCC_SERVICE_MASK` | `AC=1`, `AC_BPT=5` ([ISO 15118-20:2022](https://www.iso.org/standard/77845.html), accessed 2026-12-26) | Variant-gated by `REQ-OBC-CFG-001..002` |
| `C_EVCC_TLS_MIN_VERSION` | TLS 1.3 ([V2G20-1264](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), accessed 2026-12-26) | Sourced; no ISO 15118-20 over TLS 1.2 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| EXI decode error / malformed schema | Schema validator return code | Inhibit authorisation, terminate session | `U1011` EXI decode error *(illustrative)*; `0x19`, `0x22` DID `0xF1A1` session state *(illustrative)* |
| TLS 1.2 downgrade attempt on ISO 15118-20 | TLS version check `[V2G20-1264]` | Reject session, log security event | `U1012` TLS downgrade blocked *(illustrative)*; `0x19` security event |
| Signed limit exceeds CP/BMS envelope | Sanitizer min-envelope check | Clamp limit to minimum, flag mismatch | `U1013` Energy limit conflict *(illustrative)*; `0x31` routine self-test *(illustrative)* |
| Session timeout / SECC silent | watchdog on `SessionStateRunnable` | `session_authorisation = false` | `U1014` EVCC session timeout *(illustrative)* |

### 5.3 SWC-2: `SWC-EN-OBC-PFC` — PFC & AC/DC Power Conversion Control

**Responsibility:** Deterministic 1 ms *(illustrative)* execution of totem-pole PFC shaping, AC phase-current regulation, DC-link voltage control, `AC_BPT` reverse-current control and slew-rate-limited current referencing from `min(CP_limit, EVSE_digital_limit, BMS_limit, thermal_ceiling)`. Implements `REQ-OBC-FUN-001`, `REQ-OBC-FUN-003`, `REQ-OBC-PER-002`, `REQ-OBC-IF-002`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph ADCHW["MCAL And Hardware"]
        ADC["Phase Current And Voltage ADC"]
        GDRV["Isolated SiC Gate Driver"]
        CMP["Hardware Comparator Trip"]
    end
    subgraph SWC["SWC-EN-OBC-PFC"]
        MEAS["Phase Measurement And RMS"]
        PLL["Grid Sync And Phase Lock"]
        LIM["Current Ceiling Arbiter"]
        CTRL["PFC And AC DC Regulator"]
        RAMP["Slew Rate And PWM Modulator"]
        BPT["AC_BPT Reverse Controller"]
    end
    ADC --> MEAS
    MEAS --> PLL
    MEAS --> CTRL
    LIM --> RAMP
    LIM --> BPT
    PLL --> CTRL
    CTRL --> RAMP
    BPT --> RAMP
    RAMP -->|"PWM duty and phase"| GDRV
    CMP -->|"hardware overcurrent inhibit"| GDRV
    SAFE["SWC-EN-OBC-SAFE"] -->|"gate_enable and derate_ceiling"| LIM
    EVCC["SWC-EN-OBC-EVCC"] -->|"evse_current_limit_a"| LIM
    CCM["ECU-EN-CCM via RTE"] -->|"cp_limit_a"| LIM
```

**Diagram 12 — Decision flowchart** (SWE.3):

```mermaid
flowchart TD
    A["1 ms Task Start Illustrative"] --> B{"Gate enable from SWC-EN-OBC-SAFE valid?"}
    B -->|"no"| Z["Zero PWM duty and disable gate drivers"]
    B -->|"yes"| C{"E2E and ADC plausibility valid?"}
    C -->|"no"| Z
    C -->|"yes"| D["Compute I_ref equals min CP EVSE BMS thermal"]
    D --> E{"AC_BPT dispatch active?"}
    E -->|"yes"| F["Execute reverse-current control and anti-islanding guard"]
    E -->|"no"| G["Execute PFC shaping and DC link voltage loop"]
    F --> H{"Phase current and DC link within limits?"}
    G --> H
    H -->|"no"| Y["Ramp to zero and request SAFE trip"]
    H -->|"yes"| I{"Slew-rate limiter converged?"}
    I -->|"no"| J["Apply bounded slew step to PWM"]
    I -->|"yes"| K["Release PWM duty and phase commands"]
    Y --> Z
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant ADC as "MCAL ADC"
    participant MEAS as "Measurement And PLL"
    participant LIM as "Ceiling Arbiter"
    participant CTRL as "PFC Regulator"
    participant SAFE as "SWC-EN-OBC-SAFE"
    participant GDRV as "SiC Gate Driver"
    ADC->>MEAS: "Phase currents and AC DC voltages"
    MEAS->>LIM: "ac_rms_i hv_dc_v pll_lock"
    SAFE->>LIM: "gate_enable and derate_ceiling"
    LIM->>CTRL: "i_ref_clamped and mode AC or AC_BPT"
    CTRL->>CTRL: "Current loop and PFC duty computation"
    CTRL->>GDRV: "PWM duty and phase via MCAL"
    alt "Comparator overcurrent or thermal trip"
        SAFE->>GDRV: "Hardware independent inhibit"
        SAFE->>LIM: "gate_enable false"
        GDRV->>CTRL: "Trip acknowledge and feedback"
    end
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INHIBITED Gate Off" as INH
    state "PRECHARGE DC Link Ramp" as PRE
    state "PFC_REGULATING Forward" as FWD
    state "BPT_REGULATING Reverse" as REV
    state "SLEW_LIMITED Derate" as SLEW
    state "TRIPPED Comparator Or SAFE" as TRIP
    [*] --> INH
    INH --> PRE : "gate_enable true and grid sync locked"
    PRE --> FWD : "DC link within window and current zero"
    FWD --> REV : "AC_BPT dispatch and SAFE interlock valid"
    REV --> FWD : "Dispatch ended and current zero"
    FWD --> SLEW : "CP or thermal ceiling reduced"
    REV --> SLEW : "Ceiling reduced or grid guard active"
    SLEW --> FWD : "Ceiling recovered and ramp complete"
    SLEW --> REV : "Signed dispatch valid and ramp complete"
    FWD --> INH : "Session complete and PWM zero"
    PRE --> TRIP : "Overcurrent or DC link fault"
    FWD --> TRIP : "Comparator or SAFE or E2E loss"
    REV --> TRIP : "Anti-islanding or reverse-power fault"
    SLEW --> TRIP : "Thermal cut-off or plausibility fault"
    TRIP --> INH : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `i_a`, `i_b`, `i_c`, `v_ac`, `hv_dc_v`, `ac_rms_i`, `obc_temp` | A / V / degC, 12-bit ADC counts scaled | ADC plausibility + range check | MCAL ADC / `SWC-EN-OBC-SAFE` |
| Input | `cp_limit_a`, `evse_current_limit_a`, `bms_charge_limit_a`, `derate_ceiling_a`, `gate_enable` | A / bool | E2E + dual-inverted enable check | `SWC-EN-OBC-SAFE`, `SWC-EN-OBC-EVCC`, `ECU-EN-CCM` |
| Output | `pwm_duty`, `pwm_phase`, `bpt_mode`, `ac_rms_i`, `hv_dc_v` | per-mille / deg / enum / A / V | Bounded slew, comparator backup | Gate driver / CAN FD E2E (`REQ-OBC-IF-002`) |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `PfcControlRunnable` | 1 ms *(illustrative)*, highest application priority | <= 400 us *(illustrative)*, aligned with `REQ-OBC-PER-002` | Dedicated safety core, no Ethernet wait |
| `RmsAndPllRunnable` | 1 ms *(illustrative)* | <= 150 us *(illustrative)* | Fixed-point arithmetic, bounded loops |
| `CeilingArbiterRunnable` | 10 ms *(illustrative)* plus immediate on gate change | <= 100 us *(illustrative)* | Double-buffered inputs |

| Calibration item | Value | Status |
|---|---|---|
| `C_PFC_TASK_MS` / `C_PFC_WCET_US` | 1 ms / <= 400 us *(illustrative)* | `REQ-EN-PER-002` |
| `C_PFC_CURRENT_SLEW_A_PER_MS` | *(illustrative, to be set from EVSE response sequence)* | IEC 61851-1 Table A.6 response timing ([IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf), accessed 2026-12-26) |
| `C_PFC_DERATE_START_COOLANT_C` | 65 degC *(illustrative)* | D6 baseline |
| `C_PFC_PF_TARGET` | > 0.98 at rated load *(assumption)* | Typical PFC engineering target, not standard-mandated |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Phase-current sensor offset or saturation | Redundant phase sum / neutral plausibility *(illustrative)* | Ramp to zero, request `SAFE` inhibit | `U2011` AC current plausibility *(illustrative)*; `0x22` DID `0xF1A2` `ac_rms_i` *(illustrative)* |
| DC-link overvoltage | ADC + independent comparator | Hardware inhibit + software inhibit | `U2012` HV DC link overvoltage *(illustrative)*; freeze frame |
| Hardware comparator overcurrent | Comparator trip pin | Latch-off until service reset | `U2013` Gate drive overcurrent *(illustrative)*; `0x31` gate-driver test *(illustrative)* |
| Grid phase-lock loss or `AC_BPT` islanding | PLL / grid guard | Inhibit reverse power, leave forward charge gated by `SAFE` | `U2014` Grid sync lost *(illustrative)* |

### 5.4 SWC-3: `SWC-EN-OBC-SAFE` — Isolation, Ground-Fault, HVIL & Thermal Protection

**Responsibility:** Independent G1/G4 safety supervisor. Samples isolation resistance (derived from injected measurement voltage per UN R100 Annex 5A principle), residual/ground-fault current, HVIL loop and module/coolant temperatures; cross-checks all HV-enable predicates; drives independent gate-driver inhibit and asserts hard-wired HV shutdown through `ECU-SY-SAFE` within FTTI < 20 ms *(illustrative)*. Implements `REQ-OBC-SAF-001..003`, `REQ-OBC-PER-001`, `REQ-OBC-ENV-003`, `REQ-OBC-IF-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph SENS["Local Hardware Sensors"]
        ISO_S["Isolation Measurement Circuit"]
        GFC["Ground Fault And Residual Current Sensor"]
        HVIL["HVIL Loop"]
        TEMP["IGBT SiC And Coolant Temp Sensors"]
    end
    subgraph SWC["SWC-EN-OBC-SAFE"]
        FILT["Debounce And Plausibility"]
        R100["UN R100 Isolation Evaluator"]
        THERM["Thermal Derate And Cut-Off"]
        GATE["Multi Party Enable Gate"]
        INHIB["Dual Inverted Inhibit Driver"]
    end
    ISO_S --> FILT
    GFC --> FILT
    HVIL --> FILT
    TEMP --> FILT
    FILT --> R100
    FILT --> THERM
    R100 --> GATE
    THERM --> GATE
    CCM["ECU-EN-CCM CP PP E2E"] --> GATE
    BMS["ECU-PT-BMS Envelope E2E"] --> GATE
    EVCC["SWC-EN-OBC-EVCC Auth Gate"] --> GATE
    GATE --> INHIB
    INHIB -->|"independent hardware inhibit"| HW["SiC Gate Driver"]
    INHIB -->|"hardwired shutdown request"| SYSAFE["ECU-SY-SAFE"]
    GATE -->|"derate_ceiling gate_enable"| PFC["SWC-EN-OBC-PFC"]
    GATE --> DEM["Dem And Dcm Via SWC-EN-OBC-DIA"]
```

**Diagram 16 — Decision flowchart** (SWE.3):

```mermaid
flowchart TD
    A["Sample Isolation And Ground Fault And HVIL And Temp"] --> B{"E2E and ADC plausibility valid?"}
    B -->|"no"| F["Fail Safe Gate Driver Inhibit"]
    B -->|"yes"| C{"Isolation >= 500 ohm/V AC or >= 100 ohm/V DC R100?"}
    C -->|"no"| F
    C -->|"yes"| D{"Ground fault and HVIL within calibrated trip?"}
    D -->|"no"| F
    D -->|"yes"| E{"Coolant and module temp above derate ceiling 65 degC Illustrative?"}
    E -->|"yes"| G["Issue linear derate ceiling to SWC-EN-OBC-PFC"]
    E -->|"no"| H{"CP PP BMS EVCC gates all valid?"}
    G --> H
    H -->|"no"| F
    H -->|"yes"| I["Release dual inverted gate enable and monitor consistency"]
    I --> J{"Dual inverted storage consistent?"}
    J -->|"no"| F
    J -->|"yes"| K["Continue 1 ms monitoring Illustrative"]
    F --> L["Assert hardwired shutdown to ECU-SY-SAFE and latch DTC"]
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SENS as "Isolation GFC HVIL Temp Sensors"
    participant SAFE as "SWC-EN-OBC-SAFE"
    participant GATE as "Gate Driver And ECU-SY-SAFE"
    participant PFC as "SWC-EN-OBC-PFC"
    participant DIA as "SWC-EN-OBC-DIA"
    SENS->>SAFE: "isolation_r i_ground_fault hvil_state obc_temp"
    SAFE->>SAFE: "Debounce and dual-inverted consistency check"
    alt "Isolation below UN R100 limit illustrative"
        SAFE->>GATE: "Hardware inhibit and hardwired HV shutdown within 20 ms illustrative"
        SAFE->>PFC: "gate_enable false and i_ref zero"
        SAFE->>DIA: "Latch isolation DTC and freeze frame"
    else "Thermal ceiling exceeded"
        SAFE->>PFC: "Reduced derate_ceiling_a"
        PFC->>SAFE: "Acknowledge reduced current"
        SAFE->>DIA: "Report thermal derate event"
    else "All gates valid"
        SAFE->>PFC: "gate_enable true and dual-inverted enable"
    end
```

**Diagram 18 — Safety state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "MONITORING Gates Open" as MON
    state "DERATING Thermal Or CP" as DER
    state "TRIP_PENDING Debounce" as PEND
    state "SAFE_STATE Hardware Inhibit" as SAFE
    state "SERVICE_RESET" as RST
    [*] --> MON
    MON --> DER : "Coolant or CP or BMS ceiling reduced"
    DER --> MON : "Ceiling recovered and plausibility OK"
    MON --> PEND : "Isolation GFC HVIL or E2E fault detected"
    DER --> PEND : "Thermal cut-off or precursor latched"
    PEND --> SAFE : "Debounce elapsed within FTTI 20 ms illustrative"
    SAFE --> SAFE : "Hardwired shutdown held and DTC latched"
    SAFE --> RST : "UDS 0x29 unlocked and fault cleared"
    RST --> MON : "Dual inverted self test passed"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `isolation_r_ohm_per_v`, `i_ground_fault_ma`, `hvil_state`, `obc_temp_c`, `coolant_temp_c`, `coolant_flow` | ohm/V / mA / bool / degC / rpm | Debounce + plausibility | Local ADC / `ECU-EN-COOLP` E2E |
| Input | `cp_state`, `pp_state`, `bms_charge_limit_a`, `session_authorisation` | enum / A / bool | E2E CRC + counter + timeout | `ECU-EN-CCM`, `ECU-PT-BMS`, `SWC-EN-OBC-EVCC` |
| Output | `gate_enable`, `gate_enable_inv`, `derate_ceiling_a`, `hw_shutdown_req` | bool pair / A / bool | Dual-inverted storage + comparator | `SWC-EN-OBC-PFC`, gate driver, `ECU-SY-SAFE` |
| Output | `safe_fault_code`, `freeze_frame` | uint16 / struct | Dem latched event | `SWC-EN-OBC-DIA` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `SafetyMonitorRunnable` | 1 ms *(illustrative)*, highest ASIL priority | <= 300 us *(illustrative)* | Independent core / lockstep monitoring |
| `IsolationEvalRunnable` | 10 ms *(illustrative)* | <= 400 us *(illustrative)* | Measurement window bounded; UN R100 500 ohm/V AC / 100 ohm/V DC limit ([UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26) |
| `InhibitCheckRunnable` | 1 ms *(illustrative)* | <= 100 us *(illustrative)* | Runs before PWM release every cycle |

| Calibration item | Value | Status |
|---|---|---|
| `C_ISO_LIMIT_AC_OHM_PER_V` / `C_ISO_LIMIT_DC_OHM_PER_V` | >= 500 / >= 100 ([UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26) | Sourced regulatory floor; OEM trip margin *(assumption)* |
| `C_FTTI_MS` | < 20 *(illustrative)* | `REQ-EN-PER-001`; pending OEM HARA |
| `C_GFC_TRIP_MA` / `C_HVIL_DEBOUNCE_MS` | *(illustrative, OEM-specific)* | Requires electrical-safety validation |
| `C_THERM_DERATE_C` / `C_THERM_CUTOFF_C` | 65 / *(illustrative)* | D6 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Isolation resistance below UN R100 limit | `IsolationEvalRunnable` threshold with debounce | Hardware inhibit + hard-wired HV shutdown + contactor open request | `U3011` Isolation resistance low *(illustrative)*; `0x22` DID `0xF1A3` `isolation_r` *(illustrative)* |
| Ground-fault / residual current trip | GFC sensor + comparator | Independent gate inhibit within FTTI | `U3012` Ground fault detected *(illustrative)*; freeze frame |
| HVIL open or connector unlocked | HVIL loop + `pp_state` / `lock_state` | Inhibit power stage, request `ECU-SY-SAFE` | `U3013` HVIL open during charge *(illustrative)*; `0x19` |
| Dual-inverted enable mismatch or config CRC fault | Consistency check / authenticated config CRC | Permanent inhibit until service reset | `U3014` Safety enable inconsistency *(illustrative)*; `0x31` inhibit self-test *(illustrative)* |
| Overtemperature cut-off | Module and coolant sensors + comparator | Latch-off, request thermal derate across D6 | `U3015` OBC overtemperature *(illustrative)*; `0x19` |

### 5.5 SWC-4: `SWC-EN-OBC-DIA` — Diagnostics, Variant Coding & SecOC Supervisor

**Responsibility:** Dem/Dcm event handling, UDS `0x19`/`0x22`/`0x29`/`0x31` services over DoIP, authenticated variant-coding storage, SecOC freshness/key-handling boundary with `ECU-SY-HSM`, OTA A/B slot staging coordination and safe-state boot confirmation. Implements `REQ-OBC-DIA-001..003`, `REQ-OBC-SEC-003`, `REQ-OBC-CFG-003`.

**Diagram 19 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    TEST["DoIP Tester And ECU-SY-BOOT"] --> DCM["Dcm UDS Dispatcher"]
    subgraph SWC["SWC-EN-OBC-DIA"]
        SEC["UDS 0x29 SecurityAccess"]
        DID["DID Data Provider"]
        RID["0x31 Routine Control"]
        DEMMGR["Dem Event Manager"]
        CFG["Authenticated Variant Coding"]
        SECINC["SecOC Freshness Supervisor"]
        OTA["OTA Slot And Boot Confirm"]
    end
    DCM --> SEC
    DCM --> DID
    DCM --> RID
    SEC --> HSM["ECU-SY-HSM Challenge Response"]
    DID --> CFG
    RID --> SAFE["SWC-EN-OBC-SAFE"]
    DEMMGR --> DCM
    CFG --> SAFE
    SECINC --> PFC["SWC-EN-OBC-PFC"]
    OTA --> SAFE
```

**Diagram 20 — Decision flowchart** (SWE.3):

```mermaid
flowchart TD
    A["UDS Request Received Over DoIP"] --> B{"Service allowed in current session?"}
    B -->|"no"| X["NRC 0x22 Conditions Not Correct"]
    B -->|"yes"| C{"0x29 SecurityAccess passed with HSM?"}
    C -->|"no"| Y["NRC 0x33 Security Access Denied"]
    C -->|"yes"| D{"HV contactors open and current zero?"}
    D -->|"no"| Z["Block actuator routine and report condition"]
    D -->|"yes"| E{"Service is 0x19 or 0x22 or 0x31?"}
    E -->|"0x19"| F["Return DTC freeze frame and fault counters"]
    E -->|"0x22"| G["Return DID snapshot with no secrets"]
    E -->|"0x31"| H["Run bounded self test in SAFE and return result"]
    F --> DEM["Dem Read"]
    G --> DEM
    H --> DEM
```

**Diagram 21 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant TST as "DoIP Tester"
    participant DCM as "SWC-EN-OBC-DIA Dcm"
    participant HSM as "ECU-SY-HSM"
    participant SAFE as "SWC-EN-OBC-SAFE"
    participant DEM as "Dem"
    TST->>DCM: "0x29 requestSeed"
    DCM->>HSM: "Challenge generation"
    HSM-->>DCM: "Seed and key verification handle"
    TST->>DCM: "0x29 sendKey"
    DCM->>HSM: "Verify challenge response"
    HSM-->>DCM: "Authenticated"
    TST->>DCM: "0x19 ReadDTCInformation"
    DCM->>DEM: "Read isolation or thermal DTC and freeze frame"
    DEM-->>DCM: "DTC status and snapshot"
    DCM-->>TST: "DTC response without certificate secrets"
    TST->>DCM: "0x31 RoutineControl gate driver test"
    DCM->>SAFE: "Check contactors open and current zero"
    SAFE-->>DCM: "Preconditions OK and test result"
    DCM-->>TST: "Routine result"
```

**Diagram 22 — Diagnostic state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "DEFAULT SESSION" as DEF
    state "EXTENDED SESSION" as EXT
    state "SECURITY_UNLOCKED" as SEC
    state "ROUTINE_ACTIVE" as RID
    state "OTA_STAGING" as OTA
    state "FAIL_SAFE_DIAG" as ERR
    [*] --> DEF
    DEF --> EXT : "0x10 diagnostic session control"
    EXT --> SEC : "0x29 seed key verified by HSM"
    SEC --> RID : "0x31 with HV contactors open"
    RID --> SEC : "Bounded self test complete"
    SEC --> OTA : "Authenticated A/B slot switch and boot confirm"
    OTA --> DEF : "Rollback or verified boot and power stage release"
    EXT --> ERR : "Invalid config CRC or unsigned image"
    ERR --> DEF : "Restore prior verified slot and latch U2101 illustrative"
```

| Port direction | Signal / service | Unit / encoding | Protection | Source / sink |
|---|---|---|---|---|
| Input | UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x29`, `0x31`, `0x2E`, `0x3E` | ISO 14229-1 messages over ISO 13400 DoIP | `0x29` HSM-backed challenge-response | Workshop tester / `ECU-SY-BOOT` |
| Input | `safe_fault_code`, `freeze_frame`, `evcc_session_event`, `secoc_freshness` | uint16 / struct / enum / counter | Dem latched storage | `SWC-EN-OBC-SAFE`, `SWC-EN-OBC-EVCC`, `SWC-EN-OBC-PFC` |
| Output | `variant_code`, `config_crc`, `config_version`, `boot_confirm` | enum / uint32 / uint32 / bool | Authenticated config item + monotonic version | `SWC-EN-OBC-SAFE`, `ECU-SY-BOOT` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `DemEventHandler` | Event-driven, priority P3 | <= 200 us *(illustrative)* | Static event buffer, no dynamic allocation |
| `DcmServiceRunnable` | 10 ms *(illustrative)*, priority P3 | <= 1 ms *(illustrative)* | Actuator routines gated on contactors open and current zero |
| `SecocFreshnessRunnable` | 10 ms *(illustrative)*, priority P2 | <= 150 us *(illustrative)* | Freshness counter persisted safely |

| Calibration item | Value | Status |
|---|---|---|
| `C_CFG_AUTH_CRC` / `C_CFG_MONOTONIC_VERSION` | Authenticated config item per `REQ-EN-CFG-004` | Sourced from D6 standard |
| `C_DIAG_SESSION_TIMEOUT_MS` | 5000 *(illustrative)* | OEM diagnostic policy |
| `C_OTA_PRECOND_SOC_PCT` / `C_OTA_PRECOND_LV_V` | >= 30 % / >= 12.4 V *(illustrative)* | `REQ-EN-SEC-004` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Invalid or downgraded calibration | CRC / monotonic version check | Inhibit HV enable, default safe cooling | `U4011` Variant coding invalid *(illustrative)*; `0x2E` authenticated rewrite *(illustrative)* |
| OTA image / boot signature failure | HSM signature check + boot counter | Rollback previous verified slot, hold power stage disabled | `U2101` Boot verification failed *(illustrative)* (`REQ-EN-SEC-004`) |
| SecOC freshness or replay fault | Counter / MAC verification | Discard command, request safe state on repeated loss | `U4012` SecOC authentication failure *(illustrative)*; `0x19` security event |
| UDS routine requested while HV live | Contactor + current-zero precondition | NRC `0x22`, no routine execution | No DTC; diagnostic log entry |

---
