# SWC-NW-CGW-FW

**Parent ECU:** `ECU-NW-CGW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-cgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-cgw.md).

### 4.3 `SWC-NW-CGW-FW` — Firewall / SecOC Policy Engine

**Role:** Deny-by-default PDU, VLAN, service-ID and logical-address firewall with MACsec/SecOC verification offload, token-bucket rate limiting and IDS mirroring. Interfaces with `ECU-NW-FW` for vehicle-wide policy distribution and with `SWC-NW-CGW-FW`'s local PFE2 stateful inspection and LLCE2/HSE crypto offload. **Safety/security:** ASIL-B / SEC, ISO/SAE 21434 TARA, UN R155 CSMS critical-element treatment.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | CAN FD/LIN L-SDUs, Ethernet frames, SOME/IP-SD offers, DoIP activation | Allow / deny / rate-limit verdict | VLAN PCP/VID, CAN ID, SOME/IP service/instance/event ID, MACsec SecTAG, SecOC MAC + freshness |
| Crypto | HSE_H / LLCE2 MAC and CMAC offload status | Verified PDU flag, freshness counter | SecOC SOME/IP and SecOC SignalBased use cases (`UC_001`, `UC_002`) |
| Policy | Signed rule table + variant policy set | CRC-checked active ACL table | Dual-inverted policy CRC; last-known-good fallback |
| Audit | Deny events, policer drops, replay attempts | IDS mirror records, security-event log | No target-ECU DTC fabricated |

**Scheduling:** `Runnable_FW_RuleCheck` event-driven per PFE/LLCE classification interrupt; `Runnable_FW_TokenRefill` 1 ms *(illustrative)*; `Runnable_FW_PolicyCrc` 100 ms *(illustrative)*. Safety allowlist runs on lockstep M7, WCET <= 0.6 ms per burst *(illustrative)*, CPU <= 15 % *(illustrative)*.

**Calibration / configuration:** Token bucket rate 100 frames/s, burst 20 *(illustrative)*; DoIP activation rate limit 5 attempts/10 s *(illustrative)*; MACsec cipher suite profile *(assumption)*; SecOC freshness window 3 *(illustrative)*; deny-by-default with hard-coded G1/G4 safety allowlist that cannot be disabled by OTA policy.

```mermaid
flowchart TD
  subgraph TRAFFIC["Ingress traffic"]
    CAN["CAN FD and LIN frames LLCE2"]
    ETH["Ethernet frames PFE2"]
    SD["SOME-IP-SD offers"]
    DOIP["DoIP activation and UDS"]
  end
  subgraph ENGINE["SWC-NW-CGW-FW"]
    ACL["VLAN CAN ID service ID logical-address ACL"]
    CRYPTO["MACsec and SecOC verify via HSE and LLCE2"]
    TB["Token bucket and burst limiter"]
    SAFEAL["Immutable G1 G4 safety allowlist"]
    LOG["Security-event log and IDS mirror"]
  end
  subgraph RESULT["Verdict"]
    PASS["Verified traffic to S2S or DoIP router"]
    DENY["Drop and log fail-closed"]
  end
  CAN --> CRYPTO
  ETH --> CRYPTO
  SD --> ACL
  DOIP --> ACL
  CRYPTO --> ACL
  ACL --> TB
  TB --> SAFEAL
  SAFEAL -->|"Allowed"| PASS
  SAFEAL -->|"Denied or over budget"| DENY
  ACL -->|"Policy mismatch"| LOG
  TB -->|"Flood"| LOG
  LOG --> DENY
```

```mermaid
flowchart TD
  START["Frame or service offer received"]
  POL{"Active policy table CRC valid"}
  CRYPT{"MACsec or SecOC authentication valid"}
  ALLOW{"Identifier and VLAN in allowlist"}
  SAFE{"Matches immutable safety allowlist"}
  TOKEN{"Token bucket within rate and burst"}
  PASS["Forward with authenticated flag"]
  DROP["Deny by default increment counter and log IDS"]
  START --> POL
  POL -->|"No"| SAFE
  POL -->|"Yes"| CRYPT
  CRYPT -->|"No"| DROP
  CRYPT -->|"Yes"| ALLOW
  ALLOW -->|"Yes"| TOKEN
  ALLOW -->|"No"| SAFE
  SAFE -->|"Yes"| TOKEN
  SAFE -->|"No"| DROP
  TOKEN -->|"Yes"| PASS
  TOKEN -->|"No"| DROP
```

```mermaid
sequenceDiagram
  participant T as "Unauthenticated tester or attacker"
  participant PFE as "PFE2 classifier"
  participant FW as "SWC-NW-CGW-FW"
  participant HSE as "HSE and LLCE2 crypto"
  participant IDS as "IDS mirror"
  participant DEM as "Dem"
  T->>PFE: "SOME-IP-SD OfferService on unauthorised VLAN"
  PFE->>FW: "Classification metadata service ID and VID"
  FW->>FW: "ACL lookup deny-by-default"
  FW->>IDS: "Security event SD_OFFER_DENIED"
  FW->>PFE: "Discard frame no host CPU forwarding"
  Note over T,DEM: "Fault injection: replayed SecOC PDU with stale freshness"
  T->>PFE: "CAN FD PDU with replayed SecOC MAC"
  PFE->>HSE: "MAC and freshness verification request"
  HSE-->>FW: "Freshness window violation"
  FW->>PFE: "Deny PDU"
  FW->>IDS: "Security event SECOC_REPLAY"
  FW->>DEM: "Dem_ReportErrorStatus CGW_SECOC_AUTH_FAIL"
```

```mermaid
stateDiagram-v2
  [*] --> POLICY_LOAD
  POLICY_LOAD --> ENFORCING: "Signed policy CRC OK and safety allowlist locked"
  POLICY_LOAD --> LKG_ENFORCING: "Policy CRC mismatch load last-known-good"
  LKG_ENFORCING --> ENFORCING: "Signed policy updated"
  ENFORCING --> RATE_LIMITED: "Token bucket exhausted"
  RATE_LIMITED --> ENFORCING: "Tokens refilled"
  ENFORCING --> SECURITY_ALERT: "MACsec or SecOC failure or replay"
  SECURITY_ALERT --> ENFORCING: "Event logged and stream dropped"
  ENFORCING --> FAIL_CLOSED: "Rule engine health fault"
  FAIL_CLOSED --> ENFORCING: "Lockstep restart and policy resync"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Policy rule CRC mismatch | Policy CRC task | Load last-known-good; keep immutable safety allowlist active | `CGW_POLICY_CRC`; security-event log |
| MACsec / SecOC authentication failure or replay | HSE/LLCE2 crypto status | Drop frame, rate-limit source, IDS mirror | `CGW_SECOC_AUTH_FAIL`, `CGW_MACSEC_AUTH_FAIL` |
| SOME/IP-SD offer flood | Token bucket | Deny new offers, preserve existing authorised subscriptions | `CGW_SD_FLOOD`, security-event log |
| Rule-engine health fault / lockstep mismatch | Hardware lockstep + SWT | Fail-closed except immutable safety allowlist; reset | `CGW_FW_HEALTH` |
| Diagnostic data access to policy table | `0x22` DID + `0x29` Authentication | Read-only unless authenticated in extended session | `0x29` authentication failure counter |

---
