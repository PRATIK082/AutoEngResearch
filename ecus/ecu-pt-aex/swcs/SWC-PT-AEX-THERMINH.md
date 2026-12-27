# SWC-PT-AEX-THERMINH

**Parent ECU:** `ECU-PT-AEX`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-aex.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-aex.md).

### 6.2 `SWC-PT-AEX-THERMINH` — Exhaust Thermal Inhibit and Back-Pressure Guard

**Responsibility:** evaluate exhaust gas temperature and back-pressure estimate, enforce inhibit priority above acoustic requests, provide hysteresis for exit from inhibit. **Partition:** AUTOSAR CP R24-11 `ASIL-A` *(illustrative)* SWC. **Contract:** inputs `Aex_ExhTemp_degC`, `Aex_BackPress_kPa`, `Ecm_ThermalInhibit_b`; output `Aex_Inhibit_b`, `Aex_InhibitReason`.

```mermaid
flowchart LR
  T["Exhaust temp and backpressure"] --> PL["Range and plausibility"]
  ECMI["ECM inhibit flag E2E"] --> ARB["Inhibit arbiter max priority"]
  PL --> ARB
  MOD["Local thermal model"] --> ARB
  ARB --> HYST["Hysteresis and debounce"]
  HYST --> OUT["Aex_Inhibit_b"]
  HYST --> DEM["Dem thermal events"]
```

```mermaid
flowchart TD
  RUN["ThermalInhibit_Run 20 ms"] --> VALID["Temp and pressure valid"]
  VALID -->|no| SAFE["Assert inhibit and passive open"]
  VALID -->|yes| LIMIT["Any limit exceeded or ECM inhibit"]
  LIMIT -->|yes| SAFE
  LIMIT -->|no| HYST["Clear inhibit only after hysteresis"]
  HYST --> PASS["Allow calibrated target"]
  SAFE --> REPORT["Report thermal inhibit reason"]
```

```mermaid
sequenceDiagram
  participant ECM as "ECU PT ECM or PCM"
  participant SWC as "SWC PT AEX THERMINH"
  participant CTL as "SWC PT AEX FLAPCTL"
  ECM->>SWC: "Exhaust temp and Ecm_ThermalInhibit_b"
  SWC->>SWC: "Plausibility check and local thermal model"
  alt over limit or ECM inhibit
    SWC->>CTL: "Aex_Inhibit_b true passive open"
    SWC->>ECM: "Thermal inhibit confirmed"
  else within limits
    SWC->>CTL: "Inhibit false after hysteresis"
  end
```
