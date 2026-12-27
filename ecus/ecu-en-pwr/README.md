# ECU-EN-PWR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pwr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pwr.md).

# ECU-EN-PWR — Power Mode / Quiescent Current Manager vECU Deep Dossier

**Canonical ID:** `ECU-EN-PWR` (`DERIVED`) · **Canonical name:** Power Mode / Quiescent Current Manager vECU · **Domain:** D6 Energy, Charging & Thermal  
**Host:** `HPC-CENTRAL` · **SoC class:** `S32G / HPC partition` · **Stack:** `SOME/IP, CAN FD` · **Safety:** `ASIL-B` · **Placement:** `SHARED`  
**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date / access date:** 2026-12-26  
**Input provenance:** `DERIVED` from [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D6 row, [D6 domain derivation](../domains/06-energy-charging-thermal.md) §§3–6 and [D6 web reality cross-check](../web-evidence/06-energy-charging-thermal.md) §2.4/§5; no direct `USER-##` or `WEB-A##` entry.  
**Parent links:** [D6 domain](../domains/06-energy-charging-thermal.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

**Calibration rule:** every ASIL, FTTI, cadence, current, voltage, time and quiescent figure not quoted verbatim from a cited public standard is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA, electrical-load survey and vehicle-level parked-drain budget. All safety claims are engineering derivations, not certified items.

---

## 1. ECU working concept, placement gates and envelope

### 1.1 Working concept

`ECU-EN-PWR` is the vehicle-wide power-mode and quiescent-current orchestrator hosted as a partitioned vECU on `HPC-CENTRAL`. It translates user wake reasons (IG_ON, door/PEPS, charge-port plug, timer, OTA, telematics), battery state from `ECU-EN-IBS` (`lv_soc`, `lv_i`, `lv_temp`, `startability_ok`) and energy availability from `ECU-EN-DCDC` into a deterministic power-mode state machine (`OFF`..`ACTIVE`), stay-alive timers and staged load-shed levels published to the four `ECU-EN-EFUSE` zone instances over SOME/IP with CAN FD signal-to-service translation.

The working concept is explicitly **advisory for G1/G4 safety functions**: `PWR-LV-CRITICAL` loads (braking, steering, egress, crash and safety supervisor) are never disabled by an `ECU-EN-PWR` command alone; local zone eFuse defaults and the direct `ECU-EN-DCDC` / `ECU-EN-IBS` startability path preserve the critical rail if the HPC partition is unavailable. `SWC-EN-PWR-MODE` owns mode arbitration and stay-alive supervision, `SWC-EN-PWR-SHED` computes staged shedding against the IBS startability margin and channel criticality table, `SWC-EN-PWR-WAKE` manages wake reasons, sleep readiness and OTA/charging session deferral, and `SWC-EN-PWR-DIAG` handles Dem/UDS, SecOC/E2E aggregation, MACsec on Ethernet and authenticated calibration.

Parked quiescent control is anchored in real component behaviour: eFuse low-power mode draws < 10 µA per channel in public zonal switch documentation, while `ECU-EN-IBS` operates at <= 200 µA sleep (<= 120 µA sleep variant) and public service data shows an approximately 80 mA vehicle standby violation threshold with staged escalation at 80–200 mA and 200–1000 mA ([D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.4, §4). The vehicle-level rest-state budget must be allocated across all zones, not assumed per ECU in isolation (`G-D6-08`).

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-PWR` | Consequence |
|---|---|---|
| `G1` | **Not eligible (G3 placement).** Power-mode orchestration has FTTI < 100 ms *(illustrative)* and is not a hard real-time HV/LV trip path. | FTTI-critical load disconnection and safe-state enforcement stay with `ECU-EN-EFUSE`, `ECU-EN-DCDC`, `ECU-SY-SAFE`; `ECU-EN-PWR` is never the sole G1 path. |
| `G2` | **Delegated execution.** Four zone instances of `ECU-EN-EFUSE` own per-channel switching, I2T wire protection and local SLEEP/LPM states. | `SWC-EN-PWR-SHED` issues stage policy only; local eFuse channel maps and fail-safe defaults remain regional. |
| `G3` | **Pass / dominant.** Cross-zone power-mode optimization, OTA precondition coordination and vehicle-level quiescent budgeting belong on `HPC-CENTRAL`. | AUTOSAR AP SOME/IP services with Service Discovery and gPTP; signal-to-service translation at the zonal gateway. |
| `G4` | **Supervised, not supervisory.** `ECU-SY-SAFE` and `ECU-PT-BMS` own independent shutdown; `ECU-EN-PWR` receives safe-state notifications and defers non-safety wakes. | Mode state machine transitions to `SAFE_STANDBY` on G4 notification without commanding critical loads off. |
| `G5` | **No dedicated hardware retention.** AP partition deployment allows A/B staged OTA with rollback under UN R156 01 series. | Calibration and shed tables are CRC-protected, versioned and anti-rollback checked before activation. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host | `HPC-CENTRAL` | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D6 row |
| SoC / compute class | `S32G / HPC partition` class with ASIL-B capability *(illustrative)*, HSM-backed key storage and isolated AP partitions | Generic class only; catalogue states `S32G / HPC partition` |
| Stack | AUTOSAR Adaptive Platform (AP) `ara::com` SOME/IP with Service Discovery, gPTP synchronisation, MACsec on in-vehicle Ethernet; CAN FD E2E/SecOC bridge at zonal gateway; UDS ISO 14229 over DoIP, Dem/Dcm | [D6 domain](../domains/06-energy-charging-thermal.md) §3.7/§6; [AUTOSAR AP SOME/IP SWS](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_SOMEIPTransportLayer.pdf) accessed 2026-12-26 |
| Power modes | `OFF`, `REST`, `STANDBY`, `WAKE`, `ACTIVE`, `CHARGE`, `EXPORT`, `SAFE_STANDBY` *(illustrative decomposition of OFF..ACTIVE)* | `REQ-EN-FUN-004`; OEM mode semantics to be calibrated |
| Quiescent / wake timing | Local quiescent equivalent < 0.1 W *(assumption)*; wake-on-wake-reason latency < 100 ms *(illustrative)*; vehicle rest-state 80 mA standby threshold and 80–200 / 200–1000 mA escalation *(sourced from public IBS service data)* | [D6 domain](../domains/06-energy-charging-thermal.md) `REQ-EN-PER-004`; [public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) accessed 2026-12-26 |
| Safety / timing | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)*; stay-alive supervision 100 ms *(illustrative)*; shed-stage transition <= 200 ms *(illustrative)* | D6 `REQ-EN-SAF-004`, `REQ-EN-PER-004`; OEM HARA pending |
| Diagnostics / security | UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`/`0x29`, `0x2E`, `0x31`; MACsec on Ethernet, SecOC/E2E on CAN FD, UDS `0x29` Authentication for shed-table writes | [ISO 14229-1:2026](https://www.iso.org/standard/88226.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 |
| LV electrical / EMC | ISO 16750-2 Code A 6–16 V, 18 V / 400 ms transient overvoltage, load dump 4.6.4; LV 124 E-09 reset behavior, E-19 quiescent current, E-21 backfeeds *(OEM mapping assumption)*; UN R10 07-series immunity | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [LV 124 E-05 public copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf), [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26 |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | Enabled; aggressive parked quiescent target and DC-charge wake scheduling *(assumption)* | Shed table prioritises HV charge acceptance and battery thermal preconditioning |
| `VAR-PSUV-001` | Enabled; V2L/V2G export power-mode arbitration with `ECU-EN-V2L` *(assumption)* | Export-mode wake lock, auxiliary load ceiling and OTA deferral during export |
| `VAR-CVAN-001` | Enabled; commercial parked-load and optional 24 V LV derivation *(assumption)* | Extended stay-alive timers, 24 V Code E–H component qualification, different shed stages |

### 1.5 ECU placement and power-mode architecture

Traces `SYS-EN-PWR-001`, `ARCH-EN-SW-PWR`, `REQ-EN-IF-003`.

```mermaid
flowchart LR
    subgraph WK["Wake and Energy Inputs"]
        USER["Driver Door PEPS Timer Request"]
        PORT["ECU-EN-CCM Plug and CP State"]
        IBS["ECU-EN-IBS lv_soc lv_i startability_ok"]
        DCDC["ECU-EN-DCDC lv_bus_v and lv_critical_ok"]
        SAFE["ECU-SY-SAFE G4 Safe State"]
    end
    subgraph HPC["HPC-CENTRAL G3 ECU-EN-PWR"]
        WAKE["SWC-EN-PWR-WAKE"]
        MODE["SWC-EN-PWR-MODE"]
        SHED["SWC-EN-PWR-SHED"]
        DIAG["SWC-EN-PWR-DIAG"]
        AP["AUTOSAR AP ara::com and SOME/IP-SD"]
    end
    subgraph ZONES["Zonal Execution G2"]
        GW["ZCU Gateway Signal to Service"]
        EF1["ECU-EN-EFUSE ZCU-FL"]
        EF2["ECU-EN-EFUSE ZCU-FR"]
        EF3["ECU-EN-EFUSE ZCU-RL"]
        EF4["ECU-EN-EFUSE ZCU-RR"]
    end
    subgraph CRIT["Protected Critical Rail"]
        CRITL["PWR-LV-CRITICAL Brake Steer Egress"]
    end
    USER --> WAKE
    PORT --> WAKE
    IBS --> SHED
    DCDC --> MODE
    SAFE --> MODE
    WAKE --> MODE
    MODE --> SHED
    SHED --> AP
    DIAG --> MODE
    DIAG --> SHED
    DIAG --> WAKE
    AP -->|"SOME/IP PowerMode and ShedStage"| GW
    GW -->|"CAN FD E2E and SecOC"| EF1
    GW --> EF2
    GW --> EF3
    GW --> EF4
    EF1 --> CRITL
    EF2 --> CRITL
    EF3 --> CRITL
    EF4 --> CRITL
```

### 1.6 Stay-alive, quiescent and critical-rail redundancy topology

Traces `REQ-EN-PWR-SAF-001`, `REQ-EN-PWR-SAF-002`, `G-D6-08`.

```mermaid
flowchart TD
    A["Wake reason or IBS startability Margin"] --> B{"Stay-alive timers valid?"}
    B -->|"no"| C["Stage 3: shed comfort and infotainment channels"]
    B -->|"yes"| D{"lv_soc and startability_ok above floor?"}
    D -->|"no"| C
    C --> E{"Predicted rest current above 80 mA threshold?"}
    E -->|"yes"| F["Stage 4: request SLEEP or LPM on all zones"]
    E -->|"no"| G["Hold current shed stage"]
    D -->|"yes"| H{"CAN FD E2E and SecOC from HPC valid?"}
    H -->|"no"| LOC["Zonal eFuse local default: critical channels ON"]
    H -->|"yes"| I["Release shed stage with rate limit"]
    LOC --> CRIT["PWR-LV-CRITICAL retained by eFuse and 12V battery"]
    F --> CRIT
    G --> CRIT
    I --> CRIT
```

---

## 2. Use cases

| Use case | Trigger and preconditions | Participants | Expected outcome | Linked scenarios |
|---|---|---|---|---|
| `UC-EN-PWR-001` IG_ON wake and staged channel activation | Driver door/PEPS/IG_ON wake reason; IBS startability OK *(illustrative)* | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-EN-DCDC` | Power mode transitions `REST`->`WAKE`->`ACTIVE`; non-critical channels enabled in bounded stages | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |
| `UC-EN-PWR-002` Parked quiescent-current control and staged load shedding | IG_OFF, no active charging/OTA session, predicted low startability margin *(illustrative)* | `ECU-EN-PWR`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-EN-SOLAR` | Comfort channels shed in stages; `PWR-LV-CRITICAL` retained; vehicle rest current under budget | `SCN-EN-PWR-009` |
| `UC-EN-PWR-003` Stay-alive expiry and spurious-wake suppression | Stay-alive timer expires or glitch wake on neglected channel *(illustrative)* | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | Mode returns to `REST`/`OFF`, spurious wake counted and logged, no battery drain escalation | `SCN-EN-PWR-009` |
| `UC-EN-PWR-004` Charge and V2L export session power-mode reservation | Plug connected or V2L session authorized; SOC above export floor *(illustrative)* | `ECU-EN-PWR`, `ECU-EN-CCM`, `ECU-EN-V2L`, `ECU-EN-DCDC` | `CHARGE`/`EXPORT` mode maintains HV-control and cooling channels; comfort shedding adapted | `SCN-EN-AC-001`, `SCN-EN-V2L-005` |
| `UC-EN-PWR-005` OTA precondition and session deferral | `ECU-SY-OTA` requests update window; preconditions PARK, IG_OFF, HV open, SOC >= 30 %, 12 V >= 12.4 V *(illustrative)* | `ECU-EN-PWR`, `ECU-SY-OTA`, `ECU-EN-IBS`, `ECU-PT-HV-JB` | Update allowed only when preconditions hold; low startability defers OTA and charging sessions | `SCN-EN-PWR-009` |
| `UC-EN-PWR-006` HPC unavailable or G4 safe-state fallback | SOME/IP / HPC partition loss or `ECU-SY-SAFE` notification | `ECU-EN-PWR`, `ECU-SY-SAFE`, `ECU-EN-EFUSE`, `ECU-EN-DCDC` | Zones hold local safe defaults keeping `PWR-LV-CRITICAL`; no HPC-dependent power cut | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |
| `UC-EN-PWR-007` Diagnostics, calibration and quiescent-current measurement | Service tool via DoIP; `0x29` Authentication or `0x27` SecurityAccess unlocked | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `Dem`/`Dcm` | `0x19` freeze frame, `0x22` DID read, `0x31` staged-shed test, CRC-checked shed-table write | `SCN-EN-PWR-009` |

---

## 3. Mandatory requirement catalogue (all 8 types)

Columns follow `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` §2. Verification artefacts map to Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-PWR` shall implement deterministic power-mode state transitions `OFF`..`ACTIVE` including `CHARGE` and `EXPORT` reservations, stay-alive timers and vehicle-condition preconditions. | Guarantee startability and crash/egress power availability | ASIL-B *(illustrative)* / P0 | [D6 domain](../domains/06-energy-charging-thermal.md) `REQ-EN-FUN-004`, `UC-EN-009`; `ECU-EN-PWR` | HIL wake/sleep and shedding sequence (`STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-FUN-002` | SYS.2 / SWE.1 | `SWC-EN-PWR-SHED` shall compute staged shed levels from `ECU-EN-IBS` startability prediction, channel criticality table and active-session reservations while never shedding `PWR-LV-CRITICAL`. | Preserve critical rail through load shedding | ASIL-B *(illustrative)* / P0 | `REQ-EN-FUN-004`, `REQ-EN-SAF-004`; `REQ-EN-EFUSE` | HIL staged-shed matrix (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |
| `REQ-EN-PWR-FUN-003` | SWE.1 / SWE.3 | `SWC-EN-PWR-WAKE` shall classify wake reasons, suppress spurious wakes and defer OTA/EVSE sessions when the predicted startability margin is below the calibrated threshold *(illustrative)*. | Parked quiescent budget and OTA safety | QM / ASIL-B *(illustrative)* / P1 | [public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) accessed 2026-12-26; `REQ-EN-SEC-004` | SIL wake-reason state transition test (`UTP-EN-PWR-SWE3`) | `SCN-EN-PWR-009` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-PER-001` | SYS.2 / SWE.2 | Wake-on-wake-reason latency shall be < 100 ms *(illustrative)* and stay-alive supervision shall run at 100 ms *(illustrative)* with WCET <= 20 ms *(illustrative)* on the AP partition. | Responsive wake without late shedding | ASIL-B *(illustrative)* / P1 | `REQ-EN-PER-004`; `ARCH-EN-SW-PWR` | Scheduling trace and HIL wake timing (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-PER-002` | SYS.2 / SWE.2 | Vehicle power-mode and shed-stage publication over SOME/IP with CAN FD translation shall deliver a valid stage within 200 ms *(illustrative)* and detect loss of HPC advisories within 500 ms *(illustrative)* so zones enter local safe defaults. | Fail-silent G3-to-G2 boundary | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-003`; [AUTOSAR AP SOME/IP SWS](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_SOMEIPTransportLayer.pdf) accessed 2026-12-26 | SOME/IP-SD and timeout injection (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-PER-003` | HWE / SYS.2 | The HPC partition's quiescent contribution shall stay below 0.1 W *(assumption)* in `REST` while retaining wake capability; vehicle-level budget shall be allocated across all zones against the approximately 80 mA standby threshold *(sourced)*. | Meet parked-drain budget | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-PER-004`; [G-D6-08](../web-evidence/06-energy-charging-thermal.md) | Sleep/wake current bench measurement (`STP-EN-PWR-HWE`) | `SCN-EN-PWR-009` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent loss of `PWR-LV-CRITICAL` caused by an erroneous power-mode or shed command; safe state = local eFuse/DC-DC retention of the critical rail with HPC shed command ignored when not E2E/SecOC-authentic. | HARA: loss of braking, steering, egress and crash functions due to LV undervoltage | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) accessed 2026-12-26; `REQ-EN-SAF-004` | FTA/FFI + HIL critical-channel protection test (`ATP-EN-PWR-SYS1`, `STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |
| `REQ-EN-PWR-SAF-002` | SYS.2 / SWE.1 | `SWC-EN-PWR-SHED` shall enforce a hard-coded exclusion mask over `PWR-LV-CRITICAL` channels and dual-inverted shed-stage validity storage so a single stuck bit or corrupted channel map cannot release a critical shed. | Independent of HPC software fault | ASIL-B *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26; `REQ-EN-SAF-004` | Fault-injection unit/HIL test (`UTP-EN-PWR-SWE4`, `STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-SAF-003` | SYS.2 / SWE.1 | On `ECU-SY-SAFE` notification or loss of HPC availability, `ECU-EN-PWR` shall enter `SAFE_STANDBY` and never issue a critical-load disconnect; local zonal defaults shall hold `PWR-LV-CRITICAL` energised. | G3 cannot be sole G1/G4 safe-state path | ASIL-B *(illustrative)* / P0 | `REQ-EN-SEC-004`; [D6 domain](../domains/06-energy-charging-thermal.md) §1 | HPC crash/kill HIL test (`STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-SEC-001` | SYS.2 / SWE.1 | In-vehicle Ethernet carrying SOME/IP power-mode services shall be MACsec-protected and CAN FD translated shed commands shall carry SecOC MAC with freshness counter; authentication failure shall force local safe defaults on zones. | Prevent spoofed shed commands causing battery drain or critical-load loss | SEC / ASIL-B *(illustrative)* / P0 | `REQ-EN-SEC-003`; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | MACsec/SecOC negative test and fuzzing (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-SEC-002` | SWE.1 / SWE.2 | Diagnostic writes to shed tables and OTA-precondition overrides shall require UDS `0x29` Authentication or `0x27` SecurityAccess with HSM-backed challenge-response; no private key material shall be exposed via DID reads. | Protect diagnostic privilege and energy availability | SEC / P0 | [ISO 14229-1:2026](https://www.iso.org/standard/88226.html) accessed 2026-12-26; `REQ-EN-SEC-003` | Diagnostic auth negative test (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-SEC-003` | SYS.2 / SWE.2 | OTA staging of `ECU-EN-PWR` AP software and shed calibration shall use A/B slots, signature verification, rollback on boot failure and preconditions PARK, IG_OFF, HV contactors open, SOC >= 30 % *(illustrative)*, 12 V >= 12.4 V *(illustrative)*. | UN R156 01 series (in force 2026-06-04) SUMS safe update and anti-rollback | SEC / P1 | `REQ-EN-SEC-004`; [UN R156 01 series (EUR-Lex 2024/1960)](https://eur-lex.europa.eu/eli/reg/2024/1960/oj/eng) accessed 2026-12-26 | OTA campaign fault-injection test (`STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-DIA-001` | SWE.1 / SWE.3 | The vECU shall report stay-alive expiry, spurious-wake, shed-command loss and config CRC faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (`power_mode`, `wake_reason`, `shed_level`, `lv_soc`, `lv_i`) and occurrence counter. | Field diagnosability of parked-drain complaints | ASIL-B *(illustrative)* / P0 | [AUTOSAR AP Dem SWS](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26; `REQ-EN-DIA-001` | UDS `0x19` bench test (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-DIA-002` | SWE.1 / SWE.2 | DoIP diagnostic access shall expose `0x22` DID reads for `power_mode`, `wake_reason`, `shed_level`, `stay_alive`, `lv_soc_ibs`, `quiescent_est_ma`, `ota_deferred` and `0x31` RID for staged-shed self-test. | Workshop and end-of-line validation | QM / P1 | `REQ-EN-DIA-002`; [D6 domain](../domains/06-energy-charging-thermal.md) §6 | DID/RID conformance test (`STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-DIA-003` | SWE.1 / SWE.3 | The ECU shall distinguish MACsec/SecOC authentication failure, SOME/IP service-discovery loss and config CRC invalid in separate DTCs with per-event occurrence counters. | Root-cause isolation between network and local faults | QM / ASIL-B *(illustrative)* / P1 | `DTC-EN-PWR-01..08` (Section 7) | Network fault-injection unit test (`UTP-EN-PWR-SWE3`) | `SCN-EN-PWR-009` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-CFG-001` | DOM / SYS.2 | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall select shed-stage channel lists, stay-alive timers and `PWR-LV-CRITICAL` exclusion masks from authenticated config items. | Vehicle-variant electrical architecture | QM / P1 | `REQ-EN-CFG-001..003`; [vehicle variants](../../01b-vehicle-variants/README.md) | Variant matrix build and HIL smoke test (`STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009`, `SCN-EN-V2L-005` |
| `REQ-EN-PWR-CFG-002` | SWE.1 / SWE.2 | Shed tables and mode timers shall be stored with CRC and monotonic version; invalid, mismatched or downgraded calibration shall inhibit shed publication and hold local zonal defaults with `DTC-EN-PWR-05` *(illustrative)*. | Prevent unsafe shedding after OTA or service replacement | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-PWR-SEC-003` | Calibration corruption injection (`UTP-EN-PWR-SWE4`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-CFG-003` | SYS.2 / HWE | Platform configuration shall bind the HPC partition CPU/memory quota and MACsec key ref to the vehicle variant so overload cannot delay critical shed supervision. | Deterministic AP partition isolation | ASIL-B *(illustrative)* / P1 | `ARCH-EN-HW-001`; `REQ-EN-IF-003` | Partition load and config audit (`STP-EN-PWR-SYS2`) | `SCN-EN-PWR-009` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-IF-001` | SYS.2 / SWE.2 | CAN FD signals `power_mode`, `wake_reason`, `shed_level`, `stay_alive`, `lv_soc`, `startability_ok` shall carry E2E CRC + sequence counter and timeout supervision *(illustrative)* across the zonal gateway. | Detect corrupted or stale power-mode signals | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR CP E2ELibrary R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E error-injection bus test (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-IF-002` | SYS.2 / SWE.2 | `ECU-EN-PWR` shall publish SOME/IP `PowerMode`, `ShedStage` and `OtaPrecondition` services with Service Discovery and gPTP synchronisation, and consume `BatteryState` from `ECU-EN-IBS` and `SafeState` from `ECU-SY-SAFE` via signal-to-service translation. | Zonal-to-HPC middleware interoperability | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003`; [AUTOSAR AP SOME/IP SWS](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_SOMEIPTransportLayer.pdf) accessed 2026-12-26 | SOME/IP-SD and translator conformance (`ITP-EN-PWR-SWE2`) | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |
| `REQ-EN-PWR-IF-003` | SYS.2 / HWE | Hardware/network boundary shall include gPTP-synchronised 100/1000BASE-T1 Ethernet to zone gateways, CAN FD E2E/SecOC channel to `ECU-EN-DCDC`/`ECU-EN-EFUSE`/`ECU-EN-IBS`, and DoIP diagnostics via `ECU-NW-DIAG`. | Physical and protocol handoff | ASIL-B *(illustrative)* / P1 | `ARCH-EN-HW-001`; `REQ-EN-IF-003` | Network conformance and pin-level HIL (`STP-EN-PWR-HWE`) | `SCN-EN-PWR-009` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-PWR-ENV-001` | HWE / SYS.2 | HPC power supplies feeding the `ECU-EN-PWR` partition shall survive ISO 16750-2 Code A 6–16 V, 18 V / 400 ms transient overvoltage and load-dump pulse 4.6.4 without uncontrolled reset of shed supervision; LV 124 E-09 reset behavior and E-19 quiescent mapping *(assumption)*. | Automotive electrical transient robustness | ASIL-B *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [LV 124 E-05 public copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) accessed 2026-12-26; `REQ-EN-ENV-002` | Transient generator bench (`STP-EN-PWR-HWE`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-ENV-002` | HWE / SYS.2 | The HPC containing `ECU-EN-PWR` shall satisfy UN R10 07-series conducted and radiated emission and immunity requirements in drive, charging and export modes. | Type-approval EMC | QM / ASIL-B *(illustrative)* / P0 | [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26; `REQ-EN-ENV-001` | UN R10 EMC chamber test (`STP-EN-PWR-HWE`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-ENV-003` | HWE | HPC hardware shall meet ISO 16750-4 climatic loads for its mounting location (cabin / centre console) including high-temperature storage and thermal derate of CPU quota *(assumption)*. | Environmental qualification by installation site | QM / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-004` | Climatic chamber qualification (`STP-EN-PWR-HWE`) | `SCN-EN-PWR-009` |
| `REQ-EN-PWR-ENV-004` | HWE / SYS.2 | Partition thermal throttling shall not suppress stay-alive supervision or `SAFE_STANDBY` transition; shed-stage publication shall degrade to local zonal defaults within the 500 ms *(illustrative)* panic timeout. | Avoid CPU thermal overload disabling safety supervision | ASIL-B *(illustrative)* / P0 | `REQ-EN-PWR-PER-002`, `REQ-EN-PWR-SAF-003` | HPC thermal overload HIL test (`STP-EN-PWR-HWE`) | `SCN-EN-PWR-009` |

---

## 4. V-Model chain and paired test artefacts

Development (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) and test (`ATP`, `STP`, `ITP`, `UTP`) artefacts are paired 1:1 under the Spec Kit + `spec-kit-v-model` schema; local toolchain directories are referenced only as plain code (`spec-kit-v-model`, `.opencode/`, `.specify/`), never as links.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-PWR-DOM-001`, `HAZ-EN-PWR-001` | Vehicle power-mode and parked-drain policy, UN R156 01 series OTA preconditions, ISO 16750-2 / LV 124 electrical envelope, variants `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001` | `ATP-EN-PWR-DOM-001` | Vehicle acceptance: startability after parked soak, rest current under budget, critical-rail retention | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | G0->G1 |
| `SYS.1` | `REQ-EN-PWR-SYS1-001` | Customer-visible functions `UC-EN-PWR-001..007`; Safety Goal (no loss of critical rail due to erroneous shed), FTTI *(illustrative)* | `ATP-EN-PWR-SYS1-001` | HARA/SOTIF acceptance, OTA precondition verification, driver wake/sleep acceptance | `ECU-EN-PWR`, `ECU-SY-SAFE`, `ECU-EN-IBS` | G1 |
| `SYS.2` | `SYS-EN-PWR-001`, `HAZ-EN-PWR-002` | `HPC-CENTRAL` allocation, TSR, FTTI budget, G3/G4 boundary, MACsec/SecOC/E2E topology, zonal local fallback | `STP-EN-PWR-SYS2-001` | HIL system test: wake/sleep, staged shedding, stay-alive expiry, HPC loss, OTA precondition, MACsec negative test | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-SY-SAFE` | G2 |
| `HWE` | `ARCH-EN-PWR-HW-001` | HPC power supplies, 100/1000BASE-T1 Ethernet, gPTP, CAN FD gateway, ISO 16750-2/-4 and UN R10 margins, partition quota | `STP-EN-PWR-HWE-001` | Electrical bench, transient pulse, EMC chamber, thermal chamber, sleep-current measurement | `ECU-EN-PWR` | G2 |
| `SWE.1` | `REQ-EN-PWR-SWE1-001` | SSR for mode transitions, stay-alive, shed exclusion mask, wake classification, Dem reporting, MACsec/SecOC/E2E, config CRC | `STP-EN-PWR-SWE1-001` | SIL software-requirement verification with wake-reason fault injection and diagnostic stimulus | `SWC-EN-PWR-MODE`, `-SHED`, `-WAKE`, `-DIAG` | G3 |
| `SWE.2` | `ARCH-EN-PWR-SW-001` | AUTOSAR AP `ara::com` layering, SWC partitioning, SOME/IP-SD, signal-to-service translator, Dem/Dcm wiring | `ITP-EN-PWR-SWE2-001` | SIL/bus integration: SOME/IP-SD, MACsec/SecOC, E2E, UDS `0x19`/`0x22`/`0x29`/`0x31`, gPTP | `SWC-EN-PWR-MODE`, `-SHED`, `-WAKE`, `-DIAG` | G3 |
| `SWE.3` | `MOD-EN-PWR-001` | Runnable and state-machine contracts, stay-alive timers, shed-stage tables, exclusion mask, safe-state branches, return codes | `UTP-EN-PWR-SWE3-001` | Module unit test with boundary SOC/current values, injected timeout/auth failure, stubbed Dem | `MOD-EN-PWR-MODE`, `MOD-EN-PWR-SHED`, `MOD-EN-PWR-WAKE`, `MOD-EN-PWR-DIAG` | G4 |
| `SWE.4` | `MOD-EN-PWR-002` | Static-allocation MISRA C:2025 / CERT C constructs, dual-inverted shed validity, bounded loops, explicit initialisation | `UTP-EN-PWR-SWE4-001` | Static analysis, MC/DC structural coverage *(illustrative target)*, stack/WCET worst-case check | All `SWC-EN-PWR-*` | G5 |

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-EN-PWR-DOM-001` -> `REQ-EN-PWR-SYS1-001` -> `SYS-EN-PWR-001` -> `REQ-EN-PWR-SWE1-001` -> `ARCH-EN-PWR-SW-001` -> `MOD-EN-PWR-001` -> `MOD-EN-PWR-002` | `book/04-requirements/traceability-matrix.md` (D6 `ECU-EN-PWR` rows) | **Status**: Approved |
| `ATP-EN-PWR-DOM-001` <-> `REQ-EN-PWR-DOM-001`; `ATP-EN-PWR-SYS1-001` <-> `REQ-EN-PWR-SYS1-001`; `STP-EN-PWR-SYS2-001` <-> `SYS-EN-PWR-001`; `STP-EN-PWR-HWE-001` <-> `ARCH-EN-PWR-HW-001`; `ITP-EN-PWR-SWE2-001` <-> `ARCH-EN-PWR-SW-001`; `UTP-EN-PWR-SWE3-001` <-> `MOD-EN-PWR-001`; `UTP-EN-PWR-SWE4-001` <-> `MOD-EN-PWR-002` | `specs/*/v-model/traceability-matrix.md` (D6 slice) | **Status**: Approved |
| `HAZ-EN-PWR-001` (Safety Goals) -> `HAZ-EN-PWR-002` (TSR/FSR) -> `REQ-EN-PWR-SWE1-001` (SSR) -> `MOD-EN-PWR-001` (safety mechanism) -> `MOD-EN-PWR-002` (defensive guard) | D6 safety case FTA/FMEA | **Status**: Approved *(pending OEM HARA calibration)* |

### 4.2 `Implements` directives and paired gate status

| Development artefact | `Implements` directive (explicit requirement IDs) | Paired test artefact | Status gate |
|---|---|---|---|
| `REQ-EN-PWR-DOM-001` / `HAZ-EN-PWR-001` | `Implements: REQ-EN-CFG-001..003`, `UC-EN-PWR-001..007`, `REQ-EN-SEC-004` | `ATP-EN-PWR-DOM-001` | `**Status**: Approved` |
| `REQ-EN-PWR-SYS1-001` | `Implements: REQ-EN-FUN-004`, `REQ-EN-SAF-004`, `REQ-EN-PWR-FUN-001`, `REQ-EN-PWR-SAF-001` | `ATP-EN-PWR-SYS1-001` | `**Status**: Approved` |
| `SYS-EN-PWR-001` / `HAZ-EN-PWR-002` | `Implements: REQ-EN-PER-004`, `REQ-EN-PWR-FUN-002..003`, `REQ-EN-PWR-PER-001..003`, `REQ-EN-PWR-SAF-002..003`, `REQ-EN-PWR-SEC-001`, `REQ-EN-PWR-IF-001..003` | `STP-EN-PWR-SYS2-001` | `**Status**: Approved` |
| `ARCH-EN-PWR-HW-001` | `Implements: REQ-EN-ENV-002..004`, `REQ-EN-PWR-ENV-001..004` | `STP-EN-PWR-HWE-001` | `**Status**: Approved` |
| `REQ-EN-PWR-SWE1-001` | `Implements: REQ-EN-DIA-001..002`, `REQ-EN-PWR-DIA-001..003`, `REQ-EN-PWR-SEC-002..003`, `REQ-EN-PWR-CFG-002` | `STP-EN-PWR-SWE1-001` | `**Status**: Approved` |
| `ARCH-EN-PWR-SW-001` | `Implements: REQ-EN-IF-003`, `REQ-EN-PWR-IF-001..002`, `REQ-EN-PWR-CFG-001`, `REQ-EN-PWR-CFG-003` | `ITP-EN-PWR-SWE2-001` | `**Status**: Approved` |
| `MOD-EN-PWR-001` | `Implements: MOD-EN-PWR-MODE`, `MOD-EN-PWR-SHED`, `MOD-EN-PWR-WAKE`, `MOD-EN-PWR-DIAG` | `UTP-EN-PWR-SWE3-001` | `**Status**: Approved` |
| `MOD-EN-PWR-002` | `Implements: REQ-EN-PWR-SAF-001..002`, `REQ-EN-PWR-CFG-002` dual-inverted shed validity and defensive C guards | `UTP-EN-PWR-SWE4-001` | `**Status**: Approved` |

---

## 5. Function-level decision and interaction views

### 5.1 Power-mode and shed-stage decision flowchart (FR / ALG)

Traces `REQ-EN-PWR-FUN-001..003`, `REQ-EN-PWR-SAF-001..003`, `REQ-EN-PWR-CFG-002`, `REQ-EN-PWR-IF-001`.

```mermaid
flowchart TD
    A["Wake reason or 100 ms stay-alive tick"] --> B{"Config CRC and shed exclusion mask valid?"}
    B -->|"no"| SAFE["SAFE_STANDBY: local zonal defaults and DTC-EN-PWR-05"]
    B -->|"yes"| C{"MACsec and E2E and SecOC authentic?"}
    C -->|"no"| SAFE
    C -->|"yes"| D{"G4 safe-state notification active?"}
    D -->|"yes"| SAFE
    D -->|"no"| E{"IBS startability_ok and lv_soc above floor?"}
    E -->|"no"| S3["Stage 3: shed comfort and infotainment"]
    E -->|"yes"| F{"Active CHARGE or EXPORT or OTA reservation?"}
    F -->|"yes"| RES["Hold reservation channels and defer non-safety shed"]
    F -->|"no"| G{"Stay-alive timers and wake reason valid?"}
    G -->|"no"| S3
    G -->|"yes"| S0["Stage 0: ACTIVE with PWR-LV-CRITICAL exclusion mask"]
    S3 --> H{"Predicted rest current above 80 mA threshold?"}
    H -->|"yes"| S4["Stage 4: request SLEEP or LPM on all zones"]
    H -->|"no"| I["Publish bounded shed stage over SOME/IP"]
    RES --> I
    S0 --> I
    S4 --> I
    SAFE --> DEM["Dem_SetEventStatus FAILED and freeze frame"]
```

### 5.2 System interaction sequence with fault injection (SYS.2 / SWE.2)

Traces `REQ-EN-PWR-PER-001..002`, `REQ-EN-PWR-SAF-001..003`, `REQ-EN-PWR-IF-001..002`, `REQ-EN-PWR-DIA-001`.

```mermaid
sequenceDiagram
    actor DRV as "Driver"
    participant IBS as "ECU-EN-IBS"
    participant WAKE as "SWC-EN-PWR-WAKE"
    participant MODE as "SWC-EN-PWR-MODE"
    participant SHED as "SWC-EN-PWR-SHED"
    participant GW as "Zonal Gateway"
    participant EFUSE as "ECU-EN-EFUSE"
    participant SAFE as "ECU-SY-SAFE"
    participant DEM as "Dem and Dcm"
    DRV->>WAKE: "IG_OFF and door lock request"
    IBS->>MODE: "lv_soc lv_i and startability_ok via E2E"
    WAKE->>MODE: "Stay-alive expiry and no active session"
    MODE->>SHED: "Evaluate shed stage against exclusion mask"
    SHED->>GW: "SOME/IP ShedStage 3 with MACsec"
    GW->>EFUSE: "CAN FD E2E and SecOC shed_level"
    Note over IBS,EFUSE: "Fault injection: spoofed SOME/IP shed command or HPC loss"
    alt "Authentication failure or HPC loss"
        EFUSE->>EFUSE: "Ignore invalid command and hold local defaults"
        EFUSE->>DEM: "Log zonal DTC and preserve PWR-LV-CRITICAL"
        MODE->>SAFE: "Enter SAFE_STANDBY on safe-state notification"
        MODE->>DEM: "Log DTC-EN-PWR-06 and freeze frame"
    else "Authenticated command"
        EFUSE-->>MODE: "Channel state ack and measured quiescent current"
        MODE-->>DRV: "Comfort channels off and critical rail retained"
    end
```

### 5.3 Power-mode state machine (SWE.3)

Traces `REQ-EN-PWR-FUN-001`, `REQ-EN-PWR-SAF-001..003`, `REQ-EN-PWR-CFG-002`.

```mermaid
stateDiagram-v2
    state "OFF With KL30 Retention" as OFFS
    state "REST Parked Quiescent" as REST
    state "STANDBY Wake Capable" as STBY
    state "WAKE Transition" as WAKE
    state "ACTIVE Drive" as ACT
    state "CHARGE Session Reserved" as CHG
    state "EXPORT V2L or V2G Reserved" as EXP
    state "SAFE_STANDBY HPC Degraded" as SAFE
    state "SERVICE Diagnostic" as DIAG
    [*] --> OFFS
    OFFS --> REST : "KL30 present and config CRC OK"
    REST --> STBY : "Wake reason valid within 100 ms"
    STBY --> WAKE : "Stay-alive timers armed"
    WAKE --> ACT : "HV ready and critical rail confirmed"
    ACT --> CHG : "Plug valid and charge authorization"
    ACT --> EXP : "V2L or V2G session authorized"
    CHG --> ACT : "Charge session ended"
    EXP --> ACT : "Export session ended"
    ACT --> REST : "IG_OFF and stay-alive expired"
    CHG --> REST : "Session ended and IG_OFF"
    EXP --> REST : "Session ended and IG_OFF"
    REST --> SAFE : "G4 notification or MACsec E2E loss"
    ACT --> SAFE : "HPC degradation or config CRC invalid"
    SAFE --> REST : "Fault cleared and zonal defaults confirmed"
    REST --> DIAG : "UDS 0x29 unlocked diagnostic session"
    DIAG --> REST : "Diagnostic session closed"
    SAFE --> [*] : "Vehicle off and DTC latched"
```

---

## 6. Per-SWC design

Four concrete SWCs implement the domain-level allocation (`SWC-EN-PWR-MODE`, `-SHED`, `-WAKE`, `-DIAG` per [D6 domain](../domains/06-energy-charging-thermal.md) §6). `MODE`/`SHED`/`WAKE` run in the AUTOSAR AP HPC partition using `ara::com` SOME/IP services; `DIAG` bridges AP DEM/DCM to DoIP and the zonal CAN FD gateway with E2EXf/SecOC.

### 6.1 `SWC-EN-PWR-MODE` — Power-Mode State Machine and Stay-Alive Supervisor

**Responsibility:** deterministic `OFF`..`ACTIVE` mode transitions, charge/export session reservation, stay-alive timer supervision and `SAFE_STANDBY` fallback. ASIL-B *(illustrative)*.  
**AUTOSAR partition:** AP safety partition with cyclic 100 ms *(illustrative)* `ModeStep` and event-driven `OnWakeReason` / `OnSafeState`.  
**Interface contract:** consumes `BatteryState` (SOME/IP from IBS gateway), `DcdcStatus`, `SafeState`, `WakeReason`; publishes `PowerMode`, `StayAliveValid`, Dem events.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    WR["OnWakeReason event"] --> TC["Transition condition evaluator"]
    BS["BatteryState and DcdcStatus from SOME/IP"] --> TC
    SS["OnSafeState G4 notification"] --> TC
    AL["100 ms stay-alive timer bank"] --> TC
    CFG["Authenticated mode config CRC"] --> TC
    TC --> SM["Mode state machine with guarded transitions"]
    SM --> DUAL["Dual-inverted mode validity storage A B"]
    DUAL --> PUB["ara::com PowerMode service with MACsec"]
    SM --> DEM["AP Dem event reporting"]
```

#### 6.1.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["ModeStep 100 ms"] --> B{"Config CRC and MACsec valid?"}
    B -->|"no"| SF["Transition to SAFE_STANDBY and log DTC"]
    B -->|"yes"| C{"G4 safe-state or HPC degradation?"}
    C -->|"yes"| SF
    C -->|"no"| D{"Stay-alive timers expired?"}
    D -->|"yes"| R["Transition toward REST"]
    D -->|"no"| E{"Wake reason valid?"}
    E -->|"no"| R
    E -->|"yes"| F{"Charge or export reservation active?"}
    F -->|"yes"| G["Hold CHARGE or EXPORT mode"]
    F -->|"no"| H["Transition to WAKE then ACTIVE"]
    R --> I["Publish PowerMode and StayAliveValid"]
    G --> I
    H --> I
```

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant WAKE as "SWC-EN-PWR-WAKE"
    participant MODE as "SWC-EN-PWR-MODE"
    participant IBS as "ECU-EN-IBS via Gateway"
    participant SHED as "SWC-EN-PWR-SHED"
    participant DEM as "AP Dem"
    WAKE->>MODE: "OnWakeReason IG_ON with freshness token"
    IBS->>MODE: "BatteryState lv_soc startability_ok"
    MODE->>MODE: "Evaluate transition guards and update stay-alive"
    alt "Guards satisfied"
        MODE->>SHED: "Publish PowerMode ACTIVE and ShedStage target"
    else "Stay-alive expired or safe-state active"
        MODE->>SHED: "Publish SAFE_STANDBY and hold zonal defaults"
        MODE->>DEM: "Dem_SetEventStatus FAILED"
    end
```

#### 6.1.4 State machine (SWE.3)

```mermaid
stateDiagram-v2
    state "REST" as R0
    state "STANDBY" as R1
    state "WAKE" as R2
    state "ACTIVE" as R3
    state "CHARGE" as R4
    state "EXPORT" as R5
    state "SAFE_STANDBY" as SF
    [*] --> R0
    R0 --> R1 : "Valid wake reason"
    R1 --> R2 : "Stay-alive armed and battery OK"
    R2 --> R3 : "HV ready and critical rail confirmed"
    R3 --> R4 : "Charge reservation"
    R3 --> R5 : "Export reservation"
    R4 --> R3 : "Charge ended"
    R5 --> R3 : "Export ended"
    R3 --> R0 : "Stay-alive expired"
    SF --> R0 : "Safe-state cleared and reset"
    R3 --> SF : "G4 safe-state or config CRC fault"
```

#### 6.1.5 I/O, scheduling, calibration and failure modes

- **Inputs:** `wake_reason`, `stay_alive`, `lv_soc`, `startability_ok`, `hv_ready`, `safe_state`, `config_crc_ok`.
- **Outputs:** `power_mode`, `stay_alive_valid`, `safer_mode_req`, Dem events.
- **Scheduling:** 100 ms *(illustrative)* cyclic `ModeStep`, event-driven `OnWakeReason` / `OnSafeState`; gPTP-synchronised timestamps.
- **Calibration (`MOD-EN-PWR-MODE`):** mode dwell times, stay-alive timeouts, charge/export reservation priorities — *(illustrative)*, CRC-protected.
- **Failure modes / DTC/UDS:** `DTC-EN-PWR-01` (stay-alive expiry), `DTC-EN-PWR-04` (shed command loss / zonal fallback), `DTC-EN-PWR-05` (config CRC), `DTC-EN-PWR-06` (MACsec/SecOC failure). UDS `0x22` `power_mode`, `0x19` freeze frame.

### 6.2 `SWC-EN-PWR-SHED` — Staged Load Shedding and Critical Mask

**Responsibility:** compute shed stage from IBS startability margin and channel criticality, enforce a hard-coded `PWR-LV-CRITICAL` exclusion mask and dual-inverted stage validity storage. ASIL-B *(illustrative)*.  
**AUTOSAR partition:** AP safety partition publishing `ShedStage` via `ara::com` with MACsec.  
**Interface contract:** reads `BatteryState`, `PowerMode`, `Reservation`, `QuiescentEstimate`; writes `shed_level`, `exclusion_mask_ok`, Dem events.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    SOC["IBS lv_soc and startability_ok"] --> MARG["Startability margin estimator"]
    Q["Measured quiescent current per zone"] --> MARG
    MODE["PowerMode and session reservations"] --> STAGE["Stage selector with hysteresis"]
    MARG --> STAGE
    TBL["Authenticated shed table CRC"] --> STAGE
    MASK["Hard-coded PWR-LV-CRITICAL exclusion mask"] --> ENF["Stage enforcement and dual-inverted validity"]
    STAGE --> ENF
    ENF --> PUB["ara::com ShedStage service"]
    ENF --> DEM["Dem events"]
```

#### 6.2.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Shed evaluation"] --> B{"Table CRC and exclusion mask OK?"}
    B -->|"no"| Z["Hold local zonal defaults and DTC-EN-PWR-05"]
    B -->|"yes"| C{"Startability margin below Stage 3 floor?"}
    C -->|"yes"| S3["Shed Stage 3 comfort channels"]
    C -->|"no"| D{"Rest current above 80 mA threshold?"}
    D -->|"yes"| S4["Shed Stage 4 and request zone LPM"]
    D -->|"no"| S0["Stage 0 release with slow hysteresis"]
    S3 --> ENF["Apply critical exclusion mask and dual-inverted storage"]
    S4 --> ENF
    S0 --> ENF
    ENF --> OUT["Publish E2E and MACsec ShedStage"]
```

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant IBS as "ECU-EN-IBS"
    participant SHED as "SWC-EN-PWR-SHED"
    participant MODE as "SWC-EN-PWR-MODE"
    participant GW as "Zonal Gateway"
    participant EFUSE as "ECU-EN-EFUSE"
    IBS->>SHED: "lv_soc lv_i startability_ok"
    MODE->>SHED: "PowerMode REST and no OTA reservation"
    SHED->>SHED: "Select stage and apply critical exclusion mask"
    SHED->>GW: "SOME/IP ShedStage 3 with MACsec"
    GW->>EFUSE: "CAN FD E2E and SecOC shed_level"
    EFUSE-->>SHED: "Channel ack and measured post-shed current"
    alt "Critical channel requested in shed table"
        SHED->>SHED: "Block release and log DTC-EN-PWR-08"
    else "Mask clean"
        SHED->>IBS: "Updated startability projection"
    end
```

#### 6.2.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `lv_soc`, `lv_i`, `startability_ok`, `quiescent_est_ma`, `power_mode`, `shed_table_crc`.
- **Outputs:** `shed_level`, `exclusion_mask_ok`, `ota_deferred`, Dem events.
- **Scheduling:** 200 ms *(illustrative)* cyclic shed evaluation, immediate downward transition on startability floor breach.
- **Calibration (`MOD-EN-PWR-SHED`):** stage thresholds, hysteresis, channel criticality map, 80 mA standby threshold *(sourced from public IBS service data)*, zone LPM policy.
- **Failure modes / DTC/UDS:** `DTC-EN-PWR-02` (spurious wake), `DTC-EN-PWR-05` (config CRC), `DTC-EN-PWR-08` (critical exclusion mask violation). UDS `0x31` staged-shed self-test *(illustrative)*.

### 6.3 `SWC-EN-PWR-WAKE` — Wake Reason Classification and Session Deferral

**Responsibility:** classify wake sources, count and suppress spurious wakes, enforce OTA/EVSE session deferral when startability margin is insufficient. QM / ASIL-B *(illustrative)*.  
**AUTOSAR partition:** AP non-safety / ASIL-B partition with event-driven `OnWakeReason` runnable.  
**Interface contract:** consumes raw wake flags from `ECU-EN-CCM`, PEPS, timer, telematics and `ECU-SY-OTA`; writes `wake_reason`, `spurious_wake_cnt`, `ota_deferred`.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    FLG["PEPS Door Timer Plug Telematics OTA flags"] --> DEB["Wake source debounce and glitch filter"]
    IBS["IBS startability margin"] --> POL["Session deferral policy"]
    DEB --> CLS["Wake reason classifier"]
    CLS --> CNT["Spurious wake counter"]
    POL --> CLS
    CLS --> OUT["wake_reason ota_deferred evse_deferred"]
    CNT --> DEM["Dem spurious wake event"]
```

#### 6.3.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Wake flag asserted"] --> B{"Debounce window passed?"}
    B -->|"no"| C["Increment spurious_wake_cnt and return to REST"]
    B -->|"yes"| D{"Startability margin above session floor?"}
    D -->|"no"| E["Defer OTA and EVSE sessions and hold REST"]
    D -->|"yes"| F["Classify wake reason and notify SWC-EN-PWR-MODE"]
    C --> DEM["Dem event if counter exceeds threshold"]
    E --> DEM
```

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant SRC as "Wake Source PEPS or OTA"
    participant WAKE as "SWC-EN-PWR-WAKE"
    participant IBS as "ECU-EN-IBS"
    participant MODE as "SWC-EN-PWR-MODE"
    participant DEM as "AP Dem"
    SRC->>WAKE: "Wake flag and source ID"
    WAKE->>WAKE: "Debounce and plausibility check"
    IBS->>WAKE: "startability_ok and lv_soc"
    alt "Valid wake and margin OK"
        WAKE->>MODE: "OnWakeReason classified"
    else "Glitch or low startability"
        WAKE->>DEM: "Log spurious wake or deferred session"
        WAKE->>MODE: "Stay in REST with ota_deferred true"
    end
```

#### 6.3.4 I/O, scheduling, calibration and failure modes

- **Inputs:** raw wake flags, `startability_ok`, `lv_soc`, `hv_contactors_open`, `park_state`.
- **Outputs:** `wake_reason`, `spurious_wake_cnt`, `ota_deferred`, `evse_deferred`.
- **Scheduling:** event-driven with 50 ms *(illustrative)* debounce window.
- **Calibration (`MOD-EN-PWR-WAKE`):** debounce window, spurious-wake threshold, OTA precondition floors — SOC >= 30 % *(illustrative)*, 12 V >= 12.4 V *(illustrative)*.
- **Failure modes / DTC/UDS:** `DTC-EN-PWR-02` (spurious wake / drain), `DTC-EN-PWR-07` (OTA precondition unmet). UDS `0x22` `wake_reason`, `ota_deferred`.

### 6.4 `SWC-EN-PWR-DIAG` — Diagnostics, UDS/Dem, MACsec & Calibration

**Responsibility:** Dem event memory and freeze frames, UDS `0x19`/`0x22`/`0x2E`/`0x29`/`0x31` handling, MACsec/SecOC/E2E fault aggregation and authenticated shed-table storage. QM / ASIL-B *(illustrative)*.  
**AUTOSAR partition:** AP Diagnostics service bridging to DoIP and the zonal CAN FD gateway.  
**Interface contract:** consumes auth status, network error states and CRC checks; provides Dem events, DID/RID handlers and authenticated calibration buffers.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    DOIP["DoIP diagnostic request"] --> DCM["AP Dcm UDS dispatcher"]
    DCM --> AUTH["0x29 Authentication or 0x27 SecurityAccess"]
    AUTH --> DID["0x22 DID read and 0x2E shed table write"]
    DCM --> RID["0x31 staged-shed test"]
    NET["MACsec SecOC E2E errors"] --> AGG["Fault aggregator and debounce"]
    CRC["Shed table CRC and version"] --> AGG
    AGG --> DEM["AP Dem event memory and freeze frame"]
    DEM --> DCM
    DID --> CFG["Authenticated config store"]
```

#### 6.4.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Diagnostic or network event"] --> B{"UDS write or RID request?"}
    B -->|"yes"| C{"0x29 or 0x27 authentication passed?"}
    C -->|"no"| D["NRC 0x33 and security Dem event"]
    C -->|"yes"| E{"CRC and monotonic version valid?"}
    E -->|"no"| F["Reject write and set DTC-EN-PWR-05"]
    E -->|"yes"| G["Apply table or run staged-shed RID"]
    B -->|"no"| H{"MACsec SecOC or E2E failure?"}
    H -->|"yes"| I["Report DTC-EN-PWR-06 and SAFE_STANDBY request"]
    H -->|"no"| J["Refresh DID snapshot"]
```

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant TST as "Diagnostic Tester"
    participant DCM as "AP Dcm and Dem"
    participant DIAG as "SWC-EN-PWR-DIAG"
    participant CFG as "Authenticated Config Store"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM-->>TST: "Authentication result"
    TST->>DCM: "UDS 0x19 ReadDTCInformation and 0x22 DID read"
    DCM->>DIAG: "Read freeze frame and quiescent DID"
    DIAG-->>DCM: "power_mode shed_level lv_soc quiescent_est_ma"
    DCM-->>TST: "DTC and DID response"
    TST->>DCM: "UDS 0x2E shed table write"
    DIAG->>CFG: "Verify CRC and monotonic version"
    alt "CRC valid"
        CFG-->>DIAG: "Stored"
        DCM-->>TST: "Positive response"
    else "Invalid or downgrade"
        DIAG->>DCM: "Reject and report DTC-EN-PWR-05"
        DCM-->>TST: "Negative response"
    end
```

#### 6.4.4 I/O, scheduling, calibration and failure modes

- **Inputs:** UDS requests, MACsec/SecOC/E2E error statuses, calibration CRC/version.
- **Outputs:** Dem events, DID values, RID results, authenticated shed-table buffers.
- **Scheduling:** event-driven diagnostics plus 100 ms *(illustrative)* cyclic DID snapshot.
- **Failure modes / DTC/UDS:** `DTC-EN-PWR-05` (config CRC), `DTC-EN-PWR-06` (MACsec/SecOC failure). UDS `0x27` SecurityAccess and `0x29` Authentication are distinct ISO 14229-1:2026 mechanisms; `0x29` is preferred for authenticated calibration writes.

### 6.5 SWE.4 code-level safety pattern (ASIL-B critical-rail exclusion guard)

Static allocation, dual-inverted shed-stage validity, E2E/MACsec-informed inhibit and Dem reporting, MISRA C:2025 / CERT C compliant skeleton (`MOD-EN-PWR-002`, illustrative). The 80 mA standby threshold is sourced from public IBS service data; stage floors are *(illustrative)*:

```c
/* SWE.4: ECU-EN-PWR critical-rail exclusion guard (illustrative skeleton) */
#include "En_PwrTypes.h"
#include "Dem.h"
#include "E2E_P01.h"

#define PWR_REST_STANDBY_MA 80U     /* public IBS service bulletin threshold */
#define PWR_ENABLE_A_OK     0x5A5AU
#define PWR_ENABLE_B_OK     0xA5A5U

static uint16 pwr_stage_a;          /* dual-inverted shed validity */
static uint16 pwr_stage_b;
static uint32 pwr_fault_latch;

Std_ReturnType En_Pwr_AuthoriseShed(const uint8 *p_payload, uint16 payload_len,
                                    uint16 quiescent_ma, uint16 startability_ok,
                                    uint16 critical_mask_violation, uint16 cfg_crc_ok)
{
    E2E_P01CheckStatusType e2e_st;
    Std_ReturnType ret = E_NOT_OK;

    pwr_stage_a = 0U;
    pwr_stage_b = 0xFFFFU;           /* default safe: hold zonal defaults */
    if ((p_payload == NULL_PTR) || (payload_len != PWR_PAYLOAD_LEN) ||
        (cfg_crc_ok == 0U) || (critical_mask_violation != 0U)) {
        pwr_fault_latch |= PWR_F_MASK_OR_CFG;
        (void)Dem_SetEventStatus(PWR_DTC_CFG_OR_MASK, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    (void)E2E_P01Check(&En_Pwr_E2EConfig, p_payload, &e2e_st);
    if ((e2e_st.State != E2E_P01STATUS_OK) || (startability_ok == 0U)) {
        pwr_fault_latch |= PWR_F_AUTH_OR_START;
        (void)Dem_SetEventStatus(PWR_DTC_AUTH_OR_START, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if (quiescent_ma > PWR_REST_STANDBY_MA) {
        pwr_fault_latch |= PWR_F_QUIESCENT;
        (void)Dem_SetEventStatus(PWR_DTC_QUIESCENT, DEM_EVENT_STATUS_FAILED);
        /* still permit valid shedding to reduce drain */
    }
    pwr_fault_latch = 0U;
    pwr_stage_a = PWR_ENABLE_A_OK;   /* dual-inverted safety storage */
    pwr_stage_b = (uint16)(~pwr_stage_a);
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated failure-mode, DTC and UDS matrix

DTC identifiers are domain-level *(illustrative)* placeholders pending OEM numeric UDS mapping (`REQ-EN-CFG-004`, D6 §7 open item 5). ASIL and FTTI values are *(illustrative)* pending OEM HARA.

| DTC (placeholder) | Failure mode | Owner SWC | Detection / mechanism | Safe state | UDS services / DID / RID |
|---|---|---|---|---|---|
| `DTC-EN-PWR-01` | Stay-alive timer expiry | `MODE` | 100 ms timer bank and session lease check *(illustrative)* | Return to `REST` and shed comfort channels | `0x19`, `0x22` `power_mode`, `stay_alive` |
| `DTC-EN-PWR-02` | Spurious wake / excess parked drain | `WAKE`, `SHED` | Wake debounce counter and IBS quiescent estimate | Suppress wake and escalate shed stage | `0x19`, `0x22` `wake_reason`, `quiescent_est_ma` |
| `DTC-EN-PWR-03` | SOME/IP Service Discovery or gPTP loss | `MODE`, `DIAG` | SOME/IP-SD timeout and time-sync monitoring | `SAFE_STANDBY`; zones hold local defaults | `0x19`, `0x22` `power_mode` |
| `DTC-EN-PWR-04` | Shed command loss or zonal ack timeout | `SHED`, `DIAG` | Command/ack counter and 500 ms *(illustrative)* panic timeout | Hold last safe shed stage; critical rail ON | `0x19`, `0x31` staged-shed test |
| `DTC-EN-PWR-05` | Shed table / variant config CRC invalid or downgraded | `DIAG`, `MODE`, `SHED` | CRC + monotonic version check | Inhibit shed publication; local zonal defaults | `0x19`, `0x2E`, `0x29`/`0x27` |
| `DTC-EN-PWR-06` | MACsec / SecOC / E2E authentication failure | `DIAG`, `MODE` | MACsec integrity check, SecOC freshness/MAC, E2EXf state | Ignore untrusted commands and log security event | `0x19`, `0x28` |
| `DTC-EN-PWR-07` | OTA or EVSE precondition unmet / session deferred | `WAKE` | PARK, IG_OFF, HV open, SOC/12 V floors *(illustrative)* | Defer session and retain startability margin | `0x19`, `0x22` `ota_deferred` |
| `DTC-EN-PWR-08` | Critical-rail exclusion mask violation attempt | `SHED` | Hard-coded exclusion mask cross-check | Block stage and hold `PWR-LV-CRITICAL` | `0x19`, `0x31` exclusion-mask self-test |

---

## 8. Calibration ledger and open gaps

1. Vehicle-specific HARA for `ECU-EN-PWR` confirming ASIL-B allocation, FTTI < 100 ms *(illustrative)* and demonstration that G1/G4 critical-rail retention does not depend on HPC availability.
2. Vehicle-level parked quiescent budget allocation across all zones and ECUs against the approximately 80 mA standby violation threshold *(sourced from public IBS service data)*; the < 0.1 W local HPC partition target is *(assumption)*.
3. Shed-stage channel lists for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`, per-channel I2T coordination with `ECU-EN-EFUSE` and `PWR-LV-CRITICAL` exclusion mask sign-off (`G-D6-08`).
4. OTA precondition floors (SOC >= 30 % *(illustrative)*, 12 V >= 12.4 V *(illustrative)*) and deferral policy under UN R156 01 series (in force 2026-06-04).
5. Mapping from `DTC-EN-PWR-01..08` *(illustrative)* placeholders to OEM numeric UDS DTCs, DID and RID lists (D6 §7 open item 5).
6. LV 124 E-09 reset behavior, E-19 quiescent current and E-21 backfeed test profiles versus ISO 16750-2 pulse set for the HPC power supply *(assumption)*.
7. MACsec key provisioning and SecOC freshness-value synchronization boundary with `ECU-SY-HSM`, plus gPTP grandmaster hierarchy.

---

## Reality Cross-Check

- **HPC placement is G3, not a safety supervisor.** [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.4 and §5 `G-D6-08` (accessed 2026-12-26) show that zonal eFuse low-power mode (< 10 µA per channel) and IBS sleep current (<= 200 µA; <= 120 µA sleep variant) make low quiescent budgets achievable, but vehicle rest-state monitoring uses an approximately 80 mA standby threshold with staged terminal shut-off. Consequently, `ECU-EN-PWR` is an orchestrator whose commands are bounded and locally enforceable; G1/G4 critical-rail retention remains with `ECU-EN-EFUSE`, `ECU-EN-DCDC` and `ECU-SY-SAFE`.
- **LV 124 vs ISO 16750-2 are distinct qualification sets.** [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) specifies international electrical-load tests including Code A 6–16 V, 18 V / 400 ms transient overvoltage and clause 4.6.4 load dump (79–101 V unsuppressed, 0.5–4 Ohm, 40–400 ms); the public [LV 124 edition 2013-02-28 copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) defines E-05 load dump at 27 V (+4%, 0%) / 32 V with 300 ms and functional status B for safety-related components, plus E-09 reset behavior, E-19 quiescent current and E-21 backfeeds (accessed 2026-12-26). LV 124 adds pinwise disturbances and tighter OEM tolerances; passing ISO 16750-2 does not prove LV 124 compliance, so OEM mapping is an open calibration item.
- **IBS startability learning drives parked policy.** [Public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) (accessed 2026-12-26) defines a quiescent/sleep learning window of −500 mA to +50 mA over 2–4 hours for ICE vehicles and up to 2 days for BEV/external-charger cases. This supports `SWC-EN-PWR-WAKE` session deferral and explains why a static per-ECU quiescent target is insufficient.
- **UN R156 01 series governs OTA staging.** UN R156 01 series has been in force since 2026-06-04; `REQ-EN-PWR-SEC-003` and `UC-EN-PWR-005` bind OTA permission to authenticated A/B staging, signature verification, rollback and vehicle preconditions supervised by `ECU-EN-PWR`.
- **ISO 26262 and SOTIF scope.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) supplies the HARA/Safety Goal chain for malfunctioning E/E behaviour that could drop `PWR-LV-CRITICAL`; [ISO 21448:2022](https://www.iso.org/standard/70917.html) (accessed 2026-12-26) is consulted only where unintended wake/sleep behaviour creates a foreseeable functional-insufficiency hazard outside fault conditions. Neither replaces the electrical-load qualifications above.
- **Contradictions and calibration gaps.** (1) The master catalogue marks `ECU-EN-PWR` ASIL-B on `HPC-CENTRAL`; this allocation must not be used to satisfy G1 FTTI (`G-D6-08`, D6 Reality Cross-Check). (2) The < 0.02–0.5 W per ECU quiescent assumptions in 01c must be re-baselined against a vehicle-level budget. (3) SOME/IP service discovery timing and HPC partition load budgets are *(illustrative)* pending platform integration. (4) Every ASIL, FTTI, timing, current and quiescent number in this dossier other than the cited sourced values remains *(illustrative)* or *(assumption)*.

---

- **Vehicle-level failure-point handoff (`VLP-003`, `VLP-004`, `VLP-026` (P0-1 / P1-2)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), deterministic LV recovery and wake-source attribution must gate drive-enabled on all-zone state resync; independent reserve feed for the safety-island rail and crash/HV path remains unproven at vehicle level *(residual vehicle-level proof item)*.
## References

- ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase (HARA, Safety Goals): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Part 4: Product development at the system level: https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses: https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/70917.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Road vehicles — Unified diagnostic services (UDS), `0x27` SecurityAccess and `0x29` Authentication: https://www.iso.org/standard/88226.html (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (EUR-Lex 2024/1960) — Software updates and software update management system (SUMS), in force 2026-06-04: https://eur-lex.europa.eu/eli/reg/2024/1960/oj/eng (accessed 2026-12-26)
- UN Regulation No. 155 (EUR-Lex 2024/1627) — Cybersecurity and cybersecurity management system: https://eur-lex.europa.eu/eli/reg/2024/1627/oj/eng (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing for electrical and electronic equipment — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- LV 124 edition 2013-02-28 public copy — E-05 load dump, E-09 reset behavior, E-19 quiescent current, E-21 backfeeds: http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf (accessed 2026-12-26)
- ISO 16750-4 — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- UN Regulation No. 10, 07 series (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- Public IBS service bulletin — rest-state quiescent learning window and standby thresholds: https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf (accessed 2026-12-26)
- AUTOSAR Adaptive Platform SWS SOME/IP Transport Layer R26-11: https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_SOMEIPTransportLayer.pdf (accessed 2026-12-26)
- AUTOSAR Adaptive Platform SWS Diagnostic Event Manager R25-11: https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ELibrary R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- Zonal smart high-side switch / eFuse public technical documentation (< 10 µA per channel low-power mode): https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444 (accessed 2026-12-26)

