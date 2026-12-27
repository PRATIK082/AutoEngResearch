# SWC-CH-CRASH-CLASS

**Parent ECU:** `ECU-CH-CRASH`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-crash.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-crash.md).

### 5.2 `SWC-CH-CRASH-CLASS` — Main-µC Crash Discrimination

**Architecture & responsibility.** `R_PulseFilter` integrates internal accelerometer and validated satellite pulses; `R_Discriminate` compares severity/duration/velocity-change features against signed calibration curves; `R_ZoneSelect` maps the classification to frontal, side, rollover and belt-tensioner channels. Non-crash high-g events (potholes, curb strikes) are rejected via multi-sensor correlation and triggering-condition logging (SOTIF) [R5].

```mermaid
flowchart TD
  A["Internal accelerometers and PSI5 pulses"] --> B["R_PulseFilter integration and feature extraction"]
  C["Crash discriminator calibration DIDs"] --> D["R_Discriminate severity and velocity change"]
  B --> D
  D --> E{"Deployable crash confirmed"}
  E -- "No" --> F["No firing and SOTIF triggering-condition log"]
  E -- "Yes" --> G["R_ZoneSelect front side rollover tensioner"]
  G --> H["Deployment verdict to SAFING and EDR"]
```

**State machine (crash discrimination).**

```mermaid
stateDiagram-v2
  state "ARMED" as ARMED
  state "PRE_CRASH_MONITOR" as PRE_CRASH_MONITOR
  state "CRASH_CONFIRMING" as CRASH_CONFIRMING
  state "DEPLOY_VERDICT" as DEPLOY_VERDICT
  state "NO_DEPLOY_LOG" as NO_DEPLOY_LOG
  state "POST_CRASH" as POST_CRASH
  state "SERVICE_LOCKOUT" as SERVICE_LOCKOUT
  [*] --> ARMED
  ARMED --> PRE_CRASH_MONITOR: Self test and capacitor charge pass
  PRE_CRASH_MONITOR --> CRASH_CONFIRMING: Threshold crossed within 10 to 15 ms illustrative
  CRASH_CONFIRMING --> DEPLOY_VERDICT: Multi-sensor severity confirmed
  CRASH_CONFIRMING --> NO_DEPLOY_LOG: Non-crash high g rejected
  DEPLOY_VERDICT --> POST_CRASH: AND gate fired and EDR written
  NO_DEPLOY_LOG --> PRE_CRASH_MONITOR: Triggering condition stored
  POST_CRASH --> SERVICE_LOCKOUT: HV isolation brake hold and pyro lockout
  SERVICE_LOCKOUT --> ARMED: Authenticated service reset and diagnostics clear
```

**Failure modes / DTC / UDS:** discriminator calibration CRC fail → inhibit firing and `B0001` *(illustrative)*; internal accel stuck → `B0004` *(illustrative)* and `0x19 0x02`; non-crash false-trigger condition → SOTIF log + `0x22` DID.
