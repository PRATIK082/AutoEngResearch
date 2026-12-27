# ECU-PT-BMS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-bms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-bms.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-BMS` is the ASIL-D master controller of the high-voltage (HV) rechargeable electrical energy storage system (RESS). It aggregates cell voltage and temperature measurements from `n` pack-mounted slave `ECU-PT-CMU` units over an isolated serial chain, estimates state of charge (SOC), state of health (SOH) and charge/discharge power limits, supervises insulation resistance and the high-voltage interlock loop (HVIL), commands main/precharge contactors through `ECU-PT-HV-JB`, and publishes E2E-protected power limits to `ECU-PT-VCU` and `ECU-PT-MCU`. Charging energy negotiation is gated through an ISO 15118-20 security boundary that never has direct write access to the contactor-drive safety path.

**Working concept in one paragraph.** After secure boot and signed variant binding, the master verifies daisy-chain integrity, cell plausibility, HVIL continuity and insulation resistance. On a driver `IG_ON` or charging-plug event it commands precharge in `ECU-PT-HV-JB`, checks DC-link convergence before main-contactor closure, and only then asserts `READY`. During drive and charge, periodic 10 ms *(illustrative)* tasks update SOC/SOH and instantaneous power limits; a 2 ms *(illustrative)* hard-interrupt safety path monitors HVIL, IMD and cell-limit violations and drives the contactors open plus active discharge if the FTTI expires. Thermal and balancing tasks derate power and request coolant flow from `ECU-PT-TMS`. Any loss of E2E freshness, authentication or supervision triggers the defined safe state: torque zero request to `ECU-PT-VCU`, contactors open, active discharge enabled, propulsion-unavailable flag emitted.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-BMS`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-BMS` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Triggered.** Cell overvoltage, isolation fault and HVIL open have direct HV and thermal-runaway consequence; hardware HVIL interrupt must not depend on bus scheduling | Retain on `EDGE-LOCAL` safety MCU with independent supply, external watchdog, hardware contactor-disable path and dedicated HVIL/IMD inputs |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for master core; applies to coolant pump/valve actuators delegated to `ZCU` / `ECU-PT-TMS` | No migration of master to zone controller |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for energy/thermal policy only | `HPC-CENTRAL` may advise charge/thermal targets; BMS retains final ASIL-D limiting authority and local fallback |
| `G4` | Shared / split logic with supervisor | **Triggered** for charging gateway: `EVCC` / ISO 15118-20 TLS terminates outside the safety island | `EDGE` master plus `SHARED` supervision by `ECU-PT-HV-JB` and independent IMD/pyrofuse hardware; no Ethernet in the contactor safety loop |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered** for coulomb-counting + Kalman SOC estimator and AFE driver certified on fixed CP toolchain | Keep estimator and AFE drivers on stable AUTOSAR CP R24-11 `EDGE-LOCAL` platform; isolate `TLS` stack in a separate non-ASIL partition |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, pack-mounted master board with isolated LV/HV barrier | Baseline catalogue; directly connected to `ECU-PT-CMU` chain and `ECU-PT-HV-JB` |
| SoC class | `AURIX / S32K3` 32-bit lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Lockstep core + external watchdog for ASIL-D; HSM for secure boot, SecOC and certificate/key storage |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD (PT-CAN) with E2E and SecOC, UDS on DoCAN/DoIP, ISO 15118-20 gate behind isolated EVCC | CP R24-11 E2E Transformer / E2E Library, SecOC, WdgM, Dem, DCM, FiM per [AUTOSAR_CP_SWS_E2ELibrary.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26 |
| Power / thermal envelope | 12 V nominal LV supply, 9–16 V functional range *(illustrative)*; 3–8 W typical / 12 W peak *(assumption)*; operating -40..+85 deg C board, cell sensing -30..+65 deg C *(illustrative)* | Must survive cold-crank dip on `PWR-LV-CRITICAL` per `REQ-PT-ENV-005`; hold-up capacitance *(assumption)*; HV-LV galvanic isolation per `REQ-PT-ENV-006` and UN R100 |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 60 percent CPU load at 10 ms cycle *(assumption)*; 10–30 percent headroom for OTA A/B slots *(assumption)* | Static allocation only; no dynamic memory in ASIL-D partition |
| Safety target | ASIL-D for cell-limit, isolation, HVIL and contactor functions *(illustrative pending OEM HARA)*; QM/ASIL-B for balancing and TLS gateway *(illustrative)* | ISO 26262-9 ASIL decomposition and FFI applied; ISO/TR 9968:2023 RESS context |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-BMS` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Single pack, 96–144 cells in series *(illustrative)*, 1–2 `ECU-PT-CMU` slaves, unidirectional DC charge only | All 3 safety SWCs active; `ChargeGate_Iso15118_SW` limited to unidirectional ISO 15118-20 DC and optional AC gate; passive balancing only |
| `VAR-PSUV-001` (Premium SUV) | Dual-pack or high-energy pack, 3–6 `ECU-PT-CMU` slaves *(illustrative)*, bidirectional V2G and 800 V class HV bus *(illustrative)* | All 4 SWCs active; bidirectional charge/discharge limits; active balancing; redundant Ethernet/TSN backbone and DoIP diagnostics; MACsec outside BMS safety island |
| `VAR-CVAN-001` (Commercial van) | Fleet duty cycle, high cycle count, depot charging, optional 24 V LV bus *(illustrative)* | SOH and SOH-based warranty counter emphasis; extended thermal derate table; simplified charging gate; UN R180 durability evidence logging |

**Trace:** `REQ-PT-CFG-001`, `REQ-PT-CFG-006`, `REQ-PT-ENV-005`, `REQ-PT-ENV-006`, `UC-PT-02`, `UC-PT-06`, `UC-PT-07`, `UC-PT-08`, `UC-PT-11`, `UC-PT-12`, `UC-PT-13`.

---
