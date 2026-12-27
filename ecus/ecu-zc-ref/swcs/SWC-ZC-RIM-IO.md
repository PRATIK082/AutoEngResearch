# SWC-ZC-RIM-IO

**Parent ECU:** `ECU-ZC-REF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-zc-ref.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-zc-ref.md).

### 4.1 `SWC-ZC-RIM-IO` — Rim I/O Abstraction & Body PDU Adapter

**Role:** AUTOSAR CP SWC above RTE migrating legacy `SWC-ZC-IO` body I/O abstraction: hardwired digital/analog acquisition, PWM outputs, LIN master framing, debounce, sensor plausibility and E2E-protected body PDUs. Invalid PDUs are substituted by configured safe defaults and never forwarded. **Safety/security:** ASIL-B / SecOC on rim PDU groups.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Hardware | Hardwired switch/analog inputs, PWM/LIN outputs, rim sensor frames | Debounced switch state, normalised analog value, actuator command | Hardware filter + 10 ms debounce *(illustrative)* |
| Network | `VehicleSpeed`, `DoorLockCommand`, rim body PDUs | E2E-protected ISignal-PDUs via COM/PduR | AUTOSAR E2E CRC, alive counter, DataID; SecOC on safety-adjacent groups |
| Safe state | E2E check fail, ADC out-of-range, LIN bus-off | Configured safe-default PDU + own `Dem` event | 3-miss debounce *(illustrative)*; no invalid PDU forwarded |

**Scheduling:** `Runnable_Rim_Read` 10 ms, `Runnable_Rim_Debounce` 10 ms, `Runnable_Rim_Write` 10 ms *(illustrative)*; WCET <= 0.3 ms per cycle *(illustrative)*. **Calibration:** debounce times, ADC plausibility limits, safe-default map per PDU, LIN schedule table.

```mermaid
flowchart TD
  subgraph HW["Rim hardware"]
    DI["Hardwired digital and analog inputs"]
    DO["PWM and LIN outputs"]
    LB["LIN and CAN FD rim transceivers"]
  end
  subgraph CORE["SWC-ZC-RIM-IO"]
    DEB["Debounce and plausibility"]
    MAP["Body signal to PDU mapping"]
    E2E["E2E protect and safe-default substitution"]
    OWN["Dem event emitter"]
  end
  subgraph BUS["ZCU-FL COM and PduR"]
    COM["COM ISignal-PDUs"]
  end
  DI --> DEB
  DEB --> MAP
  MAP --> E2E
  E2E --> COM
  COM --> E2E
  E2E --> DO
  E2E --> LB
  E2E -->|"Invalid PDU or bus-off"| OWN
```

```mermaid
flowchart TD
  START["Rim input or PDU received"]
  DB{"Debounce and plausibility pass"}
  E2{"AUTOSAR E2E CRC counter and DataID valid"}
  DEF{"Safe-default configured"}
  PUB["Publish E2E-protected body PDU"]
  SAFE["Substitute safe default inhibit output and emit own Dem DFC"]
  START --> DB
  DB -->|"No"| SAFE
  DB -->|"Yes"| E2
  E2 -->|"No"| DEF
  DEF -->|"Yes"| SAFE
  DEF -->|"No"| SAFE
  E2 -->|"Yes"| PUB
```

```mermaid
sequenceDiagram
  participant S as "Rim sensor or LIN device"
  participant IO as "SWC-ZC-RIM-IO"
  participant P as "PduR and E2E Transformer"
  participant D as "Own Dem manager"
  S->>IO: "Switch state and analog sample"
  IO->>IO: "Debounce and plausibility check"
  IO->>P: "ISignal-PDU with E2E CRC counter DataID"
  P-->>IO: "Zone state PDU from ECU-NW-CGW"
  IO->>S: "PWM or LIN actuator command"
  Note over S,D: "Fault injection: corrupted E2E CRC"
  P->>IO: "PDU with invalid E2E CRC"
  IO->>IO: "3-miss debounce expires"
  IO->>S: "Safe-default output"
  IO->>D: "Report own rim PDU E2E DFC"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Invalid E2E CRC / counter / DataID | E2E Transformer status | Safe-default substitution, 3-miss debounce *(illustrative)* | `ZC_RIM_E2E_LOSS` via own `Dem`, readable by `0x19` |
| ADC out-of-range or stuck switch | Plausibility and debounce | Ignore channel, safe default | `ZC_RIM_INPUT_PLAUS` |
| LIN / rim CAN FD bus-off | `LinSM`/`CanSM` | Comfort loads off, safety island unaffected | `ZC_RIM_BUSOFF`; peer logs own `U0140-87` *(illustrative)* |

`**Implements**:` `SWE1-ZC-001`, `REQ-ZC-FR-001`, `REQ-ZC-SF-003`. **Status**: Approved.
