# SWC-SEC-FW

**Parent ECU:** `ECU-SY-SEC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-sec.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-sec.md).

### 6.2 `SWC-SEC-FW` — Firewall / SecOC / MACsec Policy Enforcement

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph PKT["Packet and PDU ingress"]
    ETH["Ethernet frame from MAC"]
    SDU["Secured I-PDU from PduR"]
    STATE["Vehicle state and diagnostic session"]
  end
  subgraph ENG["SWC-SEC-FW internals"]
    ACL["Ordered ACL matcher"]
    SPI["Stateful connection table"]
    DPI["DoIP SOME/IP DPI parser"]
    TB["Token bucket rate limiter"]
    SECOC["SecOC MAC and freshness check"]
    MKS["MACsec SecTAG and PN check"]
    ACT["Rule activation gate"]
  end
  subgraph CRYPTO["Trust services"]
    HSM["ECU-SY-HSM MAC verify and SAK"]
    MAN["Signed firewall rule manifest"]
  end
  subgraph ACT_OUT["Verdict outputs"]
    PASS["Allow to PduR or upper layer"]
    DROP["Silent drop and SEv"]
    VIOL["Violation counters to IDS and LOG"]
  end
  ETH --> MKS
  MKS --> ACL
  ACL --> SPI
  SPI --> DPI
  DPI --> TB
  SDU --> SECOC
  SECOC --> HSM
  SECOC --> TB
  MAN --> ACT
  ACT --> ACL
  STATE --> ACT
  TB --> PASS
  TB --> DROP
  DROP --> VIOL
  SECOC --> VIOL
  MKS --> VIOL
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  RX["Ingress frame or secured I-PDU"] --> MACSEC["MACsec SecTAG and replay window valid"]
  MACSEC -->|"No"| DROP1["Silent drop and emit MACsec violation SEv"]
  MACSEC -->|"Yes"| SECOC["SecOC protected PDU"]
  SECOC -->|"Yes"| AUTH["HSM MAC verify and freshness within window"]
  AUTH -->|"Fail"| CNT["Increment verify attempt counter"]
  CNT --> THRESH{"Counter at threshold"}
  THRESH -->|"No"| BUF["Buffer authentic and crypto PDU for retry"]
  THRESH -->|"Yes"| DROP2["Discard PDU and emit SecOC SEv"]
  SECOC -->|"No"| ACL["Ordered ACL match with vehicle state"]
  AUTH -->|"Pass"| ACL
  ACL -->|"No match"| DEFAULT["Default block and emit no-match SEv"]
  ACL -->|"Allow"| RATE["Token bucket within burst and refill"]
  RATE -->|"No"| DROP3["Rate limit drop and emit DoS SEv"]
  RATE -->|"Yes"| FWD["Forward to upper layer"]
  BUF --> RX
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant NET as "Ethernet MAC or PduR"
  participant FW as "SWC-SEC-FW"
  participant HSM as "ECU-SY-HSM"
  participant IDS as "SWC-SEC-IDS"
  participant LOG as "SWC-SEC-LOG"
  NET->>FW: "Ingress frame or Secured I-PDU"
  FW->>FW: "Check MACsec SecTAG and packet number replay window"
  FW->>HSM: "Request MAC verify with DataId payload and freshness"
  HSM-->>FW: "Authenticator verdict"
  alt "Verification fails"
    FW->>FW: "Increment verify attempt counter and drop at threshold"
    FW->>IDS: "Emit SecOC failure SEv"
  else "Verification passes"
    FW->>FW: "Evaluate ordered ACL stateful table DPI and token bucket"
    FW->>NET: "Allow to upper layer or silently drop"
  end
  FW->>IDS: "Firewall SEv with rule ID and vehicle state"
  IDS->>FW: "Activate pre-defined restrictive rule"
  FW->>LOG: "Forward policy violation counters"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Enforcing allowlist" as ALLOW
  state "Enforcing restrictive rules" as RESTRICT
  state "Rate limiting active" as LIMIT
  state "Degraded deny by default" as DEG
  [*] --> ALLOW
  ALLOW --> RESTRICT: "High severity IDS rule activation"
  ALLOW --> LIMIT: "Token bucket exhaustion"
  LIMIT --> ALLOW: "Bucket refilled"
  RESTRICT --> ALLOW: "Quarantine lifted and rules verified"
  RESTRICT --> DEG: "Signed manifest CRC failure"
  ALLOW --> DEG: "Ruleset CRC failure or HSM unavailable"
  DEG --> ALLOW: "Last known good signed ruleset restored"
  DEG --> DEG: "Unmatched external traffic blocked"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `EthFrame_IF`, `SecuredIPDU_IF`, `RuleManifest_IF`, `HSM_Crypto_IF`, `VehicleState_IF`, `RuleActivation_IF`. Outputs: `AllowDrop_IF`, `SecOCVerifyResult_IF`, `MACsecViolation_IF`, `SEv_IF`. |
| Scheduling | Packet-triggered on ingress with bounded per-frame budget *(illustrative: 100 us p99)*; manifest load deferred to 100 ms background task; no dynamic allocation on packet path. |
| Calibration | Ordered ACL table, default action block for external zones, token-bucket burst/refill, TCP parallel-session and timeout checks, SecOC `SecOCAuthenticationVerifyAttempts` threshold and MACsec replay window *(all illustrative/assumption pending TARA and switch silicon)*. |
| Failure modes | Ruleset CRC fault, HSM timeout, MACsec PN wrap, SecOC freshness desync, ACL table overflow, state-table exhaustion, DPI parser malformed packet. |
| DTC / UDS | Symbolic `SY_SEC_FW_RULECRC`, `SY_SEC_SECOC_FLOOD`, `SY_SEC_MACSEC_REPLAY` *(illustrative)* via `ECU-SY-DEM` and UDS `0x19`; rule activation status read-only in secured session; runtime rule toggle via pre-defined API only, no new rules over UDS. |
| SWE.3 / SWE.4 guards | Static const ACL array, first-match-wins loop with compile-time upper bound, dual-inverted default-block flag, saturating token counter, atomic manifest CRC check before swap, Dem report on fallback. |
