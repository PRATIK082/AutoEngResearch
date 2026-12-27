# SWC-PT-AWD-ESCARB

**Parent ECU:** `ECU-PT-AWD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-awd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-awd.md).

### 6.1 `SWC-PT-AWD-ESCARB` — ESC/VLC Priority Arbitration and Torque Clamp (G-16)

**Responsibility:** implement deterministic precedence ESC fast path > VLC > ESC slow path > VCU/driver > AWD bias, clamp coupling and `MDiff`, reject contradictory or unauthenticated limits. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC. **Contract:** inputs `EscTqWhlPtMaxFast`, `EscTqWhlPtMaxSlow`, `EscTqWhlPtMinFast`, `EscTqWhlPtMinSlow`, `EscTqCluPtMaxFast`, `VlcTqWhlPtMax/Min`, `PtTqWhlReq`, `Awd_BiasNm`, E2E/SecOC status; outputs `Awd_MdiffCmd_nm`, `Awd_CouplingCmd_pct`, `Awd_ArbStatus`.

```mermaid
flowchart LR
  ESC["ESC fast and slow limits"] --> CHK["E2E and SecOC check"]
  VLC["VLC Min Max"] --> CHK
  VCU["VCU total wheel torque request"] --> CHK
  CHK --> PRIO["Fixed precedence arbiter"]
  PRIO --> CLAMP["Min Max clamp and contradiction check"]
  CLAMP --> POT["Actuator potential cap"]
  POT --> OUT["Awd_MdiffCmd_nm and coupling"]
  CLAMP --> SAFE["Minimum risk MDiff zero"]
  SAFE --> OUT
```

```mermaid
flowchart TD
  RUN["EscArb_Run 5 ms"] --> AUTH["E2E CRC counter and SecOC MAC ok"]
  AUTH -->|no| SAFE["MDiff zero and passive coupling"]
  AUTH -->|yes| CONTRA["lower limit not above upper limit"]
  CONTRA -->|no| SAFE
  CONTRA -->|yes| ESCF["Apply ESC fast path ASR MSR"]
  ESCF --> VLCB["Apply VLC envelope"]
  VLCB --> ESCS["Apply ESC slow path and VCU request"]
  ESCS --> BIAS["Add AWD bias then clamp to actuator potential"]
  BIAS --> OUT["Publish MDiff and coupling command"]
  SAFE --> DTC["Report ESC arbitration or comm fault"]
```

```mermaid
sequenceDiagram
  participant ESC as "ECU CH ESC or VDC"
  participant VCU as "ECU PT VCU"
  participant ARB as "SWC PT AWD ESCARB"
  participant VEC as "SWC PT AWD VECTQ"
  ESC->>VCU: "EscTqWhlPtMaxFast and EscTqCluPtMaxFast E2E SecOC"
  VCU->>ARB: "Coordinated wheel torque limits and total request"
  ARB->>ARB: "Check E2E MAC freshness and precedence"
  alt limits invalid or contradictory
    ARB->>VEC: "MDiff zero and passive coupling"
    ARB->>ESC: "Arbitration fault status"
  else limits valid
    ARB->>VEC: "Clamped MDiff and coupling within ESC envelope"
  end
```
