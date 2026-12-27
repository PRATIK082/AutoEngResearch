# SWC-PT-TCM-THERM

**Parent ECU:** `ECU-PT-TCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tcm.md).

### 6.4 `SWC-PT-TCM-THERM` — `ThermProt_SW` — ATF Thermal Protection, Diagnostics and OBD Gateway

**ASIL:** B with ASIL-D thermal-trip forwarding to `GearSuperv_SW` *(illustrative decomposition per ISO 26262-9)* · **Partition:** AUTOSAR CP ASIL-B/QM partition separated from ASIL-D control by MPU and FiM masking.

#### Block architecture

```mermaid
flowchart LR
    subgraph THERM["Thermal model"]
        ATF["ATF temp and slip energy"]
        DERATE["Clutch torque derate"]
        COOL["Coolant demand"]
    end
    subgraph DIAG["Diagnostics and OBD"]
        FIM["FiM masking"]
        DEM["Dem event and freeze frame"]
        DCM["DCM UDS handler"]
        MIL["P0700 MIL request relay"]
    end
    ATF --> DERATE --> FIM
    DERATE --> COOL
    FIM --> DEM --> MIL
    DCM --> DEM
    DCM --> DERATE
    DERATE -->|"thermal trip"| SUP["GearSuperv_SW"]
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["Thermal task 20 ms"] --> SENS["ATF temperature and slip energy valid"]
    SENS -->|no| SAFE["Inhibit adaptation and forward sensor DTC"]
    SENS -->|yes| WARN["ATF above derate threshold"]
    WARN -->|yes| COOL["Request cooling and cap shift torque"]
    WARN -->|no| MON["Check OBD monitor readiness"]
    COOL --> TRIP["ATF above trip threshold"]
    TRIP -->|yes| TRIPSIG["Forward ASIL D thermal trip to GearSuperv_SW"]
    TRIP -->|no| MON
    MON --> DCM["Service UDS DID RID and DTC requests"]
    SAFE --> DEM["Report P0711 and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TMS as "ECU PT TMS"
    participant THERM as "ThermProt_SW"
    participant SUP as "GearSuperv_SW"
    participant ECM as "ECU PT ECM or PCM"
    participant TEST as "Workshop tester"
    THERM->>TMS: "ATF cooler flow setpoint request"
    TMS-->>THERM: "Coolant temperature and flow feedback"
    alt ATF trip threshold exceeded
        THERM->>SUP: "ASIL D thermal trip to neutral"
        THERM->>DEM: "Store P0711 thermal DTC and freeze frame"
        THERM->>ECM: "P0700 MIL request relay"
    else normal derate
        THERM->>ECM: "Torque cap request"
    end
    TEST->>DEM: "UDS 0x22 DID 0xF40C read ATF temp and gear"
    DEM-->>TEST: "ATF temperature gear and DTC status"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> DERATING : atf_above_derate
    DERATING --> NORMAL : atf_recovered
    NORMAL --> LIMP_FIXED_GEAR : slip_energy_limit_exceeded
    DERATING --> LIMP_FIXED_GEAR : thermal_margin_exhausted
    LIMP_FIXED_GEAR --> NORMAL : service_reset_and_cooled
    DERATING --> THERMAL_TRIP : atf_above_trip
    THERMAL_TRIP --> NORMAL : service_reset_and_hv_or_engine_off
```

| Aspect | Specification |
|---|---|
| Inputs | ATF temperature, clutch slip speed and pressure, coolant feedback, `HV_State`, UDS request from DCM, OBD readiness flags |
| Outputs | Coolant demand to `ECU-PT-TMS`, torque cap, `ThermalTrip_Req` to `GearSuperv_SW`, `P0700` MIL request to `ECU-PT-ECM`/`ECU-PT-PCM`, Dem events, DID/RID responses |
| Scheduling | 20 ms thermal task *(illustrative)*, 5 ms *(illustrative)* DCM main-function polling; WCET 2 ms *(assumption)* |
| Calibration | ATF derate start/trip temperature, clutch slip-energy integral limit, OBD monitor debounce and readiness criteria — all *(illustrative)* pending OEM/powertrain homologation |
| Failure modes | ATF sensor bias, cooler flow loss, FiM masking conflict with ASIL-D reaction, DTC memory full, UDS session timeout, MIL ownership mismatch |
| DTC / UDS | `P0700` Transmission Control System MIL Request, `P0711` ATF Temp Sensor Performance, `P0730`, `P0741`; services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x31`, `0x3E`; RID `0x0304` in `SERVICE` only |

**Implements:** `SWE1-TCM-001`, `REQ-PT-TCM-DIA-004`, `REQ-PT-TCM-ENV-001`. **Status**: Approved *(pending calibration sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0700` | Transmission fault requesting emissions MIL via homologated ECM/PCM *(SAE J2012 pointer code)* | `ThermProt_SW` | MIL on; root-cause DTC in TCM | `0x19`, `0x22`; OBD mode via gateway |
| `P0730` | Measured gear ratio outside commanded-gear band | `GearSuperv_SW`, `ShiftCtl_SW` | Both clutches open, torque zero | `0x19`, freeze frame |
| `P0741` | Torque converter clutch or lock-up slip excessive | `ClutchPress_SW`, `GearSuperv_SW` | Lock-up inhibited, torque cap | `0x19`, RID `0x0304` blocked in `READY` |
| `P0750` | Shift solenoid A circuit open/short or current mismatch | `ClutchPress_SW` | Affected clutch open, limp fixed gear | `0x19`, RID `0x0304` in `SERVICE` |
| `P0711` | ATF temperature sensor rational/performance fault | `ThermProt_SW` | Derate, forward trip on thermal escalation | `0x19`, `0x22` DID `0xF40C` |
| `P1A31` | Dual-clutch tie-up confirmed beyond debounce *(illustrative)* | `GearSuperv_SW` | Both clutches open, torque zero, propulsion unavailable | `0x19`, freeze frame |
| `U0100` | Lost communication with `ECU-PT-ECM`/`ECU-PT-PCM` | `ShiftCtl_SW`, `GearSuperv_SW` | Abort shift, neutral, torque zero | `0x19`, `0x14` |
| `U0121` | Lost communication with `ECU-CH-ESC` stability limit | `ShiftCtl_SW` | Inhibit shift, hold ESC-last-valid limit | `0x19` |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **Goal-derived ASIL, not a product attribute.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) and [ISO 26262-4:2018](https://files.infocentre.io/files/docs_clients/126_2008096319_4226752_docu_nt_doga_ISO_26262-4.pdf) assign ASIL to safety goals; ISO 26262-4 §6.4.2.2 requires fault handling time interval and state transitions to be specified per safety mechanism, and §6.4.6.4 requires coexistence/FFI evidence for mixed-ASIL elements. Public DCT HARA material reports clutch tie-up at ASIL-C with 300 ms process safety time for a front-driven vehicle, while automatic-transmission creep-monitoring work derives ASIL-D for excess creep torque. The catalogue `ASIL-D` label for `ECU-PT-TCM` is therefore retained as *(illustrative)* and `REQ-PT-TCM-PERF-003` requires OEM HARA reconciliation of the illustrative 100 ms FTTI against the 300 ms example.
2. **Mechatronic packaging is production reality.** [Production TCU descriptions](https://www.bosch-mobility.com/en/solutions/control-units/transmission-control-unit/) list iTCU (integrated), aTCU (attached) and stand-alone variants with AUTOSAR 4.0, CAN FD and ISO 26262 up to ASIL D, including a metal-cased iTCU-S rated to 145 deg C; [8-speed transmission documentation](https://www.zf.com/products/en/cars/stories/8hpgen4.html) describes the TCU and hydraulic control unit as one oil-immersed mechatronic assembly with pressure-control valves and input/output speed sensors. This confirms `G1` `EDGE-LOCAL` placement and the §1.2 ATF immersion envelope, while showing that `ECU-PT-PCM` merge requires transmission-sourced TCU hardware (web-evidence gap G-08).
3. **Standardised torque arbitration exists only at the interface level.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) defines fast/slow engine torque paths and arbitration objects such as `EngTqCrksftMaxFast`, `TrsmTqCluMaxFastReqforShiftIntv` and `EscTqCluPtMaxFast` but explicitly does not standardise the powertrain coordinator's internal arbitration. `REQ-PT-TCM-IF-003` therefore binds the interface semantics and leaves policy to OEM calibration.
4. **OBD ownership cannot be delegated to a zonal node.** [UN R154 [2026/1130] Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) §3.10.3 defines the emission control system as the electronic engine management controller plus emission-related components, §3.3.4(d) requires boost and intake manifold pressure monitoring, and §3.6.1 requires pending/confirmed fault codes and readiness status. [SAE J2012_202509](https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions) standardises `P0700` as "Transmission Control System (MIL Request)" — a pointer code. `ThermProt_SW` therefore relays a MIL request to the homologated `ECM`/`PCM` rather than asserting an independent OBD MI, addressing web-evidence gap G-03 for TCM. UN R180 Annex 5 EEEDWS vehicle-user warnings and inducement ([Supplement 1 ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf)) are likewise owned by `ECM`/`PCM`; `ECU-PT-TCM` reports transmission DTC and readiness evidence only.
5. **E2E and SecOC are optional, profile-selected mechanisms.** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) specifies Profile 4 (16-bit counter, 32-bit CRC, 32-bit Data ID, 16-bit length) and Profile 11 (4-bit counter, 8-bit CRC) with an E2E CRC distinct from the link CRC; [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) provides PDU MAC and freshness. Selection is a design decision per PDU, not a standard mandate (web-evidence G-13).
6. **UDS `0x27` and `0x29` are distinct services in the 2026 edition.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (published 2026-06, Edition 4) retains `0x27` SecurityAccess (§9.4, seed-and-key) and `0x29` Authentication (§9.6, APCE certificate exchange and ACR challenge-response); they are not interchangeable. `REQ-PT-TCM-SEC-003` therefore assigns `0x27` for routine seed-and-key protection and optional `0x29` for PKI-equipped workshop access.
7. **Contradictions and open calibration ledger.** The 153-ID catalogue allocates `ECU-PT-TCM` as `EDGE-LOCAL` / `AURIX TC3x` / `ASIL-D` / `EDGE`, consistent with `G1`, but does not allocate: (a) the homologated OBD/MIL ownership split with `ECU-PT-ECM`/`ECU-PT-PCM`; (b) variant exclusivity between `TCM` and `PCM` enforced at secure boot; (c) oil-immersed iTCU thermal/immersion qualification; (d) a dedicated independent tie-up monitor power supply during crank dip. Open calibration items requiring signed OEM/supplier data: shift hysteresis map, clutch fill pressure and adaptation gains vs ATF viscosity, tie-up pressure threshold and debounce, 100 ms vs 300 ms FTTI reconciliation, creep torque bound, solenoid current offsets, ATF derate/trip temperatures, OBD readiness maturity and `0x29` PKI profile selection — all *(illustrative)* before production `**Status**: Approved` sign-off.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-4:2018, Road vehicles — Functional safety — Part 4: Product development at the system level — https://files.infocentre.io/files/docs_clients/126_2008096319_4226752_docu_nt_doga_ISO_26262-4.pdf (accessed 2026-12-26)
3. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
4. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
5. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
6. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
7. AUTOSAR FO R24-11, Safety Requirements for Classic and Adaptive Platform — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-26)
8. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
9. UNECE, UN Regulation No. 154 [2026/1130], Annex C5 OBD — https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf (accessed 2026-12-26)
10. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
11. SAE 2022-01-7126, The Functional Safety Development of DCT Equipped P2 Hybrid System — https://doi.org/10.4271/2022-01-7126 (accessed 2026-12-26)
12. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
13. UNECE, UN R155 / UN R156 (cybersecurity and software updates) — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
14. Production TCU integration overview (iTCU/aTCU/stand-alone, AUTOSAR, ISO 26262 up to ASIL D) — https://www.bosch-mobility.com/en/solutions/control-units/transmission-control-unit/ (accessed 2026-12-26)
15. 8-speed automatic transmission fourth-generation mechatronic integration — https://www.zf.com/products/en/cars/stories/8hpgen4.html (accessed 2026-12-26)
16. Power Supply Platform and Functional Safety Concept Proposals for a Powertrain Transmission Electronic Control Unit, Electronics 2020, 9(10), 1580 — https://www.mdpi.com/2079-9292/9/10/1580 (accessed 2026-12-26)
17. Functional safety mechanism development of creep monitoring in automatic transmission — https://polen.itu.edu.tr/items/57ec8584-033e-4b5f-9f91-4fdaf0b791f2 (accessed 2026-12-26)
