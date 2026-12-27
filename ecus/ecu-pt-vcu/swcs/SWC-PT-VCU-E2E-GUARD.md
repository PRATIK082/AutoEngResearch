# SWC-PT-VCU-E2E-GUARD

**Parent ECU:** `ECU-PT-VCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-vcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-vcu.md).

### 6.3 `SWC-PT-VCU-E2E-GUARD` — E2E / SecOC Integrity and Fail-Silent Enforcement

**ASIL:** D *(illustrative)* · **Function:** verify E2E CRC/counter/Data ID/timeout and SecOC MAC/freshness on every safety PDU before use; return explicit status to consumer SWCs.

#### Block architecture

```mermaid
flowchart LR
    PDU["Incoming CAN FD safety PDU"] --> P4["E2E Profile 4 check"]
    PDU --> P11["E2E Profile 11 check"]
    P4 --> RET["Return code and MaxDeltaCounter"]
    P11 --> RET
    RET --> SEC["SecOC MAC and freshness check"]
    SEC --> STATUS["E2E_Status and SecOC_Status"]
    SEC --> DEM["Dem corruption and security events"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["E2ECheck_Run on PDU reception"] --> PROFILE["Select P4 or P11 by PDU config"]
    PROFILE --> CRC["CRC and Data ID and counter valid"]
    CRC -->|no| FAIL["Set status INVALID fail silent"]
    CRC -->|yes| AGE["Message age and timeout within bound"]
    AGE -->|no| FAIL
    AGE -->|yes| MAC["SecOC MAC and freshness valid"]
    MAC -->|no| SECFAIL["Set status UNAUTHENTICATED reject"]
    MAC -->|yes| PASS["Set status VALID and forward"]
    FAIL --> DEM["Report E2E Dem event"]
    SECFAIL --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant COM as "CAN FD COM and E2E Transformer"
    participant GUARD as "SWC PT VCU E2E GUARD"
    participant ARB as "SWC PT VCU TORQUE ARB"
    participant DEM as "Dem and DCM"
    COM->>GUARD: "PDU and E2E transformer return code"
    GUARD->>GUARD: "Check CRC counter Data ID timeout and SecOC freshness"
    alt Any check fails
        GUARD->>ARB: "E2E_Status INVALID and safe default substitution"
        GUARD->>DEM: "E2E or SecOC event and freeze frame"
    else All checks pass
        GUARD->>ARB: "E2E_Status VALID and signal payload"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> WAIT
    WAIT --> VERIFY : pdu_received
    VERIFY --> VALID : crc_counter_age_and_mac_ok
    VERIFY --> INVALID : e2e_fail
    VERIFY --> UNAUTHENTICATED : secoc_fail
    VALID --> WAIT : status_forwarded
    INVALID --> WAIT : dem_reported
    UNAUTHENTICATED --> WAIT : security_event_logged
```

| Aspect | Specification |
|---|---|
| Inputs | All CAN FD safety PDUs, E2E Transformer return codes, SecOC freshness values |
| Outputs | `E2E_Status`, `SecOC_Status`, Dem/security events |
| Scheduling | Event-driven on PDU reception; zero dynamic allocation; bounded check time *(assumption < 0.2 ms per PDU)* |
| Calibration | `MaxDeltaCounter` per PDU, `Timeout_ms` per PDU, `FreshnessManager` sync window |
| Failure modes | CRC bit error, counter jump, frozen counter, MAC mismatch, replay, bus-off |
| DTC / UDS | `U0100`, `U0293`, local `E2ECorruption` and `SecOCReplay`; DID `0xF40E` E2E counter state |
