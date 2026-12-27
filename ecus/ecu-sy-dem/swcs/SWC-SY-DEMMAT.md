# SWC-SY-DEMMAT

**Parent ECU:** `ECU-SY-DEM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dem.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dem.md).

### 6.2 `SWC-DEM-MATURITY` — DTC/DFC Maturity, Status Byte & Aging (refines `SWC-SY-DEMMAT`)

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Debounced inputs"]
    VERD["Debounced FAILED or PASSED"]
    CYCLE["Operation cycle and aging counter"]
    SUSP["0x85 DTC suspension flag"]
  end
  subgraph MOD["SWC-DEM-MATURITY internals"]
    STATUS["8 bit DTC status byte manager"]
    PRIO["DTC priority and capacity eviction"]
    AGE["Aging and healing evaluator"]
    MAP["Event to DTC DFC mapping"]
  end
  subgraph OUT["Outputs"]
    DTC["Matured DTC with status byte"]
    NOTIFY["Storage FiM and VHM notification"]
  end
  VERD --> MAP
  CYCLE --> AGE
  SUSP --> STATUS
  MAP --> STATUS
  STATUS --> PRIO
  AGE --> STATUS
  PRIO --> DTC
  STATUS --> NOTIFY
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Debounced verdict or cycle event"] --> SUSP["0x85 02 suspension active for this event"]
  SUSP -->|"Yes and non safety"| DEFER["Defer storage and retain safety relevant reporting"]
  SUSP -->|"No or safety"| MAT["Update status byte bits 0 to 7"]
  MAT --> CONF["Confirmed DTC or heal criterion met"]
  CONF -->|"Yes"| CAP["Capacity available or evict lowest priority aged DTC"]
  CAP -->|"No"| FALL["Preserve confirmed safety DTC and report SY_DEM_CAPACITY"]
  CAP -->|"Yes"| FIRE["Trigger snapshot FiM and VHM update"]
  DEFER --> CYCLE["Restore 0x85 01 on commit rollback or timeout"]
  FALL --> FIRE
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant EV as "SWC-DEM-EVENT"
  participant MAT as "SWC-DEM-MATURITY"
  participant STOR as "SWC-DEM-STORAGE"
  participant FIM as "SWC-DEM-FIM"
  participant VHM as "ECU-SY-VHM"
  EV->>MAT: "Debounced FAILED verdict with event ID"
  MAT->>MAT: "Set testFailed pendingDTC and confirmedDTC per policy"
  MAT->>STOR: "Request freeze frame for confirmed DTC"
  STOR-->>MAT: "Snapshot commit status"
  MAT->>FIM: "Confirmed DTC inhibit notification"
  MAT->>VHM: "Matured health snapshot"
  EV->>MAT: "Debounced PASSED verdict over healing cycles"
  MAT->>FIM: "Healed DTC release notification"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "No DTC" as NOD
  state "Pending" as PND
  state "Confirmed" as CNF
  state "Healing" as HEA
  state "Aged out" as AGD
  state "Suspended" as SUS
  [*] --> NOD
  NOD --> PND: "Debounced FAILED threshold reached"
  PND --> CNF: "Confirmed in subsequent operation cycle"
  PND --> NOD: "Healed before confirmation"
  CNF --> HEA: "Passing cycles meet healing criteria"
  HEA --> CNF: "FAILED before heal complete"
  HEA --> AGD: "Healing and aging criteria satisfied"
  CNF --> SUS: "0x85 02 non safety suspension"
  SUS --> CNF: "0x85 01 restored"
  AGD --> NOD: "Clear or aging complete"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `DebouncedVerdict_IF`, `OperationCycle_IF`, `DtcConfig_IF`, `DtcSuspend_IF`. Outputs: `DtcStatusByte_IF`, `MaturityNotify_IF`. |
| Scheduling | Event-driven plus operation-cycle end, WCET <= 200 us *(illustrative)*. |
| Calibration | Debounce thresholds, confirmation cycles, aging cycles, priority order, DTC status-bit policy *(pending OEM diagnostics authority)*. |
| Failure modes | Status-bit inconsistency, capacity overflow, premature aging, 0x85 suspension of safety event, repeated clear/relearn. |
| DTC / UDS | Symbolic `SY_DEM_CAPACITY`, `SY_DEM_STATUS_CRC` *(illustrative)*; UDS `0x19 0x01`/`0x02`/`0x0A`, `0x14`. |
| SWE.3 / SWE.4 guards | Explicit status-bit transition table, priority-based eviction that never evicts confirmed safety DTCs, CRC-checked status record. |
