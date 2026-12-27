# SWC-NW-FW-MACSEC

**Parent ECU:** `ECU-NW-FW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-fw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-fw.md).

### 4.2 `SWC-NW-FW-MACSEC` — MACsec / MKA & SecOC Link Protection

**Role:** AUTOSAR AP R24-11 MACsec/MKA link protection on configured point-to-point Ethernet segments (IEEE 802.1AE-2018, MKA per IEEE 802.1X-2020), plus supervision of SecOC freshness/MAC for CAN FD PDU groups via `ECU-NW-CGW`. **Safety/security:** SEC / ASIL-B support. **Status**: Approved · `**Implements**: REQ-FW-FR-002, REQ-FW-SEC-001, REQ-FW-SEC-003, REQ-FW-IF-001`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Crypto | CAK/CKN from HSM, MKA key derivation, peer port status | Secure Channel (SC/SAN), SAK, XPN counters | IEEE 802.1AE-2018, 802.1X-2020; EtherType `0x88E5`, SecTAG, SCI, ICV |
| Data | Ethernet frames on MACsec-enabled port | Encrypted/integrity-protected or plaintext (unprotected exception) frames | Integrity-only or confidentiality+integrity per signed policy |
| Legacy | CAN FD PDU group freshness/MAC status from CGW | Admission verdict on translated PDU group | AUTOSAR SecOC DataID + freshness counter |
| Status | Channel counters, rekey timer, ICV failure count | MACsec channel state, `Dem` DFC, SEv | Channel statistics readable within <= 100 ms *(illustrative)* |

**Scheduling:** `Runnable_MkaState` 10 ms *(illustrative)*; `Runnable_MacsecRx` event-driven on MAC/PHY interrupt; `Runnable_SecocSupervise` aligned to CGW PDU cycle. Hardware AES-GCM offload target <= 50 us *(illustrative)*.

**Calibration / configuration:** per-port MACsec enable, integrity-only vs confidentiality, XPN enable, MKA hello/rekey timers *(illustrative: 100 ms / 300 s)*, unprotected-traffic allowlist (e.g. gPTP and link discovery where PHY does not protect control frames *(assumption)*), CAK provisioning and key-rotation policy per CSMS.

```mermaid
flowchart LR
  subgraph KEYS["Key and time authorities"]
    HSM["HSM CAK CKN key slots"]
    STB["StbM time base"]
    POL["Signed port policy"]
  end
  subgraph CORE["SWC-NW-FW-MACSEC"]
    MKA["MKA daemon IEEE 802.1X-2020"]
    SC["Secure Channel SCI and SAK install"]
    TX["SecTAG EtherType 0x88E5 and ICV TX"]
    RX["ICV SCI XPN replay check RX"]
    SEC["SecOC CAN FD group supervisor"]
    STAT["Channel counters and SEv"]
  end
  subgraph LINK["External link peers"]
    PHY["MACsec capable T1 PHY peer"]
    CGW["ECU-NW-CGW SecOC groups"]
    IDS["SWC-NW-FW-IDSM"]
  end
  HSM --> MKA
  POL --> MKA
  STB --> MKA
  MKA --> SC
  SC --> TX
  SC --> RX
  TX --> PHY
  PHY --> RX
  RX --> STAT
  CGW --> SEC
  SEC --> STAT
  STAT --> IDS
```

```mermaid
flowchart TD
  START["Link up or MKA timer expiry"]
  PORT{"Port MACsec enabled in signed policy"}
  CAK{"CAK and CKN available from HSM"}
  MKA{"MKA peer liveness and SAK negotiated"}
  ICV{"SecTAG SCI XPN and ICV valid"}
  UNAUTH{"Frame in unprotected exception allowlist"}
  FWD["Forward plaintext or protected frame"]
  DROP["Drop frame emit ICV failure SEv"]
  HOLD["Hold port in authorization pending state"]
  START --> PORT
  PORT -->|"No"| FWD
  PORT -->|"Yes"| CAK
  CAK -->|"No"| HOLD
  CAK -->|"Yes"| MKA
  MKA -->|"No"| HOLD
  MKA -->|"Yes"| ICV
  ICV -->|"Yes"| FWD
  ICV -->|"No"| UNAUTH
  UNAUTH -->|"Yes"| FWD
  UNAUTH -->|"No"| DROP
```

```mermaid
sequenceDiagram
  participant HSM as "HSM key store"
  participant MKA as "MKA daemon"
  participant PHY as "Peer MACsec PHY"
  participant RX as "SWC-NW-FW-MACSEC RX"
  participant IDS as "SWC-NW-FW-IDSM"
  HSM->>MKA: "Provide CAK and CKN for link"
  MKA->>PHY: "MKA Hello and SAK negotiation"
  PHY->>MKA: "Peer liveness and SAK confirmed"
  MKA->>RX: "Install SCI SAK and XPN base"
  PHY->>RX: "SecTAG 0x88E5 frame with ICV"
  RX->>RX: "Verify SCI XPN and AES-GCM ICV"
  RX->>PHY: "Forward authenticated frame to trusted VLAN"
  Note over PHY,IDS: "Fault injection: tampered ICV and replayed XPN"
  PHY->>RX: "Frame with corrupted ICV"
  RX--xPHY: "Drop frame"
  RX->>IDS: "SEv FW_MACSEC_ICV_FAIL with SCI and XPN context"
```

```mermaid
stateDiagram-v2
  [*] --> LINK_DOWN
  LINK_DOWN --> AUTH_PENDING: "Link up and port policy enables MACsec"
  AUTH_PENDING --> SECURED: "MKA SAK installed and SCI valid"
  AUTH_PENDING --> FAIL_CLOSED: "MKA timeout or missing CAK"
  SECURED --> REKEYING: "Rekey timer or peer liveness change"
  REKEYING --> SECURED: "New SAK confirmed without class-A loss"
  REKEYING --> FAIL_CLOSED: "Rekey failed"
  SECURED --> ICV_ALARM: "Repeated ICV or XPN violations"
  ICV_ALARM --> SECURED: "Peer requalified and SEv reported"
  FAIL_CLOSED --> AUTH_PENDING: "Key restored and reinit"
  FAIL_CLOSED --> [*]
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| MKA SAK negotiation timeout | MKA liveness timer *(illustrative: 250 ms)* | Hold port authorization pending; drop unauthenticated traffic except allowlist | `FW_MACSEC_CHANNEL_FAULT` |
| ICV mismatch / SCI mismatch / XPN replay | Hardware AES-GCM check | Drop frame, SEv/QSEv, mirror capture | `FW_MACSEC_ICV_FAIL`, `0x22` DID channel counters |
| CAK compromise suspected | CSMS key-rotation trigger or IDS correlation | Revoke SCI, rekey via HSM, fail-closed link | Security event log; no fabricated target DTC |
| SecOC MAC failure on CAN FD group | SecOC verification at CGW/ZCU | Discard translated PDU group, safe default | `FW_SECOC_AUTH_FAIL` SEv |

---
