# SWC-CH-PEDP-AVAS

**Parent ECU:** `ECU-CH-PED-PROT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped-prot.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped-prot.md).

### 5.3 `SWC-CH-PEDP-AVAS` — Acoustic Alert in QM–ASIL A Domain

**Architecture & responsibility.** `R_SpeedProfile` synthesizes a speed-dependent acoustic signature for low-speed electric operation under UN R10 and local sound regulations [R4]; `R_AmpMon` monitors speaker impedance, amplifier current and thermal state; `R_SafeMute` drives a hardware mute path asserted by `SWC-CH-PEDP-PART` on partition, supply or safety-lockout faults, ensuring a failsilent acoustic state without affecting ACU pyro loops.

```mermaid
flowchart TD
  A["Vehicle speed and drive-ready state"] --> B["R_SpeedProfile acoustic synthesis"]
  C["Market AVAS calibration DID"] --> B
  B --> D{"PART permits acoustic output"}
  D -- "No" --> E["R_SafeMute hardware mute"]
  D -- "Yes" --> F["R_AmpMon impedance and thermal check"]
  F -- "Fault" --> E
  F -- "OK" --> G["AVAS amplifier and speaker"]
  E --> H["CH_PEDP_AVAS_State to cluster"]
  G --> H
```

**Failure modes / DTC / UDS:** amplifier short/open or over-temperature → safe mute and `B0020` *(illustrative)*; partition FFI violation → hardware mute, `B0004` *(illustrative)*; AVAS calibration CRC mismatch → default market profile and `C1A07` *(illustrative)*.
