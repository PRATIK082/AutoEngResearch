# SWC-ZRR-CCM-HVIL

**Parent ECU:** `ZCU-RR`  
> Canonical package generated from 01d dossier. Source of truth: [zcu-rr.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-rr.md).

### 6.2 `SWC-ZRR-CCM-HVIL` — Charge-Port, IBS & Hardwired HVIL Gate Supervisor

**Allocation & partition:** AUTOSAR CP ASIL-D safety partition with independent hardware HVIL comparator and safety-island supply · **ASIL / SEC** *(illustrative)*: ASIL-D / SEC · **Primary requirements:** `REQ-ZRR-FR-003`, `REQ-ZRR-SF-001`, `REQ-ZRR-IF-004`, `REQ-ZRR-SEC-003` · **Domain SWC ancestors:** `SWC-ZC-HB-SUP`, `SWC-EN-CCM-HVIL`

Supervises charge-port proximity/control-pilot, port lock and inlet temperature from `ECU-EN-CCM`, monitors `ECU-EN-IBS` 12 V battery state, and drives the hardwired dual-channel HVIL interlock gate to `ECU-PT-HV-JB` (R7). The hardware comparator opens the gate on HVIL line cut, loss of supply or software disagreement; `ZCU-RR` never holds HV contactor closure authority and ISO 15118-20:2022 + Amd 1:2026 EVCC/SECC signalling stays on `ECU-EN-ISO15118` at `HPC-CENTRAL`.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    CP["CCM proximity and control pilot"]
    LOCK["Charge-port lock and temperature"]
    IBS["ECU-EN-IBS 12 V state"]
    ISL["Safety-island watchdog and supply status"]
  end
  subgraph SWC["SWC-ZRR-CCM-HVIL CP ASIL-D / hardwired gate"]
    E2E["E2E and SecOC verify"]
    PP["CP PP and temperature plausibility"]
    IBSM["IBS voltage and SOC plausibility"]
    CMP["Independent hardware HVIL comparator"]
    ARB["Gate authority arbiter"]
    SAFE["Contactor-open safe state"]
    DEMR["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    HVIL["Hardwired dual-channel HVIL gate to ECU-PT-HV-JB"]
    STATUS["Charge-port and IBS status to ZGW"]
    DEM["Dem events"]
  end
  CP --> E2E
  LOCK --> PP
  IBS --> IBSM
  E2E -->|Valid| ARB
  E2E -->|Invalid| SAFE
  PP --> CMP
  IBSM --> ARB
  ISL --> CMP
  CMP --> ARB
  ARB -->|"Authorised gate"| HVIL
  SAFE -->|"Open gate"| HVIL
  ARB --> STATUS
  SAFE --> DEMR
  DEMR --> DEM
```

*Diagram basis:* `REQ-ZRR-FR-003`, `REQ-ZRR-SF-001`, `REQ-ZRR-IF-004` and [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.4 R7.

#### 6.2.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive plug-in event, IBS update or HVIL line sample"] --> N1{CCM and IBS E2E CRC counter DataID and SecOC MAC OK}
  N1 -->|No| SAFE["Fail-safe: Open hardwired HVIL gate so ECU-PT-HV-JB keeps contactors open"]
  N1 -->|Yes| N2{CP PP port-lock and inlet-temperature plausibility OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Independent dual-channel HVIL comparator agrees with software gate}
  N3 -->|No| HOLD["Hold last safe state; inhibit HV contactor closure and charging enable"]
  N3 -->|Yes| ACT["Execute authorised HVIL gate state and charge-port status"]
  SAFE --> DEM["Report Dem DFC `B12C1-13` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any HVIL line cut, comparator disagreement, supply loss or CCM/IBS E2E failure opens the hardwired gate and forces `ECU-PT-HV-JB` contactors open independent of software (`REQ-ZRR-FR-003`, `REQ-ZRR-SF-001`).

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant CCM as "ECU-EN-CCM charge port"
  participant IBS as "ECU-EN-IBS"
  participant GW as "SWC-ZRR-CCM-HVIL"
  participant CMP as "Hardware HVIL comparator"
  participant HVJB as "ECU-PT-HV-JB"
  participant DEM as "Dem"
  participant CGW as "HPC-CENTRAL ECU-EN-ISO15118"
  CCM->GW: CP PP port lock and inlet temperature with E2E and SecOC
  IBS->GW: 12 V voltage and SOC status
  GW->>GW: Plausibility and comparator agreement check
  GW->CMP: Gate permissive evaluation
  CMP-->>GW: Dual-channel HVIL continuity OK
  GW->HVJB: Authorised HVIL gate state, no closure authority
  GW->CGW: Charge-port status for ISO 15118 EVCC
  alt HVIL cut or plausibility fault
  CMP->HVJB: Hardware gate open, contactors inhibited
  GW->DEM: Report HVIL gate DFC and freeze-frame
  GW->CGW: Charging inhibited status
  end
```

*Sequence basis:* `UC-ZRR-003`, `REQ-ZRR-FR-003`, matrix §4.4 R7.

#### 6.2.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> HVIL_OPEN: Comparator powered and gate default-open
  HVIL_OPEN --> AVAILABLE: CP PP lock and IBS plausibility valid
  AVAILABLE --> GATED: Charging permissive with dual-channel continuity
  GATED --> HVIL_OPEN: Plug-out or comparator disagreement
  AVAILABLE --> FAULT_OPEN: E2E SecOC or thermal fault
  FAULT_OPEN --> HVIL_OPEN: Fault cleared and diagnostic reset
```

| Aspect | Specification |
|---|---|
| Inputs | `ECU-EN-CCM` CP/PP, port lock and inlet temperature; `ECU-EN-IBS` voltage/SOC; independent dual-channel HVIL sense; safety-island watchdog and supply status |
| Outputs | Hardwired dual-channel HVIL gate to `ECU-PT-HV-JB`; charge-port and IBS status to `SWC-ZRR-PWR-ZGW`; Dem events |
| Scheduling / WCET | 5 ms cyclic plausibility runnable *(illustrative)*; hardware HVIL comparator trip path independent of CPU; WCET <= 1 ms *(illustrative)* |
| Calibration *(illustrative)* | `CpPpTolerance`, `PortTempLimitDegC`, `IbsUndervoltageThresholdV`, `HvilDebounceMs` *(all illustrative)* |
| Failure modes | HVIL line cut or short, charge-port lock stuck, inlet overtemperature, CCM/IBS E2E/SecOC failure, comparator disagreement, loss of safety-island supply |
| Safe state | Hardware HVIL gate default-open; `ECU-PT-HV-JB` keeps HV contactors open; report Dem DFC and inhibit charging |
| DTC / UDS *(illustrative OEM-specific mapping)* | `B12C1-13` (HVIL circuit open), `B12C2-2F` (charge-port lock plausibility), `B12C3-2F` (IBS plausibility); `0x22` DID `0xF1C0` HVIL/lock state, `0x2F` I/O Control gated by `0x29` Authentication, `0x31` RID HVIL loopback *(illustrative)* |
