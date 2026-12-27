# SWC-NW-S2S-TRANS

**Parent ECU:** `ECU-ZC-REF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-zc-ref.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-zc-ref.md).

### 4.3 `SWC-NW-S2S-TRANS` — Baseline PDU Gateway & Signal-to-Service Translation

**Role:** Baseline instance of the AUTOSAR CP R24-11 Translation Software Component migrating legacy `SWC-ZC-GATEWAY`: CP ISignal-PDU ↔ SOME/IP event/method translation, CRC-protected static PDU route table, E2E CRC/MAC recomputation after byte-layout change per AUTOSAR CP R24-11 §6.16.5, and SecOC verification on protected CAN FD groups. Cross-zone authority resides on `ECU-NW-CGW`; this SWC handles zone-local baseline translation. **Safety/security:** ASIL-B(D) *(decomposed, pending DFA)* / E2E + SecOC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| CP side | CAN FD/LIN ISignal-PDUs via COM/PduR | Routed zone PDUs, safe-default substitution | AUTOSAR E2E, SecOC MAC + freshness |
| AP side | SOME/IP events and methods via SOME/IP Serializer | Serialized zone-state events to `ECU-NW-CGW` | Big-endian SOME/IP header per AUTOSAR FO R24-11 |
| Configuration | Signed CRC-protected static route table | Forward or fail-no-forward | Last-known-good fallback, `Dem` DFC on CRC mismatch |

**Scheduling:** `Runnable_S2S_CpToAp` and `Runnable_S2S_ApToCp` event-driven on PduR/SOME/IP indications; `Runnable_RouteCrc_Check` 100 ms *(illustrative)*; WCET <= 1.2 ms per translated PDU *(illustrative)*. **Calibration:** 512-entry route table *(illustrative)*, E2E profile IDs, DataID list, SecOC freshness window *(illustrative: 3)*, PNC offer/subscribe policy.

```mermaid
flowchart TD
  subgraph CPIN["CP signal domain"]
    CAN["CAN FD and LIN ISignal-PDUs"]
    COM["COM and PduR"]
  end
  subgraph CORE["SWC-NW-S2S-TRANS"]
    CRC["CRC-protected static route table"]
    VER["E2E and SecOC verification"]
    TRANS["Translation SWC signal to service"]
    RECOMP["E2E CRC MAC recomputation"]
    SAFE["Safe-default substitution"]
  end
  subgraph APIN["Service domain"]
    SER["SOME/IP Serializer and SD"]
    CGW["ECU-NW-CGW"]
  end
  CAN --> COM
  COM --> VER
  VER --> CRC
  CRC --> TRANS
  TRANS --> RECOMP
  RECOMP --> SER
  SER --> CGW
  VER -->|"E2E or SecOC failure"| SAFE
  CRC -->|"Route CRC mismatch"| SAFE
  SAFE --> COM
```

```mermaid
flowchart TD
  START["Incoming ISignal-PDU or SOME-IP event"]
  CRC{"Route table CRC valid"}
  AUTH{"E2E and SecOC verification pass"}
  MAP{"Route entry exists"}
  LAYOUT{"Payload layout changed"}
  DONE["Forward recomputed E2E CRC MAC to target domain"]
  SAFE["Fail-no-forward substitute safe default and emit own Dem DFC"]
  START --> CRC
  CRC -->|"No"| SAFE
  CRC -->|"Yes"| AUTH
  AUTH -->|"No"| SAFE
  AUTH -->|"Yes"| MAP
  MAP -->|"No"| SAFE
  MAP -->|"Yes"| LAYOUT
  LAYOUT -->|"Yes"| DONE
  LAYOUT -->|"No"| DONE
```

```mermaid
sequenceDiagram
  participant Z as "Rim CAN FD device"
  participant T as "SWC-NW-S2S-TRANS"
  participant C as "ECU-NW-CGW"
  participant D as "Own Dem manager"
  Z->>T: "E2E and SecOC protected ISignal-PDU"
  T->>T: "Verify E2E CRC counter DataID and SecOC MAC"
  T->>T: "Translate CP signal to SOME-IP event"
  T->>T: "Break E2E chain and recompute CRC MAC for uint8 layout"
  T->>C: "SOME-IP serialized zone-state event"
  C-->>T: "Authoritative zone state event"
  T-->>Z: "Translated CP PDU with recomputed E2E"
  Note over Z,D: "Fault injection: route table CRC mismatch"
  T->>T: "Periodic CRC check fails"
  T->>Z: "Fail-no-forward and safe-default substitution"
  T->>D: "Report own ZC_ROUTE_CRC DFC"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Route-table CRC mismatch | Periodic and boot CRC | Inhibit forwarding, load last-known-good | `ZC_ROUTE_CRC` via own `Dem` |
| E2E chain not recomputed after layout change | Unit/integration check per AUTOSAR §6.16.5 | Discard and safe default; never transparent passthrough | `ZC_S2S_E2E_LOSS` |
| SecOC MAC or freshness failure | SecOC authentication status | Drop PDU, increment verify-attempt counter | `ZC_SECOC_AUTH_FAIL` + IDS mirror |

`**Implements**:` `SWE1-ZC-001`, `REQ-ZC-FR-002`, `REQ-ZC-IF-002`, `REQ-ZC-IF-003`. **Status**: Approved.
