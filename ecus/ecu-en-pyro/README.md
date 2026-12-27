# ECU-EN-PYRO ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pyro.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pyro.md).

# ECU-EN-PYRO — HV Pyrotechnic Fuse / Cell-Contact Disconnect Controller: Per-ECU V-Model Dossier

**Level:** DOM / SYS.1 / HAZ / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Canonical ID:** `ECU-EN-PYRO` · **Canonical name:** `HV Pyrotechnic Fuse / Cell-Contact Disconnect Controller` · **Domain:** D6 Energy, Charging & Thermal · **Priority:** P2 · **Production status:** Production  
**Input provenance:** `DERIVED` (Wave B discovery rank 17, [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2–§3, D1 gap `G-09` and D2 gap `G12`) · `WEB-A##` / `WEB-B##` ([D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) `[R26]`/`[R27]`; [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) `G-D6-09`) · `USER-##` (underlying [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D1/D2/D6 HV and restraint inventory) · `DERIVED` (V-cycle decomposition and SWC partitioning in this dossier).  
**Host:** dedicated `EDGE-LOCAL` pyro safety island adjacent to the HV pack junction (`SAFETY-ISLAND` class, not a `ZCU-*` software partition) · **SoC class:** dual-microcontroller lockstep main MCU + independent safety MCU with hardware safing-sensor AND gate and autarkic firing capacitor · **Stack:** AUTOSAR CP R24-11 / R26-11 class, CAN FD with E2E P05 and SecOC, hard-wired crash and HV-inhibit lines, DoCAN UDS with gateway DoIP · **Safety target:** ASIL-D *(illustrative pending OEM HARA)* · **Placement:** `EDGE-LOCAL` / `G1` + `G4` + `G5`  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Status:** Working derivation aligned to [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [D6 domain V-Model](../domains/06-energy-charging-thermal.md), [D2 domain V-Model](../domains/02-chassis-braking-dynamics.md) and [D1 domain V-Model](../domains/01-powertrain-propulsion.md)  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) · [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) · [Discovery audit](../audits/missing-ecu-discovery.md) · [Vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md) (`VLP-016`) · Sibling dossiers [ECU-CH-SRS](./ecu-ch-srs.md), [ECU-CH-CRASH](./ecu-ch-crash.md), [ECU-PT-HV-JB](./ecu-pt-hv-jb.md), [ECU-PT-BMS](./ecu-pt-bms.md), [ECU-EN-PWR](./ecu-en-pwr.md), [ECU-EN-EFUSE](./ecu-en-efuse.md)

**Calibration rule:** every ASIL, FTTI, firing current, resistance window, capacitor voltage, isolation-trip margin, quiescent current and temperature threshold not quoted verbatim from a cited public source is marked *(illustrative)* or *(assumption)* pending OEM HARA, HV architecture and pyrotechnic supplier qualification. Spec Kit and `spec-kit-v-model` are toolchain references in plain code only; no local-only paths are linked.

---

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

## 2. Use Cases (>=6)

| ID | Use case | Trigger and preconditions | Primary ECU / SWC participants | Expected outcome | Trace |
|---|---|---|---|---|---|
| `UC-EN-PYRO-01` | Severe frontal crash post-crash HV disconnect | Hard-wired crash assertion from `ECU-CH-SRS` plus independent safing sensor confirmation; HV bus energised | `SWC-EN-PYRO-ARM`, `SWC-EN-PYRO-SAFE`, `SWC-EN-PYRO-SQUIB` | Dual-µC AND gate fires pyrofuse from capacitor reserve; HV pack trunk severed independently of 12 V eFuse and HPC; `HV_Isolated` status broadcast | `UC-CH-006`, `UC-SRS-004`, `VLP-016`; `REQ-EN-PYRO-FUN-01` |
| `UC-EN-PYRO-02` | Contactor weld or hard isolation fault escalation | `ECU-PT-HV-JB` detects commanded-open contactor voltage near DC link > 100 ms *(illustrative)*, or `ECU-PT-BMS`/IMD reports isolation below regulatory floor | `ECU-PT-HV-JB`, `ECU-PT-BMS`, `SWC-EN-PYRO-ARM`, `SWC-EN-PYRO-SAFE` | Pyrofuse fires on independent hard-wired escalation after safing plausibility; active discharge completes; propulsion unavailable | `UC-HVJB-03`, `UC-BMS-03`, `UC-PT-13`; `REQ-EN-PYRO-FUN-02` |
| `UC-EN-PYRO-03` | Spurious crash message or single-bit upset rejection | Forged or E2E-corrupted `CH_SRS_HVDisconnectReq` on CAN FD; no hard-wired crash or safing sensor assertion | `SWC-EN-PYRO-DIAG`, `SWC-EN-PYRO-ARM`, `SWC-EN-PYRO-SAFE` | No firing; E2E/SecOC DTC logged; discrete gate stays closed; non-pyro status reporting retained | `REQ-SRS-SEC-002`, `REQ-EN-PYRO-SEC-01` |
| `UC-EN-PYRO-04` | Squib open, short or capacitor charge fault | Ignition-on periodic loop resistance and capacitor ESR supervision detects out-of-window value *(illustrative)* | `SWC-EN-PYRO-SQUIB`, `SWC-EN-PYRO-DIAG` | Affected firing loop inhibited, red HV/isolation warning lamp and Dem freeze frame; unaffected independent contactor path retained | `REQ-SRS-IF-003`, `REQ-EN-PYRO-DIA-01` |
| `UC-EN-PYRO-05` | Service safing and authenticated non-firing self-test | Workshop standstill, HV contactors open, UDS `0x29` Authentication passed, pyro safing interlock physically engaged | `SWC-EN-PYRO-DIAG`, `SWC-EN-PYRO-SQUIB`, `SWC-EN-PYRO-SAFE` | `0x31` RoutineControl executes capacitor charge test, squib continuity check and safing-gate self-test with no firing output; results read via `0x22` | `REQ-CH-SEC-004`, `REQ-EN-PYRO-DIA-03` |
| `UC-EN-PYRO-06` | Post-firing lockout and evidence preservation | Pyrofuse has fired irreversibly; vehicle recovered by service | `SWC-EN-PYRO-SQUIB`, `SWC-EN-PYRO-DIAG` | Firing loop permanently locked out until authenticated component replacement; `0x19` retains freeze frame and tamper-evident firing record; `0x31` firing-capable routines blocked | `REQ-CH-DIA-004`, `REQ-EN-PYRO-SEC-03` |
| `UC-EN-PYRO-07` | UN R156 update and RXSWIN consistency check | OTA campaign stages A/B pyro calibration image via `ECU-SY-UCU`; `ECU-EN-PWR` verifies HV preconditions | `SWC-EN-PYRO-DIAG`, `ECU-SY-UCU`, `ECU-EN-PWR` | Signed image verified in HSM, rollback on boot failure, RXSWIN updated only after confirmation; mismatched calibration inhibits arming | UN R156 01 series; `REQ-EN-PYRO-CFG-02` |

---

## 3. Mandatory Requirement Catalogue (All 8 Types, 32 Rows)

Canonical trace IDs cite [D6 domain V-Model](../domains/06-energy-charging-thermal.md), [D2 domain V-Model](../domains/02-chassis-braking-dynamics.md), [D1 domain V-Model](../domains/01-powertrain-propulsion.md), [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) and [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PYRO-FUN-01` | SYS.1 / SWE.1 | On a hard-wired crash assertion correlated with an independent safing sensor and dual-µC AND gate, the controller shall fire the HV pyrofuse within the allocated FTTI *(illustrative < 10 ms decision)* without depending on CAN FD, Ethernet, `ECU-EN-EFUSE` or `HPC-CENTRAL`. | Post-crash HV de-energisation must survive battery or 12 V feed severance | ASIL-D *(illustrative)* / P0 | `VLP-016`, D2 `G12`, `[R26]`; `UC-EN-PYRO-01` | Crash sled + battery-cut HIL (`ATP-EN-PYRO-001`, `STP-EN-PYRO-001`) | `UC-EN-PYRO-01` |
| `REQ-EN-PYRO-FUN-02` | SYS.2 / SWE.1 | On a hard-wired contactor-weld or hard isolation-fault escalation from `ECU-PT-HV-JB` or `ECU-PT-BMS`, the controller shall fire the pyrofuse or cell-contact disconnect after safing plausibility and command no re-energisation. | Independent mitigation for welded contactors (`G-09`) | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-004`, `REQ-PT-HVJB-SAF-003`, D1 `G-09` | Weld-injection bench and HIL (`STP-EN-PYRO-002`) | `UC-EN-PYRO-02` |
| `REQ-EN-PYRO-FUN-03` | SYS.1 / SWE.2 | The controller shall publish `PyroArmed`, `PyroFired`, `PyroLoopFault` and `HV_Isolated` status over E2E-protected CAN FD to `ECU-PT-HV-JB`, `ECU-PT-BMS` and `ECU-EN-PWR`, and shall not accept a network write as a firing command. | FFI between QM bus consumers and ASIL-D firing path | ASIL-D *(illustrative)* / P0 | `REQ-SRS-FUN-003`, D2 `G12` | Integration negative write test (`ITP-EN-PYRO-002`) | `UC-EN-PYRO-01`, `UC-EN-PYRO-03` |
| `REQ-EN-PYRO-FUN-04` | SWE.1 / SWE.3 | After a confirmed firing event, all firing outputs shall be permanently latched off and pyro-capable diagnostics inhibited until authenticated component replacement. | Irreversible pyrotechnic actuator requires post-event lockout | ASIL-D *(illustrative)* / P0 | `REQ-CH-DIA-004`, `REQ-SRS-DIA-004` | Post-fire UDS lockout test (`ITP-EN-PYRO-004`) | `UC-EN-PYRO-06` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PYRO-PER-01` | SYS.2 / HWE | From hard-wired crash or weld assertion to confirmed pyrofuse open, the complete path shall complete within the vehicle-level de-energisation budget *(illustrative < 20 ms, supplier waveform calibration open)* with capacitor reserve of 100–200 ms *(sourced `[R26]` for ACU class)*. | FTTI allocation across sensing, decision and firing | ASIL-D *(illustrative)* / P0 | `[R26]`, `REQ-EN-PER-001` | High-speed current/voltage capture on sled and bench (`STP-EN-PYRO-001`) | `UC-EN-PYRO-01`, `UC-EN-PYRO-02` |
| `REQ-EN-PYRO-PER-02` | SYS.2 / SWE.3 | The main and safety MCU firing plausibility runnables shall execute on independent 2 ms *(illustrative)* and 1 ms *(illustrative)* cyclic tasks with independent clocks, and the discrete hardware AND gate shall arbitrate without software wait states. | Deterministic dual-µC AND gating | ASIL-D *(illustrative)* / P0 | `[R26]`; `REQ-CH-SAF-003` | WCET, task-jitter and bit-flip fault injection (`UTP-EN-PYRO-001`, `ITP-EN-PYRO-001`) | `UC-EN-PYRO-01` |
| `REQ-EN-PYRO-PER-03` | SWE.1 / SWE.2 | Squib loop resistance, capacitor voltage and safing sensor plausibility shall be sampled at 10 ms *(illustrative)* with debounce of 3 consecutive invalid samples *(illustrative)* and no nuisance firing inhibition on a single transient sample. | Availability versus false-inhibit trade-off | ASIL-D *(illustrative)* / P1 | `REQ-SRS-IF-003`, `[R26]` | SIL fault-injection and boundary test (`UTP-EN-PYRO-002`) | `UC-EN-PYRO-04` |

### 3.3 Safety requirements (ISO 26262 / ISO 21448)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PYRO-SAF-01` | SYS.1 (Safety Goal) / HAZ | Prevent unintended pyrofuse or cell-contact firing: main MCU dual-inverted enable pair, independent safety MCU confirmation and analogue safing sensor must all agree before external safing FETs can open; single-point and latent dual-point faults shall not enable firing. | HARA: unintended HV disconnection, loss of propulsion and unsafe roadside stop | ASIL-D *(illustrative)* / P0 | `HAZ-EN-PYRO-001`, `[R26]`, ISO 26262-9:2018 Clause 5.4.9 / Table 1 | FTA/FMEDA + bit-flip and stuck-pin fault injection (`ATP-EN-PYRO-002`, `STP-EN-PYRO-003`) | `UC-EN-PYRO-01`, `UC-EN-PYRO-03` |
| `REQ-EN-PYRO-SAF-02` | SYS.1 (Safety Goal) / HAZ | Prevent failure to sever HV on a deployable crash or confirmed welded-contact fault: independent capacitor-backed supply, redundant loop path and post-command open-circuit confirmation shall sustain firing even after 12 V loss or `ECU-EN-EFUSE` trip. | HARA: post-crash electric shock and thermal hazard | ASIL-D *(illustrative)* / P0 | `HAZ-EN-PYRO-002`, `VLP-016`, ISO 6469-3:2021, UN R100 Rev.3 | Battery-cut sled and weld bench (`ATP-EN-PYRO-001`, `STP-EN-PYRO-001`) | `UC-EN-PYRO-01`, `UC-EN-PYRO-02` |
| `REQ-EN-PYRO-SAF-03` | SYS.2 / HWE | Keep firing FETs, safing switches, firing capacitor and squib loop inside an isolated pyro safety island; no ZCU QM partition or HPC VM may drive a pyro firing output without MPU-backed FFI evidence and an independent safing gate. | D2 `G4`/`G7` production pyro boundary | ASIL-D *(illustrative)* / P0 | `REQ-SRS-SAF-004`, ISO 26262-9:2018 Clause 6 | Partitioning, bus-matrix and FFI audit (`STP-EN-PYRO-004`) | `UC-EN-PYRO-03` |
| `REQ-EN-PYRO-SAF-04` | SYS.2 / SWE.3 | Apply ISO 21448:2022 SOTIF trigger-condition analysis to crash-pulse and safing-sensor functional insufficiencies *(assumption: no fault present but hazardous unintended or missed firing)* and record residual risk acceptance. | SOTIF complements ISO 26262 for intended-function insufficiency | ASIL-D / SOTIF *(assumption)* / P1 | ISO 21448:2022; `REQ-EN-PYRO-SAF-01`, `REQ-EN-PYRO-SAF-02` | Scenario-based trigger-condition review (`ATP-EN-PYRO-003`) | `UC-EN-PYRO-01`, `UC-EN-PYRO-03` |
| `REQ-EN-PYRO-SAF-05` | SYS.2 / HWE | After firing, verify HV isolation resistance against the class-B2 regulatory floor (>= 100 ohm/V DC, >= 500 ohm/V AC per ISO 6469-3:2021 / UN R100) together with `ECU-PT-HV-JB` active discharge; HV warning telltale remains active until service isolation is confirmed. | Normative shock protection after disconnect | ASIL-D *(illustrative)* / P0 | ISO 6469-3:2021, UN R100 Rev.3, `G-D6-09` | Post-crash isolation measurement and active-discharge test (`ATP-EN-PYRO-004`) | `UC-EN-PYRO-01`, `UC-EN-PYRO-02` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PYRO-SEC-01` | SYS.2 / SWE.2 | Protect crash and isolation status PDUs with AUTOSAR E2E P05 and SecOC MAC plus freshness; a forged or replayed `CH_SRS_HVDisconnectReq` shall never enable the firing gate. | TARA: spoofed crash command causing malicious HV cut | ASIL-D / SEC-P0 | `REQ-SRS-SEC-002`, [AUTOSAR R24-11 E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26 | Replay and MAC-mismatch ITP (`ITP-EN-PYRO-003`) | `UC-EN-PYRO-03` |
| `REQ-EN-PYRO-SEC-02` | SYS.2 / SWE.2 | Enforce HSM-rooted secure boot with signed A/B images, rollback protection and signed calibration/variant data before arming the firing path; any signature or RXSWIN mismatch shall hold the controller in `FAULT_SAFE`. | UN R155 CSMS and UN R156 SUMS integrity | ASIL-D / SEC-P0 | `REQ-SRS-SEC-001`, UN R156 01 series | Signed/unsigned image and downgrade test (`STP-EN-PYRO-005`) | `UC-EN-PYRO-07` |
| `REQ-EN-PYRO-SEC-03` | SWE.1 / SWE.3 | Reject `0x2E` calibration writes and any `0x31` routine that touches firing or safing outputs unless UDS `0x29` Authentication has passed and a physical service safing interlock is engaged; retain legacy `0x27` SecurityAccess only for non-safety diagnostic sessions with rate limiting. | Separate legacy seed/key `0x27` from certificate-based `0x29` per ISO 14229-1:2026 | ASIL-D / SEC-P0 | ISO 14229-1:2026; `REQ-CH-SEC-004`, `REQ-SRS-SEC-003` | NRC `0x33`/`0x34` negative test for `0x27` and `0x29` (`ITP-EN-PYRO-004`) | `UC-EN-PYRO-05`, `UC-EN-PYRO-06` |
| `REQ-EN-PYRO-SEC-04` | SYS.2 / SWE.2 | Provide no direct network, diagnostic or OTA write path to the discrete firing latch; log tamper and authentication-failure events to `ECU-SY-EDR` / security log without suppressing a valid crash firing path. | FFI between security event handling and safety path | ASIL-D / SEC-P0 | `REQ-PT-HVJB-SEC-003`, ISO/SAE 21434:2021 | Bus-matrix and security-event audit (`ITP-EN-PYRO-005`) | `UC-EN-PYRO-03`, `UC-EN-PYRO-06` |

### 3.5 Diagnostics requirements (DTC/UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PYRO-DIA-01` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1:2026 services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over DoCAN with gateway DoIP ISO 13400, distinguishing `0x27` SecurityAccess (seed/key) from `0x29` Authentication (certificate-based). | Workshop access and regulatory evidence retrieval | ASIL-D / P1 | `REQ-SRS-DIA-001`, ISO 14229-1:2026 | UDS conformance and NRC suite (`ITP-EN-PYRO-004`) | `UC-EN-PYRO-05`, `UC-EN-PYRO-06` |
| `REQ-EN-PYRO-DIA-02` | SWE.1 / SWE.3 | Latch DTC with freeze frame and red HV/isolation warning for squib resistance out of window, firing capacitor charge or ESR fail, safing FET fault, safing sensor out of window and dual-µC disagreement; inhibit only the affected loop where redundancy permits. | Fault containment and workshop root cause | ASIL-D *(illustrative)* / P0 | `REQ-SRS-DIA-002`, `[R26]` | Fault-injection matrix (`STP-EN-PYRO-003`, `UTP-EN-PYRO-002`) | `UC-EN-PYRO-04` |
| `REQ-EN-PYRO-DIA-03` | SWE.3 | Provide `0x31` RoutineControl for capacitor charge test, squib continuity check and safing-gate self-test only under standstill, HV contactors open, authenticated `0x29` session and physical safing interlock; no routine may assert a firing pulse. | Prevent workshop-triggered irreversible deployment | ASIL-D / P0 | `REQ-CH-DIA-003`, `REQ-SRS-DIA-003` | Routine allow-list and interlock bypass test (`ITP-EN-PYRO-004`) | `UC-EN-PYRO-05` |
| `REQ-EN-PYRO-DIA-04` | SYS.2 / SWE.2 | Report RXSWIN, calibration signature, firing-record and pyro-lockout state via `0x22` DIDs and preserve tamper-evident firing evidence after a deployment until authenticated service replacement. | UN R156 and forensic evidence | ASIL-D / P1 | `REQ-CH-DIA-004`, UN R156 01 series | DID read and post-fire lockout test (`ITP-EN-PYRO-004`) | `UC-EN-PYRO-06`, `UC-EN-PYRO-07` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PYRO-CFG-001` | SYS.1 / SWE.1 | Signed variant coding shall bind HV bus class, pyrofuse count, pyrofuse firing waveform ID, cell-contact channel presence and safing-sensor type at secure boot; mismatch shall inhibit arming while preserving crash logging. | Prevent calibration mismatch across CEV/PSUV/CVAN | ASIL-D *(illustrative)* / P0 | `REQ-PT-HVJB-CFG-001`, `REQ-EN-CFG-004` | Variant CRC injection (`UTP-EN-PYRO-003`) | `UC-EN-PYRO-07` |
| `REQ-EN-PYRO-CFG-002` | SYS.2 / SWE.2 | OTA updates shall use A/B slots, signature verification, rollback on boot failure and preconditions of PARK, IG_OFF, HV contactors open and signed RXSWIN update; a downgraded calibration shall inhibit arming. | UN R156 01 series in force 2026-06-04 | SEC / P1 | `REQ-EN-SEC-004`, UN R156 01 series | OTA campaign fault injection (`STP-EN-PYRO-005`) | `UC-EN-PYRO-07` |
| `REQ-EN-PYRO-CFG-003` | SWE.1 / SWE.3 | In `VAR-CVAN-001` where pyrofuse is not fitted, the channel shall be coded not-equipped, firing outputs latched off and `0x19` reports a configured absence rather than an active fault. | Variant gating without false warnings | QM / P2 | Discovery rank 17 variant applicability *(assumption)* | Variant matrix ATP (`ATP-EN-PYRO-003`) | `UC-EN-PYRO-04` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PYRO-IF-001` | SYS.2 / HWE | Provide two independent hard-wired dual-inverted crash/isolation inputs from `ECU-CH-SRS` / `ECU-CH-CRASH` and `ECU-PT-HV-JB`, plus a dedicated hard-wired safing-sensor input with window comparator, independent of CAN FD and 12 V eFuse feeds. | Crash-signal independence (`VLP-016`) | ASIL-D *(illustrative)* / P0 | D2 `G12`, `VLP-016`, `[R26]` | Pin-level fault injection and harness cut test (`STP-EN-PYRO-001`) | `UC-EN-PYRO-01`, `UC-EN-PYRO-02` |
| `REQ-EN-PYRO-IF-002` | SYS.2 / SWE.2 | Supervise CAN FD E2E P05 + SecOC status PDUs from `ECU-PT-BMS`, `ECU-PT-HV-JB` and `ECU-EN-PWR`; E2E loss shall be reported via Dem and shall never assert or inhibit an independent hard-wired firing path. | E2E is detection only and cannot enforce safety | ASIL-D *(illustrative)* / P0 | `REQ-SRS-SEC-002`, [AUTOSAR R24-11 E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26 | E2E CRC/counter/timeout ITP (`ITP-EN-PYRO-003`) | `UC-EN-PYRO-03` |
| `REQ-EN-PYRO-IF-003` | HWE / SWE.3 | Supervise pyrofuse loop resistance, firing-current waveform and capacitor voltage/ESR through dedicated ADC channels with calibrated open, short and leakage windows *(illustrative)*; provide loop-open confirmation after firing. | Squib diagnostics parity with ACU | ASIL-D *(illustrative)* / P0 | `REQ-SRS-IF-003`, `[R26]` | Loop-simulator bench and UTP (`UTP-EN-PYRO-002`, `STP-EN-PYRO-001`) | `UC-EN-PYRO-04`, `UC-EN-PYRO-06` |
| `REQ-EN-PYRO-IF-004` | SYS.2 / SWE.2 | Expose UDS over DoCAN through `ECU-NW-DIAG` with gateway DoIP ISO 13400; crash-confirmed status to `ECU-IF-ECL` and `ECU-PT-BMS` is best-effort status only and does not gate firing or eCall independence. | Diagnostic and eCall boundary | ASIL-D / P1 | `REQ-IF-ECL`, D2 `G12` | Gateway conformance and no-dependency test (`ITP-EN-PYRO-005`) | `UC-EN-PYRO-05` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PYRO-ENV-001` | HWE | Withstand ISO 16750-2:2023 code A operating range 6–16 V DC, 18 V / 60 min overvoltage and transient pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b without loss of pyro arming or unintended firing. | Automotive LV transient survival | ASIL-D *(illustrative)* / P0 | `REQ-EN-ENV-002`, ISO 16750-2:2023 | Transient generator bench with armed squib simulator (`STP-EN-PYRO-006`) | `UC-EN-PYRO-01`, `UC-EN-PYRO-04` |
| `REQ-EN-PYRO-ENV-002` | HWE | Demonstrate UN R10 07 series radiated immunity to 6 GHz, conducted immunity and emissions with firing loop and safing sensor armed, plus ESD immunity; no unintended firing or inhibited valid firing. | EMC robustness of irreversible actuator | ASIL-D *(illustrative)* / P0 | `REQ-SRS-ENV-001`, UN R10 07 series (EUR-Lex 2026/2583) | EMC chamber with armed loop simulator (`STP-EN-PYRO-006`) | `UC-EN-PYRO-03`, `UC-EN-PYRO-04` |
| `REQ-EN-PYRO-ENV-003` | HWE / SWE.1 | Maintain capacitor ESR, squib resistance window and safing-sensor calibration over -40 to +85 °C ambient *(assumption)* and -40 to +125 °C junction; prove cold-soak firing-energy margin before release. | Low-temperature energy and resistance drift | ASIL-D *(illustrative)* / P0 | `REQ-SRS-ENV-004`, `REQ-CH-ENV-005` | Thermal chamber and cold-soak sled (`ATP-EN-PYRO-004`) | `UC-EN-PYRO-01`, `UC-EN-PYRO-04` |
| `REQ-EN-PYRO-ENV-004` | HWE | Provide an independent capacitor-backed reserve supply for the firing path that survives 12 V collapse and `ECU-EN-EFUSE` trip for the full 100–200 ms autarkic window *(sourced `[R26]` for ACU class)*; supervise reserve charge continuously. | `VLP-016` survivability | ASIL-D *(illustrative)* / P0 | `VLP-016`, `[R26]`, `REQ-PT-HVJB-ENV-003` | Battery-cut and hold-up bench (`STP-EN-PYRO-001`) | `UC-EN-PYRO-01`, `UC-EN-PYRO-02` |

---

## 4. V-Model Chain and Paired Test Artefacts

Development and test artefacts use the Spec Kit + `spec-kit-v-model` ID schema (`REQ`/`HAZ`/`SYS`/`ARCH`/`MOD` paired with `ATP`/`STP`/`ITP`/`UTP`). Each exit gate carries `**Status**: Approved`; the `Implements`-directive guard forbids a requirement without a paired test and vice versa.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-PYRO-DOM-001` | Wave B rank 17 pyrofuse/cell-contact disconnect boundary, `VLP-016`, D1 `G-09`, D2 `G12`, variants `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001`, UN R100 Rev.3 + ISO 6469-3:2021 envelope | `ATP-EN-PYRO-DOM-001` | Vehicle acceptance: post-crash HV de-energisation, isolation resistance, driver warning, variant applicability | `ECU-EN-PYRO`, `UC-EN-PYRO-01..07` | G0→G1 |
| `SYS.1` | `REQ-EN-PYRO-SYS1-001` | Customer-visible `UC-EN-PYRO-01..07`; Safety Goals `SG-EN-PYRO-01` prevent unintended firing and `SG-EN-PYRO-02` prevent failure to sever HV; FTTI *(illustrative)* | `ATP-EN-PYRO-SYS1-001` | Vehicle HARA acceptance, sled crash, weld escalation, SOTIF trigger-condition review | `REQ-EN-PYRO-FUN-01..04`, `REQ-EN-PYRO-SAF-01..02`, `REQ-EN-PYRO-SAF-04` | G1 |
| `HAZ` | `HAZ-EN-PYRO-001`, `HAZ-EN-PYRO-002` | HARA hazard and risk analysis: unintended pyrofuse firing (H1, loss of propulsion / roadside stop) and failure to sever HV on crash or weld (H2, electric shock / thermal hazard); ASIL-D *(illustrative)* derived from `SG-EN-PYRO-01/02` with ISO 6469-3:2021 and UN R100 complementary electrical-safety scope | `ATP-EN-PYRO-HAZ-001`, `STP-EN-PYRO-HAZ-001` | FTA, FMEDA and fault-injection acceptance on H1/H2 with dual-µC AND gate, safing sensor and capacitor reserve; SOTIF trigger-condition review | `HAZ-EN-PYRO-001`, `HAZ-EN-PYRO-002`, `REQ-EN-PYRO-SAF-01..02`, `REQ-EN-PYRO-SAF-04` | G1→G2 |
| `SYS.2` | `SYS-EN-PYRO-001`, `HAZ-EN-PYRO-003` | Allocation to `EDGE-LOCAL` pyro safety island, dual-µC AND gate + safing sensor, hard-wired `SRS`/`HV-JB` inputs, E2E P05 + SecOC status, SEooC-FFI contract, UN R156 OTA preconditions | `STP-EN-PYRO-SYS2-001` | HIL: crash-signal independence, battery cut, weld escalation, forged CAN FD, FFI and OTA rollback | All `REQ-EN-PYRO-*` | G2 |
| `HWE` | `ARCH-EN-PYRO-HW-001` | Dual lockstep MCUs with independent clock/supply, analogue safing sensor window comparator, discrete AND gate, external safing FETs, squib driver ASIC, autarkic firing capacitor, ADC loop supervision, ISO 16750-2/-4 and UN R10 margins | `STP-EN-PYRO-HWE-001` | FMEDA, pin/power/capacitor fault injection, EMC and transient chamber, thermal soak, HI-pot and isolation check | `REQ-EN-PYRO-PER-01`, `REQ-EN-PYRO-SAF-01..03`, `REQ-EN-PYRO-ENV-001..004` | G2 |
| `SWE.1` | `REQ-EN-PYRO-SWE1-001` | SSR for dual-inverted fire-enable storage, safing confirmation, squib/capacitor diagnostics, E2E/SecOC supervision, Dem reporting, `0x27` vs `0x29` UDS, signed configuration and RXSWIN | `STP-EN-PYRO-SWE1-001` | SIL requirement verification with injected ADC, E2E, SecOC, safing and UDS stimulus | `REQ-EN-PYRO-FUN-*`, `REQ-EN-PYRO-SAF-*`, `REQ-EN-PYRO-SEC-*`, `REQ-EN-PYRO-DIA-*` | G3 |
| `SWE.2` | `ARCH-EN-PYRO-SW-001` | AUTOSAR CP layering, 4-SWC partitioning across main and safety MCUs, RTE/VFB ports, ASIL-D OS-Applications and QM diagnostic partition, HSM/Csm, Dem/Dcm/NvM/WdgM integration | `ITP-EN-PYRO-SWE2-001` | SIL/bus integration: RTE wiring, dual-µC cross-check, E2E P05 + SecOC, UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x31`, FFI evidence | `ARCH-EN-PYRO-SW-001`, `REQ-EN-PYRO-IF-01..04` | G3 |
| `SWE.3` | `MOD-EN-PYRO-001` | Runnable and state-machine contracts, dual-inverted enable storage, bounded debounce counters, saturated loop-resistance arithmetic, permanent post-fire lockout and explicit return codes | `UTP-EN-PYRO-SWE3-001` | Unit test: boundary resistance/voltage, single-bit upsets, injected safing/E2E faults, stubbed Dem, post-fire lockout | `MOD-EN-PYRO-001`, all 4 SWCs | G4 |
| `SWE.4` | `MOD-EN-PYRO-002` | Static-allocation MISRA C:2025 / CERT C constructs, no dynamic memory, explicit initialisation, guarded firing latch with independent inverse check and watchdog service | `UTP-EN-PYRO-SWE4-001` | Static analysis, MC/DC structural coverage *(illustrative target)*, stack/WCET check, compiler safety-manual qualification | `MOD-EN-PYRO-002`, `REQ-EN-PYRO-SEC-02` | G5 |

**Traceability witness:** `REQ-EN-PYRO-DOM-001` → `REQ-EN-PYRO-SYS1-001` → `SYS-EN-PYRO-001` → `REQ-EN-PYRO-SWE1-001` → `ARCH-EN-PYRO-SW-001` → `MOD-EN-PYRO-001` → `MOD-EN-PYRO-002`, mirrored 1:1 by `ATP`/`STP`/`ITP`/`UTP` rows above; recorded in `book/04-requirements/traceability-matrix.md` (D6 slice, target location). **Status**: Approved *(pending OEM HARA, HV-architecture and pyrofuse supplier calibration)*.

**Implements directives:** `REQ-EN-PYRO-SYS1-001` **Implements**: `REQ-EN-PYRO-DOM-001`; `HAZ-EN-PYRO-001` / `HAZ-EN-PYRO-002` **Implements**: `REQ-EN-PYRO-DOM-001`; `SYS-EN-PYRO-001` **Implements**: `REQ-EN-PYRO-SYS1-001`, `HAZ-EN-PYRO-001`, `HAZ-EN-PYRO-002`; `ARCH-EN-PYRO-HW-001` **Implements**: `SYS-EN-PYRO-001`, `HAZ-EN-PYRO-003`; `REQ-EN-PYRO-SWE1-001` **Implements**: `SYS-EN-PYRO-001`; `ARCH-EN-PYRO-SW-001` **Implements**: `REQ-EN-PYRO-SWE1-001`; `MOD-EN-PYRO-001` **Implements**: `ARCH-EN-PYRO-SW-001`; `MOD-EN-PYRO-002` **Implements**: `MOD-EN-PYRO-001`. Paired test directives: `ATP-EN-PYRO-DOM-001` / `ATP-EN-PYRO-SYS1-001`, `ATP-EN-PYRO-HAZ-001` / `STP-EN-PYRO-HAZ-001` **Implements**: `HAZ-EN-PYRO-001`, `HAZ-EN-PYRO-002`; `STP-EN-PYRO-SYS2-001` / `STP-EN-PYRO-HWE-001` / `STP-EN-PYRO-SWE1-001`, `ITP-EN-PYRO-SWE2-001`, `UTP-EN-PYRO-SWE3-001` / `UTP-EN-PYRO-SWE4-001` each **Implements** the sibling development artefact at the same level. **Status**: Approved.

---

## 5. Software Architecture and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph MAIN["Main MCU ASIL D Partition"]
        ARM["SWC-EN-PYRO-ARM crash plausibility and dual inverted enable"]
    end
    subgraph SAFE["Independent Safety MCU ASIL D Partition"]
        SAFE_SW["SWC-EN-PYRO-SAFE safing sensor and cross check"]
    end
    subgraph SHARED["ASIL D Firing Supervision"]
        SQUIB["SWC-EN-PYRO-SQUIB loop diagnostics and firing driver"]
    end
    subgraph GATEWAY["QM Diagnostic and Status Partition"]
        DIAG["SWC-EN-PYRO-DIAG Dem UDS config and auth"]
    end
    subgraph RTE["AUTOSAR CP RTE and VFB"]
        PORTS["Sender Receiver and Client Server ports"]
        E2ET["E2E Transformer P05"]
    end
    subgraph BSW["AUTOSAR CP Basic Software"]
        COM["COM and CAN FD stack"]
        SECOC["SecOC"]
        DEM["Dem and FiM"]
        DCM["Dcm and UDS"]
        OS["AUTOSAR OS tasks and OS Applications"]
        SPI["SPI Driver and squib ASIC Driver"]
        NVM["NvM signed calibration and RXSWIN"]
        CSM["Csm and HSM secure boot"]
    end
    ARM --> PORTS
    SAFE_SW --> PORTS
    SQUIB --> PORTS
    DIAG --> PORTS
    PORTS --> E2ET
    E2ET --> COM
    COM --> SECOC
    SQUIB --> SPI
    SQUIB --> DEM
    DIAG --> DCM
    DCM --> DEM
    DIAG --> NVM
    DIAG --> CSM
    ARM --> CSM
    OS --> ARM
    OS --> SAFE_SW
    OS --> SQUIB
    OS --> DIAG
```

```mermaid
flowchart TD
    START["Evaluate hardwired crash and weld assertions"] --> SIG{"Dual inverted enable pair complementary"}
    SIG -->|"no"| SAFE["Fail safe: firing FETs closed and no pulse"]
    SIG -->|"yes"| CROSS{"Safety MCU and safing sensor agree"}
    CROSS -->|"no"| SAFE
    CROSS -->|"yes"| CAP{"Capacitor charge and ESR within window"}
    CAP -->|"no"| SAFE
    CAP -->|"yes"| LOOP{"Squib resistance within window"}
    LOOP -->|"no"| SAFE
    LOOP -->|"yes"| AUTH{"No active service safing interlock"}
    AUTH -->|"no"| SAFE
    AUTH -->|"yes"| FIRE["Release discrete AND gate and deliver capacitor pulse"]
    FIRE --> VERIFY{"Post pulse loop open confirmed"}
    VERIFY -->|"no"| SAFE
    VERIFY -->|"yes"| LOCK["Latch FIRED_LOCKOUT and report Dem evidence"]
    SAFE --> LATCH["Latch firing inhibited and report DTC freeze frame"]
```

```mermaid
sequenceDiagram
    participant SRS as "ECU-CH-SRS"
    participant HVJB as "ECU-PT-HV-JB"
    participant ARM as "SWC-EN-PYRO-ARM"
    participant SAFE as "SWC-EN-PYRO-SAFE"
    participant SQUIB as "SWC-EN-PYRO-SQUIB"
    participant GATE as "Hardware AND gate and safing FET"
    participant DIAG as "SWC-EN-PYRO-DIAG"
    SRS->>ARM: "Hardwired dual inverted crash assertion"
    HVJB->>ARM: "Hardwired weld or isolation escalation"
    SAFE->>SAFE: "Sample independent safing sensor window"
    ARM->>SAFE: "Cross check crash plausibility over isolated link"
    alt "Both MCUs and safing sensor agree and capacitor healthy"
        SAFE->>GATE: "SafeFire high and SafingOK high"
        ARM->>GATE: "Enable_A high and Enable_B low"
        GATE->>SQUIB: "Safing FETs closed"
        SQUIB->>SQUIB: "Deliver capacitor firing pulse to pyrofuse"
        SQUIB-->>DIAG: "Loop open confirmed and pulse waveform captured"
        DIAG->>HVJB: "PyroFired and HV_Isolated E2E P05 status"
    else "Any disagreement or capacitor or loop fault"
        SAFE->>GATE: "Hold safing FETs open"
        ARM->>DIAG: "Fire inhibited with fault source"
        DIAG->>HVJB: "PyroLoopFault E2E P05 status"
    end
    Note over SQUIB,DIAG: "Post event lockout blocks all subsequent firing outputs"
```

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-EN-PYRO-ARM` — Crash Plausibility and Dual-Inverted Fire Enable

**Responsibility:** acquires hard-wired crash/isolation assertions from `ECU-CH-SRS`, `ECU-CH-CRASH` and `ECU-PT-HV-JB`, validates signal complementarity and duration debounce, and generates the dual-inverted `Enable_A` / `Enable_B` word on the main MCU. AUTOSAR CP ASIL-D OS-Application *(illustrative)* on the lockstep main MCU. **Interface contract:** `Hardwired_Crash_A/B`, `Hardwired_Weld_Esc`, `MainFireEnable_A/B`, cross-MCU plausibility port to `SWC-EN-PYRO-SAFE`, `Dem_SetEventStatus` for assertion disagreement.

```mermaid
flowchart TD
    IN["Read hardwired crash A B and weld escalation"] --> COMP{"A and B complementary and debounce met"}
    COMP -->|"no"| FAULT["Inhibit enable pair and Dem event"]
    COMP -->|"yes"| CR{"Crash or weld escalation active"}
    CR -->|"no"| IDLE["Hold Enable_A low and Enable_B high"]
    CR -->|"yes"| CROSS["Send plausibility word to safety MCU"]
    CROSS --> REPLY{"Safety MCU confirms and no service safing"}
    REPLY -->|"no"| FAULT
    REPLY -->|"yes"| OUT["Set Enable_A high and Enable_B low"]
    OUT --> MON["Read back discrete output pins"]
    MON -->|"readback mismatch"| FAULT
    MON -->|"readback match"| OK["Main enable pair valid"]
```

**MISRA C:2025 / CERT C oriented snippet (saturated, statically allocated, independent inverse check, no dynamic memory):**

```c
#include "En_PyroTypes.h"
#include "Dem.h"

#define EN_PYRO_DEBOUNCE_MAX 3U

typedef struct {
    uint8_t crash_a_deb;
    uint8_t crash_b_deb;
    boolean fire_enable_a;
    boolean fire_enable_b;
} En_PyroArmStateType;

static En_PyroArmStateType ArmState = {0U, 0U, FALSE, TRUE};

/* MISRA C:2025 Rule 8.7, Rule 15.5, CERT C INT30-C: bounded counters */
void En_PyroArm_MainFunction(const boolean crash_a,
                             const boolean crash_b,
                             const boolean weld_esc,
                             const boolean safe_confirm,
                             const boolean service_safing)
{
    boolean asserted = FALSE;

    if ((crash_a != FALSE) && (crash_b == FALSE)) {
        if (ArmState.crash_a_deb < EN_PYRO_DEBOUNCE_MAX) {
            ArmState.crash_a_deb++;
        }
    } else {
        ArmState.crash_a_deb = 0U;
    }

    if ((crash_b != FALSE) && (crash_a == FALSE)) {
        if (ArmState.crash_b_deb < EN_PYRO_DEBOUNCE_MAX) {
            ArmState.crash_b_deb++;
        }
    } else {
        ArmState.crash_b_deb = 0U;
    }

    if ((ArmState.crash_a_deb >= EN_PYRO_DEBOUNCE_MAX) ||
        (weld_esc != FALSE)) {
        asserted = TRUE;
    }

    /* Fail-safe branch: any disagreement or safing inhibits both outputs */
    if ((asserted != FALSE) && (safe_confirm != FALSE) &&
        (service_safing == FALSE)) {
        ArmState.fire_enable_a = TRUE;
        ArmState.fire_enable_b = FALSE;
    } else {
        ArmState.fire_enable_a = FALSE;
        ArmState.fire_enable_b = TRUE;
        if ((asserted != FALSE) && (service_safing != FALSE)) {
            (void)Dem_SetEventStatus(EN_PYRO_DEM_SAFING_ACTIVE, DEM_EVENT_STATUS_FAILED);
        }
    }

    if (En_PyroIo_ReadEnable_A() != ArmState.fire_enable_a ||
        En_PyroIo_ReadEnable_B() != ArmState.fire_enable_b) {
        ArmState.fire_enable_a = FALSE;
        ArmState.fire_enable_b = TRUE;
        (void)Dem_SetEventStatus(EN_PYRO_DEM_ENABLE_READBACK, DEM_EVENT_STATUS_FAILED);
    }
}
```

### 6.2 `SWC-EN-PYRO-SAFE` — Independent Safety MCU, Safing Sensor and Cross-Check

**Responsibility:** executes on the independent safety MCU with separate clock and supply; acquires the analogue safing sensor through a window comparator outside main-MCU control, cross-checks `SWC-EN-PYRO-ARM` plausibility, drives `SafeFire` into the discrete AND gate and supervises the external watchdog. AUTOSAR CP ASIL-D OS-Application *(illustrative)*. **Interface contract:** `SafingSensor_Raw`, `SafingWindow_OK`, `CrossCheck_Request/Response`, `SafeFireEnable`, watchdog servicing via `WdgM`; any cross-check mismatch or watchdog expiry forces `SafeFireEnable` low and Dem event.

```mermaid
sequenceDiagram
    participant ARM as "SWC-EN-PYRO-ARM main MCU"
    participant SENSOR as "Safing sensor window comparator"
    participant SAFE as "SWC-EN-PYRO-SAFE safety MCU"
    participant GATE as "Discrete AND gate"
    participant WDG as "External watchdog"
    SAFE->>SENSOR: "Sample dual safing channels"
    SENSOR-->>SAFE: "SafingWindowOK and raw levels"
    ARM->>SAFE: "Plausibility word and sequence counter"
    SAFE->>SAFE: "Check counter freshness and independent criteria"
    alt "Safing valid and cross check matches"
        SAFE->>GATE: "Assert SafeFireEnable"
        SAFE->>WDG: "Servicing within independent deadline"
    else "Safing out of window or mismatch or timeout"
        SAFE->>GATE: "Deassert SafeFireEnable"
        SAFE->>ARM: "CrossCheckReject reason"
    end
    WDG-->>SAFE: "Independent reset on deadline miss"
```

### 6.3 `SWC-EN-PYRO-SQUIB` — Squib Loop Diagnostics, Capacitor Supervision and Firing Drive

**Responsibility:** manages the autarkic firing capacitor charge/ESR diagnostic, periodic pyrofuse loop resistance supervision, guarded high-current firing pulse release only after the discrete AND gate closes, loop-open confirmation and permanent post-fire lockout. AUTOSAR CP ASIL-D OS-Application *(illustrative)*. **Interface contract:** `Spi` to squib driver ASIC, dedicated ADC channels for loop current/voltage and capacitor voltage/ESR, `FireGate_Closed`, `PyroLoopFault`, `PyroFired`, Dem freeze-frame reporting.

```mermaid
flowchart TD
    START["Sample loop resistance and capacitor voltage"] --> CAPOK{"Capacitor charge and ESR OK"}
    CAPOK -->|"no"| INHIBIT["Inhibit firing loop and Dem freeze frame"]
    CAPOK -->|"yes"| RESOK{"Loop resistance within calibrated window"}
    RESOK -->|"no"| INHIBIT
    RESOK -->|"yes"| LOCK{"Post fire lockout already latched"}
    LOCK -->|"yes"| DENY["Deny all firing and diagnostic routines"]
    LOCK -->|"no"| GATE{"Discrete AND gate closed"}
    GATE -->|"no"| WAIT["Stay armed with firing output disabled"]
    GATE -->|"yes"| PULSE["Release capacitor pulse through safing FETs"]
    PULSE --> OPEN{"Loop open confirmed after pulse"}
    OPEN -->|"yes"| LATCHFIRE["Latch PyroFired and permanent lockout"]
    OPEN -->|"no"| INHIBIT
```

### 6.4 `SWC-EN-PYRO-DIAG` — Dem/UDS, Authentication, Configuration and Status Gateway

**Responsibility:** implements UDS ISO 14229-1:2026 over DoCAN with gateway DoIP, publishes E2E P05 + SecOC status PDUs, supervises E2E/SecOC freshness on received BMS/HV-JB/PWR status, manages signed variant coding, RXSWIN and OTA preconditions, and enforces `0x27` vs `0x29` access control with physical service safing interlock for `0x31` non-firing routines. AUTOSAR CP QM diagnostic partition with ASIL-D status monitoring *(illustrative split, FFI by MPU and hardware gate separation)*. **Interface contract:** `Dcm`/`Dem`/`FiM`, `NvM` signed calibration block, `Csm`/HSM authentication, `E2E_P05` status ports, `SecOC` freshness, `ECU-SY-UCU` RXSWIN handshake.

```mermaid
sequenceDiagram
    participant TST as "Diagnostic tester"
    participant DIAG as "SWC-EN-PYRO-DIAG"
    participant HSM as "Csm and HSM"
    participant SAFE as "Safing interlock switch"
    participant SQUIB as "SWC-EN-PYRO-SQUIB"
    TST->>DIAG: "UDS 0x29 Authentication certificate"
    DIAG->>HSM: "Verify certificate chain and challenge signature"
    alt "0x29 passed and standstill and HV contactors open"
        HSM-->>DIAG: "Authenticated session granted"
        TST->>DIAG: "UDS 0x31 RoutineControl capacitor and continuity test"
        DIAG->>SAFE: "Verify physical safing interlock closed"
        alt "Safing verified and no post fire lockout"
            SAFE-->>DIAG: "Interlock confirmed"
            DIAG->>SQUIB: "Non firing diagnostic test request"
            SQUIB-->>DIAG: "Loop resistance and capacitor charge result"
            DIAG-->>TST: "0x31 positive response and 0x22 DID data"
        else "Safing absent or fired lockout active"
            DIAG-->>TST: "NRC 0x22 conditionsNotCorrect"
        end
    else "0x29 failed"
        DIAG-->>TST: "NRC 0x33 securityAccessDenied"
    end
    TST->>DIAG: "UDS 0x27 SecurityAccess seed key legacy session"
    DIAG-->>TST: "Seed with rate limit or NRC 0x33 for pyro writes"
    Note over DIAG,SQUIB: "No UDS service has a write path to the discrete firing latch"
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values, firing currents, loop-resistance windows and FTTI allocations below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers and pyrofuse supplier qualification data during `SYS.2`.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-PYRO-01` | Squib loop open or resistance above calibrated window | `SWC-EN-PYRO-SQUIB` | Inhibit affected loop, red HV/isolation warning, Dem freeze frame (`loop_ohm`, `cap_v`, `temp`) | `0x19`, `0x22` DID `F3A1` | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-02` | Squib loop short or leakage current out of window | `SWC-EN-PYRO-SQUIB` | Firing output disabled, hardware latch closed, freeze frame | `0x19`, `0x22` DID `F3A1` | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-03` | Firing capacitor charge timeout or ESR degradation | `SWC-EN-PYRO-SQUIB` | Firing inhibited, warning lamp, reserve-energy diagnostic recorded | `0x19`, `0x31` capacitor test | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-04` | Dual-inverted `Enable_A`/`Enable_B` polarity violation or pin readback mismatch | `SWC-EN-PYRO-ARM` | Both outputs forced to safe polarity, Dem event | `0x19`, `0x22` DID `F3A2` | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-05` | Dual-µC cross-check mismatch or safing sensor window violation | `SWC-EN-PYRO-SAFE` | `SafeFireEnable` low, all firing inhibited, red warning | `0x19`, `0x31` safing self-test | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-06` | Hard-wired crash or weld assertion without valid safing or capacitor reserve | `SWC-EN-PYRO-ARM` | Fire inhibited, crash evidence preserved, status broadcast | `0x19` + extended data | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-07` | CAN FD E2E P05 CRC/counter/timeout or SecOC freshness failure | `SWC-EN-PYRO-DIAG` | Report status fault, never assert or inhibit hard-wired firing | `0x19`, `0x22` DID `F3A3` | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-08` | Signed calibration, variant coding or RXSWIN CRC invalid / downgrade | `SWC-EN-PYRO-DIAG` | Hold `FAULT_SAFE`, firing disabled until authenticated recovery | `0x19`, `0x22`, `0x2E` | ASIL-D / SEC |
| `DTC-EN-PYRO-09` | `0x29` Authentication failure, `0x27` rate-limit trip or pyro routine bypass attempt | `SWC-EN-PYRO-DIAG` | NRC `0x33`/`0x34`, security-event log, rate-limit timer | `0x29`, `0x27`, `0x19` | SEC |
| `DTC-EN-PYRO-10` | Pyrofuse fired and loop-open confirmation or post-fire isolation failure | `SWC-EN-PYRO-SQUIB`, `SWC-EN-PYRO-DIAG` | Permanent `FIRED_LOCKOUT`, EDR / forensic evidence retained, service replacement required | `0x19`, `0x22` DID `F3A4` | ASIL-D *(illustrative)* |

**Open calibration items:** (1) OEM HARA to confirm ASIL-D, unintended-firing FTTI < 10 ms *(illustrative)* and crash-to-HV-severing budget < 20 ms *(illustrative)*; (2) pyrofuse firing current waveform, resistance window, capacitor ESR/voltage limits and supplier qualification evidence; (3) hard-wired `ECU-CH-SRS` / `ECU-PT-HV-JB` pin mapping, dual-inverted voltage thresholds and harness survivability; (4) variant pyrofuse count and cell-contact channel topology per HV pack class; (5) E2E Data IDs, SecOC freshness values and FFI evidence for the QM diagnostic partition; (6) numeric DTC/DID/RID allocation and `0x29` certificate chain trust anchors.

---

## Reality Cross-Check

1. **Discovery provenance is a boundary decision, not a catalogue typo.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 rank 17 and §3 calibration row 17 explicitly assign the pyrotechnic HV disconnect firing loop, cell-contact opening time, squib diagnostics and crash-signal independence to `ECU-EN-PYRO`, while §2.2 states cell-contact opening is jointly owned with the `ECU-PT-HV-JB` contactor path. This dossier therefore keeps `ECU-PT-HV-JB` as the primary contactor/precharge/HVIL authority and limits `ECU-EN-PYRO` to the irreversible pyrotechnic escalation path, avoiding duplication.
2. **Production pyro architecture constrains placement.** Public ACU evidence documents a main MCU plus a redundant safety MCU, AND-gated firing decisions, an independent safing sensor gate, separated detection/decision/drive circuits, dual isolated nominal 18 V deployment rails, external safing FETs and 100–200 ms capacitor autarky; a formal two-MCU model reaches ASIL-D for unintended deployment where a single-MCU variant does not, citing `10^-8 /h` tolerable hazard rate ([D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) `[R26]`; `https://cuvillier.de/uploads/preview/public_file/1680/9783869553481.pdf`, `https://www.denso-ten.com/business/technicaljournal/pdf/24-3.pdf`, `https://www.st.com/en/automotive-analog-and-power/l9690.html`, `https://www.uni-konstanz.de/soft/research/publications/pdf/soft-09-01.pdf`, all accessed 2026-12-26). Hosting this loop in a body ZCU QM partition would contradict D2 `G4`/`G7` and ISO 26262-9:2018 Clause 6 / ISO 26262-6:2018 7.4.9 FFI requirements.
3. **`VLP-016` is the concrete failure this ECU mitigates.** [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md) identifies post-crash HV isolation defeat when the 12 V feed or `ECU-EN-EFUSE` trips in the same impact, and calls for a hard-wired crash-to-contactor path with independent capacitor-backed supply, pyro-fuse backup and insulation monitoring >= 100 ohm/Volt. §1.2 and `REQ-EN-PYRO-ENV-004` implement that independent reserve; software-only crash messaging over CAN FD is explicitly not credited.
4. **Regulatory thresholds are specifiable now; firing numbers are not.** ISO 6469-3:2021 and UN R100 Rev.3 fix class-B2 isolation resistance at >= 100 ohm/V DC and >= 500 ohm/V AC, with unmated live parts below 30 V AC / 60 V DC or <= 0.2 J; [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) `G-D6-09` confirms these plus the 5τ precharge basis are specifiable while isolation trip margin, precharge time, ASIL and FTTI remain OEM calibration. Every pyrofuse current, resistance window and FTTI in this dossier is therefore marked *(illustrative)* or *(assumption)*.
5. **ISO 26262-3:2018 scope boundary matters.** ISO 26262-3:2018 explicitly excludes electric shock, fire and thermal hazards unless directly caused by malfunctioning E/E behaviour; HV shock and post-crash isolation therefore require ISO 6469-3:2021 and UN R100 alongside the ISO 26262 HARA. ISO 21448:2022 SOTIF is applied *(assumption)* to crash-signal and safing-sensor functional insufficiencies without fault, not as a substitute for electrical-safety standards.
6. **E2E is detection only, and `0x27` is not `0x29`.** [AUTOSAR R24-11 E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) does not guarantee data actuality and cannot call Dem/DET, so `SWC-EN-PYRO-DIAG` implements timeout supervision and Dem reporting explicitly. ISO 14229-1:2026 separates legacy seed/key `0x27` SecurityAccess from certificate-based `0x29` Authentication; pyro routine access is bound to `0x29` plus a physical safing interlock, with `0x27` restricted to legacy non-safety sessions.
7. **Software-update and calibration integrity are mandatory.** UN R156 01 series (in force 2026-06-04) requires SUMS-safe staging, rollback and RXSWIN handling; a downgraded pyrofuse waveform or variant calibration is treated as a loss of arming permission, not a comfort warning. This aligns with `REQ-EN-PYRO-CFG-002` and `REQ-EN-PYRO-SEC-02`.

---

## References

- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety: https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- UN Regulation No. 100 Rev.3 — Electric power train safety, post-crash electrical safety and isolation: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- UN Regulation No. 100 consolidated — EUR-Lex 2024/1955, Annex 5A isolation measurement: https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Product development at the hardware level: https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1, Clause 6 FFI): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 21448:2022 — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1 (`0x27` SecurityAccess, `0x29` Authentication): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04), Software Updates Management System and RXSWIN: https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system (accessed 2026-12-26)
- AUTOSAR CP R26-11 — Overview of Functional Safety Measures in AUTOSAR: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- Production ACU dual-microcontroller and capacitor reserve study: https://cuvillier.de/uploads/preview/public_file/1680/9783869553481.pdf (accessed 2026-12-26)
- Independent safing system circuit design for airbag ECUs: https://www.denso-ten.com/business/technicaljournal/pdf/24-3.pdf (accessed 2026-12-26)
- Public ASIL-D airbag IC documentation (isolated 18 V deployment rails, safing FETs, PSI5 v2.3, energy-reserve diagnostics): https://www.st.com/en/automotive-analog-and-power/l9690.html (accessed 2026-12-26)
- Probabilistic model checking of a two-microcontroller ACU (ASIL-D, `10^-8 /h`): https://www.uni-konstanz.de/soft/research/publications/pdf/soft-09-01.pdf (accessed 2026-12-26)
- PSI5 overview and data link layer: https://www.psi5.org/overview (accessed 2026-12-26)
- [D6 domain V-Model](../domains/06-energy-charging-thermal.md), [D6 web evidence](../web-evidence/06-energy-charging-thermal.md), [D2 domain V-Model](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md), [D1 domain V-Model](../domains/01-powertrain-propulsion.md), [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) and [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md) (accessed 2026-12-26)

