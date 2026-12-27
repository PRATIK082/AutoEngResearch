# SWC-IF-DKEY-TOKEN

**Parent ECU:** `ECU-IF-DKEY`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-dkey.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-dkey.md).

### 5.3 `SWC-IF-DKEY-TOKEN` — SecOC Token & Drive-Permission Inhibit Gate

**Block architecture (Diagram D14).** Traces `REQ-IF-DKEY-F03`, `REQ-IF-DKEY-S01`, `REQ-IF-DKEY-S02`.

```mermaid
flowchart LR
  RANGE["Distance-bound verdict from UWB"] --> IG["R_InhibitGate dual inverted enable"]
  CERT["Certificate validity from CERT"] --> IG
  NFC["NFC backup verdict from WAKE"] --> IG
  STATE["E2E power_mode and drive_state"] --> IG
  IG -- "authorised" --> TOK["R_SecocToken MAC and freshness counter"]
  IG -- "fail deny" --> DENY["Inhibit unlock and start"]
  TOK --> PEPS["ECU-BD-PEPS"]
  DENY --> DEM["B1342 and B2421"]
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-DKEY-S01`, `REQ-IF-DKEY-S02`.

```mermaid
flowchart TD
  REQ["Unlock or start request"] --> INV{"Dual-inverted inhibit enable ok"}
  INV -- "No" --> DENY["Fail deny and latch B1342"]
  INV -- "Yes" --> RANGE{"Distance bound and zone ok"}
  RANGE -- "No" --> DENY
  RANGE -- "Yes" --> CERT{"Certificate valid and not revoked"}
  CERT -- "No" --> DENY
  CERT -- "Yes" --> E2E{"power_mode and drive_state E2E ok"}
  E2E -- "No" --> DENY
  E2E -- "Yes" --> TOK["Emit SecOC token with freshness counter"]
  DENY --> SOC["gPTP security event and Dem DFC"]
```

**Sequence diagram (Diagram D16).** Authorised passive entry and start (traces `UC-IF-DKEY-01`, `UC-IF-DKEY-03`).

```mermaid
sequenceDiagram
  participant PHONE as "Handset secure element"
  participant CERT as "SWC-IF-DKEY-CERT"
  participant UWB as "SWC-IF-DKEY-UWB"
  participant TOKEN as "SWC-IF-DKEY-TOKEN"
  participant PEPS as "ECU-BD-PEPS"
  PHONE->>CERT: BLE authentication and certificate
  CERT-->>UWB: Valid ranging key below 12 h lifetime
  UWB->>UWB: STS distance-bound within approach zone
  UWB->>TOKEN: Range pass with rolling counter
  CERT->>TOKEN: Certificate valid
  TOKEN->>PEPS: SecOC key_token with freshness counter
  PEPS-->>TOKEN: Unlock granted and start inhibit released
```

**State machine (Diagram D17).** Traces `REQ-IF-DKEY-S01`, `REQ-IF-DKEY-F03`.

```mermaid
stateDiagram-v2
  [*] --> INHIBITED
  INHIBITED --> VERIFYING: Authorised request and dual-inverted enable ok
  VERIFYING --> INHIBITED: Range cert or E2E check fails
  VERIFYING --> UNLOCK_GRANTED: All checks pass and SecOC token emitted
  UNLOCK_GRANTED --> CABIN_START: In-cabin zone pass and drive-state nominal
  CABIN_START --> INHIBITED: Session closed or fault latched
  UNLOCK_GRANTED --> INHIBITED: Freshness or certificate fault
```

**Inputs / outputs.** `CH_RangeVerdict`, `CH_CertVerdict`, `CH_NfcVerdict`, `CH_VehState` (E2E from `ECU-IF-CDC`), `CH_KeyToken` (SecOC out to `ECU-BD-PEPS`), `CH_InhibitState` (out). Dual-inverted `inhibit_enable` / `inhibit_enable_inv` storage; fail-deny on any non-OK verdict; `0x85` denied for inhibit and security events. DTCs `B1342`, `B2421`, `U0100`, `U3000` *(illustrative)*.
