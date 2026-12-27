# SWC-EN-PYRO-SQUIB

**Parent ECU:** `ECU-EN-PYRO`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pyro.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pyro.md).

### 6.3 `SWC-EN-PYRO-SQUIB` — Squib Loop Diagnostics, Capacitor Supervision and Firing Drive

**Responsibility:** manages the autarkic firing capacitor charge/ESR diagnostic, periodic pyrofuse loop resistance supervision, guarded high-current firing pulse release only after the discrete AND gate closes, loop-open confirmation and permanent post-fire lockout. AUTOSAR CP ASIL-D OS-Application *(illustrative)*. **Interface contract:** `Spi` to squib driver ASIC, dedicated ADC channels for loop current/voltage and capacitor voltage/ESR, `FireGate_Closed`, `PyroLoopFault`, `PyroFired`, Dem freeze-frame reporting.

```mermaid
flowchart TD
    START["Sample loop resistance and capacitor voltage"] --> CAPOK{"Capacitor charge and ESR OK"}
    CAPOK -->|"no"| INHIBIT["Inhibit firing loop and Dem freeze frame"]
    CAPOK -->|"yes"| RESOK{"Loop resistance within calibrated window"}
    RESOK -->|"no"| INHIBIT
    RESOK -->|"yes"| LOCK{"Post fire lockout already latched"}
    LOCK -->|"yes"| DENY["Deny all firing and diagnostic routines"]
    LOCK -->|"no"| GATE{"Discrete AND gate closed"}
    GATE -->|"no"| WAIT["Stay armed with firing output disabled"]
    GATE -->|"yes"| PULSE["Release capacitor pulse through safing FETs"]
    PULSE --> OPEN{"Loop open confirmed after pulse"}
    OPEN -->|"yes"| LATCHFIRE["Latch PyroFired and permanent lockout"]
    OPEN -->|"no"| INHIBIT
```
