# SWC-NW-CANXL-DRV

**Parent ECU:** `ECU-NW-CANXL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-canxl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-canxl.md).

### 4.1 `SWC-NW-CANXL-DRV` — CAN XL Controller, Frame Adapter and Bus Supervision

**Role:** AUTOSAR CP BSW/MCAL `CanXL` driver wrapper plus CP Application supervisor above the RTE. Configures nominal/XL bit-rate pair, 32-bit acceptance-field filters, VCID/SDT mapping and transceiver mode switching; classifies CAN CC, CAN FD and XLFF frames; checks PCRC/FCRC status and controller error counters; executes bus-off recovery and sleep/wake transition. **Safety/security:** ASIL-B(D) supervision *(illustrative)*; no unsafe payload is forwarded on FCRC or stuff error.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Downstream | XLFF/CF/DF frame from CAN SIC XL PHY | LLC frame to `SWC-NW-CANXL-BRIDGE` and `SWC-NW-CANXL-CSEC` | Native CAN XL frame fields (priority ID, AF, VCID, SDT, SEC, DLC, PCRC, FCRC) preserved for verification |
| Upstream | Admitted segment from bridge | `CanXL_ProvideTxBuffer` / `CanXL_Transmit` call | XLFF payload <= 2,048 byte; CANsec header/trailer appended by controller when enabled |
| Control | `CanXL_SetControllerMode`, `CanXL_SetPhysAddr`, `CanXL_UpdatePhysAddrFilter`, `CanXL_GetControllerMode`, `CanXL_GetTxStats`, `CanXL_EnableEgressTimeStamp` | Controller state, bus-off and error counters, egress timestamp | `CANXL_E_UNINIT`, `CANXL_E_PARAM_CONTROLLER`, `CANXL_E_INV_MODE` handled deterministically |

**Scheduling:** `Runnable_DRV_RxInd` event-triggered on `CanXL_Receive`; `Runnable_DRV_BusMonitor` 10 ms *(illustrative)*; `Runnable_DRV_SleepArbiter` on wake/idle line. WCET <= 0.4 ms per 2,048-byte frame *(illustrative)*; CPU <= 12 % *(illustrative)*. **Calibration / configuration:** `CanXLController` ECUC parameters, `CanXLEthPhysAddress`, `CanXLCtrlEthDefaultPriority`, `CanXLEthEgressFifo`, nominal and XL data bit rates, 3-error bus isolation debounce *(illustrative)*, 500 ms sleep idle timer *(assumption)*.

```mermaid
flowchart TD
  subgraph HW["Controller and PHY"]
    PHY["CAN SIC XL transceiver mode switching"]
    CTRL["CAN XL controller with CANsec and AF filter"]
  end
  subgraph SWC["SWC-NW-CANXL-DRV"]
    INIT["CanXL_Init and mode control"]
    FILT["AF VCID SDT filter loader"]
    CLS["Frame classifier CC FD XLFF"]
    CRC["PCRC and FCRC status check"]
    TS["Egress timestamp and TxStats"]
    BUSMON["Bus-off and error counter monitor"]
    SAFE["Fail-silent trunk state and Dem"]
  end
  subgraph OUT["Upper layer ports"]
    BRI["To SWC-NW-CANXL-BRIDGE"]
    CSEC["To SWC-NW-CANXL-CSEC"]
    CGW["Trunk validity to ECU-NW-CGW"]
  end
  INIT --> FILT
  PHY --> CTRL
  CTRL --> CLS
  FILT --> CLS
  CLS --> CRC
  CRC --> BRI
  CRC --> CSEC
  TS --> BRI
  BUSMON --> SAFE
  CRC -->|"CRC or stuff error"| SAFE
  SAFE --> CGW
```

```mermaid
flowchart TD
  START["CanXL_Receive or RxIndication"]
  APIOK{"API return E_OK and controller initialized"}
  FRAME{"Frame format CC FD or XLFF valid"}
  CRC{"PCRC and FCRC status pass"}
  SEC{"SEC bit set"}
  AF{"AF VCID SDT in signed allowlist"}
  FWD["Release to bridge and CANsec verification"]
  DROP["Discard frame report Dem increment error counter"]
  ISO["Debounce 3 errors isolate XL trunk fail silent"]
  START --> APIOK
  APIOK -->|"No"| DROP
  APIOK -->|"Yes"| FRAME
  FRAME -->|"No"| DROP
  FRAME -->|"Yes"| CRC
  CRC -->|"No"| ISO
  CRC -->|"Yes"| SEC
  SEC -->|"Yes or No"| AF
  AF -->|"No"| DROP
  AF -->|"Yes"| FWD
  DROP --> ISO
```

```mermaid
sequenceDiagram
  participant CGW as "ECU-NW-CGW route authority"
  participant DRV as "SWC-NW-CANXL-DRV"
  participant API as "CanXL Driver R24-11"
  participant PHY as "CAN SIC XL transceiver"
  participant CSEC as "SWC-NW-CANXL-CSEC"
  participant DEM as "Dem"
  CGW->>DRV: "Signed route matrix and activation"
  DRV->>API: "CanXL_Init and CanXL_SetControllerMode START"
  API->>PHY: "Arbitration mode to FAST TX or FAST RX"
  DRV->>API: "CanXL_SetPhysAddr and CanXL_UpdatePhysAddrFilter"
  PHY->>API: "XLFF frame with 2048 byte payload"
  API->>DRV: "CanXL_Receive E_OK with PCRC FCRC status"
  DRV->>CSEC: "Frame metadata and SEC bit"
  Note over DRV,DEM: "Fault injection: corrupted FCRC on second frame"
  API->>DRV: "CanXL_Receive E_OK with FCRC error flag"
  DRV->>DEM: "Dem_ReportErrorStatus CANXL_FCRC_ERR"
  DRV->>CGW: "Trunk validity degraded after 3 errors"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| PCRC or FCRC error, stuff error | Controller CRC status | Discard frame; 3-error debounce *(illustrative)* → XL fail-silent | `CANXL_FCRC_ERR` via `0x19` |
| Bus-off or error-passive storm | `CanXL_GetControllerMode` / `CanXL_GetTxStats` | Bounded restart *(illustrative: <= 100 ms)* → CAN FD fallback | `CANXL_BUS_OFF` |
| Unsupported frame format or AF/VCID/SDT mismatch | Frame classifier and signed filter table | Drop frame; no route created | `CANXL_ROUTE_DENY` |
| Transceiver mode-switch or PWM encoding fault | PHY status and mode-switch timeout *(illustrative)* | Inhibit XL data phase; fail-silent | `CANXL_PHY_MODE_FAULT` |

---
