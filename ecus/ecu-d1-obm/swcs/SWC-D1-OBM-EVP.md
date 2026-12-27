# SWC-D1-OBM-EVP

**Parent ECU:** `ECU-D1-OBM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-d1-obm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d1-obm.md).

### 6.4 `SWC-D1-OBM-EVP` — Environmental Vehicle Passport Data Object Set and OBD Publication

**ASIL:** QM (legislated) + SEC P0 · **Partition:** AUTOSAR CP R24-11 on `ECU-PT-ECM`/`PCM` · **Function:** assemble coherent EVP objects, compute integrity digest, gate writes and serve unencrypted OBD/OBDonUDS read path via `ECU-NW-DIAG`.

#### Block architecture

```mermaid
flowchart LR
    ST["OBM status from STATUS"] --> ASM["EVP object assembler"]
    IU["IUPR snapshot from IUPR"] --> ASM
    DEM["Emissions DTC and freeze frames"] --> ASM
    ODO["Odometer and energy or battery durability objects"] --> ASM
    ASM --> DIG["Integrity digest and monotonic journal"]
    DIG --> READ["Unencrypted OBD and OBDonUDS read path"]
    DIG --> AUTH["0x29 or 0x27 write and reset gate"]
    AUTH -->|"denied"| EVT["Security event and IDS mirror"]
    AUTH -->|"authorised"| ASM
```

#### Decision flowchart

```mermaid
flowchart TD
    START["EvpObject_Run on request or cycle"] --> VER["All source objects consistent and CRC ok"]
    VER -->|no| DENY["Withhold EVP snapshot and log EvpDigestMismatch"]
    VER -->|yes| OP["Request type read or write or reset"]
    OP -->|"read"| UNENC["Serve read only unencrypted on OBD port"]
    OP -->|"write or reset"| AUTH["0x29 Authentication or 0x27 SecurityAccess passed"]
    AUTH -->|no| EVT["Deny request and log security event"]
    AUTH -->|yes| INTER["Standstill and engine off interlock"]
    INTER -->|no| EVT
    INTER -->|yes| UPD["Update journal with signed dataset and digest"]
    UPD --> UNENC
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant OBD as "Authority OBD reader via ECU NW DIAG"
    participant WS as "Workshop tester via ECU NW CGW"
    participant EVP as "SWC D1 OBM EVP"
    participant NVM as "NvM EVP journal"
    OBD->>EVP: "Unencrypted OBM status and EVP object read"
    EVP->>NVM: "Load coherent object set and digest"
    NVM-->>EVP: "Objects and CRC valid"
    EVP-->>OBD: "EVP snapshot with OBM status IUPR and DTC objects"
    WS->>EVP: "0x2E EVP schema or reset request"
    EVP->>WS: "0x29 Authentication challenge or 0x27 seed"
    WS-->>EVP: "Certificate proof or key response"
    alt Authentication passed and standstill
        EVP->>NVM: "Append signed journal entry and recompute digest"
        EVP-->>WS: "Positive response"
    else Authentication failed or vehicle moving
        EVP-->>WS: "Negative response and security event logged"
    end
```

#### State / timing view (event-driven cage)

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> ASSEMBLE : cycle_or_request
    ASSEMBLE --> VERIFY_DIGEST : objects_collected
    VERIFY_DIGEST --> READY : digest_ok
    VERIFY_DIGEST --> WITHHELD : digest_mismatch
    READY --> AUTH_PENDING : write_or_reset_request
    READY --> IDLE : read_response_served
    AUTH_PENDING --> UPDATING : auth_ok_and_standstill
    AUTH_PENDING --> WITHHELD : auth_fail
    UPDATING --> IDLE : journal_committed
    WITHHELD --> IDLE : integrity_restored
```

| Aspect | Specification |
|---|---|
| Inputs | `ObmStatus_Nox/Pm`, `IuprSnapshot`, emissions DTC/freeze frame set, `Odometer_km`, energy/battery-durability objects, `AuthResult`, `StandstillValid` |
| Outputs | `EvpObjectSet`, `EvpDigest`, unencrypted OBD/OBDonUDS response, append-only journal, security events |
| Scheduling | Event-driven plus 1 s digest check *(illustrative)*; WCET 2.5 ms *(assumption)* |
| Calibration | EVP object ID table, journal depth, digest algorithm *(assumption pending type-approval schema)*; read path unencrypted per UN R83/R154/R180 |
| Failure modes | Object set inconsistency, digest mismatch, NvM wear, unauthorised EVP erase, conflicting OBD vs UDS service mapping |
| DTC / UDS | Local Dem `EvpDigestMismatch`; DID `0xF5A2` EVP digest *(illustrative)*; writes gated by `0x29` preferred / `0x27` legacy |
