# ECU-EN-PYRO Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pyro.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pyro.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept and functional boundary

`ECU-EN-PYRO` owns the **irreversible pyrotechnic HV disconnect path** of an electrified vehicle: it receives an independent hard-wired crash/isolation assertion from the restraint safety island (`ECU-CH-SRS` / `ECU-CH-CRASH`) and a separate hard-wired weld/thermal escalation from `ECU-PT-HV-JB` / `ECU-PT-BMS`, confirms both with an independent safing sensor and a dual-microcontroller AND gate, and fires a pyrofuse or cell-contact disconnect squib that physically severs the HV pack trunk. It is a distinct canonical ID from `ECU-CH-SRS` (occupant restraint squibs and tensioners), from `ECU-PT-HV-JB` (main/charge contactors, precharge, HVIL and active discharge), and from `ECU-EN-EFUSE` (12 V smart switches); discovery audit rank 17 assigns exactly this firing loop, cell-contact opening time, squib diagnostics and crash-signal independence to `ECU-EN-PYRO` ([missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2–§3, §6 row 17).

The controller is **physically and logically independent of the 12 V eFuse distribution chain and of any HPC or ZCU software partition**. Its firing energy comes from a dedicated autarkic capacitor reserve charged from an independent LV critical feed, mirroring the production ACU pattern where capacitors provide 100–200 ms of autarkic operation and two fully isolated deployment voltage regulators supply a nominal 18 V rail with external safing FETs ([D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) `[R26]`). This closes `VLP-016` (post-crash HV isolation defeat when the 12 V feed or `ECU-EN-EFUSE` trips in the same impact) and D2 gap `G12` (explicit `SRS` / `ECU-EN-PWR` / D1 HV disconnect interface). Because firing is irreversible, no CAN FD, SOME/IP or UDS message may directly energise the squib; bus traffic is limited to status, diagnostics, calibration and authenticated non-firing self-tests.

```mermaid
flowchart TD
    SRS["ECU-CH-SRS independent hardwired crash line"] -->|"dual inverted fire request"| ARM["SWC-EN-PYRO-ARM main MCU"]
    CRASH["ECU-CH-CRASH safing confirmation"] -->|"hardwired safing valid"| SAFE["SWC-EN-PYRO-SAFE safety MCU"]
    HVJB["ECU-PT-HV-JB weld and thermal escalation"] -->|"hardwired isolate request"| ARM
    BMS["ECU-PT-BMS isolation and contactor weld status"] -->|"CAN FD E2E P05 status only"| DIAG["SWC-EN-PYRO-DIAG"]
    PWR["ECU-EN-PWR power mode and HV state"] -->|"CAN FD E2E P05 status only"| DIAG
    SAFESENSOR["Independent safing sensor and mechanical crash switch"] -->|"analog dual channel"| SAFE
    ARM -->|"MainFireEnable_A and MainFireEnable_B"| ANDGATE["Hardware dual uC AND gate and safing FET"]
    SAFE -->|"SafeFireEnable and SafingSensorOK"| ANDGATE
    ANDGATE -->|"only all three agree"| SQUIB["SWC-EN-PYRO-SQUIB firing driver"]
    CAP["Autarkic firing capacitor and isolated reserve rail"] --> SQUIB
    SQUIB -->|"high current firing pulse"| PYROFUSE["Pyrofuse and cell contact disconnect squib in HV pack trunk"]
    SQUIB -->|"loop resistance and current sense"| DIAG
    DIAG -->|"UDS 0x19 0x22 0x27 0x29 0x31"| TST["Diagnostic tester via DoCAN gateway"]
    ANDGATE -->|"fire status and lockout"| DIAG
    DIAG -->|"CAN FD E2E P05 pyro state"| HVJB
```

### 1.2 Dual-microcontroller AND-gate firing path and redundancy topology

The firing decision requires simultaneous agreement of **(1)** the main MCU crash/isolation plausibility word in dual-inverted form, **(2)** the independent safety MCU confirmation derived from its own clock, supply and discrete safing input, and **(3)** an analogue safing sensor window comparator outside software control. External safing FETs open only when all three agree; a single-bit upset, a stuck-high analogue window or a bus-forged crash message cannot enable the squib. This is the same dual-µC AND-gate evidence pattern documented for production ACUs, where formal verification of a two-microcontroller architecture yields ASIL-D compliance for unintended deployment while a single-µC variant does not, with a cited probabilistic model target of `10^-8 /h` ([D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) `[R26]`, `https://www.uni-konstanz.de/soft/research/publications/pdf/soft-09-01.pdf`). Independent circuit separation of collision detection, firing determination and firing drive plus a hardware safing gate is documented in `[R26]` (`https://www.denso-ten.com/business/technicaljournal/pdf/24-3.pdf`).

```mermaid
flowchart TD
    MAIN["Main MCU lockstep crash plausibility and isolation evidence"] -->|"Enable_A high and Enable_B low"| HWAND["Discrete AND gate with inverted enable pair"]
    SAFEMCU["Safety MCU independent clock and supply"] -->|"SafeFire high"| HWAND
    SENSE["Analogue safing sensor window comparator"] -->|"SafingOK high"| HWAND
    HWAND --> FET["External dual safing FETs"]
    FET --> DRV["Squib H-bridge firing driver"]
    CAPBANK["Dedicated firing capacitor bank with ESR supervision"] -->|"isolated 18 V nominal rail sourced"| DRV
    DRV -->|"current waveform and loop resistance ADC"| MON["Independent current and voltage monitor"]
    MON -->|"open short or leakage"| LATCH["Hardware latch off and post event lockout"]
    WDG["External watchdog and supply supervisor"] -->|"clock or voltage fault"| LATCH
    LATCH --> FET
    DRV -->|"open circuit"| LOOP["Pyrofuse and cell contact squib"]
    LOOP -->|"post fire open circuit"| MON
```

### 1.3 Placement gate assessment G1–G5

| Gate | Criterion (D6 domain charter) | Assessment for `ECU-EN-PYRO` | Consequence |
|---|---|---|---|
| `G1` | Hard real-time local loop with fast FTTI on `EDGE-LOCAL` | **PASS — binding.** Pyrofuse firing decision and capacitor-backed energy stay local to the HV pack safety island; no Ethernet, HPC or ZCU scheduler is in the firing path | Hardware AND gate and capacitor reserve own FTTI *(illustrative < 10 ms decision, < 20 ms de-energisation including contactor active discharge)*; CAN FD status is not credited |
| `G2` | Regional I/O and local switching on `ZCU-*` | **Explicitly rejected for pyro.** 12 V eFuse channels may power supervisory logic, but a body ZCU must never host the firing loop | Consistent with D2 `G4`/`G7`: pyro loops live inside an isolated safety island, not a ZCU QM partition |
| `G3` | Cross-zone optimisation and external protocols on `HPC-CENTRAL` | **Status consumer only.** `ECU-EN-PWR` and `HPC-COCKPIT` display HV-isolation telltales after the fact | Loss of HPC never suppresses a valid crash or weld firing path |
| `G4` | Independent safety supervision shared with `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-SY-SAFE` | **PASS — dual-µC AND gate plus safing sensor.** Independent supply, clock, safing sensor and external FET gate provide FFI against QM diagnostics | ISO 26262-9:2018 Clause 5.4.9 / Table 1 and Clause 6 FFI evidence required before any relaxed ASIL decomposition |
| `G5` | Retained dedicated ECU to avoid recertification of a certified power-stage or pyro algorithm | **PASS — certified pyro island.** Squib driver ASIC, safing FET qualification and pyrofuse firing waveform are fixed-platform certified items | Keep stable AUTOSAR CP toolchain and isolate UDS/Dem gateway from the ASIL-D firing partition |

### 1.4 Host, SoC class, stack, power/thermal envelope and variants

| Attribute | Derivation | Status |
|---|---|---|
| Host | Dedicated `EDGE-LOCAL` / `SAFETY-ISLAND` pyro controller adjacent to `ECU-PT-HV-JB` in the HV pack trunk; ASIL-D firing partition + QM diagnostic gateway *(illustrative split)* | `DERIVED` from discovery rank 17 and D2 `G4`/`G7` |
| SoC class | AURIX TC3x-class dual-core lockstep main MCU + independent lockstep safety MCU, HSM, PSI5 or discrete safing sensor front end, squib driver ASIC with safing FETs and capacitor charge/ESR diagnostics *(illustrative selection; production airbag IC class documented in `[R26]`)* | `[R26]` + *(illustrative part class)* |
| Stack | AUTOSAR CP R24-11 / R26-11 class: `RTE`, `E2E` Library P05, `SecOC`, `Com`, `CanIf`, `Dem`, `Dcm`, `FiM`, `NvM`, `WdgM`, `Csm`; hard-wired discrete safety path outside AUTOSAR OS scheduling; UDS ISO 14229-1:2026 over DoCAN with gateway DoIP | D6/D2 stack baseline; [AUTOSAR R26-11 Functional Safety Measures](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D *(illustrative)*, unintended-firing FTTI < 10 ms *(illustrative)*, crash-to-HV-severing < 20 ms *(illustrative)* excluding contactor/active-discharge time; dual-uC probabilistic target `10^-8 /h` *(sourced `[R26]` for ACU class)*; SEooC-FFI between QM UDS gateway and ASIL-D firing path | Pending OEM HARA; `10^-8 /h` `[R26]` |
| Firing energy | Dedicated autarkic firing capacitor with 100–200 ms reserve and nominal 18 V isolated deployment rail *(sourced `[R26]` for production ACU class)*; pyrofuse firing current and waveform *(illustrative, supplier-specific)* | `[R26]` + *(illustrative waveform)* |
| Power envelope | 12 V code A operating range 6–16 V DC and 18 V / 60 min long-term overvoltage per ISO 16750-2:2023 *(sourced)*; cold-crank dip survival with capacitor hold-up; quiescent target *(assumption)* | ISO 16750-2:2023 + *(assumption)* |
| Thermal envelope | -40 to +125 °C junction-grade and -40 to +85 °C ambient *(assumption)*; capacitor ESR and squib resistance derated across temperature; cold-soak firing-energy margin proof | *(assumption)* |
| EMC | UN R10 07 series (EUR-Lex 2026/2583) radiated immunity extended to 6 GHz and conducted transients; no unintended firing during EMC, ESD or ISO 7637-2 pulse test | Public standard + *(test limits assumption)* |
| `VAR-CEV-001` (Compact EV) | 400 V class single HV pack, one pyrofuse in pack trunk, crash-confirmed HV disconnect and contactor-weld escalation enabled *(assumption)* | D2 `G12`, D1 `G-09` |
| `VAR-PSUV-001` (Premium SUV) | 800 V class HV bus, dual pyrofuse or pyrofuse plus cell-contact disconnect channels, 6–8 HVIL loop connectors, higher creepage/clearance *(assumption)* | Variant applicability |
| `VAR-CVAN-001` (Commercial van) | 400 V / 48 V mild-hybrid option with pyrofuse omitted *(assumption)*; firing loop diagnosed as not-equipped and locked out; hard-wired contactor path retained | Variant applicability |

### 1.5 Operating modes

```mermaid
stateDiagram-v2
    [*] --> POWER_ON_RESET
    state "POWER_ON_RESET: secure boot and variant signature check" as POWER_ON_RESET
    state "ARMED: dual uC and safing sensor ready" as ARMED
    state "DISARMED: service safing interlock active" as DISARMED
    state "CRASH_PENDING: hardwired crash or weld asserted" as CRASH_PENDING
    state "FIRING: capacitor pulse to pyrofuse" as FIRING
    state "FIRED_LOCKOUT: irreversible open and pyro diagnostics locked" as FIRED_LOCKOUT
    state "FAULT_SAFE: firing path disabled and warning latched" as FAULT_SAFE
    state "SLEEP: parked monitoring with capacitor charge maintained" as SLEEP
    POWER_ON_RESET --> FAULT_SAFE: "boot_signature_invalid OR variant_crc_bad"
    POWER_ON_RESET --> DISARMED: "service_safing_active"
    POWER_ON_RESET --> ARMED: "capacitor_charge_ok AND safing_sensor_ok"
    DISARMED --> ARMED: "authenticated_service_exit AND safing_verified"
    ARMED --> SLEEP: "IG_OFF AND no_crash AND capacitor_ok"
    SLEEP --> ARMED: "hardwired_wakeup OR IG_ON"
    ARMED --> CRASH_PENDING: "hardwired_crash OR weld_escalation"
    CRASH_PENDING --> FIRING: "MainEnable_A AND MainEnable_B AND SafeFire AND SafingOK"
    CRASH_PENDING --> FAULT_SAFE: "any_gate_disagree OR capacitor_undervoltage"
    FIRING --> FIRED_LOCKOUT: "firing_pulse_complete AND loop_open_confirmed"
    FIRING --> FAULT_SAFE: "squib_open_or_short_before_pulse"
    ARMED --> FAULT_SAFE: "squib_resistance_out_of_window OR capacitor_charge_fail"
    FAULT_SAFE --> POWER_ON_RESET: "ignition_cycle AND fault_cleared AND auth_passed"
    FIRED_LOCKOUT --> POWER_ON_RESET: "authenticated_service_replacement_only"
```

---
