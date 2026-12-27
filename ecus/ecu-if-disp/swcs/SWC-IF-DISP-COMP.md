# SWC-IF-DISP-COMP

**Parent ECU:** `ECU-IF-DISP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-disp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-disp.md).

### 5.1 `SWC-IF-DISP-COMP` — Surface Compositor & Legibility Guard

**Responsibility:** Composite safety and QM surfaces on the budgeted GPU partition, enforce ISO 15008 legibility parameters and ISO 15005 priority, and isolate QM guest buffers via IOMPU. AUTOSAR **Adaptive (AP)** ASIL-B *(illustrative)* composition guard on `HPC-COCKPIT`. Traces `FR-DISP-001`, `FR-DISP-004`, `SEC-DISP-001`, `ENV-DISP-003`.

#### 5.1.1 Block architecture (Diagram 3 — `flowchart`)

```mermaid
flowchart TD
  PRIO["surface_prio from SWC-IF-DISP-PRIO"] --> LAY["Layer and overlay allocator"]
  QM["ECU-IF-ICU and ECU-IF-NAV guest buffers"] --> IOMPU["IOMPU and buffer access gate"]
  IOMPU --> LAY
  STYLE["ISO 15008 font contrast luminance profile"] --> REND["GPU render and hardware compositor"]
  LAY --> REND
  REND --> GMSL["GMSL2 TX and panels"]
  LIVE["frame_live from SWC-IF-DISP-LIVE"] --> REND
  REND -- "Render timeout or stall" --> FS["Fail-safe: request direct panel pattern"]
  FS --> ISL["Safety island direct path"]
```

#### 5.1.2 Decision flowchart — composition admission and fail-safe branch (Diagram 4 — `flowchart`)

Traces `SEC-DISP-001`, `FR-DISP-004`, `IF-DISP-001`.

```mermaid
flowchart TD
  START["Surface submission"] --> AUTH["Guest buffer authorised by IOMPU"]
  AUTH -- "No" --> FS["Fail-safe: discard surface and emit IdsM event"]
  AUTH -- "Yes" --> PRIO["surface_prio evaluated"]
  PRIO -- "QM below safety" --> DEFER["Defer QM layer during safety window"]
  PRIO -- "Safety surface" --> LEG["ISO 15008 contrast luminance size profile"]
  LEG -- "Out of profile" --> CLAMP["Fail-safe: apply safe profile or reject layer"]
  LEG -- "Within profile" --> REND["Render within GPU budget"]
  REND --> LIVE["frame_live confirmed"]
  LIVE -- "No" --> DIRECT["Fail-safe: safety island direct panel"]
  LIVE -- "Yes" --> OUT["Present on GMSL2"]
  FS --> END["End"]
  DEFER --> OUT
  CLAMP --> OUT
  DIRECT --> END
  OUT --> END
```

#### 5.1.3 Interaction sequence — safety promotion and QM suppression (Diagram 5 — `sequenceDiagram`)

Traces `UC-DISP-002`, `IF-DISP-001`, `IF-DISP-002`.

```mermaid
sequenceDiagram
  participant ADAS as "HPC-ADAS"
  participant CDC as "ECU-IF-CDC"
  participant PRIO as "SWC-IF-DISP-PRIO"
  participant COMP as "SWC-IF-DISP-COMP"
  participant LIVE as "SWC-IF-DISP-LIVE"
  participant PAN as "Panels via GMSL2"
  ADAS->>CDC: "ar_overlay and mrm_state with E2E"
  CDC->>PRIO: "Forward through unidirectional bridge"
  PRIO->>COMP: "Promote safety surface_prio and defer QM"
  COMP->>COMP: "Apply ISO 15008 profile and composite"
  COMP->>PAN: "Present safety surface"
  LIVE->>PAN: "Monitor frame_live and GMSL2 link state"
  Note over COMP,PAN: "On stall the safety island bypasses the compositor"
```

#### 5.1.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-DISP-COMP`, ASIL-B *(illustrative)* composition guard, `HPC-COCKPIT` GPU partition | D5 §6 + *(assumption)* |
| Inputs | `surface_prio`, E2E `tell-tale_req` / `ar_overlay` / `mrm_state`, `hmi_theme`, QM guest buffers, ISO 15008 luminance profile | [R1][R2][R6] |
| Outputs | Composited frame stream, `frame_live` heartbeat, Dem events, IdsM bypass events | D5 §6 signal set |
| Scheduling | 60 fps *(illustrative)* composition budget, 16.7 ms frame slot *(illustrative)*; touch-to-photon < 50 ms *(illustrative)* | *(illustrative)* |
| Calibration | ISO 15008 daylight/night luminance profiles, font/contrast table [R1], GPU/WCET budget, IOMPU region map | [R1] + *(illustrative)* |
| Failure modes / DTC | Panel / link fault `B1291` *(illustrative)*; render stall or internal fault `B1342` *(illustrative)*; lost `veh_speed` / `tell-tale_req` `U0100` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x19` / `0x22` `surface_prio` / `frame_live` DID; `0x2E` priority-table write requires `0x29` Authentication | [R8] |
