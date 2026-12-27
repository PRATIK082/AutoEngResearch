# SWC-EN-SOL-DIAG

**Parent ECU:** `ECU-EN-SOLAR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-solar.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-solar.md).

### 5.4 SWC-3: `SWC-EN-SOL-DIAG` — Diagnostics, Security Boundary and OTA Staging

**Responsibility:** Owns Dem event freeze frames, UDS `0x10`/`0x14`/`0x19`/`0x22`/`0x27`/`0x29`/`0x2E`/`0x31`, `0x29` Authentication boundary (distinct from legacy `0x27` SecurityAccess), SecOC freshness monitoring, authenticated config CRC and A/B OTA rollback. Implements `REQ-SOL-DIA-001..002`, `REQ-SOL-SEC-001..002`, `REQ-SOL-CFG-002`, `REQ-SOL-FUN-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph EXT["Diagnostic And Update Boundary"]
        TST["DoIP Tester"]
        HSM["ECU-SY-HSM"]
        BOOT["ECU-SY-BOOT"]
        PWR["ECU-EN-PWR"]
    end
    subgraph SWC["SWC-EN-SOL-DIAG"]
        DCM["Dcm Dispatcher"]
        AUTH["UDS 0x29 Authentication"]
        DEM["Dem And Freeze Frame"]
        CFG["Config CRC And Version"]
        OTA["A B Slot Staging"]
        SEC["SecOC Freshness Monitor"]
        SHED["Shed Policy Adapter"]
    end
    TST --> DCM
    DCM --> AUTH
    AUTH --> HSM
    DCM --> DEM
    DCM --> CFG
    DCM --> OTA
    OTA --> BOOT
    SEC --> DEM
    PWR --> SHED
    SHED --> PROT["SWC-EN-SOL-PROT"]
    CFG --> PROT
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive UDS or shed request"] --> B{"PV strings disconnected and HV contactors open?"}
    B -->|"no"| N["Return NRC 0x22 and inhibit routine"]
    B -->|"yes"| C{"Service requires elevated privilege?"}
    C -->|"no"| D["Allow 0x19 and 0x22 read services"]
    C -->|"yes"| E{"UDS 0x29 Authentication via HSM passed?"}
    E -->|"no"| Z["FAIL_SAFE Deny 0x2E 0x31 and log security event"]
    E -->|"yes"| F{"Config CRC and monotonic version valid?"}
    F -->|"no"| Y["Inhibit PV converter enable and latch U4011"]
    F -->|"yes"| G["Execute calibration write routine or A B OTA staging"]
    Y --> Z
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant PWR as "ECU-EN-PWR"
    participant DG as "SWC-EN-SOL-DIAG"
    participant PR as "SWC-EN-SOL-PROT"
    participant TST as "DoIP Tester"
    participant HSM as "ECU-SY-HSM"
    participant DEM as "Dem"
    PWR->>DG: "shed_level E2E SecOC"
    DG->>PR: "shed_ceiling and enable policy"
    TST->>DG: "0x31 reverse blocking self test"
    DG->>HSM: "UDS 0x29 challenge response"
    HSM-->>DG: "Authentication verified"
    DG->>PR: "Self test request with PV disconnected"
    alt "PV active or 0x29 failed"
        DG->>TST: "NRC 0x22 or 0x34"
        DG->>DEM: "Log security or precondition event"
    end
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "DEFAULT Session" as DEF
    state "EXTENDED Session" as EXT
    state "AUTH_PENDING 0x29" as AP
    state "AUTH_UNLOCKED" as UNL
    state "ROUTINE_ACTIVE" as RUN
    state "OTA_STAGED A B" as OTA
    state "SECURITY_LOCKED" as LCK
    [*] --> DEF
    DEF --> EXT : "0x10 DiagnosticSessionControl"
    EXT --> AP : "Elevated service requested"
    AP --> UNL : "HSM challenge response valid"
    AP --> LCK : "Authentication failed"
    UNL --> RUN : "0x31 routine with PV disconnected"
    UNL --> OTA : "Signed A B image staged"
    RUN --> EXT : "Routine complete"
    OTA --> DEF : "Boot rollback or slot switch"
    LCK --> DEF : "Session timeout and event latched"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `shed_level`, `power_mode`, `uds_request`, `ota_image` | enum / UDS PDU / signed blob | E2E + SecOC + `0x29` + HSM signature | `ECU-EN-PWR`, Tester, `ECU-SY-BOOT` |
| Input | `fault_event`, `secoc_fault` | Dem event + freeze frame | Debounce + counter | `SWC-EN-SOL-MPPT`, `SWC-EN-SOL-PROT` |
| Output | `shed_ceiling`, `config_valid` | W / bool | CRC + monotonic version | `SWC-EN-SOL-PROT` |
| Output | `security_event` | uint16 enum | No secret payload | `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ShedAdapterRunnable` | 100 ms *(illustrative)*, P3 | <= 100 us *(illustrative)* | Bounded shed table |
| `DcmDispatchRunnable` | Event-driven, P3 | <= 1 ms *(illustrative)* | Non-blocking HSM calls |

| Calibration item | Value | Status |
|---|---|---|
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |
| `C_OTA_PRECOND_SOC_PCT` | >= 30 *(illustrative)* | `REQ-EN-SEC-004` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Variant coding CRC / version invalid | CRC32 + monotonic counter | Inhibit PV converter enable | `U4011` Variant coding invalid *(illustrative)*; `0x2E` |
| OTA boot / signature failure | HSM signature + boot counter | Rollback previous verified slot | `U2101` Boot verification failed *(illustrative)* |
| SecOC freshness or replay fault | Counter + MAC verification | Discard command, inhibit PV on repeated loss | `U4012` SecOC authentication failure *(illustrative)* |
| UDS routine requested with PV strings active | String-disconnect and contactor precondition | NRC `0x22`, no routine execution | Diagnostic log entry |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: fail-closed PV overcharge cut-off */
#include <stdint.h>
#include <stdbool.h>

#define SOL_LV_CUTOFF_MV 14600U /* illustrative: calibrate to 12 V battery ceiling */

typedef struct {
    uint16_t lv_bus_mv;
    uint16_t lv_soc_pct;
    bool     ibs_e2e_valid;
    bool     comparator_clear;
    bool     reverse_block_ok;
} SolProtectionType;

/* Returns true only when PV feed is safe; any invalid input blocks the feed. */
bool Sol_AllowPvFeed(const SolProtectionType *p)
{
    bool allow = false;

    if (p != NULL) {
        allow = p->ibs_e2e_valid && p->comparator_clear &&
                p->reverse_block_ok && (p->lv_bus_mv < SOL_LV_CUTOFF_MV);
    }
    return allow; /* fail-closed on NULL, E2E loss, comparator trip or overvoltage */
}
```

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex DTC/DID/RID codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from ISO 14229-1:2026; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31` follow the D6 diagnostic baseline (`REQ-EN-DIA-001..002`). `0x27` is legacy SecurityAccess and `0x29` is Authentication.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `MPPT` | PV string open or short | Duty zero, string isolation | `0x19`, DID `0xF1F1` |
| `U1012` | `MPPT` | PV ADC plausibility fault | Duty zero | `0x19`, `0x22` DID `0xF1F2` |
| `U1013` | `MPPT` | MPPT tracking instability | Constant-voltage fallback | `0x19` |
| `U3011` | `PROT` | LV bus overvoltage / reverse-current cut-off | Hardware PV cut off + reverse block | `0x19`, DID `0xF1F3` |
| `U3012` | `PROT` | PV chassis leakage or hot-spot | String isolation via `ECU-EN-EFUSE` | `0x19` with freeze frame |
| `U3013` | `PROT` | `ECU-EN-IBS` E2E loss | PV converter inhibit | `0x19` |
| `U3014` | `PROT` | Comparator vs software cut-off mismatch | Permanent inhibit until service reset | `0x31` cut-off self-test |
| `U4011` | `DIAG` | Variant coding CRC / version invalid | PV converter inhibited | `0x2E`, `0x22` |
| `U4012` | `DIAG` | SecOC freshness / replay fault | Discard command, inhibit on repeated loss | `0x19` |
| `U2101` | `DIAG` | OTA boot / signature failure | Rollback previous verified slot | `0x19` (`REQ-EN-SEC-004`) |

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| 01c `QM` classification and 300 W *(illustrative)* roof trickle | [D6 web evidence §5 G-D6-03](../web-evidence/06-energy-charging-thermal.md) (accessed 2026-12-26): VIPV roof ECU + MPPT is mass-production-capable and commonly feeds 12–48 V auxiliary loads; HV main-battery charging is an option on very few vehicles; QM may be insufficient if PV contributes to safety-relevant 12 V supply during long parked periods. | `REQ-SOL-SAF-001..003` decompose an ASIL-B *(assumption)* reverse-blocking/overcharge protection path with independent hardware cut-off, while MPPT optimisation remains QM. OEM HARA must confirm whether `PWR-LV-CRITICAL` relies on PV. |
| Dual-circuit LV-buffer-first and HV trickle thresholds | [Dual-circuit PV converter study](https://www.mdpi.com/1996-1073/12/20/4010), [VIPV LCV demonstrator](https://onlinelibrary.wiley.com/doi/full/10.1002/pip.3897) and [HV-feed demonstration](https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516) (accessed 2026-12-26): 10 x 12 V MPPTs, 1.14 kWh LV buffer (0.74 kWh exploitable above 35 % SoC), HV buck-boost activated only at LV SoC > 90 % and HV SoC < 98 %. | `UC-SOL-005` and `C_HV_TRICKLE_*` use demonstrator values as sourced examples, not normative thresholds; final thresholds depend on selected 12 V chemistry, panel area and irradiance. |
| MPPT converter topologies to 12 V / 48 V LV buses | [VIPV converter topology analysis](https://ieeexplore.ieee.org/document/11131317) and [VIPV feasibility review](https://www.mdpi.com/2032-6653/16/11/610/html) (accessed 2026-12-26) evaluate DAB, LLC, flyback and dual buck converters with independent MPPT under partial shading. | `SWC-EN-SOL-MPPT` includes partial-shade restart and bounded duty step; topology selection and tracking bandwidth remain OEM calibration items. |
| LV electrical and EMC qualification | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) Code A 6–16 V and load dump; [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) UN R10 07 series (accessed 2026-12-26). | `REQ-SOL-ENV-001..002` require PV converter transient and EMC qualification on the LV harness so a roof PV fault cannot disturb `PWR-LV-CRITICAL`. |

**Open calibration ledger:** (1) PV go/no-go, panel area, string topology and MPPT channel count per variant; (2) OEM HARA decision on whether catalogue QM suffices for the protection path feeding `PWR-LV-CRITICAL`; (3) 12 V battery charge acceptance and hardware overvoltage cut-off threshold; (4) reverse-blocking and chassis leakage detection thresholds; (5) dual-circuit HV trickle option thresholds and HV-qualified DC-DC ownership; (6) concrete DTC/DID/RID allocation to OEM diagnostic specification.

---

## References

- AGC Automotive — PV cells roof technical overview (VIPV roof ECU, MPPT, 12–48 V auxiliary and HV trickle): https://www.agc-automotive.com/en/products-and-solutions/pv-cells-roof (accessed 2026-12-26)
- MDPI Energies 12(20):4010 — Implementation of dual-circuit system for additional power supply based on photovoltaic converters for electric vehicles: https://www.mdpi.com/1996-1073/12/20/4010 (accessed 2026-12-26)
- Progress in Photovoltaics (2025) — Performance analysis of an onboard PV system on a demonstrator light commercial vehicle (10 x 12 V MPPTs, 1.14 kWh LV buffer): https://onlinelibrary.wiley.com/doi/full/10.1002/pip.3897 (accessed 2026-12-26)
- Solar RRL (2022) — Demonstration of feeding vehicle-integrated photovoltaic energy into the HV on-board network (LV SoC > 90 %, HV SoC < 98 %): https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516 (accessed 2026-12-26)
- IEEE Xplore — Analysis and system design optimization of PV panel and DC-DC converter topologies for VIPV (DAB, LLC, flyback): https://ieeexplore.ieee.org/document/11131317 (accessed 2026-12-26)
- MDPI World Electric Vehicle Journal 16(11):610 — Feasibility analysis and optimisation of VIPV systems: https://www.mdpi.com/2032-6653/16/11/610/html (accessed 2026-12-26)
- ISO 26262-3:2018 (HARA and scope), ISO 26262-4:2018 (TSR), ISO 26262-5:2018 (hardware): https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 16750-2:2023 — Electrical loads; ISO 16750-4 — Climatic loads: https://www.iso.org/standard/76119.html ; https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
