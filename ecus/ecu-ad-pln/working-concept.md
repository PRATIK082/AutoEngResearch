# ECU-AD-PLN Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pln.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pln.md).

## 1. ECU Working Concept, Placement Gates, Host and Envelope

`ECU-AD-PLN` is the motion-planning and behaviour vECU on `HPC-ADAS`. It consumes `ECU-AD-SF` world models, `ECU-AD-MAP` pose/HD-map attributes, `ECU-AD-TSR` speed signs and ODD constraints, selects a manoeuvre, optimises a dynamically feasible trajectory within a bounded cost and horizon, checks the resulting request against actuator and comfort envelopes, and forwards an E2E-protected request to `ECU-AD-CTRL` on the `SAFETY-ISLAND`. Three software components implement this dossier: `SWC-PLN-BEHAVIOUR` (Manoeuvre & Behaviour Arbiter), `SWC-PLN-TRAJ-OPT` (Bounded Trajectory Optimiser) and `SWC-PLN-ENVELOPE-TX` (Envelope Guard & Request TX).

| Attribute | Derivation | Basis |
|---|---|---|
| Canonical name | Motion Planning / Behaviour vECU | `ECU-AD-PLN`, `DERIVED`, catalogue line 97 |
| Host | `HPC-ADAS` (ADAS SoC partition); independent request firewall and MRM fallback on `SAFETY-ISLAND` | Catalogue line 97; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §2, §9 |
| SoC class | ADAS SoC partition with CPU/NPU acceleration and lockstep safety MCU on separate island *(illustrative generic class)* | Catalogue line 97; ISO 26262-5:2018 hardware safety mechanisms |
| Stack | AUTOSAR AP R24-11 `ara::com` DDS/SOME/IP + SD, `ara::adi::sensoritf` downstream consumer, IEEE 802.1AS gPTP, 802.1Qbv/Qci, 802.1CB FRER, MACsec, CAN FD E2E Profile 5 via island, DoIP + UDS/SOVD | Catalogue line 97; AUTOSAR AP R24-11; [protocol and stack matrix](../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md) |
| Safety target | ASIL-D *(illustrative pending OEM HARA)* for behaviour/trajectory/envelope safety; ASIL-D decomposition with `ECU-AD-CA`/`ECU-AD-CTRL` per ISO 26262-9:2018 clause 5.4.9 / Figure 2 | Catalogue line 97; ISO 26262-3:2018; ISO 26262-9:2018; ISO 21448:2022 |
| Placement | `HPC` primary with `SHARED` island request firewall; governing gates **G3 + G4** | Gates G1–G5 in `sdv-architecture-overview.md` |
| Power / thermal | KL30 `HPC-ADAS` domain feed; *(assumption)* 12–45 W nominal and 65 W peak for the fusion/planning SoC board; QM/NPU thermal derate above 95 °C junction while preserving ASIL-D envelope guard and island MRM path | ISO 16750-1:2023; exact numbers are engineering assumptions, not supplier data |
| Memory / compute | *(assumption)* 16–32 GB ECC LPDDR5, UFS A/B signed planner parameter/model slots; *(assumption)* 30–50 % compute headroom for fallback trajectory library and deadline guard | *(assumption)* platform sizing; FFI budgets measured on target |
| Timing envelope | *(assumption)* 20 ms world-model/planning cycle, deadline miss >50 ms → degraded planning, 10 ms motion-request TX with 30 ms timeout and 3-cycle debounce; sensor-to-motion-request FTTI *(illustrative)* 100–150 ms, ASIL-D island sub-chain <20 ms *(illustrative)*; MRM deceleration aim <=4.0 m/s^2 *(sourced: UN R157 Rev.1)* | [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3; UN R157 Rev.1 |

### 1.1 Placement Gate Evaluation (G1–G5)

| Gate | Question | Decision for `ECU-AD-PLN` | Consequence |
|---|---|---|---|
| **G1** | ASIL-D / FTTI <20 ms / fail-safe actuator loop? | **No for `ECU-AD-PLN` itself**; yes for downstream firewall | Planning emits requests only; `ECU-AD-CTRL` and `ECU-AD-CA` on `SAFETY-ISLAND` own the hard real-time envelope firewall, dual-channel comparison, E2E encoding and MRM fallback |
| **G2** | Regional I/O, local bus, high channel count, local power switching? | **No** for planning; yes for sensor rim | `ZCU-FL/FR/RL/RR` terminate sensors and attach hardware capture timestamps |
| **G3** | Cross-zone fusion, optimisation, ADAS planning, OTA/global state? | **Yes — primary gate** | Behaviour selection, trajectory optimisation and ODD-constrained cost evaluation run as isolated vECU partitions on `HPC-ADAS` |
| **G4** | Safety redundancy or OEM variant portability required? | **Yes** | `SHARED` split: ASIL-D planning partition plus independent island request firewall and MRM fallback; vECU portability across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` |
| **G5** | Certified supplier black-box algorithm retained? | **Possible at optimiser/model SEooC boundary** | Any supplier planning model stays behind documented assumptions of use (ISO 26262-8:2018) with an independent envelope guard outside the black box |

### 1.2 Variant Applicability

| Variant | `ECU-AD-PLN` content | Gate / calibration implication |
|---|---|---|
| `VAR-CEV-001` *(assumption: base electric vehicle)* | ACC/LKA/BSM-adjacent comfort planning and AEB-adjacent emergency trajectory selection; L2+ fail-silent | G3 + G4; no L3/L4 fail-operational claim; driver override always wins |
| `VAR-PSUV-001` *(assumption: premium sport utility)* | Highway assist and optional L3 ALKS trajectory planning inside motorway ODD with MRM handover to island | G3 + G4 + G1 for L3; UN R157 Rev.1 ODD and <=4.0 m/s^2 MRM aim with OEM homologation |
| `VAR-CVAN-001` *(assumption: commercial van)* | Load-aware stopping-distance and wider-envelope trajectory planning; L3 disabled | G3 + G1; UN R151/R152-oriented calibration remains with sensing and braking paths |

### 1.3 Relation to `ECU-AD-DC`, `ECU-AD-SF` and the Safety Island

- `ECU-AD-SF` supplies the `WorldModel` and degradation mask; `ECU-AD-MAP` supplies pose and HD-map lane/speed attributes; `ECU-AD-TSR` reconciles speed signs against map; `ECU-AD-DC` arbitrates mode and ODD validity.
- `ECU-AD-PLN` publishes `Trajectory` DDS and bounded motion requests to `ECU-AD-CTRL` on `SAFETY-ISLAND`. The island checks requests against an independent actuator envelope, driver override and diverse safety-object plausibility before encoding E2E Profile 5 CAN FD to D2/D1.
- On hypervisor, DDR, gPTP or power fault in `ECU-AD-PLN`, the safety island retains independent power, clock and CAN FD and transitions to MRM / SAFE_STOP independently (ISO 26262-4:2018 technical safety concept; ISO 26262-6:2018 FFI).

---
