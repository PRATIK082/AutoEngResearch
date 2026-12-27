# SWC-SY-HBMON

**Parent ECU:** `ECU-SY-SAFE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-safe.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-safe.md).

### 6.1 `SWC-SY-HBMON` — Cross-HPC Health & E2E/Program-Flow Monitoring

**Responsibility:** receive and validate all safety-relevant CAN FD supervision frames, execute E2E Profile 4 checks and optional SecOC freshness verification, monitor cross-HPC program-flow checkpoints and hardware eFuse/bus-guardian plausibility, maintain per-channel debounce counters, and publish a supervision verdict plus safe-default substitution flags to `SWC-SY-SAFEGATE`. ASIL-D.

| Direction | Port / signal | Type / protection | Period | Source / sink |
|---|---|---|---|---|
| In | Zone and HPC heartbeat frames | CAN FD, E2E Profile 4, optional SecOC MAC/freshness | `20 ms` *(illustrative)* | `ZCU-*`, `HPC-CENTRAL`, `HPC-ADAS` |
| In | Edge actuator status frames | CAN FD, E2E Profile 4 | `10 ms` *(illustrative)* | `ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-PT-VCU` |
| In | eFuse trip, bus-guardian plausibility, supply/clock monitor | Discrete / ADC / SPI, dual-inverted where safety-relevant | Event / `10 ms` | Board hardware |
| In | AP program-flow checkpoint summary | E2E-protected status *(assumption: mirrored to island via safety channel)* | `20 ms` | `ara::phm` on `HPC-ADAS` |
| Out | `SupervisionVerdict`, `SafeDefaultMask`, `E2EErrorCounters` | Static RTE sender-receiver, ASIL-D | `10 ms` | `SWC-SY-SAFEGATE` |
| Out | `SupervisionEvent` | Dem event / EDR latch request | On fault transition | `SWC-SY-FIDIAG` |

**Scheduling:** `E2ECheck_Run` on PDU reception (interrupt-deferred, WCET `<= 0.2 ms` *(illustrative)*); `Supervise_Run` cyclic `10 ms`, WCET `<= 3 ms` *(illustrative)*. All state is statically allocated.

**Calibration:** `HeartbeatPeriod` `20 ms`, `MissLimit` `3`, `MaxDeltaCounter` `2`, `E2EErrorStormLimit` `5` per `100 ms`, `ProgramFlowCheckpointWindow` `20 ms`, `SafeDefaultMask` map — all *(illustrative)* and CRC-protected with last-known-good fallback.

**Diagram 6 — `SWC-SY-HBMON` Block Architecture** (traces `REQ-SAFE-FUN-002`, `REQ-SAFE-IF-001`).

```mermaid
flowchart LR
  CAN["CAN FD Rx PDUs"] --> E2E["E2E P04 check length CRC counter DataID"]
  SEC["SecOC freshness and MAC check optional"] --> E2E
  E2E --> DBG["Per-channel debounce and miss counters"]
  HWIO["eFuse bus-guardian and supply monitor"] --> PL["Plausibility and program-flow checkpoints"]
  DBG --> VERD["Supervision verdict and safe-default mask"]
  PL --> VERD
  VERD --> OUT["RTE port to SWC-SY-SAFEGATE"]
  DBG --> DEM["Dem and EDR event output"]
```

**Diagram 7 — `SWC-SY-HBMON` E2E and Heartbeat Decision Flowchart** (traces `REQ-SAFE-FUN-001`, `REQ-SAFE-PERF-001`).

```mermaid
flowchart TD
  RX["Receive supervision PDU"] --> LEN{"Length and DataID valid"}
  LEN -->|"No"| ERR["E2E_ERROR increment counter substitute safe default"]
  LEN -->|"Yes"| CRC{"CRC32 P4 and counter delta valid"}
  CRC -->|"No"| ERR
  CRC -->|"Yes"| FRESH{"SecOC freshness valid where configured"}
  FRESH -->|"No"| ERR
  FRESH -->|"Yes"| SEC{"MAC valid where configured"}
  SEC -->|"No"| ERR
  SEC -->|"Yes"| MISS["Reset miss counter for channel"]
  ERR --> LIMIT{"Debounce or storm limit reached"}
  LIMIT -->|"No"| DEG["Verdict DEGRADED safe-default mask set"]
  LIMIT -->|"Yes"| TRIP["Verdict LOST demand arbitration"]
  MISS --> TIMEOUT{"All expected channels received within window"}
  TIMEOUT -->|"No"| LIMIT
  TIMEOUT -->|"Yes"| OK["Verdict NOMINAL"]
```

**Diagram 8 — `SWC-SY-HBMON` Reception and Fault Injection Sequence** (traces `ITP-SAFE-002`, `UC-SAFE-003`).

```mermaid
sequenceDiagram
  participant ZCU as ZCU-FL
  participant HPC as HPC-ADAS
  participant CAN as CAN FD safety channel
  participant HB as SWC-SY-HBMON
  participant FG as SWC-SY-SAFEGATE
  participant FI as SWC-SY-FIDIAG
  ZCU->>CAN: "Heartbeat P04 CRC counter DataID"
  HPC->>CAN: "Program-flow checkpoint and heartbeat P04"
  CAN->>HB: "PDU indication"
  HB->>HB: "E2E_P04Check and SecOC verify"
  HB->>FG: "SupervisionVerdict NOMINAL mask zero"
  Note over FI,HB: "Fault injection bench injects counter jump and CRC corruption"
  FI->>HB: "Bounded self-test PDU with invalid CRC"
  HB->>HB: "E2E_P04STATUS_ERROR debounce increment"
  HB->>FG: "SafeDefaultMask set and DEGRADED verdict"
  HB->>FI: "Dem event request with freeze frame"
```

**Diagram 9 — `SWC-SY-HBMON` E2E Supervision State Machine** (traces `REQ-SAFE-IF-001`, AUTOSAR E2E state semantics).

```mermaid
stateDiagram-v2
  state "Init Wait for First Valid PDU" as INIT
  state "E2E OK" as OK
  state "E2E OK Some Lost" as SOME
  state "E2E Repeated" as REP
  state "E2E Wrong Sequence" as SEQ
  state "E2E Error" as ERR
  state "Debounce Trip Lost" as LOST
  [*] --> INIT
  INIT --> OK : "STATUS_OK"
  INIT --> ERR : "STATUS_ERROR"
  OK --> SOME : "STATUS_OKSOMELOST"
  OK --> REP : "STATUS_REPEATED"
  OK --> SEQ : "STATUS_WRONGSEQUENCE"
  OK --> ERR : "STATUS_ERROR or NONEWDATA timeout"
  SOME --> OK : "STATUS_OK"
  SOME --> ERR : "STATUS_ERROR or storm limit"
  REP --> OK : "STATUS_OK"
  REP --> ERR : "STATUS_REPEATED repeated beyond limit"
  SEQ --> OK : "STATUS_OK"
  SEQ --> LOST : "WRONGSEQUENCE beyond MaxDeltaCounter"
  ERR --> OK : "STATUS_OK after recovery window"
  ERR --> LOST : "MissLimit or storm limit reached"
  LOST --> INIT : "Authorised reset and confirmed channels"
```

**Failure modes and DTC/UDS:**

| Failure mode | Detection | Reaction | Symbolic DTC / UDS |
|---|---|---|---|
| CRC32 or DataID mismatch, wrong length | `E2E_P04STATUS_ERROR` | Safe-default substitution, debounce, Dem event | `SY_SAFE_E2E_CRC`, `SY_SAFE_E2E_DATAID` via `0x19` |
| Counter jump or repetition | `WRONGSEQUENCE` / `REPEATED` | Safe-default substitution, channel degradation | `SY_SAFE_E2E_SEQ`, `U0140-87` (FTB `0x87`) lost upstream frames |
| SecOC freshness/MAC fail | Freshness window / MAC compare | Drop frame, treat as lost channel, security event | `SY_SAFE_SECOC_FAIL` + timestamped event to `ECU-SY-SOC` |
| Program-flow checkpoint missing | Logical supervision timeout | Verdict LOST, arbitration request | `SY_SAFE_PFM_TRIP` |
| eFuse or bus-guardian plausibility loss | Discrete/ADC dual readback | Immediate arbitration request | `SY_SAFE_EFUSE`, `SY_SAFE_BUSGUARD` |
