# SWC-CH-TPMS-RF

**Parent ECU:** `ECU-CH-TPMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tpms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tpms.md).

### 6.1 `SWC-CH-TPMS-RF` — RF Frame Parsing, Counter and CRC

**Purpose:** demodulate UHF wheel transmitter frames, validate transmitter ID, rolling counter and CRC, reject replay/duplicate frames and publish validated pressure/temperature/ID tuples. **Implements**: `REQ-TPMS-FUN-001`, `REQ-TPMS-IF-002`, `REQ-TPMS-SAF-003`.

```mermaid
flowchart LR
  UHF["UHF receiver burst"] --> ID["Transmitter ID lookup"]
  ID --> CNT{"Rolling counter strictly increasing"}
  CNT -->|"NO"| REJ["Reject replay duplicate or out of order"]
  CNT -->|"YES"| CRC{"CRC valid"}
  CRC -->|"NO"| REJ
  CRC -->|"YES"| PRESS["Decode pressure kPa and temp C"]
  PRESS --> OUT["Validated frame to PRES BATT and RELEARN"]
  REJ --> MAL["Malfunction counter increment"]
```

```mermaid
flowchart TD
  START["RF frame event runnable"] --> ID{"Known transmitter ID"}
  ID -->|"NO"| UNK["Queue unknown ID for auto location or relearn"]
  ID -->|"YES"| CNT{"Counter delta within window"}
  CNT -->|"NO"| SAFE["Reject frame, increment malfunction timer, Dem U0121"]
  CNT -->|"YES"| CRC{"CRC16 check pass"}
  CRC -->|"NO"| SAFE
  CRC -->|"YES"| PUB["Publish pressure temp RSSI and ID to downstream SWCs"]
  UNK --> END["No pressure update and no radius change"]
  SAFE --> END
  PUB --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TX as Wheel transmitter
  participant RF as SWC CH TPMS RF
  participant PRES as SWC CH TPMS PRES
  participant BATT as SWC CH TPMS BATT
  participant REL as SWC CH TPMS RELEARN
  TX->>RF: UHF frame ID counter CRC pressure temp
  RF->>RF: Check rolling counter and CRC
  RF->>PRES: Validated pressure kPa and temp C
  RF->>BATT: RSSI and battery flag
  RF->>REL: Correlated wheel ID
  Note over TX,REL: Inject replayed frame with stale counter
  TX-->>RF: Replayed frame with duplicate counter
  RF->>RF: Reject frame and increment malfunction timer
  RF->>PRES: Frame health degraded
  RF->>BATT: Malfunction counter increment
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | UHF RF burst (ID, counter, pressure, temp, battery flag) | kPa, C, bitfield | Rolling counter + CRC + RSSI | Event *(illustrative)* |
| Out | `CH_TPMS_RawPress`, `CH_TPMS_Temp`, `CH_TPMS_ID`, `CH_TPMS_RfHealth` | kPa, C, uint32, bitfield | Internal VFB -> `PRES`, `BATT`, `RELEARN` | Event / 1 s |

**Scheduling & calibration:** `Task_TpmsRf` event + 100 ms housekeeping *(illustrative)*, WCET 0.4 ms *(illustrative)*; calibration: counter window, RF debounce 2–10 s *(illustrative)*, RSSI threshold, regional RF band.

**Failure modes and DTC / UDS** *(all hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Replay / duplicate counter | Counter not strictly increasing | Reject frame, count malfunction | `C0750`–`C0765`, `U0121` |
| CRC failure / RF interference | CRC mismatch or RSSI below threshold | Ignore frame, start malfunction window | `C0750`–`C0765`, `0x19` freeze frame |
| Unknown transmitter ID | ID not in signed registry | Queue auto-location or relearn, no radius change | `C0750`–`C0765` |
