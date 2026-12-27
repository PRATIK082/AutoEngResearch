# ECU-EN-ISO15118 Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-iso15118.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-iso15118.md).

## 5. Software Architecture and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph APP["HPC-CENTRAL Isolated EVCC Partition"]
        TLS["SWC-EN-ISO-TLS: -2 TLS 1.2 and -20 TLS 1.3 mTLS"]
        EXI["SWC-EN-ISO-EXI: V2GTP EXI and schema validation"]
        PNC["SWC-EN-ISO-PNC: certificates OCSP CRL"]
        SESS["SWC-EN-ISO-SESSION: negotiation schedules BPT"]
    end
    subgraph MW["AUTOSAR AP and CP Gateway"]
        ARA["ara::com SOME/IP and Some/IP-SD"]
        S2S["SOME/IP to CAN FD S2S and E2E"]
        SECOC["SecOC"]
    end
    subgraph BSW["Platform Services"]
        CRYPTO["TLS stack and HSM crypto service"]
        DEM["Dem and FiM"]
        DCM["Dcm and DoIP UDS"]
        NVM["NvM trust store and profile CRC"]
        TIME["Timebase and certificate validity service"]
    end
    TLS --> CRYPTO
    TLS --> EXI
    EXI --> SESS
    PNC --> TLS
    PNC --> CRYPTO
    PNC --> NVM
    PNC --> TIME
    SESS --> ARA
    ARA --> S2S
    S2S --> SECOC
    SESS --> DEM
    PNC --> DEM
    TLS --> DEM
    DCM --> SESS
    DCM --> DEM
```

```mermaid
flowchart TD
    LINK["Physical link and IP connectivity from off-board SECC"] --> SAP{"SupportedAppProtocol selects edition"}
    SAP -->|"ISO 15118-2"| P2{"TLS version is 1.2"}
    P2 -->|"no"| ABORT["Abort handshake and log security DTC"]
    P2 -->|"yes"| S2["EXI -2 profile and TLS 1.2 PnC or legacy"]
    SAP -->|"ISO 15118-20"| P20{"TLS 1.3 mTLS and mutual cert chain valid"}
    P20 -->|"no"| ABORT
    P20 -->|"yes"| S20["EXI -20 profile and authorization before services"]
    S2 --> AUTH{"EVCC authorization and OCSP CRL OK"}
    S20 --> AUTH
    AUTH -->|"no"| ABORT
    AUTH -->|"yes"| SET{"EXI setpoints within BMS envelope"}
    SET -->|"no"| ABORT
    SET -->|"yes"| RUN["Publish validated charge or BPT service"]
    RUN --> TERM{"Unplug abort or timer expiry"}
    TERM -->|"yes"| CLOSE["Controlled session close and auth_state DENIED"]
```

```mermaid
sequenceDiagram
    participant SECC as "Off-board SECC TLS server"
    participant TLS as "SWC-EN-ISO-TLS"
    participant PNC as "SWC-EN-ISO-PNC"
    participant EXI as "SWC-EN-ISO-EXI"
    participant SESS as "SWC-EN-ISO-SESSION"
    participant BMS as "ECU-PT-BMS"
    participant CCM as "ECU-EN-CCM"
    CCM->>SESS: "cp_state pp_state lock_state hvil_ok"
    SECC->>TLS: "SupportedAppProtocolRes edition"
    TLS->>TLS: "Enforce -2 TLS 1.2 or -20 TLS 1.3"
    alt "edition and TLS mismatch"
        TLS->>SECC: "TLS alert and close"
        TLS->>SESS: "security event"
    else "matching profile"
        TLS->>PNC: "Validate SECC chain and OCSP"
        PNC->>TLS: "Vehicle cert via HSM for -20 mTLS"
        TLS-->>EXI: "Authenticated V2GTP byte stream"
        EXI->>SESS: "AuthorizationRes and Scheduled or Dynamic setpoints"
        SESS->>BMS: "Validate charge or BPT limits"
        BMS-->>SESS: "Allowed envelope"
        alt "setpoint outside envelope"
            SESS->>SECC: "Reject and terminate session"
        else "valid setpoint"
            SESS->>SECC: "EXI charge loop messages"
        end
    end
```

```mermaid
stateDiagram-v2
    [*] --> OFF
    state "OFF: no cable or IG_OFF" as OFF
    state "INIT: link and profile CRC check" as INIT
    state "TLS_HANDSHAKE: -2 TLS 1.2 or -20 TLS 1.3 mTLS" as TLS_HANDSHAKE
    state "AUTH: PnC certificate and OCSP" as AUTH
    state "SESSION: authorized charging or BPT" as SESSION
    state "CERT_INSTALL: authenticated contract provisioning" as CERT_INSTALL
    state "DENIED: security or setpoint rejection" as DENIED
    state "SAFE_CLOSE: terminated and auth_state DENIED" as SAFE_CLOSE
    OFF --> INIT: "cp_duty digital comms AND pp_state valid"
    INIT --> DENIED: "profile_crc_invalid"
    INIT --> TLS_HANDSHAKE: "SupportedAppProtocol negotiated"
    TLS_HANDSHAKE --> DENIED: "TLS downgrade or bad certificate"
    TLS_HANDSHAKE --> AUTH: "TLS established"
    AUTH --> DENIED: "revoked or expired chain"
    AUTH --> SESSION: "authorization OK"
    AUTH --> CERT_INSTALL: "contract installation requested"
    CERT_INSTALL --> AUTH: "certificate stored with CRC"
    SESSION --> DENIED: "setpoint outside BMS envelope OR timer expiry"
    SESSION --> SAFE_CLOSE: "unplug OR safety_abort"
    DENIED --> SAFE_CLOSE: "close connection and report Dem"
    SAFE_CLOSE --> OFF: "cable removed"
```

---
