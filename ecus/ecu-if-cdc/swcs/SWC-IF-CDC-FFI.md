# SWC-IF-CDC-FFI

**Parent ECU:** `ECU-IF-CDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-cdc.md).

### 5.4 `SWC-IF-CDC-FFI` — Partition & Unidirectional Bridge Guard

**Block architecture (Diagram D18).** Traces `REQ-IF-CDC-S01`, `REQ-IF-CDC-SEC01`, `REQ-IF-CDC-V01`.

```mermaid
flowchart LR
  MAN["Signed hypervisor partition manifest"] --> PG["R_PartGuard MMU IOMPU setup"]
  SENS["On-die thermal and current sensors"] --> BA["R_BudgetArb CPU GPU memory Ethernet"]
  AGENT["QM guest load agent"] --> BA
  BA --> BG["R_BridgeGuard direction enforcement"]
  BG --> DEC{"Direction or budget breach"}
  DEC -- "No" --> OK["Unidirectional state flow nominal"]
  DEC -- "Yes" --> QR["R_GuestQuarantine IOMPU lock"]
  QR --> SAFE["Safety island direct fail-safe pattern"]
  QR --> DEM["gPTP security event to ECU-SY-SOC"]
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-CDC-SEC01`, `REQ-IF-CDC-E02`.

```mermaid
flowchart TD
  TICK["10 ms FFI supervisor tick"] --> DIR{"Reverse bridge write attempt"}
  DIR -- "Yes" --> LOCK["IOMPU trap quarantine guest and log"]
  DIR -- "No" --> IOMPU{"IOMPU or MMU violation"}
  IOMPU -- "Yes" --> LOCK
  IOMPU -- "No" --> TEMP{"Junction above 105 degC illustrative"}
  TEMP -- "Yes" --> THROT["CPU GPU throttle and B1342"]
  TEMP -- "No" --> BUDGET{"Budget overrun for 3 cycles assumption"}
  BUDGET -- "Yes" --> SHED["Shed RSE then amp then Wi-Fi then dim"]
  BUDGET -- "No" --> LIVE{"frame_live within 50 ms illustrative"}
  LIVE -- "Yes" --> NOM["Nominal"]
  LIVE -- "No" --> ESC["Escalate to VSTATE DISPLAY_SAFE"]
  LOCK --> DEM["Report Dem and security event"]
  THROT --> DEM
  SHED --> DEM
  ESC --> DEM
```

**Sequence diagram (Diagram D20).** QM guest reverse-write quarantine (traces `UC-IF-CDC-05`).

```mermaid
sequenceDiagram
  participant QM as "QM HMI guest"
  participant FFI as "SWC-IF-CDC-FFI"
  participant VSTATE as "SWC-IF-CDC-VSTATE"
  participant DEM as "ECU-SY-DEM"
  QM->>FFI: Attempt write to safety-state bridge page
  FFI--xQM: IOMPU trap deny DMA and quarantine
  FFI->>VSTATE: Assert compositor_liveness_fault
  VSTATE->>VSTATE: Hold ASIL-B tell-tales and direct panel fallback
  FFI->>DEM: Store B1342 and gPTP security event
  FFI->>QM: Controlled restart after 500 ms assumption
```

**State machine (Diagram D21).** Traces `REQ-IF-CDC-S01`, `REQ-IF-CDC-E03`.

```mermaid
stateDiagram-v2
  [*] --> FFI_INIT
  FFI_INIT --> GUARD: Signed manifest verified
  GUARD --> BUDGET_BREACH: Budget overrun detected
  BUDGET_BREACH --> LOAD_SHED: Shed order active
  LOAD_SHED --> GUARD: Load within budget and temperature nominal
  GUARD --> GUEST_QUARANTINE: Reverse write or IOMPU violation
  GUEST_QUARANTINE --> GUEST_RESTART: Safety surface acknowledged by VSTATE
  GUEST_RESTART --> GUARD: Guest signed boot and heartbeat stable
  GUEST_QUARANTINE --> LOAD_SHED: Thermal or supply shedding active
```

**Inputs / outputs and failure handling.** `CH_PartManifest` (signed), `CH_GuestLoad` (100 ms), `CH_SensorTemp` (10 ms), `CH_BridgeCmd` (unidirectional out), `CH_LivenessFault` (ASIL-B(B) direct wire to `VSTATE`). DTCs `B1291`, `B1342`, `U3000`, `U2103` *(illustrative)*; `0x85` denied for safety events.
