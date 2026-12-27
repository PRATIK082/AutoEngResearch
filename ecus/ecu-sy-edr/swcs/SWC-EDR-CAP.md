# SWC-EDR-CAP

**Parent ECU:** `ECU-SY-EDR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-edr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-edr.md).

### 6.1 `SWC-EDR-CAP` — Circular Pre-Crash Capture and Crash Sampling

**Architecture (SWE.2/SWE.3):**

```mermaid
flowchart LR
  DYN["CAN FD dynamics E2E and SecOC"] --> CHK["ChannelHealth and freshness gate"]
  PULSE["Crash pulse and restraint hardwired"] --> TRIG["TriggerArbiter_Run"]
  STB["StbM gPTP time"] --> TS["Timestamp and sequence allocator"]
  CHK --> PRE["PreCrashCapture_Run 10 Hz circular buffer -20 to 0 s"]
  CHK --> CR["CrashCapture_Run 100 Hz 0 to 250 ms"]
  TS --> PRE
  TS --> CR
  PRE --> TZ["Time-zero freeze and window alignment"]
  CR --> TZ
  TRIG --> TZ
  TZ --> OUT["PreCrashFrame and DeltaVSample to SWC-EDR-LATCH"]
  CHK -- "Invalid or stale PDU" --> FLAG["Degraded channel flag to Dem"]
```

Diagram 5 cites `REQ-EDR-FUN-001`, `REQ-EDR-FUN-003`, `REQ-EDR-IF-001` and 49 CFR 563.7 timing.

**Decision with explicit fail-safe branch:**

```mermaid
flowchart TD
  SAMPLE["Sample received with timestamp"] --> FRESH{"E2E CRC counter DataID and SecOC freshness valid"}
  FRESH -- "No" --> SAFE["Substitute marked-invalid sample and latch degraded channel flag"]
  SAFE --> KEEP["Preserve last valid CRC-protected buffer and timebase continuity"]
  FRESH -- "Yes" --> WIN{"Within -20 to 0 s or 0 to 250 ms window"}
  WIN -- "No" --> DROP["Drop out-of-window sample and log sequence anomaly"]
  WIN -- "Yes" --> WRITE["Write bounded static slot and increment monotonic sequence"]
  WRITE --> TRIG{"Trigger threshold > 8 km/h in 150 ms or restraint deployed"}
  TRIG -- "Yes" --> FREEZE["Fix time zero and request SWC-EDR-LATCH write-once commit"]
  TRIG -- "No" --> SAMPLE
```

Diagram 6 realises `UC-EDR-001`/`UC-EDR-002` with fail-safe sample degradation instead of silent corruption.
