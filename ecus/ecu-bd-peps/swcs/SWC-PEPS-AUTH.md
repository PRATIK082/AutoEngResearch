# SWC-PEPS-AUTH

**Parent ECU:** `ECU-BD-PEPS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-peps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-peps.md).

### 6.2 `SWC-PEPS-AUTH` — Authentication & Relay-Attack Defence

**Responsibility.** Verify credential authenticity, freshness and monotonic counters; enforce the distance-bound gate using `SWC-PEPS-RANGING` outputs; manage STS keys and rolling-code anti-rollback in HSM-backed NVM; deny relay, replay and distance-fraud attempts and publish an authorisation token to `SWC-PEPS-IMMO` *[Ref 1, Ref 3, Ref 5, Ref 7]*.

#### 6.2.1 Block architecture (SWE.2)

Diagram 7 traces `SWE2-PEPS-001`, `REQ-PEPS-SE-001`..`004` and `REQ-PEPS-SE-002`.

```mermaid
flowchart LR
  subgraph IN["Ports from RANGING and BSW"]
    ZONE["Zone range confidence and freshness"]
    CHAL["Encrypted challenge and rolling code"]
    PROV["Signed key provisioning from HPC-CENTRAL"]
    FVM["SecOC freshness value from FVM"]
  end
  subgraph MOD["SWC-PEPS-AUTH internal modules"]
    CTX["Credential table and key slot manager"]
    CRYPTO["CSM MAC verify and STS key derivation"]
    MONO["Monotonic counter and anti-rollback check"]
    DB["Distance-bound and consistency gate"]
    POL["Relay policy and security event encoder"]
  end
  subgraph OUT["Outputs"]
    TOKEN["Signed internal auth token and key role"]
    DENY["Denial reason and security event to ECU-SY-SEC"]
    NVM["HSM NVM counter commit"]
  end
  ZONE --> DB
  CHAL --> CRYPTO
  PROV --> CTX
  FVM --> MONO
  CTX --> CRYPTO
  CRYPTO --> MONO
  MONO --> DB
  DB --> POL
  POL --> TOKEN
  POL --> DENY
  MONO --> NVM
```

#### 6.2.2 Decision flowchart (SWE.1 / SWE.3)

Diagram 8 realises `REQ-PEPS-SE-001`, `REQ-PEPS-SE-003` and UN R116 close-proximity and rolling-code provisions *[Ref 3]*.

```mermaid
flowchart TD
  REQ["Access or start authorisation request"] --> K1{"Credential known and not revoked"}
  K1 -->|"No"| FAIL["Deny and emit security event"]
  K1 -->|"Yes"| K2{"CSM MAC challenge response valid"}
  K2 -->|"No"| FAIL
  K2 -->|"Yes"| K3{"Rolling code above stored counter"}
  K3 -->|"No"| ROLL["Rollback suspected: deny lock counter and alert"]
  K3 -->|"Yes"| K4{"STS valid and DS-TWR range within close proximity"}
  K4 -->|"No"| RELAY["Relay or distance fraud suspected: deny and alert"]
  K4 -->|"Yes"| K5{"Multi-anchor and LF zone consistency pass"}
  K5 -->|"No"| RELAY
  K5 -->|"Yes"| K6{"Peer mirror anti-rollback epoch matches"}
  K6 -->|"No"| ROLL
  K6 -->|"Yes"| COMMIT["Commit monotonic counter in HSM NVM"]
  COMMIT --> TOKEN["Issue fresh internal auth token to IMMO"]
  ROLL --> FAIL
  RELAY --> FAIL
```

#### 6.2.3 Interaction sequence: relay-attack rejection (SYS.2 / SWE.2)

Diagram 9 realises `REQ-PEPS-SE-001`, `REQ-PEPS-SE-002`, `REQ-PEPS-SE-004` and `UC-PEPS-04`.

```mermaid
sequenceDiagram
  participant ATK as Relay proxy or legitimate key
  participant RNG as SWC-PEPS-RANGING
  participant AUTH as SWC-PEPS-AUTH
  participant HSM as HSM and NvM
  participant IMMO as SWC-PEPS-IMMO
  participant SEC as ECU-SY-SEC
  ATK->>RNG: Captured UWB and LF frames relayed
  RNG->>AUTH: Range cm exceeds close proximity and STS correlation low
  AUTH->>HSM: Read stored counter and key slot state
  HSM-->>AUTH: Key valid counter and epoch
  AUTH->>AUTH: Evaluate distance-bound gate and rolling code
  alt Relay or replay detected
    AUTH->>IMMO: AuthDenied with reason RELAY_SUSPECT
    AUTH->>SEC: Security event with timestamp and no key material
    IMMO->>IMMO: Keep immobiliser set and suppress access
  else Legitimate close-proximity key
    AUTH->>HSM: Commit incremented monotonic counter
    AUTH->>IMMO: AuthGranted token key role and freshness
  end
```

#### 6.2.4 State machine (SWE.3)

Diagram 10 shows credential lifecycle and relay-lockout states (`REQ-PEPS-SE-003`, `REQ-PEPS-SE-004`).

```mermaid
stateDiagram-v2
  [*] --> LOCKED_KEYS
  LOCKED_KEYS --> PROVISIONING: Signed primary user provisioning
  PROVISIONING --> ACTIVE: HSM key slot committed and peer mirrored
  ACTIVE --> CHALLENGE: Access or start request
  CHALLENGE --> ACTIVE: Valid MAC counter and distance bound
  CHALLENGE --> RELAY_LOCKOUT: Distance bound or STS failure
  CHALLENGE --> ROLLBACK_LOCKOUT: Counter rollback or epoch mismatch
  RELAY_LOCKOUT --> ACTIVE: Cooldown elapsed and clean frames received
  ROLLBACK_LOCKOUT --> LOCKED_KEYS: Incident logged and peer sync required
  ACTIVE --> REVOKED: Signed revocation from policy owner
  REVOKED --> LOCKED_KEYS: Key slot erased and counter retained
```

#### 6.2.5 Inputs, outputs, scheduling and calibration

| Direction | Port / signal | Type and unit | Timing / protection |
|---|---|---|---|
| Input | `ZoneEnum`, `RangeCm[]`, `RangeQuality` | enum, uint16 cm, uint8 | 10 ms; E2E Profile 2 *(illustrative)* |
| Input | `ChallengeResp`, `RollingCode`, `KeySlotId` | byte array, uint32 counter, uint8 | Event-driven; CSM AES/CMAC *(assumption)* |
| Input | `ProvisioningMsg` | signed blob + epoch | Authenticated SOME/IP over MACsec *(illustrative)* |
| Output | `AuthToken`, `KeyRole`, `DenyReason` | struct with MAC + counter, enum, enum | 10 ms to `SWC-PEPS-IMMO` |
| Output | `SecurityEvent` | event ID, timestamp, reason | To `ECU-SY-SEC`; no key material |

**Scheduling.** 10 ms cyclic `Auth_MainFunction` with WCET at most 2 ms *(illustrative)*, plus asynchronous CSM job callbacks with a bounded 20 ms *(illustrative)* completion deadline; HSM NVM commit is double-buffered to avoid tearing during crank dip.

**Calibration.** Close-proximity threshold (< 6 m normative *[Ref 3]*; calibrated operating point 4.5 m *(illustrative)*), interior-zone threshold 1.5 m *(illustrative)*, maximum STS mismatch retries 3 *(illustrative)*, relay lockout cooldown 30 s *(illustrative)*, accepted rolling-code look-ahead window 8 *(illustrative)*, auto-set timer 5 min *(normative maximum [Ref 3, Ref 4])*. All thresholds are authenticated DID data with CRC.

#### 6.2.6 Failure modes and DTC / UDS

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS service |
|---|---|---|---|---|
| Relay amplification / distance fraud | Range exceeds proximity while LF claims close | Deny and security-event log | `B1A10` Relay attack suspected | `0x19`, `0x22` event DID |
| Rolling-code replay or rollback | Counter not greater than stored HSM value | Deny; retain counter; alert peer ZCU | `B1A11` Key counter rollback | `0x19`, `0x29` Authentication |
| Invalid STS / failed MAC | STS correlation or CSM verify failure | Deny after bounded retries | `B1A12` Credential authentication failure | `0x19`, `0x27` / `0x29` |
| Revoked or unsigned digital key | Key slot state `REVOKED` or signature invalid | Deny; erase slot; report incident | `B1A13` Unauthorised key present | `0x19`, `0x2E` gated write |

---
