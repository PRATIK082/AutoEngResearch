# D1 Powertrain & Propulsion — Web-Researched Reality Cross-Check

**Layer:** `01d` web evidence · **Domain:** D1 · **Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Baseline read-only:** [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (153 entries, §2 = 20 `ECU-PT-*` IDs), [D1 domain engineering detail](../../01c-sdv-zonal-architecture/domains/01-powertrain-propulsion.md), [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [01d layer hub](../README.md).  
**Evidence convention:** `[S-nn]` keys resolve to real URLs in `## References`, each accessed 2026-12-26. Every unsourced number is explicitly marked *(illustrative)* or *(assumption)*. ASIL is a property of a safety goal from a vehicle-level HARA, not a catalogued product attribute [S-01][S-02]; all catalog ASIL labels remain pending OEM HARA.

---

## 1. Production-reality evidence: how powertrain ECUs are actually partitioned, safety-rated and networked

### 1.1 Combustion engine ECM, TCM and merged PCM

- **ECM is a single integrated mechatronic controller, not a split compute plus injector box.** Production engine-management system-on-chip / system-basis-chip families combine buck/boost pre-regulation, tracking 5 V/3.3 V rails, CAN FD with wake-up, crank/cam VRS interfaces, injector/ignition pre-drivers, low-side solenoid drivers, watchdog and an ISO 26262-oriented safety architecture in one AEC-Q100 package [S-32][S-33]. A production 8-cylinder diesel ECU datasheet gives ~5 W at 14 V without injector/ignition loads and ~140 W at 14 V with loads, 187 pins, IP67, -20..85 C *(source-quoted, motorsport derivative)* [S-35]; a gasoline 12-cylinder ECU quotes ~10 W at 14 V without loads, 6.5–18 V operating range, 8 peak-and-hold injection stages, 8 ignition stages up to 20 A, and torque-structure-based control with XCP/CCP calibration [S-34]. This directly challenges the catalogue's separate `ECU-PT-FIC` ASIL-D ID for series passenger-car derivatives.
- **Standardised torque arbitration already exists at the application-interface level.** AUTOSAR Classic Platform R24-11 and R23-11 `EXP_AIPowertrain` define distinct **fast path** (ignition-timing, near-instant) and **slow path** (air-path / throttle, manifold dynamics) torque requests, plus `EngTqCrksftMaxFast`, `EngTqCrksftMinFast`, `EngTqCrksftMaxProtn`, `TrsmTqCluMaxFastReqforShiftIntv`, `EscTqCluPtMaxFast` and `VlcTqWhlPtMax/Min` arbitration objects [S-15][S-16]. The standard explicitly does *not* standardise the arbitration behaviour inside the powertrain coordinator [S-16]. Thus `ECU-PT-VCU` in [S-15] terms is a powertrain torque coordinator (PTC) consuming driver, velocity-limiter and chassis stability requests, not an arbitrary SOA service.
- **TCM is physically mechatronic.** In the 8-speed automatic transmission family, the TCU and hydraulic control unit form one oil-immersed mechatronic assembly inside the gearbox with pressure-control valves and input/output speed sensors; Gen4 hybrid/PHEV variants integrate the power electronics into the transmission housing, cutting 6.5 kg versus the predecessor [S-29]. Full `ECM`+`TCM` → `ECU-PT-PCM` single-box consolidation is therefore a platform-specific packaging decision, not a default production pattern.
- **Regulatory OBD ownership remains with the emissions controller.** UN R154 §5.10 and UN R83 §4.10 require an OBD system able to detect deterioration/malfunction over the entire vehicle life, with unencrypted in-use-performance data available to authorities and independent operators [S-23][S-24]; UN R180 §7.8 additionally requires time-resolved NOx and OBM data at the standard OBD port [S-25]. SAE J2012 (2025-09) and ISO 15031-6 define standardised P0/P2/P3/U DTC wording [S-26][S-27]. Because emissions monitoring integrates crank, fuel, air, EGR, boost and dosing data, production calibration keeps these loops under one homologated emissions ECU.

### 1.2 Battery master BMS, cell-monitoring CMU, HV-JB and HVIL

- **Production BMS is a master-plus-slaveAFE architecture with independent hardware trips.** A cell-monitor AFE family provides 7–14 channels per device, ±3.9 mV max total measurement error after aging (1.5–4.3 V cell range, -40..60 C), 4.0 Mbps SPI or isolated 2.0 Mbps differential daisy-chain, up to 15 or 62 nodes per chain, 8-bit CRC, sleep-mode OV/UV and temperature monitoring routable to a fault pin, and "designed to support up to ASIL D at system level" [S-07]. A production-oriented BMS functional-safety note assigns **SG1 prevent thermal runaway due to OV/UV/OC/OT = ASIL D, FTTI ≤ 800 ms** and **SG2 avoid electric shock from crash/HV insulation loss = ASIL B, FTTI ≤ 30 ms** at MCU level [S-06]. An EU research BMS requirement set specifies warning at >60 C, current interrupt at >65 C and *hardware independent of software* contactor opening at >70 C [S-43]. These are materially different from the single 20 ms placeholder FTTI in the 01c domain page.
- **HVIL is a hard-wired low-voltage loop generated and monitored primarily by the battery/BMS.** Reference design TIDA-020069 specifies 12 V input, 5 V loop LDO, ~10 mA constant loop current, 200 Ω load for four HV connectors, window comparators on both send and return lines, plus redundant shunt current sensing to catch send-to-return shorts that current sensing alone misses [S-08]. The connector's HVIL pins break *before* HV power pins on unplug [S-08]. Industry service guidance states that an open HVIL immediately commands contactors open and active discharge completes in **less than one second** [S-11].
- **Isolation limits are regulatory, not illustrative.** UN R100 [2024/1955] §5.1.3 and FMVSS 305 S5.3(a) require **100 Ω/V for DC buses** and **500 Ω/V for AC buses**, or 500 Ω/V where AC and DC buses are galvanically connected with reduced protection [S-09][S-10]. ISO 6469-1/-3 cover RESS thermal propagation, indirect-contact bonding, isolation-monitor response and HVIL reconnection prevention [S-40][S-41]. `ECU-PT-CMU` + `ECU-PT-BMS` + `ECU-PT-HV-JB` therefore implement three distinct safety goals with different ASIL/FTTI, not one uniform ASIL-D block.

### 1.3 Traction inverter, motor control, ISG and integrated eAxle

- **Published inverter safety goals show mixed ASIL and long FTTI.** A 2026 traction-inverter functional-safety application note defines **SG1 avoid unintended acceleration torque = ASIL-C/D, FTTI 750 ms (user-specified)**, **SG2 avoid unintended braking torque = ASIL-C**, **SG3 avoid inability to output drive torque = ASIL-A**; its FSRs allocate safe states of 0-torque control, ASC (active short circuit) or freewheeling, with FTTI split by subsystem [S-04]. An HV inverter safety whitepaper gives ASIL D for unintended acceleration/reverse torque, ASIL B/D for sudden loss of acceleration, and example FSR FTTI of 200 ms for command decode, plausibility and torque monitoring [S-05]. An AURIX TC3xx safety application note states that hazards threatening vehicle stability on propelled wheels have **FTTI ≤ 60 ms** (e.g. "unwanted torque"), while "avoidance of unintended torque (ASIL-D)" must deliver VCU-requested torque within tolerance at FTTI ≤ 60 ms [S-03]. SAE 2023-01-0548 addresses tolerance-band derivation for drive-torque commands specifically to avoid false unintended-acceleration/deceleration classification [S-28]. Conclusion: inverter *component protection* is microseconds, but *vehicle-level torque FTTI* is tens to hundreds of milliseconds and OEM-specific.
- **Semiconductor protection is genuinely microsecond-scale hardware.** Gate-driver DESAT reporting is specified at **<2 µs** [S-38] and **110 ns** response to DESAT on an automotive isolated SiC/IGBT gate driver [S-36]; SiC short-circuit withstand time is typically 2–3 µs versus ~10 µs for IGBT, with measured SiC DESAT detection 622.7 ns–1.544 µs and soft/two-level turn-off to limit V_DS overshoot [S-37]. This is the strongest argument for `ECU-PT-MCU` retaining `EDGE-LOCAL` placement (G1) with hardware gate inhibit.
- **eAxle production is physical integration, not a separate coordinator ECU.** A commercial modular eAxle integrates hairpin e-motor, 800 V SiC inverter (930 V max operating voltage), 3-speed transmission and a high-performance ECU with bidirectional CAN interface; the single-drive variant quotes 210 kW continuous power and up to 34,400 Nm peak output torque [S-30]. The 3-in-1 (motor + inverter + single-speed reducer) is the mainstream EV baseline, with X-in-1 integration (OBC, DC-DC, PDU, BMS, VCU) reported as a cost-driven trend [S-31]. Hence `ECU-PT-EAXLE` as a *separate* ASIL-D dual-motor supervisor is architecture-forward relative to production.

### 1.4 HCU, VCU, OBC, DC-DC and thermal supervision

- **Hybrid/VCU supervision is deterministic CAN FD, with SOA only above the safety loop.** Supervisory powertrain controllers are documented in hybrid truck control literature as sending setpoints to local subsystem controllers at each sampling time while local controllers enforce their own constraints [S-51]. In production-style architecture, `ECU-PT-HCU` and `ECU-PT-VCU` sit on AUTOSAR CP/CAN FD with E2E; SOME/IP and Signal-to-Service Translation belong to Adaptive Platform communication with Classic Platform signals [S-19]. AUTOSAR AP `RS_CM_00205` requires SOME/IP, SOME/IP-SD and E2E supervision as independent protocol layers, and AP SecOC is designed for interoperability with CP SecOC [S-19][S-47][S-18].
- **OBC/DC-DC charging timing is standardised at seconds, not milliseconds.** NLR analysis of SAE J1772:2024-01, IEC 61851-23:2023-12, DIN SPEC 70121:2014, ISO 15118-2:2014 and ISO 15118-20:2022 gives EVSE precharge capability in **3 s**, an overall precharge process timeout of **7 s** for DIN/ISO 15118-2/SAE J1772 and **10 s** for ISO 15118-20 [S-12]. SAE J1772 response-time tables specify **100 ms max** for contactor opening on disconnect and **5 s max** for EV contactor opening after state E/F fault [S-14][S-52]. ISO 15118-20 defines `V2G20-704`/`V2G20-706` EVCC DC precharge timer start/stop and error handling [S-13]. OBC (`ECU-EN-OBC`), DC-DC (`ECU-EN-DCDC`) and charge-port (`ECU-EN-CCM`) are catalogued in D6, not D1.
- **Thermal management is physically distributed.** Production battery, inverter and engine cooling loops are closed locally by battery-thermal (`ECU-EN-BTHERM`), coolant-pump/valve (`ECU-EN-COOLP`), heat-pump (`ECU-EN-HEAT`) and engine ECM electronics, while `ECU-EN-TSUP` and `ECU-PT-TMS` both claim central thermal arbitration in the 01c catalogue. Cross-domain thermal optimisation on an HPC partition is an SDV architecture direction, not a normative safety-loop requirement.

### 1.5 Networking and protection reality

- **CAN FD (ISO 11898-1) remains the deterministic D1 backbone**, with 17-bit CRC for payloads ≤16 bytes and 21-bit CRC plus stuff-bit counter above 16 bytes [S-44]. AUTOSAR `FO_TR_FEAT_00105` explicitly classifies Powertrain interfaces as a **Classic Platform** optional feature for propulsion (engine, transmission, hybrid/electric drive) [S-20].
- **E2E is profile-selected by payload and bus, not one universal CRC.** AUTOSAR R24-11 E2E Profile 4 uses 16-bit length, 16-bit counter, 32-bit CRC (polynomial 0xF4ACFB13) and 32-bit Data ID for large/FD/Ethernet payloads; Profile 11 uses 4-bit counter, 8-bit CRC-8-SAE J1850 and 12/16-bit Data ID for 8-byte classic CAN, with `MaxDeltaCounter`-based gap detection [S-17][S-46]. E2E requirements mandate that the E2E CRC differ from the underlying CAN/FLEXRAY/LIN/Ethernet CRC [S-17]. `RS_E2E_08529` lists counter, CRC, IDs, timeout and length as the selectable mechanism set [S-17].
- **SecOC adds authenticity and freshness at PDU level.** AUTOSAR CP SecOC inserts an authenticator (MAC) and optional freshness value supplied by an external Freshness Manager into secured I-PDUs; AP Communication Management embeds SecOC for CP interoperability [S-18][S-47]. E2E and SecOC are *optional* AUTOSAR features [S-20], so presence on every D1 frame is a design decision, not a standard mandate.

```mermaid
flowchart TD
  subgraph EDGE["EDGE-LOCAL ASIL-D deterministic core"]
    VCU["ECU-PT-VCU torque coordinator"]
    ECM["ECU-PT-ECM / PCM engine and torque"]
    TCM["ECU-PT-TCM mechatronic TCU"]
    HCU["ECU-PT-HCU hybrid split"]
    BMS["ECU-PT-BMS master and isolation"]
    CMU["ECU-PT-CMU cell monitor AFE slaves"]
    HJB["ECU-PT-HV-JB contactors and PDU"]
    MCU["ECU-PT-MCU traction inverter"]
    EAX["ECU-PT-EAXLE integrated eAxle ECU"]
  end
  subgraph ZONE["Zonal I/O and body-hosted auxiliaries"]
    ZFR["ZCU-FR low-criticality valve I/O"]
    ZRR["ZCU-RR exhaust and charge port I/O"]
  end
  subgraph CENTRAL["Central policy - not in safety loop"]
    HPC["HPC-CENTRAL SOME/IP energy policy"]
    ESC["ECU-CH-ESC / VDC stability truncation"]
  end
  subgraph POWER["HV plant"]
    PACK["HV pack and DC link"]
    WHEEL["Wheels and axles"]
  end
  CMU -- "Isolated 2 Mbps daisy-chain with CRC" --> BMS
  BMS -- "Hard-wired 5 V 10 mA HVIL loop" --> HJB
  HJB -- "HV DC link and active discharge" --> MCU
  HJB -- "HV DC link" --> EAX
  PACK -- "Isolation sense 100 ohm/V DC" --> BMS
  ESC -- "CAN FD E2E stability torque limit" --> VCU
  VCU -- "CAN FD E2E fast and slow torque" --> ECM
  ECM -- "CAN FD torque intervention" --> TCM
  VCU -- "CAN FD E2E torque command" --> HCU
  VCU -- "CAN FD E2E torque command" --> MCU
  VCU -- "CAN FD E2E torque command" --> EAX
  HPC -- "SOME/IP supervisory policy only" --> VCU
  ZFR -- "LIN / CAN FD passive-safe actuators" --> ECM
  ZRR -- "LIN / CAN FD passive-safe actuators" --> ECM
  MCU --> WHEEL
  EAX --> WHEEL
```

**Sources for diagram 1:** [S-07][S-08][S-09][S-15][S-17][S-19][S-29][S-30]. All ASIL assignments shown are goal-derived and pending OEM HARA [S-01].

---

## 2. Normative standards mapping table

| Standard | Clause / part | Normative requirement | Impact on the 20 `ECU-PT-*` IDs |
|---|---|---|---|
| ISO 26262:2018 | Part 3 (item definition, HARA, safety goals, FSC) | Assign ASIL from severity/exposure/controllability to **safety goals**, not to ECUs; exclude electric shock/fire unless caused by E/E malfunction [S-01][S-02] | Invalidates blanket "ASIL-D" catalog rows for `SSS`, `AWD`, `VCU`, `FIC`, `ISG`, `EAXLE`; forces per-goal ASIL for `BMS` (D thermal runaway, B shock), `MCU` (C/D torque, A loss) [S-04][S-06] |
| ISO 26262:2018 | Part 4 (TSC, FFI, ASIL decomposition) and Part 9 (ASIL decomposition Table 1, dependent failures) | Allocate technical safety requirements to hardware/software, demonstrate freedom from interference and independence of redundant elements | Governs `PCM` merged ECM/TCM SWC partitioning, dual-channel `VCU` pedal acquisition, lockstep `MCU`, and independence of `CMU` AFE hardware trip from `BMS` software [S-06][S-07] |
| ISO 26262:2018 | Part 6 (software safety mechanisms) | Software architectural/unit-level safety mechanisms, verification and confirmation measures | Applies to torque plausibility, E2E check integration, watchdog supervision and safe-state transitions on all `EDGE-LOCAL` D1 IDs |
| ISO 21448:2022 (SOTIF; supersedes ISO/PAS 21448:2019) | Hazard analysis for intended functionality | Analyse hazards without E/E fault (e.g. correct but inappropriate torque or regen) | Affects `VCU`, `HCU`, `EAXLE`, `BMS` regen limits and low-adhesion / low-temperature torque availability |
| Automotive SPICE 4.1 (VDA QMC) | SYS.2.BP5, SWE.1.BP5, SWE.3–SWE.6 | Consistency and **bidirectional traceability** between stakeholder/system/software requirements and architecture; explicit split of traceability outcomes in 4.1 [S-21][S-22] | Every D1 requirement `REQ` must trace to safety goal, system architecture, SWC and test; `HWE` plug-in applies to `MCU`, `CMU`, `HV-JB` hardware design; VDA scope uses Base + Plug-in (SYS/SWE/HWE) [S-21] |
| AUTOSAR R24-11 / R23-11 | `CP_EXP_AIPowertrain` | Fast/slow engine torque path, clutch and wheel torque interfaces, ESC/VLC arbitration objects; arbitration behaviour deliberately not standardised [S-15][S-16] | Directly shapes `VCU`, `ECM`, `TCM`, `PCM`, `HCU`; replaces proprietary `PT_VCU_TorqueCmd` as the canonical interface reference |
| AUTOSAR R24-11 | `FO_TR_FEAT_00105`, `CP_EXP_AIUserGuide` | Powertrain feature applies to **CP**; sheet 0502 Powertrain, 050201 CombustionEngine, 050299 VehicleMotionforPt [S-20] | Confirms `EDGE-LOCAL` CP hosting for `ECM`/`TCM`/`PCM`/`VCU`/`MCU`; SOA is supervisory only |
| AUTOSAR R24-11 | `FO_PRS_E2EProtocol`, `CP_SWS_E2ELibrary` | Profile 4 (16-bit counter, 32-bit CRC 0xF4ACFB13, 32-bit Data ID, 16-bit length) and Profile 11 (4-bit counter, 8-bit CRC, 12/16-bit Data ID); E2E CRC distinct from link CRC [S-17][S-46] | Binds E2E selection for `VCU`→`MCU`/`EAXLE`/`HCU`/`ECM`, `BMS`→`VCU`, `ESC`→`VCU`/`AWD`; catalog "Profile 4/11" must be mapped per PDU |
| AUTOSAR R24-11 | `CP_SWS_SecureOnboardCommunication`, `AP_SWS_CommunicationManagement`, `AP_RS_CommunicationManagement` | PDU MAC + freshness; AP SOME/IP + SD + E2E as independent layers; CP/AP SecOC interoperability [S-18][S-47] | Governs gateway-boundary freshness on `VCU`, `BMS`, `HV-JB`, `MCU` and HPC policy link without putting Ethernet in the torque loop |
| AUTOSAR R24-11 / R23-11 | `AP` Signal-to-Service Translation, UCM | Bridge Classic signals to Adaptive services; authenticated update/install/rollback [S-19][S-20] | Supports `ECU-PT-TMS` HPC partition and OTA A/B rollback on `ECM`/`TCM`/`PCM`/`MCU`/`BMS`/`VCU` |
| UN R154 [2026/1130] | §5.10.1–5.10.5, Annex C5 | OBD mandatory over entire vehicle life; MIL on defective component; in-use performance under all reasonably foreseeable conditions [S-23] | `ECM`, `FIC`, `TC`, `EGR`, `SCR`, `AEX`, `FUEL`, `PCM` must retain homologated monitoring ownership even if actuators are zonal |
| UN R83 | §4.10, Annex 11 | OBD and IUPR data readily available without encryption [S-24] | Same ICE/hybrid D1 set; constrains diagnostic encryption and ZCU offload |
| UN R180 (OBM) | §7.2, §7.8, §7.9 | On-board monitoring status, time-resolved NOx/auxiliary signals at standard OBD port, EVP [S-25] | Adds OBM data path to `ECM`/`SCR`/`EGR`/`AEX`/`TC`; not present in 01c D1 diagnostics |
| UN R100 [2024/1955] | §5.1.3, Annex 5A | Isolation ≥100 Ω/V DC, ≥500 Ω/V AC (or 500 Ω/V combined), measurement method [S-09] | `BMS`, `CMU`, `HV-JB`, `MCU`, `ISG`, `EAXLE` |
| ISO 6469-1:2019+A1:2022 / ISO 6469-3:2021 | RESS protection, HVIL, isolation resistance | Thermal propagation management, indirect-contact bonding, isolation-monitor response, HVIL reconnection prevention [S-40][S-41] | `BMS`, `CMU`, `HV-JB`, `MCU`, `ISG`, `EAXLE` |
| FMVSS 305 (49 CFR 571.305) | S5.3(a), S7.6 | 500 Ω/V AC, 100 Ω/V DC; voltage ≤30 VAC / 60 VDC alternative [S-10] | North American derivative of `BMS`/`HV-JB`/`CMU` isolation thresholds |
| ISO 15118-20:2022 | `V2G20-704`, `V2G20-706`, Table 223, TLS/PKI | EVCC DC precharge timer, error handling, bidirectional power transfer, mutual certificate auth [S-13] | `BMS` charge-limit gate + `ECU-EN-ISO15118`, `ECU-EN-OBC`, `ECU-EN-V2L` (D6); no torque authority |
| SAE J1772:2024-01 / IEC 61851-23 | Response-time Table 14, DC precharge | 3 s EVSE precharge capability, 7 s process timeout, 100 ms / 5 s contactor response [S-12][S-14] | `BMS`, `HV-JB`, `ECU-EN-CCM`, `ECU-EN-OBC` |
| ISO 14229-1 (UDS) / ISO 13400 (DoIP) | Diagnostic services and transport | Session/security/authentication/routine services over CAN FD or Ethernet | All 20 D1 IDs, with HV de-energisation interlock for `BMS`/`HV-JB`/`MCU` |
| SAE J2012:202509 / ISO 15031-6:2015 | DTC format and digital annex | Standardised P0/P2/P3/U codes and failure-type bytes [S-26][S-27] | Confirms `P0300`, `P0299`, `P0401`, `P20EE`, `P0A80`, `P0AA6`, `U0100` families; `P1Axx` is manufacturer-specific [S-26] |
| ISO/SAE 21434:2021 + UN R155 / R156 | TARA, CSMS, SUMS, authenticated OTA | Cybersecurity lifecycle, rollback/safe state, software update integrity | HSM/secure boot, SecOC, signed A/B calibration for all flashable D1 IDs |
| UN R10 / ISO 16750 / LV 124 | EMC, environmental, electrical loads | EMC immunity/emissions and 12 V load-dump/cold-crank robustness | All `EDGE-LOCAL` D1 ECUs and zonal-hosted D1 functions |

---

## 3. Quantitative envelope table

All values are either anchored to the cited source or explicitly marked. "FTTI" values from public sources are *example* goals, not type-approval limits.

| Parameter | Value | Status / source | Principal D1 IDs |
|---|---|---|---|
| Unwanted propelled-wheel torque FTTI | ≤60 ms, ASIL-D avoidance of unintended torque | Sourced [S-03] | `VCU`, `MCU`, `EAXLE`, `ISG`, `ECM` |
| Traction-inverter SG1 unintended acceleration torque | ASIL-C/D, FTTI 750 ms *(user-specified example)* | Sourced [S-04] | `MCU`, `ISG`, `EAXLE` |
| Traction-inverter SG2 unintended braking torque / SG3 loss of drive | ASIL-C / ASIL-A | Sourced [S-04] | `MCU`, `EAXLE` |
| Inverter FSR command decode, sensor plausibility, torque monitor | ASIL-D, FTTI 200 ms *(example architecture)* | Sourced [S-05] | `MCU`, `VCU` |
| BMS SG1 thermal runaway (OV/UV/OC/OT) | ASIL-D, FTTI ≤800 ms *(pessimistic MCU-level)* | Sourced [S-06] | `BMS`, `CMU` |
| BMS SG2 electric shock from crash / insulation loss | ASIL-B, FTTI ≤30 ms | Sourced [S-06] | `BMS`, `HV-JB`, `CMU` |
| Cell overtemperature warning / interrupt / hardware contactor trip | >60 C warn, >65 C interrupt current, >70 C HW contactor open | Sourced [S-43] | `CMU`, `BMS`, `HV-JB` |
| Sample NMC cell voltage / temperature envelope | 4.20 V nominal max, 4.15 V taper, 4.25 V fault <100 ms; 50 C derate, 60 C fault <1 s; 0 C charge stop | Sourced *(illustrative cell chemistry)* [S-42] | `CMU`, `BMS` |
| AFE cell-voltage measurement error (after aging) | ±3.9 mV max total error, 1.5–4.3 V cell range, -40..60 C | Sourced [S-07] | `CMU` |
| AFE isolated daisy-chain rate / nodes / CRC | 2.0 Mbps isolated differential, 15 or 62 nodes per chain, 8-bit CRC | Sourced [S-07] | `CMU`, `BMS` |
| HVIL loop electrical parameters | 12 V supply, 5 V LDO, ~10 mA constant current, 200 Ω four-connector load, 18 mA board supply current | Sourced [S-08] | `BMS`, `HV-JB` |
| HVIL open → contactors open + active discharge | Contactors immediately commanded open, active discharge <1 s | Sourced [S-11] | `BMS`, `HV-JB`, `MCU` |
| HV insulation resistance minimum | 100 Ω/V DC, 500 Ω/V AC / combined | Sourced [S-09][S-10] | `BMS`, `HV-JB` |
| DC precharge capability / timing out | 3 s EVSE capability; 7 s overall timeout (SAE J1772, DIN, ISO 15118-2), 10 s (ISO 15118-20) | Sourced [S-12][S-13] | `BMS`, `HV-JB`, `ECU-EN-OBC` |
| EV contactor response to disconnect / state E-F | ≤100 ms on disconnect; ≤5 s on E/F fault | Sourced [S-14] | `BMS`, `HV-JB`, `ECU-EN-OBC` |
| Gate-driver DESAT reporting / response | <2 µs reporting [S-38]; 110 ns response [S-36] | Sourced | `MCU`, `ISG` |
| SiC / IGBT short-circuit withstand and measured detection | SiC 2–3 µs, IGBT ~10 µs; SiC detection 622.7 ns–1.544 µs; soft turn-off 1.098–1.943 µs | Sourced *(bench conditions 460–466 V)* [S-37] | `MCU`, `ISG` |
| E2E Profile 4 / Profile 11 control fields | P4: 16-bit length, 16-bit counter, 32-bit CRC, 32-bit Data ID; P11: 4-bit counter, 8-bit CRC-8-SAE J1850, 12/16-bit Data ID | Sourced [S-17][S-46] | All E2E-protected D1 links |
| CAN FD CRC | 17-bit (≤16 B) / 21-bit (>16 B) + stuff-bit counter and parity | Sourced [S-44] | All CAN FD D1 ECUs |
| PT-CAN FD nominal / data bit rate and cycle | 500 kbit/s arbitration, 2 Mbit/s data; 2–10 ms cycle, 20 ms torque timeout | *(illustrative)* / *(assumption)* — not fixed by ISO 11898-1 | `VCU`, `ECM`, `TCM`, `HCU`, `MCU`, `BMS` |
| HPC supervisory SOME/IP cycle | 10–50 ms | *(illustrative)* | `ECU-PT-TMS`, `VCU` |
| Bus load design target | <60 % nominal | *(illustrative)* | All D1 IDs |
| Torque arbitration latency budget split | 10–20 ms total FTTI split across pedal plausibility, `VCU` arbitration, `ESC` truncation and `MCU` trip | *(illustrative)* / *(assumption)* — must be replaced by OEM HARA and worst-case timing analysis | `VCU`, `ESC`, `MCU`, `AWD` |
| Pedal divergence / stuck-throttle debounce | >5 % full scale for >20 ms → torque zero | *(illustrative)* | `VCU`, `ECM`, `MCU` |
| Contactor weld detection debounce | Commanded-open contactor voltage near DC-link for >100 ms | *(illustrative)* | `BMS`, `HV-JB` |
| ECM steady / loaded 12 V power | ~5 W without loads, ~140 W with injector/ignition loads at 14 V; ~10 W without loads on 12-cyl gasoline ECU | Sourced *(motorsport production ECUs)* [S-34][S-35] | `ECM`, `PCM`, `FIC` |
| Engine-management SBC standby / OFF current | 60–80 µA at room temp, ≤140 µA at high temp; separate L9758 OFF state ≤120 µA | Sourced [S-32][S-33] | `ECM`, `PCM`, `FIC`, `TCM` |
| ECU buck-converter standby target | ~100 µA per ECU class | Sourced *(industry design-guide example)* [S-48] | All 12 V-powered D1 IDs |
| 01c catalog D1 steady 12 V power / quiescent | 6–18 W steady, 2–5 mA quiescent for `ECM`/`PCM`/`FIC`/`TCM` | *(illustrative)* — quiescent is ~20–80× higher than sourced SBC standby | `ECM`, `PCM`, `FIC`, `TCM` |
| Inverter control-electronics 12 V power | 10–25 W steady, 45–70 W peak; junction <125 C | *(illustrative)* / *(assumption)* | `MCU`, `ISG`, `EAXLE` |
| Aggregated D1 quiescent target | <25 mA at 12 V across edge ECUs | *(illustrative)* / *(assumption)* | All `EDGE-LOCAL` D1 IDs |
| Cold-crank hold-up floor | 6 V | *(illustrative)* — compare sourced ECU operating 6.5–18 V [S-34] and SBC low-voltage inhibit 3.5–4.5 V [S-33] | All `EDGE-LOCAL` D1 IDs |
| Integrated eAxle power / bus / torque | 210 kW continuous, 930 V max SiC inverter, up to 34,400 Nm output torque | Sourced *(commercial vehicle eAxle)* [S-30] | `EAXLE`, `MCU` |
| Zonal auxiliary response window | 50–300 ms for `TC`, `EGR`, `SCR`, `AEX`, `FUEL` | *(illustrative)* | `TC`, `EGR`, `SCR`, `AEX`, `FUEL` |

---

## 4. Reality-gap ledger vs the 153-entry 01c catalogue

| # | Gap class | 01c catalog / D1 claim | Production / standards reality | Required correction or qualification |
|---|---|---|---|---|
| G-01 | Contradiction | 14 of 20 D1 IDs marked blanket `ASIL-D` in master catalogue §2 | ISO 26262-3 assigns ASIL to safety goals [S-01]; inverter SG3 is ASIL-A and SG2 ASIL-C [S-04], BMS SG2 is ASIL-B [S-06], AEX QM/ASIL-A | Replace product-level ASIL with goal-to-ASIL-to-FTTI matrix per variant; keep catalog ASIL as *(illustrative)* |
| G-02 | Contradiction | `ECU-PT-FIC` standalone ASIL-D injection ECU (`USER-07`) | Production ECM integrates injector/ignition pre-drivers, supplies and CAN FD in one unit [S-32][S-34][S-35] | Merge `FIC` into `ECM`/`PCM` for series passenger-car ICE; retain `FIC` only as motorsport/aftermarket or redundant safety-cut variant |
| G-03 | Contradiction | `ECU-PT-TC`, `EGR`, `SCR`, `AEX`, `FUEL` hosted on `ZCU-FR/RL/RR` with ASIL-B | OBD/OBM monitoring of boost, EGR, DEF and fuel is legally owned by the homologated emissions ECU and must expose unencrypted IUPR/NOx data [S-23][S-24][S-25] | ZCU may host *actuator drivers and LIN slaves*, but OBD diagnostic ownership, MIL logic and IUPR counters stay in `ECM`/`PCM`; add explicit regulatory traceability |
| G-04 | Contradiction / overlap | `ECU-PT-TMS` on `HPC-CENTRAL` ASIL-B supervising coolant loops | D6 already owns `ECU-EN-TSUP`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM`, `ECU-EN-COOLP`, `ECU-EN-HEAT`; production loops close locally | Deduplicate `ECU-PT-TMS` vs `ECU-EN-TSUP`; define one thermal arbitrator with explicit authority over `BMS`/`MCU` derate |
| G-05 | Architecture-forward | `ECU-PT-EAXLE` separate dual-motor coordinator EDGE-LOCAL | Production eAxle integrates motor, SiC inverter, reducer and ECU in one housing with CAN [S-30][S-31]; dual-motor split lives in VCU or paired inverters | Mark `EAXLE` as next-generation optional supervisor; add production fallback where `VCU` + two `MCU` perform split |
| G-06 | Hardware inaccuracy | `ECU-PT-ISG` specified with "48 V / HV SiC inverter" | 48 V BSG uses low-voltage MOS power stages; SiC is the 400/800 V HV traction domain [S-30][S-37] | Split into 48 V BSG inverter variant vs HV ISG inverter variant; do not claim SiC for 48 V |
| G-07 | Hardware inaccuracy | `ECU-PT-CMU` link labelled "IsoSPI / daisy-chain CAN" | Production AFE links are vendor-specific isolated differential serial links at 2 Mbps class with 15–62 nodes/chain and 8-bit CRC [S-07]; CAN is not the cell-monitor link | Rename to "galvanically isolated daisy-chain serial (2 Mbps class)"; compute slave count from pack cell count / 7–14 cells per AFE |
| G-08 | Architecture-forward | `ECU-PT-TCM` separate EDGE-LOCAL ECU alongside `PCM` merge option | ZF 8HP TCU is integrated into the oil-immersed mechatronic valve body; Gen4 PHEV integrates power electronics in the housing [S-29] | Add mechatronic-packaging variant note; `PCM` merge requires transmission-sourced TCU hardware |
| G-09 | Missing production detail | `ECU-PT-HV-JB` "dual path to `BMS` and `HV-JB`" HVIL, contactor weld >100 ms *(illustrative)* | HVIL generation/monitoring is typically battery/BMS-centred with window comparators on send+return and redundant shunt current sense to detect shorts [S-08]; active discharge <1 s [S-11] | Specify HVIL source, loop current, window thresholds, contactor voltage-decay weld criterion, and active-discharge verification time |
| G-10 | Missing production detail | `ECU-PT-MCU` FTTI "microsecond-to-low-millisecond" *(assumption)* | Component DESAT/OC protection is 110 ns–<2 µs [S-36][S-38][S-37], while vehicle torque FTTI examples are 60 ms, 200 ms and 750 ms [S-03][S-04][S-05] | Separate **power-device protection time** from **vehicle-level torque FTTI**; add ASC/freewheeling safe states [S-04] |
| G-11 | Missing production detail | `ECU-PT-VCU` "CAN FD, SOME/IP" ASIL-D | AUTOSAR defines Powertrain AI on CP [S-20] and fast/slow torque paths [S-15]; SOME/IP + Signal-to-Service is supervisory [S-19] | State that no SOME/IP message may close the torque loop; bind E2E profile per PDU and document fast/slow path semantics |
| G-12 | Missing production detail | D1 diagnostics lists UDS/OBD DTCs but no UN R180 OBM or SAE J1979-2 migration | UN R180 §7.8 requires NOx/auxiliary time-resolved signals and OBM status at the OBD port [S-25]; SAE J1979-2 OBDonUDS is emerging for MY2027-style requirements [S-26] | Add OBM status and IUPR data objects to `ECM`/`SCR`/`EGR`; plan UDS-based OBD migration path |
| G-13 | Missing production detail | Catalog `SecOC on gateway boundary`, E2E Profile 4/11 generically | SecOC MAC + freshness is optional and PDU-scoped; E2E profile choice depends on payload/length, with 12-byte header overhead for P4 [S-17][S-18][S-46] | Add per-signal E2E profile table and Freshness Manager ownership; verify CAN FD payload margin |
| G-14 | Quantitative mismatch | D1 quiescent 2–5 mA per ECU and 6–18 W steady | Production engine SBC standby is 60–140 µA and OFF state ≤120 µA [S-32][S-33]; 100 µA per-ECU buck target is cited [S-48] | Re-baseline quiescent envelope to µA standby plus active-mode mA; separate wake-on-CAN from full-run draw |
| G-15 | Regulatory omission | `ECU-PT-TMS` + `HPC-CENTRAL` MACsec supervisory policy | No production safety torque loop runs over Ethernet; AUTOSAR AP E2E/SecOC provide supervision but fail-safe torque stays local CP/CAN FD [S-17][S-19][S-20] | Qualify HPC policy as advisory with last-valid-policy fallback and local thermal safe demand on `BMS`/`MCU` |
| G-16 | Interface omission | `ECU-PT-AWD` ASIL-D with yaw-rate/IMU input from `ECU-CH-VDC` | Stability truncation authority is with ESC/VDC; torque vectoring must honor `EscTqCluPtMaxFast` / MSR requests [S-15] | Add explicit ESC priority arbitration and dual-source yaw plausibility; do not let `AWD` override stability limits |
| G-17 | Variant omission | D1 20 IDs cover ICE/HEV/BEV but omit OBC/DC-DC from D1 | OBC (`ECU-EN-OBC`), DC-DC (`ECU-EN-DCDC`), charge port (`ECU-EN-CCM`) and V2L (`ECU-EN-V2L`) live in D6 [catalogue §7] | Keep OBC/DC-DC in D6; add explicit D1↔D6 HVIL, charge-limit and precharge handoff contracts |

```mermaid
sequenceDiagram
  participant DRV as "Driver and pedal sensors"
  participant VCU as "ECU-PT-VCU"
  participant BMS as "ECU-PT-BMS"
  participant HJB as "ECU-PT-HV-JB"
  participant MCU as "ECU-PT-MCU"
  participant ESC as "ECU-CH-ESC"
  DRV->>VCU: "Dual pedal channels and drive mode"
  BMS->>VCU: "CAN FD E2E discharge and regen power limits"
  ESC->>VCU: "CAN FD E2E stability torque truncation"
  VCU->>MCU: "Fast and slow torque request with E2E"
  MCU-->>VCU: "Actual torque and phase-current plausibility"
  Note over BMS,HJB: "Inject HVIL open per TIDA-020069 window comparator"
  BMS->>HJB: "Hardware HVIL open and contactor open request"
  HJB-->>BMS: "Contactor voltage decay and DC-link state"
  BMS->>VCU: "Power limit zero and HV fault"
  VCU->>MCU: "Zero torque and active discharge command"
  MCU-->>VCU: "Torque zero confirmed within inverter FTTI"
  Note over BMS,MCU: "Contactors open and active discharge complete in under 1 s - source S-11"
  VCU->>ESC: "Propulsion unavailable for friction blend"
```

**Sources for diagram 2:** [S-08][S-11][S-15][S-17][S-04]. Timings for the CAN FD exchanges are *(illustrative)*; HVIL-to-discharge bound is sourced [S-11].

---

## 5. Open calibration checklist with owner-level evidence needed

| # | Calibration / evidence item | Owner role | Required evidence artifact | Acceptance criterion | Linked D1 IDs |
|---|---|---|---|---|---|
| 1 | Vehicle-level HARA and safety-goal-to-ASIL-to-FTTI budget | Functional Safety Manager (OEM) | HARA report, FSC, FTA, FMEDA, timing-budget spreadsheet | Reconcile 60 ms / 200 ms / 750 ms / 800 ms / 30 ms external examples into one per-variant set; no blanket ASIL-D | All 20 |
| 2 | Fast/slow torque path and command-tolerance calibration | Powertrain Controls Lead (OEM + supplier) | AUTOSAR AI mapping sheet, MIL/SIL/HIL torque-tolerance traces, SAE-style tolerance derivation [S-28] | No false unintended-acceleration or unintended-deceleration classification; ESC truncation precedence proven | `VCU`, `ECM`, `TCM`, `PCM`, `HCU`, `MCU` |
| 3 | Pedal plausibility, dual-channel divergence and stuck-pedal debounce | Safety Software Architect | Fault-injection test report, E2E config, watchdog budget | Divergence threshold, debounce and torque-zero reaction inside item 1 FTTI *(illustrative 5 % / 20 ms)* | `VCU`, `ECM`, `MCU` |
| 4 | Cell OV/UV/OT warning, derate, interrupt and hardware trip thresholds | BMS Safety Owner | Cell-chemistry abuse-test data, AFE tolerance budget (±3.9 mV [S-07]), HV trip schematic | Hardware contactor-open path tested independently of software at >70 C class [S-43]; thermal-runaway FTTI ≤800 ms [S-06] | `CMU`, `BMS`, `HV-JB` |
| 5 | HVIL loop electrical design and connector break-before-make validation | HV Electrical Safety Lead | TIDA-020069-derived schematic, window-comparator thresholds, connector timing test | Open/short-to-battery/short-to-ground detection; contactors open and active discharge <1 s [S-08][S-11] | `BMS`, `HV-JB`, `MCU`, `ISG`, `EAXLE` |
| 6 | Isolation-monitor threshold and response | HV Compliance Lead | IMD calibration, UN R100 Annex 5A / FMVSS 305 S7.6 measurement report | ≥100 Ω/V DC, ≥500 Ω/V AC compliance [S-09][S-10]; SG2 shock FTTI ≤30 ms [S-06] | `BMS`, `HV-JB` |
| 7 | Precharge resistor, contactor sizing and weld detection | HV Power Electronics Lead | Precharge thermal/cycling test, contactor voltage-decay weld test, active-discharge timing | 3 s / 7 s / 10 s charging precharge constraints met [S-12][S-13]; weld criterion *(illustrative >100 ms)* | `HV-JB`, `BMS`, `MCU`, `ECU-EN-OBC` |
| 8 | Inverter DESAT blanking, soft turn-off and ASC/freewheeling safe state | Inverter Hardware Lead | Double-pulse and short-circuit bench waveforms, gate-driver configuration | DESAT <2 µs [S-38] or 110 ns [S-36] within SiC SCWT 2–3 µs [S-37]; safe state matches item 1 FTTI | `MCU`, `ISG`, `EAXLE` |
| 9 | CAN FD bit timing, bus load and E2E profile allocation | Network Architect | CAN database, E2E profile table, bus-load simulation, Freshness Manager spec | P4/P11 chosen per PDU length [S-17][S-46]; bus load <60 % *(illustrative)*; fail-silent bus-off recovery | All 20 |
| 10 | OBD/OBM/IUPR ownership and DTC debounce | Emissions Compliance Lead | UN R154 Annex C5, UN R180 §7.8 data-access evidence, SAE J2012 mapping | Unencrypted IUPR/NOx/time-resolved signals at OBD port [S-23][S-24][S-25]; MIL/debounce verified | `ECM`, `PCM`, `FIC`, `TC`, `EGR`, `SCR`, `AEX`, `FUEL` |
| 11 | Zonal-hosted auxiliary timing and passive-safe defaults | Zonal Systems Lead | ZCU load/thermal interference test, LIN/CAN FD timing traces | Loss of ZCU de-energises auxiliaries to passive-safe without removing drive torque | `TC`, `EGR`, `SCR`, `AEX`, `FUEL` |
| 12 | Standby/quiescent and cold-crank hold-up budget | Power Mode Owner (D6 + D1) | ECU current measurements at RT/HT, 6–18 V operating sweep, eFuse load-shed table | Per-ECU standby aligned with 60–140 µA SBC class [S-32][S-33]; hold-up floor *(illustrative 6 V)* | All 20, `ECU-EN-EFUSE` |
| 13 | Thermal derate arbitration and `TMS`/`TSUP` deduplication | Thermal Systems Lead | Thermal HIL and cool-down test, authority matrix | Single arbitrator; battery-first priority; HPC policy timeout falls back to local safe cooling demand | `TMS`, `BMS`, `MCU`, `EAXLE`, `ECM`, `ECU-EN-TSUP` |
| 14 | SecOC, MACsec key rotation and signed A/B calibration window | Cybersecurity + OTA Owner | TARA, key-management spec, UN R156 SUMS evidence, rollback test | Freshness/MAC verified [S-18]; no propulsion calibration activation in `READY` or `HV_PRECHARGE` *(assumption)* | All flashable D1 IDs |

```mermaid
flowchart TD
  START["Driver pedal request and gear state"] --> FAST["Fast path via ignition timing or inverter current"]
  START --> SLOW["Slow path via air path and energy policy"]
  FAST --> PTC["Powertrain torque coordinator PTC"]
  SLOW --> PTC
  ESCIN["ESC and VLC limits over CAN FD E2E"] --> PTC
  BMSIN["BMS discharge and regen power limits"] --> PTC
  PTC --> PLAUS["Torque request tolerance and plausibility check"]
  PLAUS -- "Fail" --> ZERO["Safe state zero torque and DTC"]
  PLAUS -- "Pass" --> SPLIT["Split combustion and electric torque by variant"]
  SPLIT --> ACT["ECM TCM HCU MCU EAXLE ISG actuators"]
  ACT --> FB["Actual torque speed phase current feedback"]
  FB -- "Deviation outside calibrated tolerance" --> ZERO
  FB -- "Within tolerance" --> START
```

**Sources for diagram 3:** [S-15][S-16][S-28]. Specific tolerance and timing thresholds are *(illustrative)* pending item 2 and item 3 calibration.

---

## 6. Production HV operating-state envelope (reconciled with ISO 15118-20)

```mermaid
stateDiagram-v2
  state "OFF" as OFF
  state "LV_BOOT" as LV_BOOT
  state "HV_PRECHARGE" as HV_PRECHARGE
  state "READY" as READY
  state "DRIVE" as DRIVE
  state "REGEN" as REGEN
  state "CHARGE" as CHARGE
  state "LIMP_HOME" as LIMP_HOME
  state "HV_FAULT_SAFE" as HV_FAULT_SAFE
  state "SERVICE" as SERVICE
  [*] --> OFF
  OFF --> LV_BOOT: "Wake CAN FD or IG_ON"
  LV_BOOT --> HV_PRECHARGE: "HVIL closed and isolation above 100 ohm/V DC"
  HV_PRECHARGE --> READY: "DC-link within calibrated window"
  HV_PRECHARGE --> HV_FAULT_SAFE: "Precharge timeout or DC-link mismatch"
  READY --> DRIVE: "Gear D or R and pedal demand"
  READY --> CHARGE: "Plug detected and ISO 15118-20 authorized"
  DRIVE --> REGEN: "Deceleration and BMS charge limit positive"
  REGEN --> DRIVE: "Accelerator demand positive"
  DRIVE --> LIMP_HOME: "Non-critical propulsion fault"
  LIMP_HOME --> READY: "Fault cleared and diagnostic reset"
  READY --> HV_FAULT_SAFE: "HVIL open or cell fault or DESAT"
  DRIVE --> HV_FAULT_SAFE: "Critical inverter or contactor fault"
  CHARGE --> HV_FAULT_SAFE: "Isolation or V2G20-704 precharge timeout"
  HV_FAULT_SAFE --> SERVICE: "HV de-energised and workshop lockout"
  SERVICE --> LV_BOOT: "Service complete and HV re-enable"
  READY --> OFF: "IG_OFF and quiescent timer"
```

**Sources for diagram 4:** [S-08][S-09][S-11][S-13][S-43]. State names align with `book/01c-sdv-zonal-architecture/domains/01-powertrain-propulsion.md` §8; ISO 15118-20 precharge timeout is 10 s [S-12][S-13].

---

## Reality Cross-Check

- The 20 canonical `ECU-PT-*` IDs are an architecture-level **superset** across ICE, HEV/PHEV and BEV, plus SDV zonal placement. No single production vehicle instantiates all 20; catalogue §2 itself marks `PCM`, `FIC`, `SSS`, `ISG`, `CMU`, `HV-JB` and `EAXLE` as merged or derived variants.
- Strongest production confirmations: (a) local ASIL-D edge core for torque, inverter commutation, cell monitoring and contactor/HVIL control [S-03][S-06][S-08]; (b) AUTOSAR CP `EXP_AIPowertrain` fast/slow torque arbitration and ESC/VLC priority [S-15][S-16]; (c) E2E Profile 4/11 plus optional SecOC for CAN FD safety and authenticity [S-17][S-18]; (d) mechatronically integrated TCU and eAxle ECU [S-29][S-30]; (e) seconds-scale ISO 15118-20 / SAE J1772 charging state machines and sub-second HVIL-to-discharge [S-11][S-12][S-13].
- Strongest deviations to carry into the D1 V-Model derivation: blanket product-level ASIL-D (G-01), standalone `FIC` (G-02), OBD-relevant zonal offload (G-03), duplicated thermal supervision with D6 (G-04), separate `EAXLE` coordinator (G-05), 48 V SiC claim (G-06), "daisy-chain CAN" AFE link (G-07), sub-20 ms illustrative FTTI versus published 30–800 ms examples (G-10), and mA-class quiescent versus µA-class production SBC standby (G-14).
- This report is a public-source reality cross-check only: it is **not** an ISO 26262 safety assessment, a UN type-approval, a cybersecurity certification, or evidence that any vendor pre-certification covers a specific ECU. All illustrative values must be replaced by OEM HARA, supplier datasheets, bench measurement and vehicle calibration before requirement approval.

## References

1. [S-01] ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html — accessed 2026-12-26.
2. [S-02] ISO 26262:2018 — Road vehicles — Functional safety (Parts 1–12) — https://www.iso.org/standard/68383.html — accessed 2026-12-26.
3. [S-03] Infineon — AN0001 AURIX TC3xx functional safety in a nutshell (FTTI ≤60 ms unwanted torque, ASIL-D) — https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449 — accessed 2026-12-26.
4. [S-04] Texas Instruments — Towards Functional Safety in Traction Inverters: Design Approach and Component Overview (sdaa370, 2026-05-28) — https://www.ti.com/lit/an/sdaa370/sdaa370.pdf — accessed 2026-12-26.
5. [S-05] NXP — High-Voltage Safety Concept for Inverter System whitepaper (Avnet mirror, 2020-03-19) — https://my.avnet.com/wcm/connect/92417d33-6cd6-430b-a1f1-ed57de62c17a/nxp-whitepaper-High-VoltageInverterSafetySystemConceptforISO26262.pdf?MOD=AJPERES — accessed 2026-12-26.
6. [S-06] Infineon — FuSa in a Nutshell: BMS application with AURIX TC4xx (2025-10-24) — https://www.infineon.com/assets/row/public/documents/10/42/infineon-fusa-in-a-nutshell-bms-application-with-aurix-tc4xx-applicationnotes-en.pdf — accessed 2026-12-26.
7. [S-07] NXP — Cost Optimized High Voltage Battery Management System based on MC33771C — https://www.nxp.jp/docs/en/training-reference-material/HVBMS-BASED-ON-MC33771C.pdf — accessed 2026-12-26.
8. [S-08] Texas Instruments — TIDA-020069 Automotive High-Voltage Interlock Loop (HVIL) Reference Design — https://www.ti.com/lit/ug/tiduf61/tiduf61.pdf — accessed 2026-12-26.
9. [S-09] UN Regulation No. 100 [2024/1955] — electric power train safety — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955 — accessed 2026-12-26.
10. [S-10] 49 CFR §571.305 — FMVSS 305 electric-powered vehicles electrical shock protection — https://www.ecfr.gov/current/title-49/section-571.305 — accessed 2026-12-26.
11. [S-11] ASE — Electrified Propulsion Vehicles (xEV) High-Voltage Electrical Safety Standards (2025-01-14) — https://ase.com/wp-content/uploads/ASE_xEV_Electrical_Safety_Standards_Industry.pdf — accessed 2026-12-26.
12. [S-12] National Renewable Energy Laboratory — Quantifying Time to Charge (FY25 OSTI 95535, 2025-07-16) — https://docs.nlr.gov/docs/fy25osti/95535.pdf — accessed 2026-12-26.
13. [S-13] ISO 15118-20:2022 — Vehicle-to-grid communication interface, 2nd generation — https://www.iso.org/standard/77845.html — accessed 2026-12-26.
14. [S-14] SAE J1772:2024-01 — Electric Vehicle and Plug-in Hybrid Electric Vehicle Conductive Charge Coupler — https://www.sae.org/standards/j1772_202401-sae-electric-vehicle-plug-hybrid-electric-vehicle-conductive-charge-coupler — accessed 2026-12-26.
15. [S-15] AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf — accessed 2026-12-26.
16. [S-16] AUTOSAR CP R23-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf — accessed 2026-12-26.
17. [S-17] AUTOSAR FO R24-11 — E2E Protocol Specification (Document ID 849) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26.
18. [S-18] AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf — accessed 2026-12-26.
19. [S-19] AUTOSAR — Adaptive Platform overview (Signal-to-Service Translation, ara::com) — https://www.autosar.org/standards/adaptive-platform — accessed 2026-12-26.
20. [S-20] AUTOSAR FO R24-11 — Technical Report on AUTOSAR Features (FO_TR_FEAT_00105 Powertrain) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf — accessed 2026-12-26.
21. [S-21] VDA QMC — Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf — accessed 2026-12-26.
22. [S-22] VDA QMC — Automotive SPICE Publications (version 4.1 / August 2026) — https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen — accessed 2026-12-26.
23. [S-23] UN Regulation No. 154 [2026/1130] — criteria emissions, WLTP and OBD — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202601130 — accessed 2026-12-26.
24. [S-24] UN Regulation No. 83 — Addendum 82 (R083r5am17e), OBD — https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf — accessed 2026-12-26.
25. [S-25] UNECE — Proposal for a new UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data (ECE/TRANS/WP.29/2026/37) — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf — accessed 2026-12-26.
26. [S-26] SAE J2012_202509 — Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions — accessed 2026-12-26.
27. [S-27] ISO 15031-6:2015 — Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html?browse=tc — accessed 2026-12-26.
28. [S-28] SAE 2023-01-0548 — Mitigating Unintended Acceleration and Deceleration Hazards by Defining Drive Torque Command Tolerance Criteria — https://www.sae.org/articles/mitigating-unintended-acceleration-deceleration-hazards-defining-drive-torque-command-tolerance-criteria-commercial-truck-electric-motor-propulsion-control-systems-2023-01-0548 — accessed 2026-12-26.
29. [S-29] ZF — Automatic Transmission: Fourth-Generation Efficiency (8HP Gen4) — https://www.zf.com/products/en/cars/stories/8hpgen4.html — accessed 2026-12-26.
30. [S-30] ZF — AxTrax 2 Integrated and Modular e-Axle Fact Sheet — https://www.zf.com/public/org/ZF_AxTrax_2_FactSheet_EN_WEB_84284.pdf — accessed 2026-12-26.
31. [S-31] MIH — Recommended Powertrain Standard Ver 1.0 (3-in-1 and X-in-1 integration) — https://www.mih-ev.org/s3/mih/article/20240626/MIH%20Recommended%20Powertrain%20Standard%20Ver%201.0.pdf — accessed 2026-12-26.
32. [S-32] STMicroelectronics — L9788 Multifunction IC for automotive engine management system — https://www.mouser.com/datasheet/2/389/l9788-2956170.pdf — accessed 2026-12-26.
33. [S-33] STMicroelectronics — L9758 Automotive multiple supply for engine control — https://www.st.com/resource/en/datasheet/l9758.pdf — accessed 2026-12-26.
34. [S-34] Bosch Motorsport — ECU MS 5.2 Manual — https://www.bosch-motorsport.com/media/downloads/ecu_ms_5-2_en.pdf — accessed 2026-12-26.
35. [S-35] Bosch Motorsport — Printkatalog 2020 (MS 15.1/15.2 diesel ECUs) — https://www.bosch-motorsport.com/media/downloads/catalogs/printkatalog_2020.pdf — accessed 2026-12-26.
36. [S-36] Texas Instruments — UCC5880-Q1 Isolated 20 A Adjustable Gate Drive datasheet — https://www.ti.com/lit/ds/symlink/ucc5880-q1.pdf — accessed 2026-12-26.
37. [S-37] Texas Instruments — Choosing Appropriate Protection Approach for IGBT and SiC Power Modules (sluaay2) — https://www.ti.com/lit/an/sluaay2/sluaay2.pdf — accessed 2026-12-26.
38. [S-38] Analog Devices — ADuM4146 Gate Driver datasheet — https://www.analog.com/media/en/technical-documentation/data-sheets/adum4146.pdf — accessed 2026-12-26.
39. [S-39] NHTSA — Safety Management of Automotive Rechargeable Energy Storage Systems — https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13183-safety_management_electric_070518_v2b_tag.pdf — accessed 2026-12-26.
40. [S-40] ISO 6469-1:2019 — Electrically propelled road vehicles — Safety specifications — Part 1: RESS (sample) — https://cdn.standards.iteh.ai/samples/68665/d01b89910b5845adb8e47ee05058c2d6/ISO-6469-1-2019.pdf — accessed 2026-12-26.
41. [S-41] ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety — https://www.iso.org/standard/81746.html — accessed 2026-12-26.
42. [S-42] 3D Labs — BMS Design: State Estimation, Balancing, Protection (sample NMC layered protection thresholds) — https://s3.eu-north-1.amazonaws.com/3d-labs.com-media/wp-content/uploads/2026/12/19202729/bms-design-state-estimation-balancing-protection_sample.pdf — accessed 2026-12-26.
43. [S-43] BATMAX D7.2 — Functionalities, requirements and KPIs for BMS — https://batmaxproject.eu/wp-content/uploads/2025/09/BATMAX-D7.2.pdf — accessed 2026-12-26.
44. [S-44] CAN in Automation (CiA) — CAN FD: the basic idea — http://can-cia.org/can-knowledge/can-fd-the-basic-idea — accessed 2026-12-26.
45. [S-45] Vector — Future-Proof Communication in Commercial Vehicles With AUTOSAR: SAE J1939 and CAN FD — https://cdn.vector.com/cms/content/know-how/_technical-articles/PND_SAE_J1939_CAN_FD_AUTOSAR_TechnicalArticle_202408_EN.pdf — accessed 2026-12-26.
46. [S-46] AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf — accessed 2026-12-26.
47. [S-47] AUTOSAR AP R24-11 — Requirements on Communication Management — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf — accessed 2026-12-26.
48. [S-48] Analog Devices — Improve Your Automotive ECU Design with a Low-IQ Buck Converter (~100 µA ECU quiescent target) — https://www.analog.com/media/en/reference-design-documentation/design-notes/ds54-improve-your-automotive-ecu-design-with-a-low-iq-buck-converter.pdf — accessed 2026-12-26.
49. [S-49] ISO 15118-20:2022 draft text — EVCC timing requirements (`V2G20-704`, `V2G20-706`, Table 223) — https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf — accessed 2026-12-26.
50. [S-50] Internal baseline (read-only): `book/01c-sdv-zonal-architecture/ecu-master-catalogue.md` §2 and `book/01c-sdv-zonal-architecture/domains/01-powertrain-propulsion.md` — accessed 2026-12-26.
51. [S-51] University of Michigan — Control System Development for an Advanced-Technology Medium-Duty Hybrid Electric Truck (supervisory powertrain controller setpoints) — https://grizzle.robotics.umich.edu/files/03TB-451.pdf — accessed 2026-12-26.
52. [S-52] SAE J1772 response time specifications (EVSE and EV/PHEV response-time Table 14, public regulatory attachment) — https://downloads.regulations.gov/FHWA-2022-0008-0402/attachment_1.pdf — accessed 2026-12-26.
