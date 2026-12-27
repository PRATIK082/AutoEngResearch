# SWC-CH-SCM-DIA

**Parent ECU:** `ECU-CH-SCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-scm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-scm.md).

### 6.1 `SWC-CH-SCM-DIA` — E2E, Diagnostics and Calibration Gateway

**Purpose:** validate CAN FD E2E P05/P04 and LIN 2.2A status, expose UDS/DoIP services, store Dem events/freeze frames, and bind signed ride-height calibration and RXSWIN.

```mermaid
flowchart LR
  CAN["CAN FD height and VDC P05"] --> CHK["E2E P05 CRC16 counter Data ID"]
  LIN["LIN height sensor status"] --> LCHK["LIN checksum and timeout"]
  CHK --> GATE{"All PDUs valid"}
  LCHK --> GATE
  GATE -->|"YES"| PUB["Publish validated input set"]
  GATE -->|"NO"| SAFE["Publish degraded bitfield and hold request"]
  DCM["Dcm UDS 0x27 0x29 0x22 0x2E 0x31"] --> AUTH{"Authenticated and stationary"}
  AUTH -->|"YES"| NVM["Signed NvM calibration and RXSWIN"]
  AUTH -->|"NO"| NEG["Negative response and security log"]
```

```mermaid
flowchart TD
  RX["100 ms diagnostics runnable"] --> C{"CAN E2E counter delta ok"}
  C -->|"NO"| TO["E2E timeout or jump"]
  C -->|"YES"| CRC{"CRC and Data ID pass"}
  CRC -->|"NO"| COR["Corruption fault"]
  CRC -->|"YES"| L{"LIN frames within timeout"}
  L -->|"NO"| LINTO["LIN dropout"]
  L -->|"YES"| OK["Publish valid bitfield"]
  TO --> FAIL["Request HOLD current height and tank pressure"]
  COR --> FAIL
  LINTO --> FAIL
  FAIL --> DTC["Dem report U0100 U0121 C1C00 and yellow lamp"]
```

```mermaid
sequenceDiagram
  autonumber
  participant VDC as ECU CH VDC
  participant DIA as SWC CH SCM DIA
  participant LVL as SWC CH SCM LEVEL
  participant VLV as SWC CH SCM VALVE
  participant DCM as Dcm UDS
  VDC->>DIA: CAN FD P05 speed and stability envelope
  DIA->>DIA: Check CRC16 counter Data ID
  DIA->>LVL: Validated speed and stability envelope
  Note over VDC,VLV: Inject E2E counter jump on advisory mode PDU
  VDC-->>DIA: Stale counter with valid CRC
  DIA->>VLV: Cancel advisory mode and request HOLD
  DIA->>DCM: Dem event U0121 and freeze frame
  DCM-->>DIA: 0x19 read on workshop request
```

| Aspect | Specification |
|---|---|
| Inputs | CAN FD P05/P04 PDUs from `ECU-CH-VDC` and ride-height switch; LIN sensor status; UDS requests; NvM signed calibration |
| Outputs | Validated mode/speed bitfield; Dem events; DID/RID responses; RXSWIN |
| Scheduling | 100 ms *(illustrative)* plus event UDS; WCET 0.6 ms *(illustrative)* |
| Calibration | Per-PDU MaxDeltaCounter, LIN timeout, diagnostic session and authentication policy *(illustrative)* |
| Failure modes | CRC/counter error, LIN bus dropout, replayed advisory mode, calibration signature mismatch |
| DTC / UDS | `U0100`, `U0121`, `C1C00` *(illustrative)*; services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` |

**Implements:** `SWE1-SCM-001`, `REQ-SCM-IF-001`, `REQ-SCM-SEC-002`, `REQ-SCM-DIA-001`. **Status**: Approved *(pending TARA and integration sign-off)*.
