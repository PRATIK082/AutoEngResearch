# ECU-EN-CCM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ccm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ccm.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-EN-CCM` is the vehicle-side **physical connector and pilot authority** for conductive AC/DC charging. It terminates the IEC 61851-1 control pilot (CP) and Annex B proximity pilot (PP) circuits, the charge-port lock actuator, port thermistor and drain sense, and the HVIL loop segment at the inlet. It publishes validated `cp_state`, `cp_duty`, `pp_state`, `lock_state`, `port_temp` and `hvil_state` over E2E-protected CAN FD and gates the HV junction box (`ECU-PT-HV-JB`) and converter enable chain (`ECU-EN-OBC`, `ECU-EN-WPT`) through local hardware plus `ECU-SY-SAFE`.

IEC 61851-1:2017 defines the CP signal: a nominal 1 kHz PWM within a (1 ± 5) kHz detection window on the CP conductor with voltage states A/B/C/D/E/F, where 5 % duty cycle indicates that digital communication is required before energy supply, 10 %..85 % maps to `D x 0.6 A`, 85 %..96 % maps to `(D - 64) x 2.5 A`, 96 %..97 % maps to 80 A, and duty outside the valid bands commands 0 A ([IEC 61851-1:2017](https://webstore.iec.ch/en/publication/33644), [Annex A preview](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf), accessed 2026-12-26; [SAE J1772-2017 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0402/attachment_1.pdf), accessed 2026-12-26). Annex B specifies PP resistance coding so the vehicle can confirm cable current capability before drawing power.

The CCM is **never** the ISO 15118 application endpoint: `ECU-EN-ISO15118` on `HPC-CENTRAL` implements the vehicle **EVCC** (TLS client) role, using **TLS 1.3 with mutual X.509 authentication for every ISO 15118-20 session** and **TLS 1.2 only for legacy ISO 15118-2 Plug & Charge**; ISO 15118-20 shall never be offered over TLS 1.2 or plaintext ([ISO 15118-20:2022 full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]`, accessed 2026-12-26). The CCM consumes only bounded authorisation/current ceilings from the EVCC stack and enforces them locally against pilot and HVIL predicates. Production-mature **V2L AC export** (~3.6–3.7 kW class, stationary with parking brake and adapter/socket interlock) is a distinct feature from **programme-gated V2G grid export** via ISO 15118-20 `AC_BPT`/`DC_BPT` requiring certified metering, grid-code anti-islanding and SECC interoperability ([D6 web evidence §2.9](../web-evidence/06-energy-charging-thermal.md), accessed 2026-12-26).

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-CCM` | Consequence |
|---|---|---|
| `G1` | **Local fast path retained.** CP/PP sampling, HVIL continuity and port-lock feedback must trip without Ethernet or HPC availability. | Analogue front end and comparator path on the charge-port board at `ZCU-RR`; no HPC dependency for safe state. |
| `G2` | **Pass / dominant.** Physical charge-port I/O, lock motor, thermistor and drain sense are regional `ZCU-RR` functions. | Host `ZCU-RR`; publishes E2E/SecOC CAN FD to `ECU-EN-OBC`, `ECU-EN-WPT`, `ECU-PT-HV-JB`, `ECU-PT-BMS`. |
| `G3` | **Non-safety application session only.** `ECU-EN-ISO15118` (EVCC) negotiates TLS 1.3 / EXI session limits on `HPC-CENTRAL`; `ECU-EN-PWR` supplies power mode. | Advisory signed limits only; never a sole contactor-enable condition. |
| `G4` | **Shared independent supervision.** `ECU-PT-HV-JB` contactor/HVIL cross-check and `ECU-SY-SAFE` hard-wired shutdown independent of CCM software. | Dual-channel HVIL loop and hardware interlock latch-off on disagreement. |
| `G5` | **Dedicated retention criterion.** Certified pilot-decode and lock-control calibration stays on the port ECU to avoid recertification on migration *(assumption)*. | Versioned, CRC-protected calibration with A/B OTA staging. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host / placement | `ZCU-RR`, gate `G2`, adjacent to charge inlet | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) `WEB-A19`; [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) |
| SoC / MCU class | 32-bit automotive safety MCU with lockstep core, HSM, CP/PP ADC + comparator, lock H-bridge, HVIL driver *(illustrative class)* | Catalogue `S32K3`; no vendor part mandated |
| Software stack | AUTOSAR CP: MCAL (ADC, PWM capture, DIO, SPI, CAN FD), E2E, SecOC, Dem/Dcm, WdgM, RTE/VFB; SOME/IP + signal-to-service translation at the `ZCU-RR` ↔ `HPC-CENTRAL` boundary | [D6 domain derivation](../domains/06-energy-charging-thermal.md) §6; `REQ-EN-IF-002..004` |
| CP / PP electrical interface | IEC 61851-1 Annex A CP (1 kHz ± 5 %, ±12 V open circuit, states A–F) and Annex B PP resistance coding; IEC 62196-2/-3 inlet contacts | [IEC 61851-1:2017](https://webstore.iec.ch/en/publication/33644), [IEC 62196-3:2022](https://standards.iteh.ai/catalog/standards/iec/86e054c8-de5a-4cb4-a814-907ad14f18cb/iec-62196-3-2022) accessed 2026-12-26 |
| HV safety limits | >= 100 ohm/V DC, >= 500 ohm/V AC (500 ohm/V combined AC/DC unless additional AC protection); unmated connector de-energises live parts to <= 30 V AC / 60 V DC within 1 s or <= 0.2 J with touch current <= 2 mA AC / 10 mA DC | Normative: [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) / [EUR-Lex 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng), accessed 2026-12-26 |
| Timing / safety | CP state debounce <= 20 ms *(illustrative)*; PP/lock/HVIL trip and contactor-open request within FTTI < 20 ms *(illustrative)*; CAN FD cycle 10 ms *(illustrative)* | D6 `REQ-EN-PER-001`, `REQ-EN-SAF-001`, `REQ-EN-IF-002` |
| Power / thermal / EMC | 2–8 W operating, < 0.03 W parked *(illustrative / assumption)*; ISO 16750-2 Code A 6–16 V plus load dump pulses; ISO 16750-4 charge-port climatic loads; UN R10 charging-mode immunity | [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) §11; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26 |
| Diagnostics / security | UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x27` (legacy SecurityAccess), `0x29` (Authentication per ISO 14229-1:2026), `0x2E`, `0x31`; SecOC on safety PDUs; HSM-backed `0x29` challenge-response | [AUTOSAR CP Dcm SWS R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) accessed 2026-12-26 |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | Enabled; AC Mode 3 and ISO 15118-20 PnC charge port | 1-phase/3-phase inlet coding *(assumption)*; V2L adapter interlock disabled by default *(assumption)* |
| `VAR-PSUV-001` | Enabled; AC/DC + PnC + optional V2L AC export adapter sense | Separate V2L-vs-V2G configuration bit: production V2L ~3.6–3.7 kW, V2G `AC_BPT`/`DC_BPT` programme-gated *(assumption)* |
| `VAR-CVAN-001` | Optional **(assumption)** fleet port with simplified PnC | Cost-optimised PP coding and reduced lock actuator features *(assumption)* |

Authenticated config items carry CRC and monotonic version; invalid or downgraded calibration inhibits HV enable (`REQ-EN-CFG-004`).

### 1.5 Diagram 1 — ECU context, pilot and interlock path

```mermaid
flowchart LR
    subgraph EXT["External Connector And EVSE"]
        EVSE["EVSE AC DC Supply And SECC"]
        PLUG["Connector Lock And Cable"]
    end
    subgraph G2["G2 ZCU-RR ECU-EN-CCM"]
        PILOT["CP PP Analogue Front End"]
        LOCK["Port Lock And Temp Sense"]
        SAFE["SWC-EN-CCM-SAFE"]
        PIL["SWC-EN-CCM-PILOT"]
        DIAG["SWC-EN-CCM-DIAG"]
    end
    subgraph G3["G3 HPC-CENTRAL"]
        ISO["ECU-EN-ISO15118 EVCC TLS 1.3 Or TLS 1.2"]
        PWR["ECU-EN-PWR Power Mode"]
    end
    subgraph G1G4["G1 G4 Independent Safety"]
        OBC["ECU-EN-OBC Or ECU-EN-WPT"]
        HVJB["ECU-PT-HV-JB Contactors"]
        BMS["ECU-PT-BMS Cell Envelope"]
        SYSAFE["ECU-SY-SAFE Hardwired Shutdown"]
    end
    EVSE -->|"L N PE CP PP HVIL"| PLUG
    PLUG --> PILOT
    PLUG --> LOCK
    PILOT --> PIL
    LOCK --> SAFE
    PIL -->|"cp_state cp_duty pp_state E2E SecOC"| SAFE
    PIL -->|"CAN FD E2E"| OBC
    SAFE -->|"hv_gate_and_hvil_discrete"| HVJB
    SAFE -->|"hardwired trip request"| SYSAFE
    ISO -->|"signed session limits TLS 1.3 -20 TLS 1.2 -2"| PIL
    PWR -->|"power_mode"| DIAG
    BMS -->|"charge_acceptance E2E"| SAFE
    DIAG --> DEM["Dem Dcm And SecOC"]
```

### 1.6 Diagram 2 — Placement gates and HV-enable authority chain

```mermaid
flowchart TD
    A["G0 Variant Coding And Vehicle Intent"] --> B["G2 ECU-EN-CCM PP Coding Port Lock CP State HVIL"]
    B --> C{"IEC 61851-1 Pilot And Proximity Valid?"}
    C -->|"no"| Z["HVIL Latch Off And Contactor Inhibit"]
    C -->|"yes"| D["G3 ECU-EN-ISO15118 EVCC TLS 1.3 -20 Or TLS 1.2 -2"]
    D --> E["G4 ECU-PT-BMS Envelope And ECU-PT-HV-JB Isolation"]
    E --> F{"G4 Hardwired HVIL And Isolation Cross-Check Pass?"}
    F -->|"no"| Z
    F -->|"yes"| G["G1 Converter Gate Release With E2E SecOC"]
    G --> H["G5 Lockstep Runnable And MISRA C Guard"]
    H --> I["Continuous CP Duty And HVIL Monitoring"]
    I --> C
```

---
