# SWC-BD-SEAT-FOLD

**Parent ECU:** `ECU-BD-SCM-R`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-r.md).

#### Diagram 8 — `SWC-BD-SEAT-FOLD` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant RTE as AUTOSAR RTE
  participant FOLD as SWC-BD-SEAT-FOLD
  participant NODE as Smart fold edge node
  participant DEM as Dem and FiM
  RTE->>FOLD: SeatFoldCmd with E2E_OK and SecOC_OK
  FOLD->>FOLD: Check dual-inverted enable and interlock
  FOLD->>NODE: FoldMotorCmd with counter and checksum
  NODE-->>FOLD: Hall position latch state motor current
  alt Current over trap threshold
    NODE->>NODE: Hardware comparator cut-off
    FOLD->>NODE: Reverse direction command
    FOLD->>DEM: Report B2217-04 with snapshot
    DEM-->>RTE: FiM inhibit fold until reset
  else Position reached
    FOLD->>RTE: FoldLatchState LATCHED
  end
```
