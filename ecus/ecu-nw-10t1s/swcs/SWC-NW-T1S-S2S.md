# SWC-NW-T1S-S2S

**Parent ECU:** `ECU-NW-10T1S`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-10t1s.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-10t1s.md).

### 6.3 `SWC-NW-T1S-S2S` — Rim Signal-to-Service Translation & E2E/SecOC Firewall

**ASIL:** ASIL-B(D) *(illustrative)* · **Partition:** AUTOSAR CP R24-11 on `ZCU-*` bridge partition · **Function:** translate between 10BASE-T1S rim IPv4/UDP/SOME/IP and zone-level signals/services with byte-order, E2E and SecOC preservation; optional IEEE 1722 AVTP TSCF/NTSCF ACF carriage is variant-gated.

#### Block architecture

```mermaid
flowchart LR
    RIM["10BASE T1S rim PDUs with E2E and SecOC"] --> PDU["COM PDU decode and timeouts"]
    PDU --> E2E["E2E CRC counter DataID check"]
    E2E --> SEC["SecOC MAC and freshness check"]
    SEC --> TRANS["CP Translation SWC and SOME IP serializer"]
    TRANS --> ALLOW["Service and signal allowlist"]
    ALLOW --> UPLINK["100 or 1000BASE T1 zone uplink"]
    SEC -->|"fail"| SAFE["Safe value substitution and QSEv"]
    ALLOW -->|"deny"| SAFE
    ACF["Optional IEEE1722Tp ACF TSCF NTSCF"] -->|"variant gated"| TRANS
```

#### Decision flowchart

```mermaid
flowchart TD
    START["T1sTranslate_Run event driven"] --> ALLOW["Source node ID and service ID allowlisted"]
    ALLOW -->|no| DENY["Drop frame and report QSEv"]
    ALLOW -->|yes| E2E["E2E CRC counter and DataID valid"]
    E2E -->|no| SUBST["Substitute configured safe value and log S2S fault"]
    E2E -->|yes| SEC["SecOC MAC and freshness valid"]
    SEC -->|no| SUBST
    SEC -->|yes| BYTE["Explicit big endian SOME IP and Com PDU byte order"]
    BYTE --> FRESH["Recompute E2E and SecOC on translated side"]
    FRESH --> PUB["Publish to zone uplink with timestamp"]
    PUB --> LATE["Optional AVTP presentation time within bound"]
    LATE -->|no| DROPLATE["Drop late ACF frame and log T1S_AVTP_LATE_FRAME"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant N1 as "Rim PD node 1"
    participant RTE as "RTE E2E and SecOC"
    participant S2S as "SWC NW T1S S2S"
    participant ZCU as "ZCU backbone gateway"
    N1->>RTE: "Rim signal PDU with E2E P4 and SecOC MAC"
    RTE->>S2S: "Verified I Signal and E2E status"
    alt Verification fails
        S2S->>ZCU: "Withhold event and apply configured safe value"
        S2S->>RTE: "T1S_S2S_TRANSLATION_FAULT and QSEv"
    else Verification passes
        S2S->>ZCU: "SOME/IP event big endian with recomputed E2E"
        ZCU-->>S2S: "Translation ack and sequence counter"
    end
```

#### State / timing view (per-signal translation)

```mermaid
stateDiagram-v2
    [*] --> WAIT_PDU
    WAIT_PDU --> CHECK_ALLOW : pdu_received
    WAIT_PDU --> TIMEOUT_SAFE : receive_timeout
    CHECK_ALLOW --> CHECK_E2E : allowlisted
    CHECK_ALLOW --> DENY : not_allowlisted
    CHECK_E2E --> CHECK_SECOC : e2e_ok
    CHECK_E2E --> SAFE_VALUE : e2e_fail
    CHECK_SECOC --> TRANSLATE : mac_fresh_ok
    CHECK_SECOC --> SAFE_VALUE : secoc_fail
    TRANSLATE --> PUBLISHED : byte_order_and_e2e_ok
    PUBLISHED --> WAIT_PDU : next_event
    SAFE_VALUE --> WAIT_PDU : fault_logged
    TIMEOUT_SAFE --> WAIT_PDU : safe_value_sent
    DENY --> WAIT_PDU : qsev_logged
```

| Aspect | Specification |
|---|---|
| Inputs | 10BASE-T1S rim PDUs, E2E/SecOC status, signed service allowlist, optional AVTP ACF streams |
| Outputs | SOME/IP events and SOME/IP-SD offers, safe-value substitutions, `T1S_S2S_TRANSLATION_FAULT`, QSEv |
| Scheduling | Event-driven + 10 ms timeout supervision *(illustrative)*; translation WCET <= 1 ms *(assumption)* |
| Calibration | PDU-to-service map, byte-order table, safe-value table, E2E profile per PDU, AVTP stream IDs *(all illustrative)* |
| Failure modes | SOME/IP vs Com PDU byte-order mismatch (`FP-07`), lost E2E at translation, replayed rim PDU, late AVTP frame |
| DTC / UDS | `T1S_S2S_TRANSLATION_FAULT`, `T1S_AVTP_LATE_FRAME`, `T1S_AUTH_FAIL`; DID `0xF7A4` *(illustrative)* |
