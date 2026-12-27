# SWC-CH-VDC-E2E

**Parent ECU:** `ECU-CH-VDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-vdc.md).

### 6.1 `SWC-CH-VDC-E2E` — E2E, SecOC and Diagnostics Gateway

**Purpose:** validate every incoming and outgoing safety PDU, enforce freshness/MAC, supervise timeouts, and expose UDS/DoIP diagnostics and signed variant coding without allowing diagnostic traffic to influence the 5 ms arbitration loop.

```mermaid
flowchart LR
  IMU["IMU and ADAS P04"] --> CHK4["E2E P04 CRC32 counter length Data ID"]
  WSS["Wheel SAS RWS P05"] --> CHK5["E2E P05 CRC16 counter Data ID"]
  CHK4 --> GATE{"P04 and SecOC pass"}
  CHK5 --> GATE
  GATE -->|"YES"| PUB["Publish validated signal set to FUSE"]
  GATE -->|"NO"| DEM["Dem event and freeze frame"]
  DEM --> SAFE["Publish invalid bitfield to FUSE and ARB"]
  DCM["Dcm UDS 0x27 0x29 0x22 0x2E 0x31"] --> AUTH{"Authenticated and stationary"}
  AUTH -->|"YES"| NVM["Signed NvM calibration and RXSWIN"]
  AUTH -->|"NO"| NEG["Negative response and security log"]
```

```mermaid
flowchart TD
  RX["10 ms E2E supervision runnable"] --> C{"Counter delta within MaxDeltaCounter"}
  C -->|"NO"| TO["Timeout or counter jump"]
  C -->|"YES"| CRC{"CRC and Data ID pass"}
  CRC -->|"NO"| COR["Corruption fault"]
  CRC -->|"YES"| MAC{"SecOC MAC and freshness pass on ADAS PDU"}
  MAC -->|"NO"| REP["Replay or spoof fault"]
  MAC -->|"YES"| OK["Set PDU valid bit"]
  TO --> FAIL["Set PDU invalid and request ARB authority return"]
  COR --> FAIL
  REP --> FAIL
  FAIL --> DTC["Dem report U0100 U0121 U0293 and yellow lamp"]
```

```mermaid
sequenceDiagram
  autonumber
  participant IMU as IMU sensor node
  participant E2E as SWC CH VDC E2E
  participant FUSE as SWC CH VDC FUSE
  participant ARB as SWC CH VDC ARB
  participant DCM as Dcm UDS
  IMU->>E2E: CAN FD P04 yaw rate 5 ms
  E2E->>E2E: Check CRC32 counter length Data ID
  E2E->>FUSE: Validated yaw rate and lateral accel
  Note over IMU,ARB: Inject replayed ADAS stability PDU
  IMU-->>E2E: Stale freshness value with valid CRC
  E2E->>E2E: SecOC freshness check fails
  E2E->>ARB: ADAS invalid bit and authority cancel request
  E2E->>DCM: Dem event U0293 and freeze frame
  DCM-->>E2E: 0x19 report on workshop request
```

| Aspect | Specification |
|---|---|
| Inputs | CAN FD P04/P05 PDUs from IMU, `ECU-CH-EBCM`, `ECU-CH-EPS`, `ECU-CH-RWS`, `ECU-CH-CA`; UDS request from gateway; signed calibration from NvM |
| Outputs | Validated signal set + per-PDU validity bitfield to `FUSE`/`ARB`; Dem events; DID/RID responses; RXSWIN |
| Scheduling | 10 ms *(illustrative)* supervision plus ISR timestamp capture; WCET 0.9 ms *(illustrative)* |
| Calibration | Per-PDU MaxDeltaCounter, timeout, Data ID, SecOC freshness window and allowed diagnostic session — all *(illustrative)* |
| Failure modes | CRC/counter error, replay, bus-off, diagnostic flood, calibration signature mismatch |
| DTC / UDS | `U0100`, `U0121`, `U0293`, `C0460` *(illustrative)*; services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` |

**Implements:** `SWE1-VDC-001`, `REQ-VDC-IF-001`, `REQ-VDC-IF-002`, `REQ-VDC-SEC-002`. **Status**: Approved *(pending TARA and integration sign-off)*.
