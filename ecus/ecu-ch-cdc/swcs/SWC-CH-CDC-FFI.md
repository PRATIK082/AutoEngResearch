# SWC-CH-CDC-FFI

**Parent ECU:** `ECU-CH-CDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-cdc.md).

### 5.3 `SWC-CH-CDC-FFI` — Partition Guard and Passive Hold

**Architecture & responsibility.** `R_FfiCheck` verifies MPU region settings, linker-map isolation of valve PWM registers, DMA channel ownership and `WdgM` alive counters; `R_PassiveHold` drives the hardware passive-current fallback path when the ASIL-B partition or its supply is compromised; `R_SafeStateReport` publishes `CH_CDC_FFI_OK` and `CH_CDC_State` over E2E-protected CAN FD [R4][R5].

```mermaid
flowchart TD
  A["MPU and linker partition audit"] --> B["R_FfiCheck"]
  C["WdgM alive and supply monitors"] --> B
  D["Valve fault flags from VALVE"] --> B
  B --> E{"FFI and valve health OK"}
  E -- "Yes" --> F["CH_CDC_FFI_OK true"]
  E -- "No" --> G["R_PassiveHold hardware passive current"]
  G --> H["Dem C1C00 or C1C04 FFI violation"]
  F --> I["CH_CDC_State to DIA and VDC"]
  H --> I
```

**Sequence diagram (FFI violation).**

```mermaid
sequenceDiagram
  participant QM as QM zonal co-resident task
  participant FFI as SWC-CH-CDC-FFI
  participant VAL as SWC-CH-CDC-VALVE
  participant VDC as ECU-CH-VDC
  participant DEM as Dem
  QM->>FFI: Unauthorised PWM register access
  Note over QM,FFI: MPU trap asserts partition violation
  FFI->>FFI: R_FfiCheck sets FFI_NOT_OK
  FFI->>VAL: Dual-inverted enable off and passive current path
  FFI->>DEM: Report C1C04 FFI violation illustrative
  FFI->>VDC: CH_CDC_FFI_OK false with E2E P05
  VAL-->>VDC: CH_CDC_ValveCurrent_1..4 at passive current within 20 ms illustrative
```

**Failure modes / DTC / UDS:** MPU/WCET/DMA FFI violation → `C1C04` *(illustrative)* and lockout until authenticated `0x14` clear; watchdog timeout → hardware passive-current path; 12 V logic loss → passive damping via hardware default.
