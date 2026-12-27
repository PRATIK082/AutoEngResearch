# SWC-BD-ADB-BEAN

**Parent ECU:** `ECU-BD-HLD-L`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-l.md).

#### Diagram 8 — `SWC-BD-ADB-BEAN` state machine (SWE.3)

```mermaid
stateDiagram-v2
  state "WAIT_E2E" as WAIT
  state "CLASS_C_DEFAULT" as CLASS_C
  state "AFS_V_E_W_T" as AFS
  state "ADB_SHADING" as ADB
  state "DECODER_FAULT" as FAULT
  [*] --> WAIT
  WAIT --> CLASS_C: Power-on predrive complete
  CLASS_C --> AFS: E2E valid and V E or W predicate true
  AFS --> ADB: Shading valid and ambient under 7000 lx
  ADB --> AFS: Object cleared
  ADB --> CLASS_C: Manual neutral or timeout
  ADB --> FAULT: E2E SecOC or symmetry failure
  AFS --> FAULT: Predicate contradiction
  FAULT --> CLASS_C: Fault cleared and diagnostic reset
```
