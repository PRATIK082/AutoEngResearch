# SWC-IL-WELCOME

**Parent ECU:** `ECU-BD-IL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-il.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-il.md).

### 5.2 `SWC-IL-WELCOME` — Authenticated Welcome and Scene Choreography

**Responsibility.** Sequence welcome/goodbye lighting and zone-addressed RGB scenes from authenticated unlock or approach events, respecting UN R48 exterior-courtesy constraints where exterior courtesy lamps are included and cancelling on drive-off or low battery *(trace: `REQ-BODY-EXT-039`, `REQ-BODY-INT-005`)*.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  EV1["Authenticated unlock or approach from BCM"] --> AUTH["SecOC and freshness status"]
  EV2["HPC-CENTRAL theme and drive-mode scene"] --> VAL["Scene plausibility and glare guard"]
  AUTH --> ARB["Choreography arbiter"]
  VAL --> ARB
  PWR["PowerModeState and VehicleSpeed"] --> ARB
  NVM["Scene profile and variant map"] --> ARB
  ARB --> SEQ["Timed scene sequencer"]
  SEQ --> DIM["To SWC-IL-DIM for hardwired courtesy"]
  SEQ --> LIN["To LIN RGB commander frames"]
  ARB --> CANCEL["Cancel on lock, speed, timeout or shed"]
  CANCEL --> DIM
  CANCEL --> LIN
```

Traces: `REQ-IL-FN-002`, `REQ-IL-SF-001`, `REQ-BODY-INT-005`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["Welcome event received"] --> AUTH["SecOC MAC and freshness valid"]
  AUTH -->|"No"| REJECT["Ignore event, log security event, no lamp change"]
  AUTH -->|"Yes"| STAND["Power mode OFF and standstill below 5 km/h"]
  STAND -->|"No"| REJECT
  STAND -->|"Yes"| BATT["Battery and shed permission OK"]
  BATT -->|"No"| SAFE["Cancel scene, fade to safe low or OFF"]
  BATT -->|"Yes"| SCENE["Scene CRC and glare limit valid"]
  SCENE -->|"No"| SAFE
  SCENE -->|"Yes"| PLAY["Emit timed fade steps to DIM and LIN zones"]
  PLAY --> ABORT["Lock, door, speed or timeout detected"]
  ABORT -->|"Yes"| SAFE
  ABORT -->|"No"| END["Complete scene and release requests"]
```

Traces: `REQ-IL-FN-002`, `REQ-IL-SE-001`, `REQ-BODY-EXT-039`; glare limit *(assumption)*.

#### 5.2.3 Interaction sequence (welcome scene cancellation)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "HPC-CENTRAL" as HPC
  participant "SWC-IL-WELCOME" as WEL
  participant "SWC-IL-DIM" as DIM
  participant "LIN RGB Node" as RGB
  BCM->>WEL: "Authenticated unlock with SecOC freshness"
  HPC->>WEL: "RgbTheme scene profile with sequence counter"
  WEL->>DIM: "Courtesy fade-in request"
  WEL->>RGB: "Zone 1 to 3 RGB intensity and fade frame"
  BCM->>WEL: "VehicleSpeed above 5 km/h and lock state"
  WEL->>DIM: "Cancel welcome and fade out from current duty"
  WEL->>RGB: "Safe low scene then go-to-sleep eligible"
```

Traces: `REQ-BODY-INT-005`, `REQ-BODY-EXT-039`, `REQ-IL-IF-003`.

#### 5.2.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WelcomeEvent`, `LockState`, `VehicleSpeed`, `PowerModeState`, `RgbTheme`, `ShedCommand`, NVM scene profiles, SecOC/E2E status. |
| **Outputs** | `WelcomeScene`, `RgbZoneCmd` (LIN frames), `FadeCancel`, scene status to `SWC-IL-DIAG`. |
| **Scheduling** | 20 ms cyclic scene sequencer with deterministic step table *(illustrative)*; immediate cancel path on lock or drive-off. |
| **Calibration** | Welcome duration up to 30 s *(illustrative, aligned with `REQ-BODY-EXT-039`)*, no-flash smooth fade rule [Ref 1], RGB zone map and glare ceiling *(assumption)*, battery inhibit threshold *(illustrative)*. |
| **Failure modes / DTC / UDS** | Scene profile CRC fault `B2219-05` *(illustrative)*; unauthenticated welcome request `U0100` *(illustrative)*; LIN node missing `B2219-06` *(illustrative)*; `0x19`, `0x22` scene DID, `0x31` scene self-test [Ref 2]. |

---
