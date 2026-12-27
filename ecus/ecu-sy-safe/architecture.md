# ECU-SY-SAFE Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-safe.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-safe.md).

## 5. Software Architecture and SWC Partitioning (SWE.2)

| SWC ID | Dossier role | Domain trace | Primary runnable / trigger | ASIL / SEC |
|---|---|---|---|---|
| `SWC-SY-HBMON` | Cross-HPC Health & E2E/Program-Flow Monitoring | `SWC-SY-HBMON` in D8 domain + `SWC-SY-SIGE2E` E2E checks | `Supervise_Run` cyclic `10 ms` *(illustrative)* + `E2ECheck_Run` on PDU reception | ASIL-D |
| `SWC-SY-SAFEGATE` | Safety State Arbitration & Minimum-Risk Manoeuvre Request | `SWC-SY-SAFEGATE` in D8 domain | `SafeStateOut_Run` on arbitration trip + `GateBIST_Run` at startup | ASIL-D |
| `SWC-SY-FIDIAG` | Fault Injection / Limp-Home & Diagnostics Interface | `SWC-SY-DCMFSM` + `SWC-SY-DEMMAT` read-only island facet | `FiDiag_Run` on UDS indication / bench trigger; `LimpHomeCfg_Run` on mode change | ASIL-D / ASIL-B(D) / SEC |

**Scheduling and RTE/VFB boundary:** AUTOSAR CP OS schedules `Supervise_Run` as the highest-priority cyclic task (`10 ms` period *(illustrative)*, WCET `<= 3 ms`); `SafeStateOut_Run` is mapped to an interrupt/cyclic `2 ms` safety task *(illustrative)* with reaction `<= 1 ms` on trip; `FiDiag_Run` runs in a lower-priority non-preemptible-bounded diagnostic task that is blocked whenever the safety state is not `NOMINAL` or `LIMP_HOME`. All cross-SWC communication uses static RTE/VFB ports with E2E-protected sender-receiver interfaces for unsafe-to-mix data; the dual-inverted safety state lives in a dedicated memory section with MPU write protection against `SWC-SY-FIDIAG`. No dynamic memory allocation is permitted in any of the three SWCs.

**Diagram 4 — ECU-SY-SAFE Software Architecture and SWC Partitioning** (traces `ARCH-SAFE-SWC-001`, `SWE2-SDV-001`).

```mermaid
flowchart TB
  subgraph ISLAND["ECU-SY-SAFE AUTOSAR CP safety island"]
    HW["Lockstep MCU WdgM CRC eFuse and dual-inverted output drivers"]
    BSW["AUTOSAR CP BSW CanIf CanDrv SecOC E2E IoHwAb Dio Dem Dcm"]
    RTE["Static RTE and VFB with MPU protected safety partition"]
    HBMON["SWC-SY-HBMON Cross-HPC health and E2E program-flow monitoring"]
    GATE["SWC-SY-SAFEGATE Safety state arbitration and MRM request"]
    FIDIAG["SWC-SY-FIDIAG Fault injection limp-home and diagnostics"]
    HW --> BSW --> RTE
    RTE --> HBMON
    RTE --> GATE
    RTE --> FIDIAG
    HBMON -->|"Supervision verdict and safe-default flags"| GATE
    GATE -->|"Latched safety state and evidence trigger"| FIDIAG
    FIDIAG -.->|"Read-only DID and veto request no state write"| GATE
  end
  CAN["CAN FD safety channel"] --> BSW
  BSW --> IO["Hard-wired brake steer and HV inhibit"]
  FIDIAG --> EDR["ECU-SY-EDR"]
  FIDIAG --> DEM["ECU-SY-DEM and ECU-SY-DCM"]
```

**Diagram 5 — Top-Level Safety State Machine and Limp-Home Transitions** (traces `REQ-SAFE-SAFE-001`, `REQ-SAFE-DIAG-002`).

```mermaid
stateDiagram-v2
  state "Power-On Self-Test" as POST
  state "Nominal Supervision" as NOM
  state "Degraded Monitoring" as DEG
  state "Limp-Home Hold" as LIMP
  state "Safe State Latched" as SAFESTOP
  state "Authorised Reset Required" as LATCHED
  [*] --> POST
  POST --> SAFESTOP : "BIST or lockstep or calibration fault"
  POST --> NOM : "All BIST checks pass and gate released"
  NOM --> DEG : "E2E some lost or single channel degraded"
  DEG --> NOM : "E2E OK for calibrated recovery window"
  DEG --> SAFESTOP : "Debounce limit reached or eFuse trip"
  NOM --> SAFESTOP : "Heartbeat three-miss or program-flow violation"
  SAFESTOP --> LIMP : "Vehicle speed below limp-home release threshold and no hard fault"
  SAFESTOP --> LATCHED : "Latching ASIL-D fault or tamper evidence required"
  LIMP --> LATCHED : "Supervision not restored within calibrated limp-home timeout"
  LATCHED --> POST : "Authorised service clear and power cycle"
  LIMP --> NOM : "All channels healthy and authorised reset"
```

---
