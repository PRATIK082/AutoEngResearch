# SWC-PT-TC-PROT

**Parent ECU:** `ECU-PT-TC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tc.md).

### 6.4 `SWC-PT-TC-PROT` — `CompProt_SW` — Anti-Surge, Overspeed and Thermal Protection

**ASIL:** B *(illustrative)* · **Responsibility:** enforce compressor speed, surge margin and turbine inlet temperature limits independently of `BoostCtl_SW`, overriding actuator position to passive-safe and notifying `ECU-PT-ECM`/`ECU-PT-PCM` for torque derate. · **Partition:** ASIL-B 20 ms *(illustrative)* protection task.

#### Block architecture

```mermaid
flowchart LR
    subgraph SENS["Protection sensors"]
        COMPSPD["Compressor speed"]
        TIT["Turbine inlet temperature"]
        BOOST["Boost and inlet pressure"]
    end
    subgraph LIM["Envelope checks"]
        SURGE["Surge and choke margin"]
        OVERSPD["Compressor overspeed"]
        THERM["Turbine temperature"]
    end
    subgraph ACT["Override"]
        ARB["Protection arbiter"]
        SAFE["Passive safe open"]
        NOTIFY["PCM derate request"]
    end
    COMPSPD --> SURGE --> ARB
    COMPSPD --> OVERSPD --> ARB
    TIT --> THERM --> ARB
    BOOST --> SURGE
    ARB --> SAFE
    ARB --> NOTIFY
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["CompOverspeed_Run 20 ms"] --> VAL["Speed temp and pressure valid"]
    VAL -->|no| SAFE["Passive safe open and notify PCM"]
    VAL -->|yes| OVSP["Compressor speed below map limit"]
    OVSP -->|no| SAFE
    OVSP -->|yes| SURGE["Operating point inside surge and choke band"]
    SURGE -->|no| OPEN["Open vanes wastegate to recover margin"]
    SURGE -->|yes| TEMP["Turbine temperature below limit"]
    TEMP -->|no| OPEN
    TEMP -->|yes| PASS["Allow BoostCtl position"]
    OPEN --> NOTIFY["Request PCM boost and torque derate"]
    SAFE --> DEM["Report P1A51 and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "Speed temp and pressure sensors"
    participant PROT as "CompProt_SW"
    participant ACT as "Actuator driver"
    participant ECM as "ECU PT ECM or PCM"
    participant DEM as "Dem and DCM"
    SENS->>PROT: "Compressor speed turbine temp boost"
    alt envelope breach or sensor invalid
        PROT->>ACT: "Override to passive safe open"
        PROT->>ECM: "Boost cap and torque derate request"
        PROT->>DEM: "P1A51 compressor protection DTC"
    else inside envelope
        PROT->>PROT: "Grant position authority to BoostCtl_SW"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> MARGIN_CAP : surge_or_thermal_margin_narrow
    MARGIN_CAP --> NORMAL : margin_recovered
    MARGIN_CAP --> PROTECT_TRIP : overspeed_or_temperature_breach
    NORMAL --> PROTECT_TRIP : sensor_invalid
    PROTECT_TRIP --> NORMAL : service_reset_and_envelope_verified
```

| Aspect | Specification |
|---|---|
| Inputs | Compressor speed sensor/estimate, turbine inlet temperature, boost and inlet manifold pressure, sensor validity flags |
| Outputs | Protection position override, passive-safe output, `P1A51` Dem event, torque/boost derate request to `ECU-PT-ECM`/`ECU-PT-PCM` |
| Scheduling | 20 ms *(illustrative)* ASIL-B cyclic; 200 ms FTTI *(illustrative)*; WCET 1.2 ms *(assumption)* |
| Calibration | Compressor speed limit map, surge/choke margin curves, turbine temperature limit and derate slope — all *(illustrative)* |
| Failure modes | Speed sensor drift, thermocouple open, map extrapolation outside calibrated engine speed, false surge on rapid tip-out |
| DTC / UDS | `P1A51` Compressor overspeed protection *(illustrative)*, `P0234` overboost *(mirror)*, `P0299` underboost *(mirror)*; DID `0xF40F` |

**Implements:** `SWE1-TC-001`, `REQ-PT-TC-SAF-001`, `REQ-PT-TC-PERF-002`. **Status**: Approved *(pending calibration sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0299` | Turbocharger/boost underboost | `BoostCtl_SW`, `WastegateDiag_SW` | Boost inhibit mirror; torque derate by PCM | `0x19`, mirror to PCM |
| `P0234` | Turbocharger overboost | `CompProt_SW`, `BoostCtl_SW` | Passive-safe open actuator; PCM torque derate | `0x19`, freeze frame |
| `P0243` | Turbocharger wastegate solenoid circuit | `WastegateDiag_SW` | De-energise actuator driver | `0x19`, RID `0x0307` in `SERVICE` |
| `P2563` | Turbocharger boost control position sensor performance | `WastegateDiag_SW` | Passive-safe open actuator | `0x19`, `0x22` DID `0xF40F` |
| `P1A51` | Compressor overspeed or surge protection trip *(illustrative)* | `CompProt_SW` | Passive-safe open; PCM boost/torque derate | `0x19`, freeze frame |
| `U0100` | Lost communication with `ECU-PT-ECM`/`ECU-PT-PCM` | `ZcuHeartbeat_SW` | Fail-silent; passive-safe actuator | `0x19`, `0x14` |
| `U0141` | Lost communication with `ZCU-FR` heartbeat *(illustrative)* | `ZcuHeartbeat_SW` | Passive-safe actuator; mirror to PCM | `0x19` |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **OBD boost monitoring belongs to the homologated emissions ECU.** [UN R154 [2026/1130] Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) §3.10.3 defines the emission control system around the electronic engine management controller, and §3.3.4(d) requires monitoring of boost pressure and inlet manifold pressure. [UN R83](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) §4.10 requires OBD/IUPR data readily available without encryption. `ECU-PT-TC` therefore mirrors `P0299`/`P0234` and readiness data to `ECU-PT-ECM`/`ECU-PT-PCM` but never asserts MIL directly (web-evidence G-03). UN R180 Annex 5 vehicle-user warnings and inducement (EEEDWS, [Supplement 1 ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf)) likewise remain with the homologated emissions controller; `ECU-PT-TC` supplies boost/duty-cycle evidence only.
2. **Zonal hosting is a G2 timing/FFI decision, not a safety downgrade by convenience.** [D1 domain §1](../domains/01-powertrain-propulsion.md) assigns `TC` to `ZCU-FR` with 50–300 ms *(illustrative)* response tolerance and ASIL-B *(illustrative)*, and forbids ZCU delegation of ASIL-D torque or contactor authority (`REQ-PT-SAF-007`). `CompProt_SW` closes only the mechanical boost envelope; torque derate is issued by `ECU-PT-ECM`/`ECU-PT-PCM`.
3. **ASIL is a property of a safety goal.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) and [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) require goal-derived ASIL and documented coexistence. Catalogue `ASIL-B` for `ECU-PT-TC` is *(illustrative)* pending OEM HARA on overboost and compressor overspeed.
4. **LIN/CAN FD E2E profile selection is payload-driven and optional.** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) specifies Profile 11 for 8-byte classic CAN and Profile 4 for larger CAN FD payloads, with an E2E CRC distinct from the link CRC; LIN 2.2A provides its own checksum, so a rolling counter is added at the application layer per `REQ-PT-IF-002`. E2E and SecOC are optional AUTOSAR features, selected per PDU (web-evidence G-13).
5. **UDS `0x27` vs `0x29` in ISO 14229-1:2026.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) §9.4 defines `0x27` SecurityAccess and §9.6 defines `0x29` Authentication (APCE/ACR); both are supported in the zonal diagnostics partition with distinct security-event logging.
6. **Contradictions and open calibration ledger.** The catalogue lists `ECU-PT-TC` as `USER-06` / `ZCU-FR` / `S32K3` / `LIN / CAN FD` / `ASIL-B` / `ZCU`, consistent with `G2`, but does not allocate: (a) a dedicated LIN actuator power supply independent of QM zonal loads; (b) the OBD/IUPR mirror interface and monitoring maturity ownership split with `ECU-PT-ECM`/`ECU-PT-PCM`; (c) compressor speed sensor or estimator ownership; (d) ZCU-FR CPU/LIN interference budget under simultaneous body actuation. Open calibration items requiring signed OEM/supplier data: boost target/position tolerance, feed-forward enthalpy map, PI gains, end-stops and slew rate, stall debounce, overboost/overspeed FTTI (illustrative 200 ms vs 50–300 ms zonal window), compressor surge/choke curves, turbine temperature limit and actuator quiescent/peak current — all *(illustrative)* before production `**Status**: Approved` sign-off.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
3. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
4. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
5. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
6. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
7. UNECE, UN Regulation No. 154 [2026/1130], §3.10.3 and Annex C5 — https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf (accessed 2026-12-26)
8. UNECE, UN Regulation No. 83 (R083r5am17e), §4.10 OBD — https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf (accessed 2026-12-26)
9. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
10. UNECE, UN R156 software updates and SUMS — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
