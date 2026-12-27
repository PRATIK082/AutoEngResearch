# SWC-PKI-KEYMGR

**Parent ECU:** `ECU-SY-PKI`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-pki.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-pki.md).

### 6.2 `SWC-PKI-REVOC` and `SWC-PKI-KEYMGR` — Revocation and Rotation Sequence

```mermaid
sequenceDiagram
  participant CON as "Certificate dependent consumer"
  participant REV as "SWC-PKI-REVOC"
  participant STB as "StbM gPTP timebase"
  participant SRC as "CRL OCSP or pinned status list"
  participant KM as "SWC-PKI-KEYMGR"
  participant HSM as "ECU-SY-HSM"
  participant SOC as "ECU-SY-SOC"
  CON->>REV: Request CertificateStatus for signing or TLS identity
  REV->>STB: Query sync status and current time
  STB-->>REV: Sync valid or drift flag
  alt Timebase valid
    REV->>SRC: Query cached or online revocation status
    SRC-->>REV: Good revoked or status unknown
    alt Identity valid and not revoked
      REV-->>CON: Positive CertificateStatus and key handle
    else Revoked expired or unknown
      REV-->>CON: Fail closed denial
      REV->>SOC: Emit timestamped revocation security event
      REV->>KM: Request key rotation if compromise suspected
      KM->>HSM: Generate new non-exportable key and increment counter
      HSM-->>KM: New handle and monotonic counter
      KM->>HSM: Provision SecOC freshness-group keys to target hosts
    end
  else Timebase invalid
    REV-->>CON: Fail closed with SY_PKI_CLOCK_INVALID
    REV->>SOC: Emit timebase loss security event
  end
```

Diagram 7 cites `REQ-PKI-FUN-002`..`003`, `REQ-PKI-SEC-002`, `REQ-PKI-IF-002` and UN R155 Annex 5 threats 12.4/19.3/26.1.
