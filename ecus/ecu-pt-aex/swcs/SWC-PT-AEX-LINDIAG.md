# SWC-PT-AEX-LINDIAG

**Parent ECU:** `ECU-PT-AEX`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-aex.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-aex.md).

### 6.3 `SWC-PT-AEX-LINDIAG` — LIN 2.2A Supervision and OBD Fault Proxy

**Responsibility:** LIN header scheduling, response timeout and checksum supervision, actuator fault aggregation and transmission to `ECU-PT-ECM`/`PCM` for OBD/MIL ownership. **Partition:** AUTOSAR CP R24-11 QM/ASIL-A *(illustrative)* SWC plus `LinIf`/`Dem`/`Dcm` BSW. **Contract:** inputs `Aex_LinFrameStatus`, `Aex_DrvFault`; outputs `Aex_FaultReport`, `Aex_LinAge_ms`, UDS DID `0xF4A1` and RID `0x0401`.

```mermaid
flowchart LR
  LIN["LIN 2.2A transceiver"] --> CHK["PID checksum and timeout"]
  CHK --> AGG["Fault aggregator and debounce"]
  AGG --> REP["CAN FD fault report to ECM"]
  AGG --> DCM["Dcm DID 0xF4A1 and RID 0x0401"]
  DCM --> TEST["Workshop tester"]
```

```mermaid
flowchart TD
  RUN["LinDiag_Run 20 ms"] --> RESP["LIN response valid and checksum ok"]
  RESP -->|no| SAFE["Age counter increment and fail silent"]
  RESP -->|yes| DEB["Debounce actuator fault bits"]
  DEB -->|fault confirmed| REPORT["Report P0475 P0478 or U0140 to ECM"]
  DEB -->|no fault| OK["Publish health and age zero"]
  SAFE --> REPORT
```

```mermaid
sequenceDiagram
  participant LIN as "LIN 2.2A actuator"
  participant SWC as "SWC PT AEX LINDIAG"
  participant ECM as "ECU PT ECM or PCM"
  participant TST as "Workshop tester"
  LIN->>SWC: "Position temperature and fault response"
  alt checksum or timeout failure
    SWC->>ECM: "Fail silent and U0140 or valve fault report"
  else valid response
    SWC->>ECM: "Debounced health and position report"
  end
  TST->>SWC: "UDS 0x22 DID 0xF4A1 or 0x31 RID 0x0401"
  SWC-->>TST: "Data or routine result via ZCU RR gateway"
```
