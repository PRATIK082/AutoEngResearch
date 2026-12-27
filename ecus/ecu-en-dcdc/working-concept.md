# ECU-EN-DCDC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-dcdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-dcdc.md).

## 1. ECU working concept, placement gates and envelope

### 1.1 Working concept

`ECU-EN-DCDC` is the primary regulated 12 V nominal energy source in an electrified vehicle (12 V Code A window per [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26). It converts traction HV DC (via `ECU-PT-HV-JB`) across a reinforced galvanically isolated power stage into a controlled low-voltage rail feeding `ECU-EN-EFUSE` distribution channels, the 12 V battery through `ECU-EN-IBS`, and `PWR-LV-CRITICAL` loads (braking, steering, egress, crash and safety supervisor). Unlike a charger, its control loop must survive **cranking and load-dump dips on the LV side**, **HV contactor opening on the HV side**, and **isolation degradation across the barrier**, all without depending on Ethernet or a central compute partition.

The working concept is a two-tier loop. **Fast local loop (G1):** an ASIL-D safety MCU class *(illustrative)* samples HV DC-link voltage, LV bus voltage, LV output current and isolated-stage temperature, executes a 1 ms *(illustrative)* digital voltage/current regulator with soft-start and current limiting, and drives an independent hardware gate-off path. **Envelope and supervisory loop:** `SWC-EN-DCDC-LIM` checks HV/LV isolation, HVIL state and analog plausibility; `SWC-EN-DCDC-PROT` implements power-mode, limp-home and staged shedding coordination; `SWC-EN-DCDC-DIAG` handles Dem/UDS, SecOC/E2E and authenticated calibration. On any safety-relevant violation the ECU drives its own gate-driver disable within the allocated FTTI and asserts a hard-wired safe-state request to `ECU-SY-SAFE` / `ECU-PT-HV-JB`, preserving `PWR-LV-CRITICAL` from the 12 V battery rather than commanding a software-only request through the HPC.

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-DCDC` | Consequence |
|---|---|---|
| `G1` | **Pass / dominant.** Hard real-time isolated power-stage regulation and FTTI-bounded gate-off (< 20 ms *(illustrative)*) must execute locally with no Ethernet dependency. | Retained on `EDGE-LOCAL`; safety loop and gate-off are ECU-local. |
| `G2` | **No migration.** Zone controllers (`ZCU-*`) own downstream eFuse channels and regional I/O; the high-current isolated HV-to-LV stage and HV-side sensing stay at the HV edge. | `ECU-EN-EFUSE` consumes regulated LV rail; it does not host the converter power stage. |
| `G3` | **Non-safety centralisation only.** `ECU-EN-PWR` on `HPC-CENTRAL` publishes vehicle power-mode and load-shed policy over SOME/IP; `ECU-EN-TSUP` publishes coolant/thermal ceilings. | Consumed as advisory/bounded setpoints with E2E and local plausibility; never used as the sole G1 trip path. |
| `G4` | **Shared independent supervision.** Hard-wired HV shutdown and HVIL handoff with `ECU-SY-SAFE`, `ECU-PT-BMS` and `ECU-PT-HV-JB`; dual-inverted safety-enable storage inside the ECU. | Independent monitor can force gate-off even if the primary regulation core fails. |
| `G5` | **Dedicated retention criterion.** A certified isolated power-stage control/soft-start algorithm is retained on dedicated hardware to avoid recertification on migration *(assumption)*. | Software calibration is versioned and CRC-protected; OTA updates are A/B staged with rollback per `REQ-EN-SEC-004`. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host | `EDGE-LOCAL` | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D6 row |
| SoC / compute class | ASIL-D safety MCU class with lockstep core, independent safety monitor, isolated high/low-side gate-driver interface and reinforced HV-LV barrier *(illustrative)* | Generic class only; no part number mandated. Catalogue states "MCU + power stage" |
| Stack | AUTOSAR Classic Platform (CP), CAN FD with E2E and SecOC, UDS ISO 14229 over ISO 15765-2 / DoIP gateway, Dem/Dcm, FTTI-local hardware gate-off | [D6 domain derivation](../domains/06-energy-charging-thermal.md) §6; [AUTOSAR CP E2E Library](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 |
| HV input range | 250–450 V DC (400 V class) or 550–900 V DC (800 V class) *(assumption)*; galvanic isolation resistance >= 100 Ohm/V DC of working voltage | Voltage classes *(assumption)*; isolation threshold from [UN R100 05 series](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) para 5.1.3.1, accessed 2026-12-26 |
| LV supply / output window | 12 V nominal; functional status class A over Code A 6–16 V DC; transient overvoltage 18 V / 400 ms; load-dump pulses per ISO 16750-2 4.6.4 | [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) Tables 3 and 6 + clause 4.6.4, accessed 2026-12-26 |
| Power / efficiency | 3 kW peak, 1.5 kW continuous *(illustrative)*; peak efficiency 92–96% *(illustrative)*; output current limit and I2T derate *(illustrative)* | D6 baseline "up to 3 kW" *(illustrative)*; [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.2 |
| Thermal / cooling | Liquid-cooled baseplate; linear derate above 65 C coolant ceiling and hard trip at 95 C power-stage junction *(assumption)*; ISO 16750-4 climatic loads by mounting zone | Derate/trip *(assumption)*; [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26 |
| Timing / safety | Control period 1 ms with WCET <= 400 us *(illustrative)*; FTTI < 20 ms *(illustrative)*; soft-start ramp 50–200 ms *(illustrative)*; parked quiescent equivalent < 0.1 W *(assumption)* | D6 `REQ-EN-PER-001/002/004` and `REQ-EN-SAF-004` |
| Diagnostics / security | UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`/`0x29`, `0x2E`, `0x31`; E2E profile on CAN FD signals; SecOC MAC + freshness on safety-relevant PDUs; authenticated calibration CRC | [AUTOSAR CP Dcm SWS R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [SecOC SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) accessed 2026-12-26 |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | Enabled; primary 12 V source during drive and DC charging *(assumption)* | 3 kW peak *(illustrative)*; V2L inactive; aggressive parked quiescent target |
| `VAR-PSUV-001` | Enabled; 12 V rail held while V2L/V2G export and auxiliary loads are active *(assumption)* | Higher continuous auxiliary allocation *(assumption)*; export-interlock handshake with `ECU-EN-V2L` |
| `VAR-CVAN-001` | Enabled; optional 24 V LV bus derivation and commercial-duty thermal profile *(assumption)* | 24 V Code E–H electrical qualification per [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; derate map variant |

### 1.5 ECU placement and power-path block architecture

Traces `SYS-EN-001`, `ARCH-EN-HW-001`, `REQ-EN-IF-002`, `REQ-EN-SAF-004`.

```mermaid
flowchart LR
    subgraph HV["HV Domain EDGE-LOCAL"]
        PACK["Traction HV REESS"]
        HVJB["ECU-PT-HV-JB Contactors and HVIL"]
        SAFE["ECU-SY-SAFE Hardwired Supervisor"]
    end
    subgraph ECU["ECU-EN-DCDC EDGE-LOCAL G1"]
        HVFE["HV Input Sense and EMI Filter"]
        PSTAGE["Isolated HV to LV Power Stage"]
        LVFE["LV Output Filter and Current Sense"]
        REG["SWC-EN-DCDC-REG"]
        LIM["SWC-EN-DCDC-LIM"]
        PROT["SWC-EN-DCDC-PROT"]
        DIAG["SWC-EN-DCDC-DIAG"]
        GATE["Hardware Gate Driver and Desat"]
        MON["Independent Safety Monitor"]
    end
    subgraph LV["LV Distribution G2 and G3"]
        IBS["ECU-EN-IBS 12V Battery Sensor"]
        EFUSE["ECU-EN-EFUSE Zonal Channels"]
        CRIT["PWR-LV-CRITICAL Brake Steer Egress"]
        PWR["ECU-EN-PWR HPC Power Mode"]
        CACT["CAN FD Bus E2E and SecOC"]
    end
    PACK --> HVJB
    HVJB -->|"HV DC and HVIL state"| HVFE
    HVFE --> PSTAGE
    PSTAGE --> LVFE
    LVFE --> IBS
    LVFE --> EFUSE
    EFUSE --> CRIT
    HVFE --> LIM
    LVFE --> REG
    LVFE --> LIM
    REG --> GATE
    PROT -->|"Power mode and limp-home ceiling"| REG
    LIM -->|"Isolation and plausibility inhibit"| GATE
    MON -->|"Independent gate-off"| GATE
    GATE --> PSTAGE
    GATE -->|"Hardwired trip status"| SAFE
    SAFE -->|"Hardwired HV shutdown"| HVJB
    PWR -->|"SOME/IP power mode advisory"| CACT
    CACT --> DIAG
    DIAG --> PROT
    DIAG --> LIM
```

---
