# SWC-NW-TSN-CFG

**Parent ECU:** `ECU-NW-SW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-sw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-sw.md).

### 4.1 `SWC-NW-TSN-CFG` — Signed Traffic-Matrix & GCL Configuration Manager

**Role:** Verifies the signed traffic matrix and generates/loads IEEE 802.1Qbv GCL, 802.1Qci stream filters and 802.1CB FRER stream-identification tables atomically at a GCL epoch boundary from measured burst profiles. **Safety/security:** ASIL-B / CRC. **Status**: Approved · `**Implements**: REQ-SW-FR-001, REQ-SW-SF-002, REQ-SW-CFG-001, REQ-SW-CFG-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Config | Signed variant traffic matrix, measured burst trace, GCL epoch, `0x2E`/`0x31` staged update | GCL/Qci/FRER hardware register images | CRC + HSM signature; dual-inverted active/LKG table |
| Time | `StbM` time and GCL epoch boundary from `SWC-NW-TSN-PTIME` | Atomic activation trigger | Aligned to 1 ms epoch *(assumption)* |
| Status | Table CRC result, silicon conformance flags | `Dem` DFC, `planeHealth` to CGW/FW/SAFE | Fail-no-apply on CRC mismatch |

**Scheduling:** `Runnable_CfgCrcCheck` 100 ms *(illustrative)*; `Runnable_CfgEpochApply` event-driven on epoch interrupt; WCET <= 0.8 ms *(illustrative)*.

**Calibration / configuration:** GCL cycle 1 ms *(assumption)*, class-A window 250 us *(illustrative)*, guard band 10 us *(illustrative)*, Qci committed/peak burst per stream, FRER stream pairs, LKG retry <= 3 *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Configuration sources"]
    MAT["Signed traffic matrix and measured burst trace"]
    STG["Inactive A B staged update"]
    EPOCH["StbM GCL epoch boundary"]
    LKG["Last-known-good CRC tables"]
  end
  subgraph CORE["SWC-NW-TSN-CFG"]
    VER["HSM signature and dual CRC check"]
    GEN["GCL Qci FRER register generator"]
    SIM["Schedule timing feasibility check"]
    ATOM["Atomic epoch boundary loader"]
    DUAL["Dual-inverted active state"]
    DEM["Dem DFC and LKG fallback"]
  end
  subgraph HW["Switch hardware"]
    REG["TAS QCI FRER register banks"]
  end
  MAT --> VER
  STG --> VER
  VER --> GEN
  GEN --> SIM
  SIM --> ATOM
  EPOCH --> ATOM
  LKG --> DEM
  ATOM --> DUAL
  ATOM --> REG
  VER -->|"Invalid signature or CRC"| DEM
  SIM -->|"Infeasible schedule"| DEM
```

```mermaid
flowchart TD
  START["Boot or staged schedule update"]
  HLT{"HSM signature and dual CRC valid"}
  FEAS{"GCL Qci FRER schedule feasible against measured bursts"}
  EPOCH{"GCL epoch boundary reached"}
  APPLY["Atomically load register bank and dual-inverted state"]
  FALL["Load last-known-good CRC verified schedule"]
  INHIBIT["Inhibit new schedule preserve current safe registers and report Dem"]
  START --> HLT
  HLT -->|"No"| FALL
  HLT -->|"Yes"| FEAS
  FEAS -->|"No"| FALL
  FEAS -->|"Yes"| EPOCH
  EPOCH -->|"No"| EPOCH
  EPOCH -->|"Yes"| APPLY
  FALL -->|"LKG valid"| APPLY
  FALL -->|"LKG invalid"| INHIBIT
```

```mermaid
sequenceDiagram
  participant UCM as "ECU-SY-UCM signed campaign"
  participant CFG as "SWC-NW-TSN-CFG"
  participant HSM as "HSM verifier"
  participant PHC as "SWC-NW-TSN-PTIME"
  participant TAS as "802.1Qbv TAS register bank"
  participant DEM as "Dem"
  UCM->>CFG: "Stage inactive GCL Qci FRER tables"
  CFG->>HSM: "Verify signature and dual CRC"
  HSM-->>CFG: "Verified against measured burst matrix"
  CFG->>CFG: "Run schedule feasibility check"
  PHC->>CFG: "Epoch boundary indication"
  CFG->>TAS: "Atomic register bank switch at epoch"
  TAS-->>CFG: "Activation acknowledged"
  Note over CFG,DEM: "Fault injection: corrupted active GCL CRC"
  CFG->>DEM: "Report SW_GCL_CRC and SW_LKG_SCHEDULE_ACTIVE"
  CFG->>TAS: "Load last-known-good schedule"
```

```mermaid
stateDiagram-v2
  [*] --> BOOT_VERIFY
  BOOT_VERIFY --> APPLY_LKG: "Active table CRC invalid"
  BOOT_VERIFY --> ACTIVE: "Signed table CRC OK"
  APPLY_LKG --> ACTIVE: "LKG loaded and verified"
  APPLY_LKG --> INHIBITED: "No valid table"
  ACTIVE --> STAGING: "Signed inactive table staged"
  STAGING --> ACTIVE: "Feasibility fail or CRC mismatch rollback"
  STAGING --> EPOCH_WAIT: "Feasibility and CRC OK"
  EPOCH_WAIT --> ACTIVE: "Atomic epoch activation"
  INHIBITED --> BOOT_VERIFY: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| GCL/Qci/FRER CRC or signature mismatch | Boot + 100 ms CRC *(illustrative)* | Inhibit new schedule; load LKG; else hold safe current registers | `SW_GCL_CRC`, `SW_LKG_SCHEDULE_ACTIVE` |
| Infeasible schedule vs measured bursts | Feasibility check at staging | Reject update; retain active schedule | `SW_SCHEDULE_INFEASIBLE` |
| Atomic epoch switch failure | Register readback | Rollback to previous register bank | `SW_GCL_EPOCH_FAULT` |

---
