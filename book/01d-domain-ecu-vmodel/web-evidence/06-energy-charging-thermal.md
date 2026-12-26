# D6 Energy, Charging & Thermal — Web-Researched Reality Cross-Check

**Layer:** `01d` web-evidence · **Domain:** D6 Energy, Charging & Thermal (16 canonical IDs `ECU-EN-*`)  
**Date / access date:** 2026-12-26 · **Branch:** `research/domain-ecu-vmodel-deep-research`  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Baselines (read-only):** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [06-energy-charging-thermal.md](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) · [book/01d-domain-ecu-vmodel/README.md](../README.md)  
**Method:** primary standards pages and public OEM/Tier-1 technical documentation checked via 14 web searches; long HTML documents and institutional index sources were stored and queried with `ctx_index` / `ctx_search` (for example the ISO 15118-20 resource page and the UN R100 / IEA V2G texts). All claims carry a real URL with `accessed 2026-12-26`; unsourced engineering values are explicitly marked *(illustrative)* or *(assumption)*.

---

## 1. Scope and canonical baseline

The 16 canonical IDs checked here are `ECU-EN-OBC`, `ECU-EN-DCDC`, `ECU-EN-REGEN`, `ECU-EN-WPT`, `ECU-EN-SOLAR`, `ECU-EN-CCM`, `ECU-EN-HEAT`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM`, `ECU-EN-PWR`, `ECU-EN-V2L`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-EN-COOLP`, `ECU-EN-ISO15118` and `ECU-EN-TSUP`, as allocated in the master catalogue and the D6 architecture page. The catalogue's default placement (`EDGE-LOCAL` for hard real-time HV control, `ZCU-*` for regional sensing/actuation, `HPC-CENTRAL` for ISO 15118 / power-mode / thermal supervision) is tested below against production evidence rather than assumed correct.

Neutrality guardrail: this report cites only public standards bodies, public research institutions and neutral public product documentation; local-only toolchain paths are referenced in plain code (`spec-kit-v-model`, `SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`) and never linked.

---

## 2. Production-reality evidence

### 2.1 OBC (`ECU-EN-OBC`) — two-stage isolated conversion is the production norm

Production onboard chargers combine an active power-factor-correction (PFC) AC front end with a galvanically isolated HV-HV DC-DC stage; public power-semiconductor application documentation states passenger-car 11 kW is mainstream with 22 kW as a trend, commercial-vehicle designs up to 44 kW, 400 V and 800 V battery classes, and bidirectional capability for V2L/V2H/V2G ([OBC application overview](https://www.infineon.com/applications/automotive/electric-drivetrain/onboard-charging-obc), accessed 2026-12-26; [OBC power-stage portfolio](https://www.onsemi.com/solutions/automotive/electric-and-hybrid-powertrain/on-board-charger-obc), accessed 2026-12-26). A public 22 kW bidirectional CLLC reference design reports 98.5% peak DC-DC efficiency in both charge and discharge, 8 kW/L power density, 480–800 V DC nominal output (200–800 V DC capable) and 6.6 kW discharge mode ([22 kW CLLC reference design](https://www.wolfspeed.com/products/power/reference-designs/crd-22dd12n), accessed 2026-12-26), while a 22 kW three-phase bi-directional OBC system summary reports >96% overall peak efficiency ([SiC bidirectional OBC design note](http://www.wolfspeed.com/knowledge-center/article/designing-with-silicon-carbide-in-bidirectional-on-board-chargers), accessed 2026-12-26). **Reality read:** D6's "MCU + SiC PFC and full-bridge stage, liquid-cooled, 3.7–11 kW" *(illustrative)* is conservative but topologically correct; the catalogue omits the required reinforced HV-HV galvanic isolation and bidirectional CLLC/DAB topology for V2L/V2G.

### 2.2 HV-to-LV DC-DC (`ECU-EN-DCDC`) and 12 V bus regulation

The LV rail is not an auxiliary afterthought: 12 V supply tolerance is standardized in ISO 16750-2 with 12 V system code A covering 6–16 V DC and a long-term 18 V / 60 min overvoltage test ([ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf), accessed 2026-12-26). Public zonal power-distribution literature treats the HV-to-LV converter as the primary 12 V source whose failure forces staged load shedding while the 12 V battery preserves the critical rail ([smart power distribution whitepaper](https://www.ti.com/lit/wp/slyy246/slyy246.pdf), accessed 2026-12-26). **Reality read:** assigning `ECU-EN-DCDC` to `EDGE-LOCAL` with an independent critical rail is consistent with production practice; the catalogue's "up to 3 kW 12 V output" remains *(illustrative)* and must be calibrated to peak defrost, eFuse and HV contactor inrush loads.

### 2.3 HV junction box, contactors, HVIL, precharge and isolation (`ECU-EN-CCM`, `ECU-PT-HV-JB`, `ECU-PT-BMS`)

Normative electrical safety is anchored in ISO 6469-3:2021: for voltage class B2 circuits the isolation resistance divided by maximum working voltage shall be at least **100 Ω/V for DC** and **500 Ω/V for AC**; connected AC/DC buses require 500 Ω/V combined, or 100 Ω/V with additional AC protection; if the minimum cannot be maintained over life, periodic or continuous isolation monitoring with a driver warning is required; unmated connectors must de-energize live parts below **30 V AC / 60 V DC**, or store **≤ 0.2 J** with touch current ≤ **2 mA AC / 10 mA DC** ([ISO 6469-3:2021 catalog](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021), accessed 2026-12-26; [ISO 6469-3:2021 abstract](https://www.iso.org/standard/81746.html), accessed 2026-12-26). UN Regulation No. 100 repeats the 100 Ω/V DC and 500 Ω/V AC thresholds and specifies Annex 5A vehicle-based measurement, plus an on-board isolation monitor with driver warning for fuel-cell vehicles ([UN R100 consolidation, EUR-Lex 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng), accessed 2026-12-26).

Precharge is an RC charge of the DC-link capacitance to ≈99% (5 time constants) before main contactors close: a public 800 V / 1000 V-rated passive precharge reference design targets **0.5 s** for **2 mF** with **50 Ω** and ≈**1000 J** resistor energy ([HV passive precharge design](https://www.ti.com/lit/ug/tiduf73/tiduf73.pdf), accessed 2026-12-26); a second application note states DC-link precharge "must not exceed 400 ms" and works an 800 V / 1000 µF / 150 ms example with **50 Ω** and **16 A** peak ([DC-link precharge designs](https://www.ti.com/lit/an/sdaa145a/sdaa145a.pdf), accessed 2026-12-26), while contactor application guidance formalizes the **5τ** criterion ([HV contactor inrush note](https://www.tdk-electronics.tdk.com/download/3271302/ea1a98b84df0f5f1ecdcc8929de55e53/high-voltage-contactors-an.pdf), accessed 2026-12-26). **Reality read:** hardwired contactor/HVIL supervision, isolation measurement and precharge monitoring must stay at the HV edge as the catalogue states; numeric trip thresholds cannot be borrowed from an illustrative table.

### 2.4 Zonal eFuse and smart power switches (`ECU-EN-EFUSE`)

Public zonal eFuse documentation describes per-channel adjustable current limits, I2T wire protection, capacitive-load inrush charging, open-load / short-to-ground / short-to-battery diagnostics and a low-power mode drawing **< 10 µA per channel** (with one dual-channel device supporting 800 mA peak in low-power mode at ≈10 µA quiescent, 11 mΩ typical RDS(on), 6–18 V operating and 35 V load-dump withstand) ([high-side switches for zonal automotive](https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444), accessed 2026-12-26; [smart high-side switch article](https://img.electronicdesign.com/files/base/ebm/electronicdesign/document/2024/06/667446d773ccbf3ff7a8b5cf-nelsonti.pdf?dl=667446d773ccbf3ff7a8b5cf-nelsonti.pdf), accessed 2026-12-26). Public power-distribution guidance links eFuse selection to load profile, I2T wire protection, capacitive charging, low-power mode and ASIL rating ([zonal power distribution whitepaper](https://www.ti.com/lit/wp/slyy246/slyy246.pdf), accessed 2026-12-26). **Reality read:** per-zone instantiation and staged shedding are production-real; the 01c quiescent figures (< 0.02 W per zone *(assumption)*) are same order of magnitude but must be re-baselined per selected switch and number of channels.

### 2.5 Regenerative braking coordination (`ECU-EN-REGEN`)

Peer-reviewed and SAE brake-blending work defines the brake-blending factor α splitting total demanded brake torque between electric machine and friction brakes: series phasing (α = 1, regenerative first), parallel phasing (0 < α < 1), and cooperative/hierarchical blending coupled to ABS/ESC ([SAE fail-safe brake blending study](https://saemobilus.sae.org/downloads/articles/2021-01-0983/Full%20Text%20PDF), accessed 2026-12-26; [hybrid braking survey](https://www.mdpi.com/2032-6653/15/8/372), accessed 2026-12-26; [systematic blending review](https://journals.sagepub.com/doi/10.1177/16878132261500383), accessed 2026-12-26). The SAE study explicitly notes friction fill is mandatory under ECE 13H brake regulations when requested deceleration exceeds regenerative capability, and that maximum regenerative torque varies with motor speed; other work documents slip-based ABS override of regenerative torque and stability-aware allocation on low-μ / μ-split surfaces. **Reality read:** `ECU-EN-REGEN` is correctly modeled as a torque-arbiter function (no separate converter hardware) but the catalogue's ASIL-D allocation and < 20 ms torque update *(illustrative)* need OEM brake HARA and ECE 13H / UN R13-H brake-distribution evidence before sign-off.

### 2.6 Thermal loops, coolant flow and heat pump (`ECU-EN-HEAT`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM`, `ECU-EN-COOLP`, `ECU-EN-TSUP`)

Integrated thermal management (ITMS) in production and near-production EVs couples a refrigerant loop (electric compressor, expansion valves, chiller, water-cooled condenser) with one or more coolant loops through multi-port valves; published work describes a 14-way valve selecting flow direction and rate between battery, motor/inverter and cabin loops ([R290 ITMS with 14-way valve](https://www.mdpi.com/1996-1073/17/22/5729), accessed 2026-12-26; [ITMS review](https://saemobilus.sae.org/papers/review-integrated-thermal-management-systems-electric-vehicles-2024-28-0227), accessed 2026-12-26). A prototype R290 heat-pump module with ≈190 g refrigerant achieved ≈11 kW cooling / ≈16 kW heating at investigated conditions ([SAE R290 HP module](https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031), accessed 2026-12-26). Battery-loop flow-rate experiments report 1.5 L/min giving highest thermal effectiveness with higher pressure loss, 3.5 L/min improving heat transfer at lower efficiency, and **2.5 L/min** as a balanced operating point, with a saturation temperature of 18 °C in the studied case ([R290 plate heat exchanger / BTMS study](https://www.sciencedirect.com/science/article/pii/S0017931024009955), accessed 2026-12-26). CO2 heat-pump optimization shows battery two-phase latent heat transfer and coordinated expansion-valve/compressor control improve COP by up to 10% versus a fixed valve opening ([CO2 heat-pump thermal management study](https://www.sciencedirect.com/science/article/pii/S0196890424002401), accessed 2026-12-26). **Reality read:** `ECU-EN-TSUP` loop arbitration is credible engineering, but the priority order (battery > HV electronics > cabin > solar) and 65 °C derate point in 01c are *(assumption)* / *(illustrative)* and strongly refrigerant- and cell-chemistry-dependent; multi-port valve contention requires local actuator fallback when SOME/IP arbitration is unavailable.

### 2.7 Solar roof PV and MPPT (`ECU-EN-SOLAR`)

Vehicle-integrated photovoltaic (VIPV) roof glazing with an embedded solar ECU and MPPT converter is offered as a mass-production-capable system that can support a 12–48 V auxiliary battery while driving and trickle-charge a 400–800 V main battery while parked, with a vendor simulation claim of up to 3,000 km additional annual range under specific assumptions ([PV Cells Roof technical overview](https://www.agc-automotive.com/en/products-and-solutions/pv-cells-roof), accessed 2026-12-26). A prototype dual-circuit PV system demonstrates the 12 V-buffer-first then HV-converter charging sequence with MPPT and overcharge protection ([dual-circuit PV converter study](https://www.mdpi.com/1996-1073/12/20/4010), accessed 2026-12-26). **Reality read:** the 01c "roof PV → MPPT → 12 V trickle, QM, ZCU-FL" design is plausible and mostly production-feasible, but true HV solar feed is an option on very few vehicles; the catalogue's 300 W *(illustrative)* and reverse-blocking/overcharge interlock need PV panel area, irradiance and 12 V battery-charge acceptance data.

### 2.8 Wireless power transfer (`ECU-EN-WPT`)

SAE J2954 (revised 2024-08) defines stationary light-duty WPT up to **11.1 kVA**, explicitly WPT1 **3.7 kVA**, WPT2 **7.7 kVA** and WPT3 **11.1 kVA** (22 kVA and 60 kVA classes under consideration), and Z-classes Z1 **100–150 mm**, Z2 **140–210 mm**, Z3 **170–250 mm** VA coil ground clearance ([SAE J2954 standard page](https://www.sae.org/standards/content/j2954_202408), accessed 2026-12-26; [SAE J2954 overview](https://www.sae.org/articles/new-sae-wireless-charging-standard-ev-game-changer-sae-ma-03961), accessed 2026-12-26). Minimum Class I GA system efficiency at full power is **80% / 75%** (WPT1 centered / alignment tolerance), **82% / 77%** (WPT2) and **85% / 80%** (WPT3); SAE press material quotes efficiencies up to **93%**, and bench/vehicle testing has reported many results above 90% AC-to-DC ([SAE J2954 press release](https://www.sae.org/articles/press-releases/2024/08/sae-international-finalizes-light-duty-wireless-charging-gamechanger-standard-enable-mass-commercialization), accessed 2026-12-26; [SAE 2019-01-0868 validation paper](https://saemobilus.sae.org/papers/validation-wireless-power-transfer-11kw-based-sae-j2954-bench-vehicle-testing-2019-01-0868), accessed 2026-12-26). Parking tolerance is **±75 mm** in the direction of travel and **±100 mm** laterally. Safety requires both metal-object detection (MOD) and living-object detection (LOD) during the whole charge session, with shutdown and magnetic-field decay verification on LOD trigger ([FOD review](https://www.mdpi.com/2079-9292/9/5/805), accessed 2026-12-26). On the vehicle-side safety standard, **ISO 5474-4:2025 has superseded withdrawn ISO 19363:2020** for magnetic-field WPT; IEC 61980 covers off-board supply equipment and IEC PAS 61980-5:2024 addresses dynamic WPT ([ISO 5474-4:2025](https://www.iso.org/standard/81300.html), accessed 2026-12-26; [IEC PAS 61980-5:2024](https://webstore.iec.ch/en/publication/64273), accessed 2026-12-26). ISO 15118-20 explicitly includes WPT communication alongside conductive AC/DC ([ISO 15118-20:2022](https://www.iso.org/standard/77845.html), accessed 2026-12-26). **Reality read:** WPT is standardized and technically demonstrated, but remains low-volume / optional rather than a baseline passenger-car feature; 01c's "< 50 ms FOD trip" *(illustrative)* is not a normative value and must be derived from LOD field-decay requirements.

### 2.9 V2L and V2G (`ECU-EN-V2L`, `ECU-EN-ISO15118`)

V2L is in series production: a public OEM manual specifies up to **16 A / 3.7 kW** AC from the traction battery with vehicle stationary and parking brake applied ([Renault Megane E-Tech V2L manual](http://www.user-manual.renault.com/en/content/megane-e-tech-electric/getting-know-your-vehicle/vehicle-e-tech-100-electric-ev/vehicle), accessed 2026-12-26), and another OEM states **3.6 kW** V2L via an interior socket or Mode 3 adapter, with V2H/V2G offered on software/hardware-equipped variants ([OEM bidirectional charging documentation](https://www.volkswagen.co.uk/en/electric-and-hybrid/charging-and-range/charging/bidirectional-charging.html), accessed 2026-12-26). V2G standard support is narrower: IEA assesses that among current charging ecosystems only CCS via ISO 15118-20 defines a fully standardized V2G communication pathway, yet states interoperability between chargers and EVs is "currently extremely low" and commercial offerings are bundled EV + charger + utility packages ([IEA Vehicle-to-grid technology](https://www.iea.org/reports/vehicle-to-grid-technology), accessed 2026-12-26). A US Department of Energy national-laboratory report notes ISO 15118-2 does not support V2G, ISO 15118-20 has limited deployment, and older ISO 15118-2 hardware cannot be upgraded by OTA to meet Part 20 cryptographic requirements ([PNNL-36214 grid-service standards report](https://www.pnnl.gov/main/publications/external/technical_reports/PNNL-36214.pdf), accessed 2026-12-26). Measured bidirectional charger efficiency in an ISO 15118-20 CCS2 + CHAdeMO study was 80–97% charging and 60–93% discharging depending on current ([bidirectional charging efficiency study](https://www.sciencedirect.com/science/article/pii/S2213138825004850), accessed 2026-12-26). ISO 15118-20:2022/Amd 1:2026 adds AC DER service, MCS service and an improved security concept ([Amendment 1:2026](https://www.iso.org/standard/87920.html), accessed 2026-12-26). **Reality read:** V2L is production-mature at ≈3.6–3.7 kW; V2G is standards-ready but deployment-constrained, so 01c's "Yes" for V2L/V2G on PSUV *(assumption)* conflates two very different maturity levels.

### 2.10 ISO 15118-20 TLS/PKI mutual authentication (`ECU-EN-ISO15118`, `ECU-SY-PKI`)

ISO 15118-20:2022 specifies EVCC ↔ SECC messaging over V2GTP, IPv6, TCP, TLS and EXI, supporting bidirectional power transfer and wireless charging ([ISO 15118-20:2022](https://www.iso.org/standard/77845.html), accessed 2026-12-26). The published standard text makes TLS mandatory for Part 20: `[V2G20-1235]` V2G-CI-TLS shall always be applied if the chosen protocol namespace is `urn:iso:std:iso:15118:-20`; `[V2G20-2362]` the EVCC shall always act as the TLS client; `[V2G20-1237]` / `[V2G20-2356]` an ISO 15118-20 session shall not be offered or selected over TLS 1.2 or plaintext; `[V2G20-1264]` mutual authentication with TLS 1.3 per RFC 8446 shall be supported by each V2G entity ([ISO 15118-20:2022 full text, USDOT/ANSI mirror](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), accessed 2026-12-26). Mutual X.509 authentication is enforced in both directions: SECC presents its SECC certificate + CPO sub-CA chain and OCSP responses, while EVCC presents its vehicle certificate + sub-CA chain, with revocation checked via OCSP or CRL; leaf certificates are issued by a sub-CA except in a private environment, and cross-certification allows chains of up to 4 certificates (same full text). A CharIN implementation guide recommends ISO 15118-2 → TLS 1.2 (e.g. secp256r1) and ISO 15118-20 → TLS 1.3 (e.g. secp521r1), warning that ISO 15118-2 over TLS 1.3 does not support ESDP ([CharIN TLS implementation guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf), accessed 2026-12-26). Regulatory pull: EU AFIR Delegated Acts require new and renovated public charge points to support ISO 15118-20 from January 2027 ([ISO 15118-20 resource page](https://www.hubject.com/resources/iso15118-20), accessed 2026-12-26). **Reality read:** the catalogue's TLS 1.3 + mutual PKI + HPC partition isolation is right; its protocol matrix incorrectly bundles "ISO 15118-2 / -20 EXI over PLC or Ethernet, TLS 1.3" without stating that TLS 1.3 applies only to -20 and that -2 uses TLS 1.2 for Plug & Charge.

---

## 3. Normative standards mapping table

| Domain concern | Normative / primary reference | D6 anchor IDs | Evidence and access date |
|---|---|---|---|
| Functional safety HARA, ASIL, safe state | ISO 26262:2018 Parts 2–9 | All `ECU-EN-*`, especially OBC, DCDC, BTHERM, V2L, REGEN | [ISO 26262 package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-26 |
| HV shock protection, isolation, HVIL, de-energization | ISO 6469-3:2021; ISO 6469-4 post-crash; ISO 17409 external supply | CCM, OBC, DCDC, BTHERM, V2L, WPT | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), accessed 2026-12-26 |
| Electric power-train type approval, isolation measurement | UN Regulation No. 100 (2024/1955), Annex 5A / Annex 6 | HV-JB interface, CCM, IBS | [EUR-Lex 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng), accessed 2026-12-26 |
| Conductive charging control pilot, proximity, PWM | IEC 61851-1:2017 (Annex A / Annex B), IEC 61851-23 DC, IEC 62196-1/-2/-3, SAE J1772 | CCM, OBC, ISO15118 | [IEC 61851-1](https://webstore.iec.ch/en/publication/33644), accessed 2026-12-26; [IEC 62196-1:2025 preview](https://webstore.ansi.org/preview-pages/IEC/preview_iec62196-1%7Bed5.0%7Den.pdf), accessed 2026-12-26; [SAE J1772-2024](https://webstore.ansi.org/industry/automotive/electric/battery-charging/charging), accessed 2026-12-26 |
| EVCC ↔ SECC application layer, PnC, BPT, WPT, TLS 1.3 PKI | ISO 15118-2 (TLS 1.2), ISO 15118-20:2022 + Amd 1:2026 | ISO15118, CCM, OBC, V2L, WPT | [ISO 15118-20](https://www.iso.org/standard/77845.html), accessed 2026-12-26; [Amendment 1](https://www.iso.org/standard/87920.html), accessed 2026-12-26 |
| EMC, charging-mode emissions and immunity | UN R10 07 series (EUR-Lex 2026/2583) + ISO 11451 / 11452 / CISPR 25 / IEC 61000 | OBC, DCDC, CCM, ISO15118, EFUSE | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26 |
| Environmental and electrical loads on 12 V / HV components | ISO 16750-1:2023 and ISO 16750-2:2023 (supply, overvoltage, load dump) | EFUSE, IBS, CCM, CTHERM, COOLP | [ISO 16750-1](https://www.iso.org/standard/77578.html), accessed 2026-12-26; [ISO 16750-2](https://www.iso.org/standard/76119.html), accessed 2026-12-26 |
| WPT interoperability, alignment, FOD/LOD, safety | SAE J2954_202408; ISO 5474-4:2025 (replaces ISO 19363:2020); IEC 61980 series | WPT, BMS interface, ISO15118 | [SAE J2954](https://www.sae.org/standards/content/j2954_202408), accessed 2026-12-26; [ISO 5474-4](https://www.iso.org/standard/81300.html), accessed 2026-12-26 |
| Brake distribution, regenerative/friction blend | UN R13-H / ECE 13H via blended-braking literature; ISO 26262 for arbiter | REGEN, VCU / ESC / BBW interfaces | [SAE blend fail-safe study](https://saemobilus.sae.org/downloads/articles/2021-01-0983/Full%20Text%20PDF), accessed 2026-12-26 |
| Cybersecurity and software updates | ISO/SAE 21434:2021, UN R155, UN R156, TLS 1.3 / X.509 PKI | ISO15118, V2L, PWR, EFUSE | [ISO 15118-20 text (security clauses)](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), accessed 2026-12-26 |
| Diagnostics and in-vehicle networking | ISO 14229-1 (UDS), ISO 13400 (DoIP), ISO 11898-1 (CAN FD), ISO 17987 (LIN), AUTOSAR CP/AP | All D6 IDs | [D6 baseline §8 / §12](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md), accessed 2026-12-26 |

---

## 4. Quantitative envelope table

| Parameter | Production / normative envelope | Status / source |
|---|---|---|
| AC OBC power class | 3.3–22 kW across passenger-car designs; 11 kW mainstream, 22 kW trend; ~3.7 kW / 7 kW / 11 kW alignment with WPT classes | Sourced: [OBC overview](https://www.infineon.com/applications/automotive/electric-drivetrain/onboard-charging-obc), accessed 2026-12-26; [OBC portfolio](https://www.onsemi.com/solutions/automotive/electric-and-hybrid-powertrain/on-board-charger-obc), accessed 2026-12-26 |
| Bidirectional OBC / DC-DC peak efficiency | > 96% system peak; 98.5% peak CLLC DC-DC; 8 kW/L reference density | Sourced: [22 kW CLLC design](https://www.wolfspeed.com/products/power/reference-designs/crd-22dd12n), accessed 2026-12-26; [SiC OBC design note](http://www.wolfspeed.com/knowledge-center/article/designing-with-silicon-carbide-in-bidirectional-on-board-chargers), accessed 2026-12-26 |
| DC fast charge (CCS passenger car) | Up to 1000 V DC / 500 A / ≈350 kW; active cable cooling from ≈350 A | Sourced: [CCS/MCS technical article](https://cdn.vector.com/cms/content/know-how/_technical-articles/Megawatt_Charging_and_ISO_15118-20_HANSER-automotive_202505_TechnicalArticle_DE.pdf), accessed 2026-12-26 |
| IEC 62196-1 conductive accessory ratings | ≤ 690 V AC / 250 A; ≤ 1500 V DC / 800 A; ambient −30 °C to +40 °C | Sourced: [IEC 62196-1:2025 preview](https://webstore.ansi.org/preview-pages/IEC/preview_iec62196-1%7Bed5.0%7Den.pdf), accessed 2026-12-26 |
| IEC 61851-1 CP PWM | 980–1020 Hz (1 kHz ±2%); +12 V / −12 V open circuit; 5% duty requests digital comms; 10–85% → 6–51 A; 85–96% → 51–80 A | Sourced: [IEC 61851-1 Annex A copy](https://mici.gob.pa/wp-content/uploads/2026/07/CONSULTA-PUBLICA-Norma-Tecnica-DGNTI-IEC-61851-1.pdf), accessed 2026-12-26 |
| HV isolation resistance minimum | ≥ 100 Ω/V DC, ≥ 500 Ω/V AC (class B2); ≥ 500 Ω/V combined AC/DC unless extra AC protection; touch current 10 mA DC / 2 mA AC | Normative: [ISO 6469-3:2021](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021), accessed 2026-12-26; [UN R100](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng), accessed 2026-12-26 |
| Unmated HV connector de-energization | < 30 V AC and < 60 V DC, or ≤ 0.2 J stored energy with ≤ 2 mA AC / ≤ 10 mA DC touch current | Normative: [ISO 6469-3:2021](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021), accessed 2026-12-26 |
| HV DC-link precharge time | ≤ 400 ms typical design ceiling; 0.5 s for 800 V / 2 mF (50 Ω, ≈1000 J); 150 ms example for 800 V / 1000 µF (50 Ω, 16 A); EVSE precharge ≤ 3 s | Sourced: [precharge designs](https://www.ti.com/lit/an/sdaa145a/sdaa145a.pdf), accessed 2026-12-26; [passive precharge](https://www.ti.com/lit/ug/tiduf73/tiduf73.pdf), accessed 2026-12-26; [IEC 61851-23 precharge clause](https://api.eestar.com/article/share/2025/12/42dc420251220121119769.pdf), accessed 2026-12-26 |
| 12 V supply window and transients | Code A 6–16 V; 18 V / 60 min long-term overvoltage; load dump Test A 79–101 V (0.5–4 Ω, 40–400 ms), Test B clamped 27–35 V | Normative / sourced: [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf), accessed 2026-12-26; [load-dump summary](https://siliconmeetscode.com/iso-16750-2-summary.pdf?v=05816fd2), accessed 2026-12-26 |
| UN R10 07-series immunity | 30 V/m over > 90% of 20–2000 MHz (min 25 V/m); 10 V/m over > 90% of 2000–6000 MHz (min 8 V/m) for vehicle field / ESA ALSE methods (BCI 60/50 mA and reverberation chamber 21/18 V/m and 7/6 V/m differ by method); charging-mode grid coupling tests | Normative / sourced: [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26; [UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), accessed 2026-12-26 |
| eFuse low-power quiescent | < 10 µA per channel; 800 mA peak in LPM at ≈10 µA; SLEEP state available | Sourced: [zonal high-side switches](https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444), accessed 2026-12-26; [LPM description](https://img.electronicdesign.com/files/base/ebm/electronicdesign/document/2024/06/667446d773ccbf3ff7a8b5cf-nelsonti.pdf?dl=667446d773ccbf3ff7a8b5cf-nelsonti.pdf), accessed 2026-12-26 |
| IBS quiescent and sensing | ≤ 200 µA quiescent (≤ 120 µA sleep variant), 10 mA operating, 68 µΩ shunt, ±175 A permanent / 1500 A peak, LIN 2.0+ | Sourced: [IBS technical overview](https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/), accessed 2026-12-26; [IBS brief](https://www.hella.com/soe/assets/documents_global/10040043a_AM0.pdf), accessed 2026-12-26 |
| Vehicle parked quiescent budget | Rest-state standby threshold 80 mA; escalate at 80–200 mA / 200–1000 mA; service-learning quiescent window −500 mA to +50 mA over 2–4 h (BEV SOC learning up to 3 days) | Sourced: [public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf), accessed 2026-12-26; [rest-state power-management description](https://cdn.flowpage.com/images/747039de-ef6e-46b6-a5e2-1f12063fb2d9-pdf?m=1657312858), accessed 2026-12-26 |
| Battery coolant-loop flow and temperature | 1.5 / 2.5 / 3.5 L/min compared; 2.5 L/min balanced; 18 °C saturation in studied BTMS case; R290 HP prototype ≈11 kW cooling / ≈16 kW heating (≈190 g charge) | Sourced (study-specific, not universal): [R290 BTMS flow study](https://www.sciencedirect.com/science/article/pii/S0017931024009955), accessed 2026-12-26; [SAE R290 HP module](https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031), accessed 2026-12-26 |
| WPT power classes and Z-classes | WPT1 3.7 kVA, WPT2 7.7 kVA, WPT3 11.1 kVA; Z1 100–150 mm, Z2 140–210 mm, Z3 170–250 mm; ±75 mm longitudinal / ±100 mm lateral parking | Sourced: [SAE J2954](https://www.sae.org/standards/content/j2954_202408), accessed 2026-12-26; [SAE overview](https://www.sae.org/articles/new-sae-wireless-charging-standard-ev-game-changer-sae-ma-03961), accessed 2026-12-26 |
| WPT efficiency | Class I GA minimum at full power: WPT1 80%/75%, WPT2 82%/77%, WPT3 85%/80% (centered / alignment tolerance); up to 93% quoted; many bench tests > 90% AC-to-DC | Sourced: [SAE J2954 preview Table 8](https://www.avadocuments.com/preview/sae-j2954-202408.pdf), accessed 2026-12-26; [SAE press release](https://www.sae.org/articles/press-releases/2024/08/sae-international-finalizes-light-duty-wireless-charging-gamechanger-standard-enable-mass-commercialization), accessed 2026-12-26; [SAE 2019-01-0868](https://saemobilus.sae.org/papers/validation-wireless-power-transfer-11kw-based-sae-j2954-bench-vehicle-testing-2019-01-0868), accessed 2026-12-26 |
| V2L / V2G export power and efficiency | Production V2L 3.6 kW or 16 A / 3.7 kW AC; bidirectional CCS2/CHAdeMO charger 80–97% charge, 60–93% discharge | Sourced: [OEM V2L manuals](https://www.volkswagen.co.uk/en/electric-and-hybrid/charging-and-range/charging/bidirectional-charging.html), accessed 2026-12-26; [V2L user manual](http://www.user-manual.renault.com/en/content/megane-e-tech-electric/getting-know-your-vehicle/vehicle-e-tech-100-electric-ev/vehicle), accessed 2026-12-26; [efficiency study](https://www.sciencedirect.com/science/article/pii/S2213138825004850), accessed 2026-12-26 |
| ISO 15118-20 TLS / PKI | TLS 1.3 mandatory for every `-20` session; mutual X.509; EVCC = TLS client; up to 4-certificate chain with cross-certificate; OCSP/CRL revocation; secp521r1 recommended for `-20` | Normative / sourced: [ISO 15118-20 text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), accessed 2026-12-26; [CharIN TLS guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf), accessed 2026-12-26 |
| D6 control-cycle / latency / ASIL / quiescent / power targets in 01c | PP/CP < 20 ms trip; HV control 10–50 ms; regen < 20 ms; thermal 50–200 ms; eFuse 20–100 ms shed; FOD < 50 ms; ASIL-D on OBC/DCDC/BTHERM/V2L/REGEN; 3.7–11 kW OBC; 3 kW DCDC; 300 W solar; < 0.02–0.5 W per ECU quiescent | *(illustrative)* / *(assumption)* in [D6 baseline §§2, 8, 10](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md), accessed 2026-12-26; no single normative number replaces OEM HARA |

---

## 5. Reality-gap ledger vs the 01c catalogue

| Gap ID | 01c catalogue claim | Production / normative reality | Severity | D6 IDs affected |
|---|---|---|---|---|
| G-D6-01 | `ECU-EN-ISO15118` on `HPC-CENTRAL` handles "Charging Station / ISO 15118 Comms" with TLS 1.3, SOME/IP; protocol matrix lists "ISO 15118-2 / -20 EXI over PLC or Ethernet, TLS 1.3" | ISO 15118 defines EVCC (vehicle, TLS client) and SECC (off-board station) roles; TLS 1.3 with mutual X.509 is mandatory for `-20` only, `-2` Plug & Charge uses TLS 1.2; the vehicle endpoint is the EVCC, not a generic station vECU; PLC or Ethernet physical layer selection is a variant decision | High | ISO15118, CCM, OBC, V2L |
| G-D6-02 | `ECU-EN-WPT` specified as `ASIL-B/D`, optional, with "< 50 ms FOD trip" *(illustrative)* | WPT is standardized (SAE J2954, ISO 5474-4:2025, IEC 61980) and lab-validated at ≥85% WPT3 efficiency, but low-volume in series passenger cars; FOD/LOD and field-decay timing are safety-case-driven, not derived from a fixed 50 ms figure | High | WPT, BMS interface |
| G-D6-03 | `ECU-EN-SOLAR` QM, 300 W roof trickle *(illustrative)*, variant "Yes" for CVAN *(assumption)* | VIPV roof ECU + MPPT is mass-production-capable and commonly feeds 12–48 V auxiliary loads; HV main-battery charging is an option contingent on panel area and irradiance; QM may be insufficient if PV contributes to safety-relevant 12 V supply during long parked periods | Medium | SOLAR, IBS, EFUSE, PWR |
| G-D6-04 | `ECU-EN-V2L` ASIL-D, V2L "No" for CEV and "Yes" for PSUV, V2G bundled in same ID *(assumption)* | V2L is production-mature at ≈3.6–3.7 kW; V2G/grid export via ISO 15118-20 has low real-world interoperability and requires bidirectional OBC, certified meter and utility/charger ecosystem; anti-islanding requires grid-code certification not covered by ISO 15118 alone | High | V2L, ISO15118, OBC |
| G-D6-05 | `ECU-EN-REGEN` as separate ASIL-D `EDGE-LOCAL / VCU` entry with < 20 ms torque update *(illustrative)* | Production blending is a coordinated function of brake control, ESC/ABS and motor inverter; ECE 13H mandates friction fallback; cooperative/hierarchical allocation and slip-based ABS override are the state of the art, so a standalone "Regenerative Braking ECU" boundary must be reconciled with the brake supplier's safety case | Medium | REGEN, VCU, ESC, BBW |
| G-D6-06 | OBC listed as AC-to-DC only (3.7–11 kW) with no isolated HV-HV stage explicitly in the ID responsibility | Production OBC is PFC + reinforced-isolated HV-HV DC-DC (CLLC/DAB) and is inherently suitable for bidirectional power; V2L/V2G cannot be bolted on without OBC topology decisions | Medium | OBC, V2L |
| G-D6-07 | Thermal supervisor priority (battery > HV electronics > cabin > solar) and 65 °C coolant derate *(assumption)* / *(illustrative)* | ITMS with multi-port valves, refrigerant/coolant coupling and heat-pump COP optimization shows mode-dependent priorities; battery heating may outrank cabin heating in cold soak, and derate points depend on cell chemistry, refrigerant and valve topology | Medium | TSUP, HEAT, BTHERM, COOLP, CTHERM |
| G-D6-08 | Quiescent budgets < 0.02–0.5 W per ECU/partition *(assumption)* with no vehicle-level target | Smart eFuse low-power mode (< 10 µA/channel) and IBS (≤ 200 µA; ≤ 120 µA sleep) make such budgets achievable, but real rest-state monitoring uses an ≈80 mA standby threshold with staged terminal shut-off; the vehicle-level budget must be allocated across all zones, not per ECU in isolation | Medium | PWR, EFUSE, IBS |
| G-D6-09 | HV trip thresholds, isolation resistance and precharge time left open in §15 calibration | ISO 6469-3 / UN R100 fix minimum isolation resistance (100 Ω/V DC, 500 Ω/V AC) and connector de-energization energy; precharge is governed by DC-link capacitance and 5τ (typically 0.4–1.5 s in public designs) | Low (specifiable now) | CCM, BTHERM, OBC, HV-JB |
| G-D6-10 | UN R10 07 series and ISO 16750-2 electrical loads not explicitly enumerated in D6 §8/§11 | UN R10 07 series extends vehicle radiated immunity to 6 GHz and imposes charging-mode grid-conduction tests; ISO 16750-2 code A 6–16 V plus 79–101 V load dump Test A require explicit eFuse/CCM/IBS transient qualification | Medium | All LV-powered D6 IDs |

**Maturity verdict:** production-mature = OBC, DC-DC, HV junction/HVIL/precharge/isolation, eFuse, IBS, regen blending, heat pump / integrated thermal, V2L, ISO 15118-2/20 Plug & Charge (with TLS/PKI caveat); standards-complete but low-volume or program-gated = WPT, solar HV feed, V2G grid services, AFIR-driven ISO 15118-20 universal deployment. The 01c variant matrix treats WPT/solar/V2L/V2G largely as *(assumption)* content choices, which is appropriate only if the programme explicitly prices certification and ecosystem dependencies.

---

## 6. Open calibration checklist

1. **EVCC vs station role split** for `ECU-EN-ISO15118`: confirm whether the HPC-CENTRAL partition terminates the vehicle EVCC stack, where the HSM stores the vehicle/contract certificate chain, and how SECC OCSP/CRL revocation results are cached offline *(programme decision; current HPC placement is assumption)*.
2. **TLS version profile:** declare supported combinations (ISO 15118-2 / TLS 1.2 for backward compatibility; ISO 15118-20 / TLS 1.3 mutual auth for every `-20` session), cipher suites and named groups, plus ESDP / certificate-installation handling per the CharIN guide.
3. **ISO 15118-20:2022/Amd 1:2026 scope:** decide whether AC DER, MCS and the improved security concept are in scope for `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`, and record conformance baseline separately from the 2022 base edition.
4. **HV architecture calibration:** nominal/maximum DC-link voltage (400 V vs 800 V class), total DC-link capacitance, precharge resistor value/energy (5τ criterion), contactor welded-contact detection and active discharge time; set isolation trip threshold from ISO 6469-3 / UN R100 100 Ω/V DC and 500 Ω/V AC plus measurement uncertainty margin.
5. **HVIL and isolation FTTI:** derive from vehicle HARA for `ECU-EN-OBC`, `ECU-EN-DCDC`, `ECU-EN-BTHERM`, `ECU-EN-V2L`; keep contactor cut on an independent supply and hardwired path, never gated on HPC availability.
6. **OBC topology and rating:** select 11 kW vs 22 kW, single-/three-phase input, PFC + isolated CLLC/DAB stage, bidirectional rating, efficiency and liquid-cold-plate derate curve; align with V2L/V2G export hardware from programme start.
7. **12 V DC-DC and eFuse selective coordination:** set 12 V bus setpoint across ISO 16750-2 code A 6–16 V, 18 V overvoltage and 79–101 V load dump Test A; define per-channel I2T wire-protection classes, capacitive inrush profiles and SLEEP/LPM/quiescent allocation with a vehicle-level rest-state target based on the ≈80 mA standby violation threshold.
8. **IBS integration:** confirm LIN 2.0+ master, shunt placement so all battery current passes through the sensor, ≤ 200 µA / ≤ 120 µA sleep budget, SOC learning period (2–4 h quiescent; up to 3 days in BEV service conditions) and diagnostic handling for SOC drift.
9. **Regen-to-friction blend contract:** define α blend schedule, motor-speed/temperature/SOC regen ceiling, ECE 13H / UN R13-H brake-force distribution compliance, ABS/ESC override latency and torque-plausibility fallback with E2E on CAN FD.
10. **Thermal maps and valve arbitration:** measure pump curves and pressure drop, select nominal battery-loop flow around the 1.5–3.5 L/min design window, calibrate refrigerant charge/expansion-valve/compressor control per refrigerant choice, and define local actuator fallback when `ECU-EN-TSUP` SOME/IP supervision is lost.
11. **V2L/V2G certification:** confirm AC export rating (3.6–3.7 kW class), socket/adapter interlocks (interior socket inhibited during AC charge), anti-islanding and grid-code type approval, bidirectional metering, and utility/charger pairing matrix given low cross-brand interoperability.
12. **WPT go/no-go:** if enabled, fix power class (WPT1/2/3 ≤ 11.1 kVA), Z-class ground clearance, parking tolerance (±75 / ±100 mm), minimum system efficiency (≥ 85% centered / ≥ 80% in tolerance for WPT3), MOD/LOD sensor architecture and field-decay shutdown timing; specify ISO 5474-4:2025 + IEC 61980 + SAE J2954 conformance and ISO 15118-20 WPT session binding.
13. **Solar PV go/no-go:** decide LV-only auxiliary support vs HV trickle feed, MPPT controller placement (`ZCU-FL`), reverse-blocking and overcharge cut-out, and whether QM is acceptable for the 12 V support path.
14. **EMC / environmental qualification plan:** UN R10 07 series 20–6000 MHz immunity and charging-mode grid tests; ISO 16750-1/-2 mounting-location temperature, supply and transient profiles for each D6 ECU.

---

## 7. Production-aligned architecture and control diagrams

### 7.1 HV / LV / thermal energy chain with local safety interlock

```mermaid
flowchart LR
  subgraph EXT["External energy interfaces"]
    EVSE["EVSE conductive or wireless pad"]
    PV["Roof PV array"]
    LOAD["V2L load or grid"]
  end
  subgraph EDGE["EDGE-LOCAL hard real-time"]
    CCM["ECU-EN-CCM port sensing"]
    OBC["ECU-EN-OBC PFC plus isolated DC-DC"]
    WPT["ECU-EN-WPT resonant stage"]
    V2L["ECU-EN-V2L bidirectional export"]
    JB["HV junction precharge and isolation"]
    DCDC["ECU-EN-DCDC 12V regulator"]
    REGEN["ECU-EN-REGEN torque ceiling"]
    BTH["ECU-EN-BTHERM battery loop"]
  end
  subgraph ZONE["ZCU regional"]
    EF["ECU-EN-EFUSE smart channels"]
    IBS["ECU-EN-IBS 12V sensor"]
    SOL["ECU-EN-SOLAR MPPT"]
    HP["ECU-EN-HEAT and ECU-EN-COOLP"]
    PTC["ECU-EN-CTHERM PTC"]
  end
  subgraph HPC["HPC-CENTRAL orchestration"]
    EVCC["ECU-EN-ISO15118 EVCC TLS 1.3"]
    PWR["ECU-EN-PWR power mode"]
    TSUP["ECU-EN-TSUP loop arbitration"]
    PKI["ECU-SY-PKI and ECU-SY-HSM"]
  end
  EVSE -- "IEC 61851 CP PWM and IEC 62196 PP" --> CCM
  CCM -- "hardwired HVIL and contactor permit" --> JB
  EVSE -- "AC or DC or magnetic coupling" --> OBC
  EVSE -- "magnetic coupling" --> WPT
  OBC -- "HV DC link" --> JB
  WPT -- "rectified HV DC" --> JB
  V2L -- "bidirectional HV DC link" --> JB
  JB -- "HV DC link" --> DCDC
  DCDC -- "12V critical rail" --> EF
  EF -- "shed and wake commands" --> IBS
  PV -- "MPPT feed" --> SOL
  SOL -- "12V trickle" --> EF
  EVSE -- "EXI over TLS 1.3" --> EVCC
  EVCC -- "mutual X.509 chain" --> PKI
  EVCC -- "authorised setpoint only" --> CCM
  TSUP -- "loop priority over SOME/IP" --> HP
  TSUP -- "derate ceiling" --> BTH
  TSUP -- "PTC limit" --> PTC
  PWR -- "stage shedding" --> EF
  JB -- "SOC and isolation status" --> REGEN
```

### 7.2 ISO 15118-20 mutual TLS and DC charge authorisation sequence

```mermaid
sequenceDiagram
  participant DRV as "Driver"
  participant CCM as "ECU-EN-CCM ZCU-RR"
  participant EVCC as "ECU-EN-ISO15118 EVCC"
  participant PKI as "ECU-SY-PKI and ECU-SY-HSM"
  participant JB as "ECU-PT-BMS and HV-JB"
  participant TSUP as "ECU-EN-TSUP"
  participant OBC as "ECU-EN-OBC"
  participant SECC as "External SECC EVSE"
  DRV->>CCM: "Plug connector and lock port"
  CCM->>JB: "PP valid and HVIL gate request"
  JB->>JB: "Measure isolation resistance and contactor state"
  CCM->>EVCC: "Forward SECC discovery and supportedAppProtocol"
  EVCC->>PKI: "Verify V2G root chain and OCSP or CRL"
  EVCC->>SECC: "TLS 1.3 ClientHello and mutual certificate exchange"
  SECC-->>EVCC: "SECC chain verified and vehicle cert accepted"
  EVCC->>SECC: "ChargeParameterDiscovery and ScheduleSharing"
  SECC-->>EVCC: "Authorised charge schedule"
  EVCC->>JB: "Apply authorised charge ceiling via SOME/IP"
  JB-->>TSUP: "Cell temperature and charge ceiling"
  TSUP->>JB: "Battery preconditioning and derate ceiling"
  JB->>JB: "Precharge DC link through resistor to 5 tau"
  JB->>OBC: "Close main contactors and enable power stage"
  loop "Regulation and monitoring"
    OBC->>JB: "HV voltage current and temperature feedback"
    JB->>TSUP: "Updated thermal limit"
    JB->>JB: "Continuous isolation and HVIL supervision"
  end
  JB->>OBC: "Target SOC reached ramp current to zero"
  OBC->>CCM: "Current zero confirmed"
  CCM->>DRV: "Unlock port and report session complete"
```

### 7.3 D6 energy and power-mode state machine

```mermaid
stateDiagram-v2
  [*] --> HV_OFF
  HV_OFF --> PORT_DETECT: "PP valid and wake"
  PORT_DETECT --> TLS_HANDSHAKE: "CP valid and HVIL OK"
  TLS_HANDSHAKE --> PRECHARGE: "TLS 1.3 mutual auth and BMS ready"
  TLS_HANDSHAKE --> FAULT_SAFE: "Certificate revoked or HVIL lost"
  PRECHARGE --> CHARGING: "DC link within window and contactors closed"
  PRECHARGE --> FAULT_SAFE: "Isolation below 100 ohm per V DC or precharge timeout"
  CHARGING --> THERMAL_DERATE: "Cell or inverter thermal limit"
  THERMAL_DERATE --> CHARGING: "Temperature recovered"
  CHARGING --> EXPORT: "V2L or V2G authorised and anti-islanding OK"
  EXPORT --> CHARGING: "Export request withdrawn"
  CHARGING --> SESSION_END: "SOC target or EVSE stop"
  SESSION_END --> HV_OFF: "Current zero and port unlocked"
  HV_OFF --> DRIVE_READY: "IG_ON and 12V stable"
  DRIVE_READY --> REGEN_ACTIVE: "Brake demand and SOC headroom"
  REGEN_ACTIVE --> DRIVE_READY: "ABS override or friction blend limit"
  DRIVE_READY --> PARK_QUIESCENT: "IG_OFF and stay-alive timer"
  PARK_QUIESCENT --> HV_OFF: "Quiescent timer or low 12V"
  FAULT_SAFE --> HV_OFF: "Root cause cleared and authenticated UDS reset"
```

### 7.4 Regenerative-to-friction blend and thermal arbitration flowchart

```mermaid
flowchart TD
  REQ["Total brake torque demand"] --> ABS{"ABS or ESC active"}
  ABS -- "Yes" --> BLEND0["Regen torque cut and friction priority"]
  ABS -- "No" --> CEIL["Compute regen ceiling from SOC cell T and motor speed"]
  CEIL --> ALPHA{"Requested torque above regen ceiling"}
  ALPHA -- "Yes" --> FILL["Series or parallel friction fill per ECE 13H"]
  ALPHA -- "No" --> REGEN["Regen torque only with E2E CAN FD"]
  FILL --> MON["Monitor wheel slip and actuator dynamics"]
  REGEN --> MON
  BLEND0 --> MON
  MON -- "Implausible or E2E error" --> SAFEBRK["Friction fallback and DFC latch"]
  THERM["Battery inverter and cabin heat requests"] --> ARB["ECU-EN-TSUP priority arbitration"]
  ARB --> PUMP["ECU-EN-COOLP pump and multi-port valve"]
  ARB --> HP["ECU-EN-HEAT compressor and expansion valves"]
  ARB --> PTC["ECU-EN-CTHERM PTC stage"]
  PUMP --> LIMIT{"Cell or coolant limit breached"}
  HP --> LIMIT
  PTC --> LIMIT
  LIMIT -- "Yes" --> DERATE["Derate OBC V2L DCDC and regen ceilings"]
  DERATE --> CEIL
  LIMIT -- "No" --> OK["Nominal power envelope"]
```

---

## Reality Cross-Check

| Claim in D6 baseline | Web evidence (accessed 2026-12-26) | Verdict and limitation |
|---|---|---|
| HV contactor, HVIL and isolation enforcement must be local at the HV edge, not delegated to central compute | ISO 6469-3:2021 (100 Ω/V DC, 500 Ω/V AC, ≤ 0.2 J de-energized); UN R100 Annex 5A; 5τ precharge design references | **Confirmed**; exact isolation trip, precharge time, ASIL and FTTI remain OEM HARA / HV-architecture calibration *(illustrative today)* |
| ISO 15118-20 handles bidirectional charging with TLS 1.3 and mutual PKI | ISO 15118-20:2022 `[V2G20-1235]`, `[V2G20-1264]`, `[V2G20-2362]`; CharIN TLS guide; Hubject / AFIR Jan 2027 | **Confirmed with correction**: `-20` requires TLS 1.3 for every session; `-2` uses TLS 1.2 for Plug & Charge; HPC "station" naming in 01c should be corrected to vehicle EVCC role |
| Zonal eFuse plus central power-mode orchestration enables staged load shedding and low quiescent drain | Zonal high-side switch documentation (< 10 µA/channel LPM, I2T, capacitive inrush); IBS documentation (≤ 200 µA / ≤ 120 µA sleep); rest-state 80 mA standby threshold | **Confirmed directionally**; vehicle-level quiescent budget and selective coordination remain *(assumption)* pending channel list and load survey |
| Thermal arbitration is a cross-zone optimisation with local actuator execution | SAE / MDPI integrated thermal management, 14-way valve, R290 HP prototype, 1.5–3.5 L/min battery-loop study, CO2 COP optimization | **Confirmed topologically**; 01c priority order, 65 °C derate *(illustrative)* and pump curves are *(assumption)* and refrigerant-specific |
| WPT, solar and V2L/V2G are peer options in the same catalogue with comparable maturity | SAE J2954 (WPT1–3, ≥ 85%/80% WPT3 efficiency, MOD/LOD), ISO 5474-4:2025, VIPV MPPT systems, production V2L 3.6–3.7 kW, IEA / PNNL low V2G interoperability | **Contradicted as equal-maturity**: V2L is production; WPT and HV solar are option/low-volume; V2G is standards-ready but ecosystem-gated |
| Regenerative braking is an independent ASIL-D ECU arbitrating regen torque | SAE fail-safe brake blending (ECE 13H friction-fill mandate), systematic blending review (ABS/ESC override and cooperative allocation) | **Partially confirmed**: the energy-recovery arbiter is real, but boundary with brake/ESC supplier and ASIL-D claim need joint brake HARA |

**Bottom line:** the D6 architecture is physically well-aligned with production HV/LV/thermal engineering, but needs three material corrections before V-Model derivation: (a) fix the ISO 15118 EVCC/SECC role and TLS 1.2 vs 1.3 split, (b) separate V2L production reality from V2G ecosystem-gated deployment, and (c) add WPT / solar / V2G maturity gates to the variant matrix instead of treating them as equivalent content switches.

---

## References

1. ISO 15118-20:2022, Road vehicles — Vehicle-to-grid communication interface — Part 20 — https://www.iso.org/standard/77845.html - accessed 2026-12-26.
2. ISO 15118-20:2022 full text (USDOT / ANSI NEVI public copy) — https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf - accessed 2026-12-26.
3. ISO 15118-20:2022/Amd 1:2026 (AC DER, MCS, improved security) — https://www.iso.org/standard/87920.html - accessed 2026-12-26.
4. CharIN, Implementation Guide for TLS with ISO 15118 (2026-04-18) — https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf - accessed 2026-12-26.
5. ISO 15118-20 readiness and AFIR deployment overview — https://www.hubject.com/resources/iso15118-20 - accessed 2026-12-26.
6. ISO 6469-3:2021, Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety — https://www.iso.org/standard/81746.html - accessed 2026-12-26; clause text via https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021 - accessed 2026-12-26.
7. UN Regulation No. 100 (EUR-Lex 2024/1955), electric power-train safety — https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng - accessed 2026-12-26.
8. UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583), EMC — https://eur-lex.europa.eu/eli/reg/2026/2583/oj - accessed 2026-12-26.
9. IEC 61851-1:2017, EV conductive charging system — General requirements — https://webstore.iec.ch/en/publication/33644 - accessed 2026-12-26; Annex A public copy https://mici.gob.pa/wp-content/uploads/2026/07/CONSULTA-PUBLICA-Norma-Tecnica-DGNTI-IEC-61851-1.pdf - accessed 2026-12-26.
10. IEC 62196-1:2025 preview, plugs, socket-outlets, vehicle connectors and inlets — https://webstore.ansi.org/preview-pages/IEC/preview_iec62196-1%7Bed5.0%7Den.pdf - accessed 2026-12-26; SAE J1772-2024 — https://webstore.ansi.org/industry/automotive/electric/battery-charging/charging - accessed 2026-12-26.
11. ISO 26262:2018 functional safety package — https://www.iso.org/publication/PUB200262.html - accessed 2026-12-26; ISO 16750-1:2023 — https://www.iso.org/standard/77578.html - accessed 2026-12-26; ISO 16750-2:2023 preview — https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf - accessed 2026-12-26.
12. SAE J2954_202408, Wireless Power Transfer for Light-Duty Plug-in/Electric Vehicles — https://www.sae.org/standards/content/j2954_202408 - accessed 2026-12-26; overview https://www.sae.org/articles/new-sae-wireless-charging-standard-ev-game-changer-sae-ma-03961 - accessed 2026-12-26; release https://www.sae.org/articles/press-releases/2024/08/sae-international-finalizes-light-duty-wireless-charging-gamechanger-standard-enable-mass-commercialization - accessed 2026-12-26.
13. SAE 2019-01-0868, Validation of WPT up to 11 kW Based on SAE J2954 — https://saemobilus.sae.org/papers/validation-wireless-power-transfer-11kw-based-sae-j2954-bench-vehicle-testing-2019-01-0868 - accessed 2026-12-26; SAE J2954 preview Table 8 — https://www.avadocuments.com/preview/sae-j2954-202408.pdf - accessed 2026-12-26.
14. ISO 5474-4:2025 (supersedes ISO 19363:2020), magnetic-field WPT — https://www.iso.org/standard/81300.html - accessed 2026-12-26; IEC PAS 61980-5:2024 — https://webstore.iec.ch/en/publication/64273 - accessed 2026-12-26; FOD/LOD review — https://www.mdpi.com/2079-9292/9/5/805 - accessed 2026-12-26.
15. Public OBC power-stage application documentation — https://www.infineon.com/applications/automotive/electric-drivetrain/onboard-charging-obc - accessed 2026-12-26; https://www.onsemi.com/solutions/automotive/electric-and-hybrid-powertrain/on-board-charger-obc - accessed 2026-12-26; 22 kW bidirectional CLLC reference design — https://www.wolfspeed.com/products/power/reference-designs/crd-22dd12n - accessed 2026-12-26.
16. HV precharge and contactor design references — https://www.ti.com/lit/ug/tiduf73/tiduf73.pdf - accessed 2026-12-26; https://www.ti.com/lit/an/sdaa145a/sdaa145a.pdf - accessed 2026-12-26; https://www.tdk-electronics.tdk.com/download/3271302/ea1a98b84df0f5f1ecdcc8929de55e53/high-voltage-contactors-an.pdf - accessed 2026-12-26.
17. Zonal smart high-side switch / eFuse documentation — https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444 - accessed 2026-12-26; https://img.electronicdesign.com/files/base/ebm/electronicdesign/document/2024/06/667446d773ccbf3ff7a8b5cf-nelsonti.pdf?dl=667446d773ccbf3ff7a8b5cf-nelsonti.pdf - accessed 2026-12-26; https://www.ti.com/lit/wp/slyy246/slyy246.pdf - accessed 2026-12-26.
18. Intelligent battery sensor technical overview and service bulletin — https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/ - accessed 2026-12-26; https://www.hella.com/soe/assets/documents_global/10040043a_AM0.pdf - accessed 2026-12-26; https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf - accessed 2026-12-26.
19. SAE fail-safe study on brake blending control — https://saemobilus.sae.org/downloads/articles/2021-01-0983/Full%20Text%20PDF - accessed 2026-12-26; hybrid braking survey — https://www.mdpi.com/2032-6653/15/8/372 - accessed 2026-12-26; systematic blending review — https://journals.sagepub.com/doi/10.1177/16878132261500383 - accessed 2026-12-26.
20. Integrated thermal management sources — https://www.mdpi.com/1996-1073/17/22/5729 - accessed 2026-12-26; https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031 - accessed 2026-12-26; https://www.sciencedirect.com/science/article/pii/S0017931024009955 - accessed 2026-12-26; https://www.sciencedirect.com/science/article/pii/S0196890424002401 - accessed 2026-12-26.
21. Vehicle-integrated photovoltaic roof and MPPT sources — https://www.agc-automotive.com/en/products-and-solutions/pv-cells-roof - accessed 2026-12-26; https://www.mdpi.com/1996-1073/12/20/4010 - accessed 2026-12-26.
22. Production V2L documentation and V2G deployment assessments — https://www.volkswagen.co.uk/en/electric-and-hybrid/charging-and-range/charging/bidirectional-charging.html - accessed 2026-12-26; http://www.user-manual.renault.com/en/content/megane-e-tech-electric/getting-know-your-vehicle/vehicle-e-tech-100-electric-ev/vehicle - accessed 2026-12-26; https://www.iea.org/reports/vehicle-to-grid-technology - accessed 2026-12-26; https://www.pnnl.gov/main/publications/external/technical_reports/PNNL-36214.pdf - accessed 2026-12-26; https://www.sciencedirect.com/science/article/pii/S2213138825004850 - accessed 2026-12-26.
