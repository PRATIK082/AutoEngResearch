# SWC-IF-CDC-PWRMODE

**Parent ECU:** `ECU-IF-CDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-cdc.md).

### 5.2 `SWC-IF-CDC-PWRMODE` — Power-Mode & Load-Shed Publisher

**Block architecture (Diagram D10).** Traces `REQ-IF-CDC-F02`, `REQ-IF-CDC-E03`, `REQ-IF-CDC-E01`.

```mermaid
flowchart LR
  PWR["ECU-EN-PWR ignition and crank state"] --> MD["R_ModeDecode"]
  EF["ECU-EN-TSUP eFuse and supply sense"] --> MD
  TEMP["On-die thermal sensors"] --> SH["R_ShedArb"]
  MD --> SH
  SH --> PUB["E2E power_mode and shed_level publication"]
  PUB --> RET["R_RetainedAudit cluster eCall key wake"]
  SH --> DEM["U2103 and U2101 with power_mode snapshot"]
```

**Decision flowchart (Diagram D11).** Traces `REQ-IF-CDC-E03`, `REQ-IF-CDC-P01`.

```mermaid
flowchart TD
  TICK["10 ms power tick illustrative"] --> CRANK{"Supply below crank threshold illustrative"}
  CRANK -- "Yes" --> L1["shed_level 1 shed RSE"]
  CRANK -- "No" --> TEMP{"Junction above 95 degC illustrative"}
  TEMP -- "Yes" --> THR["CPU GPU throttle before eFuse"]
  TEMP -- "No" --> NOM["Nominal power mode"]
  L1 --> L2{"Dip persists or thermal rise"}
  L2 -- "Yes" --> L2S["shed_level 2 shed amp then Wi-Fi"]
  L2 -- "No" --> NOM
  L2S --> RET["Retain cluster safety surface eCall and key wake"]
  THR --> RET
```

**Sequence diagram (Diagram D12).** Crank dip and shed sequence (traces `UC-IF-CDC-04`).

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant PM as "SWC-IF-CDC-PWRMODE"
  participant RSE as "ECU-IF-RSE"
  participant AMP as "ECU-IF-AMP"
  participant CLUS as "ECU-IF-IC"
  PWR->>PM: Crank dip to 2.8 V for 15 ms assumption
  PM->>RSE: shed_level 1 first load shed
  PM->>AMP: shed_level 2 media channels
  PM->>CLUS: Retain cluster safety surface and tell-tales
  Note over PM,CLUS: "eCall and digital-key wake retained last"
  PWR->>PM: Supply recovered
  PM->>RSE: Staged re-enable after debounce
```

**State machine (Diagram D13).** Traces `REQ-IF-CDC-F02`, `REQ-IF-CDC-E03`.

```mermaid
stateDiagram-v2
  [*] --> PWR_INIT
  PWR_INIT --> NOMINAL: Verified boot and supply nominal
  NOMINAL --> THROTTLE: Junction above 95 degC illustrative
  THROTTLE --> NOMINAL: Temperature nominal
  NOMINAL --> SHED_1: Crank dip or shed_level 1
  SHED_1 --> SHED_2: Dip persists or supply budget tight
  SHED_2 --> SHED_1: Partial recovery
  SHED_1 --> NOMINAL: Supply restored and staged re-enable
  SHED_2 --> NOMINAL: Supply restored and staged re-enable
```

**Inputs / outputs and failure handling.** `CH_Ignition` (E2E), `CH_SupplySense` (10 ms), `CH_ShedLevel` (out to all D5 guests), `CH_RetainedAudit` (out to `DEM`). DTCs `U2101`, `U2103`, `B1342` *(illustrative)*; `0x19` occurrence/ageing counters plus `power_mode` gPTP snapshot.
