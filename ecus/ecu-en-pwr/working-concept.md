# ECU-EN-PWR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pwr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pwr.md).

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
