# ECU-CH-BBW-RED Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw-red.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw-red.md).

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-CH-BBW-RED` is the independent backup deceleration channel of the D2 brake-by-wire architecture. It is not a mirror image of `ECU-CH-BBW`: it owns a separate low-voltage supply feed, independent clock and reset, separate CAN FD safety bus, independent actuator or hydraulic-fallback path, and its own software safety monitor. Its purpose is to deliver at least secondary braking (`>= 2.44 m/s²` [R2]) and, in ADS-equipped variants, a minimum-risk stop when the primary `ECU-CH-BBW` becomes fail-silent, and to execute the UN R13-H 02 series **Electrical Transmission Braking System (ETBS)** energy-management and low-energy emergency function [R1][R3].

The backup channel continuously supervises primary heartbeats, achieved-versus-commanded clamp deviation and supply state over the independent bus without ever commanding the primary actuator. On a confirmed primary loss, an AND-gated dual-inverted handover authorises the independent actuator path. `SWC-CH-BBR-EMS` monitors the dedicated electrical energy reserve across the full 8+1 actuation endurance envelope: eight full brake applications (`>= 8.0 s` each, `>= 5.0 s` interval, demand limited to `<= 8.0 m/s²`) followed by a ninth meeting secondary braking `>= 2.44 m/s²` [R1][R3]. When reserve falls below the red threshold it drives the regulatory warning ladder — red tell-tale, acoustic signal no later than **60 s** after red, and a **Low Energy Emergency Function** progressively reducing vehicle speed to **at most 20 km/h within 60 s** after the acoustic signal [R1][R3] — then requests `SAFE_STOP` with `EPB` hold and drive-away inhibit. All electronic timing is local to the safety island; no `ZCU-*` or `HPC-*` scheduler is in the fallback closed loop.

Canonical SWCs from the D2 derivation: `SWC-CH-BBR-MON`, `SWC-CH-BBR-DEM`, `SWC-CH-BBR-ACT`, `SWC-CH-BBR-DIA`. This dossier derives those four plus `SWC-CH-BBR-EMS` for the ETBS energy-management gap G3 [R3].

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-BBW-RED` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative threshold)*, fail-safe actuator loop | **PASS — decisive.** Dedicated `SAFETY-ISLAND` with direct battery feed and independent safety CAN FD; no Ethernet/ZCU dependency in handover loop | Shortest fallback FTTI must not depend on `HPC` or `ZCU` scheduling [R4] |
| `G2` | Regional I/O, high channel count, local power switching → `ZCU` | **Not applicable.** One independent booster/hydraulic fallback actuator channel plus reserve supervision | Zonal hosting rejected per `G1` and supply independence |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-VDC` may issue MRM deceleration, but `ECU-CH-BBW-RED` owns final ASIL-D fallback actuation and ETBS emergency function | MRM deceleration aim capped at `<= 4.0 m/s²` unless severe failure [R5] |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS — independent backup.** Independent supply, clock, CAN FD bus, sensor reference and actuator path; no shared eFuse trip may remove both `BBW` and `BBW-RED` | `B(D)+B(D)` decomposition conditional on DFA (ISO 26262-9:2018 Clause 7); safety goal never decomposed [R4] |
| `G5` | Legacy certified black-box supplier algorithm | **Optional.** Certified hydraulic-fallback or redundant-brake-unit control may be reused behind a secured gateway | Reuse requires SEooC assumptions-of-use and integration verification at original ASIL [R4] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `SAFETY-ISLAND`, co-located mechanically with independent brake actuator / hydraulic fallback unit but on a distinct supply and bus | Catalogue §3, `G1`, `G4` |
| SoC class | AURIX TC3x-class locking safety MCU with independent oscillator, hardware safety monitor and HSM *(illustrative selection, not mandated part number)* | Catalogue §3 *(illustrative)* |
| Software stack | AUTOSAR Classic Platform R24-11: `RTE`, `E2E` Library P05, `SecOC`, `Com`, `CanIf`, `Dem`, `Dcm`, `WdgM`, `FiM`, `NvM`, `Csm` | [R6][R7]; stack selection |
| External interfaces | Independent CAN FD safety bus; direct battery feed (`PWR-LV-BACKUP`); pedal-demand mirror and primary health PDU; 100/1000BASE-T1 diagnostic link via gateway; backup actuator H-bridge / hydraulic isolation valves; reserve state-of-charge and ambient temperature sensor | Catalogue §3; [R1][R3] |
| Supply voltage | 9–16 V nominal independent LV critical feed with separate eFuse and reverse-battery protection; ride-through for cranking dip | *(assumption)* — pending OEM load profile and DFA |
| Electrical energy reserve | Dedicated storage device sized for UN R13-H 02 ETBS type approval: eight full actuations (`>= 8.0 s`, `>= 5.0 s` interval, `<= 8.0 m/s²` demand) then ninth secondary braking `>= 2.44 m/s²`; 20 actuations for supply capacity [R1][R3] | [R1][R3] (normative) |
| Peak / quiescent power | Backup booster class `<= 450 W` mechanical equivalent *(illustrative)*; ECU quiescent `< 2 mA` *(illustrative)* | 450 W *(illustrative from [R8])*; quiescent *(illustrative)* |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C with derate above +105 °C *(assumption)*; derate must preserve ninth-actuation reserve capability | *(assumption)* — pending dyno calibration + [R3] |
| EMC / environmental | UN R10 EMC, ISO 16750 load dump / ISO 7637-2 transients, LV 124 component stress; no unintended clamp during conducted transient test | [R3]; *(test limits not reproduced here)* |
| FTTI budget | Backup takeover FTTI 20 ms *(illustrative)*; separate emergency-operation tolerance time interval for supply-dependentBbW per ISO 26262-4:2018 6.4.2 NOTE 3 [R4] | 20 ms *(illustrative)*; [R4] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Dry redundant actuator or integrated power brake + redundant brake unit; full ETBS energy monitoring and ADS/MRM handover | Enable `CH_BBR_MRM_Ack`, MRM aim `<= 4.0 m/s²` [R5], high regen-loss takeover map, 8+1 reserve sized [R1][R3] |
| `VAR-PSUV-001` (PSUV) | Redundant path with higher gross vehicle mass clamp map; same reserve threshold | Feedforward mass scale via variant DID; handover threshold unchanged; acoustic <= 60 s [R3] |
| `VAR-CVAN-001` (CVAN) | Hydraulic-fallback BBW emphasis: driver braking preserved on total electrical loss [R9] | Reserve warning ladder retained for ETBS variants; `SWC-CH-BBR-ACT` selects hydraulic isolation valve map; MRM lane-change support inhibited |

Variant selection is read at `LV_INIT` from a signed `NvM` block plus hard-strapped board ID; CRC mismatch sets `C1A07` *(illustrative)* and blocks backup enable.

### 1.5 Relation to `ECU-CH-BBW` and ETBS gap G3

`ECU-CH-BBW` owns service braking, pedal feel and regenerative friction blending; `ECU-CH-BBW-RED` owns independent secondary braking and the ETBS energy-management ladder. Production reality is a spectrum — mutually independent booster plus ESC, integrated power brake plus redundant brake unit, hydraulic-fallback BBW, or dry EMB with a Main Center Control Unit plus a redundant Backup Center Control Unit and four wheel control units [R8][R9][R10][R11]. The two-ECU split is therefore a **functional allocation superset**, not a literal production BOM. Gap G3 closes the 01c catalogue's under-specification of backup energy: a second ECU with a battery feed is not type-approvable without monitored reserves, 8+1 endurance, red/acoustic warnings and the 60 s `<= 20 km/h` emergency function, plus Annex 8 FMEA/FTA and safety-concept documentation [R1][R3].

```mermaid
flowchart LR
  PED["ECU-CH-PED dual demand"]
  PRI["ECU-CH-BBW primary actuator"]
  VDC["ECU-CH-VDC authority arbiter"]
  RED["ECU-CH-BBW-RED independent backup"]
  EMS["ETBS energy management and warning ladder"]
  RES["Independent electrical energy reserve"]
  ACT["Backup actuator or hydraulic fallback"]
  EPB["ECU-CH-EPB standstill hold"]
  DRV["Driver warning red and acoustic"]
  PED -- "E2E P05 mirror" --> RED
  PRI -- "Health and achieved clamp on separate CAN FD" --> RED
  VDC -- "Secondary and MRM demand P04 SecOC" --> RED
  RES --> RED
  RED --> EMS
  EMS --> DRV
  RED --> ACT
  ACT --> EPB
  RED -- "Backup confirmed status" --> VDC
```

---
