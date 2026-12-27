# ECU-EN-CCM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ccm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ccm.md).

# ECU-EN-CCM — Charging Control Module / Charge Port Deep V-Model Dossier

**Canonical ID:** `ECU-EN-CCM` · **Canonical name:** `Charging Control Module / Charge Port` · **Catalogue entry:** `WEB-A19`  
**Domain:** D6 Energy, Charging & Thermal · **Placement:** `ZCU-RR` / gate `G2` (with `G4` hard-wired HVIL / interlock supervision)  
**Host:** `ZCU-RR` · **SoC class:** 32-bit automotive safety MCU class *(illustrative, S32K3 class per catalogue)* · **Stack:** AUTOSAR Classic Platform (CP), CAN FD, E2E, SecOC, UDS/DoIP · **Safety:** ASIL-D *(illustrative)* allocated safety-goal integrity  
**Input provenance:** `WEB-A19` (canonical charge-port entry), `USER-50`, `USER-52`, `DERIVED` (D6 domain decomposition)  
**Date / access date:** 2026-12-26 · **Branch:** `research/complete-ecu-vcycle-and-architecture`

**Parent links:** [D6 domain V-Model specification](../domains/06-energy-charging-thermal.md) · [D6 web reality cross-check](../web-evidence/06-energy-charging-thermal.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 zonal architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) · [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

> **Calibration rule:** every ASIL, FTTI, cadence, resistance, voltage, current, temperature, memory or threshold figure not quoted verbatim from a cited public standard in `## References` is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA/TARA, HV architecture and charge-port supplier calibration. ASIL is an attribute of a derived safety goal, not of the ECU as a product ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-26); catalogue `ASIL-D` denotes the highest allocated safety-goal integrity on the HVIL / contactor-enable path.

---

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

## 2. Use-Case Catalogue

All use cases cite canonical D6 scenario IDs in `../domains/06-energy-charging-thermal.md` and allocate to the SWCs in Section 5.

| Use case | Trigger and preconditions | Participating ECUs | CCM SWC chain | Expected outcome / canonical scenario |
|---|---|---|---|---|
| `UC-CCM-001` AC Mode 3 plug-in and current advertisement | Connector inserted and latched, CP state B/C, PP coding valid, HVIL closed | `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-PT-HV-JB`, `ECU-PT-BMS` | `PILOT` -> `SAFE` -> `DIAG` | Validated `cp_limit_a` from IEC 61851-1 Table A.8 published E2E; `SCN-EN-AC-001`, `UC-EN-001` |
| `UC-CCM-002` ISO 15118-20 Plug & Charge with CP 5 % duty | CP 5 % duty indicates digital communication required; EVCC TLS 1.3 mutual X.509 auth | `ECU-EN-ISO15118`, `ECU-SY-HSM`, `ECU-EN-CCM`, `ECU-EN-OBC` | `PILOT` -> `SAFE` -> `DIAG` | CCM holds contactor gate until both pilot validity and signed EVCC authorisation agree; `UC-EN-003` |
| `UC-CCM-003` Legacy ISO 15118-2 TLS 1.2 session or analog-only Mode 3 | EVSE supports only `-2` PnC (TLS 1.2) or analog CP duty; no `-20` namespace offered | `ECU-EN-ISO15118`, `ECU-EN-CCM`, `ECU-EN-OBC` | `PILOT` -> `SAFE` | TLS profile split enforced: TLS 1.2 bound to `-2` only, `-20` never downgraded; current limited by CP duty; `REQ-EN-SEC-001` |
| `UC-CCM-004` Dynamic CP duty reduction or E/F fault during charging | EVSE reduces PWM duty or drops CP to state E/F; PP resistor out of range | `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-PT-HV-JB` | `SAFE` -> `PILOT` -> `DIAG` | Current ceiling ramps down immediately; on CP state E/F or PP invalid, hard-wired inhibit and contactor open; `REQ-EN-FUN-001` |
| `UC-CCM-005` V2L adapter interlock vs V2G port authorisation | Parked, parking brake applied, V2L adapter detected; or separate programme-gated V2G session | `ECU-EN-CCM`, `ECU-EN-V2L`, `ECU-EN-ISO15118`, `ECU-PT-BMS` | `SAFE` -> `DIAG` | V2L socket/adapter interlock inhibits simultaneous AC charge; V2G export requires separate signed dispatch and grid-code gate; `SCN-EN-V2L-005`, `SCN-EN-BPT-004` |
| `UC-CCM-006` Port overtemperature, drain ingress or lock failure | Port thermistor above threshold *(illustrative)*, drain sense wet, or lock stall | `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-SY-SAFE` | `SAFE` -> `DIAG` | Derate then safe-state trip, DTC with freeze frame, driver warning; `REQ-EN-ENV-003` |
| `UC-CCM-007` UDS service and authenticated OTA staging | Parked, HV contactors open, `0x29` Authentication unlocked | `ECU-EN-CCM`, `ECU-SY-BOOT`, `ECU-SY-HSM` | `DIAG` -> `SAFE` | A/B slot verify with rollback; lock actuator and CP/PP self-test via `0x31` only with contactors open; `REQ-EN-SEC-004` |

**Diagram 3 — Use-case to SWC allocation** (traces `UC-CCM-001..007`):

```mermaid
flowchart TD
    U1["UC-CCM-001 Mode 3 Plug In"] --> PIL["SWC-EN-CCM-PILOT"]
    U2["UC-CCM-002 ISO 15118-20 PnC"] --> PIL
    U3["UC-CCM-003 Legacy TLS 1.2 Or Analog"] --> PIL
    U4["UC-CCM-004 Dynamic CP And E F Fault"] --> SAFE["SWC-EN-CCM-SAFE"]
    U5["UC-CCM-005 V2L Versus V2G Gate"] --> SAFE
    U6["UC-CCM-006 Port Thermal And Lock Fault"] --> SAFE
    U7["UC-CCM-007 UDS And OTA"] --> DIA["SWC-EN-CCM-DIAG"]
    PIL --> SAFE
    SAFE --> HVJB["ECU-PT-HV-JB And ECU-SY-SAFE"]
    DIA -->|"config and diagnostic gate"| SAFE
    SAFE --> OBC["ECU-EN-OBC And ECU-EN-WPT"]
    DIA --> DEM["Dem Dcm SecOC"]
```

---

## 3. Mandatory Requirement Catalogue (All 8 Types)

Each row uses the 8-column format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D6 IDs in `../domains/06-energy-charging-thermal.md`. Verification artefact IDs are defined in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CCM-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-CCM` shall sample CP voltage state and 1 kHz PWM duty cycle per IEC 61851-1 Annex A and PP resistance coding per Annex B, derive `cp_limit_a` (`D x 0.6 A` for 10 %..85 %, `(D - 64) x 2.5 A` for 85 %..96 %, 80 A for 96 %..97 %, 0 A otherwise, 5 % = digital communication required), and gate HVIL to `ECU-PT-HV-JB`. | Prevent energising an unlatched or incompatible connector; standard current-limit derivation | ASIL-D *(illustrative)* / P0 | [IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf) accessed 2026-12-26; `REQ-EN-FUN-001`, `REQ-EN-IF-001` | `ATP-CCM-SYS1`, `STP-CCM-SYS2` CP/PP sweep bench + HIL | `UC-CCM-001`, `UC-CCM-004` |
| `REQ-CCM-FUN-002` | SYS.2 / SWE.1 | The CCM shall release the contactor-enable predicate only when CP state, PP coding, port lock, port temperature and HVIL are simultaneously valid **and** a bounded authorisation ceiling is received from `ECU-EN-ISO15118` (EVCC) where digital communication is required; it shall never terminate an ISO 15118 TLS session itself. | Multi-party enable gate and placement-gate discipline | ASIL-D *(illustrative)* / P0 | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html), [full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) accessed 2026-12-26; `REQ-EN-FUN-002`, `REQ-EN-IF-004` | `STP-CCM-SYS2` EVCC/SECC simulator interop | `UC-CCM-002`, `UC-CCM-003` |
| `REQ-CCM-FUN-003` | SYS.2 / SWE.1 | The CCM shall distinguish a production V2L AC export adapter request from an ISO 15118-20 V2G export session, inhibiting simultaneous AC charging and requiring separate signed dispatch and grid-code interlock for V2G. | Separate proven V2L feature from ecosystem-gated V2G feature | ASIL-B *(illustrative)* / P1 | [D6 web evidence §2.9](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `REQ-EN-CFG-002`, `UC-EN-004`, `UC-EN-005` | `ATP-CCM-DOM` variant and interlock audit | `UC-CCM-005` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CCM-PER-001` | SYS.2 / HWE | CP state E/F, PP out-of-range, port-lock open or HVIL break shall drive hardware contactor inhibit within FTTI < 20 ms *(illustrative)* with no Ethernet or HPC dependency. | G2 local fast fault path with G4 hardwired backup | ASIL-D *(illustrative)* / P0 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) G1/G4; `REQ-EN-PER-001`, `REQ-EN-SAF-001` | `STP-CCM-SYS2` HIL fault-injection timing | `UC-CCM-004`, `UC-CCM-006` |
| `REQ-CCM-PER-002` | SWE.1 / SWE.2 | CP duty-cycle and frequency capture debounce shall be <= 20 ms *(illustrative)*; safety runnables shall execute at 10 ms *(illustrative)* with WCET <= 250 us *(illustrative)*. | Deterministic pilot measurement and response | ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-002` | `ITP-CCM-SWE2` scheduling trace + WCET | `UC-CCM-001`, `UC-CCM-004` |
| `REQ-CCM-PER-003` | SYS.2 / SWE.1 | EVCC/SECC `supportedAppProtocol` negotiation and TLS 1.3 handshake shall complete within 5 s *(illustrative)* after CP validity, with session renegotiation <= 2 s *(illustrative)*; ISO 15118-20 shall never be offered over TLS 1.2 or plaintext. | Charging start latency and TLS-profile interoperability | QM / ASIL-B *(illustrative)* / P2 | [ISO 15118-20:2022 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) `[V2G20-1237]`, `[V2G20-2362]`, accessed 2026-12-26; `REQ-EN-PER-003` | `STP-CCM-SYS2` EVCC/SECC timing + downgrade negative test | `UC-CCM-002`, `UC-CCM-003` |

### 3.3 Safety requirements (ISO 26262 / ISO 6469-3 / UN R100)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CCM-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent unintended HV contactor closure or sustained conductive transfer when CP is invalid, PP coding disagrees with cable rating, port lock is open, HVIL is broken, or isolation resistance is below >= 100 ohm/V DC / >= 500 ohm/V AC; safe state = hardware gate inhibit, contactor-open request via `ECU-PT-HV-JB` and hard-wired HV shutdown request via `ECU-SY-SAFE`, never gated on HPC availability. | HARA: electric shock, arcing and uncontrolled energy release caused by E/E malfunction | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) accessed 2026-12-26; `REQ-EN-SAF-001`, `HAZ-EN-001` | `ATP-CCM-SYS1`, `STP-CCM-SYS2`, `STP-CCM-HWE` | `UC-CCM-004`, `UC-CCM-006` |
| `REQ-CCM-SAF-002` | SYS.2 / SWE.1 | Safety-relevant CAN FD signals (`cp_state`, `cp_duty`, `pp_state`, `lock_state`, `hvil_state`, `port_temp`) shall carry E2E CRC + sequence counter with timeout supervision *(illustrative timeout 50 ms)* and default to zero-power safe state on loss. | Detect corrupted, stale or replayed pilot/enable data | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-EN-SAF-001` | `ITP-CCM-SWE2` E2E error injection | `UC-CCM-001`, `UC-CCM-004` |
| `REQ-CCM-SAF-003` | SWE.1 / SWE.3 | HVIL and port-lock feedback shall use dual-inverted safety storage with independent comparator-based hardware trip; software shall verify consistency before every contactor-enable release and latch a fault on mismatch. | Independent hardware/software safety mechanism and FFI | ASIL-D *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26; `REQ-EN-SAF-004`, `MOD-EN-CCM-PILOT` | `UTP-CCM-SWE3`, `UTP-CCM-SWE4` fault injection + static analysis | `UC-CCM-004` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CCM-SEC-001` | SYS.2 / SWE.1 | The CCM shall accept signed EVCC authorisation ceilings only from the trusted `ECU-EN-ISO15118` G3 partition; ISO 15118-20 sessions shall require TLS 1.3 mutual X.509 authentication `[V2G20-1264]` and TLS 1.2 shall be restricted to ISO 15118-2 legacy sessions `[V2G20-2359]`, with no `-20` over TLS 1.2 or plaintext. | Mandatory mTLS split and avoidance of downgrade interop failures | SEC / ASIL-B *(illustrative)* / P0 | [ISO 15118-20:2022 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), [CharIN TLS guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) accessed 2026-12-26; `REQ-EN-SEC-001` | `STP-CCM-SYS2` TLS profile negative test | `UC-CCM-002`, `UC-CCM-003` |
| `REQ-CCM-SEC-002` | SYS.2 / SWE.2 | Private keys for vehicle and V2G contract certificates shall remain in `ECU-SY-HSM` and never enter CCM RAM; CCM commands on CAN FD shall be SecOC-authenticated and diagnostic privilege elevation shall use UDS `0x29` Authentication with HSM-backed challenge-response, distinct from legacy `0x27` SecurityAccess. | Key non-extractability and diagnostic privilege boundary | SEC / P0 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 14229-1:2026 baseline](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) accessed 2026-12-26; `REQ-EN-SEC-002`, `REQ-EN-SEC-003` | `ITP-CCM-SWE2` HSM boundary + `0x29` test | `UC-CCM-007` |
| `REQ-CCM-SEC-003` | SYS.2 / SWE.2 | Authenticated CCM OTA shall use signed A/B slots, signature verification and rollback on boot failure with preconditions PARK, IG_OFF and HV contactors open (UN R156 01 series). | Safe software update and rollback | SEC / P1 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 2; `REQ-EN-SEC-004` | `STP-CCM-SYS2` OTA campaign fault injection | `UC-CCM-007` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CCM-DIA-001` | SWE.1 / SWE.3 | The CCM shall report latched faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (CP duty, CP voltage state, PP resistance code, lock state, HVIL state, port temperature) and fault-counter/debounce status. | Field diagnosability and safety-case evidence | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-001` | `ITP-CCM-SWE2` UDS `0x19` bench | `UC-CCM-004`, `UC-CCM-006` |
| `REQ-CCM-DIA-002` | SWE.1 / SWE.2 | DoIP diagnostic access shall expose `0x22` DID reads (`cp_duty`, `cp_state`, `pp_state`, `port_temp`, `lock_state`, `hvil_state`) and `0x31` RoutineControl for lock actuation, CP/PP sweep and HVIL loop self-tests, gated by `0x29` Authentication and HV-contactors-open precondition (NRC `0x22` otherwise). | Workshop and end-of-line validation without unsafe HV enable | QM / P2 | `REQ-EN-DIA-002`; `REQ-EN-CFG-002` | `ITP-CCM-SWE2` DID/RID conformance | `UC-CCM-001`, `UC-CCM-007` |
| `REQ-CCM-DIA-003` | SWE.1 / SWE.2 | Observed EVCC session state, TLS alert codes and EXI decode errors received from `ECU-EN-ISO15118` shall be logged as diagnostic events without storing certificate private keys or billing secrets. | Interoperability forensics with privacy protection | QM / P2 | [ISO 15118-20/Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `REQ-EN-DIA-003` | `ITP-CCM-SWE2` log inspection | `UC-CCM-002` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CCM-CFG-001` | DOM / SYS.2 | `VAR-CEV-001` and `VAR-PSUV-001` shall enable `ECU-EN-CCM` with AC/DC conductive pilot sensing; `VAR-CVAN-001` marks it optional *(assumption)*. | BEV charge-port architecture | QM / P1 | [Vehicle variants](../../01b-vehicle-variants/README.md); `REQ-EN-CFG-001`, `REQ-EN-CFG-003` | `ATP-CCM-DOM` variant matrix | `UC-CCM-001` |
| `REQ-CCM-CFG-002` | DOM / SYS.2 | `VAR-PSUV-001` shall enable production-mature V2L AC export adapter sensing while V2G `AC_BPT`/`DC_BPT` port authorisation remains a separate programme-gated option requiring ISO 15118-20 SECC interoperability, certified metering and regional grid-code approval *(assumption)*. | Separate proven V2L from ecosystem-gated V2G | QM / P1 | [D6 web evidence §2.9](../web-evidence/06-energy-charging-thermal.md), [ISO 15118-20/Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `REQ-EN-CFG-002` | `ATP-CCM-DOM` V2L/V2G separation audit | `UC-CCM-005` |
| `REQ-CCM-CFG-003` | SWE.1 / SWE.2 | Variant coding shall be stored as authenticated config items with CRC and monotonic version; invalid or downgraded calibration shall inhibit HV enable. | Prevent unsafe calibration mismatch after OTA or service replacement | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004` | `UTP-CCM-SWE3` config corruption injection | `UC-CCM-007` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CCM-IF-001` | SYS.2 / HWE | The inlet shall follow IEC 62196-2/-3 contact allocation with CP on the pilot contact and PP on the proximity contact, CP voltage states A–F and current coding per IEC 61851-1 Annex A/B; HVIL discrete shall be wired to `ECU-PT-HV-JB` and `ECU-SY-SAFE`. | Physical and pilot interoperability | ASIL-D *(illustrative)* / P0 | [IEC 61851-1:2017](https://webstore.iec.ch/en/publication/33644), [IEC 62196-3:2022](https://standards.iteh.ai/catalog/standards/iec/86e054c8-de5a-4cb4-a814-907ad14f18cb/iec-62196-3-2022) accessed 2026-12-26; `REQ-EN-IF-001` | `STP-CCM-HWE` inlet bench + CP/PP sweep | `UC-CCM-001` |
| `REQ-CCM-IF-002` | SYS.2 / SWE.2 | CAN FD safety signals `cp_state`, `cp_duty`, `pp_state`, `lock_state`, `hvil_state`, `port_temp` shall carry E2E CRC + counter with timeout supervision *(illustrative 10–50 ms cycle)* and SecOC MAC on safety-relevant PDUs; `ZCU-RR` ↔ `HPC-CENTRAL` traffic shall use MACsec and signal-to-service translation. | Detect corrupted or stale bus data across zones | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-EN-IF-003` | `ITP-CCM-SWE2` bus fault injection | `UC-CCM-001`, `UC-CCM-004` |
| `REQ-CCM-IF-003` | SYS.2 / SWE.2 | `ECU-EN-ISO15118` shall act as vehicle **EVCC** (TLS client) exchanging EXI-encoded V2GTP/IPv6 messages with external **SECC** over TLS 1.3 for `-20` (TLS 1.2 for `-2`) and pass only bounded numeric current/authorisation predicates to `ECU-EN-CCM`; the CCM shall never claim the SECC role or host a full IP stack *(assumption)*. | Standards-compliant role split and G2 determinism | QM / ASIL-B *(illustrative)* / P0 | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26; `REQ-EN-IF-004` | `STP-CCM-SYS2` EVCC/SECC role-negative test | `UC-CCM-002`, `UC-CCM-003` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CCM-ENV-001` | HWE / SYS.2 | Charge-port and CCM electronics shall satisfy UN R10 conducted and radiated emission/immunity limits in charging mode while connected to AC or DC supply networks. | Type-approval EMC for grid-connected operation | QM / P0 | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), [UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) accessed 2026-12-26; `REQ-EN-ENV-001` | `STP-CCM-HWE` EMC chamber | `UC-CCM-001`, `UC-CCM-005` |
| `REQ-CCM-ENV-002` | HWE | 12 V CCM electronics shall withstand ISO 16750-2 pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b (load dump) without uncontrolled reset of the HVIL latch or port-lock driver. | Automotive electrical transient robustness | ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; `REQ-EN-ENV-002` | `STP-CCM-HWE` transient pulse bench | `UC-CCM-004` |
| `REQ-CCM-ENV-003` | HWE / SYS.2 | Port electronics shall derate on high ambient/port temperature *(illustrative threshold)* and trip on overtemperature or drain-ingress detection; climatic qualification follows ISO 16750-4 for charge-port mounting *(assumption)*. | Prevent connector and insulation overheating | ASIL-B *(illustrative)* / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-003`, `REQ-EN-ENV-004` | `STP-CCM-HWE` thermal chamber + HIL | `UC-CCM-006` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) are paired 1:1 with test artefacts (`ATP`, `STP`, `ITP`, `UTP`) under the Spec Kit + `spec-kit-v-model` ID schema. Each exit gate carries `**Status**: Approved` subject to `Implements`-directive verification; canonical D6 witnesses are `REQ-EN-DOM-001`, `REQ-EN-SYS1-001`, `SYS-EN-001`, `ARCH-EN-HW-001`, `REQ-EN-SWE1-001`, `ARCH-EN-SW-001`, `MOD-EN-001`, `MOD-EN-CCM-PILOT` and `MOD-EN-002` in `../domains/06-energy-charging-thermal.md`.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-CCM-DOM-001`, `HAZ-EN-001` | Vehicle charge-port policy, IEC 61851-1 / ISO 6469-3 / UN R100 / ISO 15118-20 envelope, V2L vs V2G variant split | `ATP-CCM-DOM-001` | Vehicle acceptance on public AC/DC charging, V2L export and shock protection | `REQ-EN-DOM-001`, `HAZ-EN-001` | G0 -> G1 / `**Status**: Approved` |
| `SYS.1` | `REQ-CCM-SYS1-001` | Customer-visible `UC-CCM-001..007`, Safety Goal (unintended HV energisation at inlet), FTTI < 20 ms *(illustrative)* | `ATP-CCM-SYS1-001` | Vehicle HARA/SOTIF acceptance, safety-goal verification, driver notification | `REQ-EN-SYS1-001`, `REQ-CCM-SAF-001` | G1 / `**Status**: Approved` |
| `SYS.2` | `SYS-CCM-SYS2-001`, `HAZ-EN-002` | G2 allocation, TSR, G1/G4 hardwired interlock, E2E + SecOC, HW/SW partition | `STP-CCM-SYS2-001` | HIL: CP duty/state sweep, PP coding sweep, lock fault, HVIL break, EVCC downgrade, OTA precondition | `SYS-EN-001`, `HAZ-EN-002`, `REQ-CCM-PER-001` | G2 / `**Status**: Approved` |
| `HWE` | `ARCH-CCM-HW-001` | CP/PP analogue front end, comparator HVIL trip, lock H-bridge, port thermistor/drain sense, ISO 16750-2/-4 and UN R10 margins | `STP-CCM-HWE-001` | Electrical bench, EMC chamber, transient pulses, climatic chamber, UN R100 Annex 5A isolation cross-check | `ARCH-EN-HW-001`, `REQ-CCM-ENV-001..003` | G3 / `**Status**: Approved` |
| `SWE.1` | `REQ-CCM-SWE1-001` | SSR for CP/PP plausibility, current-ceiling arbitration, E2E/SecOC, hardware interlock monitor, Dem, config CRC | `STP-CCM-SWE1-001` | SIL requirement verification with ADC fault, CP glitch, EVCC authorisation loss | `REQ-EN-SWE1-001`, `REQ-CCM-FUN-001..003` | G3 / `**Status**: Approved` |
| `SWE.2` | `ARCH-CCM-SW-001` | AUTOSAR CP layering, 3 SWCs, RTE/VFB ports, runnable scheduling, ZCU↔HPC signal-to-service translation | `ITP-CCM-SWE2-001` | SIL/bus integration: RTE wiring, E2E/SecOC, UDS `0x19`/`0x22`/`0x29`/`0x31`, EVCC/SECC simulator | `ARCH-EN-SW-001`, `REQ-CCM-IF-001..003` | G3 / `**Status**: Approved` |
| `SWE.3` | `MOD-CCM-SWC-001` | Per-SWC runnable and state-machine contracts, debounce, dual-inverted safety storage, return codes (Section 5) | `UTP-CCM-SWE3-001` | Module unit tests: boundary CP duty/PP resistance, injected ADC faults, E2E CRC corruption, stubbed Dem | `MOD-EN-001`, `MOD-EN-CCM-PILOT` | G4 / `**Status**: Approved` |
| `SWE.4` | `MOD-CCM-CODE-001` | Static-allocation MISRA C:2025 / CERT C constructs, dual-inverted safety enable, bounded loops, explicit init, no dynamic memory | `UTP-CCM-SWE4-001` | Static analysis, MISRA/CERT compliance, MC/DC structural coverage *(illustrative target)*, stack/WCET worst case | `MOD-EN-002`, `REQ-CCM-SAF-003` | G5 / `**Status**: Approved` |

**Diagram 4 — V-Model dual-branch development/test chain** (traces the table above):

```mermaid
flowchart TD
    DOM["REQ-CCM-DOM-001 ATP-CCM-DOM-001"] --> S1["REQ-CCM-SYS1-001 ATP-CCM-SYS1-001"]
    S1 --> S2["SYS-CCM-SYS2-001 STP-CCM-SYS2-001"]
    S2 --> HW["ARCH-CCM-HW-001 STP-CCM-HWE-001"]
    S2 --> SW1["REQ-CCM-SWE1-001 STP-CCM-SWE1-001"]
    SW1 --> SW2["ARCH-CCM-SW-001 ITP-CCM-SWE2-001"]
    SW2 --> SW3["MOD-CCM-SWC-001 UTP-CCM-SWE3-001"]
    SW3 --> SW4["MOD-CCM-CODE-001 UTP-CCM-SWE4-001"]
    SW4 -->|"integration evidence"| SW2
    SW2 -->|"system evidence"| S2
    HW -->|"HW safety mechanisms"| S2
    S2 -->|"validation evidence"| S1
    S1 -->|"acceptance evidence"| DOM
```

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-CCM-DOM-001` -> `REQ-CCM-SYS1-001` -> `SYS-CCM-SYS2-001` -> `REQ-CCM-SWE1-001` -> `ARCH-CCM-SW-001` -> `MOD-CCM-SWC-001` -> `MOD-CCM-CODE-001` | [Domain D6 traceability matrix](../../04-requirements/traceability-matrix.md), `ECU-EN-CCM` slice | **Status**: Approved |
| `ATP-CCM-DOM-001` <-> `REQ-CCM-DOM-001`; `ATP-CCM-SYS1-001` <-> `REQ-CCM-SYS1-001`; `STP-CCM-SYS2-001` <-> `SYS-CCM-SYS2-001`; `STP-CCM-HWE-001` <-> `ARCH-CCM-HW-001`; `STP-CCM-SWE1-001` <-> `REQ-CCM-SWE1-001`; `ITP-CCM-SWE2-001` <-> `ARCH-CCM-SW-001`; `UTP-CCM-SWE3-001` <-> `MOD-CCM-SWC-001`; `UTP-CCM-SWE4-001` <-> `MOD-CCM-CODE-001` | `Implements`-directive bidirectional check | **Status**: Approved |
| `HAZ-EN-001` (Safety Goal) -> `HAZ-EN-002` (TSR) -> `REQ-CCM-SAF-001..003` (SSR) -> `SWC-EN-CCM-SAFE` mechanisms -> defensive guards | Safety case D6 FTA/FMEA | **Status**: Approved *(pending OEM HARA calibration)* |

### 4.2 `**Implements**:` directives and paired gate status

| Development artefact | `**Implements**:` directive | Paired test artefact | Status gate |
|---|---|---|---|
| `REQ-CCM-DOM-001` / `HAZ-EN-001` | `**Implements**: REQ-EN-CFG-001..003`, `UC-EN-001..003`, `UC-EN-005`, `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-CCM-DOM-001` | `**Status**: Approved` |
| `REQ-CCM-SYS1-001` | `**Implements**: REQ-EN-FUN-001`, `REQ-EN-SAF-001`, `UC-CCM-001..007` | `ATP-CCM-SYS1-001` | `**Status**: Approved` |
| `SYS-CCM-SYS2-001` / `HAZ-EN-002` | `**Implements**: REQ-EN-PER-001`, `REQ-EN-PER-003`, `REQ-EN-SAF-001`, `REQ-EN-SEC-001`, `REQ-EN-IF-001..004` | `STP-CCM-SYS2-001` | `**Status**: Approved` |
| `ARCH-CCM-HW-001` | `**Implements**: REQ-EN-ENV-001..004`, `REQ-EN-IF-001`, `REQ-EN-SAF-001` | `STP-CCM-HWE-001` | `**Status**: Approved` |
| `REQ-CCM-SWE1-001` | `**Implements**: REQ-EN-DIA-001..003`, `REQ-EN-SEC-002..003`, `REQ-EN-CFG-004` | `STP-CCM-SWE1-001` | `**Status**: Approved` |
| `ARCH-CCM-SW-001` | `**Implements**: REQ-EN-PER-002`, `REQ-EN-IF-002..003` | `ITP-CCM-SWE2-001` | `**Status**: Approved` |
| `MOD-CCM-SWC-001` | `**Implements**: MOD-EN-CCM-PILOT`, `MOD-EN-001` | `UTP-CCM-SWE3-001` | `**Status**: Approved` |
| `MOD-CCM-CODE-001` | `**Implements**: MOD-EN-002` dual-inverted safety enable and defensive C guards | `UTP-CCM-SWE4-001` | `**Status**: Approved` |

---

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The CCM software is partitioned into three AUTOSAR CP SWCs on the `ZCU-RR` safety MCU. `SWC-EN-CCM-PILOT` owns CP/PP decode and IEC 61851-1 current-limit derivation plus the bounded EVCC ceiling interface. `SWC-EN-CCM-SAFE` owns port lock, HVIL, thermal/drain supervision and hardware contactor inhibit with authority to assert `ECU-SY-SAFE`. `SWC-EN-CCM-DIAG` owns Dem/Dcm, `0x29` Authentication boundary, SecOC key handles and authenticated OTA staging.

**Diagram 5 — End-to-end plug-in, PnC session and CP fault injection** (traces `UC-CCM-001`, `UC-CCM-002`, `UC-CCM-004`, `REQ-EN-SEC-001`):

```mermaid
sequenceDiagram
    participant DRV as "Driver And Connector"
    participant PIL as "SWC-EN-CCM-PILOT"
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant SAFE as "SWC-EN-CCM-SAFE"
    participant HVJB as "ECU-PT-HV-JB"
    participant OBC as "ECU-EN-OBC"
    participant DIA as "SWC-EN-CCM-DIAG"
    DRV->>PIL: "Insert connector and close lock"
    PIL->>PIL: "Sample CP state B C and PP resistance per IEC 61851-1"
    PIL->>SAFE: "pp_state cp_duty lock_state E2E SecOC"
    PIL->>ISO: "CP 5 percent duty digital comms required"
    ISO->>ISO: "EVCC TLS 1.3 mutual X.509 auth with SECC"
    ISO->>PIL: "Bounded AC or AC_BPT signed current ceiling"
    SAFE->>HVJB: "HVIL valid and hardware enable released"
    SAFE->>OBC: "cp_limit_a and gate predicate E2E"
    Note over PIL,SAFE: "Fault injection: CP drops to state E during charge"
    PIL->>SAFE: "cp_state E and cp_limit_a zero"
    SAFE->>HVJB: "Hardware contactor inhibit within FTTI illustrative"
    SAFE->>DIA: "Report CP fault DTC with freeze frame"
    DIA->>ISO: "Session stop notification and neutral event log"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-CCM-FUN-001`, `REQ-CCM-SAF-001`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "STANDBY Pilot Sense" as STBY
    state "PRESENT PP And Lock Valid" as PRES
    state "AUTH EVCC TLS Profile" as AUTH
    state "GATE_RELEASED HVIL Valid" as GATE
    state "CHARGE_LIMITED CP Dynamic" as CHG
    state "V2L_EXPORT Adapter Interlock" as V2L
    state "FAULT_SAFE Inhibit" as SAFE
    state "SERVICE UDS Session" as DIAG
    [*] --> SLEEP
    SLEEP --> STBY : "Wake on plug or CP edge"
    STBY --> PRES : "CP state B and PP coding valid and lock closed"
    PRES --> AUTH : "CP 5 percent duty or digital session requested"
    AUTH --> GATE : "Signed ceiling and BMS envelope valid"
    GATE --> CHG : "HVIL closed and contactors closed"
    CHG --> V2L : "V2L adapter authorised and AC charge inhibited"
    V2L --> CHG : "Adapter removed and mode returns"
    CHG --> GATE : "CP duty reduced and current ramped down"
    GATE --> PRES : "Session complete and current zero"
    PRES --> SAFE : "PP out of range or lock open or port overtemp"
    AUTH --> SAFE : "TLS 1.2 downgrade on -20 or auth timeout"
    GATE --> SAFE : "HVIL open or isolation breach"
    CHG --> SAFE : "CP state E F or E2E loss or drain ingress"
    V2L --> SAFE : "Adapter interlock loss or export fault"
    SAFE --> DIAG : "UDS 0x29 unlocked and HV contactors open"
    DIAG --> STBY : "Fault cleared and service reset"
    SAFE --> [*] : "Vehicle off and DTC latched"
```

### 5.2 SWC-1: `SWC-EN-CCM-PILOT` — CP/PP Decode and Ceiling Arbitration

**Responsibility:** Samples CP voltage state and 1 kHz PWM duty/frequency, decodes PP resistance coding per IEC 61851-1 Annex B, derives the analogue CP current ceiling and arbitrates it with the bounded signed ceiling from `ECU-EN-ISO15118` (EVCC). Implements `REQ-CCM-FUN-001..003`, `REQ-CCM-PER-002..003`, `REQ-CCM-SEC-001`, `REQ-CCM-IF-001..003`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["MCAL And Analogue"]
        CPADC["CP Voltage And PWM Capture"]
        PPADC["PP Resistance ADC"]
    end
    subgraph SWC["SWC-EN-CCM-PILOT"]
        CPDEC["CP State And Duty Decoder"]
        PPDEC["PP Coding Decoder"]
        LIMIT["IEC 61851-1 Current Map"]
        ARB["Analogue And EVCC Ceiling Arbiter"]
        TLSCHK["EVCC TLS Profile Guard"]
        E2E["E2E And SecOC Wrapper"]
    end
    CPADC --> CPDEC
    PPADC --> PPDEC
    CPDEC --> LIMIT
    PPDEC --> ARB
    LIMIT --> ARB
    ISO["ECU-EN-ISO15118 EVCC"] --> TLSCHK
    TLSCHK --> ARB
    ARB --> E2E
    E2E --> OUT["RTE Port To SWC-EN-CCM-SAFE And ECU-EN-OBC"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Sample CP voltage duty frequency and PP resistance"] --> B{"CP frequency within 1 kHz plus minus 5 percent?"}
    B -->|"no"| Z["FAIL_SAFE cp_limit_a zero and request SAFE inhibit"]
    B -->|"yes"| C{"CP state B or C and PP coding valid?"}
    C -->|"no"| Z
    C -->|"yes"| D["Derive analogue I_cp from IEC 61851-1 Table A.8"]
    D --> E{"5 percent duty digital communication required?"}
    E -->|"no"| H["Use analogue I_cp as ceiling"]
    E -->|"yes"| F{"EVCC TLS profile matches namespace?"}
    F -->|"-20 over TLS 1.2 or plaintext"| Z
    F -->|"-20 TLS 1.3 or -2 TLS 1.2"| G["Use min I_cp and signed EVCC ceiling"]
    G --> H
    H --> I{"Duty step within response window?"}
    I -->|"no"| Z
    I -->|"yes"| J["Publish E2E protected cp_limit_a and cp_state"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant HW as "CP PP Analogue"
    participant DEC as "CP And PP Decoders"
    participant MAP as "IEC 61851-1 Current Map"
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant ARB as "Ceiling Arbiter"
    participant SAFE as "SWC-EN-CCM-SAFE"
    HW->>DEC: "CP voltage state and duty plus PP resistance"
    DEC->>MAP: "valid duty percentage"
    MAP->>ARB: "analogue cp_limit_a"
    ISO->>ARB: "signed_evce_limit tls_version namespace"
    ARB->>ARB: "Reject -20 over TLS 1.2 and clamp ceiling"
    ARB->>SAFE: "cp_limit_a cp_state E2E SecOC"
    alt "CP frequency out of window or PP invalid"
        DEC->>SAFE: "cp_limit_a zero and pilot_fault"
        SAFE->>SAFE: "Hardware contactor inhibit"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE No Pilot" as IDLE
    state "STATE_B Connected" as B
    state "STATE_C Ready" as C
    state "DIGITAL_COMM 5 Percent" as DIG
    state "LIMIT_ACTIVE" as ACT
    state "PILOT_FAULT" as ERR
    [*] --> IDLE
    IDLE --> B : "CP state B and PP valid"
    B --> C : "CP state C and lock closed"
    C --> DIG : "5 percent duty detected"
    C --> ACT : "Analogue duty 10 to 97 percent"
    DIG --> ACT : "EVCC TLS profile valid and signed ceiling"
    ACT --> C : "Session stop and duty returns"
    IDLE --> ERR : "CP state E F or PP short"
    B --> ERR : "PP out of range or duty invalid"
    C --> ERR : "Frequency out of window"
    DIG --> ERR : "TLS 1.2 downgrade on -20"
    ACT --> ERR : "CP state E F or dynamic duty violation"
    ERR --> IDLE : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `cp_v`, `cp_duty`, `cp_freq`, `pp_ohm` | V / % / Hz / ohm, 12-bit ADC scaled | ADC plausibility + range + dual-sense | MCAL ADC / analogue front end |
| Input | `signed_evce_limit_a`, `tls_version`, `app_namespace` | A / enum / enum | TLS 1.3 for `-20`, TLS 1.2 for `-2`, HSM-bound | `ECU-EN-ISO15118` via G3→G2 gateway |
| Output | `cp_state`, `cp_limit_a`, `pp_state`, `pilot_valid` | enum / A / enum / bool | E2E CRC + counter, SecOC MAC | `SWC-EN-CCM-SAFE`, `ECU-EN-OBC`, `ECU-EN-WPT` |
| Output | `pilot_fault_event`, `tls_profile_event` | uint16 enum | Dem event, no secrets | `SWC-EN-CCM-DIAG` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `CpCaptureRunnable` | 2 ms *(illustrative)*, P1 | <= 120 us *(illustrative)* | Hardware timer capture, bounded ISR |
| `PpDecodeRunnable` | 10 ms *(illustrative)*, P2 | <= 80 us *(illustrative)* | Fixed-point resistance lookup |
| `CeilingArbiterRunnable` | 10 ms *(illustrative)* plus immediate on CP edge, P1 | <= 200 us *(illustrative)* | Double-buffered inputs, no blocking network wait |

| Calibration item | Value | Status |
|---|---|---|
| `C_CP_FREQ_MIN_HZ` / `C_CP_FREQ_MAX_HZ` | 950 / 1050 *(illustrative from (1 ± 5) kHz)* | [IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf) accessed 2026-12-26 |
| `C_CP_DUTY_DIGITAL_PCT` | 5 *(3..7 window)* | [IEC 61851-1:2017](https://webstore.iec.ch/en/publication/33644) accessed 2026-12-26 |
| `C_CP_DEBOUNCE_MS` | <= 20 *(illustrative)* | Align `REQ-CCM-PER-002` |
| `C_EVCC_TLS_MIN_20` | TLS 1.3 (`[V2G20-1264]`) | Sourced; `-20` never over TLS 1.2 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| CP frequency out of window / duty invalid | Timer capture + range check | `cp_limit_a = 0`, hardware inhibit | `U1011` CP pilot invalid *(illustrative)*; `0x19`, DID `0xF1C1` *(illustrative)* |
| PP resistance out of cable-coding range | Dual-range ADC plausibility | Inhibit contactor enable | `U1012` PP coding invalid *(illustrative)*; `0x22` DID `0xF1C2` *(illustrative)* |
| ISO 15118-20 offered over TLS 1.2 / plaintext | TLS version + namespace cross-check | Reject ceiling, hold analogue-only or safe state | `U1013` TLS profile downgrade *(illustrative)*; `0x19` security event |
| EvCC signed ceiling exceeds CP limit | Min-envelope check | Clamp to min and flag mismatch | `U1014` Ceiling conflict *(illustrative)*; `0x31` self-test |

### 5.3 SWC-2: `SWC-EN-CCM-SAFE` — Lock, HVIL, Port Thermal and Hardware Inhibit

**Responsibility:** Independent G2/G4 safety supervisor. Controls and verifies the charge-port lock actuator, monitors the dual-channel HVIL loop, port thermistor and drain sense, cross-checks pilot predicates, and drives the hardware contactor-inhibit latch plus hard-wired `ECU-SY-SAFE` shutdown within FTTI < 20 ms *(illustrative)*. Implements `REQ-CCM-SAF-001..003`, `REQ-CCM-PER-001`, `REQ-CCM-ENV-003`, `REQ-CCM-FUN-002..003`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["Port And Interlock Hardware"]
        LOCKM["Port Lock Motor And Position Sense"]
        HVILA["HVIL Channel A And B"]
        THERM["Port Thermistor And Drain Sense"]
        CMP["Comparator Hardware Trip"]
    end
    subgraph SWC["SWC-EN-CCM-SAFE"]
        LOCKC["Lock Control And Plausibility"]
        HVILE["Dual HVIL Evaluator"]
        ENVG["Thermal And Ingress Monitor"]
        GATE["Multi Party Enable Gate"]
        INH["Dual Inverted Inhibit Latch"]
    end
    LOCKM --> LOCKC
    HVILA --> HVILE
    THERM --> ENVG
    PIL["SWC-EN-CCM-PILOT"] --> GATE
    ISO["ECU-EN-ISO15118 Authorisation"] --> GATE
    BMS["ECU-PT-BMS Envelope"] --> GATE
    LOCKC --> GATE
    HVILE --> GATE
    ENVG --> GATE
    GATE --> INH
    INH -->|"hardwired enable and trip"| HVJB["ECU-PT-HV-JB And ECU-SY-SAFE"]
    CMP -->|"independent comparator trip"| HVJB
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Evaluate all HV enable predicates"] --> B{"HVIL channels A and B agree and closed?"}
    B -->|"no"| Z["FAIL_SAFE Latch off and hardwired contactor inhibit"]
    B -->|"yes"| C{"Port lock confirmed closed and PP valid?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Port temperature and drain sense within limits?"}
    D -->|"no"| Y["Derate then trip if threshold exceeded"]
    D -->|"yes"| E{"Pilot valid and EVCC authorisation and BMS envelope valid?"}
    E -->|"no"| Z
    E -->|"yes"| F{"Dual inverted enable storage consistent?"}
    F -->|"no"| Z
    F -->|"yes"| G["Release hardware gate and monitor continuously"]
    Y --> Z
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant DRV as "Driver And Plug"
    participant LOCK as "Lock Actuator"
    participant HVIL as "Dual HVIL Loop"
    participant SAFE as "SWC-EN-CCM-SAFE"
    participant PIL as "SWC-EN-CCM-PILOT"
    participant HVJB as "ECU-PT-HV-JB"
    participant SYSAFE as "ECU-SY-SAFE"
    participant DIA as "SWC-EN-CCM-DIAG"
    DRV->>LOCK: "Insert connector and request lock"
    LOCK->>SAFE: "lock_position_closed feedback"
    HVIL->>SAFE: "channel A and B continuity"
    PIL->>SAFE: "cp_state and pp_state E2E"
    SAFE->>SAFE: "Dual inverted enable consistency check"
    SAFE->>HVJB: "Contactor enable release"
    Note over HVIL,SAFE: "Fault injection: HVIL channel A opens"
    HVIL->>SAFE: "channel A open channel B closed"
    SAFE->>HVJB: "Hardware latch off within FTTI illustrative"
    SAFE->>SYSAFE: "Hardwired HV shutdown request"
    SAFE->>DIA: "Latch HVIL mismatch DTC and freeze frame"
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "UNLOCKED No Connector" as UNL
    state "LOCKING Actuator Moving" as LCKG
    state "LOCKED Interlock Closed" as LCKD
    state "ENABLED Gate Released" as EN
    state "DERATE Port Thermal" as DER
    state "FAULT_SAFE Inhibit Latched" as FLT
    [*] --> UNL
    UNL --> LCKG : "PP valid and lock command"
    LCKG --> LCKD : "Position feedback and HVIL closed"
    LCKD --> EN : "All predicates and dual storage valid"
    EN --> DER : "Port temperature above derate start illustrative"
    DER --> EN : "Temperature recovered"
    LCKG --> FLT : "Lock stall or HVIL mismatch"
    LCKD --> FLT : "Comparator trip or drain ingress"
    EN --> FLT : "HVIL open or PP invalid or E2E loss"
    DER --> FLT : "Overtemperature cut-off"
    FLT --> UNL : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `cp_state`, `cp_limit_a`, `pp_state`, `pilot_valid` | enum / A / enum / bool | E2E CRC + SecOC | `SWC-EN-CCM-PILOT` |
| Input | `evcc_authorisation`, `bms_charge_limit_a`, `power_mode` | bool / A / enum | E2E + range/plausibility | `ECU-EN-ISO15118`, `ECU-PT-BMS`, `ECU-EN-PWR` |
| Input | `hvil_a`, `hvil_b`, `lock_pos`, `port_temp`, `drain_state` | bool / degC / enum | Dual-channel comparison + ADC plausibility | Port hardware |
| Output | `hv_enable_discrete`, `shutdown_req_discrete`, `gate_predicate` | discrete / bool | Dual-inverted storage + comparator backup | `ECU-PT-HV-JB`, `ECU-SY-SAFE`, `ECU-EN-OBC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `InterlockRunnable` | 5 ms *(illustrative)*, highest application priority | <= 200 us *(illustrative)* | Dedicated safety core, no Ethernet wait |
| `LockControlRunnable` | 20 ms *(illustrative)*, P2 | <= 250 us *(illustrative)* | Bounded actuator timeout |
| `InhibitWatchRunnable` | 2 ms *(illustrative)*, P1 | <= 100 us *(illustrative)* | Dual-inverted storage readback |

| Calibration item | Value | Status |
|---|---|---|
| `C_FTTI_HVIL_MS` | < 20 *(illustrative)* | `REQ-CCM-PER-001`, pending OEM HARA |
| `C_PORT_DERATE_START_C` | *(illustrative, port supplier calibration)* | `REQ-CCM-ENV-003` |
| `C_ISO_MIN_DC_OHM_PER_V` / `C_ISO_MIN_AC_OHM_PER_V` | 100 / 500 | Normative: [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26 |
| `C_LOCK_STALL_TIMEOUT_MS` | *(illustrative)* | Port actuator qualification |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| HVIL channel mismatch or open during charge | Dual-channel comparator + software readback | Hardware latch-off + `ECU-SY-SAFE` request | `U2011` HVIL mismatch *(illustrative)*; `0x19` freeze frame |
| Port lock stall or false-open | Position feedback vs command timeout | Inhibit contactor enable, lock retry limited | `U2012` Port lock fault *(illustrative)*; `0x31` lock self-test |
| Port overtemperature or drain ingress | Thermistor / drain ADC plausibility | Derate then inhibit | `U2013` Port thermal or ingress *(illustrative)*; `0x22` DID `0xF1C3` *(illustrative)* |
| Dual-inverted enable mismatch | Independent storage comparison | Permanent inhibit until service reset | `U2014` Safety enable mismatch *(illustrative)*; `0x31` inhibit self-test |

### 5.4 SWC-3: `SWC-EN-CCM-DIAG` — Diagnostics, Security Boundary and OTA Staging

**Responsibility:** Owns Dem event reporting with freeze frame, UDS `0x10`/`0x14`/`0x19`/`0x22`/`0x27`/`0x29`/`0x2E`/`0x31`, `0x29` Authentication boundary (distinct from legacy `0x27` SecurityAccess), SecOC freshness key handles, authenticated calibration CRC/version and A/B OTA rollback coordination. Implements `REQ-CCM-DIA-001..003`, `REQ-CCM-SEC-002..003`, `REQ-CCM-CFG-003`, `REQ-CCM-FUN-003`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph EXT["Diagnostic And Update Boundaries"]
        TEST["DoIP Tester"]
        HSM["ECU-SY-HSM"]
        BOOT["ECU-SY-BOOT"]
    end
    subgraph SWC["SWC-EN-CCM-DIAG"]
        DCM["Dcm Service Dispatcher"]
        AUTH["UDS 0x29 Authentication Gate"]
        DEM["Dem Event And Freeze Frame"]
        CFG["Authenticated Config CRC"]
        OTA["A B Slot Staging And Rollback"]
        SEC["SecOC Freshness And Monitor"]
    end
    TEST --> DCM
    DCM --> AUTH
    AUTH -->|"HSM challenge response"| HSM
    DCM --> DEM
    DCM --> CFG
    DCM --> OTA
    OTA --> BOOT
    SEC --> DEM
    CFG -->|"config_valid"| SAFE["SWC-EN-CCM-SAFE"]
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive UDS request over DoIP"] --> B{"HV contactors open and PARK and IG_OFF?"}
    B -->|"no"| N["Return NRC 0x22 conditions not correct and inhibit routine"]
    B -->|"yes"| C{"Service requires elevated privilege?"}
    C -->|"no"| D["Allow 0x19 and 0x22 read services"]
    C -->|"yes"| E{"UDS 0x29 Authentication via HSM passed?"}
    E -->|"no"| Z["FAIL_SAFE Deny 0x2E 0x31 and log security event"]
    E -->|"yes"| F{"Config CRC and monotonic version valid?"}
    F -->|"no"| Y["Inhibit HV enable and latch U4011"]
    F -->|"yes"| G["Execute 0x2E or 0x31 or A B OTA staging"]
    Y --> Z
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant TST as "DoIP Tester"
    participant DCM as "Dcm Dispatcher"
    participant AUTH as "UDS 0x29 Gate"
    participant HSM as "ECU-SY-HSM"
    participant SAFE as "SWC-EN-CCM-SAFE"
    participant DEM as "Dem"
    TST->>DCM: "0x31 RoutineControl lock self test"
    DCM->>DCM: "Check PARK IG_OFF contactors open"
    DCM->>AUTH: "Privilege check"
    AUTH->>HSM: "Challenge response verification"
    HSM-->>AUTH: "Authentication passed"
    AUTH->>DCM: "Unlock routine"
    DCM->>SAFE: "Request lock self test"
    alt "Contactors closed or 0x29 failed"
        DCM->>TST: "NRC 0x22 or 0x34"
        DCM->>DEM: "Log security or precondition event"
    end
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "DEFAULT Session" as DEF
    state "EXTENDED Session" as EXT
    state "AUTH_PENDING 0x29 Challenge" as AP
    state "AUTH_UNLOCKED" as UNL
    state "ROUTINE_ACTIVE" as RUN
    state "OTA_STAGED A B" as OTA
    state "SECURITY_LOCKED" as LCK
    [*] --> DEF
    DEF --> EXT : "0x10 DiagnosticSessionControl"
    EXT --> AP : "Elevated service requested"
    AP --> UNL : "HSM challenge response valid"
    AP --> LCK : "Authentication failed"
    UNL --> RUN : "0x31 routine with HV open"
    UNL --> OTA : "Signed A B image staged"
    RUN --> EXT : "Routine complete"
    OTA --> DEF : "Boot rollback or slot switch"
    LCK --> DEF : "Session timeout and event latched"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `uds_request`, `ota_image`, `config_item` | UDS PDU / signed blob / CRC struct | DoIP + `0x29` Authentication + HSM signature | Tester / `ECU-SY-BOOT` |
| Input | `fault_event`, `tls_profile_event`, `secoc_fault` | Dem event ID + freeze frame | Debounce + counter | `SWC-EN-CCM-PILOT`, `SWC-EN-CCM-SAFE` |
| Output | `config_valid`, `diagnostic_inhibit` | bool / bool | CRC + monotonic version | `SWC-EN-CCM-SAFE`, `SWC-EN-CCM-PILOT` |
| Output | `security_event` | uint16 enum | No key or billing secret payload | `ECU-SY-SOC` via gateway |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `DcmDispatchRunnable` | Event-driven, P3 | <= 1 ms *(illustrative)* | Non-blocking HSM calls |
| `DemReportRunnable` | 100 ms *(illustrative)* | <= 150 us *(illustrative)* | Freeze frame ring buffer, fixed size |
| `ConfigCheckRunnable` | On boot + on `0x2E`, P2 | <= 300 us *(illustrative)* | CRC32 + version monotonic check |

| Calibration item | Value | Status |
|---|---|---|
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` SecurityAccess legacy only | ISO 14229-1:2026 baseline, [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) |
| `C_OTA_PRECOND_SOC_PCT` | >= 30 *(illustrative)* | `REQ-EN-SEC-004` |
| `C_OTA_PRECOND_LV_V` | >= 12.4 *(illustrative)* | `REQ-EN-SEC-004` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Variant coding CRC or version invalid | CRC32 + monotonic counter | Inhibit HV enable, default safe gate | `U4011` Variant coding invalid *(illustrative)*; `0x2E` authenticated rewrite |
| OTA boot / signature verification failure | HSM signature + boot counter | Rollback previous verified slot | `U2101` Boot verification failed *(illustrative)* |
| SecOC freshness or replay fault | Counter + MAC verification | Discard command, inhibit on repeated loss | `U4012` SecOC authentication failure *(illustrative)* |
| UDS routine requested while HV live | Contactor + current-zero precondition | NRC `0x22`, no routine execution | Diagnostic log entry only |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: bounded, no dynamic memory, explicit init */
#include <stdint.h>
#include <stdbool.h>

#define CCM_CP_FREQ_MIN_HZ 950U   /* illustrative: 1 kHz +/- 5 % */
#define CCM_CP_FREQ_MAX_HZ 1050U  /* illustrative */

typedef struct {
    uint16_t duty_pct;
    uint16_t freq_hz;
    uint8_t  cp_state;
    bool     pp_valid;
} CcmPilotType;

/* Returns false and forces zero ceiling on any invalid pilot input. */
bool Ccm_DeriveCpLimit(const CcmPilotType *pilot, uint16_t *limit_a)
{
    bool ok = false;
    uint16_t lim = 0U;

    if ((pilot != NULL) && (limit_a != NULL)) {
        if ((pilot->freq_hz >= CCM_CP_FREQ_MIN_HZ) &&
            (pilot->freq_hz <= CCM_CP_FREQ_MAX_HZ) &&
            pilot->pp_valid) {
            if ((pilot->duty_pct >= 10U) && (pilot->duty_pct <= 85U)) {
                lim = (uint16_t)((30U * pilot->duty_pct) / 50U); /* D x 0.6 A */
                ok = true;
            } else if ((pilot->duty_pct > 85U) && (pilot->duty_pct <= 96U)) {
                lim = (uint16_t)((5U * (pilot->duty_pct - 64U)) / 2U); /* (D-64) x 2.5 A */
                ok = true;
            } else if ((pilot->duty_pct > 96U) && (pilot->duty_pct <= 97U)) {
                lim = 80U;
                ok = true;
            } else {
                lim = 0U; /* 5 % digital comms or out-of-range -> no analogue ceiling */
            }
        }
        *limit_a = lim;
    }
    return ok;
}
```

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex DTC/DID/RID codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from ISO 14229-1:2026; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31` follow the D6 diagnostic baseline (`REQ-EN-DIA-001..003`). `0x27` is legacy SecurityAccess and `0x29` is Authentication.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `PILOT` | CP pilot invalid (frequency, duty or state E/F) | `cp_limit_a = 0`, hardware inhibit | `0x19`, DID `0xF1C1` |
| `U1012` | `PILOT` | PP resistance coding invalid | Contactor enable inhibited | `0x19`, `0x22` DID `0xF1C2` |
| `U1013` | `PILOT` | ISO 15118-20 offered over TLS 1.2 / plaintext | Reject ceiling, security event | `0x19` security event |
| `U1014` | `PILOT` | EVCC signed ceiling conflicts with CP limit | Clamp to minimum envelope | `0x19`, `0x22` |
| `U2011` | `SAFE` | HVIL channel mismatch or open during charge | Hardware latch-off < 20 ms *(illustrative)* | `0x19` with freeze frame |
| `U2012` | `SAFE` | Port lock stall or false-open | Inhibit contactor enable | `0x31` lock self-test |
| `U2013` | `SAFE` | Port overtemperature or drain ingress | Derate then trip | `0x19`, DID `0xF1C3` |
| `U2014` | `SAFE` | Dual-inverted safety enable mismatch | Permanent inhibit until service reset | `0x31` inhibit self-test |
| `U2015` | `SAFE` | Isolation below ISO 6469-3 / UN R100 floor | Hard-wired HV shutdown request | `0x19`, DID `0xF1C4` |
| `U4011` | `DIAG` | Variant coding CRC / version invalid | HV enable inhibited | `0x2E`, `0x22` |
| `U4012` | `DIAG` | SecOC freshness / replay fault | Discard command, safe state on repeated loss | `0x19` |
| `U2101` | `DIAG` | OTA boot / signature verification failure | Rollback previous verified slot | `0x19` (`REQ-EN-SEC-004`) |

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| CP 1 kHz PWM, 5 % duty for digital comms, current mapping and PP coding | [IEC 61851-1:2017](https://webstore.iec.ch/en/publication/33644) Annex A/B and [SAE J1772-2017 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0402/attachment_1.pdf) Table 5 (accessed 2026-12-26): 1 kHz nominal, `D x 0.6 A` for 10 %..85 %, `(D - 64) x 2.5 A` for 85 %..96 %, 80 A for 96 %..97 %, 5 % (3 %..7 % window) = digital communication required, 0 A outside valid bands; PP resistor coding in Annex B. | `C_CP_DEBOUNCE_MS <= 20 ms` and FTTI < 20 ms *(illustrative)* are not IEC-mandated; IEC 61851-1 Annex A response sequences and PP resistor tolerances must be calibrated per selected inlet and EVSE test matrix. |
| HV shock / isolation / de-energization authority | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) / [EUR-Lex 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) (accessed 2026-12-26): >= 100 ohm/V DC, >= 500 ohm/V AC (500 ohm/V combined AC/DC unless extra AC protection); unmated connector <= 30 V AC / 60 V DC within 1 s or <= 0.2 J with touch current <= 2 mA AC / 10 mA DC. | The CCM port HVIL and lock are one input to the UN R100 isolation and de-energization case; final isolation trip margin, Annex 5A measurement method and contactor weld detection remain OEM calibration items. |
| ISO 15118 EVCC/SECC TLS split | [ISO 15118-20:2022 full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]` and [CharIN TLS implementation guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) (accessed 2026-12-26): EVCC = TLS client; `-20` mandates TLS 1.3 mutual X.509; `-2` PnC uses TLS 1.2; `-20` shall not be offered over TLS 1.2 or plaintext. The 01c protocol matrix bundled `-2`/`-20` under TLS 1.3, which was incorrect. | `REQ-CCM-SEC-001` enforces the split at the G3→G2 boundary; CCM remains pilot/interlock authority and never hosts the SECC role or TLS endpoint. Certificate chain and OCSP/CRL caching stay with `ECU-EN-ISO15118` / `ECU-SY-HSM`. |
| V2L vs V2G variant treatment | [D6 web evidence §2.9](../web-evidence/06-energy-charging-thermal.md) (accessed 2026-12-26): production V2L is ~3.6–3.7 kW AC while V2G via ISO 15118-20 is standards-ready but has low cross-brand interoperability and needs grid-code certification and certified metering. | `REQ-CCM-CFG-002` and `UC-CCM-005` separate the two; port-lock/interlock design must prevent V2L AC export from being mistaken for grid-tied V2G authorisation. |
| Historical catalogue placement | [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) `WEB-A19`: `ZCU-RR`, S32K3 class, CAN FD, ISO 15118, SecOC, ASIL-D. | Placement is consistent with production charge-port regional I/O, but the catalogue's ISO 15118 entry is corrected to an EVCC ceiling interface to `HPC-CENTRAL`, not an on-port SECC stack. |

**Open calibration ledger:** (1) Vehicle HARA and FTTI for CP/PP/HVIL/port-thermal trips; (2) PP resistor tolerance and cable current-coding table for `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001`; (3) IEC 61851-1 Annex A dynamic duty-change response timing; (4) port overtemperature and drain-ingress thresholds with thermistor placement; (5) V2L adapter vs V2G port-authorisation interlock matrix and regional grid-code scope; (6) concrete DTC/DID/RID allocation to OEM diagnostic specification and ISO 14229-1:2026 `0x29` authentication catalogue.

---

## References

- IEC 61851-1:2017 — Electric vehicle conductive charging system — Part 1: General requirements, Annex A (control pilot) and Annex B (proximity): https://webstore.iec.ch/en/publication/33644 ; preview https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf (accessed 2026-12-26)
- SAE J1772 OCT2017 public copy — Table 5 control pilot duty cycle definition and vehicle isolation note: https://downloads.regulations.gov/FHWA-2022-0008-0402/attachment_1.pdf (accessed 2026-12-26)
- IEC 62196-3:2022 — DC and AC/DC pin and contact-tube vehicle couplers: https://standards.iteh.ai/catalog/standards/iec/86e054c8-de5a-4cb4-a814-907ad14f18cb/iec-62196-3-2022 (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety (100 ohm/V DC, 500 ohm/V AC, de-energization): https://www.iso.org/standard/81746.html ; catalog https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021 (accessed 2026-12-26)
- UN Regulation No. 100, Revision 3 — Electric power train safety, paras 5.1.1–5.1.3, Annex 5A: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf ; consolidated EUR-Lex 2024/1955 https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- ISO 15118-20:2022 — Vehicle to grid communication interface — Part 20: https://www.iso.org/standard/77845.html ; public copy with `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]`: https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026 — AC DER, MCS and improved security concept: https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- CharIN implementation guide for TLS with ISO 15118 — avoidance and handling of wrong implementations: https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf (accessed 2026-12-26)
- ISO 26262-3:2018 (HARA and scope), ISO 26262-4:2018 (TSR), ISO 26262-5:2018 (hardware): https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
- UN Regulation No. 10, 07 series — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj ; https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
- ISO 16750-2:2023 — Electrical loads; ISO 16750-4 — Climatic loads: https://www.iso.org/standard/76119.html ; https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)

