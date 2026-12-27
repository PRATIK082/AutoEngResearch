# SWC-CH-CAMB-GUARD

**Parent ECU:** `ECU-CH-CAMB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-camb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-camb.md).

### 5.3 `SWC-CH-CAMB-GUARD` — Safety Guard and Neutral Return

**Architecture & responsibility.** `R_DualAnglePlaus` compares `CH_CAMB_ActDeg_1/2` with `> 0.5 deg` divergence for `>= 30 ms` *(illustrative)*; `R_FfiCheck` verifies MPU partition configuration, watchdog alive and absence of QM writes to actuator registers; `R_NeutralReturn` drives dual-inverted actuator enable off and neutral command on any confirmed fault, reporting `CH_CAMB_FFI_OK` to `ECU-CH-VDC` [R4][R5].

```mermaid
flowchart TD
  A["Dual angle feedback current and temperature"] --> B["R_DualAnglePlaus"]
  C["MPU and WdgM partition status"] --> D["R_FfiCheck"]
  B --> E{"Plausible and stall free"}
  D --> E
  E -- "Yes" --> F["Actuation enable permitted"]
  E -- "No" --> G["R_NeutralReturn dual-inverted enable off"]
  G --> H["Dem C1B00 or C1B04 FFI violation"]
  F --> I["CH_CAMB_GuardState to CTRL and DIA"]
  H --> I
```

**Sequence diagram (FFI violation and neutral return).**

```mermaid
sequenceDiagram
  participant QM as QM zonal co-resident task
  participant GRD as SWC-CH-CAMB-GUARD
  participant CTL as SWC-CH-CAMB-CTRL
  participant VDC as ECU-CH-VDC
  participant DEM as Dem
  QM->>GRD: Illegal actuator register write attempt
  Note over QM,GRD: MPU trap and WdgM supervises partition
  GRD->>GRD: R_FfiCheck sets FFI_NOT_OK
  GRD->>CTL: Dual-inverted enable off and neutral reference
  GRD->>DEM: Report C1B04 FFI violation illustrative
  GRD->>VDC: CH_CAMB_FFI_OK false with E2E P05
  CTL-->>VDC: Achieved angle neutral within 50 ms illustrative
```

**Failure modes / DTC / UDS:** angle divergence → `C1B00` *(illustrative)* and `0x19`; MPU/WCET/FFI violation → `C1B04` *(illustrative)* and safe-state lockout until authenticated `0x14` clear; watchdog timeout → `WdgM` hardware neutral path.
