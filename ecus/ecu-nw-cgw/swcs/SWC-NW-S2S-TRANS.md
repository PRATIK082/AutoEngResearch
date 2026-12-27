# SWC-NW-S2S-TRANS

**Parent ECU:** `ECU-NW-CGW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-cgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-cgw.md).

### 4.1 `SWC-NW-S2S-TRANS` — Signal-to-Service Translation & PDU Routing

**Role:** AUTOSAR CP Application Software Component above the RTE implementing signal-service-translation and service-signal-translation per AUTOSAR CP R24-11 §6.16, plus CRC-protected static PDU routing (integrating `SWC-NW-ROUTE-MATRIX` from the D7 allocation). **Safety/security:** ASIL-B(D), `safeTranslation`/`secureTranslation`, SecOC, E2E. **PCN offer/subscribe control:** `controlPnc` via `BswM` and `SOME/IP-SD`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Signal → Service | ISignal-PDU from COM (`VehicleSpeed`, `DoorLockCommand`, `ZoneHeartbeat`, `eFuseStatus`) | SOME/IP serialized event to `ara::com` | CP packed byte order → SOME/IP big-endian; E2E CRC/counter/DataID recomputed; SecOC MAC over new layout |
| Service → Signal | SOME/IP event from AP HPC, `0x22`/`0x2E` diagnostic data | ISignal-PDU to COM/PduR on CAN FD or LIN | SOME/IP big-endian → COM packed; E2E/SecOC recomputed |
| Optional tunnel | CAN FD/LIN L-SDU to `IEEE1722Tp` | ACF_CAN / ACF_CAN_BRIEF / ACF_LIN in TSCF/NTSCF AVTP stream | AVTP presentation time; `IEEE1722Tp` forwards at main-function period *(sourced example: 5 ms)* |
| Control | Route-table CRC, `controlPnc`, `syncStatus` | Forward/inhibit decision, `Dem` events | Dual-inverted route status |

**Scheduling:** `Runnable_S2S_RxInd` event-triggered on COM/RTE reception; `Runnable_S2S_TxPeriodic` 10 ms *(illustrative)* aligned to 20 ms `VehicleSpeed` *(illustrative)*; `Runnable_RouteCrcCheck` 100 ms *(illustrative)*. Runs on lockstep M7 partition, WCET <= 1.2 ms per burst *(illustrative)*, CPU <= 25 % *(illustrative)*.

**Calibration / configuration:** `safeTranslation` boolean per `SignalServiceTranslationEventProps` (default `true` for safety events), `secureTranslation` boolean (default `true` for SecOC groups), `DataFilter` after transformation, route table max 4096 entries *(illustrative)*, `IEEE1722TpStreamAcfBusId` and collection trigger *(timeout, threshold, always-trigger)*, COM `ISignalPort.timeout`.

```mermaid
flowchart TD
  subgraph IN["Lower and upper inputs"]
    CAN["COM ISignal-PDU CAN FD or LIN"]
    ETH["SOME-IP serialized event from AP"]
    RC["CRC-protected route table"]
  end
  subgraph CORE["SWC-NW-S2S-TRANS"]
    E2EI["E2E and SecOC verification"]
    MAP["SignalServiceTranslationProps mapping"]
    SER["SOME-IP Serializer or COM-based transformer"]
    E2EO["E2E CRC and SecOC MAC recompute"]
    RT["PduR static route lookup"]
    DBG["Safe default and Dem report"]
  end
  subgraph OUT["Outputs"]
    SE["SOME-IP event to ara-com"]
    PD["ISignal-PDU to CAN FD or LIN"]
    ACF["Optional IEEE 1722 ACF stream"]
  end
  CAN --> E2EI
  ETH --> E2EI
  E2EI --> MAP
  RC --> RT
  MAP --> SER
  SER --> E2EO
  E2EO --> RT
  RT --> SE
  RT --> PD
  RT --> ACF
  E2EI -->|"Invalid CRC counter or MAC"| DBG
  RT -->|"CRC mismatch or no route"| DBG
```

```mermaid
flowchart TD
  START["PDU or event received"]
  ROUTECRC{"Route table CRC valid"}
  E2E{"E2E CRC counter DataID and SecOC MAC valid"}
  SEC{"safeTranslation or secureTranslation set"}
  TRANSLATE["Transform payload layout and serialize"]
  RECALC["Recompute E2E CRC and SecOC MAC over uint8 array"]
  ACL{"Destination route in allowlist and PNC active"}
  FWD["Forward via PduR or SOME-IP"]
  DROP["Discard PDU publish safe default report Dem"]
  START --> ROUTECRC
  ROUTECRC -->|"No"| DROP
  ROUTECRC -->|"Yes"| E2E
  E2E -->|"No"| DROP
  E2E -->|"Yes"| SEC
  SEC -->|"Yes"| TRANSLATE
  SEC -->|"No"| ACL
  TRANSLATE --> RECALC
  RECALC --> ACL
  ACL -->|"Yes"| FWD
  ACL -->|"No"| DROP
```

```mermaid
sequenceDiagram
  participant ZCU as "ZCU-FL signal source"
  participant COM as "COM and E2E Transformer"
  participant S2S as "SWC-NW-S2S-TRANS"
  participant RTE as "RTE and VFB"
  participant SER as "SOME-IP Serializer"
  participant AP as "HPC-CENTRAL ara-com"
  participant DEM as "Dem"
  ZCU->>COM: "CAN FD ISignal-PDU VehicleSpeed with E2E"
  COM->>S2S: "Rte_Receive ISignalPort valid CRC and counter"
  S2S->>S2S: "Route CRC check and mapping lookup"
  S2S->>SER: "Serialized event payload big-endian"
  SER->>S2S: "SOME-IP serialized bytes"
  S2S->>S2S: "Recompute E2E CRC and SecOC MAC"
  S2S->>RTE: "Rte_Send SenderEventPort"
  RTE->>AP: "SOME-IP event over TSN VLAN"
  Note over ZCU,DEM: "Fault injection: corrupted E2E counter on second PDU"
  ZCU->>COM: "PDU with stale alive counter"
  COM->>S2S: "E2E check status E_NOT_OK"
  S2S->>DEM: "Dem_ReportErrorStatus CGW_E2E_SIGNAL_LOSS"
  S2S->>AP: "Published safe-default event with invalid flag"
```

```mermaid
stateDiagram-v2
  [*] --> BOOT
  BOOT --> ACTIVE: "Route table CRC OK and E2E profiles loaded"
  BOOT --> ROUTE_FAULT: "Route CRC mismatch or unsigned table"
  ACTIVE --> TRANSLATING: "Valid PDU or event arrival"
  TRANSLATING --> ACTIVE: "Forward complete"
  ACTIVE --> DEGRADED_E2E: "E2E failure count reaches 3 bursts"
  DEGRADED_E2E --> ACTIVE: "Valid E2E restored with counter resync"
  ACTIVE --> DEGRADED_ROUTE: "PNC inactive or ACL deny"
  DEGRADED_ROUTE --> ACTIVE: "PNC offer or subscribe restored"
  ROUTE_FAULT --> LKG_ACTIVE: "Last-known-good signed table loaded"
  LKG_ACTIVE --> ACTIVE: "Signed table replaced and verified"
  DEGRADED_E2E --> SAFE_SILENT: "Safety-related PDU unavailable beyond FTTI"
  SAFE_SILENT --> ACTIVE: "Zone restart and state resync"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Route-table CRC or signature mismatch | Boot / 100 ms CRC task *(illustrative)* | Inhibit forwarding; load last-known-good; fail-closed | `CGW_ROUTE_CRC` (DFC, `0x19` read); receiver logs `U0140-87` *(illustrative)* |
| E2E CRC/counter/DataID failure or SecOC MAC mismatch | E2E Transformer / SecOC | Discard PDU, publish safe default, debounce 3 bursts *(illustrative)* | `CGW_E2E_SIGNAL_LOSS`; no target-ECU DTC fabricated |
| Byte-order / serializer mismatch | SOME/IP conformance and `STS_S2S_00001` | Drop translated event, log integration error | `CGW_S2S_SERIALIZATION` |
| IEEE 1722 ACF frame late vs AVTP presentation time | `IEEE1722Tp` / consumer presentation check | Do not forward late bus frame | `CGW_ACF_LATE_FRAME`; `0x22` DID for stream counters |
| COM timeout (`ISignalPort.timeout`) | COM reception deadline | Substitute configured safe default | `CGW_SIGNAL_TIMEOUT` |

---
