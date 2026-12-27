# SWC-AD-ACC-ARBITER

**Parent ECU:** `ECU-AD-ACC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-acc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-acc.md).

### 6.3 `SWC-AD-ACC-ARBITER` — Driver Override, AEBS Priority and Supervisor Gate

**Responsibility:** arbitrate driver pedal override, AEBS emergency deceleration priority, `ECU-AD-DC` active mode / ODD status and `SAFETY-ISLAND` supervisor verdict; hold the dual-inverted release enable only when all gates pass. Traces `REQ-ACC-FUN-003`, `REQ-ACC-SAF-001`, `REQ-ACC-SEC-001`, `UTP-ACC-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `DriverOverride` | in | Pedal sensors / `ECU-PT-VCU` | 10 ms *(illustrative)* | Pedal state, torque request; E2E Profile 5, SecOC |
| `AebsPriority` | in | `ECU-AD-CA` / `ECU-AD-DC` | 10 ms *(illustrative)* | AEBS active/cancel request, E2E Profile 5 |
| `ActiveMode` / `ODDStatus` | in | `ECU-AD-DC` | 10–20 ms *(illustrative)* | SOME/IP service, DDS QoS deadline |
| `SupervisorVerdict` | in | `ECU-AD-CA` / `ECU-AD-CTRL` | 10 ms *(illustrative)* | Independent agreement / cancellation, E2E Profile 5 |
| `ReleaseEnable` | out | `SWC-AD-ACC-REQTX` | 10 ms *(illustrative)* | Dual-inverted 16-bit safety enable + reason code |

Diagram D14 — `ARBITER` block architecture:

```mermaid
flowchart LR
  PED["Driver pedal override"] --> DIAG["Override plausibility and stuck-signal diagnosis"]
  AEBS["AebsPriority and ActiveMode"] --> PRIO["Authority priority table"]
  SUP["SupervisorVerdict"] --> VOTE["Dual-channel agreement check"]
  DIAG --> LATCH["Dual-inverted release latch"]
  PRIO --> LATCH
  VOTE --> LATCH
  LATCH --> OUT["ReleaseEnable or Suppress with reason"]
```

Diagram D15 — `ARBITER` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate override, AEBS, mode and supervisor inputs"] --> B{"Override E2E and plausibility OK?"}
  B -->|"no"| Z["Fail-safe: assume override active, invalidate ReleaseEnable, U1A59"]
  B -->|"yes"| C{"Driver pedal override asserted?"}
  C -->|"yes"| Z
  C -->|"no"| D{"AEBS emergency deceleration or ADS mode interlock active?"}
  D -->|"yes"| Z
  D -->|"no"| E{"Supervisor agreement OK?"}
  E -->|"no"| Z
  E -->|"yes"| F["Set dual-inverted ReleaseEnable"]
```

Diagram D16 — `ARBITER` sequence:

```mermaid
sequenceDiagram
  participant PED as "Driver pedal and VCU"
  participant CA as "ECU-AD-CA AEBS"
  participant ARB as "ARBITER"
  participant ISL as "SAFETY-ISLAND supervisor"
  participant RQ as "REQTX"
  PED->>ARB: "DriverOverride and pedal torque E2E"
  CA->>ARB: "AebsPriority state"
  ISL->>ARB: "SupervisorVerdict agreement"
  ARB->>RQ: "ReleaseEnable dual-inverted"
  Note over PED,RQ: "Fault injection: AEBS emergency deceleration"
  CA-->>ARB: "AebsPriority asserted"
  ARB->>RQ: "Invalidate ReleaseEnable and report U1A12"
```

**Calibration / failure modes:** override threshold and AEBS priority hysteresis signed DID behind `0x27` or `0x29`; `U1A12` ACC cancelled, `U1A59` override fault, `U1A5A` AEBS arbitration conflict, `U1A5B` supervisor mismatch. Latch dual-inverted; any bit-flip or timeout invalidates release. Scheduling: `ACC_Arbitrate()` 10 ms *(illustrative)*, WCET <1 ms *(assumption)*.
