# SWC-PT-FIC-CUT

**Parent ECU:** `ECU-PT-FIC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fic.md).

### 6.4 `SWC-PT-FIC-CUT` — `FuelCut_SW` — Independent Dual-Inverted Fuel-Cut Supervisor

**ASIL:** D *(illustrative)* · **Responsibility:** independently command all injector enables low via dual-inverted storage on crash/rollover, rail overpressure, stuck injector, ASIL-D torque-zero or bus loss; verify enable read-back and latch cut until service reset. · **Partition:** ASIL-D 2 ms *(illustrative)* monitor with hardware cut path.

#### Block architecture

```mermaid
flowchart LR
    subgraph TRIG["Independent triggers"]
        CRASH["Hardwired dual crash cut"]
        SAFETY["ASIL D torque zero"]
        RAIL["Rail overpressure"]
        STUCK["Stuck injector"]
        BUS["E2E and SecOC loss"]
    end
    subgraph SUP["Cut supervisor"]
        ARB["Cut priority latch"]
        DUAL["Dual inverted enable words"]
        RDBK["Independent read back"]
    end
    subgraph OUT["Outputs"]
        DIS["All injector drivers disabled"]
        SAFE["Metering and pump safe default"]
        NOTIFY["Fuel cut confirmation"]
    end
    CRASH --> ARB
    SAFETY --> ARB
    RAIL --> ARB
    STUCK --> ARB
    BUS --> ARB
    ARB --> DUAL --> RDBK --> DIS
    DUAL --> SAFE
    RDBK --> NOTIFY
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["FuelCut_Run 2 ms"] --> HW["Hardware crash cut or ASIL D request active"]
    HW -->|yes| LATCH["Latch dual inverted cut words low"]
    HW -->|no| E2E["CAN FD E2E and SecOC fresh"]
    E2E -->|no| LATCH
    E2E -->|yes| INT["Injector diag and rail cut requests clear"]
    INT -->|no| LATCH
    INT -->|yes| VERIFY["Enable read-back matches benign words"]
    VERIFY -->|no| LATCH
    VERIFY -->|yes| ENABLE["Permit injection enables"]
    LATCH --> RDBK["Read-back confirms all injectors disabled"]
    RDBK -->|no| ESC["Escalate external hardware cut and Dem event"]
    RDBK -->|yes| CONF["Broadcast fuel cut confirmation"]
    ESC --> DEM["Report P1A61 and propulsion unavailable"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant CRASH as "ECU CH CRASH and hardwired cut"
    participant CUT as "FuelCut_SW"
    participant DRV as "Injector driver hardware"
    participant RAIL as "RailPress_SW"
    participant ECM as "ECU PT ECM or PCM"
    participant DEM as "Dem and DCM"
    CRASH->>CUT: "Dual channel hardwired cut request"
    CUT->>DRV: "Dual inverted injector enables low"
    CUT->>RAIL: "Metering and pump safe default"
    DRV-->>CUT: "Independent enable read-back"
    alt read-back mismatch
        CUT->>DEM: "P1A61 cut path fault and freeze frame"
        CUT->>ECM: "Propulsion unavailable and latched cut"
    else cut verified
        CUT->>ECM: "Fuel cut confirmation with E2E"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> CUT_LATCHED
    CUT_LATCHED --> CHECK_COND : boot_self_test_ok_and_no_cut_request
    CHECK_COND --> INJECT_ENABLE : dual_readback_matches_and_all_inputs_ok
    INJECT_ENABLE --> CUT_LATCHED : crash_or_rail_or_stuck_or_bus_fault
    CHECK_COND --> CUT_LATCHED : readback_mismatch
    CUT_LATCHED --> CUT_LATCHED : cut_request_active
```

| Aspect | Specification |
|---|---|
| Inputs | Hardwired dual crash/rollover cut, ASIL-D torque-zero request, rail overpressure, stuck-injector flag, E2E/SecOC status, independent enable read-back |
| Outputs | Dual-inverted injector enable words (`Enable_A`, inverted `Enable_B`), rail/pump safe default, `FuelCut_Confirmed`, `PropulsionUnavailable_Flag`, cut DTCs |
| Scheduling | 2 ms *(illustrative)* ASIL-D cyclic plus hardware interrupt for crash cut within 10 ms *(illustrative)*; WCET 0.8 ms *(assumption)* |
| Calibration | Cut verification debounce, service-reset conditions, rail de-pressurisation threshold — all *(illustrative)* |
| Failure modes | Dual-enable stuck-at, read-back ADC fault, crash-cut bypass, latent cut latch, correlated bus and supply failure |
| DTC / UDS | `P1A61` Dual-invert enable mismatch *(illustrative)*, `P0088` rail overpressure follow-on, `U0100`; freeze frame with cut words and rail pressure |

**MISRA C:2025 / CERT C oriented snippet (dual-inverted fuel-cut enable with bounded read-back):**

```c
#include <stdint.h>
#include "FuelCut_SW.h"

#define FIC_ENABLE_A_OK   (0xA5U)
#define FIC_ENABLE_B_OK   (0x5AU)
#define FIC_CUT_A         (0x00U)
#define FIC_CUT_B         (0xFFU)

static uint8_t s_cut_latched = 1U; /* Fail closed at reset. */

void FuelCut_Run(const FicCutIn_T *in, FicCutOut_T *out)
{
    uint8_t request_cut;

    if ((in == NULL) || (out == NULL)) {
        return;
    }

    request_cut = (in->hard_crash_cut != 0U) ||
                  (in->torque_zero_req != 0U) ||
                  (in->rail_overpressure != 0U) ||
                  (in->stuck_injector != 0U) ||
                  (in->e2e_status != E2E_OK) ||
                  (in->readback_mismatch != 0U) ? 1U : 0U;

    if (request_cut != 0U) {
        s_cut_latched = 1U;
    } else if (in->service_reset_ok != 0U) {
        s_cut_latched = 0U;
    } else {
        /* Keep previous latched state. */
    }

    if (s_cut_latched != 0U) {
        out->enable_a = FIC_CUT_A;
        out->enable_b = FIC_CUT_B;
        out->cut_confirmed = 1U;
    } else {
        out->enable_a = FIC_ENABLE_A_OK;
        out->enable_b = FIC_ENABLE_B_OK;
        out->cut_confirmed = 0U;
    }
}
```

**Implements:** `SWE1-FIC-001`, `SWE4-FIC-001`, `REQ-PT-FIC-SAF-002`, `REQ-PT-FIC-SAF-004`. **Status**: Approved *(pending calibration sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0300` | Random/multiple cylinder misfire *(mirrored)* | `InjTiming_SW`, `InjectorDiag_SW` | Injector cut on severe misfire; MIL by PCM | `0x19`, mirror to PCM |
| `P0190` / `P0191` | Fuel rail pressure sensor circuit / performance | `RailPress_SW` | Metering safe default, torque cap | `0x19`, `0x22` DID `0xF40B` |
| `P0087` / `P0088` | Rail pressure too low / too high | `RailPress_SW` | Injector disable on hard limits | `0x19`, freeze frame |
| `P0201`..`P0204` | Injector circuit open/short per cylinder | `InjectorDiag_SW` | Affected bank disabled, cut escalation | `0x19`, RID `0x0303` in `SERVICE` |
| `P1A61` | Dual-inverted cut enable read-back mismatch *(illustrative)* | `FuelCut_SW` | Hard cut latched, propulsion unavailable | `0x19`, freeze frame |
| `U0100` | Lost communication with `ECU-PT-ECM`/`ECU-PT-PCM`/`VCU` | `InjTiming_SW`, `FuelCut_SW` | Latched fuel cut on timeout | `0x19`, `0x14` |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **Standalone `FIC` contradicts series passenger-car integration.** Production engine-management SBCs integrate buck/boost pre-regulation, tracking 5 V/3.3 V rails, CAN FD wake-up, VRS crank/cam interfaces, injector/ignition pre-drivers and watchdog in one AEC-Q100 package; a production 12-cylinder gasoline ECU quotes 8 peak-and-hold injection stages, 6.5–18 V operating range, ~10 W at 14 V without loads, and XCP/CCP calibration. An 8-cylinder diesel ECU quotes ~5 W without loads and ~140 W with loads at 14 V, 187 pins and IP67 *([L9788](https://www.mouser.com/datasheet/2/389/l9788-2956170.pdf), [L9758](https://www.st.com/resource/en/datasheet/l9758.pdf), [Bosch Motorsport manuals](https://www.bosch-motorsport.com/media/downloads/ecu_ms_5-2_en.pdf), [catalogue](https://www.bosch-motorsport.com/media/downloads/catalogs/printkatalog_2020.pdf), accessed 2026-12-26)*. Web-evidence gap G-02 therefore restricts `ECU-PT-FIC` to motorsport, aftermarket or redundant safety fuel-cut variants and `REQ-PT-FIC-CFG-003` enforces mutual exclusivity with `ECM`/`PCM`.
2. **Regulatory OBD ownership stays with the homologated emissions controller.** [UN R154 [2026/1130] Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) §3.3.3.4(b) lists the fuel system, §3.3.4(c) requires monitoring of electronic fuel-injection fuel quantity and timing actuators for circuit continuity and total functional failure, §3.6.1 requires pending/confirmed fault codes and readiness status, and §3.10.3 defines the emission control system around the electronic engine management controller. `InjectorDiag_SW` mirrors results to `ECU-PT-ECM`/`ECU-PT-PCM` rather than owning the MIL. UN R180 Annex 5 EEEDWS warnings and inducement ([Supplement 1 ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf)) are owned exclusively by the homologated emissions controller; `ECU-PT-FIC` provides injector/fuel-quantity monitoring evidence only.
3. **Goal-derived ASIL and decomposition.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) assigns ASIL to safety goals and [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) governs decomposition and dependent failures. The catalogue `ASIL-D` for `ECU-PT-FIC` is *(illustrative)* pending OEM HARA on excess fuel delivery and crash-cut latency.
4. **E2E and SecOC are profile-selected, optional mechanisms.** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) defines Profile 4 and Profile 11 with E2E CRC distinct from the CAN FD link CRC; [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) specifies PDU MAC and freshness. `REQ-PT-FIC-SEC-002` binds them to specific safety PDUs, avoiding reliance on link CRC alone (web-evidence G-13).
5. **UDS `0x27` and `0x29` are distinct in ISO 14229-1:2026.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) §9.4 SecurityAccess and §9.6 Authentication (APCE/ACR) are retained as separate services; `REQ-PT-FIC-SEC-003` maps seed-and-key routine protection and optional PKI authentication accordingly.
6. **Contradictions and open calibration ledger.** The catalogue lists `ECU-PT-FIC` as `USER-07` / `EDGE-LOCAL` / `AURIX TC3x` / `CAN FD, injector drivers` / `ASIL-D` / `EDGE`, consistent with `G1`/`G5`, but does not allocate: (a) a homologated OBD/MIL ownership split with `ECM`/`PCM`; (b) crash/rollover hardwired cut interface ownership between `ECU-CH-CRASH` and `ECU-SY-SAFE`; (c) injector driver thermal and current-sense redundancy; (d) variant-exclusivity enforcement against `ECM`/`PCM`. Open calibration items requiring signed OEM/injector-supplier data: injection timing and pulse-width maps, peak/hold current profiles, rail target/hard-limit pressures, PI gains, injector compensation trims, stuck-injector and OBD debounce, 20 ms vs 10 ms cut FTTI split, cold-crank hold-up capacitance and standby/quiescent current — all *(illustrative)* before production `**Status**: Approved` sign-off.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
3. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
4. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
5. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
6. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
7. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
8. UNECE, UN Regulation No. 154 [2026/1130], §3.10.3 and Annex C5 — https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf (accessed 2026-12-26)
9. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
10. UNECE, UN R156 software updates and SUMS — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
11. STMicroelectronics, L9788 Multifunction IC for automotive engine management system — https://www.mouser.com/datasheet/2/389/l9788-2956170.pdf (accessed 2026-12-26)
12. STMicroelectronics, L9758 Automotive multiple supply for engine control — https://www.st.com/resource/en/datasheet/l9758.pdf (accessed 2026-12-26)
13. Bosch Motorsport, ECU MS 5.2 Manual — https://www.bosch-motorsport.com/media/downloads/ecu_ms_5-2_en.pdf (accessed 2026-12-26)
14. Bosch Motorsport, Printkatalog 2020 (MS 15.1/15.2 diesel ECU envelopes) — https://www.bosch-motorsport.com/media/downloads/catalogs/printkatalog_2020.pdf (accessed 2026-12-26)
