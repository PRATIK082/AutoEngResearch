# SWC-PT-HCU-MON

**Parent ECU:** `ECU-PT-HCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hcu.md).

### 6.5 `SWC-PT-HCU-MON` — `TorqueMonitor_SW` — Independent Total Torque and SOTIF Monitor

**ASIL:** D *(illustrative)* · **Responsibility:** independently verify that commanded and delivered total driveline torque stay within the driver-allowed envelope, including intended-functionality (SOTIF) mismatches; command safe state without relying on `TorqueSplit_SW`. · **Partition:** ASIL-D independent 5 ms *(illustrative)* monitor core.

#### Block architecture

```mermaid
flowchart LR
    subgraph MEAS["Independent path"]
        PED["Dual pedal channels"]
        ACTTQ["Engine ISG MCU actual torque"]
        VEH["Vehicle speed and accel"]
    end
    subgraph CHK["Monitors"]
        DIV["Pedal divergence check"]
        ENV["Driver allowed envelope"]
        SUM["Total torque sum check"]
    end
    subgraph SAFE["Safe reaction"]
        ZERO["Total torque zero and fuel cut"]
        DEM["Dem and freeze frame"]
    end
    PED --> DIV --> ENV
    ACTTQ --> SUM
    VEH --> ENV
    ENV --> SUM
    DIV --> ZERO
    SUM --> ZERO
    ZERO --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["TotalTorqueMon_Run 5 ms"] --> E2E["All E2E and SecOC statuses valid"]
    E2E -->|no| SAFE["Total torque zero and fuel cut"]
    E2E -->|yes| PEDCHK["Dual pedal divergence below limit"]
    PEDCHK -->|no| SAFE
    PEDCHK -->|yes| ENVL["Actual total torque within driver allowed envelope"]
    ENVL -->|no| SAFE
    ENVL -->|yes| ADH["Low adhesion and SOTIF torque margin respected"]
    ADH -->|no| DERATE["Cap torque to stability margin"]
    ADH -->|yes| OK["Service WdgM logical supervision"]
    DERATE --> DEM["Log SOTIF limit event"]
    SAFE --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PED as "Dual pedal sensors"
    participant ACT as "ECM ISG and MCU"
    participant MON as "TorqueMonitor_SW"
    participant VCU as "ECU PT VCU"
    participant DEM as "Dem and DCM"
    PED->>MON: "Independent dual pedal channels"
    ACT->>MON: "Actual engine ISG motor torque"
    alt divergence or envelope violation
        MON->>ACT: "Total torque zero and fuel cut"
        MON->>VCU: "Propulsion unavailable"
        MON->>DEM: "P1A41 or P2138 with freeze frame"
    else within envelope
        MON->>MON: "Update WdgM logical supervision"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> MONITOR
    MONITOR --> SOTIF_CAP : adhesion_or_soc_margin_reduced
    SOTIF_CAP --> MONITOR : margin_recovered
    MONITOR --> SAFE_STATE : pedal_divergence_or_torque_excess
    SOTIF_CAP --> SAFE_STATE : cap_not_honoured
    SAFE_STATE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Independent dual pedal channels, actual engine/ISG/MCU torque, vehicle speed/acceleration, adhesion estimate, E2E status |
| Outputs | Independent total-torque-zero request, fuel/ignition cut escalation, `PropulsionUnavailable_Flag`, Dem freeze frame |
| Scheduling | 5 ms *(illustrative)* ASIL-D cyclic; 60 ms FTTI *(illustrative)* reaction budget; WCET 1.2 ms *(assumption)* |
| Calibration | Pedal divergence *(illustrative 5 percent / 20 ms)*, driver-allowed torque envelope, adhesion margin, SOTIF cap hysteresis |
| Failure modes | Correlated pedal fault, torque reporting bias, low-adhesion false positive, actuator lag beyond FTTI |
| DTC / UDS | `P1A41` Torque split divergence *(illustrative)*, `P2138` Pedal correlation *(illustrative)*, `P0606`, `U0100`; freeze frame with all three torque contributions |

**Implements:** `SWE1-HCU-001`, `REQ-PT-HCU-SAF-001`, `REQ-PT-HCU-SAF-003`. **Status**: Approved *(pending HARA and SOTIF sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P1A41` | Total torque or split divergence beyond driver-allowed envelope *(illustrative)* | `TorqueSplit_SW`, `TorqueMonitor_SW` | Total torque zero, fuel cut, propulsion unavailable | `0x19`, freeze frame |
| `P1A42` | Hybrid restart abort or crank timeout *(illustrative)* | `RestartState_SW` | ISG/starter torque zero, engine stop, start inhibited | `0x19`, RID `0x0306` in `SERVICE` |
| `P1A43` | Fuel-cut read-back mismatch *(illustrative)* | `FuelCutSup_SW` | Hard cut escalation, torque zero | `0x19`, `0x22` |
| `P0A93` | Thermal derate performance insufficient | `EnergyArb_SW`, `TorqueSplit_SW` | Battery-first power cap, regen reduction | `0x19`, `0x22` |
| `P2138` | Dual pedal position correlation *(illustrative)* | `TorqueMonitor_SW` | Torque zero, inhibit start | `0x19`, freeze frame |
| `U0100` | Lost communication with `ECU-PT-VCU` / `ECM` | `TorqueSplit_SW`, `FuelCutSup_SW` | Hold last valid local cap then torque zero on timeout | `0x19`, `0x14` |
| `U0293` | Lost communication with `ECU-PT-BMS` | `EnergyArb_SW`, `TorqueSplit_SW` | Discharge/regen cap zero, propulsion unavailable | `0x19` |
| `B1A02` | HPC advisory policy freshness timeout *(illustrative)* | `EnergyArb_SW` | Last valid local policy, no propulsion loss | `0x19`, security/audit log |

---

## Reality Cross-Check

- **HVIL / active-discharge handoff failure point (`VLP-016`):** `ECU-PT-HCU` splits combustion and electric torque only while `ECU-PT-HV-JB` / `ECU-PT-BMS` report HVIL closed and active discharge confirmed; HVIL open, contactor weld, pyrofuse firing or active-discharge failure shall force electric split torque to zero, request engine-only limp where permitted, and inhibit `READY_HEV` restart. The hard-wired crash/HV-inhibit path from `ECU-CH-SRS` / `ECU-CH-CRASH` to `ECU-PT-HV-JB` bypasses HCU software and survives 12 V eFuse loss (`P0-5` in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md)).
- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **Supervisory controllers issue setpoints; local controllers enforce their own limits.** [Hybrid truck control system development](https://grizzle.robotics.umich.edu/files/03TB-451.pdf) documents supervisory powertrain controllers sending setpoints at each sampling time to local subsystem controllers that enforce their own constraints. `TorqueSplit_SW` therefore issues setpoints rather than directly actuating injectors or inverter gates, and each local ECU (`ECM`/`PCM`, `ISG`, `MCU`) retains its own safety monitors.
2. **Three-level monitoring and ASIL decomposition are established hybrid safety patterns.** Public [P2 hybrid e-motor drive functional safety work](https://doi.org/10.4271/2015-01-0261) applies ASIL decomposition between main functionality and monitoring, adopting a three-level monitoring 1oo1D architecture with torque monitoring as the functional-level example; [SAE 2012-01-0032](https://doi.org/10.4271/2012-01-0032) and [SAE 2025-01-8579](https://doi.org/10.4271/2025-01-8579) describe torque-monitoring and driver-allowable-torque design for hybrid/electric powertrains. `TorqueMonitor_SW` follows this pattern, with FTTI still OEM-specific.
3. **FTTI values differ by an order of magnitude across public examples.** [AURIX TC3xx functional safety documentation](https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449) cites FTTI <= 60 ms for unwanted propelled-wheel torque, while [traction-inverter safety analysis](https://www.ti.com/lit/an/sdaa370/sdaa370.pdf) gives an example 750 ms SG1 FTTI and [inverter safety concept](https://my.avnet.com/wcm/connect/92417d33-6cd6-430b-a1f1-ed57de62c17a/nxp-whitepaper-High-VoltageInverterSafetySystemConceptforISO26262.pdf?MOD=AJPERES) gives 200 ms FSR examples. HCU's illustrative 60 ms budget is therefore a *design placeholder* requiring reconciliation with `ECU-PT-VCU`, `ECU-PT-MCU` and `ECU-PT-BMS` in the OEM HARA and worst-case timing analysis (web-evidence item 1 and G-10).
4. **ISO 21448:2022 covers intended-functionality hazards.** [ISO 21448:2022](https://www.iso.org/standard/81748.html) addresses hazards arising from intended functionality without E/E malfunction; low-adhesion or low-SOC split decisions are therefore analysed under `REQ-PT-HCU-SAF-003` and `ATP-HCU-003` separately from ISO 26262 fault assumptions.
5. **AUTOSAR powertrain interfaces are CP; SOME/IP is supervisory.** [AUTOSAR FO TR Features](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf) classifies Powertrain as a Classic Platform feature and [AP Communication Management requirements](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf) require SOME/IP, SOME/IP-SD and E2E as independent layers. `REQ-PT-HCU-IF-004` and `REQ-PT-HCU-IF-003` enforce that no SOME/IP message closes the torque or restart loop (web-evidence G-11/G-15).
6. **UDS `0x27` vs `0x29` distinction.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) keeps `0x27` SecurityAccess (§9.4) and `0x29` Authentication (§9.6, APCE/ACR) as separate services; `REQ-PT-HCU-SEC-003` maps them accordingly.
7. **Contradictions and open calibration ledger.** The catalogue lists `ECU-PT-HCU` as `USER-04` / `EDGE-LOCAL` / `AURIX TC3x` / `ASIL-D` / `EDGE`, consistent with `G1`/`G4`, but does not allocate: (a) the mutual-exclusion authority contract with standalone `ECU-PT-SSS` and `ECU-PT-VCU`; (b) crash/rollover hard-cut interface to `ECU-CH-CRASH`/`ECU-SY-SAFE`; (c) an adhesion estimator source for SOTIF split limits; (d) OBD/MIL ownership split in hybrid variants. Open calibration items requiring signed OEM data: hybrid topology (P0/P2/P3/power-split), SOC assist/charge thresholds, pedal divergence and driver-allowed torque envelope, 60 ms vs 200/750 ms FTTI reconciliation, crank guard SOC/12 V floors and timeout, regen low-speed/low-temperature taper, advisory fallback timer and standby/quiescent target — all *(illustrative)* before production `**Status**: Approved` sign-off.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
3. ISO 21448:2022, Road vehicles — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/81748.html (accessed 2026-12-26)
4. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
5. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
6. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
7. AUTOSAR FO R24-11, Technical Report on AUTOSAR Features — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
8. AUTOSAR AP R24-11, Requirements on Communication Management — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf (accessed 2026-12-26)
9. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
10. SAE 2015-01-0261, Functional Safety Development of E-motor Drive System for PHEV — https://doi.org/10.4271/2015-01-0261 (accessed 2026-12-26)
11. SAE 2012-01-0032, Functional Safety for Hybrid and Electric Vehicles — https://doi.org/10.4271/2012-01-0032 (accessed 2026-12-26)
12. SAE 2025-01-8579, Research on Torque Management Safety Monitoring Control for Hybrid Vehicles — https://doi.org/10.4271/2025-01-8579 (accessed 2026-12-26)
13. University of Michigan, Control System Development for an Advanced-Technology Medium-Duty Hybrid Electric Truck — https://grizzle.robotics.umich.edu/files/03TB-451.pdf (accessed 2026-12-26)
14. Infineon, AN0001 AURIX TC3xx functional safety in a nutshell — https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449 (accessed 2026-12-26)
15. Texas Instruments, Towards Functional Safety in Traction Inverters (sdaa370) — https://www.ti.com/lit/an/sdaa370/sdaa370.pdf (accessed 2026-12-26)
16. NXP, High-Voltage Safety Concept for Inverter System whitepaper — https://my.avnet.com/wcm/connect/92417d33-6cd6-430b-a1f1-ed57de62c17a/nxp-whitepaper-High-VoltageInverterSafetySystemConceptforISO26262.pdf?MOD=AJPERES (accessed 2026-12-26)
17. UNECE, UN R156 software updates and SUMS — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
