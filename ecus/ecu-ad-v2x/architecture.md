# ECU-AD-V2X Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-v2x.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-v2x.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL / CAL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `V2X-PC5` | PC5 radio control, frame reception/transmission, congestion control, RF/antenna health | ASIL-B / CAL 2 | `ZCU-FL` V2X Classic partition | 10 ms radio task + RX interrupt *(illustrative)* | PC5 IQ samples, regional channel config, VSWR | `RawITSPacket`, `PC5Health`, GNSS RX stamp |
| `V2X-CertVerify` | ETSI chain, `ITS-AID`/`SSP`, CRL/CTL revocation, HSM signature, pseudonym rotation | ASIL-B / CAL 3 | `ZCU-FL` HSM-secured trust partition | Event-driven, 8-job bounded queue *(assumption)* | `RawITSPacket`, CTL/CRL cache, HSM status | `VerifiedITSPacket`, `TrustVerdict`, `SecurityEvent` |
| `V2X-ITSCodec` | ASN.1 PER decode/encode, SI normalisation, message-version and region tagging | ASIL-B *(ASIL-D health wrapper not claimed)* | `ZCU-FL` V2X Classic partition | Event-driven per verified packet *(illustrative)* | `VerifiedITSPacket` | `NormalisedITSMessage`, codec error flags |
| `V2X-Freshness` | GNSS/PPS + gPTP time gate, TTL/replay window, SOME/IP advisory publication, fail-closed gate | ASIL-B / CAL 3 | `ZCU-FL` high-priority safety-related task | 10 ms monitor + event-driven publish *(illustrative)* | `NormalisedITSMessage`, GNSS/PPS, E2E status | `ITSMessage` SOME/IP advisory, `V2XHealth`, DTC/event reports |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-V2X-FUN-001..004`, `REQ-V2X-SEC-001`, `REQ-V2X-SAF-002`):

```mermaid
flowchart TD
  A["PC5 frame with GNSS receive stamp"] --> B{"RF and antenna healthy?"}
  B -->|"no"| Z["Suppress V2X and set U1A50 DTC"]
  B -->|"yes"| C{"Chain to CTL anchor and CRL clean?"}
  C -->|"no"| Y["Reject and report security event"]
  C -->|"yes"| D{"ITS-AID and SSP allow message type?"}
  D -->|"no"| Y
  D -->|"yes"| E{"HSM ECDSA signature valid?"}
  E -->|"no"| Y
  E -->|"yes"| F["V2X-ITSCodec bounded ASN.1 PER decode"]
  F --> G{"Decode and SI range checks OK?"}
  G -->|"no"| X["Reject malformed payload and set U1A53"]
  G -->|"yes"| H{"GNSS time valid, TTL and replay window OK?"}
  H -->|"no"| X
  H -->|"yes"| I{"E2E Profile 5 and SecOC MAC OK?"}
  I -->|"no"| X
  I -->|"yes"| J["Publish advisory ITSMessage over SOME/IP"]
  Y --> K["Never command actuation"]
  X --> K
```

Diagram D6 — Reception and spoofed-peer fault-injection sequence (traces `REQ-V2X-PRF-001`, `REQ-V2X-SEC-001`, `STP-V2X-007`):

```mermaid
sequenceDiagram
  participant PEER as "Remote V2X peer"
  participant PC5 as "V2X-PC5"
  participant CERT as "V2X-CertVerify"
  participant HSM as "HSM"
  participant DEC as "V2X-ITSCodec"
  participant FR as "V2X-Freshness"
  participant SF as "ECU-AD-SF"
  participant DEM as "ECU-SY-DEM"
  PEER->>PC5: "PC5 ITS frame and reception stamp"
  PC5->>CERT: "RawITSPacket and GNSS time"
  CERT->>HSM: "Verify ECDSA signature and chain"
  HSM-->>CERT: "Signature OK and ITS-AID SSP bits"
  CERT->>DEC: "VerifiedITSPacket"
  DEC->>FR: "NormalisedITSMessage in SI units"
  FR->>SF: "ITSMessage advisory with TTL and confidence"
  Note over PEER,DEM: "Fault injection: revoked certificate and replayed frame"
  PEER-->>PC5: "Replayed frame with revoked pseudonym"
  PC5->>CERT: "RawITSPacket flagged as suspect"
  CERT->>HSM: "Reject on CRL hit before signature release"
  CERT->>DEM: "Security event U1A54 and rejection reason"
  FR->>SF: "No advisory published for rejected frame"
```

Diagram D7 — `ECU-AD-V2X` operating state machine (traces `REQ-V2X-SAF-002`, `REQ-V2X-DIA-001`, `UC-V2X-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and HSM self-test" as BOOT
  state "POLICY_LOAD CTL CRL and ITS-AID SSP check" as POLICY
  state "TIME_LOCK GNSS 1-PPS and gPTP lock" as TIME
  state "ACTIVE_VALID verified advisory publication" as ACTIVE
  state "ACTIVE_FAIL_CLOSED trust or CRL degraded" as FCL
  state "FAIL_SILENT no V2X advisory" as SILENT
  state "SERVICE UDS diagnostics and signed policy" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or HSM self-test failed"
  BOOT --> POLICY : "secure boot pass"
  POLICY --> SILENT : "CTL CRL or variant manifest invalid"
  POLICY --> TIME : "signed trust policy accepted"
  TIME --> SILENT : "GNSS holdover expired assumption"
  TIME --> ACTIVE : "time lock and RF healthy"
  ACTIVE --> FCL : "CRL freshness lost"
  FCL --> ACTIVE : "signed CRL refreshed"
  FCL --> SILENT : "HSM fault or revoked own pseudonym"
  ACTIVE --> SILENT : "replay burst or antenna fault debounce"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or policy committed"
```

---
