# SWC-PT-SSS-DIA-SAFE

**Parent ECU:** `ECU-PT-SSS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-sss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-sss.md).

### 6.4 `SWC-PT-SSS-DIA-SAFE` — Diagnostic Interlock, OTA Rollback and FFI Supervision

**ASIL:** QM/B *(illustrative)* · **Function:** gate UDS writes/routines, enforce signed A/B rollback and maintain FFI with ASIL-D crank partitions.

#### Block architecture

```mermaid
flowchart LR
    UDS["DCM UDS 0x29 or 0x27"] --> AUTH["Authentication and role gate"]
    AUTH --> INTER["Neutral engine off standstill interlock"]
    INTER --> RID["RID 0x0306 actuator test"]
    OTA["A B slot and anti rollback"] --> SIG["Signature check and rollback"]
    SIG --> GATE["Partition FFI and WdgM supervision"]
    GATE --> DEM["Dem and security event log"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["DiagSafe_Run event driven"] --> AUTH["0x29 Authentication or 0x27 SecurityAccess passed"]
    AUTH -->|no| NRC["Return NRC 0x34 and log security event"]
    AUTH -->|yes| STATE["Engine off neutral and standstill"]
    STATE -->|no| NRC2["Return NRC 0x22 conditionsNotCorrect"]
    STATE -->|yes| EXEC["Execute RID 0x0306 or DID write"]
    EXEC --> SLOT["Verify signed A B slot and anti rollback"]
    SLOT -->|fail| ROLL["Roll back last known good slot"]
    SLOT -->|pass| OK["Commit calibration after watchdog self test"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TEST as "Authorised tester via ECU NW CGW"
    participant DIA as "SWC PT SSS DIA SAFE"
    participant GUARD as "SWC PT SSS CRANK GUARD"
    participant OTA as "Bootloader A B slots"
    TEST->>DIA: "UDS 0x29 Authentication then 0x31 0x0306"
    DIA->>GUARD: "Check engine off neutral standstill interlock"
    alt Interlock fail
        DIA-->>TEST: "NRC 0x22 conditionsNotCorrect"
    else Interlock pass
        DIA->>TEST: "Controlled relay test result"
        TEST->>OTA: "Signed calibration image with anti rollback counter"
        OTA-->>DIA: "Signature status and slot activation"
        alt Signature fail
            DIA->>OTA: "Roll back to last known good slot"
        end
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> LOCKED
    LOCKED --> AUTHENTICATED : auth_0x29_or_0x27_ok
    LOCKED --> LOCKED : auth_fail_logged
    AUTHENTICATED --> INTERLOCK_CHECK : write_or_routine_requested
    INTERLOCK_CHECK --> SERVICE : engine_off_neutral_standstill
    INTERLOCK_CHECK --> LOCKED : conditions_not_correct
    SERVICE --> VERIFY_SLOT : signed_image_requested
    VERIFY_SLOT --> LOCKED : rollback_completed
    VERIFY_SLOT --> AUTHENTICATED : slot_verified
```

| Aspect | Specification |
|---|---|
| Inputs | UDS requests via `ECU-NW-CGW`, engine/gear/standstill state, OTA slot signature, WdgM status |
| Outputs | UDS responses, NRC `0x22`/`0x34`, rollback command, security event log |
| Scheduling | Event-driven QM partition with FFI from 10 ms ASIL-D crank tasks; never blocks ASIL-D runnables |
| Calibration | `AuthFail_Threshold` *(illustrative 5)*, `Service_MaxDuration_ms` *(illustrative 500 ms)* |
| Failure modes | Brute-force diagnostic auth, unsigned calibration, routine executed while vehicle moving, OTA slot corruption |
| DTC / UDS | `0x29` Authentication preferred over `0x27` SecurityAccess; RID `0x0306` neutral/engine-off only; security DTC and audit log |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection SWC | Safe state | UDS / DID / RID |
|---|---|---|---|---|
| `P251B` Engine Stop/Start Inhibit | Guard or supply inhibit prevents auto-stop or restart | `SWC-PT-SSS-CRANK-GUARD`, `SWC-PT-SSS-PWR-MON` | Starter open; `ECM` keeps engine running or `LIMP_HOME` | `0x19`, DID `0xF4S1`, freeze frame with supply and gear |
| `P0617` Starter Relay Circuit High | Relay contact or driver stuck high / weld detected by read-back | `SWC-PT-SSS-RESTART-CTL`, `SWC-PT-SSS-DIA-SAFE` | Dual-inverted enable forced false; `LIMP_HOME` | `0x19`, `0x14`, RID `0x0306` blocked until repaired |
| `P0618` Starter Relay Circuit Low | Open coil / driver fault during crank | `SWC-PT-SSS-RESTART-CTL` | Crank abort; retry limited by thermal counter | `0x19`, DID `0xF4S2` starter thermal counter |
| `U0100` Lost Communication with ECM | E2E/SecOC timeout on `ECM_CombustionOk` | `SWC-PT-SSS-CRANK-GUARD`, `SWC-PT-SSS-RESTART-CTL` | No crank; `VCU` torque arbitration safe state | `0x19`, freeze frame with E2E counter |
| `CrankInhibitActive` (local Dem) | Gear/speed/brake guard violation | `SWC-PT-SSS-CRANK-GUARD` | Hard-wired starter de-energise < 20 ms *(illustrative)* | `0x22` DID `0xF4S1` |
| `SssSupplyUndervoltage` (local Dem) | Supply below hold-up floor *(illustrative 6 V)* | `SWC-PT-SSS-PWR-MON` | Auto-stop inhibit; non-safety load shed; relay open | `0x19`, freeze frame with supply voltage |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-01 — goal-derived ASIL and standalone-vs-merged variant.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) assigns ASIL to safety goals, not to catalogued ECU products. The 01c catalogue marks `SSS` as a merged/derived variant, and domain `REQ-PT-CFG-005` states standalone `SSS` is selectable only when its functions are not absorbed into `ECM` or `HCU`. `REQ-PT-SSS-SAF-001`..`002` and `REQ-PT-SSS-CFG-003` therefore mark ASIL-D as *(illustrative pending OEM HARA)* and explicitly forbid dual standalone plus merged crank authority.
2. **G-11 — no SOME/IP in the crank or torque loop.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) defines fast/slow torque paths and powertrain coordinator interfaces on Classic Platform; [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR Adaptive Platform overview](https://www.autosar.org/standards/adaptive-platform) define Signal-to-Service Translation between CP signals and SOME/IP events. `REQ-PT-SSS-IF-004` prohibits SOME/IP for all crank/stop/torque signals.
3. **G-06 — 48 V BSG power stage is not SiC.** The D1 web-evidence [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) records that 48 V BSG uses low-voltage MOS power stages while SiC belongs to 400/800 V HV traction inverters. `REQ-PT-SSS-CFG-002` and `SWC-PT-SSS-RESTART-CTL` explicitly bind 48 V BSG crank to low-voltage MOS with no SiC claim.
4. **E2E and SecOC reality.** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) specifies Profile 4 (16-bit counter, 32-bit CRC, 32-bit Data ID, 16-bit length) and Profile 11 (4-bit counter, CRC-8-SAE J1850, 12/16-bit Data ID); [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) specifies PDU-level MAC and freshness. Both are optional and selected per PDU by project design.
5. **ISO 14229-1:2026 diagnostic security and SOTIF.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains distinct `0x27` SecurityAccess and `0x29` Authentication (APCE / challenge-response); `REQ-PT-SSS-SEC-003` selects `0x29` preferred with `0x27` fallback. [ISO 21448:2022](https://www.iso.org/standard/77490.html) SOTIF applies to *correct but inappropriate* auto-stop/restart timing (for example stop on a downhill queue or restart chatter), addressed by `ATP-SSS-004` scenario coverage.
6. **Catalogue deviations and calibration ledger.** Catalogue row `USER-10` lists `EDGE-LOCAL` / `AURIX TC3x` / `CAN FD` / `ASIL-D` / `EDGE`, consistent with `G1`, but does not specify: (a) standalone-vs-`ECM`/`HCU` merge arbitration (`REQ-PT-CFG-005`); (b) 48 V BSG vs 12 V starter power-stage split (`G-06`); (c) hard-wired dual-channel starter enable and relay read-back; (d) µA-class standby versus mA legacy quiescent (`G-14`). Open calibration ledger: `Standstill_Speed_kph`, `Brake_Min_Pct`, `DualDelta_Max_Pct`, `Guard_Debounce_ms`, `CrankTimeout_ms`, `MaxCrankAttempts`, `StarterCoolDown_s`, `HoldUpFloor_V` and `CrankGuard_V` *(all illustrative)* require OEM safety and calibration sign-off.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
3. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
4. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
5. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
6. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
7. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
8. AUTOSAR — Adaptive Platform overview (Signal-to-Service Translation) — https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-26)
9. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
10. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
11. UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
12. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
13. SAE J2012:202509 — Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
14. VDA QMC — Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
