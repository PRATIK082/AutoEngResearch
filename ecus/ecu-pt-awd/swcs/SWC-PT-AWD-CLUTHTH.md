# SWC-PT-AWD-CLUTHTH

**Parent ECU:** `ECU-PT-AWD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-awd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-awd.md).

### 6.4 `SWC-PT-AWD-CLUTHTH` — Clutch Thermal Model, Actuator Potential and Fail-Safe

**Responsibility:** estimate wet-clutch temperature from slip power and coolant/ambient; compute actuator potential (maximum transferable `MDiff` governed by thermal and wear limits); enforce independent hardware current cutoff. **Partition:** AUTOSAR CP R24-11 `ASIL-B/D` *(illustrative)* SWC. **Contract:** inputs `WhlSlip_RPM`, `Awd_MdiffCmd_nm`, `ClutchTemp_degC`, `DriverCurrent_A`; outputs `Awd_ActuatorPotential_nm`, `Awd_ThermalDerate_b`, `Awd_HwCutoffReq_b`.

```mermaid
flowchart LR
  SLIP["Slip speed and MDiff"] --> LOSS["Slip power loss model"]
  TEMP["Clutch temperature sensor"] --> EST["Thermal estimator"]
  LOSS --> EST
  EST --> POT["Actuator potential solver"]
  POT --> OUT["Awd_ActuatorPotential_nm"]
  CUR["Current readback"] --> CUT["Overcurrent and thermal trip"]
  CUT --> HW["Independent hardware cutoff"]
```

```mermaid
flowchart TD
  RUN["ClutchTherm_Run 10 ms"] --> SENS["Temp and current plausible"]
  SENS -->|no| SAFE["Actuator potential zero and hardware cutoff"]
  SENS -->|yes| TRIP["Temperature or current above hard trip"]
  TRIP -->|yes| SAFE
  TRIP -->|no| DER["Compute derated potential"]
  DER --> PUB["Publish potential and derate flag"]
  SAFE --> DTC["Report P1A32 and passive coupling request"]
```

```mermaid
sequenceDiagram
  participant VEC as "SWC PT AWD VECTQ"
  participant SWC as "SWC PT AWD CLUTHTH"
  participant HW as "Hardware current cutoff"
  VEC->>SWC: "MDiff and slip speed"
  SWC->>SWC: "Slip power loss and thermal estimate"
  alt thermal or overcurrent trip
    SWC->>HW: "Hardware cutoff request"
    SWC->>VEC: "Actuator potential zero"
  else within envelope
    SWC->>VEC: "Derated actuator potential"
  end
```

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `U0100` | Lost communication with `ECU-PT-VCU` | `SWC-PT-AWD-ESCARB` | `MDiff = 0`, passive coupling | `0x19`, freeze frame |
| `U0122` | Lost communication with `ECU-CH-VDC` / ESC | `SWC-PT-AWD-YAWPLAUS`, `SWC-PT-AWD-ESCARB` | `MDiff = 0`, honor last verified ESC limit until timeout then passive | `0x19`, `0x27` |
| `C0035` / `C0040` | Left-front / right-front wheel-speed sensor circuit *(SAE J2012 class)* | `SWC-PT-AWD-YAWPLAUS` | Inhibit vectoring bias, ESC retains authority | `0x19`, `0x22` |
| `P1A31` | Dual-source yaw plausibility divergence *(illustrative manufacturer-specific)* | `SWC-PT-AWD-YAWPLAUS` | Yaw veto, `MDiff = 0` | `0x19`, `0x22` DID `0xF4A2` |
| `P1A32` | Clutch overtemperature / actuator potential zero *(illustrative)* | `SWC-PT-AWD-CLUTHTH` | Derate then passive coupling | `0x19`, `0x31` RID `0x0401` |
| `P1A33` | ESC/VLC limit contradiction or arbitration fault *(illustrative)* | `SWC-PT-AWD-ESCARB` | Minimum-risk `MDiff = 0` | `0x19`, freeze frame |
| `P1A34` | Clutch current readback / driver mismatch *(illustrative)* | `SWC-PT-AWD-VECTQ` | Dual-inverted disable, hardware cutoff | `0x19`, `0x29` |

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-16 closure — ESC priority arbitration.** The D1 web-evidence flags that `ECU-PT-AWD` ASIL-D with yaw-rate input from `ECU-CH-VDC` omits explicit ESC priority arbitration and dual-source yaw plausibility, and that torque vectoring must honor `EscTqCluPtMaxFast` / MSR requests [S-15]. This dossier resolves it in `SWC-PT-AWD-ESCARB` and `SWC-PT-AWD-YAWPLAUS`: fixed precedence ESC fast > VLC > ESC slow > VCU/driver > AWD bias, explicit fail-silent on missing ESC frames (never interpreted as "ESC inactive"), and yaw veto on dual-source divergence. AUTOSAR [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) §6.3.5 shows two-level min/max arbitration in the PTC but explicitly does **not** standardise arbitration behaviour, so OEM calibration sign-off of the precedence table remains mandatory *(assumption)*. AUTOSAR [AUTOSAR_CP_EXP_AIChassis.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIChassis.pdf) §4.12 confirms `DtTqDistbn` contains hang-on coupling, active differential and torque vectoring device control with `MDiff` sign convention and actuator potential, while excluding setpoint calculation (retained in `ECU-PT-VCU`/ESC).
2. **ASIL is goal-based, not product-based (`G-01`).** ISO 26262-3 [S-01][S-02] assigns ASIL to safety goals; `ASIL-D` in the catalogue is *(illustrative pending OEM HARA)*. Sourced examples for unwanted propelled-wheel torque give FTTI <= 60 ms [S-03], inverter command plausibility 200 ms [S-05] and user-specified inverter SG1 750 ms [S-04]; `REQ-PT-AWD-PERF-002` uses the 60 ms example as an *illustrative architecture budget* until the OEM FTTI split among VCU, ESC and clutch actuators is signed off.
3. **Networking and security reality (`G-11`, `G-13`).** Powertrain application interfaces are a Classic Platform optional feature [S-20]; no SOME/IP message may close the yaw or torque loop. E2E Profile 4/11 selection depends on PDU length, with 12-byte header overhead for Profile 4 [S-17][S-46], and SecOC MAC+freshness is PDU-scoped and optional [S-18]; fail-silent rejection of invalid MAC is required by `REQ-PT-AWD-SEC-003`. CAN FD CRC is 17-bit for payloads <= 16 B and 21-bit above [S-44], and E2E CRC must differ from the link CRC.
4. **SOTIF and diagnostic scope.** ISO 21448:2022 covers hazards without E/E fault, addressed by `HAZ-AWD-002` and `UC-AWD-07`; split-µ threshold and actuator-potential curves are OEM calibration *(illustrative)*. SAE J2012:202509 [S-26] and ISO 15031-6 [S-27] anchor `U0100`, `U0122`, `C0035`/`C0040`; `P1A3x` are manufacturer-specific *(illustrative)*. ISO 14229-1:2026 distinguishes `0x27` SecurityAccess from `0x29` Authentication.
5. **Open calibration ledger.** `Awd_EscConflictDebounce_ms`, `Awd_YawDelta_deg_per_s`, `Awd_ModelResidual_deg_per_s`, `Awd_ClutchDerateStart_degC`, `Awd_ClutchTrip_degC`, `Awd_StallCurrent_A`, `Awd_PassiveCoupling_pct`, `Awd_SportBias_Nm` and `Awd_TaskCycle_ms` require OEM HARA, ESC/VDC supplier interface control document and vehicle dynamics sign-off. All are *(illustrative)* or *(assumption)* pending that evidence.

---

## 9. References

All sources accessed **2026-12-26**:

1. AUTOSAR CP R25-11, Explanation of Application Interfaces of the Powertrain Engine Domain (§6.3.5 PTC arbitration) — https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
2. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
3. AUTOSAR CP R23-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
4. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Chassis Domain (§4.12 `DtTqDistbn`) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIChassis.pdf (accessed 2026-12-26)
5. AUTOSAR, Standardized Application Interfaces (powertrain torque port ranges and semantics) — https://www.autosar.org/standards/classic-platform/application-interfaces/interfaces (accessed 2026-12-26)
6. ISO 26262-3:2018, Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
7. ISO 26262-6:2018, Product development at the software level — https://www.iso.org/standard/68388.html (accessed 2026-12-26)
8. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
9. ISO 21448:2022, Safety of the intended functionality — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
10. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
11. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
12. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
13. AUTOSAR FO R24-11, Technical Report on AUTOSAR Features (FO_TR_FEAT_00105) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
14. CAN in Automation (CiA), CAN FD: the basic idea — http://can-cia.org/can-knowledge/can-fd-the-basic-idea (accessed 2026-12-26)
15. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
16. ISO 13400, Diagnostic communication over Internet Protocol (DoIP) — https://www.iso.org/standard/77404.html (accessed 2026-12-26)
17. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
18. ISO 15031-6:2015, Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html (accessed 2026-12-26)
19. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
20. UNECE UN Regulation No. 156 (01 series) — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
21. UNECE UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
22. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
23. [D1 web-evidence corpus](../web-evidence/01-powertrain-propulsion.md) `[S-01]`..`[S-05]`, `[S-15]`..`[S-20]`, `[S-26]`, `[S-32]`..`[S-33]`, `[S-44]`..`[S-46]` (accessed 2026-12-26)
