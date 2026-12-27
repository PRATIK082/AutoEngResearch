# SWC-EN-CCM-PILOT

**Parent ECU:** `ECU-EN-CCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ccm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ccm.md).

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
