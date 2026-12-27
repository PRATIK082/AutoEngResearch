# ECU-AD-ADS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ads.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ads.md).

## 1. ECU Working Concept, Placement Gates, Host and Envelope

`ECU-AD-ADS` is the forward-looking conditional/highly automated driving HPC function on `HPC-ADAS`. It supervises dual-diverse perception/planning pipelines, evaluates ODD validity using the ISO 34503:2023 taxonomy and ISO 21448:2022 SOTIF trigger conditions, coordinates transition demand and driver-availability inputs, and escalates to a minimal risk manoeuvre (MRM) executed through `ECU-AD-CTRL` on the independent `SAFETY-ISLAND`. It **does not own final brake/steer/torque authority**. Three software components implement this dossier: `SWC-ADS-DIVERSITY-MON` (Dual-Channel Diversity Monitor), `SWC-ADS-ODD-SUPERVISOR` (ODD, SOTIF & Transition-Demand Supervisor) and `SWC-ADS-MRM-EDR` (MRM Coordination & EDR Hook).

| Attribute | Derivation | Basis |
|---|---|---|
| Canonical name | Automated Driving HPC (L3/L4 fail-operational) | `ECU-AD-ADS`, `DERIVED`, catalogue line 95 |
| Host | `HPC-ADAS` (dual-compute partitions) with independent `SAFETY-ISLAND` supervisor | Catalogue line 95; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §2, §9 |
| SoC class | Dual diverse ADAS SoC class (primary high-performance inference + diverse secondary compute) plus lockstep safety MCU on separate power/clock island *(illustrative generic class)* | Catalogue line 95; ISO 26262-5:2018 hardware safety mechanisms |
| Stack | AUTOSAR AP R24-11 (`ara::com` DDS/SOME/IP + SD, `ara::adi::sensoritf`), AUTOSAR CP on safety island, IEEE 802.1AS gPTP, 802.1Qbv/Qci, 802.1CB FRER, MACsec, CAN FD E2E Profile 5, DoIP + UDS/SOVD | Catalogue line 95; AUTOSAR AP R24-11; [protocol and stack matrix](../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md) |
| Safety target | SIL-3 / ASIL-D *(illustrative pending OEM HARA and homologation)* for ODD/MRM supervision; ASIL-D decomposition with `ECU-AD-CTRL` and `ECU-AD-CA` per ISO 26262-9:2018 clause 5.4.9 / Figure 2 | Catalogue line 95; ISO 26262-3:2018; ISO 26262-9:2018; ISO 21448:2022; UN R157 Rev.1 |
| Placement | `HPC` primary with `SHARED` independent island supervisor; governing gates **G3 + G4 + G1** | Gates G1–G5 in `sdv-architecture-overview.md` |
| Power / thermal | Dual independent KL30 domain feeds plus separate island KL30 branch with *(assumption)* 10 s hold-up; *(assumption)* 250 W peak / 45 W cruise for `HPC-ADAS` board, island 8 W peak / 3 W cruise; thermal derate sheds QM/diverse inference first, never the island MRM path | ISO 16750-1:2023; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3, §5 |
| Memory / compute | *(assumption)* 32–64 GB ECC LPDDR5, UFS A/B signed model slots, hypervisor time-space partitioning with resource-group budgets; dual-diverse models must be independently trained/validated | *(assumption)* platform sizing; SEooC assumptions and FFI measured on target |
| Timing envelope | Sensor-to-motion-request FTTI *(illustrative)* 100–150 ms, ASIL-D island sub-chain <20 ms *(illustrative)*; primary/diverse arbitration cycle 20 ms *(assumption)*, ODD supervisor 10 ms *(assumption)*; MRM earliest 10 s after transition-demand start *(sourced: UN R157 00-series text, subject to 01-series replacement clause)*; MRM deceleration aim <=4.0 m/s^2 *(sourced: UN R157 Rev.1)* | [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3; UN R157 Rev.1 |

### 1.1 Placement Gate Evaluation (G1–G5)

| Gate | Question | Decision for `ECU-AD-ADS` | Consequence |
|---|---|---|---|
| **G1** | ASIL-D / FTTI <20 ms / fail-safe actuator loop? | **Yes for MRM fallback and emergency supervision** | `ECU-AD-CTRL` and `ECU-AD-CA` on `SAFETY-ISLAND` own independent evaluation, E2E Profile 5 CAN FD encoding and MRM fallback with separate power, clock and transceiver |
| **G2** | Regional I/O, local bus, high channel count, local power switching? | **No** for `ECU-AD-ADS`; yes for sensor rim | `ZCU-FL/FR/RL/RR` terminate GMSL2/FPD-Link, USS and corner radar and attach hardware capture timestamps |
| **G3** | Cross-zone fusion, optimisation, ADAS planning, OTA/global state? | **Yes — primary gate** | Dual-diverse inference, ODD supervision, transition demand and MRM coordination run as isolated vECU partitions on `HPC-ADAS` |
| **G4** | Safety redundancy or OEM variant portability required? | **Yes — defining gate for forward-looking L3/L4** | `SHARED` split: diverse primary/secondary HPC channels plus independent island supervisor; exact ASIL decomposition tuple pending OEM HARA |
| **G5** | Certified supplier black-box algorithm retained? | **Yes at sensor and model SEooC boundaries** | Sensor front-ends and any supplier model stay behind documented assumptions of use; integration occurs at ISO 23150 logical interfaces |

### 1.2 Variant Applicability

| Variant | `ECU-AD-ADS` content | Homologation / gate implication |
|---|---|---|
| `VAR-CEV-001` *(assumption: base electric vehicle)* | ADS inactive; L2+ fail-silent ADAS only via `ECU-AD-DC` / `ECU-AD-SF` / `ECU-AD-PLN` | G3 + G1; no dual-compute failover claim |
| `VAR-PSUV-001` *(assumption: premium sport utility)* | Optional L3 ALKS inside motorway/geofenced ODD; dual-diverse inference and DMS readiness gate | G3 + G4 + G1; UN R157 Rev.1 / UN R155 / UN R156 compliance prerequisites; ODD limits per market |
| `VAR-CVAN-001` *(assumption: commercial van)* | L3 disabled; L2+ fail-silent only with load-aware calibration | G3 + G1; UN R151/R152-oriented envelopes remain with D2/D3 non-ADS paths |

### 1.3 Failure-Operational vs Fail-Silent Boundary

- **Production L2+ fail-silent:** a single compute, sensor or timebase fault cancels automation and silently hands control back to the driver via HMI/takeover request; final actuation remains with D2/D1. `ECU-AD-ADS` is not required for L2+ operation.
- **Forward-looking L3/L4 fail-operational:** dual-diverse channels plus the independent island must sustain control long enough to execute MRM to standstill after a single channel failure (UN R157 Rev.1 severe-failure path). This is an **architectural intent**, not a demonstrated production capability; it requires DFA, FFI, independent power/clock/CAN FD and OEM homologation evidence.
- **AEBS/ADS interlock:** UN R152 Supplement 6 to the 02 series (adopted June 2026, entry into force pending) paras 5.4.4.1–5.4.4.3 require AEBS deactivation upon ADS activation, no AEBS activation while ADS is active, and automatic reactivation upon ADS deactivation. `SWC-ADS-ODD-SUPERVISOR` therefore emits an explicit `AdsActiveInterlock` state to `ECU-AD-CA` / `ECU-AD-DC`.

---
