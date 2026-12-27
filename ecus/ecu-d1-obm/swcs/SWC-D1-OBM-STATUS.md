# SWC-D1-OBM-STATUS

**Parent ECU:** `ECU-D1-OBM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-d1-obm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d1-obm.md).

### 6.2 `SWC-D1-OBM-STATUS` — UN R180 OBM Status Maturity and Readiness Arbitration

**ASIL:** QM (legislated) · **Partition:** AUTOSAR CP R24-11 on `ECU-PT-ECM`/`PCM` · **Function:** mature `Normal` / `Intermediate` / `Error` OBM status for NOx and PM monitor families per UN R180 §7.3 and arbitrate OBD readiness without ZCU or HPC authority.

#### Block architecture

```mermaid
flowchart LR
    VER["Verified evidence set from EVID"] --> FAM["NOx and PM monitor family split"]
    FAM --> MAT["Monitor maturity and deteriorating trend logic"]
    MAT --> READY["OBD readiness and drive cycle arbiter"]
    READY --> ENUM["UN R180 status enum Normal Intermediate Error"]
    ENUM --> WITHHOLD["Fail silent status withhold gate"]
    WITHHOLD --> PUB["OBM status publication to EVP and INDUCE"]
    SIGN["Signed type approval dataset"] --> MAT
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ObmStatus_Run on evidence or cycle event"] --> VALID["ObmEvidenceValid and dataset signature ok"]
    VALID -->|no| WITHHOLD["Publish OBM_STATUS_WITHHELD and log event"]
    VALID -->|yes| DET["NOx or PM deterioration above threshold"]
    DET -->|yes| ERR["Mature OBM status Error"]
    DET -->|no| INTER["Monitor incomplete or intermediate ratio"]
    INTER -->|yes| MID["Mature OBM status Intermediate"]
    INTER -->|no| NORM["Mature OBM status Normal"]
    ERR --> DEB["Debounce and drive cycle confirmation"]
    MID --> DEB
    NORM --> DEB
    DEB -->|confirmed| OUT["Publish NOx and PM status enum unencrypted at OBD"]
    DEB -->|conflict| WITHHOLD
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant EVID as "SWC D1 OBM EVID"
    participant STATUS as "SWC D1 OBM STATUS"
    participant IUPR as "SWC D1 OBM IUPR"
    participant EVP as "SWC D1 OBM EVP"
    participant DIAG as "ECU NW DIAG OBD port"
    EVID->>STATUS: "ObmVerifiedEvidenceSet and Valid flag"
    STATUS->>IUPR: "Monitor completed and qualification flags"
    IUPR-->>STATUS: "IUPR ratio and counter integrity status"
    alt Counter or evidence integrity fault
        STATUS->>EVP: "ObmStatus Withheld with integrity event"
        STATUS->>DIAG: "No Normal claim status response suppressed"
    else Integrity ok
        STATUS->>EVP: "UN R180 Normal or Intermediate or Error status"
        STATUS->>DIAG: "Unencrypted OBM status via ISO 15031-5 and J1979-2"
    end
```

#### State / timing view (1 s maturity cage)

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> NORMAL : evidence_ok_no_deterioration
    INIT --> INTERMEDIATE : monitor_incomplete
    INIT --> WITHHELD : dataset_or_evidence_invalid
    NORMAL --> INTERMEDIATE : trend_warning
    INTERMEDIATE --> ERROR : confirmed_deterioration
    INTERMEDIATE --> NORMAL : monitor_recovered
    ERROR --> INTERMEDIATE : authenticated_repair_clears_error
    ERROR --> WITHHELD : evidence_conflict
    WITHHELD --> INIT : evidence_restored
```

| Aspect | Specification |
|---|---|
| Inputs | `ObmVerifiedEvidenceSet`, `ObmEvidenceValid`, `IuprIntegrityOk`, `SignedObmDataset`, `DriveCycleCounter` |
| Outputs | `ObmStatus_Nox`, `ObmStatus_Pm`, `ObmStatus_Withheld`, `ObmReadiness_Bitmap`, maturity event |
| Scheduling | 1 s periodic *(illustrative)* plus cycle-boundary event; WCET 2.0 ms *(assumption)* |
| Calibration | NOx/PM deterioration thresholds, intermediate ratio bounds, debounce drive cycles *(all illustrative pending type-approval dataset)* |
| Failure modes | Ambiguous status enum, counter wrap, signed dataset mismatch, ZCU/HPC forged status attempt |
| DTC / UDS | Exposes regulated OBD status and `P20EE`/`P204F`/`P2BA9` family *(illustrative)* owned by `ECU-D1-OBM` on `ECU-PT-ECM`; local `ComplianceOwnershipViolation` on firewall breach |
