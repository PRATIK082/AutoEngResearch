# SWC-PT-VCU-POLICY-GW

**Parent ECU:** `ECU-PT-VCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-vcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-vcu.md).

### 6.4 `SWC-PT-VCU-POLICY-GW` — Supervisory SOME/IP Boundary and Local Fallback

**ASIL:** QM/B *(illustrative)* · **Function:** consume MACsec SOME/IP `PT.EnergyPolicy` / `PT.DriveModeState`, enforce service allowlist and FFI, hold last valid local policy on timeout.

#### Block architecture

```mermaid
flowchart LR
    SOME["SOME/IP MACsec supervisory services"] --> S2S["Signal to Service Translation"]
    S2S --> ALLOW["Service allowlist no torque no HV"]
    ALLOW --> FRESH["Application freshness counter"]
    FRESH --> CACHE["Last valid local policy cache"]
    CACHE --> DEMAND["Advisory demand to TORQUE ARB"]
    FRESH --> TIMEOUT["TmsPolicyTimeout and VcuPolicyTimeout"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["PolicyTimeout_Run 20 ms"] --> MAC["MACsec authentication valid"]
    MAC -->|no| FALL["Hold last valid local policy and log security event"]
    MAC -->|yes| ALLOW["Service ID in supervisory allowlist"]
    ALLOW -->|"torque or HVIL or contactor"| DENY["Deny and log ownship violation"]
    ALLOW -->|"EnergyPolicy or DriveModeState"| FRESH["Freshness counter advancing"]
    FRESH -->|no| FALL
    FRESH -->|yes| CACHE["Update local policy cache and publish advisory"]
    DENY --> DEM["Report security event"]
    FALL --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant HPC as "HPC CENTRAL"
    participant SW as "ECU NW SW MACsec"
    participant GW as "SWC PT VCU POLICY GW"
    participant ARB as "SWC PT VCU TORQUE ARB"
    HPC->>SW: "SOME/IP PT.EnergyPolicy over MACsec"
    SW->>GW: "Translated advisory signals with freshness"
    alt Freshness or MACsec failure
        GW->>ARB: "Hold last valid local policy with no torque gate impact"
        GW->>GW: "Log VcuPolicyTimeout security event"
    else Valid
        GW->>ARB: "Advisory energy policy only"
    end
    Note over GW,ARB: "No SOME/IP service may write PT_VCU_TorqueCmd or ESC limits"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> ADVISORY : macsec_and_freshness_ok
    IDLE --> FALLBACK : timeout_or_auth_fail
    ADVISORY --> ADVISORY : tick_20ms
    ADVISORY --> FALLBACK : allowlist_violation
    FALLBACK --> ADVISORY : service_restored
```

| Aspect | Specification |
|---|---|
| Inputs | MACsec SOME/IP `PT.EnergyPolicy`, `PT.DriveModeState`, `ECU-NW-SW` translation status |
| Outputs | Advisory energy policy to `TORQUE ARB`, `VcuPolicyTimeout`, security events |
| Scheduling | 20 ms supervisory *(illustrative)*; QM/B FFI partition; cannot block 10 ms ASIL-D tasks |
| Calibration | `Policy_Timeout_ms` *(illustrative 50 ms)*, `Freshness_MaxDelta`, service-ID allowlist |
| Failure modes | HPC outage, MACsec key expiry, Signal-to-Service translation drop, spoofed torque service injection |
| DTC / UDS | Local `VcuPolicyTimeout`, `VcuServiceDenied`; no OBD/OBM ownership |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection SWC | Safe state | UDS / DID / RID |
|---|---|---|---|---|
| `P1A10` Pedal plausibility *(illustrative)* | Dual-channel divergence > 5 pct for > 20 ms *(illustrative)* | `SWC-PT-VCU-PEDAL-PLAUS` | Torque zero, `LIMP_HOME`, freeze frame | `0x19`, DID `0xF40C`, RID `0x0307` |
| `P1A11` Torque command timeout *(illustrative)* | Message age > 20 ms *(illustrative)* or E2E timeout | `SWC-PT-VCU-E2E-GUARD`, `SWC-PT-VCU-TORQUE-ARB` | Torque zero, `PropulsionUnavailable` to `ESC` | `0x19`, DID `0xF40E` |
| `P1A12` Torque tolerance violation *(illustrative)* | Actual torque outside calibrated band | `SWC-PT-VCU-TORQUE-ARB` | Torque zero; actuator fault isolation | `0x19`, freeze frame with fast/slow split |
| `U0100` Lost Communication with ECM | E2E/SecOC timeout on `ECM` torque/status | `SWC-PT-VCU-E2E-GUARD` | Torque zero for ICE/hybrid path; EV path if still valid | `0x19`, `0x14` |
| `U0293` Lost Communication with BMS monitor | E2E timeout on `PT_BMS_PowerLimits` | `SWC-PT-VCU-E2E-GUARD`, `SWC-PT-VCU-TORQUE-ARB` | Treat power limits as zero; torque zero, HV safe request | `0x19`, freeze frame with E2E counter |
| `VcuPolicyTimeout` (local event) | SOME/IP policy freshness or MACsec failure | `SWC-PT-VCU-POLICY-GW` | Hold last valid local policy; torque safety gates unchanged | Security event log; `0x29` Authentication or `0x27` SecurityAccess |
| `VcuServiceDenied` (security event) | SOME/IP torque/HV service request | `SWC-PT-VCU-POLICY-GW` | Deny and log to IDS mirror | Enforces `G-11` firewall |

---

## Reality Cross-Check

- **Vehicle-level torque arbitration failure point (`VLP-001`):** divergent acceleration/deceleration requests from `HPC-CENTRAL` and `HPC-ADAS` combined with a stale `ALG-SDV-003` priority table after a zone reset are closed by `REQ-PT-VCU-SAF-006` (signed boot-time priority binding, SOME/IP rejection on disagreement, driver-pedal-only torque under ESC truncation), coordinated with [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md) §3–§4.
- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-11 — no SOME/IP in the torque loop.** The D1 web-evidence [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) notes that AUTOSAR defines Powertrain application interfaces on Classic Platform (`FO_TR_FEAT_00105`) with fast (ignition-timing / inverter-current) and slow (air-path / throttle) torque requests (`EXP_AIPowertrain`), while SOME/IP + Signal-to-Service belongs to Adaptive supervisory communication. Live verification on 2026-12-26 of [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf), [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR Adaptive Platform overview](https://www.autosar.org/standards/adaptive-platform) confirms Signal-to-Service Translation maps CP sender/receiver signals to SOME/IP events and that `CP` does not natively implement AP service interfaces. `REQ-PT-VCU-IF-004` and `REQ-PT-VCU-SAF-002` therefore forbid any SOME/IP message from closing the torque loop.
2. **Fast/slow semantics, ESC priority and tolerance calibration.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) explicitly does *not* standardise arbitration behaviour inside the powertrain coordinator, and defines `EscTqCluPtMaxFast` / `VlcTqWhlPtMax` arbitration objects. [SAE 2023-01-0548](https://www.sae.org/articles/mitigating-unintended-acceleration-deceleration-hazards-defining-drive-torque-command-tolerance-criteria-commercial-truck-electric-motor-propulsion-control-systems-2023-01-0548) addresses tolerance-band derivation to avoid false unintended-acceleration/deceleration classification. The sourced AURIX TC3xx example gives FTTI <= 60 ms for unwanted torque; this dossier keeps the 20 ms D1 split explicitly *(illustrative)* and requires OEM FTTI reconciliation (`ATP-VCU-001`).
3. **E2E profile selection and SecOC optionality (`G-13`).** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) defines Profile 4 (16-bit length, 16-bit counter, 32-bit CRC polynomial 0xF4ACFB13, 32-bit Data ID) and Profile 11 (4-bit counter, CRC-8-SAE J1850, 12/16-bit Data ID); [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) defines PDU-level MAC and freshness with an external Freshness Manager. Both are optional, so `REQ-PT-VCU-IF-001` binds profiles per PDU and requires SWC-level return-code checks, not mere transformer configuration.
4. **ISO 14229-1:2026 security services and UN R156.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI certificate exchange APCE or challenge-response ACR) as distinct services; `REQ-PT-VCU-SEC-003` selects `0x29` preferred with `0x27` legacy fallback. OTA A/B slot activation is inhibited in `READY`/`HV_PRECHARGE` *(assumption)* with anti-rollback per UN R156 01 series (in force 2026-06-04).
5. **SOTIF and goal-derived ASIL (`G-01`).** [ISO 21448:2022](https://www.iso.org/standard/77490.html) covers hazards without E/E fault, such as correct but inappropriate torque or regen on low-adhesion or low-temperature roads; `ATP-VCU-004` requires scenario coverage. [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) assigns ASIL to safety goals, so all `VCU` ASIL-D labels remain *(illustrative pending OEM HARA)*.
6. **Catalogue deviations and calibration ledger.** Catalogue row `WEB-B VCU` lists `EDGE-LOCAL` / `AURIX TC4x` / `CAN FD, SOME/IP` / `ASIL-D` / `SHARED`, consistent with `G1`/`G4`, but does not specify: (a) that SOME/IP is supervisory-only (`G-11`); (b) fast/slow `EXP_AIPowertrain` path semantics; (c) per-PDU E2E profile and Freshness Manager ownership (`G-13`); (d) µA-class standby versus mA quiescent (`G-14`). Open calibration ledger: `PedalDelta_Max_Pct`, `PedalDebounce_ms`, `TorqueTolerance_Nm`, `FastSlowSplit_Gradient_NmPerMs`, `HpcPolicy_Timeout_ms`, `MessageAge_Timeout_ms`, `AuthFail_Threshold` and bus-load cap *(all illustrative)* require OEM HARA, MIL/SIL/HIL torque-tolerance traces and network timing analysis before production approval.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
3. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
4. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
5. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
6. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
7. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture (Signal-to-Service Translation) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
8. AUTOSAR — Adaptive Platform overview — https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-26)
9. AUTOSAR AP R24-11 — Requirements on Communication Management — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf (accessed 2026-12-26)
10. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
11. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
12. AUTOSAR FO R24-11 — Technical Report on AUTOSAR Features (FO_TR_FEAT_00105 Powertrain) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
13. SAE 2023-01-0548 — Mitigating Unintended Acceleration and Deceleration Hazards by Defining Drive Torque Command Tolerance Criteria — https://www.sae.org/articles/mitigating-unintended-acceleration-deceleration-hazards-defining-drive-torque-command-tolerance-criteria-commercial-truck-electric-motor-propulsion-control-systems-2023-01-0548 (accessed 2026-12-26)
14. UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
15. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
16. VDA QMC — Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
