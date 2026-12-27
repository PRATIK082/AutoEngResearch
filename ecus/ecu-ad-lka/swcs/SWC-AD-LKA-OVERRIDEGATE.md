# SWC-AD-LKA-OVERRIDEGATE

**Parent ECU:** `ECU-AD-LKA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lka.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lka.md).

### 6.3 `SWC-AD-LKA-OVERRIDEGATE` — Driver Override, Mode Interlock and Supervisor Gate

**Responsibility:** arbitrate driver override from `ECU-BD-COL`, `ECU-AD-DC` active mode / ODD status and `SAFETY-ISLAND` supervisor verdict; hold the dual-inverted release enable only when all safety gates pass. Traces `REQ-LKA-FUN-003`, `REQ-LKA-SAF-001`, `REQ-LKA-SEC-001`, `UTP-LKA-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `DriverOverride` | in | `ECU-BD-COL` | 10 ms *(illustrative)* | Boolean + torque threshold, E2E Profile 5, SecOC MAC |
| `ActiveMode` / `ODDStatus` | in | `ECU-AD-DC` | 10–20 ms *(illustrative)* | SOME/IP service, DDS QoS deadline |
| `SupervisorVerdict` | in | `ECU-AD-CA` / `ECU-AD-CTRL` | 10 ms *(illustrative)* | Independent agreement / cancellation, E2E Profile 5 |
| `ReleaseEnable` | out | `SWC-AD-LKA-REQTX` | 10 ms *(illustrative)* | Dual-inverted 16-bit safety enable + reason code |

Diagram D14 — `OVERRIDEGATE` block architecture:

```mermaid
flowchart LR
  OVR["DriverOverride and column torque"] --> DIAG["Override plausibility and stuck-signal diagnosis"]
  MOD["ActiveMode and ODDStatus"] --> ARB["Mode and interlock arbiter"]
  SUP["SupervisorVerdict"] --> VOTE["Dual-channel agreement check"]
  DIAG --> LATCH["Dual-inverted release latch"]
  ARB --> LATCH
  VOTE --> LATCH
  LATCH --> OUT["ReleaseEnable or Suppress with reason"]
```

Diagram D15 — `OVERRIDEGATE` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate override, mode and supervisor inputs"] --> B{"Override E2E and plausibility OK?"}
  B -->|"no"| Z["Fail-safe: assume override active, invalidate ReleaseEnable, U1A50"]
  B -->|"yes"| C{"Driver override or hands-off policy violated?"}
  C -->|"yes"| Z
  C -->|"no"| D{"ActiveMode permits LKA and ODD valid?"}
  D -->|"no"| Z
  D -->|"yes"| E{"Supervisor agreement OK?"}
  E -->|"no"| Z
  E -->|"yes"| F["Set dual-inverted ReleaseEnable"]
```

Diagram D16 — `OVERRIDEGATE` sequence:

```mermaid
sequenceDiagram
  participant COL as "ECU-BD-COL"
  participant DC as "ECU-AD-DC"
  participant OG as "OVERRIDEGATE"
  participant ISL as "SAFETY-ISLAND supervisor"
  participant RQ as "REQTX"
  COL->>OG: "DriverOverride and column torque E2E"
  DC->>OG: "ActiveMode and ODDStatus"
  ISL->>OG: "SupervisorVerdict agreement"
  OG->>RQ: "ReleaseEnable dual-inverted"
  Note over COL,RQ: "Fault injection: driver torque override"
  COL-->>OG: "Override asserted with valid E2E"
  OG->>RQ: "Invalidate ReleaseEnable and report U1A11"
```

**Calibration / failure modes:** override torque threshold and hysteresis signed DID via `0x2E` / `0x31` behind `0x27` or `0x29`; `U1A11` LKA suppressed, `U1A50` override stuck/stale, `U1A54` supervisor mismatch. Latch is dual-inverted; any bit-flip or timeout immediately invalidates release. Scheduling: `LKA_OverrideCheck()` 10 ms *(illustrative)*, WCET <1 ms *(assumption)*.
