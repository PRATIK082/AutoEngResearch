# SWC-ZC-PWR-EFUSE

**Parent ECU:** `ECU-ZC-REF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-zc-ref.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-zc-ref.md).

### 4.2 `SWC-ZC-PWR-EFUSE` — Zonal eFuse, Wake Attribution & Load Shedding

**Role:** Migrates legacy `SWC-ZC-POWER` onto shared `ZCU-FL` hardware: eFuse/load-switch control with soft-start, current/voltage/temperature read-back, wake-source attribution, power-mode sequencing and load shedding. It never writes directly to the `ZCU-FL` ASIL-D safety-state storage. **Safety/security:** ASIL-B(D) supporting `ZCU-FL` safety island *(decomposition requires independent safety element and DFA)*.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Supply | KL30, wake line, PMIC/SBC status, eFuse ADC read-back | Channel enable/disable, soft-start slew, trip latch | Dual-inverted enable word with read-back |
| Network | Power-mode request from `HPC-CENTRAL`/`BswM`, `eFuseStatus` consumer | `eFuseStatus`, wake attribution, power-mode ack | E2E-protected PDU via COM/PduR |
| Safety boundary | Overcurrent, overtemperature, undervoltage | Shed comfort groups, preserve island supply | Trip within 10 ms *(illustrative)*; `Dem` event |

**Scheduling:** `Runnable_Pwr_Seq` 10 ms *(illustrative)*, `Runnable_Efuse_Monitor` 5 ms *(illustrative)*, wake interrupt path <= 1 ms *(illustrative)*; bounded state machine, no dynamic memory. **Calibration:** per-channel current limits, soft-start slope, trip debounce, shed priority list, sleep delay.

```mermaid
flowchart TD
  subgraph HW["Shared ZCU-FL power hardware"]
    KL["KL30 and wake line"]
    EF["eFuse array and high-side switches"]
    ADC["Current voltage and temperature read-back"]
    ISO["ZCU-FL ASIL-D safety island supply"]
  end
  subgraph CORE["SWC-ZC-PWR-EFUSE"]
    WAKE["Wake-source attribution"]
    SEQ["Soft-start sequencing and power modes"]
    TRIP["Overcurrent and thermal trip detection"]
    SHED["Priority-based load shedding"]
    DUAL["Dual-inverted enable word and read-back"]
  end
  KL --> WAKE
  WAKE --> SEQ
  SEQ --> DUAL
  DUAL --> EF
  EF --> ADC
  ADC --> TRIP
  TRIP --> SHED
  SHED --> SEQ
  ADC -->|"Island rail out of range"| ISO
```

```mermaid
flowchart TD
  START["Wake or power-mode request"]
  VIN{"Supply and variant hash valid"}
  WAKE{"Wake source authenticated"}
  CUR{"Channel current below trip limit"}
  TMP{"Temperature within limit"}
  EN["Dual-inverted enable with read-back and soft-start"]
  SAFE["Trip channel shed comfort loads preserve island supply"]
  START --> VIN
  VIN -->|"No"| SAFE
  VIN -->|"Yes"| WAKE
  WAKE -->|"No"| SAFE
  WAKE -->|"Yes"| CUR
  CUR -->|"No"| SAFE
  CUR -->|"Yes"| TMP
  TMP -->|"No"| SAFE
  TMP -->|"Yes"| EN
```

```mermaid
sequenceDiagram
  participant W as "Authenticated wake source"
  participant P as "SWC-ZC-PWR-EFUSE"
  participant E as "eFuse array"
  participant I as "ZCU-FL safety island"
  W->>P: "Wake attribution and requested power mode"
  P->>P: "Verify variant hash and supply range"
  P->>E: "Dual-inverted enable and soft-start group 1"
  E-->>P: "Current voltage and temperature read-back"
  P->>I: "Report rails stable via supervision port only"
  Note over P,I: "Fault injection: overcurrent trip"
  E-->>P: "Channel current above trip limit"
  P->>E: "Latch trip and disable comfort group"
  P->>I: "Preserve independent island supply"
  P->>P: "Emit own Dem eFuse trip DFC"
```

**MISRA C:2025 / CERT C-oriented SWE.4 snippet (dual-inverted eFuse enable):**

```c
/* SWE4-ZC-001: dual-inverted eFuse enable with fail-safe branch */
#include <stdint.h>
#include <stdbool.h>

#define ZC_EFUSE_ENABLE_OK   0xA5U
#define ZC_EFUSE_ENABLE_INV  0x5AU
#define ZC_EFUSE_TRIP_MASK   0x01U

typedef struct {
    uint8_t  enable_word;
    uint8_t  inverted_word;
    uint32_t trip_flags;
    uint16_t current_ma;
    bool     island_supply_ok;
} ZcEfuseState;

bool ZcEfuse_AssertChannel(ZcEfuseState *const st, const uint32_t channel_mask)
{
    bool granted = false;

    if ((st == NULL) || (st->island_supply_ok == false) ||
        ((st->trip_flags & ZC_EFUSE_TRIP_MASK) != 0U)) {
        granted = false; /* fail-safe: never assert on trip or island fault */
    } else {
        st->enable_word = ZC_EFUSE_ENABLE_OK;
        st->inverted_word = ZC_EFUSE_ENABLE_INV;
        if ((st->enable_word == (uint8_t)(~st->inverted_word)) &&
            (st->current_ma < 10000U)) { /* 10000 mA illustrative limit */
            granted = true;
        } else {
            st->enable_word = 0U;
            st->inverted_word = 0U;
            granted = false;
        }
    }
    (void)channel_mask;
    return granted;
}
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| eFuse overcurrent / short circuit | ADC read-back vs calibrated limit | Latch trip, shed comfort group, preserve island rail | `ZC_EFUSE_TRIP` via own `Dem` |
| Dual-inverted enable mismatch | Read-back complement check | Force disable, fail-no-enable | `ZC_EFUSE_GATE_FAULT` |
| Undervoltage or cold-crank dip | Supply monitor | Shed non-safety loads, hold island supply | `ZC_PWR_UNDERVOLT` |

`**Implements**:` `SWE1-ZC-001`, `REQ-ZC-FR-003`, `REQ-ZC-SF-001`. **Status**: Approved.
