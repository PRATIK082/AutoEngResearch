# SWC-PT-EGR-ZCU-IO

**Parent ECU:** `ECU-PT-EGR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-egr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-egr.md).

### 6.4 `SWC-PT-EGR-ZCU-IO` — Zonal Heartbeat, Passive-Safe Output and Diagnostic Gateway

**ASIL:** B *(illustrative)* · **Function:** supervise `ZCU-FR` heartbeat, supply and LIN actuator bus; enforce de-energise-to-closed default; route UDS and OTA safely.

#### Block architecture

```mermaid
flowchart LR
    HB["ZCU heartbeat and supply monitor"] --> SAFE["Dual inverted output gate"]
    LIN["LIN 2.2A schedule and checksum"] --> SAFE
    SAFE --> DRV["Valve and bypass outputs with read back"]
    UDS["DCM routed UDS 0x29 or 0x27"] --> INTER["Actuator routine interlock"]
    INTER --> SAFE
    HSM["HSM secure boot and signed dataset"] --> SAFE
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ZcuIoSup_Run 10 ms"] --> SUPPLY["Supply above 6 V and heartbeat fresh"]
    SUPPLY -->|no| CLOSE["De energise outputs to closed default"]
    SUPPLY -->|yes| READ["Independent output read back agrees"]
    READ -->|no| CLOSE
    READ -->|yes| LINOK["LIN checksum and counter valid"]
    LINOK -->|no| CLOSE
    LINOK -->|yes| PASS["Pass enabling gate to VALVE CTL"]
    CLOSE --> DEM["Report local zonal Dem event"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PWR as "ECU EN EFUSE and supply"
    participant IO as "SWC PT EGR ZCU IO"
    participant TEST as "Authorised tester via ECU NW CGW"
    participant ACT as "EGR valve and bypass"
    PWR->>IO: "Supply voltage and cold crank status"
    IO->>IO: "Check heartbeat and dual inverted enable"
    alt Supply dip or heartbeat loss
        IO->>ACT: "De energise to closed passive safe"
    else nominal
        TEST->>IO: "UDS 0x29 Authentication then RID 0x0304 at standstill"
        IO->>ACT: "Controlled sweep with engine off interlock"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> SUPERVISE
    SUPERVISE --> ENABLED : supply_heartbeat_readback_ok
    SUPERVise --> CLOSED : fault_detected
    ENABLED --> SERVICE : uds_authenticated_and_engine_off
    SERVICE --> ENABLED : routine_completed
    ENABLED --> CLOSED : heartbeat_lost
    CLOSED --> SUPERVISE : fault_cleared
```

| Aspect | Specification |
|---|---|
| Inputs | `SupplyVoltage_V`, `ZCU_FR_Heartbeat`, `LIN_Feedback`, `OutputReadBack`, UDS requests via `ECU-NW-CGW` |
| Outputs | `EGR_ValveDrive`, `EGR_BypassDrive`, `ZcuSafeState_Flag`, local Dem events |
| Scheduling | 10 ms supervision *(illustrative)*; hardware output-disable on undervoltage; WdgM logical supervision |
| Calibration | `Heartbeat_MissCount` *(illustrative 3)*, `Heartbeat_Timeout_ms` *(illustrative 60 ms)*, `UV_Disable_V` *(illustrative 6 V)* |
| Failure modes | Stuck-high solenoid driver, LIN bus-off, output read-back mismatch, watchdog no-service, unsigned OTA slot |
| DTC / UDS | Local `EgrOutputReadbackFault`, `EgrZcuHeartbeatLoss`; `0x29` Authentication preferred over `0x27` SecurityAccess; RID `0x0304` standstill interlock |

### 6.5 MISRA C:2025 / CERT C Code-Level Guard (SWE.4 representative)

```c
/* SWE4-EGR-001: dual-inverted passive-safe valve gate, static allocation. */
#include <stdint.h>
#include <stdbool.h>

#define EGR_ENABLE_WORD   (0x5A3Cu)
#define EGR_DISABLE_WORD  (0xA5C3u)

typedef enum {
    EGR_SAFE_CLOSED = 0,
    EGR_CONTROL_ACTIVE = 1
} EgrGateState;

static uint16_t egr_enable;
static uint16_t egr_enable_inv;

EgrGateState Egr_CheckGate(bool e2e_ok, bool heartbeat_ok,
                           bool supply_ok, uint16_t cmd_duty_pct)
{
    bool inverted_pair_ok;
    EgrGateState state = EGR_SAFE_CLOSED;

    /* MISRA C:2025 Rule 10.x - explicit comparisons, no implicit narrowing. */
    inverted_pair_ok = ((egr_enable == EGR_ENABLE_WORD) &&
                        (egr_enable_inv == EGR_DISABLE_WORD));

    if (e2e_ok && heartbeat_ok && supply_ok && inverted_pair_ok &&
        (cmd_duty_pct <= 100u)) {
        state = EGR_CONTROL_ACTIVE;
    } else {
        egr_enable = 0u;
        egr_enable_inv = 0u;     /* fail-safe: de-energise valve closed */
    }
    return state;
}
```

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `P0401` Insufficient EGR flow | Measured flow below map after maturity | **`ECU-PT-ECM` / `PCM` only** | `ECM` torque derate and MIL per UN R154/UN R83 | Unencrypted OBD and UN R180 OBM data via `ECM`; `ECU-PT-EGR` supplies raw evidence |
| `P0402` Excessive EGR flow | Measured flow above map after maturity | **`ECU-PT-ECM` / `PCM` only** | `ECM` closes EGR request and derates | IUPR and OBDonUDS `0x19` served by `ECM` |
| `P0409` EGR sensor circuit | Differential-pressure electrical fault | **`ECU-PT-ECM`** using zonal raw evidence | EGR disabled, `ECM` fallback map | OBD DTC owned by `ECM`; local zonal Dem `EgrSensorRange` in `ECU-PT-EGR` |
| `EgrActuatorStall` (local Dem) | Position deviation > 10 pct for > 200 ms *(illustrative)* | `SWC-PT-EGR-VALVE-CTL` | Valve de-energised closed; `EgrActuatorFault` to `ECM` | UDS `0x19` local Dem only; DID `0xF4E1`, `0xF4E2` |
| `EgrZcuHeartbeatLoss` (local Dem) | 3 missed `ZCU_FR_Heartbeat` / 60 ms *(illustrative)* | `SWC-PT-EGR-ZCU-IO` | Passive-safe closed valve; `ECM` derate | `0x19` after zonal recovery; no MIL from `ECU-PT-EGR` |
| `EgrOutputReadbackFault` (local Dem) | Independent read-back disagrees with command | `SWC-PT-EGR-ZCU-IO` | Closed valve, watchdog no-service in safe state | `0x29` Authentication or `0x27` SecurityAccess required for RID `0x0304` |
| `ComplianceOwnershipViolation` (local event) | Attempt to assert MIL/IUPR or OBD port data from ZCU | `SWC-PT-EGR-OBD-RELAY` | Request denied; event logged to IDS mirror | Enforces `G-03` and `G-12` firewall |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-03 / G-12 — OBD, OBM and IUPR legal ownership.** The domain web-evidence [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) records that UN R154 [2026/1130] §5.10 and UN R83 §4.10 require an OBD system able to detect deterioration over vehicle life with unencrypted in-use-performance data, and UN R180 §7.8 requires time-resolved NOx and auxiliary signals plus OBM status at the standard OBD port ([UNECE ECE/TRANS/WP.29/2026/37](https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf)). Live web verification on 2026-12-26 confirmed UN R180 §7.3.1 monitoring status values 'Normal', 'Intermediate' and 'Error', Supplement 1 (ECE/TRANS/WP.29/2026/157) Annex 5 user warnings and inducement, and [SAE J1979-2:202604 OBDonUDS](https://www.sae.org/standards/j1979-2_202604-e-e-diagnostic-test-modes-obdonuds) plus [CARB J1979-2 guidance](https://ww2.arb.ca.gov/sae-j1979-2-guidance) (2027 engine model year transition). Consequently `ECU-PT-EGR` is explicitly a **raw-evidence zonal actuator**, not an OBD/OBM authority; `REQ-PT-EGR-DIA-001` and `REQ-PT-EGR-DIA-003` enforce that split.
2. **G-11 — no SOME/IP in the torque or EGR actuator loop.** AUTOSAR [EXP_AIPowertrain](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) defines fast/slow torque paths and powertrain coordinator interfaces on Classic Platform, while [Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [Adaptive Platform overview](https://www.autosar.org/standards/adaptive-platform) place Signal-to-Service Translation between signal-based CP and SOME/IP AP domains. `REQ-PT-EGR-IF-004` therefore prohibits SOME/IP for `ECM_EgrRateReq` and actuator commands.
3. **E2E profile selection and SecOC optionality.** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) defines Profile 4 (16-bit counter, 32-bit CRC, 32-bit Data ID, 16-bit length) and Profile 11 (4-bit counter, CRC-8-SAE J1850, 12/16-bit Data ID); [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) defines PDU-level MAC and freshness. Both are optional features, so their use on `ZCU-FR` EGR PDUs is a project design decision, not a standard mandate.
4. **ISO 14229-1:2026 diagnostic security split.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI certificate exchange APCE or challenge-response ACR) as distinct services. `REQ-PT-EGR-SEC-003` selects `0x29` as preferred with `0x27` fallback for legacy tools; they are never conflated.
5. **Catalogue deviations and calibration ledger.** The master catalogue lists `ECU-PT-EGR` as `ZCU-FR` / `S32K3` / `LIN / CAN FD` / `ASIL-B` / `ZCU`, consistent with `G2`, but does not specify: (a) the `ECM`/`PCM` legal OBD/OBM/IUPR ownership boundary (`G-03`); (b) UN R180 data-object handoff and SAE J1979-2 migration (`G-12`); (c) passive-safe spring-return valve orientation; (d) µA-class standby contribution versus 2–5 mA legacy quiescent (`G-14`). Open calibration ledger: `ValveSlewRate_PctPerMs`, `PosStall_Threshold_Pct`, `PosStall_Debounce_ms`, `OrificeArea_cm2`, `CokingTrim_Max_Pct`, `Heartbeat_Timeout_ms`, `UV_Disable_V`, `EvidenceWindow_ms` and `P0401/P0402` maturity counters *(all illustrative)* require OEM emissions and zonal sign-off before production release.

---

## References

All sources accessed **2026-12-26**:

1. UNECE, UN Regulation No. 154 [2026/1130] — criteria emissions, WLTP and OBD — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202601130 (accessed 2026-12-26)
2. UNECE, UN Regulation No. 83 — Addendum 82 (R083r5am17e), OBD and IUPR — https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf (accessed 2026-12-26)
3. UNECE, Proposal for a new UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data (ECE/TRANS/WP.29/2026/37) — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
4. UNECE, Proposal for Supplement 1 to UN Regulation No. 180 (OBM) (ECE/TRANS/WP.29/2026/157) — https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf (accessed 2026-12-26)
5. SAE J1979-2:202604 — E/E Diagnostic Test Modes: OBDonUDS — https://www.sae.org/standards/j1979-2_202604-e-e-diagnostic-test-modes-obdonuds (accessed 2026-12-26)
6. California Air Resources Board, Guidance for Engines Using the SAE J1979-2 (OBDonUDS) Protocol — https://ww2.arb.ca.gov/sae-j1979-2-guidance (accessed 2026-12-26)
7. SAE J2012:202509 — Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
8. ISO 15031-6:2015 — Road vehicles — Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html?browse=tc (accessed 2026-12-26)
9. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
10. ISO 26262-3:2018 — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
11. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
12. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
13. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
14. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
15. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
16. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
17. AUTOSAR FO R24-11 — Technical Report on AUTOSAR Features (FO_TR_FEAT_00105 Powertrain) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
18. AUTOSAR — Adaptive Platform overview and Signal-to-Service Translation — https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-26)
19. UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
20. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
