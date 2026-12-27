# ECU-NW-10T1S Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-10t1s.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-10t1s.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    ZCU["ZCU FL RL RR regional host"] -->|"100 or 1000BASE T1 uplink"| T1S["ECU NW 10T1S bridge partition"]
    T1S --> PLCA["SWC NW T1S PLCA coordinator node 0"]
    T1S --> PODL["SWC NW T1S PODL PSE and eFuse"]
    T1S --> S2S["SWC NW T1S S2S translation firewall"]
    T1S --> TIME["SWC NW T1S TSYNC cycle bound"]
    T1S --> DIAG["SWC NW T1S DIAG local Dem Dcm"]
    PLCA -->|"BEACON and TO slots"| SEG["10BASE T1S mixing segment NET TOPO 018"]
    PODL -->|"PoDL power and branch isolation"| SEG
    SEG -->|"E2E SecOC rim PDUs"| S2S
    S2S -->|"SOME/IP events and SD"| CGW["ECU NW CGW and ECU NW SW"]
    TIME -->|"StbM and T1S_SYNC status"| TSYNC["ECU NW TSYNC"]
    DIAG -->|"Local DFC and DID 0x19 0x22"| NDIAG["ECU NW DIAG and ZCU gateway"]
    CGW -->|"Zone backbone"| HPC["HPC CENTRAL and HPC ADAS"]
    TSYNC -->|"Qualified time"| HPC
    NDIAG -->|"DoIP UDS 0x27 and 0x29"| OBD["Diagnostic tester"]
    SAFE["ECU SY SAFE and G1 G4 safety islands"] -.->|"Supervision only no actuator path"| T1S
```

Traces `SWE2-T1S-001`, `REQ-T1S-FR-001`..`005`.

```mermaid
flowchart LR
  subgraph CP["AUTOSAR CP R24-11 on ZCU bridge partition"]
    PLCAW["SWC NW T1S PLCA"]
    PODLW["SWC NW T1S PODL"]
    S2SW["SWC NW T1S S2S"]
    TIMEW["SWC NW T1S TSYNC"]
    DIAGW["SWC NW T1S DIAG"]
    TRANS["CP Translation SWC and SOME IP"]
    E2E["E2E Transformer and SecOC"]
    IEEE["IEEE1722Tp optional CDD only"]
    DEM["Dem Dcm NvM WdgM"]
  end
  subgraph HW["10BASE T1S PHY and power"]
    RS["PLCA RS node 0"]
    PSE["PoDL PSE and per node eFuse"]
    HSM["HSM signed configuration"]
  end
  PLCAW --> RS
  PODLW --> PSE
  S2SW --> TRANS
  S2SW --> E2E
  S2SW --> IEEE
  TIMEW --> RS
  DIAGW --> DEM
  DIAGW --> HSM
  HSM --> PLCAW
  HSM --> PODLW
  E2E --> TRANS
```

Traces `ARCH-T1S-001`, `REQ-T1S-IF-002`, `REQ-T1S-IF-003`, `REQ-T1S-SEC-003`.

Operating-mode state machine for `ECU-NW-10T1S` (`SWE.3`):

```mermaid
stateDiagram-v2
    [*] --> BOOT_VERIFY
    BOOT_VERIFY --> CONFIG_LOAD : hsm_auth_ok
    BOOT_VERIFY --> LKG_FALLBACK : auth_fail
    LKG_FALLBACK --> CONFIG_LOAD : lkg_crc_ok
    CONFIG_LOAD --> PODL_INRUSH : signed_map_ok
    CONFIG_LOAD --> SEGMENT_FAIL_SILENT : map_invalid
    PODL_INRUSH --> COORD_ACTIVE : rails_stable
    PODL_INRUSH --> BRANCH_ISOLATED : efuse_trip
    BRANCH_ISOLATED --> COORD_ACTIVE : remaining_nodes_ok
    COORD_ACTIVE --> HANDOVER_PENDING : beacon_timeout
    HANDOVER_PENDING --> COORD_ACTIVE : standby_allowlisted
    HANDOVER_PENDING --> SEGMENT_FAIL_SILENT : handover_timeout
    COORD_ACTIVE --> DEGRADED_BOUNDED : starvation_or_load_overrun
    DEGRADED_BOUNDED --> COORD_ACTIVE : counters_recovered
    DEGRADED_BOUNDED --> SEGMENT_FAIL_SILENT : fail_silent_threshold
    SEGMENT_FAIL_SILENT --> COORD_ACTIVE : reset_and_auth_ok
    SEGMENT_FAIL_SILENT --> [*] : shutdown
```

Traces `REQ-T1S-FR-005`, `REQ-T1S-SF-001`, `REQ-T1S-PERF-003`, `UC-T1S-05`.

---
