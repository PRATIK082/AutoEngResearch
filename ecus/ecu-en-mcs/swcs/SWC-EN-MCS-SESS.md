# SWC-EN-MCS-SESS

**Parent ECU:** `ECU-EN-MCS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-mcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-mcs.md).

### 6.3 `SWC-EN-MCS-SESS` — MCS Link and ISO 15118-20/Amd 1 Service Adapter

**Responsibility:** terminates the off-board 1000BASE-T Ethernet link on the MCS communication pins, supervises link status, forwards authenticated V2GTP/IPv6 frames over 1000BASE-T1 TSN to `ECU-EN-ISO15118`, maps Amd 1 MCS service authorization and charge-loop setpoints to the local min-selector and BMS/HV-JB requests, and rejects unauthenticated or downgraded frames. AUTOSAR CP/AP gateway / ASIL-B *(illustrative)*. **Interface contract:** `Eth_Offboard_Link`, `V2GTP_Frame` to/from `ECU-EN-ISO15118`; `Mcs_Auth_State`, `Evse_Limit`, `Bpt_Request` from EVCC; `Mcs_Active`, `Evse_Limit` to `SWC-EN-MCS-SAFE` and BMS; Dem security events.

```mermaid
flowchart TD
    LINK["Off-board 1000BASE-T link and V2GTP frames"] --> AUTH{"EVCC TLS 1.3 mTLS MCS service authorized"}
    AUTH -->|"no"| REJ["Reject frames and log security event"]
    AUTH -->|"yes"| LIM{"EVSE current and voltage within IEC TS 63379 class"}
    LIM -->|"no"| REJ
    LIM -->|"yes"| FWD["Forward Evse_Limit to local min-selector"]
    FWD --> LOSS{"Link loss or session close"}
    LOSS -->|"yes"| CLOSE["Zero ceiling and request EVCC controlled close"]
    LOSS -->|"no"| RUN["Publish Mcs_Active and Bpt_Request if variant enabled"]
```

```mermaid
flowchart TD
    RX["Inbound V2GTP frame"] --> TLS{"Authenticated EVCC session active"}
    TLS -->|"no"| DROP["Drop frame and Dem security DTC"]
    TLS -->|"yes"| SVC{"Amd 1 MCS service selected"}
    SVC -->|"no"| DENY["Reject unsupported service and close session"]
    SVC -->|"yes"| BPT{"Bidirectional request and VAR-HDV-MCS-002 enabled"}
    BPT -->|"yes"| CHK{"G4 grid-code and BMS discharge interlocks OK"}
    CHK -->|"no"| DENY
    CHK -->|"yes"| PASS["Forward Bpt_Request to BMS and HV-JB"]
    BPT -->|"no"| FWD["Forward DC charge setpoint as request"]
```

```mermaid
sequenceDiagram
    participant EVSE as "Off-board MCS EVSE and SECC"
    participant SESS as "SWC-EN-MCS-SESS"
    participant EVCC as "ECU-EN-ISO15118 EVCC"
    participant SAFE as "SWC-EN-MCS-SAFE"
    EVSE->>SESS: "1000BASE-T link and V2GTP frames"
    SESS->>EVCC: "Authenticated V2GTP over 1000BASE-T1 TSN"
    EVCC-->>SESS: "MCS service authorized Evse_Limit"
    alt "mTLS failed or TLS downgrade or unsupported service"
        SESS->>SAFE: "Mcs_Auth_State DENIED and zero ceiling"
        SESS->>EVSE: "Controlled session close"
    else "authorized"
        SESS->>SAFE: "Evse_Limit and Mcs_Active"
        SAFE-->>SESS: "mcs_current_ceiling granted"
        SESS->>EVCC: "Charge loop status and BPT request if enabled"
    end
```
