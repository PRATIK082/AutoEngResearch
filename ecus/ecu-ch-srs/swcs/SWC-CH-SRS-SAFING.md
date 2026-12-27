# SWC-CH-SRS-SAFING

**Parent ECU:** `ECU-CH-SRS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-srs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-srs.md).

### 6.3 `SWC-CH-SRS-SAFING` — Independent Safety Microcontroller AND Gate

**Purpose:** run on the independent safety microcontroller, evaluate the hardware safing sensor and fire decision B, cross-check `CRASH` fire decision A and dual-inverted enable storage, and release an AND-gated fire enable only when both controllers and the safing sensor agree.

```mermaid
flowchart LR
  SAF["Independent safing sensor"] --> AND["Dual MCU AND gate"]
  DEC_A["Fire decision A main MCU"] --> AND
  DEC_B["Fire decision B safety MCU"] --> AND
  INV["Dual inverted fire enable storage"] --> AND
  WDG["Cross MCU watchdog and lockstep"] --> AND
  AND --> PASS["Guarded fire enable to SQUIB"]
  AND -->|"Any gate fail"| DENY["No fire and loop disable"]
```

```mermaid
flowchart TD
  TOP["2 ms safety MCU runnable"] --> SAF{"Safing sensor confirmed"}
  SAF -->|"NO"| DENY["Clear fire_enable and fire_enable_inv"]
  SAF -->|"YES"| AGREE{"Decision A equals decision B"}
  AGREE -->|"NO"| DENY
  AGREE -->|"YES"| INV{"Dual inverted words valid"}
  INV -->|"NO"| DENY
  INV -->|"YES"| WDG{"Watchdog and supply OK"}
  WDG -->|"NO"| DENY
  WDG -->|"YES"| PASS["Write 0xA55A and 0x5AA5 and release safing FET gate"]
  DENY --> WARN["Dem event and airbag warning lamp"]
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | Safing sensor, `CH_SRS_FireDec_A`, `CH_SRS_FireDec_B`, `WdgM_Mode`, supply status | bool, enum | Independent hardware channel + cross-µC protocol | 2 ms *(illustrative)* |
| Out | `CH_SRS_FireEnable`, `CH_SRS_FireEnableInv`, `CH_SRS_FireGateOk` | 0xA55A / 0x5AA5, bool | Dual-inverted storage + hardware safing FET | 2 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Safing` 2 ms on safety µC *(illustrative)*, WCET 0.6 ms *(illustrative)*; safing threshold and debounce *(OEM confidential)*; no external bus message may assert `CH_SRS_FireEnable`.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Safing sensor fault or dual-µC disagreement | Cross-µC comparator and safing diagnostics | Block all firing loops, red airbag warning | `B0050`, `B1342` |
| Single-bit upset in enable word | Dual-inverted pattern and hardware safing FET | Clear both words, no firing, Dem event | `B1342`, `UTP-SRS-SAFING-001` |
