# SWC-BD-KICK-AUTH-GATE

**Parent ECU:** `ECU-BD-KICK`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-kick.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-kick.md).

### 5.2 `SWC-BD-KICK-AUTH-GATE` — Proximity, Relay Resistance and Authorisation Gate

**Responsibility.** Decide whether a classified gesture may become a `TailgateOpenReq`, enforcing UWB distance bounding, STS/CIR plausibility, SecOC freshness and dual-inverted `KickAuth` storage. Interface: `KickGesture`, `KeyAuthSta`, `SecOC_RxStatus`, `E2E_RxStatus` → `KickAuthSta`, `AuthDenialReason`, `SecurityEvent` [Ref 6, Ref 8, Ref 9].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  GEST["KickGesture and GestureQuality"] --> ARB["Authorisation arbiter"]
  RNG["KeyAuthSta UWB range STS and CIR status"] --> BOUND["Distance-bound and attack detector"]
  SEC["SecOC MAC and freshness status"] --> BOUND
  E2E["RTE E2EXf status"] --> BOUND
  MCODE["Market and variant coding"] --> ARB
  BOUND -->|"Range OK and no attack"| ARB
  BOUND -->|"Relay or ghost peak suspected"| DENY["Dual-inverted KickAuth denied"]
  ARB -->|"All gates OK"| GRANT["Dual-inverted KickAuth granted"]
  GRANT --> WAKE["SWC-BD-WAKE"]
  DENY --> WAKE
  DENY --> LOG["Dem and ECU-SY-SEC event"]
```

Traces: `REQ-KICK-SE-001`, `REQ-KICK-SE-002`, `REQ-KICK-SF-002`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms auth runnable"] --> GEST["KickGesture valid and quality above floor"]
  GEST -->|"No"| DENY["KickAuth denied, no command"]
  GEST -->|"Yes"| RANGE["UWB range inside rear zone and fresh"]
  RANGE -->|"No or timeout"| DENY
  RANGE -->|"Yes"| STS["STS integrity and CIR plausibility OK"]
  STS -->|"No, relay or ghost peak"| SECLOG["Deny, latch security DTC, report ECU-SY-SEC"]
  STS -->|"Yes"| MAC["SecOC MAC freshness and E2E CRC OK"]
  MAC -->|"No"| SECLOG
  MAC -->|"Yes"| VETO["Vehicle stationary and not already opening"]
  VETO -->|"No"| DENY
  VETO -->|"Yes"| GRANT["Set dual-inverted KickAuth granted and emit KickAuthSta"]
```

Traces: `REQ-KICK-FN-002`, `REQ-KICK-SE-001`, `REQ-KICK-SF-003`; rear zone threshold *(illustrative)*, normative status is distance bounding regardless of threshold value [Ref 6, Ref 7].

#### 5.2.3 Interaction sequence (UWB attack rejection)

```mermaid
sequenceDiagram
  participant "Relay Attacker and Far Key" as ATK
  participant "ECU-BD-PEPS" as PEPS
  participant "SWC-BD-KICK-AUTH-GATE" as AUTH
  participant "SWC-BD-WAKE" as WAKE
  participant "Dem and ECU-SY-SEC" as DEM
  ATK->>PEPS: "Relayed LF and UWB frames with valid rolling code"
  PEPS->>AUTH: "KeyAuthSta range outside rear zone, STS or CIR anomaly"
  AUTH->>AUTH: "Compare CIR peak shape and freshness counter"
  AUTH->>WAKE: "KickAuth denied, dual-inverted word not asserted"
  AUTH->>DEM: "Security event with range and anomaly flags"
  WAKE-->>AUTH: "No TailgateOpenReq issued"
```

Traces: `REQ-KICK-SE-001`, `REQ-KICK-FN-002`; attack model from [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 and G-06.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "AUTH_IDLE" as AUTH_IDLE
  state "EVALUATING" as EVALUATING
  state "GRANT_WINDOW" as GRANT_WINDOW
  state "DENIED_COOLDOWN" as DENIED_COOLDOWN
  state "SECURITY_LATCH" as SECURITY_LATCH
  [*] --> AUTH_IDLE
  AUTH_IDLE --> EVALUATING: "KickGesture valid"
  EVALUATING --> GRANT_WINDOW: "UWB bound STS CIR MAC E2E and state OK"
  EVALUATING --> DENIED_COOLDOWN: "Range or state veto"
  EVALUATING --> SECURITY_LATCH: "Relay ghost peak or SecOC replay"
  GRANT_WINDOW --> AUTH_IDLE: "Grant window elapsed or command acknowledged"
  DENIED_COOLDOWN --> AUTH_IDLE: "Cooldown elapsed"
  SECURITY_LATCH --> AUTH_IDLE: "Diagnostic clear and key re-provisioning"
```

Traces: `REQ-KICK-SE-001`, `REQ-KICK-SE-002`; cooldown *(illustrative)*.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `KickGesture`, `GestureQuality`, `KeyAuthSta` (range cm, STS/CIR status, rolling counter), `SecOC_RxStatus`, `E2E_RxStatus`, `VehicleState`. |
| **Outputs** | `KickAuthSta`, `AuthDenialReason`, dual-inverted `KickAuth` word, `SecurityEvent`, `Dem` events. |
| **Scheduling** | 10 ms cyclic runnable in QM partition with security P1 mechanisms; HSM-backed MAC verification at PduR/CSM [Ref 8, Ref 9]. |
| **Calibration** | Rear UWB proximity zone, grant window, denial cooldown and CIR plausibility margins *(illustrative)*; market coding per UN R116 context / OEM TARA *(assumption)* [Ref 6, Ref 7, Ref 20]. |
| **Failure modes / DTC / UDS** | Relay or distance-reduction attempt `B2224-41` *(illustrative)*; SecOC replay/MAC mismatch `U0100` or `B2224-42` *(illustrative)*; UWB range timeout `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, `0x27`/`0x29` gate for key/counter provisioning [Ref 11, Ref 23]. |

---
