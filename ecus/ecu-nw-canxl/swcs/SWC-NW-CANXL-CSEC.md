# SWC-NW-CANXL-CSEC

**Parent ECU:** `ECU-NW-CANXL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-canxl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-canxl.md).

### 4.3 `SWC-NW-CANXL-CSEC` — CANsec Trust, Freshness and Key Management

**Role:** AUTOSAR CP Application SWC interfacing with CSM/HSM and the controller-resident CANsec engine. Implements CiA 613-2 CANsec control/data-plane handling: parses the 4-byte header (cipher control information, secure channel ID, freshness value), verifies the 16-byte authentication tag in the trailer, enforces monotonic freshness across sleep/wake, and provisions key slots only under authenticated UDS `0x29` sessions. **Security:** SEC; ASIL-B *(illustrative)* supervision of fail-silent reaction. Per AUTOSAR R26-11 Q&A, CANsec resides in the controller, not the transceiver, and AUTOSAR R26-11 supports CANsec on CAN XL while extension to CAN FD awaits the CiA specification.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Receive | XLFF frame with SEC bit set and CANsec trailer | Accept/discard verdict to `SWC-NW-CANXL-BRIDGE` | 4-byte CANsec header + 16-byte tag; freshness monotonic check |
| Transmit | Admitted segment from bridge | Secure channel ID + freshness request to controller | Controller appends CANsec header/trailer using HSM key slot |
| Provisioning | `0x29` Authentication result, signed key blob | HSM key-slot update and channel activation | No key material on CAN XL or DoIP; rollback-protected freshness counter |

**Scheduling:** `Runnable_CSEC_RxVerify` event-triggered; `Runnable_CSEC_FreshnessSync` 10 ms *(illustrative)*; `Runnable_CSEC_KeyRotate` only in authenticated diagnostic session. **Calibration / configuration:** freshness jump window *(assumption: <= 16)*, channel ID allowlist, key-rotation interval *(assumption: per OEM CSMS policy)*, security-event rate limit <= 10 events/s *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Inputs"]
    XL["XLFF with SEC bit from DRV"]
    UDS["0x29 authentication result from DIAG"]
    HSM["HSM key slots and monotonic freshness"]
  end
  subgraph CORE["SWC-NW-CANXL-CSEC"]
    HDR["4 byte CANsec header parse"]
    CHAN["Secure channel ID allowlist"]
    FRESH["Freshness and anti-replay check"]
    TAG["16 byte authentication tag verify"]
    KEY["Authenticated key slot provisioning"]
    LOG["Security event and Dem report"]
  end
  subgraph OUT["Outputs"]
    PASS["Authenticated frame to BRIDGE"]
    FAIL["Discard and fail-silent XL security state"]
  end
  XL --> HDR
  HDR --> CHAN
  CHAN --> FRESH
  HSM --> FRESH
  FRESH --> TAG
  HSM --> TAG
  TAG -->|"Pass"| PASS
  TAG -->|"Fail"| FAIL
  UDS --> KEY
  KEY --> HSM
  CHAN -->|"Deny"| LOG
  FRESH -->|"Rollback or gap"| LOG
  TAG -->|"Tag mismatch"| LOG
  LOG --> FAIL
```

```mermaid
sequenceDiagram
  participant DIAG as "SWC-NW-CANXL-DIAG"
  participant CSEC as "SWC-NW-CANXL-CSEC"
  participant HSM as "HSM key and freshness store"
  participant CTRL as "CAN XL controller CANsec"
  participant BRI as "SWC-NW-CANXL-BRIDGE"
  participant FW as "ECU-NW-FW IDS mirror"
  DIAG->>CSEC: "0x29 Authentication pass and key refresh request"
  CSEC->>HSM: "Unlock signed key slot and read freshness"
  HSM->>CSEC: "Channel ID and monotonic freshness value"
  CSEC->>CTRL: "Provision secure channel and freshness baseline"
  CTRL->>CSEC: "SEC bit frame with 4 byte header and 16 byte trailer"
  CSEC->>CSEC: "Verify channel ID freshness and authentication tag"
  CSEC->>BRI: "Authenticated payload release"
  Note over CSEC,FW: "Fault injection: replay frame with stale freshness"
  CTRL->>CSEC: "Replayed SEC bit frame"
  CSEC->>FW: "CANXL_CSEC_TAG_FAIL and freshness rollback event"
  CSEC->>BRI: "Inhibit route and fail silent on XL security state"
```

```mermaid
stateDiagram-v2
  [*] --> LOCKED
  LOCKED --> PROVISIONING: "0x29 Authentication pass"
  PROVISIONING --> ACTIVE_CHANNEL: "Signed key slot and freshness baseline stored"
  PROVISIONING --> LOCKED: "Signature invalid or freshness rollback"
  ACTIVE_CHANNEL --> VERIFYING: "SEC bit frame received"
  VERIFYING --> ACTIVE_CHANNEL: "Tag and freshness valid"
  ACTIVE_CHANNEL --> CHANNEL_CLOSED: "Tag mismatch or replay detected"
  CHANNEL_CLOSED --> LOCKED: "Security event logged and keys sealed"
  ACTIVE_CHANNEL --> SLEEP_SEALED: "Sleep request with monotonic counter persisted"
  SLEEP_SEALED --> PROVISIONING: "Authenticated wake"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Authentication tag mismatch | 16-byte trailer verification | Drop frame, close secure channel, fail-silent on XL | `CANXL_CSEC_TAG_FAIL` |
| Freshness rollback or excessive jump | Monotonic HSM counter check | Reject frame, seal key slot, require authenticated re-provisioning | `CANXL_CSEC_FRESHNESS` |
| Unauthorised SEC-bit or SDT/VCID combination | Channel and filter allowlist | Drop frame, rate-limited security event to `ECU-NW-FW` | `CANXL_CSEC_CHANNEL_DENY` |
| Key provisioning without `0x29` Authentication | Dcm session gate | NRC `0x34` *(illustrative)*; no key-slot modification | `CANXL_DIAG_AUTH_DENIED` |

---
