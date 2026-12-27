# SWC-SOC-UPLINK

**Parent ECU:** `ECU-SY-SOC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-soc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-soc.md).

### 6.2 `SWC-SOC-UPLINK` — Store-and-Forward mTLS Upload Sequence

```mermaid
sequenceDiagram
  participant QUE as "Authenticated QSEv queue"
  participant UPL as "SWC-SOC-UPLINK"
  participant PKI as "ECU-SY-PKI"
  participant HSM as "ECU-SY-HSM"
  participant SIEM as "OEM SOC SIEM"
  participant HLTH as "SWC-SOC-HEALTH"
  QUE->>UPL: Next durable QSEv batch and monotonic cursor
  UPL->>PKI: Query identity and revocation status
  PKI-->>UPL: Valid pinned certificate or revoked verdict
  alt Certificate valid and not revoked
    UPL->>HSM: Request TLS 1.3 mTLS handshake signature
    HSM-->>UPL: Signature with non-exportable private key
    UPL->>SIEM: mTLS upload of timestamped QSEv batch
    SIEM-->>UPL: Authenticated acknowledgement
    UPL->>QUE: Advance CRC-checked durable cursor
    UPL->>HLTH: Report link healthy and last-ack timestamp
  else Revoked, expired or link failure
    UPL->>HLTH: Report SY_SOC_TLS_FAIL and hold cursor unchanged
    HLTH->>HLTH: Schedule bounded retry backoff and retain evidence
  end
```

Diagram 7 cites `REQ-SOC-FUN-002`, `REQ-SOC-FUN-003`, `REQ-SOC-SEC-001` and `REQ-SOC-PERF-002`.
