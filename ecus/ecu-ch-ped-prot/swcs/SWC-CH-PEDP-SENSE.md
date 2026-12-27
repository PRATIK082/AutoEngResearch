# SWC-CH-PEDP-SENSE

**Parent ECU:** `ECU-CH-PED-PROT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped-prot.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped-prot.md).

### 5.1 `SWC-CH-PEDP-SENSE` — Impact and Hinge Sensing

**Architecture & responsibility.** `R_SensorAcq` reads bumper impact accelerometers/pressure tubes and hood hinge/lift sensors over PSI5 two-wire satellite links or isolated analogue channels; `R_PedConf` correlates impact location, rise time, velocity-change proxy and hood state to produce `CH_PEDP_ImpactConf`; `R_NonPedReject` suppresses curb, pothole and post impacts and writes SOTIF triggering-condition metadata [R5].

```mermaid
flowchart TD
  A["Bumper impact sensors PSI5 or analogue"] --> B["R_SensorAcq plausibility"]
  C["Hood hinge and lift sensors"] --> B
  B --> D["R_PedConf multi-sensor correlation"]
  E["Variant impact calibration DIDs"] --> D
  D --> F{"Pedestrian impact confidence above threshold"}
  F -- "Yes" --> G["CH_PEDP_ImpactConf to PART E2E P05 SecOC"]
  F -- "No" --> H["R_NonPedReject and SOTIF triggering log"]
  B --> I{"Sensor dropout or CRC error"}
  I -- "Yes" --> J["Degraded confidence and Dem B0003 illustrative"]
```

**Decision flowchart (impact acceptance and reject).**

```mermaid
flowchart TD
  S["2 ms sensing cycle"] --> A{"Sensor CRC and range OK"}
  A -- "No" --> Z["Degraded or inhibited confidence and B0003"]
  A -- "Yes" --> B{"PART FFI_OK and variant hood enabled"}
  B -- "No" --> Z
  B -- "Yes" --> C{"Impact signature matches pedestrian window"}
  C -- "No" --> D["Reject and log non-pedestrian trigger"]
  C -- "Yes" --> E{"Hood currently unlatched"}
  E -- "Yes" --> D
  E -- "No" --> F["Publish CH_PEDP_ImpactConf to ACU"]
```

**Sequence diagram (impact confidence to ACU).**

```mermaid
sequenceDiagram
  participant SEN as Bumper and hood sensors
  participant SNS as SWC-CH-PEDP-SENSE
  participant PRT as SWC-CH-PEDP-PART
  participant ACU as SWC-CH-PEDP-PYRO in ACU
  participant EDR as ECU-SY-EDR
  SEN->>SNS: Impact pulse and hood latch state
  Note over SEN,SNS: Inject curb-strike high g pulse
  SNS->>SNS: R_NonPedReject multi-sensor correlation
  SNS--xPRT: No pedestrian confidence and SOTIF log
  Note over SEN,SNS: Inject pedestrian impact signature
  SNS->>PRT: CH_PEDP_ImpactConf above threshold
  PRT->>ACU: E2E P05 plus SecOC confidence PDU
  ACU->>ACU: Dual-uC AND gate and safing check
  ACU->>EDR: Hood deployment time 0 to 250 ms
```

**Interface / calibration / failure modes.** IN: bumper accel/pressure, hood hinge/lift, variant DID; OUT: `CH_PEDP_ImpactConf`, sensor health. Calibration: `PedImpactWindow`, `NonPedRejectDebounceMs` *(illustrative)*, `PedConfThreshold` *(assumption)*. Failure: sensor dropout/CRC → `B0003` *(illustrative)* and inhibited confidence; FFI loss → `B0004` *(illustrative)* and AVAS mute.
