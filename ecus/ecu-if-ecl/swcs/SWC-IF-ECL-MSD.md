# SWC-IF-ECL-MSD

**Parent ECU:** `ECU-IF-ECL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ecl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ecl.md).

### 5.2 `SWC-IF-ECL-MSD` — Minimum Set of Data Builder & Modem Handoff

**Responsibility:** Assemble the ten UN R144 Rev.1 Annex 12 Table 11 MSD elements (<= 140 bytes), apply GNSS position trust and fallback, and hand the encoded MSD to the ETSI TS 126 267 in-band voice modem or NG-eCall IMS path. AUTOSAR **Classic (CP)** ASIL-B *(illustrative)* on `ZCU-FL`. Traces `FR-ECL-002`, `FR-ECL-003`, `PERF-ECL-001`, `PERF-ECL-002`, `IF-ECL-002`.

#### 5.2.1 Block architecture (Diagram 6 — `flowchart`)

```mermaid
flowchart TD
  TRIG["ecall_trigger and activation source"] --> BUILDER["Annex 12 Table 11 MSD builder"]
  VIN["Variant coding VIN vehicle type propulsion"] --> BUILDER
  GNSS["GNSS UTC position direction fix quality"] --> TRUST["Position trust and last-known fallback"]
  TRUST --> BUILDER
  BUILDER --> LEN["140-byte cap and schema check"]
  LEN --> ENC["MSD bitfield encoder"]
  ENC --> MODEM["ETSI TS 126 267 in-band modem"]
  ENC --> IMS["NG-eCall IMS data bearer optional"]
  MODEM --> PSAP["112 PSAP"]
  IMS --> PSAP
  LEN -- "Invalid payload" --> FS["Fail-safe: suppress MSD, request visual fault lamp"]
  DEM["Dem reporter"] --- TRUST
  DEM --- LEN
```

#### 5.2.2 Decision flowchart — MSD trust and bearer selection (Diagram 7 — `flowchart`)

Traces `FR-ECL-003`, `IF-ECL-002`; implements UN R144 Annex 12 Table 11 [R1] and in-band modem [R2].

```mermaid
flowchart TD
  START["MSD build requested"] --> GN["GNSS fix valid and trusted"]
  GN -- "Yes" --> LIVE["Use live UTC position and direction"]
  GN -- "No" --> LAST["Last-known position available"]
  LAST -- "Yes" --> FALL["Use last-known position with trust false"]
  LAST -- "No" --> ZERO["Use default fields with trust false"]
  LIVE --> ENC["Encode 10 elements in <= 140 bytes"]
  FALL --> ENC
  ZERO --> ENC
  ENC --> OK["Encoding passed schema check"]
  OK -- "No" --> FS["Fail-safe: abort MSD, assert fault lamp and DFC B1291"]
  OK -- "Yes" --> IB["In-band modem available"]
  IB -- "Yes" --> TXIB["Transmit via ETSI TS 126 267 in-band path"]
  IB -- "No" --> NG["NG-eCall IMS path available"]
  NG -- "Yes" --> TXNG["Transmit via IMS emergency bearer"]
  NG -- "No" --> FS
  TXIB --> ACK["PSAP acknowledgement recorded"]
  TXNG --> ACK
  FS --> END["End"]
  ACK --> END
```

#### 5.2.3 Interaction sequence — MSD encoding and PSAP delivery (Diagram 8 — `sequenceDiagram`)

Traces `UC-ECL-002`, `UC-ECL-004`, `IF-ECL-002`.

```mermaid
sequenceDiagram
  participant TRIG as "SWC-IF-ECL-TRIG"
  participant MSD as "SWC-IF-ECL-MSD"
  participant GNSS as "GNSS receiver"
  participant CFG as "Variant coding and VIN"
  participant MOD as "ETSI TS 126 267 in-band modem"
  participant PSAP as "112 PSAP"
  TRIG->>MSD: "ecall_trigger with automatic_activation"
  MSD->>GNSS: "Request UTC time position direction trust"
  GNSS-->>MSD: "Valid fix or fallback with trust false"
  MSD->>CFG: "Read VIN vehicle type propulsion storage type"
  CFG-->>MSD: "Coded values"
  MSD->>MSD: "Encode 10 elements and verify <= 140 bytes"
  MSD->>MOD: "Hand over MSD frame and in-band handshake"
  MOD->>PSAP: "Establish emergency voice and transmit MSD"
  PSAP-->>MOD: "MSD acknowledged"
  MOD-->>MSD: "Transmission confirmed"
  MSD-->>TRIG: "MSD delivered or fault lamp request"
```

#### 5.2.4 State machine — MSD encoder states (Diagram 9 — `stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Idle_Armed" as D0
  state "Collecting_Fields" as D1
  state "Encoding_MSD" as D2
  state "Modem_Handshake" as D3
  state "Transmitted" as D4
  state "Retry_Backoff" as D5
  state "MSD_Fault" as D6
  [*] --> D0: "Boot self-test OK"
  D0 --> D1: "ecall_trigger"
  D1 --> D2: "Fields collected or fallback applied"
  D1 --> D6: "VIN or coding invalid"
  D2 --> D3: "Length and schema valid"
  D2 --> D6: "Encoding failure"
  D3 --> D4: "PSAP acknowledgement"
  D3 --> D5: "Handshake timeout"
  D5 --> D3: "Retry within duty budget"
  D5 --> D6: "Retry limit exhausted"
  D6 --> D0: "Fault cleared"
  D4 --> D0: "Call ended"
```

#### 5.2.5 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR CP `SWC-IF-ECL-MSD`, ASIL-B *(illustrative)*, on `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | `ecall_trigger`, activation source, GNSS UTC/position/direction/trust, VIN, vehicle type, propulsion storage type, variant coding | [R1] Annex 12 Table 11 |
| Outputs | Encoded MSD (<= 140 bytes), `position_can_be_trusted`, `msd_tx_state`, Dem events | [R1][R2] |
| Scheduling | Event-triggered build with 10 s *(assumption)* first-transmission budget; retry backoff bounded by backup-power duty | *(assumption)* + [R1] |
| Calibration | Retry count *(illustrative 3)*, GNSS fallback timeout 1 s *(illustrative)*, regional AECS mode, in-band vs NG-eCall selection | *(illustrative / assumption)* + [R1][R2][R3] |
| Failure modes / DTC | MSD encode failure `B1342` *(illustrative)*; GNSS antenna fault `B22A1` *(illustrative)*; no bearer / backup depleted `B1291` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` reads `ecall_state` / last MSD diagnostic snapshot (no personal-data export without `0x29`); `0x31` MSD self-test only when not in call | [R7] + *(assumption)* |
