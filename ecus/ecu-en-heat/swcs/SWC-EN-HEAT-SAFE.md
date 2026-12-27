# SWC-EN-HEAT-SAFE

**Parent ECU:** `ECU-EN-HEAT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-heat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-heat.md).

### 5.4 SWC-3: `SWC-EN-HEAT-SAFE` — Pressure, Leak, Isolation, Diagnostics and OTA

**Responsibility:** Independent G1/G4 safety supervisor for the `ECU-EN-HEAT` compressor inverter and refrigerant loop. Monitors discharge pressure, evaporator temperature, refrigerant leak/flammable-gas alarm, HV isolation and HVIL, dual-inverted gate-enable storage, E2E/SecOC, Dem/UDS `0x29` Authentication and A/B OTA rollback. Implements `REQ-HEAT-SAF-001..003`, `REQ-HEAT-PER-001`, `REQ-HEAT-SEC-001..002`, `REQ-HEAT-DIA-001..002`, `REQ-HEAT-CFG-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph SENS["Independent Safety Sensors"]
        PRS["Discharge Pressure Switch And Sensor"]
        LEAK["Refrigerant Leak And Gas Sensor"]
        HVIL["HVIL And Isolation Measurement"]
        CMP("Comparator Hardware Trip")
    end
    subgraph SWC["SWC-EN-HEAT-SAFE"]
        FILT["Debounce And Plausibility"]
        R100["ISO 6469-3 UN R100 Evaluator"]
        LEAKE["Leak And Overpressure Evaluator"]
        INH["Dual Inverted Inhibit Latch"]
        E2E["E2E And SecOC Monitor"]
        DEM["Dem And UDS 0x29 Boundary"]
        CFG["Config CRC And OTA Staging"]
    end
    PRS --> FILT
    LEAK --> LEAKE
    HVIL --> R100
    FILT --> LEAKE
    R100 --> INH
    LEAKE --> INH
    E2E --> INH
    INH -->|"hardwired inverter inhibit and shutdown"| CP["SWC-EN-HEAT-COMP And ECU-SY-SAFE"]
    CMP -->|"independent comparator inhibit"| CP
    INH --> DEM
    CFG --> INH
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Continuous compressor and refrigerant supervision"] --> B{"HVIL closed and isolation above ISO 6469-3 UN R100 limit?"}
    B -->|"no"| Z["FAIL_SAFE Comparator inverter inhibit and hardwired shutdown"]
    B -->|"yes"| C{"Discharge pressure and inverter temp below cut off?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Refrigerant leak and coolant flow plausible?"}
    D -->|"no"| Z
    D -->|"yes"| E{"E2E SecOC and dual inverted enable consistent?"}
    E -->|"no"| Z
    E -->|"yes"| F{"Config CRC and version valid?"}
    F -->|"no"| Y["Inhibit inverter and default safe cooling"]
    F -->|"yes"| G["Release bounded compressor gate enable"]
    Y --> Z
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SENS as "Pressure Leak And Isolation Sensors"
    participant SAF as "SWC-EN-HEAT-SAFE"
    participant CP as "SWC-EN-HEAT-COMP"
    participant SYSAFE as "ECU-SY-SAFE"
    participant DIA as "Dem"
    SENS->>SAF: "discharge_p leak_flag isolation_r E2E"
    SAF->>SAF: "Dual inverted enable consistency check"
    SAF->>CP: "gate_enable true"
    Note over SENS,SAF: "Fault injection: discharge pressure above cut off"
    SENS->>SAF: "discharge_p above cut off and comparator trip"
    SAF->>CP: "Hardware independent inverter gate off"
    SAF->>SYSAFE: "Hardwired HV shutdown request if isolation fault"
    SAF->>DIA: "Latch U3011 with freeze frame"
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "MONITORING Active" as MON
    state "FAULT_PENDING Debounce" as PEN
    state "INHIBITED Gate Off" as INH
    state "SERVICE UDS Session" as DIAG
    [*] --> MON
    MON --> PEN : "Pressure leak isolation or E2E anomaly"
    PEN --> MON : "Anomaly clears before debounce"
    PEN --> INH : "Debounce expired or immediate hardware trip"
    INH --> DIAG : "Compressor stopped and UDS 0x29 unlocked"
    DIAG --> MON : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `discharge_p`, `evap_temp`, `leak_flag`, `isolation_r`, `hvil_state`, `coolant_flow` | bar / degC / bool / ohm/V / bool / L/min | Dual-sense + comparator + E2E | Refrigerant/HV sensors, `ECU-EN-COOLP`, `ECU-PT-HV-JB` |
| Input | `uds_request`, `config_item`, `ota_image` | UDS PDU / CRC struct / signed blob | `0x29` Authentication + HSM signature | Tester / `ECU-SY-BOOT` |
| Output | `gate_enable`, `inhibit_discrete`, `shutdown_req_discrete` | bool / discrete / discrete | Dual-inverted storage + comparator | `SWC-EN-HEAT-COMP`, `ECU-SY-SAFE` |
| Output | `heat_fault_event`, `security_event` | uint16 enum + freeze frame | Dem event, no secrets | Dem / `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ProtectionRunnable` | 2 ms *(illustrative)*, highest priority | <= 200 us *(illustrative)* | Independent from MODE/COMP tasks |
| `DemReportRunnable` | 100 ms *(illustrative)*, P3 | <= 150 us *(illustrative)* | Fixed-size freeze-frame buffer |

| Calibration item | Value | Status |
|---|---|---|
| `C_FTTI_COMP_MS` | < 20 *(illustrative)* | `REQ-HEAT-PER-001`, pending OEM HARA |
| `C_ISO_MIN_DC_OHM_PER_V` / `C_ISO_MIN_AC_OHM_PER_V` | 100 / 500 | Normative: [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26 |
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Discharge overpressure | Pressure sensor + independent switch/comparator | Comparator inverter inhibit, EXV safe | `U3011` Discharge overpressure *(illustrative)*; `0x19`, DID `0xF2A4` *(illustrative)* |
| Refrigerant leak / flammable-gas alarm | Leak sensor + charge-model plausibility | Compressor stop, EXV close, occupant warning | `U3012` Refrigerant leak *(illustrative)* |
| Isolation below ISO 6469-3 / UN R100 | Isolation measurement circuit | Hard-wired HV shutdown via `ECU-SY-SAFE` | `U3013` HV isolation fault *(illustrative)* |
| Dual-inverted enable mismatch | Independent storage readback | Permanent inhibit until service reset | `U3014` Safety enable mismatch *(illustrative)*; `0x31` inhibit self-test |
| Config CRC / OTA signature failure | CRC32 + monotonic version + HSM | Inhibit inverter, rollback A/B slot | `U4011` / `U2101` *(illustrative)*; `0x2E`, `0x19` |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: fail-closed compressor inverter enable */
#include <stdint.h>
#include <stdbool.h>

#define HEAT_ISO_MIN_DC_OHM_PER_V 100U /* normative floor per ISO 6469-3 / UN R100 */

typedef struct {
    uint16_t isolation_ohm_per_v;
    uint16_t discharge_p_bar;
    uint16_t discharge_cutoff_bar;
    bool     hvil_closed;
    bool     leak_clear;
    bool     coolant_flow_ok;
    bool     e2e_valid;
} HeatSafetyInputsType;

/* Returns true only when every independent thermal and HV predicate is satisfied. */
bool Heat_AllowCompressorGate(const HeatSafetyInputsType *in)
{
    bool allow = false;

    if (in != NULL) {
        allow = in->hvil_closed && in->leak_clear && in->coolant_flow_ok &&
                in->e2e_valid &&
                (in->isolation_ohm_per_v >= HEAT_ISO_MIN_DC_OHM_PER_V) &&
                (in->discharge_p_bar < in->discharge_cutoff_bar);
    }
    return allow; /* fail-closed on NULL or any violated safety predicate */
}
```

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex DTC/DID/RID codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from ISO 14229-1:2026; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31` follow the D6 diagnostic baseline (`REQ-EN-DIA-001..002`). `0x27` is legacy SecurityAccess and `0x29` is Authentication.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `MODE` | G3 `ECU-EN-TSUP` supervision lost | Local safe cooling fallback | `0x19`, DID `0xF2A1` |
| `U1012` | `MODE` | Thermal mode priority conflict | Default safe cooling + driver notice | `0x19` |
| `U1013` | `MODE` | EXV or superheat plausibility fault | Clamp EXV, request SAFE check | `0x19`, `0x22` DID `0xF2A2` |
| `U2011` | `COMP` | Compressor phase-current plausibility | Gate off + SAFE request | `0x19`, DID `0xF2A3` |
| `U2012` | `COMP` | Inverter DC-link overvoltage | Hardware gate inhibit | `0x19` with freeze frame |
| `U2013` | `COMP` | Comparator overcurrent / desat trip | Latch-off until service reset | `0x31` inverter self-test |
| `U2014` | `COMP` | Compressor sync lost or locked rotor | Gate off + pressure equalisation | `0x19` |
| `U3011` | `SAFE` | Discharge overpressure | Comparator inverter inhibit | `0x19`, DID `0xF2A4` |
| `U3012` | `SAFE` | Refrigerant leak / flammable-gas alarm | Compressor stop, EXV close, warning | `0x19` |
| `U3013` | `SAFE` | HV isolation below ISO 6469-3 / UN R100 | Hard-wired HV shutdown | `0x19` |
| `U3014` | `SAFE` | Dual-inverted enable mismatch | Permanent inhibit until reset | `0x31` inhibit self-test |
| `U4011` | `SAFE` | Variant coding / refrigerant map CRC invalid | Inverter inhibited | `0x2E`, `0x22` |
| `U2101` | `SAFE` | OTA boot / signature verification failure | Rollback previous verified slot | `0x19` (`REQ-EN-SEC-004`) |

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| Compressor inverter ownership `ECU-EN-HEAT` on `ZCU-FR` vs `ECU-EN-TSUP` arbitration | [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) lines 17, 35, 223 allocate `ECU-EN-HEAT` + compressor inverter drive to `ZCU-FR` and `ECU-EN-TSUP` to `HPC-CENTRAL`; published ITMS work describes electric compressor, EXVs, chiller and water-cooled condenser coupled through multi-port valves ([R290 ITMS](https://www.mdpi.com/1996-1073/17/22/5729), [SAE EVTMS](https://legacy.sae.org/publications/technical-papers/content/2020-28-0002), accessed 2026-12-26). | Explicitly assigned: `ECU-EN-HEAT` owns the compressor inverter hardware and gate drive on `ZCU-FR`; `ECU-EN-TSUP` issues bounded mode/derate ceilings only, with local `G3`-loss fallback in `SWC-EN-HEAT-MODE`. |
| Thermal priority (battery > HV electronics > cabin > solar) and 65 °C derate *(assumption)* | [D6 web evidence §2.6 and §5 G-D6-07](../web-evidence/06-energy-charging-thermal.md) (accessed 2026-12-26): ITMS priorities are mode-dependent; battery heating may outrank cabin heating in cold soak; [CO2 heat-pump study](https://www.sciencedirect.com/science/article/pii/S0196890424002401) reports up to 10 % COP improvement via coordinated EXV/compressor control; [R290 BTMS flow study](https://www.sciencedirect.com/science/article/pii/S0017931024009955) compares 1.5 / 2.5 / 3.5 L/min (study-specific). | `C_THERMAL_PRIORITY` and all derate/cut-off temperatures are *(assumption)* / *(illustrative)* pending refrigerant choice, pump curve, multi-port valve topology and OEM thermal maps; `UC-HEAT-003` and `UC-HEAT-004` require transparent driver notification and local fallback. |
| Refrigerant choice and safety | [SAE R290 HP module](https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031) (≈190 g, ≈11 kW cooling / ≈16 kW heating) and [R290 ITMS with 14-way valve](https://www.mdpi.com/1996-1073/17/22/5729) (accessed 2026-12-26) show R290 high efficiency with low charge but cabin flame-propagation considerations. | Refrigerant type, charge limit, leak/flammable-gas sensor architecture and pressure-vessel qualification are programme decisions; `REQ-HEAT-SAF-001` and `SWC-EN-HEAT-SAFE` require independent leak/pressure trip regardless of refrigerant. |
| HV compressor inverter isolation and EMC | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) fix >= 100 ohm/V DC and >= 500 ohm/V AC isolation; [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) UN R10 07 series (accessed 2026-12-26). | `C_ISO_MIN_DC_OHM_PER_V` / `C_ISO_MIN_AC_OHM_PER_V` are sourced regulatory floors; OEM trip margin, inverter gate-off FTTI and UN R10 testing with HV compressor active remain open. |

**Open calibration ledger:** (1) Refrigerant selection, charge mass, leak/flammable-gas sensor and pressure cut-off thresholds; (2) compressor inverter rating, motor control bandwidth and comparator trip thresholds; (3) EXV and multi-port valve maps per refrigerant and ambient window; (4) thermal priority order and derate curves versus `ECU-EN-COOLP` pump curves and `ECU-EN-BTHERM` cell chemistry; (5) G3-loss local fallback mode and driver derate notification; (6) concrete DTC/DID/RID allocation to OEM diagnostic specification.

---

## References

- MDPI Energies 17(22):5729 — Performance and efficiency evaluation of a secondary-loop integrated thermal management system with a multi-port valve (R290, 14-way valve): https://www.mdpi.com/1996-1073/17/22/5729 (accessed 2026-12-26)
- MDPI Energies 18(4):802 — Experimental study on R290 performance of an integrated thermal management system (EXV opening and compressor speed): https://www.mdpi.com/1996-1073/18/4/802 (accessed 2026-12-26)
- SAE 2024-37-0031 — R290 HP-Module for Electric Vehicles (≈190 g, ≈11 kW cooling / ≈16 kW heating): https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031 (accessed 2026-12-26)
- SAE 2020-28-0002 — Universal Electric Vehicle Thermal Management System (shared electric compressor, chiller, coolant-cooled condenser): https://legacy.sae.org/publications/technical-papers/content/2020-28-0002 (accessed 2026-12-26)
- SAE 2020-28-0038 — Refrigerant Valves in AC- and Heat Pump Systems for Electric Vehicles: https://legacy.sae.org/publications/technical-papers/content/2020-28-0038 (accessed 2026-12-26)
- ScienceDirect — CO2 heat-pump thermal management study (coordinated EXV/compressor control): https://www.sciencedirect.com/science/article/pii/S0196890424002401 (accessed 2026-12-26)
- ScienceDirect — R290 plate heat exchanger / BTMS flow study (1.5 / 2.5 / 3.5 L/min): https://www.sciencedirect.com/science/article/pii/S0017931024009955 (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrical safety (100 ohm/V DC, 500 ohm/V AC, de-energization): https://www.iso.org/standard/81746.html ; UN Regulation No. 100 Rev.3: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- ISO 26262-3:2018 (HARA and scope), ISO 26262-4:2018 (TSR), ISO 26262-5:2018 (hardware): https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 16750-2:2023 — Electrical loads; ISO 16750-4 — Climatic loads: https://www.iso.org/standard/76119.html ; https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
