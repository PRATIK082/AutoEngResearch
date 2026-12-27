# ECU-AD-DSSAD Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dssad.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dssad.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `SWC-DSSAD-CAPT` | Occurrence ingress, E2E/timestamp validation, data-element snapshot assembly | ASIL-D | `SAFETY-ISLAND` ASIL-D partition + AP-to-CP bridge from `HPC-ADAS` | 10 ms monitor + event-driven on occurrence *(illustrative)* | ADS mode, transition demand, MRM, driver availability, StbM/gPTP time | `OccurrenceSnapshot`, capture health, E2E status |
| `SWC-DSSAD-SEAL` | Append-only sealed NVM commit, HSM digest chain, monotonic counter, FIFO overwrite, power-loss atomicity | ASIL-D / SEC | `SAFETY-ISLAND` ASIL-D partition + HSM + dedicated NVM region | Event-driven on occurrence snapshot + 10 ms monitor *(illustrative)* | `OccurrenceSnapshot`, HSM seal key, variant manifest | Sealed record slot, seal-chain digest, `U1D` DTCs |
| `SWC-DSSAD-RETR` | Authenticated read-only retrieval, UDS DID chunking, chain-of-custody digest, RXSWIN exposure | QM / CAL 3 *(assumption)* | `SAFETY-ISLAND` secured diagnostic partition behind `ECU-SY-DCM` | Event-driven on UDS request, lower priority than ASIL-D runnables *(illustrative)* | `0x29`/`0x27` session state, sealed NVM read, RXSWIN | Sealed bundle chunks, NRC, security event log |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-DSSAD-FUN-001..004`, `REQ-DSSAD-SAF-002`, `REQ-DSSAD-SEC-001`):

```mermaid
flowchart TD
  A["ADS occurrence notification with gPTP capture time"] --> B{"Signed variant manifest and secure boot OK?"}
  B -->|"no"| Z["Fail-closed sealing and set U1D41 DTC"]
  B -->|"yes"| C{"E2E Profile 5 CRC counter and StbM lock OK?"}
  C -->|"no"| Y["Bounded volatile queue and DEGRADED_RECORDING"]
  C -->|"yes"| D["SWC-DSSAD-CAPT assemble data-element snapshot"]
  D --> E{"Sequence monotonic and record within static size cap?"}
  E -->|"no"| Z
  E -->|"yes"| F["SWC-DSSAD-SEAL compute HSM digest chain"]
  F --> G{"Atomic NVM commit and power hold-up OK?"}
  G -->|"no"| Y
  G -->|"yes"| H{"Storage region full?"}
  H -->|"yes"| I["FIFO overwrite oldest record and preserve chain"]
  H -->|"no"| J["Append sealed record"]
  I --> K["SWC-DSSAD-RETR exposes read-only sealed bundle"]
  J --> K
  U["Authenticated UDS read request"] --> V{"0x29 Authentication or hardened 0x27 session active?"}
  V -->|"no"| W["Return NRC 0x33 or 0x34 and log security event"]
  V -->|"yes"| K
```

Diagram D6 — Occurrence capture-to-seal and power-loss sequence (traces `REQ-DSSAD-PRF-001`, `REQ-DSSAD-IF-003`, `STP-DSSAD-005`):

```mermaid
sequenceDiagram
  participant ADS as "ECU-AD-ADS"
  participant CTL as "ECU-AD-CTRL"
  participant TSYNC as "ECU-NW-TSYNC"
  participant CPT as "SWC-DSSAD-CAPT"
  participant SEAL as "SWC-DSSAD-SEAL"
  participant HSM as "HSM"
  participant NVM as "DSSAD sealed NVM"
  participant DEM as "ECU-SY-DEM"
  TSYNC->>CPT: "StbM and 802.1AS time with sync status"
  ADS->>CPT: "Transition demand occurrence E2E Profile 5"
  CTL->>CPT: "MRM start and severe failure occurrence"
  CPT->>CPT: "Validate E2E counter CRC and monotonic sequence"
  CPT->>SEAL: "Timestamped OccurrenceSnapshot"
  SEAL->>HSM: "Compute MAC over previous digest sequence and payload"
  HSM-->>SEAL: "Seal digest and monotonic counter increment"
  SEAL->>NVM: "Atomic append or FIFO overwrite commit"
  NVM-->>SEAL: "Write verify OK"
  SEAL->>DEM: "Recording health OK"
  Note over ADS,DEM: "Fault injection: power cut during seal commit"
  NVM-->>SEAL: "Commit interrupted within 500 ms hold-up assumption"
  SEAL->>NVM: "Roll back to last valid sealed prefix"
  SEAL->>DEM: "Report U1D21 and DEGRADED_RECORDING"
```

Diagram D7 — `ECU-AD-DSSAD` operating state machine (traces `REQ-DSSAD-SAF-002`, `REQ-DSSAD-DIA-001`, `UC-DSSAD-006`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and HSM key check" as BOOT
  state "MANIFEST_CHECK DSSAD schema and RXSWIN" as MAN
  state "SYNC_WAIT StbM and gPTP lock" as SYNC
  state "RECORDING sealed append active" as REC
  state "BUFFERED volatile bounded queue timebase lost" as BUF
  state "FAIL_CLOSED sealing halted prefix preserved" as CLOSED
  state "SERVICE authenticated read-only retrieval" as SVC
  [*] --> BOOT
  BOOT --> CLOSED : "signature or HSM provision failed"
  BOOT --> MAN : "secure boot pass"
  MAN --> CLOSED : "variant manifest or RXSWIN invalid"
  MAN --> SYNC : "signed manifest accepted"
  SYNC --> BUF : "timebase holdover expired assumption"
  SYNC --> REC : "gPTP lock and E2E OK"
  BUF --> REC : "timebase restored within 500 ms assumption"
  BUF --> CLOSED : "buffer overflow or holdup exhausted"
  REC --> BUF : "timebase lost or seal deadline miss"
  REC --> CLOSED : "seal chain break or NVM write fail"
  CLOSED --> SVC : "authenticated diagnostic session"
  SVC --> BOOT : "signed A/B slot or manifest committed"
```

---
