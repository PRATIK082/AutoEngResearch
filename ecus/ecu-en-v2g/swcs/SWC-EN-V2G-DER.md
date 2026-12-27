# SWC-EN-V2G-DER

**Parent ECU:** `ECU-EN-V2G`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2g.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2g.md).

### 6.3 `SWC-EN-V2G-DER` — AC DER Service Mapping, Utility Settings and Certified Metering Adapter

**ID:** `SWC-EN-V2G-DER` · **Partition:** AUTOSAR CP ASIL-B *(illustrative)* non-safety application partition with MPU-guarded interface to the G1 safety partition · **Responsibility:** consume the authenticated ISO 15118-20 AC DER / `AC_BPT` schedule and signed utility settings from `ECU-EN-ISO15118`, verify version monotonicity and trust anchor, map to bounded regional grid-code parameters, and expose cumulative energy counts to the certified metering interface. Implements `REQ-V2G-FUN-003`, `REQ-V2G-SEC-001..002`, `REQ-V2G-CFG-001..003`, `REQ-V2G-IF-003`, `REQ-V2G-DIA-003`.

**Diagram 12 — Block architecture (SWE.2):**

```mermaid
flowchart LR
    subgraph G3["G3 HPC Boundary"]
        EVCC["ECU-EN-ISO15118 EVCC"]
        HSM["ECU-SY-HSM Trust Anchors"]
    end
    subgraph SWC["SWC-EN-V2G-DER"]
        SIG["Signature And Version Check"]
        MAP["AC DER To Grid Profile Mapper"]
        CLAMP["Bounded Numeric Ceiling Sanitizer"]
        MTR["Certified Meter Adapter"]
        LOG["Session Event Logger"]
    end
    EVCC -->|"SOME/IP signed dispatch and settings"| SIG
    HSM -.->|"key handles only"| SIG
    SIG --> MAP
    MAP --> CLAMP
    CLAMP -->|"p_q_ceiling grid_code_region"| GRID["SWC-EN-V2G-GRID"]
    GRID -->|"energy feedback"| MTR
    MTR --> METER["Certified Revenue Meter"]
    SIG --> LOG
    MAP --> LOG
    LOG --> DEM["Dem Event Port"]
```

**Diagram 13 — Decision flowchart with explicit fail-safe branch (SWE.3):**

```mermaid
flowchart TD
    A["Receive AC DER schedule and utility settings"] --> B{"TLS 1.3 mutual auth confirmed by EVCC?"}
    B -->|"no"| FS["Fail safe: reject application data and zero DER ceiling"]
    B -->|"yes"| C{"Signature valid and version monotonic?"}
    C -->|"no"| FS
    C -->|"yes"| D{"Requested ServiceID AC DER or AC BPT supported in region?"}
    D -->|"no"| UNS["Advertise unsupported service and hold zero ceiling"]
    D -->|"yes"| E{"Signed P Q within BMS thermal and grid profile caps?"}
    E -->|"no"| CLAMP["Clamp to minimum envelope and flag mismatch"]
    E -->|"yes"| OK["Publish bounded ceiling and meter session ID hash"]
    FS --> DEM["Dem security event and freeze frame"]
    UNS --> DEM
    CLAMP --> DEM
```

**Diagram 14 — Interaction sequence (SWE.2 / SWE.3):**

```mermaid
sequenceDiagram
    participant SECC as "SECC Through ECU-EN-ISO15118"
    participant SIG as "Signature And Version Check"
    participant MAP as "AC DER To Grid Profile Mapper"
    participant GRID as "SWC-EN-V2G-GRID"
    participant MTR as "Certified Meter Adapter"
    SECC->>SIG: "Signed utility settings and AC DER schedule"
    SIG->>SIG: "Verify trust anchor and monotonic version via HSM handle"
    SIG->>MAP: "Authorised region identifier and P Q schedule"
    MAP->>GRID: "Bounded p_q_ceiling and grid_code_region"
    GRID->>MTR: "Synchronised import export energy pulse"
    MTR->>SECC: "Tamper evident meter snapshot and session hash"
    alt "signature invalid or downgrade attempt"
        SIG->>GRID: "Zero p_q_ceiling and inhibit settings activation"
        SIG->>SIG: "Log security event without storing private keys"
    end
```

**I/O and failure modes:** Inputs `ac_der_schedule`, `signed_utility_settings`, `session_id_hash`, `tls_status`; outputs `p_q_ceiling`, `grid_code_region`, `meter_counter`, `settings_version_did`. Loss of metering communication sustains export only where regional rules permit *(assumption)*; otherwise ramp to zero. No certificate private key, contract credential or billing secret enters this partition.
